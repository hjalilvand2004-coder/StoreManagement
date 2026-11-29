"""All API routes in one file for simplicity"""
import re, json, secrets
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from database import (
    get_db, User, Address, Category, Product, Review,
    Cart, CartItem, Order, OrderItem, Payment, DiscountCode, WalletTransaction,
    ORDER_STATUS, hash_password, verify_password,
)
from auth import (
    create_access_token, get_current_user, require_admin, require_delivery,
)
from schemas import (
    RegisterIn, LoginIn, UserOut, TokenOut, UserUpdate,
    AddressOut, AddressCreate,
    CategoryOut, CategoryCreate,
    ProductOut, ProductCreate,
    ReviewOut, ReviewCreate,
    AddToCart, UpdateCart,
    CheckoutIn, OrderStatusUpdate, AssignDelivery,
    WalletTopup, MessageOut,
)

router = APIRouter()


def slugify(text):
    s = re.sub(r"[\s/]+", "-", str(text).strip())
    s = re.sub(r"[^\u0600-\u06FFa-zA-Z0-9-]", "", s)
    return s.lower()[:50]


# ============ AUTH ============

PHONE_RE = re.compile(r"^09\d{9}$")


@router.post("/api/auth/register", response_model=TokenOut)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if not PHONE_RE.match(payload.phone):
        raise HTTPException(400, "شماره موبایل نامعتبر است")
    if len(payload.password) < 6:
        raise HTTPException(400, "رمز عبور حداقل ۶ کاراکتر")
    if db.query(User).filter(User.phone == payload.phone).first():
        raise HTTPException(400, "این شماره قبلاً ثبت شده")
    user = User(
        phone=payload.phone,
        password=hash_password(payload.password),
        name=payload.name, family=payload.family,
        role="customer",
    )
    db.add(user); db.commit(); db.refresh(user)
    return TokenOut(access_token=create_access_token(user.id, user.role), user=UserOut.model_validate(user))


@router.post("/api/auth/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == payload.phone).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(401, "شماره یا رمز اشتباه است")
    if not user.is_active:
        raise HTTPException(403, "حساب غیرفعال است")
    return TokenOut(access_token=create_access_token(user.id, user.role), user=UserOut.model_validate(user))


@router.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.put("/api/auth/me", response_model=UserOut)
def update_me(payload: UserUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
    db.commit(); db.refresh(user)
    return user


@router.get("/api/auth/addresses", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Address).filter(Address.user_id == user.id).all()


@router.post("/api/auth/addresses", response_model=AddressOut)
def add_address(payload: AddressCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user.id).update({"is_default": False})
    addr = Address(user_id=user.id, **payload.model_dump())
    db.add(addr); db.commit(); db.refresh(addr)
    return addr


@router.put("/api/auth/addresses/{addr_id}", response_model=AddressOut)
def update_address(addr_id: int, payload: AddressCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(Address).filter(Address.id == addr_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(404, "آدرس یافت نشد")
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user.id).update({"is_default": False})
    for k, v in payload.model_dump().items():
        setattr(addr, k, v)
    db.commit(); db.refresh(addr)
    return addr


@router.delete("/api/auth/addresses/{addr_id}", response_model=MessageOut)
def delete_address(addr_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(Address).filter(Address.id == addr_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(404, "آدرس یافت نشد")
    db.delete(addr); db.commit()
    return MessageOut(message="حذف شد")


# ============ CATALOG ============

@router.get("/api/catalog/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).filter(Category.is_active == True).order_by(Category.sort_order, Category.id).all()
    out = []
    for c in cats:
        d = CategoryOut.model_validate(c).model_dump()
        d["products_count"] = db.query(Product).filter(Product.category_id == c.id, Product.is_active == True).count()
        out.append(d)
    return out


@router.post("/api/catalog/categories", response_model=CategoryOut)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    slug = slugify(payload.name) + "-" + secrets.token_hex(2)
    cat = Category(**payload.model_dump(), slug=slug)
    db.add(cat); db.commit(); db.refresh(cat)
    return cat


@router.put("/api/catalog/categories/{cat_id}", response_model=CategoryOut)
def update_category(cat_id: int, payload: CategoryCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(404, "دسته یافت نشد")
    for k, v in payload.model_dump().items():
        setattr(cat, k, v)
    db.commit(); db.refresh(cat)
    return cat


@router.delete("/api/catalog/categories/{cat_id}", response_model=MessageOut)
def delete_category(cat_id: int, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(404, "یافت نشد")
    db.delete(cat); db.commit()
    return MessageOut(message="حذف شد")


def _product_out(p, db):
    out = ProductOut.model_validate(p).model_dump()
    out["category_name"] = p.category.name if p.category else None
    out["category_icon"] = p.category.icon if p.category else None
    out["category_color"] = p.category.color if p.category else None
    out["effective_price"] = float(p.discount_price) if p.discount_price and p.discount_price > 0 else float(p.price)
    out["discount_percent"] = 0
    if p.discount_price and p.discount_price > 0 and p.price > 0:
        out["discount_percent"] = int((1 - float(p.discount_price) / float(p.price)) * 100)
    out["in_stock"] = (p.stock or 0) > 0
    return out


@router.get("/api/catalog/products")
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    category_id: int = None,
    sort: str = "newest",
    min_price: float = None,
    max_price: float = None,
    featured_only: bool = False,
    prescription_only: bool = False,
    db: Session = Depends(get_db),
):
    q = db.query(Product).filter(Product.is_active == True)
    if search:
        q = q.filter(or_(
            Product.name.like(f"%{search}%"),
            Product.code.like(f"%{search}%"),
            Product.brand.like(f"%{search}%"),
        ))
    if category_id:
        q = q.filter(Product.category_id == category_id)
    if min_price is not None:
        q = q.filter(Product.price >= min_price)
    if max_price is not None:
        q = q.filter(Product.price <= max_price)
    if featured_only:
        q = q.filter(Product.is_featured == True)
    if prescription_only:
        q = q.filter(Product.needs_prescription == True)

    if sort == "price_asc":
        q = q.order_by(Product.price.asc())
    elif sort == "price_desc":
        q = q.order_by(Product.price.desc())
    elif sort == "popular":
        q = q.order_by(Product.rating_avg.desc())
    elif sort == "bestseller":
        q = q.order_by(Product.sold_count.desc())
    else:
        q = q.order_by(Product.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_product_out(p, db) for p in items], "total": total, "page": page, "page_size": page_size}


@router.get("/api/catalog/products/featured")
def featured_products(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_featured == True, Product.is_active == True).limit(8).all()
    return [_product_out(p, db) for p in items]


@router.get("/api/catalog/products/best-sellers")
def best_sellers(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_active == True).order_by(Product.sold_count.desc()).limit(8).all()
    return [_product_out(p, db) for p in items]


@router.get("/api/catalog/products/new")
def new_products(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_new == True, Product.is_active == True).limit(8).all()
    return [_product_out(p, db) for p in items]


@router.get("/api/catalog/products/{slug_or_id}")
def get_product(slug_or_id: str, db: Session = Depends(get_db)):
    p = None
    if slug_or_id.isdigit():
        p = db.query(Product).filter(Product.id == int(slug_or_id)).first()
    if not p:
        p = db.query(Product).filter(Product.slug == slug_or_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    out = _product_out(p, db)
    related = db.query(Product).filter(
        Product.category_id == p.category_id, Product.id != p.id, Product.is_active == True
    ).limit(4).all()
    out["related"] = [_product_out(r, db) for r in related]
    reviews = db.query(Review).filter(
        Review.product_id == p.id, Review.is_approved == True
    ).order_by(Review.created_at.desc()).limit(10).all()
    out["reviews"] = [_review_out(r) for r in reviews]
    return out


@router.post("/api/catalog/products", response_model=ProductOut)
def create_product(payload: ProductCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    slug_base = slugify(payload.name)
    slug = slug_base
    i = 1
    while db.query(Product).filter(Product.slug == slug).first():
        slug = f"{slug_base}-{i}"; i += 1
    p = Product(**payload.model_dump(), slug=slug)
    db.add(p); db.commit(); db.refresh(p)
    return _product_out(p, db)


@router.put("/api/catalog/products/{product_id}", response_model=ProductOut)
def update_product(product_id: int, payload, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "یافت نشد")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit(); db.refresh(p)
    return _product_out(p, db)


@router.delete("/api/catalog/products/{product_id}", response_model=MessageOut)
def delete_product(product_id: int, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "یافت نشد")
    p.is_active = False; db.commit()
    return MessageOut(message="غیرفعال شد")


def _review_out(r):
    out = ReviewOut.model_validate(r).model_dump()
    out["user_name"] = f"{r.user.name or ''} {r.user.family or ''}".strip() or "کاربر"
    return out


@router.get("/api/catalog/products/{product_id}/reviews", response_model=list[ReviewOut])
def list_reviews(product_id: int, db: Session = Depends(get_db)):
    return db.query(Review).filter(Review.product_id == product_id, Review.is_approved == True).all()


@router.post("/api/catalog/reviews", response_model=ReviewOut)
def add_review(payload: ReviewCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == payload.product_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    if not 1 <= payload.rating <= 5:
        raise HTTPException(400, "امتیاز ۱ تا ۵")
    r = Review(product_id=payload.product_id, user_id=user.id, rating=payload.rating, comment=payload.comment)
    db.add(r)
    p.rating_count = (p.rating_count or 0) + 1
    p.rating_avg = ((p.rating_avg or 0) * (p.rating_count - 1) + payload.rating) / p.rating_count
    db.commit(); db.refresh(r)
    return _review_out(r)


# ============ CART ============

def _get_or_create_cart(user, db):
    cart = db.query(Cart).filter(Cart.user_id == user.id).first()
    if not cart:
        cart = Cart(user_id=user.id)
        db.add(cart); db.commit(); db.refresh(cart)
    return cart


def _cart_to_out(cart):
    items_out = []
    for ci in cart.items:
        item = {"id": ci.id, "product_id": ci.product_id, "quantity": float(ci.quantity)}
        if ci.product:
            p = ci.product
            item["product"] = {
                "id": p.id, "code": p.code, "name": p.name, "slug": p.slug,
                "price": float(p.price),
                "discount_price": float(p.discount_price) if p.discount_price else None,
                "image": p.image, "unit": p.unit, "stock": float(p.stock),
                "needs_prescription": p.needs_prescription,
            }
        items_out.append(item)
    total = sum(
        (float(i["product"]["discount_price"]) if i["product"].get("discount_price") else float(i["product"]["price"])) * i["quantity"]
        for i in items_out if i.get("product")
    )
    return {"id": cart.id, "items": items_out, "total": total, "total_items": len(items_out)}


@router.get("/api/orders/cart")
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _cart_to_out(_get_or_create_cart(user, db))


@router.post("/api/orders/cart/items")
def add_to_cart(payload: AddToCart, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == payload.product_id).first()
    if not p or not p.is_active:
        raise HTTPException(404, "محصول یافت نشد")
    if p.stock < payload.quantity:
        raise HTTPException(400, f"موجودی کافی نیست: {p.stock}")
    cart = _get_or_create_cart(user, db)
    existing = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == payload.product_id).first()
    if existing:
        existing.quantity += payload.quantity
    else:
        db.add(CartItem(cart_id=cart.id, product_id=payload.product_id, quantity=payload.quantity))
    db.commit(); db.refresh(cart)
    return _cart_to_out(cart)


@router.put("/api/orders/cart/items/{product_id}")
def update_cart_item(product_id: int, payload: UpdateCart, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    ci = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == product_id).first()
    if not ci:
        raise HTTPException(404, "یافت نشد")
    if payload.quantity <= 0:
        db.delete(ci)
    else:
        ci.quantity = payload.quantity
    db.commit(); db.refresh(cart)
    return _cart_to_out(cart)


@router.delete("/api/orders/cart/items/{product_id}", response_model=MessageOut)
def delete_cart_item(product_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    ci = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.product_id == product_id).first()
    if ci:
        db.delete(ci); db.commit()
    return MessageOut(message="حذف شد")


@router.delete("/api/orders/cart", response_model=MessageOut)
def clear_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit()
    return MessageOut(message="سبد پاک شد")


# ============ ORDERS ============

def _generate_order_number(db):
    today = datetime.utcnow().strftime("%Y%m%d")
    last = db.query(Order).order_by(Order.id.desc()).first()
    seq = (last.id + 1) if last else 1
    return f"ORD-{today}-{seq:04d}"


@router.post("/api/orders/checkout")
def checkout(payload: CheckoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    cart = _get_or_create_cart(user, db)
    if not cart.items:
        raise HTTPException(400, "سبد خالی است")
    addr = db.query(Address).filter(Address.id == payload.address_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(400, "آدرس نامعتبر")

    subtotal = 0.0
    items_snapshot = []
    for ci in cart.items:
        p = ci.product
        if not p: continue
        price = float(p.discount_price) if p.discount_price and p.discount_price > 0 else float(p.price)
        line = price * float(ci.quantity)
        subtotal += line
        items_snapshot.append({
            "product_id": p.id, "product_name": p.name, "product_code": p.code,
            "quantity": float(ci.quantity), "unit_price": price, "total_price": line,
            "product_image": p.image,
        })

    discount = 0.0
    dc = None
    if payload.discount_code:
        dc = db.query(DiscountCode).filter(DiscountCode.code == payload.discount_code, DiscountCode.is_active == True).first()
        if not dc:
            raise HTTPException(400, "کد تخفیف نامعتبر")
        if dc.used_count >= dc.max_uses:
            raise HTTPException(400, "کد تمام شده")
        if subtotal < float(dc.min_order):
            raise HTTPException(400, f"حداقل سفارش: {dc.min_order}")
        discount = subtotal * float(dc.value) / 100 if dc.type == "percent" else float(dc.value)

    shipping = 0 if subtotal >= 500000 else (120000 if payload.shipping_method == "express" else 50000)
    total = subtotal - discount + shipping

    if payload.payment_method == "wallet" and float(user.wallet_balance or 0) < total:
        raise HTTPException(400, "موجودی کیف پول کافی نیست")

    addr_snap = {"title": addr.title, "province": addr.province, "city": addr.city,
                 "address": addr.address, "postal_code": addr.postal_code, "phone": addr.phone or user.phone}
    order = Order(
        order_number=_generate_order_number(db), user_id=user.id, status="pending",
        items_count=len(items_snapshot), subtotal=subtotal, discount=discount,
        shipping_cost=shipping, tax=0, total=total,
        address_snapshot=json.dumps(addr_snap, ensure_ascii=False),
        shipping_method=payload.shipping_method, payment_method=payload.payment_method,
        payment_status="unpaid" if payload.payment_method != "cod" else "cod",
        note=payload.note, discount_code=payload.discount_code,
    )
    db.add(order); db.flush()
    for snap in items_snapshot:
        db.add(OrderItem(
            order_id=order.id, product_id=snap["product_id"],
            product_name=snap["product_name"], product_code=snap["product_code"],
            quantity=snap["quantity"], unit_price=snap["unit_price"],
            total_price=snap["total_price"], product_image=snap["product_image"],
        ))
        p = db.query(Product).filter(Product.id == snap["product_id"]).first()
        if p:
            p.stock = float(p.stock or 0) - float(snap["quantity"])
            p.sold_count = float(p.sold_count or 0) + float(snap["quantity"])

    if dc:
        dc.used_count = (dc.used_count or 0) + 1

    if payload.payment_method == "wallet":
        user.wallet_balance = float(user.wallet_balance or 0) - total
        db.add(WalletTransaction(user_id=user.id, amount=-total, type="order_payment",
                                  description=f"سفارش {order.order_number}", order_id=order.id))
        order.payment_status = "paid"
        order.status = "confirmed"

    db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
    db.commit(); db.refresh(order)
    return _order_out(order, db)


def _order_out(o, db):
    out = {
        "id": o.id, "order_number": o.order_number, "user_id": o.user_id,
        "status": o.status, "status_label": ORDER_STATUS.get(o.status, {}).get("label", o.status),
        "items_count": o.items_count, "subtotal": float(o.subtotal), "discount": float(o.discount),
        "shipping_cost": float(o.shipping_cost), "tax": float(o.tax), "total": float(o.total),
        "payment_method": o.payment_method, "payment_status": o.payment_status,
        "note": o.note, "delivery_id": o.delivery_id,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "updated_at": o.updated_at.isoformat() if o.updated_at else None,
        "items": [],
    }
    for oi in o.items:
        out["items"].append({
            "id": oi.id, "product_id": oi.product_id, "product_name": oi.product_name,
            "product_code": oi.product_code, "quantity": float(oi.quantity),
            "unit_price": float(oi.unit_price), "total_price": float(oi.total_price),
            "product_image": oi.product_image,
        })
    if o.delivery:
        out["delivery_name"] = f"{o.delivery.name or ''} {o.delivery.family or ''}".strip()
    if o.user:
        out["customer_name"] = f"{o.user.name or ''} {o.user.family or ''}".strip()
        out["customer_phone"] = o.user.phone
    if o.address_snapshot:
        try: out["address"] = json.loads(o.address_snapshot)
        except: pass
    return out


@router.get("/api/orders/my")
def my_orders(status: str = None, page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
              user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Order).filter(Order.user_id == user.id)
    if status: q = q.filter(Order.status == status)
    items = q.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [_order_out(o, db) for o in items]


@router.get("/api/orders/{order_id}")
def get_order(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o:
        raise HTTPException(404, "سفارش یافت نشد")
    if o.user_id != user.id and user.role not in ("admin", "delivery"):
        raise HTTPException(403, "دسترسی غیرمجاز")
    return _order_out(o, db)


@router.get("/api/orders")
def list_orders(status: str = None, page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=200),
                search: str = "", _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(Order)
    if status: q = q.filter(Order.status == status)
    if search: q = q.filter(Order.order_number.like(f"%{search}%"))
    items = q.order_by(Order.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return [_order_out(o, db) for o in items]


@router.put("/api/orders/{order_id}/status")
def update_order_status(order_id: int, payload: OrderStatusUpdate, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o: raise HTTPException(404, "یافت نشد")
    if payload.status not in ORDER_STATUS:
        raise HTTPException(400, "وضعیت نامعتبر")
    o.status = payload.status
    if payload.note: o.admin_note = payload.note
    if payload.status == "shipping": o.assigned_at = datetime.utcnow()
    elif payload.status == "delivered": o.delivered_at = datetime.utcnow()
    db.commit(); db.refresh(o)
    return _order_out(o, db)


@router.put("/api/orders/{order_id}/assign-delivery")
def assign_delivery(order_id: int, payload: AssignDelivery, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o: raise HTTPException(404, "یافت نشد")
    d = db.query(User).filter(User.id == payload.delivery_id, User.role == "delivery").first()
    if not d: raise HTTPException(400, "پیک یافت نشد")
    o.delivery_id = d.id; o.assigned_at = datetime.utcnow()
    db.commit(); db.refresh(o)
    return _order_out(o, db)


@router.get("/api/orders/delivery/assigned")
def delivery_orders(delivery: User = Depends(require_delivery), db: Session = Depends(get_db)):
    q = db.query(Order).filter(Order.delivery_id == delivery.id) if delivery.role != "admin" else db.query(Order).filter(Order.delivery_id.isnot(None))
    items = q.order_by(Order.created_at.desc()).all()
    return [_order_out(o, db) for o in items]


@router.put("/api/orders/{order_id}/delivered")
def mark_delivered(order_id: int, user: User = Depends(require_delivery), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o: raise HTTPException(404, "یافت نشد")
    if user.role != "admin" and o.delivery_id != user.id:
        raise HTTPException(403, "این سفارش به شما نیست")
    o.status = "delivered"; o.delivered_at = datetime.utcnow()
    db.commit(); db.refresh(o)
    return _order_out(o, db)


# ============ PAYMENT ============

@router.post("/api/orders/payments/request")
def payment_request(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = db.query(Order).filter(Order.id == order_id).first()
    if not o: raise HTTPException(404, "یافت نشد")
    if o.user_id != user.id and user.role != "admin":
        raise HTTPException(403, "دسترسی غیرمجاز")
    if o.payment_status == "paid":
        raise HTTPException(400, "قبلاً پرداخت شده")
    authority = secrets.token_hex(16)
    db.add(Payment(order_id=o.id, amount=o.total, method="online", status="pending", authority=authority))
    db.commit()
    return {"authority": authority, "payment_url": f"/payment?authority={authority}",
            "amount": float(o.total), "description": f"سفارش {o.order_number}"}


@router.post("/api/orders/payments/verify")
def payment_verify(authority: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pay = db.query(Payment).filter(Payment.authority == authority).first()
    if not pay: raise HTTPException(404, "یافت نشد")
    if pay.status == "success":
        raise HTTPException(400, "قبلاً تأیید شده")
    pay.status = "success"
    pay.ref_id = "REF" + secrets.token_hex(8).upper()
    pay.paid_at = datetime.utcnow()
    o = pay.order
    o.payment_status = "paid"; o.status = "confirmed"
    db.commit()
    return {"status": "success", "ref_id": pay.ref_id, "order_id": o.id, "order_number": o.order_number}


# ============ WALLET ============

@router.get("/api/wallet/balance")
def wallet_balance(user: User = Depends(get_current_user)):
    return {"balance": float(user.wallet_balance or 0)}


@router.get("/api/wallet/transactions")
def wallet_transactions(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
                        user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(WalletTransaction).filter(WalletTransaction.user_id == user.id)
    return q.order_by(WalletTransaction.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()


@router.post("/api/wallet/topup")
def wallet_topup(payload: WalletTopup, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.amount < 1000:
        raise HTTPException(400, "حداقل ۱۰۰۰ ریال")
    user.wallet_balance = float(user.wallet_balance or 0) + payload.amount
    db.add(WalletTransaction(user_id=user.id, amount=payload.amount, type="deposit", description="شارژ کیف پول"))
    db.commit()
    return {"balance": float(user.wallet_balance), "message": "شارژ شد"}


# ============ REPORTS ============

@router.get("/api/reports/dashboard")
def customer_dashboard(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = db.query(Order).filter(Order.user_id == user.id).all()
    return {
        "total_orders": len(orders),
        "total_spent": sum(float(o.total) for o in orders if o.payment_status == "paid"),
        "pending": len([o for o in orders if o.status == "pending"]),
        "in_progress": len([o for o in orders if o.status in ("confirmed", "processing", "shipping")]),
        "delivered": len([o for o in orders if o.status == "delivered"]),
        "wallet_balance": float(user.wallet_balance or 0),
        "recent_orders": [{
            "id": o.id, "order_number": o.order_number, "status": o.status,
            "status_label": ORDER_STATUS.get(o.status, {}).get("label", o.status),
            "total": float(o.total), "items_count": o.items_count,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        } for o in orders[:5]],
    }


@router.get("/api/reports/admin/dashboard")
def admin_dashboard(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    counts = {
        "products": db.query(Product).filter(Product.is_active == True).count(),
        "categories": db.query(Category).count(),
        "customers": db.query(User).filter(User.role == "customer").count(),
        "orders": db.query(Order).count(),
        "pending_orders": db.query(Order).filter(Order.status == "pending").count(),
        "delivered_orders": db.query(Order).filter(Order.status == "delivered").count(),
        "delivery_agents": db.query(User).filter(User.role == "delivery").count(),
    }
    total_sales = db.query(func.sum(Order.total)).filter(Order.payment_status == "paid").scalar() or 0
    total_cost = 0
    for o in db.query(Order).filter(Order.payment_status == "paid").all():
        for item in o.items:
            if item.product:
                total_cost += float(item.product.cost or 0) * float(item.quantity)

    recent = db.query(Order).order_by(Order.created_at.desc()).limit(5).all()
    recent_out = [{
        "id": o.id, "order_number": o.order_number, "status": o.status,
        "status_label": ORDER_STATUS.get(o.status, {}).get("label", o.status),
        "total": float(o.total), "items_count": o.items_count,
        "customer_name": f"{o.user.name or ''} {o.user.family or ''}".strip() if o.user else None,
        "customer_phone": o.user.phone if o.user else None,
        "created_at": o.created_at.isoformat() if o.created_at else None,
    } for o in recent]

    top_q = db.query(
        Product.name, Product.image, func.sum(OrderItem.quantity).label("qty"), func.sum(OrderItem.total_price).label("revenue")
    ).join(OrderItem, OrderItem.product_id == Product.id).group_by(Product.id).order_by(func.sum(OrderItem.total_price).desc()).limit(5).all()
    top_products = [{"name": r.name, "image": r.image, "qty": float(r.qty or 0), "revenue": float(r.revenue or 0)} for r in top_q]

    monthly = db.query(
        func.strftime("%Y-%m", Order.created_at).label("month"),
        func.sum(Order.total).label("total"), func.count(Order.id).label("count"),
    ).filter(Order.payment_status == "paid").group_by(func.strftime("%Y-%m", Order.created_at)).order_by(func.strftime("%Y-%m", Order.created_at).desc()).limit(12).all()
    monthly_out = [{"month": m, "total": float(t or 0), "count": int(c or 0)} for m, t, c in monthly]

    status_dist = []
    for code, info in ORDER_STATUS.items():
        cnt = db.query(Order).filter(Order.status == code).count()
        if cnt > 0:
            status_dist.append({"status": code, "label": info["label"], "count": cnt, "color": info["color"]})

    return {
        "counts": counts,
        "total_sales": float(total_sales),
        "total_cost": float(total_cost),
        "gross_profit": float(total_sales) - float(total_cost),
        "recent_orders": recent_out,
        "top_products": top_products,
        "monthly_sales": monthly_out,
        "status_distribution": status_dist,
    }


@router.get("/api/reports/admin/sales")
def admin_sales(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    orders = db.query(Order).order_by(Order.created_at.desc()).all()
    items = []
    total_revenue = 0; total_cost = 0
    for o in orders:
        cost = sum(float(oi.product.cost or 0) * float(oi.quantity) if oi.product else 0 for oi in o.items)
        total_revenue += float(o.total); total_cost += cost
        items.append({
            "order_number": o.order_number,
            "customer_name": f"{o.user.name or ''} {o.user.family or ''}".strip() if o.user else None,
            "customer_phone": o.user.phone if o.user else None,
            "status": o.status, "status_label": ORDER_STATUS.get(o.status, {}).get("label", o.status),
            "payment_status": o.payment_status, "payment_method": o.payment_method,
            "items_count": o.items_count, "subtotal": float(o.subtotal), "discount": float(o.discount),
            "shipping_cost": float(o.shipping_cost), "total": float(o.total),
            "cost": cost, "profit": float(o.total) - cost,
            "created_at": o.created_at.isoformat() if o.created_at else None,
        })
    return {"items": items, "total": len(items), "total_revenue": total_revenue,
            "total_cost": total_cost, "total_profit": total_revenue - total_cost}


@router.get("/api/reports/admin/products")
def admin_products_report(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    products = db.query(Product).filter(Product.is_active == True).all()
    items = []
    for p in products:
        sold = db.query(func.sum(OrderItem.quantity)).filter(OrderItem.product_id == p.id).scalar() or 0
        revenue = db.query(func.sum(OrderItem.total_price)).filter(OrderItem.product_id == p.id).scalar() or 0
        items.append({
            "id": p.id, "code": p.code, "name": p.name, "image": p.image,
            "price": float(p.price), "cost": float(p.cost or 0),
            "stock": float(p.stock or 0), "min_stock": float(p.min_stock or 0),
            "sold": float(sold), "revenue": float(revenue),
            "is_low_stock": (p.stock or 0) <= (p.min_stock or 0),
            "category_name": p.category.name if p.category else None,
        })
    items.sort(key=lambda x: x["sold"], reverse=True)
    return {"items": items, "total": len(items)}


@router.get("/api/auth/users")
def list_users(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
               search: str = "", role: str = "", _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    q = db.query(User)
    if search:
        q = q.filter(or_(User.phone.like(f"%{search}%"), User.name.like(f"%{search}%")))
    if role:
        q = q.filter(User.role == role)
    return q.order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()


# ============ SEARCH AUTOCOMPLETE & SUGGESTIONS ============

@router.get("/api/catalog/search/autocomplete")
def search_autocomplete(q: str = "", db: Session = Depends(get_db)):
    """Autocomplete suggestions for search box - returns matching products, categories, brands"""
    if not q or len(q) < 2:
        return {"products": [], "categories": [], "brands": []}

    # Products (top 5)
    products_q = db.query(Product).filter(
        Product.is_active == True,
        or_(
            Product.name.like(f"%{q}%"),
            Product.code.like(f"%{q}%"),
            Product.brand.like(f"%{q}%"),
            Product.barcode.like(f"%{q}%"),
        )
    ).order_by(Product.sold_count.desc()).limit(5)
    products = [{
        "id": p.id, "name": p.name, "code": p.code, "image": p.image,
        "price": float(p.price), "discount_price": float(p.discount_price) if p.discount_price else None,
        "slug": p.slug, "category_name": p.category.name if p.category else None,
    } for p in products_q.all()]

    # Categories (top 3)
    cats_q = db.query(Category).filter(
        Category.is_active == True,
        Category.name.like(f"%{q}%")
    ).limit(3)
    categories = [{"id": c.id, "name": c.name, "icon": c.icon, "slug": c.slug} for c in cats_q.all()]

    # Brands (top 3)
    brands_q = db.query(Product.brand).filter(
        Product.is_active == True,
        Product.brand.isnot(None),
        Product.brand.like(f"%{q}%")
    ).distinct().limit(3)
    brands = [{"name": b[0]} for b in brands_q.all() if b[0]]

    return {"products": products, "categories": categories, "brands": brands}


@router.get("/api/catalog/search/trending")
def search_trending(db: Session = Depends(get_db)):
    """Trending searches - top sold products as suggestions"""
    items = db.query(Product).filter(Product.is_active == True, Product.sold_count > 0).order_by(Product.sold_count.desc()).limit(8).all()
    return [{"id": p.id, "name": p.name, "image": p.image, "slug": p.slug, "sold_count": p.sold_count} for p in items]


@router.get("/api/catalog/search/suggestions")
def search_suggestions(category_id: int = None, db: Session = Depends(get_db)):
    """Smart suggestions based on category - 'you might also like'"""
    q = db.query(Product).filter(Product.is_active == True)
    if category_id:
        q = q.filter(Product.category_id == category_id)
    items = q.order_by(Product.rating_avg.desc(), Product.sold_count.desc()).limit(8).all()
    return [_product_out(p, db) for p in items]
