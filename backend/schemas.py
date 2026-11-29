"""Pydantic schemas"""
from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Any
from datetime import datetime


class RegisterIn(BaseModel):
    phone: str
    password: str
    name: Optional[str] = None
    family: Optional[str] = None

class LoginIn(BaseModel):
    phone: str
    password: str

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    phone: str
    name: Optional[str]
    family: Optional[str]
    role: str
    email: Optional[str]
    is_active: bool
    wallet_balance: float
    created_at: datetime

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class UserUpdate(BaseModel):
    name: Optional[str] = None
    family: Optional[str] = None
    email: Optional[str] = None
    national_id: Optional[str] = None

class AddressBase(BaseModel):
    title: Optional[str] = None
    province: Optional[str] = None
    city: Optional[str] = None
    address: str
    postal_code: Optional[str] = None
    phone: Optional[str] = None
    is_default: Optional[bool] = False

class AddressOut(AddressBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int

class AddressCreate(AddressBase): pass

class CategoryBase(BaseModel):
    name: str
    icon: Optional[str] = None
    color: Optional[str] = None
    description: Optional[str] = None

class CategoryOut(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    is_active: bool
    products_count: Optional[int] = 0

class CategoryCreate(CategoryBase): pass

class ProductBase(BaseModel):
    code: str
    name: str
    description: Optional[str] = None
    short_desc: Optional[str] = None
    category_id: Optional[int] = None
    price: float
    discount_price: Optional[float] = None
    cost: Optional[float] = 0
    unit: Optional[str] = "عدد"
    stock: Optional[float] = 0
    barcode: Optional[str] = None
    image: Optional[str] = None
    brand: Optional[str] = None
    manufacturer: Optional[str] = None
    country: Optional[str] = None
    needs_prescription: Optional[bool] = False
    is_active: Optional[bool] = True
    is_featured: Optional[bool] = False
    is_new: Optional[bool] = False

class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    min_stock: float
    rating_avg: float
    rating_count: int
    sold_count: int
    created_at: datetime
    category_name: Optional[str] = None
    category_icon: Optional[str] = None
    category_color: Optional[str] = None

class ProductCreate(ProductBase): pass

class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    user_id: int
    user_name: Optional[str] = None
    rating: int
    comment: Optional[str] = None
    created_at: datetime
    is_approved: bool

class ReviewCreate(BaseModel):
    product_id: int
    rating: int
    comment: Optional[str] = None

class AddToCart(BaseModel):
    product_id: int
    quantity: float = 1

class UpdateCart(BaseModel):
    quantity: float

class CheckoutIn(BaseModel):
    address_id: int
    payment_method: str = "online"
    shipping_method: str = "standard"
    note: Optional[str] = None
    discount_code: Optional[str] = None

class OrderStatusUpdate(BaseModel):
    status: str
    note: Optional[str] = None

class AssignDelivery(BaseModel):
    delivery_id: int

class WalletTopup(BaseModel):
    amount: float

class MessageOut(BaseModel):
    message: str
    success: bool = True
    data: Optional[Any] = None
