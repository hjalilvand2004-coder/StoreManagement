"""Advanced Sales Agent API - کارشناس فروش پیشرفته
شامل: مشتریان (طبقه‌بندی)، فاکتور خرید، چک، صندوق، تسویه حساب
"""
import json, secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from database import (
    get_db, User, Product, Category,
    SalesAgent, ManualInvoice, ManualInvoiceItem,
    PreInvoice, PreInvoiceItem, CashReceipt, Shipment, DailyCash,
    Customer, Supplier, PurchaseInvoice, PurchaseInvoiceItem,
    Check, BankAccount, CashTransaction, Settlement,
    Warehouse, InventoryTransaction,
    ORDER_STATUS,
)
from auth import get_current_user, require_role
from typing import Optional

router = APIRouter(prefix="/api/sales", tags=["کارشناس فروش پیشرفته"])

def require_agent(user: User = Depends(get_current_user)):
    if user.role not in ("sales_agent", "admin"):
        raise HTTPException(403, "دسترسی فقط برای کارشناسان فروش یا مدیر")
    return user

def get_agent_id(user, db):
    if user.role == "admin":
        return None  # admin can access all
    agent = db.query(SalesAgent).filter(SalesAgent.user_id == user.id).first()
    if not agent:
        raise HTTPException(403, "پروفایل کارشناس یافت نشد")
    return agent.id


# ============================================================================
# CUSTOMERS - مدیریت مشتریان با طبقه‌بندی
# ============================================================================

@router.get("/customers")
def list_customers(
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    search: str = "", tier: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """لیست مشتریان با فیلتر بر اساس طبقه"""
    q = db.query(Customer)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(Customer.agent_id == agent_id)
    if tier:
        q = q.filter(Customer.tier == tier)
    if search:
        q = q.filter(or_(
            Customer.name.like(f"%{search}%"),
            Customer.code.like(f"%{search}%"),
            Customer.phone.like(f"%{search}%"),
            Customer.national_id.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(Customer.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_customer_out(c) for c in items], "total": total}


@router.get("/customers/{customer_id}")
def get_customer(customer_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(404, "مشتری یافت نشد")
    return _customer_out(c)


@router.post("/customers")
def create_customer(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """ثبت مشتری جدید"""
    agent_id = get_agent_id(user, db)
    if agent_id is None and not data.get("agent_id"):
        raise HTTPException(400, "agent_id الزامی برای مدیر")
    
    # Generate customer code
    last = db.query(Customer).order_by(Customer.id.desc()).first()
    seq = (last.id + 1) if last else 1
    code = data.get("code") or f"CUS-{seq:05d}"
    
    c = Customer(
        code=code,
        name=data["name"],
        family=data.get("family"),
        phone=data.get("phone"),
        national_id=data.get("national_id"),
        tier=data.get("tier", "normal"),
        discount_percent=data.get("discount_percent", 0),
        credit_limit=data.get("credit_limit", 0),
        address=data.get("address"),
        province=data.get("province"),
        city=data.get("city"),
        postal_code=data.get("postal_code"),
        email=data.get("email"),
        agent_id=data.get("agent_id", agent_id),
        note=data.get("note"),
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return _customer_out(c)


@router.put("/customers/{customer_id}")
def update_customer(customer_id: int, data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(404, "یافت نشد")
    for k, v in data.items():
        if hasattr(c, k) and k != "code":
            setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return _customer_out(c)


@router.delete("/customers/{customer_id}")
def delete_customer(customer_id: int, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.id == customer_id).first()
    if not c:
        raise HTTPException(404, "یافت نشد")
    c.is_active = False
    db.commit()
    return {"message": "غیرفعال شد"}


def _customer_out(c):
    return {
        "id": c.id,
        "code": c.code,
        "name": c.name,
        "family": c.family,
        "phone": c.phone,
        "national_id": c.national_id,
        "tier": c.tier,
        "tier_label": {"normal": "عادی", "special": "خاص", "vip": "VIP", "wholesale": "عمده"}.get(c.tier, c.tier),
        "discount_percent": float(c.discount_percent or 0),
        "credit_limit": float(c.credit_limit or 0),
        "current_balance": float(c.current_balance or 0),
        "address": c.address,
        "province": c.province,
        "city": c.city,
        "postal_code": c.postal_code,
        "email": c.email,
        "total_purchases": float(c.total_purchases or 0),
        "total_paid": float(c.total_paid or 0),
        "note": c.note,
        "is_active": c.is_active,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


# ============================================================================
# MANUAL INVOICES - 3 نوع فاکتور (ساده، خاص، عمده)
# ============================================================================

@router.get("/invoices")
def list_invoices(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", status: str = "", invoice_type: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """لیست فاکتورهای دستی با فیلتر نوع"""
    q = db.query(ManualInvoice)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(ManualInvoice.agent_id == agent_id)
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
    return {"items": [_invoice_out(inv, db) for inv in items], "total": total, "page": page, "page_size": page_size}


@router.post("/invoices")
def create_invoice(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """صدور فاکتور با 3 نوع: normal | special | wholesale"""
    agent_id = get_agent_id(user, db)
    if agent_id is None:
        agent_id = data.get("agent_id")
        if not agent_id:
            raise HTTPException(400, "agent_id الزامی برای مدیر")

    items_data = data.pop("items", [])
    if not items_data:
        raise HTTPException(400, "حداقل یک قلم الزامی است")

    # Get customer for auto-discount
    customer_id = data.get("customer_user_id")
    customer = db.query(Customer).filter(Customer.id == customer_id).first() if customer_id else None
    
    invoice_type = data.get("invoice_type", "normal")  # normal | special | wholesale
    
    # Calculate subtotal
    subtotal = 0
    for item in items_data:
        qty = float(item.get("quantity", 0))
        price = float(item.get("unit_price", 0))
        # Apply customer discount if not already discounted
        item_total = qty * price
        item["total_price"] = item_total
        subtotal += item_total

    # Auto-apply customer discount for special/vip/wholesale
    customer_discount = float(customer.discount_percent or 0) if customer else 0
    manual_discount_percent = float(data.get("discount_percent", 0))
    total_discount_percent = customer_discount + manual_discount_percent
    
    discount_amount = subtotal * total_discount_percent / 100
    tax_amount = float(data.get("tax_amount", 0))
    shipping_cost = float(data.get("shipping_cost", 0))
    total = subtotal - discount_amount + tax_amount + shipping_cost

    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(ManualInvoice).order_by(ManualInvoice.id.desc()).first()
    seq = (last.id + 1) if last else 1
    prefix = {"normal": "INV", "special": "SPC", "wholesale": "WHL"}.get(invoice_type, "INV")
    inv_num = f"{prefix}-{today}-{seq:04d}"

    inv = ManualInvoice(
        invoice_number=inv_num,
        agent_id=agent_id,
        customer_name=data["customer_name"],
        customer_phone=data.get("customer_phone"),
        customer_national_id=data.get("customer_national_id"),
        customer_address=data.get("customer_address"),
        customer_user_id=customer_id,
        subtotal=subtotal,
        discount_amount=discount_amount,
        discount_percent=total_discount_percent,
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

    # Update customer balance (بدهکار می‌شود)
    if customer:
        customer.current_balance = float(customer.current_balance or 0) - total
        customer.total_purchases = float(customer.total_purchases or 0) + total

    db.commit()
    db.refresh(inv)
    return _invoice_out(inv, db)


def _invoice_out(inv, db):
    return {
        "id": inv.id,
        "invoice_number": inv.invoice_number,
        "agent_id": inv.agent_id,
        "agent_name": f"{inv.agent.user.name} {inv.agent.user.family}" if inv.agent and inv.agent.user else None,
        "customer_name": inv.customer_name,
        "customer_phone": inv.customer_phone,
        "customer_address": inv.customer_address,
        "customer_user_id": inv.customer_user_id,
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


# ============================================================================
# SUPPLIERS - تأمین‌کنندگان
# ============================================================================

@router.get("/suppliers")
def list_suppliers(
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    search: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(Supplier)
    if search:
        q = q.filter(or_(
            Supplier.name.like(f"%{search}%"),
            Supplier.code.like(f"%{search}%"),
            Supplier.phone.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(Supplier.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_supplier_out(s) for s in items], "total": total}


@router.post("/suppliers")
def create_supplier(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    last = db.query(Supplier).order_by(Supplier.id.desc()).first()
    seq = (last.id + 1) if last else 1
    code = data.get("code") or f"SUP-{seq:04d}"
    s = Supplier(code=code, **{k: v for k, v in data.items() if k != "code"})
    db.add(s)
    db.commit()
    db.refresh(s)
    return _supplier_out(s)


def _supplier_out(s):
    return {
        "id": s.id, "code": s.code, "name": s.name,
        "phone": s.phone, "national_id": s.national_id,
        "address": s.address, "contact_person": s.contact_person,
        "current_balance": float(s.current_balance or 0),
        "is_active": s.is_active,
    }


# ============================================================================
# PURCHASE INVOICES - فاکتور خرید
# ============================================================================

@router.get("/purchase-invoices")
def list_purchase_invoices(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str = "", status: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(PurchaseInvoice)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(PurchaseInvoice.agent_id == agent_id)
    if status:
        q = q.filter(PurchaseInvoice.status == status)
    if search:
        q = q.filter(or_(
            PurchaseInvoice.invoice_number.like(f"%{search}%"),
        ))
    total = q.count()
    items = q.order_by(PurchaseInvoice.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_purchase_out(p, db) for p in items], "total": total}


@router.post("/purchase-invoices")
def create_purchase_invoice(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """ثبت فاکتور خرید - افزودن خودکار به انبار + مدیریت بدهی تأمین‌کننده"""
    agent_id = get_agent_id(user, db)
    if agent_id is None:
        agent_id = data.get("agent_id")
        if not agent_id:
            raise HTTPException(400, "agent_id الزامی")

    items_data = data.pop("items", [])
    if not items_data:
        raise HTTPException(400, "حداقل یک قلم الزامی است")

    supplier = db.query(Supplier).filter(Supplier.id == data["supplier_id"]).first()
    if not supplier:
        raise HTTPException(400, "تأمین‌کننده یافت نشد")

    subtotal = sum(float(i.get("quantity", 0)) * float(i.get("unit_price", 0)) for i in items_data)
    discount = float(data.get("discount_amount", 0))
    tax = float(data.get("tax_amount", 0))
    shipping = float(data.get("shipping_cost", 0))
    total = subtotal - discount + tax + shipping

    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(PurchaseInvoice).order_by(PurchaseInvoice.id.desc()).first()
    seq = (last.id + 1) if last else 1
    inv_num = f"PINV-{today}-{seq:04d}"

    p = PurchaseInvoice(
        invoice_number=inv_num,
        agent_id=agent_id,
        supplier_id=data["supplier_id"],
        items_count=len(items_data),
        subtotal=subtotal,
        discount_amount=discount,
        tax_amount=tax,
        shipping_cost=shipping,
        total=total,
        payment_method=data.get("payment_method", "cash"),
        payment_status=data.get("payment_status", "unpaid"),
        paid_amount=float(data.get("paid_amount", 0)),
        due_date=data.get("due_date"),
        warehouse_id=data.get("warehouse_id"),
        status=data.get("status", "issued"),
        note=data.get("note"),
        sal_code=data.get("sal_code"),
        invoice_date=data.get("invoice_date"),
    )
    db.add(p)
    db.flush()

    warehouse_id = data.get("warehouse_id")
    
    for item_data in items_data:
        item = PurchaseInvoiceItem(
            invoice_id=p.id,
            product_id=item_data["product_id"],
            product_name=item_data["product_name"],
            product_code=item_data["product_code"],
            quantity=float(item_data["quantity"]),
            unit_price=float(item_data["unit_price"]),
            total_price=float(item_data["quantity"]) * float(item_data["unit_price"]),
        )
        db.add(item)
        
        # Add to inventory (رسید ورود)
        if warehouse_id:
            seq_t = (db.query(InventoryTransaction).order_by(InventoryTransaction.id.desc()).first().id + 1) if db.query(InventoryTransaction).count() > 0 else 1
            db.add(InventoryTransaction(
                transaction_number=f"INV-{today}-{seq_t:04d}",
                transaction_type="receipt",
                warehouse_id=warehouse_id,
                product_id=item_data["product_id"],
                quantity=float(item_data["quantity"]),
                unit_price=float(item_data["unit_price"]),
                reference_type="purchase",
                reference_id=inv_num,
                note=f"رسید خرید از {supplier.name}",
                transaction_date=data.get("invoice_date", today),
            ))
        
        # Update product stock and cost
        prod = db.query(Product).filter(Product.id == item_data["product_id"]).first()
        if prod:
            prod.stock = float(prod.stock or 0) + float(item_data["quantity"])
            prod.cost = float(item_data["unit_price"])  # Update cost

    # Update supplier balance (بدهکار می‌شویم)
    paid = float(data.get("paid_amount", 0))
    if paid < total:
        supplier.current_balance = float(supplier.current_balance or 0) + (total - paid)

    db.commit()
    db.refresh(p)
    return _purchase_out(p, db)


def _purchase_out(p, db):
    return {
        "id": p.id,
        "invoice_number": p.invoice_number,
        "agent_id": p.agent_id,
        "supplier_id": p.supplier_id,
        "supplier_name": p.supplier.name if p.supplier else None,
        "items_count": p.items_count,
        "subtotal": float(p.subtotal or 0),
        "discount_amount": float(p.discount_amount or 0),
        "tax_amount": float(p.tax_amount or 0),
        "shipping_cost": float(p.shipping_cost or 0),
        "total": float(p.total or 0),
        "payment_method": p.payment_method,
        "payment_status": p.payment_status,
        "paid_amount": float(p.paid_amount or 0),
        "due_date": p.due_date,
        "warehouse_id": p.warehouse_id,
        "status": p.status,
        "note": p.note,
        "invoice_date": p.invoice_date,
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


# ============================================================================
# CHECKS - مدیریت چک‌ها
# ============================================================================

@router.get("/checks")
def list_checks(
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    check_type: str = "", status: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(Check)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(Check.agent_id == agent_id)
    if check_type:
        q = q.filter(Check.check_type == check_type)
    if status:
        q = q.filter(Check.status == status)
    total = q.count()
    items = q.order_by(Check.due_date).offset((page - 1) * page_size).limit(page_size).all()
    total_amount = db.query(func.sum(Check.amount)).filter(Check.status == "pending").scalar() or 0
    return {
        "items": [_check_out(c) for c in items],
        "total": total,
        "total_pending_amount": float(total_amount),
    }


@router.post("/checks")
def create_check(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    agent_id = get_agent_id(user, db)
    if agent_id is None:
        agent_id = data.get("agent_id")
    
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(Check).order_by(Check.id.desc()).first()
    seq = (last.id + 1) if last else 1
    check_num = data.get("check_number") or f"CHK-{seq:05d}"
    
    c = Check(
        check_number=check_num,
        check_type=data["check_type"],  # received | issued
        party_name=data["party_name"],
        party_phone=data.get("party_phone"),
        customer_id=data.get("customer_id"),
        supplier_id=data.get("supplier_id"),
        amount=float(data["amount"]),
        bank_name=data.get("bank_name"),
        branch=data.get("branch"),
        account_number=data.get("account_number"),
        issue_date=data.get("issue_date"),
        due_date=data["due_date"],
        status=data.get("status", "pending"),
        reference_type=data.get("reference_type"),
        reference_id=data.get("reference_id"),
        note=data.get("note"),
        agent_id=agent_id,
    )
    db.add(c)
    
    # If received check, update customer balance
    if c.check_type == "received" and c.customer_id:
        cust = db.query(Customer).filter(Customer.id == c.customer_id).first()
        if cust:
            cust.current_balance = float(cust.current_balance or 0) + float(data["amount"])
    
    # If issued check, update supplier balance
    if c.check_type == "issued" and c.supplier_id:
        sup = db.query(Supplier).filter(Supplier.id == c.supplier_id).first()
        if sup:
            sup.current_balance = float(sup.current_balance or 0) - float(data["amount"])
    
    db.commit()
    db.refresh(c)
    return _check_out(c)


@router.put("/checks/{check_id}/status")
def update_check_status(check_id: int, status: str, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    c = db.query(Check).filter(Check.id == check_id).first()
    if not c:
        raise HTTPException(404, "یافت نشد")
    c.status = status
    if status == "cleared":
        c.cleared_at = datetime.utcnow()
    elif status == "deposited":
        c.deposited_at = datetime.utcnow()
    db.commit()
    return _check_out(c)


def _check_out(c):
    return {
        "id": c.id,
        "check_number": c.check_number,
        "check_type": c.check_type,
        "party_name": c.party_name,
        "party_phone": c.party_phone,
        "customer_id": c.customer_id,
        "supplier_id": c.supplier_id,
        "amount": float(c.amount),
        "bank_name": c.bank_name,
        "branch": c.branch,
        "account_number": c.account_number,
        "issue_date": c.issue_date,
        "due_date": c.due_date,
        "status": c.status,
        "reference_type": c.reference_type,
        "reference_id": c.reference_id,
        "note": c.note,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


# ============================================================================
# BANK ACCOUNTS & CASH - حساب بانکی و صندوق
# ============================================================================

@router.get("/bank-accounts")
def list_bank_accounts(user: User = Depends(require_agent), db: Session = Depends(get_db)):
    items = db.query(BankAccount).filter(BankAccount.is_active == True).all()
    return [{
        "id": a.id, "name": a.name, "bank_name": a.bank_name,
        "branch": a.branch, "account_number": a.account_number,
        "card_number": a.card_number, "iban": a.iban,
        "balance": float(a.balance or 0), "account_type": a.account_type,
    } for a in items]


@router.post("/bank-accounts")
def create_bank_account(data: dict, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    a = BankAccount(**data)
    db.add(a); db.commit(); db.refresh(a)
    return {"id": a.id, "name": a.name}


@router.get("/cash-transactions")
def list_cash_transactions(
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    transaction_type: str = "", account_id: int = None,
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(CashTransaction)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(CashTransaction.agent_id == agent_id)
    if transaction_type:
        q = q.filter(CashTransaction.transaction_type == transaction_type)
    if account_id:
        q = q.filter(CashTransaction.account_id == account_id)
    total = q.count()
    items = q.order_by(CashTransaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_cash_trans_out(t) for t in items], "total": total}


@router.post("/cash-transactions")
def create_cash_transaction(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """ثبت واریز/برداشت از صندوق"""
    agent_id = get_agent_id(user, db)
    if agent_id is None:
        agent_id = data.get("agent_id")
    
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(CashTransaction).order_by(CashTransaction.id.desc()).first()
    seq = (last.id + 1) if last else 1
    trans_num = f"CAS-{today}-{seq:04d}"
    
    account = db.query(BankAccount).filter(BankAccount.id == data["account_id"]).first()
    if not account:
        raise HTTPException(404, "حساب یافت نشد")
    
    amount = float(data["amount"])
    trans_type = data["transaction_type"]  # deposit | withdraw
    
    t = CashTransaction(
        transaction_number=trans_num,
        account_id=data["account_id"],
        transaction_type=trans_type,
        amount=amount,
        party_name=data.get("party_name"),
        customer_id=data.get("customer_id"),
        supplier_id=data.get("supplier_id"),
        payment_method=data.get("payment_method", "cash"),
        reference_type=data.get("reference_type"),
        reference_id=data.get("reference_id"),
        check_id=data.get("check_id"),
        transaction_date=data.get("transaction_date", today),
        description=data.get("description"),
        agent_id=agent_id,
    )
    db.add(t)
    
    # Update account balance
    if trans_type == "deposit":
        account.balance = float(account.balance or 0) + amount
    else:
        account.balance = float(account.balance or 0) - amount
    
    # Update customer balance if applicable
    if data.get("customer_id"):
        cust = db.query(Customer).filter(Customer.id == data["customer_id"]).first()
        if cust:
            if trans_type == "deposit":
                cust.current_balance = float(cust.current_balance or 0) + amount
                cust.total_paid = float(cust.total_paid or 0) + amount
            else:
                cust.current_balance = float(cust.current_balance or 0) - amount
    
    # Update supplier balance
    if data.get("supplier_id"):
        sup = db.query(Supplier).filter(Supplier.id == data["supplier_id"]).first()
        if sup:
            if trans_type == "withdraw":
                sup.current_balance = float(sup.current_balance or 0) - amount
            else:
                sup.current_balance = float(sup.current_balance or 0) + amount
    
    db.commit()
    db.refresh(t)
    return _cash_trans_out(t)


def _cash_trans_out(t):
    return {
        "id": t.id,
        "transaction_number": t.transaction_number,
        "account_id": t.account_id,
        "account_name": t.account.name if t.account else None,
        "transaction_type": t.transaction_type,
        "amount": float(t.amount),
        "party_name": t.party_name,
        "customer_id": t.customer_id,
        "supplier_id": t.supplier_id,
        "payment_method": t.payment_method,
        "reference_type": t.reference_type,
        "reference_id": t.reference_id,
        "transaction_date": t.transaction_date,
        "description": t.description,
        "created_at": t.created_at.isoformat() if t.created_at else None,
    }


# ============================================================================
# SETTLEMENTS - تسویه حساب
# ============================================================================

@router.get("/settlements")
def list_settlements(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    q = db.query(Settlement)
    agent_id = get_agent_id(user, db)
    if agent_id:
        q = q.filter(Settlement.agent_id == agent_id)
    total = q.count()
    items = q.order_by(Settlement.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_settlement_out(s) for s in items], "total": total}


@router.post("/settlements")
def create_settlement(data: dict, user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """تسویه حساب با مشتری"""
    agent_id = get_agent_id(user, db)
    if agent_id is None:
        agent_id = data.get("agent_id")
    
    customer = db.query(Customer).filter(Customer.id == data["customer_id"]).first()
    if not customer:
        raise HTTPException(404, "مشتری یافت نشد")
    
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(Settlement).order_by(Settlement.id.desc()).first()
    seq = (last.id + 1) if last else 1
    set_num = f"SET-{today}-{seq:04d}"
    
    prev_balance = float(customer.current_balance or 0)
    settlement_amount = float(data["amount"])
    new_balance = prev_balance - settlement_amount
    
    s = Settlement(
        settlement_number=set_num,
        customer_id=data["customer_id"],
        agent_id=agent_id,
        previous_balance=prev_balance,
        settlement_amount=settlement_amount,
        settlement_method=data["method"],  # cash | check | bank_transfer | offset
        new_balance=new_balance,
        note=data.get("note"),
        settlement_date=data.get("settlement_date", today),
    )
    db.add(s)
    
    customer.current_balance = new_balance
    
    db.commit()
    db.refresh(s)
    return _settlement_out(s)


def _settlement_out(s):
    return {
        "id": s.id,
        "settlement_number": s.settlement_number,
        "customer_id": s.customer_id,
        "customer_name": s.customer.name if s.customer else None,
        "agent_id": s.agent_id,
        "previous_balance": float(s.previous_balance or 0),
        "settlement_amount": float(s.settlement_amount or 0),
        "settlement_method": s.settlement_method,
        "new_balance": float(s.new_balance or 0),
        "note": s.note,
        "settlement_date": s.settlement_date,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


# ============================================================================
# COMPREHENSIVE REPORTS - گزارش‌های جامع
# ============================================================================

@router.get("/reports/sales-daily")
def report_sales_daily(
    date_from: str = None, date_to: str = None,
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """گزارش فروش روزانه"""
    q = db.query(
        func.strftime("%Y-%m-%d", ManualInvoice.created_at).label("date"),
        func.count(ManualInvoice.id).label("count"),
        func.sum(ManualInvoice.total).label("total"),
        func.sum(ManualInvoice.discount_amount).label("discount"),
    ).filter(ManualInvoice.status != "cancelled")
    if date_from:
        q = q.filter(ManualInvoice.created_at >= date_from)
    if date_to:
        q = q.filter(ManualInvoice.created_at <= date_to)
    rows = q.group_by(func.strftime("%Y-%m-%d", ManualInvoice.created_at)).order_by(func.strftime("%Y-%m-%d", ManualInvoice.created_at).desc()).limit(30).all()
    return {"items": [{"date": r.date, "count": r.count, "total": float(r.total or 0), "discount": float(r.discount or 0)} for r in rows]}


@router.get("/reports/agent-performance")
def report_agent_performance(user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """گزارش عملکرد کارشناسان"""
    rows = db.query(
        SalesAgent.id,
        User.name, User.family,
        func.count(ManualInvoice.id).label("invoices_count"),
        func.sum(ManualInvoice.total).label("total_sales"),
        func.sum(ManualInvoice.discount_amount).label("total_discount"),
    ).join(User, SalesAgent.user_id == User.id
    ).outerjoin(ManualInvoice, ManualInvoice.agent_id == SalesAgent.id
    ).filter(ManualInvoice.status != "cancelled"
    ).group_by(SalesAgent.id).all()
    
    return {"items": [{
        "agent_id": r.id,
        "agent_name": f"{r.name} {r.family}",
        "invoices_count": r.invoices_count or 0,
        "total_sales": float(r.total_sales or 0),
        "total_discount": float(r.total_discount or 0),
    } for r in rows]}


@router.get("/reports/profit-loss")
def report_profit_loss(
    date_from: str = None, date_to: str = None,
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """گزارش سود و زیان"""
    # Sales
    sales_q = db.query(ManualInvoice).filter(ManualInvoice.status != "cancelled")
    if date_from: sales_q = sales_q.filter(ManualInvoice.created_at >= date_from)
    if date_to: sales_q = sales_q.filter(ManualInvoice.created_at <= date_to)
    sales = sales_q.all()
    
    total_sales = sum(float(i.total or 0) for i in sales)
    total_discount = sum(float(i.discount_amount or 0) for i in sales)
    
    # Cost of goods sold
    total_cost = 0
    for inv in sales:
        for item in inv.items:
            if item.product:
                total_cost += float(item.product.cost or 0) * float(item.quantity)
    
    gross_profit = total_sales - total_cost
    total_expenses = sum(float(i.shipping_cost or 0) + float(i.tax_amount or 0) for i in sales)
    net_profit = gross_profit - total_expenses
    
    # Purchases
    purchases_q = db.query(PurchaseInvoice).filter(PurchaseInvoice.status != "cancelled")
    if date_from: purchases_q = purchases_q.filter(PurchaseInvoice.created_at >= date_from)
    if date_to: purchases_q = purchases_q.filter(PurchaseInvoice.created_at <= date_to)
    purchases = purchases_q.all()
    total_purchases = sum(float(p.total or 0) for p in purchases)
    
    return {
        "total_sales": total_sales,
        "total_discount": total_discount,
        "total_cost": total_cost,
        "gross_profit": gross_profit,
        "total_expenses": total_expenses,
        "net_profit": net_profit,
        "total_purchases": total_purchases,
        "sales_count": len(sales),
        "purchases_count": len(purchases),
    }


@router.get("/reports/customer-balance")
def report_customer_balance(
    tier: str = "",
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """گزارش بدهکاران و بستانکاران"""
    q = db.query(Customer).filter(Customer.is_active == True)
    if tier:
        q = q.filter(Customer.tier == tier)
    items = q.all()
    
    out = []
    total_debt = 0  # بدهکاران (ما بستانکاریم)
    total_credit = 0  # بستانکاران (ما بدهکاریم)
    
    for c in items:
        balance = float(c.current_balance or 0)
        if balance < 0:
            total_debt += abs(balance)
            status = "debtor"  # مشتری بدهکار
        elif balance > 0:
            total_credit += balance
            status = "creditor"  # مشتری بستانکار
        else:
            status = "settled"
        
        out.append({
            "id": c.id, "code": c.code, "name": c.name,
            "phone": c.phone, "tier": c.tier,
            "balance": balance, "status": status,
            "credit_limit": float(c.credit_limit or 0),
            "total_purchases": float(c.total_purchases or 0),
        })
    
    out.sort(key=lambda x: abs(x["balance"]), reverse=True)
    return {
        "items": out,
        "total_debt": total_debt,
        "total_credit": total_credit,
        "total_customers": len(out),
    }


@router.get("/reports/best-sellers")
def report_best_sellers(
    limit: int = Query(10, ge=1, le=50),
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """پرفروش‌ترین کالاها"""
    rows = db.query(
        Product.name, Product.image, Product.code,
        func.sum(ManualInvoiceItem.quantity).label("qty"),
        func.sum(ManualInvoiceItem.total_price).label("revenue"),
    ).join(ManualInvoiceItem, ManualInvoiceItem.product_id == Product.id
    ).join(ManualInvoice, ManualInvoiceItem.invoice_id == ManualInvoice.id
    ).filter(ManualInvoice.status != "cancelled"
    ).group_by(Product.id
    ).order_by(func.sum(ManualInvoiceItem.quantity).desc()).limit(limit).all()
    
    return {"items": [{
        "name": r.name, "image": r.image, "code": r.code,
        "qty": float(r.qty or 0), "revenue": float(r.revenue or 0),
    } for r in rows]}


@router.get("/reports/checks-calendar")
def report_checks_calendar(
    days_ahead: int = Query(30, ge=1, le=180),
    user: User = Depends(require_agent), db: Session = Depends(get_db),
):
    """تقویم سررسید چک‌ها"""
    from datetime import datetime, timedelta
    today = datetime.utcnow()
    
    checks = db.query(Check).filter(Check.status == "pending").all()
    items = []
    for c in checks:
        try:
            due = datetime.strptime(c.due_date, "%Y-%m-%d")
        except:
            continue
        days_left = (due - today).days
        if days_left <= days_ahead:
            items.append({
                "id": c.id,
                "check_number": c.check_number,
                "check_type": c.check_type,
                "party_name": c.party_name,
                "amount": float(c.amount),
                "due_date": c.due_date,
                "days_left": days_left,
                "status": "overdue" if days_left < 0 else "due_soon" if days_left <= 7 else "normal",
            })
    
    items.sort(key=lambda x: x["days_left"])
    return {"items": items, "total_amount": sum(i["amount"] for i in items)}


@router.get("/reports/dashboard")
def agent_dashboard(user: User = Depends(require_agent), db: Session = Depends(get_db)):
    """داشبورد کامل کارشناس"""
    agent_id = get_agent_id(user, db)
    
    # Filters
    inv_filter = ManualInvoice.agent_id == agent_id if agent_id else True
    pur_filter = PurchaseInvoice.agent_id == agent_id if agent_id else True
    
    counts = {
        "invoices": db.query(ManualInvoice).filter(inv_filter, ManualInvoice.status != "cancelled").count(),
        "pre_invoices": db.query(PreInvoice).filter(PreInvoice.agent_id == agent_id if agent_id else True).count(),
        "receipts": db.query(CashReceipt).filter(CashReceipt.agent_id == agent_id if agent_id else True).count(),
        "shipments": db.query(Shipment).filter(Shipment.agent_id == agent_id if agent_id else True).count(),
        "customers": db.query(Customer).filter(Customer.agent_id == agent_id if agent_id else True, Customer.is_active == True).count(),
        "purchase_invoices": db.query(PurchaseInvoice).filter(pur_filter, PurchaseInvoice.status != "cancelled").count(),
        "pending_checks": db.query(Check).filter(Check.agent_id == agent_id if agent_id else True, Check.status == "pending").count(),
        "suppliers": db.query(Supplier).count(),
    }
    
    total_sales = db.query(func.sum(ManualInvoice.total)).filter(inv_filter, ManualInvoice.status != "cancelled").scalar() or 0
    total_purchases = db.query(func.sum(PurchaseInvoice.total)).filter(pur_filter, PurchaseInvoice.status != "cancelled").scalar() or 0
    total_receipts = db.query(func.sum(CashReceipt.amount)).filter(CashReceipt.agent_id == agent_id if agent_id else True).scalar() or 0
    
    # Recent
    recent_invoices = db.query(ManualInvoice).filter(inv_filter).order_by(ManualInvoice.created_at.desc()).limit(5).all()
    recent_purchases = db.query(PurchaseInvoice).filter(pur_filter).order_by(PurchaseInvoice.created_at.desc()).limit(5).all()
    
    # Top customers
    top_customers = db.query(
        Customer.name, Customer.code, Customer.tier,
        func.sum(ManualInvoice.total).label("total"),
    ).join(ManualInvoice, ManualInvoice.customer_user_id == Customer.id
    ).filter(inv_filter, ManualInvoice.status != "cancelled"
    ).group_by(Customer.id).order_by(func.sum(ManualInvoice.total).desc()).limit(5).all()
    
    return {
        "counts": counts,
        "total_sales": float(total_sales),
        "total_purchases": float(total_purchases),
        "total_receipts": float(total_receipts),
        "recent_invoices": [_invoice_out(inv, db) for inv in recent_invoices],
        "recent_purchases": [_purchase_out(p, db) for p in recent_purchases],
        "top_customers": [{"name": c.name, "code": c.code, "tier": c.tier, "total": float(c.total or 0)} for c in top_customers],
    }
