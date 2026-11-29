"""Catalog routes: categories, products, reviews"""
import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from database import get_db, Product, Category, Review, User
from auth import get_current_user, require_admin
from schemas import (
    ProductOut, ProductCreate, ProductUpdate,
    CategoryOut, CategoryCreate,
    ReviewOut, ReviewCreate,
    MessageOut,
)

router = APIRouter(prefix="/api/catalog", tags=["کاتالوگ"])


def slugify(text: str) -> str:
    """Convert Persian text to URL-friendly slug"""
    # Simple slug: replace spaces with -, keep Persian chars
    s = re.sub(r"[\s/]+", "-", text.strip())
    s = re.sub(r"[^\u0600-\u06FFa-zA-Z0-9-]", "", s)
    return s.lower()


# ============ Categories ============

@router.get("/categories", response_model=list[CategoryOut])
def list_categories(
    parent_id: int = None,
    db: Session = Depends(get_db),
):
    q = db.query(Category)
    if parent_id is not None:
        q = q.filter(Category.parent_id == parent_id)
    else:
        q = q.filter(Category.parent_id.is_(None))
    return q.order_by(Category.sort_order, Category.id).all()


@router.get("/categories/all", response_model=list[CategoryOut])
def all_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.sort_order).all()


@router.post("/categories", response_model=CategoryOut)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    slug = slugify(payload.name) + "-" + str(int(func.random() * 10000))
    cat = Category(**payload.model_dump(), slug=slug)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{cat_id}", response_model=CategoryOut)
def update_category(cat_id: int, payload: CategoryCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(404, "دسته بندی یافت نشد")
    for k, v in payload.model_dump().items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{cat_id}", response_model=MessageOut)
def delete_category(cat_id: int, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    cat = db.query(Category).filter(Category.id == cat_id).first()
    if not cat:
        raise HTTPException(404, "دسته بندی یافت نشد")
    db.delete(cat)
    db.commit()
    return MessageOut(message="حذف شد")


# ============ Products ============

@router.get("/products")
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    category_id: int = None,
    sort: str = "newest",  # newest | price_asc | price_desc | popular | bestseller
    min_price: float = None,
    max_price: float = None,
    featured_only: bool = False,
    db: Session = Depends(get_db),
):
    q = db.query(Product).filter(Product.is_active == True)
    if search:
        q = q.filter(or_(Product.name.like(f"%{search}%"), Product.code.like(f"%{search}%"), Product.barcode.like(f"%{search}%")))
    if category_id:
        q = q.filter(Product.category_id == category_id)
    if min_price is not None:
        q = q.filter(Product.price >= min_price)
    if max_price is not None:
        q = q.filter(Product.price <= max_price)
    if featured_only:
        q = q.filter(Product.is_featured == True)

    # Sorting
    if sort == "price_asc":
        q = q.order_by(Product.price.asc())
    elif sort == "price_desc":
        q = q.order_by(Product.price.desc())
    elif sort == "popular":
        q = q.order_by(Product.rating_avg.desc(), Product.rating_count.desc())
    elif sort == "bestseller":
        q = q.order_by(Product.sold_count.desc())
    else:  # newest
        q = q.order_by(Product.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "items": [_product_out(p, db) for p in items],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/products/all")
def all_products(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_active == True).all()
    return [_product_out(p, db) for p in items]


@router.get("/products/featured")
def featured_products(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_featured == True, Product.is_active == True).limit(8).all()
    return [_product_out(p, db) for p in items]


@router.get("/products/best-sellers")
def best_sellers(db: Session = Depends(get_db)):
    items = db.query(Product).filter(Product.is_active == True).order_by(Product.sold_count.desc()).limit(8).all()
    return [_product_out(p, db) for p in items]


@router.get("/products/{slug_or_id}")
def get_product(slug_or_id: str, db: Session = Depends(get_db)):
    p = None
    if slug_or_id.isdigit():
        p = db.query(Product).filter(Product.id == int(slug_or_id)).first()
    if not p:
        p = db.query(Product).filter(Product.slug == slug_or_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    out = _product_out(p, db)
    # Related products from same category
    related = db.query(Product).filter(
        Product.category_id == p.category_id,
        Product.id != p.id,
        Product.is_active == True,
    ).limit(4).all()
    out["related"] = [_product_out(r, db) for r in related]
    # Reviews
    reviews = db.query(Review).filter(Review.product_id == p.id, Review.is_approved == True).order_by(Review.created_at.desc()).limit(10).all()
    out["reviews"] = [_review_out(r, db) for r in reviews]
    return out


@router.post("/products", response_model=ProductOut)
def create_product(payload: ProductCreate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    slug_base = slugify(payload.name)
    slug = slug_base
    suffix = 1
    while db.query(Product).filter(Product.slug == slug).first():
        slug = f"{slug_base}-{suffix}"
        suffix += 1

    p = Product(**payload.model_dump(), slug=slug)
    db.add(p)
    db.commit()
    db.refresh(p)
    return _product_out(p, db)


@router.put("/products/{product_id}", response_model=ProductOut)
def update_product(product_id: int, payload: ProductUpdate, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return _product_out(p, db)


@router.delete("/products/{product_id}", response_model=MessageOut)
def delete_product(product_id: int, db: Session = Depends(get_db), _admin: User = Depends(require_admin)):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    p.is_active = False
    db.commit()
    return MessageOut(message="محصول غیرفعال شد")


# ============ Reviews ============

@router.get("/products/{product_id}/reviews", response_model=list[ReviewOut])
def list_product_reviews(product_id: int, db: Session = Depends(get_db)):
    return db.query(Review).filter(Review.product_id == product_id, Review.is_approved == True).all()


@router.post("/reviews", response_model=ReviewOut)
def add_review(payload: ReviewCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = db.query(Product).filter(Product.id == payload.product_id).first()
    if not p:
        raise HTTPException(404, "محصول یافت نشد")
    if payload.rating < 1 or payload.rating > 5:
        raise HTTPException(400, "امتیاز باید بین 1 تا 5 باشد")
    review = Review(product_id=payload.product_id, user_id=user.id, rating=payload.rating, comment=payload.comment)
    db.add(review)
    # Update product rating
    p.rating_count = (p.rating_count or 0) + 1
    p.rating_avg = ((p.rating_avg or 0) * (p.rating_count - 1) + payload.rating) / p.rating_count
    db.commit()
    db.refresh(review)
    return _review_out(review, db)


# ============ Helpers ============

def _product_out(p: Product, db: Session) -> dict:
    out = ProductOut.model_validate(p).model_dump()
    out["category_name"] = p.category.name if p.category else None
    # effective price (with discount)
    out["effective_price"] = float(p.discount_price) if p.discount_price and p.discount_price > 0 else float(p.price)
    out["discount_percent"] = 0
    if p.discount_price and p.discount_price > 0 and p.price > 0:
        out["discount_percent"] = int((1 - float(p.discount_price) / float(p.price)) * 100)
    out["in_stock"] = (p.stock or 0) > 0
    return out

def _review_out(r: Review, db: Session) -> dict:
    out = ReviewOut.model_validate(r).model_dump()
    out["user_name"] = f"{r.user.name or ''} {r.user.family or ''}".strip() or "کاربر"
    return out
