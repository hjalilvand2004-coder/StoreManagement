"""Auth & user routes"""
import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from database import get_db, User, Address
from auth import hash_password, verify_password, create_access_token, get_current_user, require_admin
from schemas import (
    RegisterIn, LoginIn, UserOut, TokenOut, UserUpdate,
    AddressOut, AddressCreate, MessageOut,
)

router = APIRouter(prefix="/api/auth", tags=["احراز هویت"])

PHONE_RE = re.compile(r"^09\d{9}$")


@router.post("/register", response_model=TokenOut)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    if not PHONE_RE.match(payload.phone):
        raise HTTPException(400, "شماره موبایل نامعتبر است. مثال: 09123456789")
    if len(payload.password) < 6:
        raise HTTPException(400, "رمز عبور باید حداقل 6 کاراکتر باشد.")
    if db.query(User).filter(User.phone == payload.phone).first():
        raise HTTPException(400, "این شماره قبلاً ثبت شده است.")

    # Only allow role assignment from admin (currently none), default customer
    role = "customer"
    user = User(
        phone=payload.phone,
        password=hash_password(payload.password),
        name=payload.name,
        family=payload.family,
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    return TokenOut(
        access_token=token,
        user=UserOut.model_validate(user),
    )


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.phone == payload.phone).first()
    if not user or not verify_password(payload.password, user.password):
        raise HTTPException(401, "شماره موبایل یا رمز عبور اشتباه است.")
    if not user.is_active:
        raise HTTPException(403, "حساب شما غیرفعال است. با پشتیبانی تماس بگیرید.")

    token = create_access_token(user.id, user.role)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.put("/me", response_model=UserOut)
def update_me(payload: UserUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user


# ===== Addresses =====
@router.get("/addresses", response_model=list[AddressOut])
def list_addresses(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Address).filter(Address.user_id == user.id).all()


@router.post("/addresses", response_model=AddressOut)
def add_address(payload: AddressCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # If first address or marked default, unset other defaults
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user.id).update({"is_default": False})
    addr = Address(user_id=user.id, **payload.model_dump())
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr


@router.put("/addresses/{addr_id}", response_model=AddressOut)
def update_address(addr_id: int, payload: AddressCreate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(Address).filter(Address.id == addr_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(404, "آدرس یافت نشد")
    if payload.is_default:
        db.query(Address).filter(Address.user_id == user.id).update({"is_default": False})
    for k, v in payload.model_dump().items():
        setattr(addr, k, v)
    db.commit()
    db.refresh(addr)
    return addr


@router.delete("/addresses/{addr_id}", response_model=MessageOut)
def delete_address(addr_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    addr = db.query(Address).filter(Address.id == addr_id, Address.user_id == user.id).first()
    if not addr:
        raise HTTPException(404, "آدرس یافت نشد")
    db.delete(addr)
    db.commit()
    return MessageOut(message="آدرس حذف شد")


# ===== Admin: list users =====
@router.get("/users", response_model=list[UserOut])
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str = "",
    role: str = "",
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    q = db.query(User)
    if search:
        q = q.filter(or_(User.phone.like(f"%{search}%"), User.name.like(f"%{search}%"), User.family.like(f"%{search}%")))
    if role:
        q = q.filter(User.role == role)
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return items
