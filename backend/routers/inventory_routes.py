"""Inventory Management API - مدیریت کامل انبار"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from datetime import datetime
from database import (
    get_db, User, Product, Category,
    Warehouse, InventoryTransaction, StockTake, StockTakeItem,
)
from auth import get_current_user, require_role
import secrets

router = APIRouter(prefix="/api/inventory", tags=["انبارداری"])

def require_warehouse_access(user: User = Depends(get_current_user)):
    if user.role not in ("admin", "sales_agent", "warehouse"):
        raise HTTPException(403, "دسترسی غیرمجاز")
    return user


# ============ WAREHOUSES ============

@router.get("/warehouses")
def list_warehouses(user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """لیست انبارها"""
    items = db.query(Warehouse).filter(Warehouse.is_active == True).all()
    out = []
    for w in items:
        # Get product count
        products_count = db.query(InventoryTransaction).filter(
            InventoryTransaction.warehouse_id == w.id
        ).distinct(InventoryTransaction.product_id).count()
        out.append({
            "id": w.id, "code": w.code, "name": w.name,
            "address": w.address, "manager": w.manager, "phone": w.phone,
            "products_count": products_count,
        })
    return out


@router.post("/warehouses")
def create_warehouse(data: dict, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    w = Warehouse(**data)
    db.add(w); db.commit(); db.refresh(w)
    return {"id": w.id, "code": w.code, "name": w.name}


# ============ STOCK BALANCE ============

@router.get("/stock")
def list_stock(
    warehouse_id: int = None,
    product_id: int = None,
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    search: str = "",
    user: User = Depends(require_warehouse_access), db: Session = Depends(get_db),
):
    """موجودی انبارها با محاسبه از تراکنش‌ها"""
    # Calculate stock per product per warehouse
    q = db.query(
        InventoryTransaction.product_id,
        InventoryTransaction.warehouse_id,
        func.sum(InventoryTransaction.quantity).label("qty"),
    )
    if warehouse_id:
        q = q.filter(InventoryTransaction.warehouse_id == warehouse_id)
    if product_id:
        q = q.filter(InventoryTransaction.product_id == product_id)
    q = q.group_by(InventoryTransaction.product_id, InventoryTransaction.warehouse_id)
    
    # Filter by product name if search
    if search:
        q = q.join(Product, InventoryTransaction.product_id == Product.id).filter(
            or_(Product.name.like(f"%{search}%"), Product.code.like(f"%{search}%"))
        )
    
    rows = q.all()
    items = []
    for r in rows:
        p = db.query(Product).filter(Product.id == r.product_id).first()
        w = db.query(Warehouse).filter(Warehouse.id == r.warehouse_id).first()
        if not p or not w:
            continue
        qty = float(r.qty or 0)
        if qty == 0:
            continue
        items.append({
            "product_id": r.product_id,
            "product_name": p.name,
            "product_code": p.code,
            "product_image": p.image,
            "warehouse_id": r.warehouse_id,
            "warehouse_name": w.name,
            "warehouse_code": w.code,
            "quantity": qty,
            "unit_price": float(p.price or 0),
            "total_value": qty * float(p.price or 0),
        })
    
    total = len(items)
    start = (page - 1) * page_size
    items = items[start:start + page_size]
    return {"items": items, "total": total}


# ============ INVENTORY TRANSACTIONS ============

@router.get("/transactions")
def list_transactions(
    warehouse_id: int = None, product_id: int = None, transaction_type: str = "",
    page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
    user: User = Depends(require_warehouse_access), db: Session = Depends(get_db),
):
    """لیست تراکنش‌های انبار (رسید/حواله)"""
    q = db.query(InventoryTransaction)
    if warehouse_id:
        q = q.filter(InventoryTransaction.warehouse_id == warehouse_id)
    if product_id:
        q = q.filter(InventoryTransaction.product_id == product_id)
    if transaction_type:
        q = q.filter(InventoryTransaction.transaction_type == transaction_type)
    total = q.count()
    items = q.order_by(InventoryTransaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [{
            "id": t.id,
            "transaction_number": t.transaction_number,
            "transaction_type": t.transaction_type,
            "warehouse_id": t.warehouse_id,
            "warehouse_name": t.warehouse.name if t.warehouse else None,
            "product_id": t.product_id,
            "product_name": t.product.name if t.product else None,
            "quantity": float(t.quantity),
            "unit_price": float(t.unit_price or 0),
            "reference_type": t.reference_type,
            "reference_id": t.reference_id,
            "transfer_to_warehouse_id": t.transfer_to_warehouse_id,
            "note": t.note,
            "transaction_date": t.transaction_date,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        } for t in items],
        "total": total,
    }


@router.post("/transactions")
def create_transaction(data: dict, user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """ثبت تراکنش انبار (رسید/حواله/انتقال/تعدیل)"""
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(InventoryTransaction).order_by(InventoryTransaction.id.desc()).first()
    seq = (last.id + 1) if last else 1
    trans_num = f"INV-{today}-{seq:04d}"
    
    transaction_type = data["transaction_type"]  # receipt | issue | transfer_in | transfer_out | adjustment
    qty = float(data["quantity"])
    
    # For issue/transfer_out, quantity should be negative
    if transaction_type in ("issue", "transfer_out", "adjustment") and qty > 0:
        qty = -qty
    
    t = InventoryTransaction(
        transaction_number=trans_num,
        transaction_type=transaction_type,
        warehouse_id=data["warehouse_id"],
        product_id=data["product_id"],
        quantity=qty,
        unit_price=data.get("unit_price"),
        reference_type=data.get("reference_type"),
        reference_id=data.get("reference_id"),
        transfer_to_warehouse_id=data.get("transfer_to_warehouse_id"),
        note=data.get("note"),
        transaction_date=data.get("transaction_date", today),
    )
    db.add(t)
    
    # For transfer, create counterpart transaction
    if transaction_type == "transfer_out" and data.get("transfer_to_warehouse_id"):
        seq2 = seq + 1
        trans_num2 = f"INV-{today}-{seq2:04d}"
        t2 = InventoryTransaction(
            transaction_number=trans_num2,
            transaction_type="transfer_in",
            warehouse_id=data["transfer_to_warehouse_id"],
            product_id=data["product_id"],
            quantity=abs(qty),
            unit_price=data.get("unit_price"),
            reference_type="transfer",
            reference_id=trans_num,
            note=f"انتقال از انبار {t.warehouse.name if t.warehouse else ''}",
            transaction_date=data.get("transaction_date", today),
        )
        db.add(t2)
    
    db.commit()
    db.refresh(t)
    return {"id": t.id, "transaction_number": t.transaction_number}


# ============ STOCK TAKES - انبارگردانی ============

@router.get("/stock-takes")
def list_stock_takes(
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(require_warehouse_access), db: Session = Depends(get_db),
):
    """لیست انبارگردانی‌ها"""
    items = db.query(StockTake).order_by(StockTake.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [{
            "id": s.id,
            "take_number": s.take_number,
            "warehouse_id": s.warehouse_id,
            "warehouse_name": s.warehouse.name if s.warehouse else None,
            "start_date": s.start_date,
            "end_date": s.end_date,
            "status": s.status,
            "note": s.note,
            "items_count": len(s.items),
            "created_at": s.created_at.isoformat() if s.created_at else None,
        } for s in items],
    }


@router.get("/stock-takes/{take_id}")
def get_stock_take(take_id: int, user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """جزئیات انبارگردانی"""
    s = db.query(StockTake).filter(StockTake.id == take_id).first()
    if not s:
        raise HTTPException(404, "یافت نشد")
    return {
        "id": s.id,
        "take_number": s.take_number,
        "warehouse_id": s.warehouse_id,
        "warehouse_name": s.warehouse.name if s.warehouse else None,
        "start_date": s.start_date,
        "end_date": s.end_date,
        "status": s.status,
        "note": s.note,
        "items": [{
            "id": it.id,
            "product_id": it.product_id,
            "product_name": it.product.name if it.product else None,
            "system_quantity": float(it.system_quantity),
            "counted_quantity": float(it.counted_quantity),
            "difference": float(it.difference),
            "note": it.note,
        } for it in s.items],
    }


@router.post("/stock-takes")
def create_stock_take(data: dict, user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """شروع انبارگردانی جدید"""
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(StockTake).order_by(StockTake.id.desc()).first()
    seq = (last.id + 1) if last else 1
    take_num = f"STK-{today}-{seq:04d}"
    
    s = StockTake(
        take_number=take_num,
        warehouse_id=data["warehouse_id"],
        start_date=data.get("start_date", today),
        status="in_progress",
        note=data.get("note"),
    )
    db.add(s)
    db.flush()
    
    # Auto-populate with current system stock for all products in warehouse
    warehouse_id = data["warehouse_id"]
    stock_rows = db.query(
        InventoryTransaction.product_id,
        func.sum(InventoryTransaction.quantity).label("qty"),
    ).filter(InventoryTransaction.warehouse_id == warehouse_id
    ).group_by(InventoryTransaction.product_id).all()
    
    for row in stock_rows:
        p = db.query(Product).filter(Product.id == row.product_id).first()
        if p:
            db.add(StockTakeItem(
                stock_take_id=s.id,
                product_id=row.product_id,
                system_quantity=float(row.qty or 0),
                counted_quantity=0,  # to be filled during count
                difference=0,
            ))
    
    db.commit()
    db.refresh(s)
    return {"id": s.id, "take_number": s.take_number}


@router.put("/stock-takes/{take_id}/items/{item_id}")
def update_stock_take_item(
    take_id: int, item_id: int, data: dict,
    user: User = Depends(require_warehouse_access), db: Session = Depends(get_db),
):
    """ثبت تعداد شمارش شده برای یک قلم در انبارگردانی"""
    item = db.query(StockTakeItem).filter(StockTakeItem.id == item_id, StockTakeItem.stock_take_id == take_id).first()
    if not item:
        raise HTTPException(404, "قلم یافت نشد")
    counted = float(data.get("counted_quantity", 0))
    item.counted_quantity = counted
    item.difference = counted - float(item.system_quantity or 0)
    if data.get("note"):
        item.note = data["note"]
    db.commit()
    return {"id": item.id, "difference": float(item.difference)}


@router.put("/stock-takes/{take_id}/complete")
def complete_stock_take(take_id: int, user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """تکمیل انبارگردانی و ثبت تعدیل‌ها"""
    s = db.query(StockTake).filter(StockTake.id == take_id).first()
    if not s:
        raise HTTPException(404, "یافت نشد")
    if s.status == "completed":
        raise HTTPException(400, "قبلاً تکمیل شده")
    
    # For each item with difference, create adjustment transaction
    today = datetime.utcnow().strftime("%Y%m%d")
    for item in s.items:
        if item.difference != 0:
            last = db.query(InventoryTransaction).order_by(InventoryTransaction.id.desc()).first()
            seq = (last.id + 1) if last else 1
            trans_num = f"INV-{today}-{seq:04d}"
            db.add(InventoryTransaction(
                transaction_number=trans_num,
                transaction_type="adjustment",
                warehouse_id=s.warehouse_id,
                product_id=item.product_id,
                quantity=float(item.difference),
                reference_type="stock_take",
                reference_id=s.take_number,
                note=f"تعدیل انبارگردانی {s.take_number}",
                transaction_date=today,
            ))
    
    s.status = "completed"
    s.end_date = today
    db.commit()
    return {"id": s.id, "status": "completed"}


# ============ INVENTORY REPORTS ============

@router.get("/reports/stock-value")
def stock_value_report(
    warehouse_id: int = None,
    user: User = Depends(require_warehouse_access), db: Session = Depends(get_db),
):
    """گزارش ارزش موجودی"""
    q = db.query(
        InventoryTransaction.product_id,
        InventoryTransaction.warehouse_id,
        func.sum(InventoryTransaction.quantity).label("qty"),
    )
    if warehouse_id:
        q = q.filter(InventoryTransaction.warehouse_id == warehouse_id)
    q = q.group_by(InventoryTransaction.product_id, InventoryTransaction.warehouse_id)
    
    items = []
    total_value = 0
    for r in q.all():
        p = db.query(Product).filter(Product.id == r.product_id).first()
        w = db.query(Warehouse).filter(Warehouse.id == r.warehouse_id).first()
        if not p or not w:
            continue
        qty = float(r.qty or 0)
        if qty == 0:
            continue
        price = float(p.price or 0)
        value = qty * price
        total_value += value
        items.append({
            "product_id": r.product_id,
            "product_name": p.name,
            "product_code": p.code,
            "product_image": p.image,
            "warehouse_name": w.name,
            "quantity": qty,
            "unit_price": price,
            "value": value,
        })
    
    items.sort(key=lambda x: x["value"], reverse=True)
    return {"items": items, "total_value": total_value, "total_items": len(items)}


@router.get("/reports/low-stock")
def low_stock_report(user: User = Depends(require_warehouse_access), db: Session = Depends(get_db)):
    """گزارش کالاهای کم موجود"""
    items = db.query(Product).filter(Product.is_active == True, Product.stock <= Product.min_stock).all()
    return [{
        "id": p.id,
        "name": p.name,
        "code": p.code,
        "image": p.image,
        "stock": float(p.stock or 0),
        "min_stock": float(p.min_stock or 0),
        "unit": p.unit,
    } for p in items]
