"""Authentication utilities"""
import os, jwt
from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import get_db, User, hash_password, verify_password

JWT_SECRET = os.environ.get("JWT_SECRET", "StoreManagement_HealthStore_SecretKey_2024")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24 * 7

security = HTTPBearer()


def create_access_token(user_id: int, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRE_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "توکن منقضی شده است")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "توکن نامعتبر است")


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_token(credentials.credentials)
    user = db.query(User).filter(User.id == payload.get("user_id")).first()
    if not user:
        raise HTTPException(401, "کاربر یافت نشد")
    if not user.is_active:
        raise HTTPException(403, "حساب غیرفعال است")
    return user


def require_role(*roles):
    def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise HTTPException(403, "دسترسی غیرمجاز")
        return user
    return checker


require_admin = require_role("admin")
require_customer = require_role("customer", "admin")
require_delivery = require_role("delivery", "admin")
require_sales_agent = require_role("sales_agent", "admin")
