"""Wallet & reports routes"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from database import (
    get_db, User, WalletTransaction, Order, OrderItem, Product,
    Category, Daryafti, PardakhtiF, Kala, Anbar, Sal, Edarat, Sherkat,
    MojodiAnbar, Change, ORDER_STATUS,
)
from auth import get_current_user, require_admin
from schemas import WalletTopup, WalletTransactionOut, MessageOut

router = APIRouter(prefix="/api", tags=["کیف پول و گزارش‌ها"])


# ============ Wallet ============

@router.get("/wallet/balance")
def wallet_balance(user: User = Depends(get_current_user)):
    return {"balance": float(user.wallet_balance or 0)}


@router.get("/wallet/transactions", response_model=list[WalletTransactionOut])
def wallet_transactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(WalletTransaction).filter(WalletTransaction.user_id == user.id)
    items = q.order_by(WalletTransaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return items


@router.post("/wallet/topup")
def wallet_topup(payload: WalletTopup, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Mock wallet topup - in production would go through Zarinpal"""
    if payload.amount < 1000:
        raise HTTPException(400, "حداقل مبلغ شارژ 1000 ریال است")

    # Mock: instantly credit
    user.wallet_balance = float(user.wallet_balance or 0) + payload.amount
    wt = WalletTransaction(
        user_id=user.id, amount=payload.amount, type="deposit",
        description="شارژ کیف پول",
    )
    db.add(wt)
    db.commit()
    return {"balance": float(user.wallet_balance), "message": "کیف پول شارژ شد"}


# ============ Customer-facing reports ============

@router.get("/reports/dashboard")
def customer_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Customer dashboard: order stats"""
    orders = db.query(Order).filter(Order.user_id == user.id).all()
    total_orders = len(orders)
    total_spent = sum(float(o.total) for o in orders if o.payment_status == "paid")
    pending = len([o for o in orders if o.status == "pending"])
    in_progress = len([o for o in orders if o.status in ("confirmed", "processing", "shipping")])
    delivered = len([o for o in orders if o.status == "delivered"])

    # recent orders
    recent = db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(5).all()
    recent_out = []
    for o in recent:
        recent_out.append({
            "id": o.id,
            "order_number": o.order_number,
            "status": o.status,
            "status_label": ORDER_STATUS.get(o.status, o.status),
            "total": float(o.total),
            "items_count": o.items_count,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        })

    return {
        "total_orders": total_orders,
        "total_spent": total_spent,
        "pending": pending,
        "in_progress": in_progress,
        "delivered": delivered,
        "wallet_balance": float(user.wallet_balance or 0),
        "recent_orders": recent_out,
    }


# ============ Admin reports ============

@router.get("/reports/admin/dashboard")
def admin_dashboard(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Admin: full store dashboard"""
    # counts
    counts = {
        "products": db.query(Product).filter(Product.is_active == True).count(),
        "categories": db.query(Category).count(),
        "customers": db.query(User).filter(User.role == "customer").count(),
        "orders": db.query(Order).count(),
        "pending_orders": db.query(Order).filter(Order.status == "pending").count(),
        "delivered_orders": db.query(Order).filter(Order.status == "delivered").count(),
        "delivery_agents": db.query(User).filter(User.role == "delivery").count(),
    }

    # totals
    total_sales = db.query(func.sum(Order.total)).filter(Order.payment_status == "paid").scalar() or 0
    total_cost = 0  # calculate from order items
    orders = db.query(Order).filter(Order.payment_status == "paid").all()
    for o in orders:
        for item in o.items:
            if item.product:
                total_cost += float(item.product.cost or 0) * float(item.quantity)
    gross_profit = float(total_sales) - total_cost

    # recent orders
    recent = db.query(Order).order_by(Order.created_at.desc()).limit(5).all()
    recent_out = [{
        "id": o.id,
        "order_number": o.order_number,
        "status": o.status,
        "status_label": ORDER_STATUS.get(o.status, o.status),
        "total": float(o.total),
        "items_count": o.items_count,
        "customer_name": f"{o.user.name or ''} {o.user.family or ''}".strip() if o.user else None,
        "customer_phone": o.user.phone if o.user else None,
        "created_at": o.created_at.isoformat() if o.created_at else None,
    } for o in recent]

    # top products (best sellers by revenue)
    top_q = db.query(
        Product.name,
        Product.image,
        func.sum(OrderItem.quantity).label("qty"),
        func.sum(OrderItem.total_price).label("revenue"),
    ).join(OrderItem, OrderItem.product_id == Product.id
    ).group_by(Product.id
    ).order_by(func.sum(OrderItem.total_price).desc()).limit(5).all()
    top_products = [{"name": r.name, "image": r.image, "qty": float(r.qty or 0), "revenue": float(r.revenue or 0)} for r in top_q]

    # monthly sales (using Persian-style date string YYYY/MM)
    # Since we use datetime, group by year-month
    monthly_rows = db.query(
        func.strftime("%Y-%m", Order.created_at).label("month"),
        func.sum(Order.total).label("total"),
        func.count(Order.id).label("count"),
    ).filter(Order.payment_status == "paid"
    ).group_by(func.strftime("%Y-%m", Order.created_at)
    ).order_by(func.strftime("%Y-%m", Order.created_at).desc()).limit(12).all()
    monthly = [{"month": m, "total": float(t or 0), "count": int(c or 0)} for m, t, c in monthly_rows]

    # order status distribution
    status_dist = []
    for code, label in ORDER_STATUS.items():
        cnt = db.query(Order).filter(Order.status == code).count()
        if cnt > 0:
            status_dist.append({"status": code, "label": label, "count": cnt})

    return {
        "counts": counts,
        "total_sales": float(total_sales),
        "total_cost": float(total_cost),
        "gross_profit": float(gross_profit),
        "recent_orders": recent_out,
        "top_products": top_products,
        "monthly_sales": monthly,
        "status_distribution": status_dist,
    }


@router.get("/reports/admin/sales")
def admin_sales_report(
    date_from: str = None,
    date_to: str = None,
    status: str = None,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    """Detailed sales report"""
    q = db.query(Order)
    if status:
        q = q.filter(Order.status == status)
    # date filter (using Persian date string in created_at ISO format)
    # For simplicity, filter by datetime
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from)
            q = q.filter(Order.created_at >= dt_from)
        except:
            pass
    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to)
            q = q.filter(Order.created_at <= dt_to)
        except:
            pass

    orders = q.order_by(Order.created_at.desc()).all()
    items = []
    total_revenue = 0.0
    total_cost = 0.0
    for o in orders:
        cost = sum(float(oi.product.cost or 0) * float(oi.quantity) if oi.product else 0 for oi in o.items)
        profit = float(o.total) - cost
        total_revenue += float(o.total)
        total_cost += cost
        items.append({
            "order_number": o.order_number,
            "customer_name": f"{o.user.name or ''} {o.user.family or ''}".strip() if o.user else None,
            "customer_phone": o.user.phone if o.user else None,
            "status": o.status,
            "status_label": ORDER_STATUS.get(o.status, o.status),
            "payment_status": o.payment_status,
            "payment_method": o.payment_method,
            "items_count": o.items_count,
            "subtotal": float(o.subtotal),
            "discount": float(o.discount),
            "shipping_cost": float(o.shipping_cost),
            "total": float(o.total),
            "cost": cost,
            "profit": profit,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        })
    return {
        "items": items,
        "total": len(items),
        "total_revenue": total_revenue,
        "total_cost": total_cost,
        "total_profit": total_revenue - total_cost,
    }


@router.get("/reports/admin/products")
def admin_products_report(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Products performance: sold, revenue, stock status"""
    products = db.query(Product).filter(Product.is_active == True).all()
    items = []
    for p in products:
        sold = db.query(func.sum(OrderItem.quantity)).filter(OrderItem.product_id == p.id).scalar() or 0
        revenue = db.query(func.sum(OrderItem.total_price)).filter(OrderItem.product_id == p.id).scalar() or 0
        items.append({
            "id": p.id,
            "code": p.code,
            "name": p.name,
            "image": p.image,
            "price": float(p.price),
            "cost": float(p.cost or 0),
            "stock": float(p.stock or 0),
            "min_stock": float(p.min_stock or 0),
            "sold": float(sold),
            "revenue": float(revenue),
            "is_low_stock": (p.stock or 0) <= (p.min_stock or 0),
            "category_name": p.category.name if p.category else None,
        })
    # Sort by sold desc
    items.sort(key=lambda x: x["sold"], reverse=True)
    return {"items": items, "total": len(items)}


# ============ Legacy accounting reports (from Bank Keshavarzi) ============

@router.get("/reports/legacy/dashboard")
def legacy_dashboard(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Legacy accounting dashboard from previous Bank Keshavarzi system"""
    counts = {
        "kala": db.query(Kala).count(),
        "anbar": db.query(Anbar).count(),
        "edarat": db.query(Edarat).count(),
        "sherkat": db.query(Sherkat).count(),
        "daryafti": db.query(Daryafti).count(),
        "pardakhtif": db.query(PardakhtiF).count(),
        "transfers": db.query(Change).count(),
    }
    total_recv = db.query(func.sum(Daryafti.PriceP)).scalar() or 0
    total_pay = db.query(func.sum(PardakhtiF.PriceP)).scalar() or 0
    inventory_value = db.query(
        func.sum(MojodiAnbar.Mojodi * Kala.Price)
    ).join(Kala, MojodiAnbar.CodeK == Kala.CodeK).scalar() or 0

    return {
        "counts": counts,
        "total_recv": float(total_recv),
        "total_pay": float(total_pay),
        "balance": float(total_recv) - float(total_pay),
        "inventory_value": float(inventory_value),
    }
