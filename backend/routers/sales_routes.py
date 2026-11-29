"""Sales Agent API routes - کارشناسان فروش"""
import secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from database import (
    get_db, User, Product, Category,
    SalesAgent, ManualInvoice, ManualInvoiceItem,
    PreInvoice, PreInvoiceItem,
    CashReceipt, Shipment, DailyCash,
    Order, ORDER_STATUS,
)
from auth import get_current_user, require_role
from typing import Optional

router = APIRouter(prefix="/api/sales", tags=["کارشناس فروش"])

# Role check: sales_agent or admin
def require_agent(user: User = Depends(get_current_user)):
    if user.role not in ("sales_agent", "admin"):
        raise HTTPException(403, "دسترسی فقط برای کارشناسان فروش یا مدیر")
    return user


# ============ SALES AGENT PROFILE ============

@router.get("/profile")
def get_agent_profile(user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """پروفایل کارشناس فروش"""
    if user.role == "admin":
        return {"is_admin": True, "agent_code": "ADMIN", "name": user.name}
    agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
    if not agent:
        raise HTTPException(404, "پروفایل کارشناس یافت نشد. با مدیر تماس بگیرید.")
    return {
        "id": agent.id, "agent_code": agent.agent_code,
        "name": user.name, "family": user.family,
        "commission_rate": float(agent.commission_rate or 0),
        "target_monthly": float(agent.target_monthly or 0),
        "region": agent.region,
        "is_active": agent.is_active,
    }


# ============ MANUAL INVOICE - فاکتور دستی ============

def _gen_invoice_num(db, prefix="MINV"):
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(ManualInvoice).order_by(ManualInvoice.id.desc()).first()
    seq = (last.id + 1) if last else 1
    return f"{prefix}-{today}-{seq:04d}"


@router.get("/invoices")
def list_invoices(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", status: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """لیست فاکتورهای دستی"""
    q = db.query(ManualInvoice)
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(404, "پروفایل کارشناس یافت نشد")
        q = q.filter(ManualInvoice.agent_id == agent.id)
    if status:
        q = q.filter(ManualInvoice.status == status)
    if search:
        q = q.filter(or_(
            ManualInvoice.invoice_number.like(f"%{search}%"),
            ManualInvoice.customer_name.like(f"%{search}%"),
            ManualInvoice.customer_phone.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(ManualInvoice.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    out = []
    for inv in items:
        d = _invoice_out(inv, db)
        out.append(d)
    return {"items": out, "total": total, "page": page, "page_size": page_size}


@router.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """جزئیات فاکتور"""
    inv = db.query(ManualInvoice).filter(ManualInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "فاکتور یافت نشد")
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent or inv.agent_id != agent.id:
            raise HTTPException(403, "دسترسی غیرمجاز")
    return _invoice_out(inv, db)


@router.post("/invoices")
def create_invoice(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """صدور فاکتور دستی جدید"""
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        agent_id = agent.id
    else:
        agent_id = data.get("agent_id")
        if agent_id:
            ag = db.query(SalesAgent).filter(SalesAgent.id == agent_id).first()
            if not ag:
                raise HTTPException(400, "کارشناس یافت نشد")
        else:
            raise HTTPException(400, "agent_id الزامی است برای مدیر")

    items_data = data.pop("items", [])
    if not items_data:
        raise HTTPException(400, "حداقل یک قلم الزامی است")

    # Calculate totals
    subtotal = 0
    for item in items_data:
        qty = float(item.get("quantity", 0))
        price = float(item.get("unit_price", 0))
        item_total = qty * price
        item["total_price"] = item_total
        subtotal += item_total

    discount_percent = float(data.get("discount_percent", 0))
    discount_amount = subtotal * discount_percent / 100
    tax_amount = float(data.get("tax_amount", 0))
    shipping_cost = float(data.get("shipping_cost", 0))
    total = subtotal - discount_amount + tax_amount + shipping_cost

    inv = ManualInvoice(
        invoice_number=_gen_invoice_num(db),
        agent_id=agent_id,
        customer_name=data["customer_name"],
        customer_phone=data.get("customer_phone"),
        customer_national_id=data.get("customer_national_id"),
        customer_address=data.get("customer_address"),
        customer_user_id=data.get("customer_user_id"),
        subtotal=subtotal,
        discount_amount=discount_amount,
        discount_percent=discount_percent,
        tax_amount=tax_amount,
        shipping_cost=shipping_cost,
        total=total,
        payment_method=data.get("payment_method", "cash"),
        payment_status=data.get("payment_status", "pending"),
        paid_amount=float(data.get("paid_amount", 0)),
        shipping_method=data.get("shipping_method", "post"),
        tracking_code=data.get("tracking_code"),
        status=data.get("status", "issued"),
        note=data.get("note"),
        sal_code=data.get("sal_code"),
    )
    db.add(inv)
    db.flush()

    for item_data in items_data:
        item = ManualInvoiceItem(
            invoice_id=inv.id,
            product_id=item_data.get("product_id"),
            product_name=item_data["product_name"],
            product_code=item_data["product_code"],
            quantity=float(item_data["quantity"]),
            unit_price=float(item_data["unit_price"]),
            discount_percent=float(item_data.get("discount_percent", 0)),
            total_price=float(item_data["total_price"]),
            product_image=item_data.get("product_image"),
        )
        db.add(item)
        # Decrement stock
        if item.product_id:
            p = db.query(Product).filter(Product.id == item.product_id).first()
            if p:
                p.stock = float(p.stock or 0) - float(item_data["quantity"])
                p.sold_count = float(p.sold_count or 0) + float(item_data["quantity"])

    db.commit()
    db.refresh(inv)
    return _invoice_out(inv, db)


@router.put("/invoices/{invoice_id}")
def update_invoice(invoice_id: int, data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """به‌روزرسانی فاکتور"""
    inv = db.query(ManualInvoice).filter(ManualInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "یافت نشد")
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent or inv.agent_id != agent.id:
            raise HTTPException(403, "دسترسی غیرمجاز")
    for k, v in data.items():
        if k != "items" and hasattr(inv, k):
            setattr(inv, k, v)
    db.commit()
    db.refresh(inv)
    return _invoice_out(inv, db)


@router.put("/invoices/{invoice_id}/status")
def update_invoice_status(invoice_id: int, status: str, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """تغییر وضعیت فاکتور"""
    inv = db.query(ManualInvoice).filter(ManualInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "یافت نشد")
    inv.status = status
    db.commit()
    return _invoice_out(inv, db)


@router.delete("/invoices/{invoice_id}")
def delete_invoice(invoice_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """حذف فاکتور"""
    inv = db.query(ManualInvoice).filter(ManualInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(404, "یافت نشد")
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent or inv.agent_id != agent.id:
            raise HTTPException(403, "دسترسی غیرمجاز")
    # Restore stock
    for item in inv.items:
        if item.product_id:
            p = db.query(Product).filter(Product.id == item.product_id).first()
            if p:
                p.stock = float(p.stock or 0) + float(item.quantity)
                p.sold_count = max(0, float(p.sold_count or 0) - float(item.quantity))
    db.delete(inv)
    db.commit()
    return {"message": "حذف شد", "success": True}


def _invoice_out(inv, db):
    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "agent_id": inv.agent_id,
        "agent_name": f"{inv.agent.user.name} {inv.agent.user.family}" if inv.agent and inv.agent.user else None,
        "customer_name": inv.customer_name,
        "customer_phone": inv.customer_phone,
        "customer_address": inv.customer_address,
        "subtotal": float(inv.subtotal or 0),
        "discount_amount": float(inv.discount_amount or 0),
        "discount_percent": float(inv.discount_percent or 0),
        "tax_amount": float(inv.tax_amount or 0),
        "shipping_cost": float(inv.shipping_cost or 0),
        "total": float(inv.total or 0),
        "payment_method": inv.payment_method,
        "payment_status": inv.payment_status,
        "paid_amount": float(inv.paid_amount or 0),
        "shipping_method": inv.shipping_method,
        "tracking_code": inv.tracking_code,
        "status": inv.status,
        "note": inv.note,
        "created_at": inv.created_at.isoformat() if inv.created_at else None,
        "items": [{
            "id": it.id,
            "product_id": it.product_id,
            "product_name": it.product_name,
            "product_code": it.product_code,
            "quantity": float(it.quantity),
            "unit_price": float(it.unit_price),
            "discount_percent": float(it.discount_percent or 0),
            "total_price": float(it.total_price),
            "product_image": it.product_image,
        } for it in inv.items],
    }


# ============ PRE-INVOICE - پیش‌فاکتور ============

@router.get("/pre-invoices")
def list_pre_invoices(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", status: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(PreInvoice)
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        q = q.filter(PreInvoice.agent_id == agent.id)
    if status:
        q = q.filter(PreInvoice.status == status)
    if search:
        q = q.filter(or_(
            PreInvoice.pre_invoice_number.like(f"%{search}%"),
            PreInvoice.customer_name.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(PreInvoice.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_pre_invoice_out(p, db) for p in items], "total": total}


@router.get("/pre-invoices/{pre_id}")
def get_pre_invoice(pre_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    p = db.query(PreInvoice).filter(PreInvoice.id == pre_id).first()
    if not p:
        raise HTTPException(404, "یافت نشد")
    return _pre_invoice_out(p, db)


@router.post("/pre-invoices")
def create_pre_invoice(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        agent_id = agent.id
    else:
        agent_id = data.get("agent_id")
        if not agent_id:
            raise HTTPException(400, "agent_id الزامی")

    items_data = data.pop("items", [])
    subtotal = sum(float(i.get("quantity", 0)) * float(i.get("unit_price", 0)) for i in items_data)
    discount = float(data.get("discount_amount", 0))
    total = subtotal - discount

    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(PreInvoice).order_by(PreInvoice.id.desc()).first()
    seq = (last.id + 1) if last else 1
    pre_num = f"PRE-{today}-{seq:04d}"

    p = PreInvoice(
        pre_invoice_number=pre_num,
        agent_id=agent_id,
        customer_name=data["customer_name"],
        customer_phone=data.get("customer_phone"),
        customer_address=data.get("customer_address"),
        valid_until=data.get("valid_until"),
        subtotal=subtotal,
        discount_amount=discount,
        total=total,
        status=data.get("status", "draft"),
        note=data.get("note"),
    )
    db.add(p)
    db.flush()
    for item in items_data:
        db.add(PreInvoiceItem(
            pre_invoice_id=p.id,
            product_id=item.get("product_id"),
            product_name=item["product_name"],
            product_code=item["product_code"],
            quantity=float(item["quantity"]),
            unit_price=float(item["unit_price"]),
            total_price=float(item["quantity"]) * float(item["unit_price"]),
        ))
    db.commit()
    db.refresh(p)
    return _pre_invoice_out(p, db)


@router.put("/pre-invoices/{pre_id}/convert")
def convert_pre_to_invoice(pre_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """تبدیل پیش‌فاکتور به فاکتور دستی"""
    p = db.query(PreInvoice).filter(PreInvoice.id == pre_id).first()
    if not p:
        raise HTTPException(404, "یافت نشد")
    if p.status == "converted":
        raise HTTPException(400, "قبلاً تبدیل شده")
    
    items_data = [{
        "product_id": it.product_id,
        "product_name": it.product_name,
        "product_code": it.product_code,
        "quantity": float(it.quantity),
        "unit_price": float(it.unit_price),
        "total_price": float(it.total_price),
    } for it in p.items]

    invoice_data = {
        "agent_id": p.agent_id,
        "customer_name": p.customer_name,
        "customer_phone": p.customer_phone,
        "customer_address": p.customer_address,
        "items": items_data,
        "payment_method": "cash",
        "payment_status": "pending",
        "shipping_method": "post",
        "status": "issued",
    }
    p.status = "converted"
    db.commit()
    return create_invoice(invoice_data, user, db)


@router.delete("/pre-invoices/{pre_id}")
def delete_pre_invoice(pre_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    p = db.query(PreInvoice).filter(PreInvoice.id == pre_id).first()
    if not p:
        raise HTTPException(404, "یافت نشد")
    db.delete(p)
    db.commit()
    return {"message": "حذف شد"}


def _pre_invoice_out(p, db):
    return {
        "id": p.id,
        "pre_invoice_number": p.pre_invoice_number,
        "agent_id": p.agent_id,
        "agent_name": f"{p.agent.user.name} {p.agent.user.family}" if p.agent and p.agent.user else None,
        "customer_name": p.customer_name,
        "customer_phone": p.customer_phone,
        "customer_address": p.customer_address,
        "valid_until": p.valid_until,
        "subtotal": float(p.subtotal or 0),
        "discount_amount": float(p.discount_amount or 0),
        "total": float(p.total or 0),
        "status": p.status,
        "note": p.note,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "items": [{
            "id": it.id,
            "product_id": it.product_id,
            "product_name": it.product_name,
            "product_code": it.product_code,
            "quantity": float(it.quantity),
            "unit_price": float(it.unit_price),
            "total_price": float(it.total_price),
        } for it in p.items],
    }


# ============ CASH RECEIPTS - رسید پرداخت ============

@router.get("/receipts")
def list_receipts(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", payment_method: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(CashReceipt)
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        q = q.filter(CashReceipt.agent_id == agent.id)
    if payment_method:
        q = q.filter(CashReceipt.payment_method == payment_method)
    if search:
        q = q.filter(or_(
            CashReceipt.receipt_number.like(f"%{search}%"),
            CashReceipt.customer_name.like(f"%{search}%"),
            CashReceipt.customer_phone.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(CashReceipt.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(CashReceipt.amount)).scalar() or 0
    return {
        "items": [_receipt_out(r) for r in items],
        "total": total,
        "grand_total": float(grand_total),
    }


@router.post("/receipts")
def create_receipt(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        agent_id = agent.id
    else:
        agent_id = data.get("agent_id")
        if not agent_id:
            raise HTTPException(400, "agent_id الزامی")

    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(CashReceipt).order_by(CashReceipt.id.desc()).first()
    seq = (last.id + 1) if last else 1
    receipt_num = f"RC-{today}-{seq:04d}"

    r = CashReceipt(
        receipt_number=receipt_num,
        agent_id=agent_id,
        invoice_id=data.get("invoice_id"),
        customer_name=data["customer_name"],
        customer_phone=data.get("customer_phone"),
        customer_user_id=data.get("customer_user_id"),
        amount=float(data["amount"]),
        payment_method=data["payment_method"],
        payment_date=data.get("payment_date"),
        check_number=data.get("check_number"),
        check_bank=data.get("check_bank"),
        check_due_date=data.get("check_due_date"),
        description=data.get("description"),
        sal_code=data.get("sal_code"),
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return _receipt_out(r)


@router.delete("/receipts/{receipt_id}")
def delete_receipt(receipt_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    r = db.query(CashReceipt).filter(CashReceipt.id == receipt_id).first()
    if not r:
        raise HTTPException(404, "یافت نشد")
    db.delete(r)
    db.commit()
    return {"message": "حذف شد"}


def _receipt_out(r):
    return {
        "id": r.id,
        "receipt_number": r.receipt_number,
        "agent_id": r.agent_id,
        "invoice_id": r.invoice_id,
        "customer_name": r.customer_name,
        "customer_phone": r.customer_phone,
        "amount": float(r.amount),
        "payment_method": r.payment_method,
        "payment_date": r.payment_date,
        "check_number": r.check_number,
        "check_bank": r.check_bank,
        "check_due_date": r.check_due_date,
        "description": r.description,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }


# ============ SHIPMENTS - ارسال و رهگیری ============

@router.get("/shipments")
def list_shipments(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", status: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(Shipment)
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        q = q.filter(Shipment.agent_id == agent.id)
    if status:
        q = q.filter(Shipment.status == status)
    if search:
        q = q.filter(or_(
            Shipment.shipment_number.like(f"%{search}%"),
            Shipment.tracking_code.like(f"%{search}%"),
            Shipment.receiver_name.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(Shipment.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_shipment_out(s) for s in items], "total": total}


@router.post("/shipments")
def create_shipment(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    if user.role != "admin":
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        agent_id = agent.id
    else:
        agent_id = data.get("agent_id")

    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(Shipment).order_by(Shipment.id.desc()).first()
    seq = (last.id + 1) if last else 1
    ship_num = f"SHP-{today}-{seq:04d}"

    s = Shipment(
        shipment_number=ship_num,
        order_id=data.get("order_id"),
        manual_invoice_id=data.get("manual_invoice_id"),
        agent_id=agent_id,
        shipping_method=data["shipping_method"],
        tracking_code=data.get("tracking_code"),
        carrier_name=data.get("carrier_name"),
        sender_address=data.get("sender_address"),
        receiver_name=data["receiver_name"],
        receiver_phone=data["receiver_phone"],
        receiver_address=data["receiver_address"],
        weight=float(data.get("weight", 0)),
        shipping_cost=float(data.get("shipping_cost", 0)),
        status=data.get("status", "pending"),
        note=data.get("note"),
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return _shipment_out(s)


@router.put("/shipments/{shipment_id}/status")
def update_shipment_status(shipment_id: int, status: str, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    s = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not s:
        raise HTTPException(404, "یافت نشد")
    s.status = status
    if status == "delivered":
        s.delivered_at = datetime.utcnow()
    db.commit()
    return _shipment_out(s)


def _shipment_out(s):
    return {
        "id": s.id,
        "shipment_number": s.shipment_number,
        "order_id": s.order_id,
        "manual_invoice_id": s.manual_invoice_id,
        "agent_id": s.agent_id,
        "shipping_method": s.shipping_method,
        "tracking_code": s.tracking_code,
        "carrier_name": s.carrier_name,
        "receiver_name": s.receiver_name,
        "receiver_phone": s.receiver_phone,
        "receiver_address": s.receiver_address,
        "weight": float(s.weight or 0),
        "shipping_cost": float(s.shipping_cost or 0),
        "status": s.status,
        "note": s.note,
        "created_at": s.created_at.isoformat() if s.created_at else None,
        "delivered_at": s.delivered_at.isoformat() if s.delivered_at else None,
    }


# ============ DASHBOARD - داشبورد کارشناس ============

@router.get("/dashboard")
def agent_dashboard(user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """داشبورد کارشناس فروش"""
    if user.role == "admin":
        # Admin sees all
        invoices = db.query(ManualInvoice).count()
        pre_invoices = db.query(PreInvoice).count()
        receipts = db.query(CashReceipt).count()
        shipments = db.query(Shipment).count()
        total_sales = db.query(func.sum(ManualInvoice.total)).filter(ManualInvoice.status != "cancelled").scalar() or 0
        total_receipts = db.query(func.sum(CashReceipt.amount)).scalar() or 0
        agents_count = db.query(SalesAgent).count()
        recent_invoices = db.query(ManualInvoice).order_by(ManualInvoice.created_at.desc()).limit(5).all()
    else:
        agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
        if not agent:
            raise HTTPException(403, "پروفایل کارشناس یافت نشد")
        invoices = db.query(ManualInvoice).filter(ManualInvoice.agent_id == agent.id).count()
        pre_invoices = db.query(PreInvoice).filter(PreInvoice.agent_id == agent.id).count()
        receipts = db.query(CashReceipt).filter(CashReceipt.agent_id == agent.id).count()
        shipments = db.query(Shipment).filter(Shipment.agent_id == agent.id).count()
        total_sales = db.query(func.sum(ManualInvoice.total)).filter(
            ManualInvoice.agent_id == agent.id, ManualInvoice.status != "cancelled"
        ).scalar() or 0
        total_receipts = db.query(func.sum(CashReceipt.amount)).filter(CashReceipt.agent_id == agent.id).scalar() or 0
        agents_count = None
        recent_invoices = db.query(ManualInvoice).filter(ManualInvoice.agent_id == agent.id).order_by(ManualInvoice.created_at.desc()).limit(5).all()

    return {
        "counts": {
            "invoices": invoices,
            "pre_invoices": pre_invoices,
            "receipts": receipts,
            "shipments": shipments,
            "agents": agents_count,
        },
        "total_sales": float(total_sales),
        "total_receipts": float(total_receipts),
        "recent_invoices": [_invoice_out(inv, db) for inv in recent_invoices],
    }
