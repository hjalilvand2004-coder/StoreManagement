"""Cart, Order, Payment routes"""
import json, secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import (
    get_db, User, Product, Cart, CartItem, Order, OrderItem, Payment,
    Address, DiscountCode, WalletTransaction, ORDER_STATUS
)
from auth import get_current_user, require_admin, require_delivery, require_customer
from schemas import (
    CartOut, AddToCart, UpdateCart,
    OrderOut, CheckoutIn, OrderStatusUpdate, AssignDelivery,
    MessageOut,
)

router = APIRouter(prefix="/api/orders", tags=["سفارش و سبد خرید"])


# ============ Cart ============

def _get_or_create_cart(user: User, db: Session) -> Cart:
    cart = db.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        cart = Cart(user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def _cart_total(cart: Cart) -> float:
    total = 0.0
    for item in cart.items:
        p = item.product
        if p:
            price = float(p.discount_price) if p.discount_price and p.discount_price > 0 else float(p.price)
            total += price * float(item.quantity)
    return total


@router.get("/cart", response_model=CartOut)
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    return _cart_to_out(cart)


@router.post("/cart/items", response_model=CartOut)
def add_to_cart(payload: AddToCart, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == payload.product_id).first()
    if not p or not p.is_active:
        raise HTTPException(404, "محصول یافت نشد")
    if p.stock < payload.quantity:
        raise HTTPException(400, f"موجودی کافی نیست. موجودی: {p.stock}")

    cart = _get_or_create_cart(user, db)
    existing = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == payload.product_id).first()
    if existing:
        existing.quantity += payload.quantity
    else:
        ci = CartItem(cart_id=cart.id, product_id=payload.product_id, quantity=payload.quantity)
        db.add(ci)
    db.commit()
    db.refresh(cart)
    return _cart_to_out(cart)


@router.put("/cart/items/{product_id}", response_model=CartOut)
def update_cart_item(product_id: int, payload: UpdateCart, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    ci = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == product_id).first()
    if not ci:
        raise HTTPException(404, "آیتم در سبد یافت نشد")
    if payload.quantity <= 0:
        db.delete(ci)
    else:
        ci.quantity = payload.quantity
    db.commit()
    db.refresh(cart)
    return _cart_to_out(cart)


@router.delete("/cart/items/{product_id}", response_model=CartOut)
def delete_cart_item(product_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    ci = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == product_id).first()
    if ci:
        db.delete(ci)
        db.commit()
    db.refresh(cart)
    return _cart_to_out(cart)


@router.delete("/cart", response_model=MessageOut)
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    return MessageOut(message="سبد پاک شد")


def _cart_to_out(cart: Cart) -> dict:
    items_out = []
    for ci in cart.items:
        item_data = {
            "id": ci.id,
            "product_id": ci.product_id,
            "quantity": float(ci.quantity),
        }
        if ci.product:
            item_data["product"] = {
                "id": ci.product.id,
                "code": ci.product.code,
                "name": ci.product.name,
                "slug": ci.product.slug,
                "price": float(ci.product.price),
                "discount_price": float(ci.product.discount_price) if ci.product.discount_price else None,
                "image": ci.product.image,
                "unit": ci.product.unit,
                "stock": float(ci.product.stock),
            }
        items_out.append(item_data)
    total = sum(
        (float(i["product"]["discount_price"]) if i["product"].get("discount_price") else float(i["product"]["price"])) * i["quantity"]
        for i in items_out if i.get("product")
    )
    return {
        "id": cart.id,
        "items": items_out,
        "total": total,
        "total_items": len(items_out),
    }


# ============ Checkout & Orders ============

def _generate_order_number(db: Session) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(Order).order_by(Order.id.desc()).first()
    seq = (last.id + 1) if last else 1
    return f"OR-{today}-{seq:04d}"


@router.post("/checkout", response_model=OrderOut)
def checkout(payload: CheckoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    if not cart.items:
        raise HTTPException(400, "سبد خرید شما خالی است")

    # Validate address
    addr = db.query(Address).filter(Address.id == payload.address_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(400, "آدرس نامعتبر است")

    # Calculate totals
    subtotal = 0.0
    items_snapshot = []
    for ci in cart.items:
        p = ci.product
        if not p:
            continue
        price = float(p.discount_price) if p.discount_price and p.discount_price > 0 else float(p.price)
        line_total = price * float(ci.quantity)
        subtotal += line_total
        items_snapshot.append({
            "product_id": p.id,
            "product_name": p.name,
            "product_code": p.code,
            "quantity": float(ci.quantity),
            "unit_price": price,
            "total_price": line_total,
            "product_image": p.image,
        })

    # Discount code
    discount_amount = 0.0
    discount_code_obj = None
    if payload.discount_code:
        discount_code_obj = db.query(DiscountCode).filter(DiscountCode.code == payload.discount_code, DiscountCode.is_active == True).first()
        if not discount_code_obj:
            raise HTTPException(400, "کد تخفیف نامعتبر است")
        if discount_code_obj.expires_at and discount_code_obj.expires_at < datetime.utcnow():
            raise HTTPException(400, "کد تخفیف منقضی شده است")
        if discount_code_obj.used_count >= discount_code_obj.max_uses:
            raise HTTPException(400, "کد تخفیف به حداکثر رسیده است")
        if subtotal < float(discount_code_obj.min_order):
            raise HTTPException(400, f"حداقل سفارش برای این کد: {discount_code_obj.min_order}")
        if discount_code_obj.type == "percent":
            discount_amount = subtotal * float(discount_code_obj.value) / 100
        else:
            discount_amount = float(discount_code_obj.value)

    # Shipping cost (mock)
    shipping_cost = 50000 if payload.shipping_method == "standard" else 120000
    if subtotal >= 500000:  # free shipping over 500k
        shipping_cost = 0
    tax = 0  # Iran VAT not applicable for now
    total = subtotal - discount_amount + shipping_cost + tax

    # Payment method validation
    if payload.payment_method == "wallet":
        if float(user.wallet_balance or 0) < total:
            raise HTTPException(400, "موجودی کیف پول کافی نیست")

    # Create order
    addr_snapshot = {
        "title": addr.title, "province": addr.province, "city": addr.city,
        "address": addr.address, "postal_code": addr.postal_code, "phone": addr.phone or user.phone,
    }
    order = Order(
        order_number=_generate_order_number(db),
        user_id=user.id,
        status="pending",
        items_json=json.dumps(items_snapshot, ensure_ascii=False),
        items_count=len(items_snapshot),
        subtotal=subtotal,
        discount=discount_amount,
        shipping_cost=shipping_cost,
        tax=tax,
        total=total,
        address_snapshot=json.dumps(addr_snapshot, ensure_ascii=False),
        shipping_method=payload.shipping_method,
        payment_method=payload.payment_method,
        payment_status="unpaid" if payload.payment_method != "cod" else "cod",
        note=payload.note,
        discount_code=payload.discount_code,
    )
    db.add(order)
    db.flush()

    # Create order items
    for snap in items_snapshot:
        oi = OrderItem(
            order_id=order.id,
            product_id=snap["product_id"],
            product_name=snap["product_name"],
            product_code=snap["product_code"],
            quantity=snap["quantity"],
            unit_price=snap["unit_price"],
            total_price=snap["total_price"],
            product_image=snap["product_image"],
        )
        db.add(oi)
        # Decrement stock + increment sold_count
        p = db.query(Product).filter(Product.id == snap["product_id"]).first()
        if p:
            p.stock = float(p.stock or 0) - float(snap["quantity"])
            p.sold_count = float(p.sold_count or 0) + float(snap["quantity"])

    # Discount code increment
    if discount_code_obj:
        discount_code_obj.used_count = (discount_code_obj.used_count or 0) + 1

    # Wallet payment: deduct + transaction
    if payload.payment_method == "wallet":
        user.wallet_balance = float(user.wallet_balance or 0) - total
        wt = WalletTransaction(
            user_id=user.id, amount=-total, type="order_payment",
            description=f"پرداخت سفارش {order.order_number}", order_id=order.id,
        )
        db.add(wt)
        order.payment_status = "paid"
        order.status = "confirmed"  # auto-confirm when paid by wallet

    # Clear cart
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

    db.commit()
    db.refresh(order)
    return _order_out(order, db, user)


@router.get("/my", response_model=list[OrderOut])
def my_orders(
    status: str = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Order).filter(Order.user_id == user.id)
    if status:
        q = q.filter(Order.status == status)
    items = q.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [_order_out(o, db, user) for o in items]


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    if o.user_id != user.id and user.role not in ("admin", "delivery"):
        raise HTTPException(403, "دسترسی غیرمجاز")
    return _order_out(o, db, user)


# ============ Admin: order management ============

@router.get("/", response_model=list[OrderOut])
def list_orders(
    status: str = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Order)
    if status:
        q = q.filter(Order.status == status)
    if search:
        q = q.filter(Order.order_number.like(f"%{search}%"))
    items = q.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [_order_out(o, db) for o in items]


@router.put("/{order_id}/status", response_model=OrderOut)
def update_order_status(order_id: int, payload: OrderStatusUpdate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    if payload.status not in ORDER_STATUS:
        raise HTTPException(400, f"وضعیت نامعتبر. وضعیت‌های مجاز: {list(ORDER_STATUS.keys())}")
    o.status = payload.status
    if payload.note:
        o.admin_note = payload.note
    # update status history
    history = json.loads(o.status_history or "[]")
    history.append({"status": payload.status, "at": datetime.utcnow().isoformat(), "by": admin.id})
    o.status_history = json.dumps(history, ensure_ascii=False)
    # timestamps
    if payload.status == "shipping":
        o.picked_at = datetime.utcnow()
    elif payload.status == "delivered":
        o.delivered_at = datetime.utcnow()
    db.commit()
    db.refresh(o)
    return _order_out(o, db)


@router.put("/{order_id}/assign-delivery", response_model=OrderOut)
def assign_delivery(order_id: int, payload: AssignDelivery, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    delivery = db.query(User).filter(User.id == payload.delivery_id, User.role == "delivery").first()
    if not delivery:
        raise HTTPException(400, "پیک یافت نشد")
    o.delivery_id = delivery.id
    o.assigned_at = datetime.utcnow()
    db.commit()
    db.refresh(o)
    return _order_out(o, db)


@router.get("/delivery/assigned", response_model=list[OrderOut])
def delivery_assigned_orders(
    delivery: User = Depends(require_delivery),
    db: Session = Depends(get_db),
):
    q = db.query(Order).filter(Order.delivery_id == delivery.id)
    if delivery.role == "admin":
        q = db.query(Order).filter(Order.delivery_id.isnot(None))
    items = q.order_by(Order.created_at.desc()).all()
    return [_order_out(o, db, delivery) for o in items]


@router.put("/{order_id}/delivered", response_model=OrderOut)
def mark_delivered(order_id: int, user: User = Depends(require_delivery), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    if user.role != "admin" and o.delivery_id != user.id:
        raise HTTPException(403, "این سفارش به شما اختصاص ندارد")
    o.status = "delivered"
    o.delivered_at = datetime.utcnow()
    db.commit()
    db.refresh(o)
    return _order_out(o, db)


# ============ Payment (mock Zarinpal) ============

@router.post("/payments/request")
def payment_request(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Mock Zarinpal-like payment request"""
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    if o.user_id != user.id and user.role != "admin":
        raise HTTPException(403, "دسترسی غیرمجاز")
    if o.payment_status == "paid":
        raise HTTPException(400, "این سفارش قبلاً پرداخت شده است")

    authority = secrets.token_hex(16)
    payment = Payment(
        order_id=o.id, amount=o.total, method="online",
        status="pending", authority=authority, gateway="zarinpal-mock",
    )
    db.add(payment)
    db.commit()

    # Mock: return a fake payment URL
    return {
        "authority": authority,
        "payment_url": f"/payment/pay?authority={authority}",
        "amount": float(o.total),
        "description": f"پرداخت سفارش {o.order_number}",
    }


@router.post("/payments/verify")
def payment_verify(authority: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Mock verify - always succeeds in sandbox mode"""
    payment = db.query(Payment).filter(Payment.authority == authority).first()
    if not payment:
        raise HTTPException(404, "پرداخت یافت نشد")
    if payment.status == "success":
        raise HTTPException(400, "پرداخت قبلاً تأیید شده است")

    # Mock: always succeed in sandbox
    payment.status = "success"
    payment.ref_id = "REF" + secrets.token_hex(8).upper()
    payment.paid_at = datetime.utcnow()

    order = payment.order
    order.payment_status = "paid"
    order.status = "confirmed"  # auto-confirm on payment success

    db.commit()
    return {
        "status": "success",
        "ref_id": payment.ref_id,
        "order_id": order.id,
        "order_number": order.order_number,
    }


# ============ Helpers ============

def _order_out(o: Order, db: Session, user: User = None) -> dict:
    out = OrderOut.model_validate(o).model_dump()
    out["status_label"] = ORDER_STATUS.get(o.status, o.status)
    # Items
    out["items"] = []
    for oi in o.items:
        item = {
            "id": oi.id,
            "product_id": oi.product_id,
            "product_name": oi.product_name,
            "product_code": oi.product_code,
            "quantity": float(oi.quantity),
            "unit_price": float(oi.unit_price),
            "total_price": float(oi.total_price),
            "product_image": oi.product_image,
        }
        out["items"].append(item)
    # delivery name
    if o.delivery:
        out["delivery_name"] = f"{o.delivery.name or ''} {o.delivery.family or ''}".strip()
    # address snapshot parsed
    if o.address_snapshot:
        try:
            out["address"] = json.loads(o.address_snapshot)
        except:
            out["address"] = None
    return out
