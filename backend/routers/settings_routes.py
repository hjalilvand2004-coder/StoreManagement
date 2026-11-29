"""Site Settings & Access Control API"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db, User, SiteSettings, PageAccess, UserTheme
from auth import get_current_user, require_admin
from typing import Optional

router = APIRouter(prefix="/api/settings", tags=["تنظیمات سایت"])


# ============ SITE SETTINGS ============

@router.get("")
def get_settings(db: Session = Depends(get_db)):
    """دریافت تنظیمات سایت (عمومی)"""
    s = db.query(SiteSettings).first()
    if not s:
        s = SiteSettings()
        db.add(s); db.commit(); db.refresh(s)
    return _settings_out(s)


@router.put("")
def update_settings(data: dict, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """به‌روزرسانی تنظیمات سایت (فقط مدیر)"""
    s = db.query(SiteSettings).first()
    if not s:
        s = SiteSettings()
        db.add(s)
    for k, v in data.items():
        if hasattr(s, k):
            setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return _settings_out(s)


def _settings_out(s):
    return {
        "id": s.id,
        "site_name": s.site_name,
        "site_name_en": s.site_name_en,
        "default_theme": s.default_theme,
        "default_language": s.default_language,
        "phone": s.phone,
        "email": s.email,
        "address": s.address,
        "working_hours": s.working_hours,
        "free_shipping_threshold": float(s.free_shipping_threshold or 0),
        "default_shipping_cost": float(s.default_shipping_cost or 0),
        "tax_rate": float(s.tax_rate or 0),
        "logo_url": s.logo_url,
        "favicon_url": s.favicon_url,
        "is_maintenance_mode": s.is_maintenance_mode,
    }


# ============ THEME ============

@router.get("/themes")
def list_themes():
    """لیست تم‌های موجود"""
    return [
        {"id": "red", "name": "قرمز (دیجی‌کالا)", "primary": "#ef4444", "primary_dark": "#dc2626", "gradient": "linear-gradient(135deg, #dc2626, #ef4444)"},
        {"id": "blue", "name": "آبی تیره", "primary": "#2563eb", "primary_dark": "#1d4ed8", "gradient": "linear-gradient(135deg, #1d4ed8, #2563eb)"},
        {"id": "green", "name": "سبز", "primary": "#059669", "primary_dark": "#047857", "gradient": "linear-gradient(135deg, #047857, #059669)"},
        {"id": "purple", "name": "بنفش", "primary": "#7c3aed", "primary_dark": "#6d28d9", "gradient": "linear-gradient(135deg, #6d28d9, #7c3aed)"},
        {"id": "teal", "name": "فیروزه‌ای", "primary": "#0d9488", "primary_dark": "#0f766e", "gradient": "linear-gradient(135deg, #0f766e, #0d9488)"},
        {"id": "orange", "name": "نارنجی", "primary": "#ea580c", "primary_dark": "#c2410c", "gradient": "linear-gradient(135deg, #c2410c, #ea580c)"},
    ]


@router.get("/my-theme")
def get_my_theme(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """دریافت تم کاربر فعلی"""
    t = db.query(UserTheme).filter(UserTheme.user_id == user.id).first()
    if not t:
        s = db.query(SiteSettings).first()
        theme = s.default_theme if s else "red"
    else:
        theme = t.theme
    return {"theme": theme}


@router.put("/my-theme")
def set_my_theme(theme: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """تنظیم تم کاربر"""
    valid_themes = ["red", "blue", "green", "purple", "teal", "orange"]
    if theme not in valid_themes:
        raise HTTPException(400, f"تم نامعتبر. موارد مجاز: {valid_themes}")
    t = db.query(UserTheme).filter(UserTheme.user_id == user.id).first()
    if not t:
        t = UserTheme(user_id=user.id, theme=theme)
        db.add(t)
    else:
        t.theme = theme
    db.commit()
    return {"theme": theme, "message": "تم با موفقیت تغییر یافت"}


# ============ PAGE ACCESS CONTROL ============

@router.get("/pages")
def list_pages(db: Session = Depends(get_db)):
    """لیست تمام صفحات و تنظیمات دسترسی"""
    # Ensure default pages exist
    _ensure_default_pages(db)
    pages = db.query(PageAccess).order_by(PageAccess.page_category, PageAccess.sort_order).all()
    return [_page_out(p) for p in pages]


@router.put("/pages/{page_id}")
def update_page_access(page_id: int, data: dict, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """به‌روزرسانی دسترسی یک صفحه"""
    p = db.query(PageAccess).filter(PageAccess.id == page_id).first()
    if not p:
        raise HTTPException(404, "صفحه یافت نشد")
    for k, v in data.items():
        if hasattr(p, k):
            setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return _page_out(p)


@router.post("/pages")
def create_page(data: dict, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """افزودن صفحه جدید به کنترل دسترسی"""
    p = PageAccess(**data)
    db.add(p)
    db.commit()
    db.refresh(p)
    return _page_out(p)


@router.get("/check-access")
def check_page_access(
    page_key: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """بررسی دسترسی کاربر فعلی به یک صفحه"""
    p = db.query(PageAccess).filter(PageAccess.page_key == page_key, PageAccess.is_active == True).first()
    if not p:
        return {"has_access": True, "can_view": True, "can_create": False, "can_edit": False, "can_delete": False}
    
    role = user.role if user else "guest"
    has_access = False
    if role == "admin" and p.can_admin:
        has_access = True
    elif role == "customer" and p.can_customer:
        has_access = True
    elif role == "delivery" and p.can_delivery:
        has_access = True
    elif role == "sales_agent" and p.can_sales_agent:
        has_access = True
    
    # Admin always has access
    if role == "admin":
        has_access = True
        return {"has_access": True, "can_view": True, "can_create": True, "can_edit": True, "can_delete": True}
    
    return {
        "has_access": has_access,
        "can_view": has_access and p.can_view,
        "can_create": has_access and p.can_create,
        "can_edit": has_access and p.can_edit,
        "can_delete": has_access and p.can_delete,
    }


def _ensure_default_pages(db):
    """ایجاد صفحات پیش‌فرض اگر وجود نداشتند"""
    defaults = [
        ("homepage", "صفحه اصلی", "store", True, True, True, True, True, True, False, False, False),
        ("products", "محصولات", "store", True, True, True, True, True, True, False, False, False),
        ("product_detail", "جزئیات محصول", "store", True, True, True, True, True, True, False, False, False),
        ("cart", "سبد خرید", "store", True, True, False, False, False, True, False, False, False),
        ("login", "ورود/ثبت‌نام", "general", True, True, True, True, True, True, True, False, False),
        ("mobile_app", "دانلود اپلیکیشن", "general", True, True, True, True, True, True, False, False, False),
        ("account", "پنل مشتری", "account", True, True, False, False, False, True, True, True, False),
        ("admin", "پنل مدیریت", "admin", False, True, False, False, False, True, True, True, True),
        ("admin_dashboard", "داشبورد مدیریت", "admin", False, True, False, False, False, True, False, False, False),
        ("admin_orders", "مدیریت سفارش‌ها", "admin", False, True, False, True, False, True, True, True, True),
        ("admin_products", "مدیریت محصولات", "admin", False, True, False, True, False, True, True, True, True),
        ("admin_categories", "مدیریت دسته‌بندی", "admin", False, True, False, False, False, True, True, True, True),
        ("admin_customers", "مشتریان", "admin", False, True, False, False, False, True, True, True, False),
        ("admin_reports", "گزارش‌ها", "admin", False, True, False, False, False, True, False, False, False),
        ("admin_acc", "حسابداری", "admin", False, True, False, True, False, True, True, True, True),
        ("admin_inventory", "انبارداری", "admin", False, True, False, True, False, True, True, True, True),
        ("admin_settings", "تنظیمات سایت", "admin", False, True, False, False, False, True, True, True, True),
        ("agent", "پنل کارشناس فروش", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_invoices", "فاکتورهای فروش", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_purchase", "فاکتور خرید", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_customers", "مشتریان", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_checks", "چک‌ها", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_cash", "صندوق و بانک", "sales", False, True, False, True, False, True, True, True, True),
        ("agent_reports", "گزارش‌ها", "sales", False, True, False, True, False, True, False, False, False),
        ("delivery", "پنل پیک", "delivery", False, True, True, False, False, True, False, False, False),
    ]
    
    for d in defaults:
        exists = db.query(PageAccess).filter(PageAccess.page_key == d[0]).first()
        if not exists:
            db.add(PageAccess(
                page_key=d[0], page_label=d[1], page_category=d[2],
                can_customer=d[3], can_admin=d[4], can_delivery=d[5], can_sales_agent=d[6], can_guest=d[7],
                can_view=d[8], can_create=d[9], can_edit=d[10], can_delete=d[11],
            ))
    db.commit()


def _page_out(p):
    return {
        "id": p.id,
        "page_key": p.page_key,
        "page_label": p.page_label,
        "page_category": p.page_category,
        "can_customer": p.can_customer,
        "can_admin": p.can_admin,
        "can_delivery": p.can_delivery,
        "can_sales_agent": p.can_sales_agent,
        "can_guest": p.can_guest,
        "can_view": p.can_view,
        "can_create": p.can_create,
        "can_edit": p.can_edit,
        "can_delete": p.can_delete,
        "is_active": p.is_active,
    }
