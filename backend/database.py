"""StoreManagement v2.0 - Database Models - Health & Medical Store"""
import os, pathlib, hashlib, hmac, secrets
from datetime import datetime
from sqlalchemy import (
    create_engine, Column, String, Integer, Float, DateTime, ForeignKey,
    Boolean, Text, Numeric, JSON
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

BASE_DIR = pathlib.Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "store.db"
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    iterations = 100000
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${dk.hex()}"


def verify_password(plain: str, hashed: str) -> bool:
    try:
        algorithm, iterations, salt, hash_hex = hashed.split('$', 3)
        if algorithm != 'pbkdf2_sha256':
            return False
        dk = hashlib.pbkdf2_hmac('sha256', plain.encode('utf-8'), salt.encode('utf-8'), int(iterations))
        return hmac.compare_digest(dk.hex(), hash_hex)
    except:
        return False


# ============ USERS ============

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, autoincrement=True)
    phone = Column(String(11), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    name = Column(String(100), nullable=True)
    family = Column(String(100), nullable=True)
    role = Column(String(20), default="customer")  # customer | admin | delivery
    national_id = Column(String(11), nullable=True)
    email = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    wallet_balance = Column(Numeric(18, 0), default=0)
    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="user", foreign_keys="Order.user_id")
    reviews = relationship("Review", back_populates="user")
    cart = relationship("Cart", back_populates="user", uselist=False, cascade="all, delete-orphan")
    transactions = relationship("WalletTransaction", back_populates="user")


class Address(Base):
    __tablename__ = "addresses"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(50), nullable=True)
    province = Column(String(50), nullable=True)
    city = Column(String(50), nullable=True)
    address = Column(Text, nullable=False)
    postal_code = Column(String(20), nullable=True)
    phone = Column(String(15), nullable=True)
    is_default = Column(Boolean, default=False)
    user = relationship("User", back_populates="addresses")


# ============ CATALOG ============

class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(120), unique=True, nullable=False)
    icon = Column(String(50), nullable=True)
    color = Column(String(20), nullable=True)  # gradient color theme
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    products = relationship("Product", back_populates="category")


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False, index=True)
    slug = Column(String(220), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    short_desc = Column(String(300), nullable=True)  # for card display
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    price = Column(Numeric(18, 0), nullable=False, default=0)
    discount_price = Column(Numeric(18, 0), nullable=True)
    cost = Column(Numeric(18, 0), default=0)
    unit = Column(String(20), default="عدد")
    stock = Column(Numeric(18, 2), default=0)
    min_stock = Column(Numeric(18, 2), default=5)
    barcode = Column(String(50), nullable=True, index=True)
    image = Column(Text, nullable=True)
    brand = Column(String(100), nullable=True)
    manufacturer = Column(String(200), nullable=True)
    country = Column(String(50), nullable=True)  # کشور سازنده
    needs_prescription = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    is_featured = Column(Boolean, default=False)
    is_new = Column(Boolean, default=False)
    rating_avg = Column(Float, default=0)
    rating_count = Column(Integer, default=0)
    sold_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    category = relationship("Category", back_populates="products")
    reviews = relationship("Review", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")


class Review(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, autoincrement=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_approved = Column(Boolean, default=True)
    product = relationship("Product", back_populates="reviews")
    user = relationship("User", back_populates="reviews")


# ============ CART & ORDERS ============

class Cart(Base):
    __tablename__ = "carts"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="cart")
    items = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan")


class CartItem(Base):
    __tablename__ = "cart_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    cart_id = Column(Integer, ForeignKey("carts.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False, default=1)
    cart = relationship("Cart", back_populates="items")
    product = relationship("Product")


ORDER_STATUS = {
    "pending":    {"label": "در انتظار تأیید",   "icon": "⏳", "color": "gold"},
    "confirmed":  {"label": "تأیید شد",          "icon": "✓",  "color": "blue"},
    "processing": {"label": "در حال آماده‌سازی",  "icon": "📦", "color": "indigo"},
    "shipping":   {"label": "ارسال شد",          "icon": "🚚", "color": "purple"},
    "delivered":  {"label": "تحویل شد",          "icon": "✅", "color": "green"},
    "cancelled":  {"label": "لغو شد",            "icon": "✗",  "color": "red"},
}


class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, autoincrement=True)
    order_number = Column(String(20), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(20), default="pending", index=True)
    items_count = Column(Integer, default=0)
    subtotal = Column(Numeric(18, 0), default=0)
    discount = Column(Numeric(18, 0), default=0)
    shipping_cost = Column(Numeric(18, 0), default=0)
    tax = Column(Numeric(18, 0), default=0)
    total = Column(Numeric(18, 0), default=0)
    address_snapshot = Column(Text, nullable=True)
    shipping_method = Column(String(50), default="standard")
    payment_method = Column(String(20), default="online")
    payment_status = Column(String(20), default="unpaid")
    payment_ref = Column(String(100), nullable=True)
    note = Column(Text, nullable=True)
    admin_note = Column(Text, nullable=True)
    delivery_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_at = Column(DateTime, nullable=True)
    delivered_at = Column(DateTime, nullable=True)
    delivery_rating = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    user = relationship("User", back_populates="orders", foreign_keys=[user_id])
    delivery = relationship("User", foreign_keys=[delivery_id])
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    payment = relationship("Payment", back_populates="order", uselist=False)


class OrderItem(Base):
    __tablename__ = "order_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    product_code = Column(String(20), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False)
    unit_price = Column(Numeric(18, 0), nullable=False)
    total_price = Column(Numeric(18, 0), nullable=False)
    product_image = Column(Text, nullable=True)
    order = relationship("Order", back_populates="items")
    product = relationship("Product")


class Payment(Base):
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True, autoincrement=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, unique=True)
    amount = Column(Numeric(18, 0), nullable=False)
    method = Column(String(20), nullable=False)
    status = Column(String(20), default="pending")
    authority = Column(String(100), nullable=True)
    ref_id = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    paid_at = Column(DateTime, nullable=True)
    order = relationship("Order", back_populates="payment")


class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Numeric(18, 0), nullable=False)
    type = Column(String(20), nullable=False)
    description = Column(String(255), nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User", back_populates="transactions")


class DiscountCode(Base):
    __tablename__ = "discount_codes"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    type = Column(String(20), default="percent")
    value = Column(Numeric(18, 0), default=0)
    max_uses = Column(Integer, default=100)
    used_count = Column(Integer, default=0)
    min_order = Column(Numeric(18, 0), default=0)
    is_active = Column(Boolean, default=True)


# ============================================================================
# LEGACY ACCOUNTING TABLES (from Bank_Keshavarzi SQL Server backup)
# These tables power the comprehensive accounting & inventory management panel
# ============================================================================

class Sal(Base):
    """سال مالی - Financial Year"""
    __tablename__ = "acc_sal"
    CodeS = Column(String(6), primary_key=True)
    NameSal = Column(String(50), nullable=True)


class GrouKala(Base):
    """گروه کالا - Product Group"""
    __tablename__ = "acc_groukala"
    CodeGK = Column(String(6), primary_key=True)
    NameGK = Column(String(50), nullable=True)


class GrouPersoin(Base):
    """گروه اشخاص - Person Group"""
    __tablename__ = "acc_groupersoin"
    CodeGP = Column(String(6), primary_key=True)
    NameGP = Column(String(50), nullable=True)


class Anbar(Base):
    """انبار - Warehouse"""
    __tablename__ = "acc_anbar"
    CodeA = Column(String(6), primary_key=True)
    NameA = Column(String(50), nullable=True)


class AccKala(Base):
    """کالای حسابداری - Accounting Product (legacy Kala table)"""
    __tablename__ = "acc_kala"
    CodeK = Column(String(6), primary_key=True)
    NameK = Column(String(100), nullable=True)
    Unit = Column(String(20), nullable=True)
    Price = Column(Numeric(18, 0), nullable=True, default=0)
    Code12 = Column(String(20), nullable=True)  # barcode
    CodeGK = Column(String(6), nullable=True)
    Active = Column(Boolean, default=True)


class Edarat(Base):
    """اشخاص/ادارات - Persons/Departments"""
    __tablename__ = "acc_edarat"
    CodeP = Column(String(6), primary_key=True)
    NameP = Column(String(100), nullable=True)
    NameM = Column(String(100), nullable=True)  # manager name
    Tel = Column(String(30), nullable=True)
    Fax = Column(String(30), nullable=True)
    Address = Column(Text, nullable=True)
    Email = Column(String(100), nullable=True)
    WebSite = Column(String(150), nullable=True)
    CodeGP = Column(String(6), nullable=True)
    Active = Column(Boolean, default=True)


class Sherkat(Base):
    """شرکت‌ها - Companies"""
    __tablename__ = "acc_sherkat"
    codesh = Column(String(6), primary_key=True)
    namesh = Column(String(100), nullable=True)


class MojodiAnbar(Base):
    """موجودی انبار - Warehouse Inventory"""
    __tablename__ = "acc_mojodianbar"
    id = Column(Integer, primary_key=True, autoincrement=True)
    CodeK = Column(String(6), nullable=False)
    CodeA = Column(String(6), nullable=False)
    DateA = Column(String(10), nullable=True)
    Mojodi = Column(Numeric(18, 2), default=0)


class Change(Base):
    """انتقال بین انبارها - Inter-warehouse Transfer"""
    __tablename__ = "acc_change"
    id = Column(Integer, primary_key=True, autoincrement=True)
    CodeK = Column(String(6), nullable=False)
    DateCH = Column(String(10), nullable=True)
    Tedad = Column(Numeric(18, 2), default=0)
    Mabda = Column(String(6), nullable=False)  # source warehouse
    Magsad = Column(String(6), nullable=False)  # destination warehouse


class Daryafti(Base):
    """دریافت‌ها - Receipts"""
    __tablename__ = "acc_daryafti"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    DateP = Column(String(10), nullable=True)
    Tozihat = Column(Text, nullable=True)
    PriceP = Column(Numeric(18, 0), default=0)
    CodeP = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)


class PardakhtiF(Base):
    """پرداخت‌ها - Payments"""
    __tablename__ = "acc_pardakhtif"
    id = Column(Integer, primary_key=True, autoincrement=True)
    Sanad = Column(String(20), nullable=False, index=True)
    DateP = Column(String(10), nullable=True)
    Tozihat = Column(Text, nullable=True)
    PriceP = Column(Numeric(18, 0), default=0)
    CodeP = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)


class Pardakht(Base):
    """پرداخت جامع - General Payment (with company)"""
    __tablename__ = "acc_pardakht"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    DateF = Column(String(10), nullable=True)
    Price = Column(Numeric(18, 0), default=0)
    Tozihat = Column(Text, nullable=True)
    CodeSh = Column(String(6), nullable=True)
    CodeP = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)


class PishFactorS(Base):
    """سر پیش‌فاکتور - Pre-invoice Header"""
    __tablename__ = "acc_pishfactors"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumP = Column(String(20), nullable=False, index=True)
    CodeP = Column(String(6), nullable=True)
    DateP = Column(String(10), nullable=True)
    Tozihat = Column(Text, nullable=True)
    CodeS = Column(String(6), nullable=True)


class PishFactorL(Base):
    """بدنه پیش‌فاکتور - Pre-invoice Line"""
    __tablename__ = "acc_pishfactorl"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumP = Column(String(20), nullable=False, index=True)
    CodeK = Column(String(6), nullable=False)
    Tedad = Column(Numeric(18, 2), default=0)
    Price = Column(Numeric(18, 0), default=0)
    PriceKol = Column(Numeric(18, 0), default=0)
    CodeS = Column(String(6), nullable=True)


class FactorFroshS(Base):
    """سر فاکتور فروش - Sales Invoice Header"""
    __tablename__ = "acc_factorfroshs"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    DateF = Column(String(10), nullable=True)
    PriceLow = Column(Numeric(18, 0), default=0)
    Hazineh = Column(Numeric(18, 0), default=0)
    CodeP = Column(String(6), nullable=True)
    CodeSh = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)


class FactorFroshL(Base):
    """بدنه فاکتور فروش - Sales Invoice Line"""
    __tablename__ = "acc_factorfroshl"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    CodeK = Column(String(6), nullable=False)
    Tedad = Column(Numeric(18, 2), default=0)
    Price = Column(Numeric(18, 0), default=0)
    PriceKol = Column(Numeric(18, 0), default=0)
    CodeA = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)
    BatchN = Column(String(30), nullable=True)
    DateE = Column(String(10), nullable=True)
    Code12 = Column(String(20), nullable=True)


class FactorFroshSS(Base):
    """سر فاکتور فروش ساده - Simple Sales Invoice Header"""
    __tablename__ = "acc_factorfroshss"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    DateF = Column(String(10), nullable=True)
    PriceLow = Column(Numeric(18, 0), default=0)
    Hazineh = Column(Numeric(18, 0), default=0)
    CodeP = Column(String(6), nullable=True)
    NamePersoin = Column(String(150), nullable=True)
    CodeS = Column(String(6), nullable=True)


class FactorFroshSL(Base):
    """بدنه فاکتور فروش ساده - Simple Sales Invoice Line"""
    __tablename__ = "acc_factorfroshsl"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    CodeK = Column(String(6), nullable=False)
    Tedad = Column(Numeric(18, 2), default=0)
    Price = Column(Numeric(18, 0), default=0)
    PriceKol = Column(Numeric(18, 0), default=0)
    CodeA = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)
    BatchN = Column(String(30), nullable=True)
    DateE = Column(String(10), nullable=True)
    Code12 = Column(String(20), nullable=True)


class FactorKharidS(Base):
    """سر فاکتور خرید - Purchase Invoice Header"""
    __tablename__ = "acc_factorkharids"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    DateF = Column(String(10), nullable=True)
    PriceLow = Column(Numeric(18, 0), default=0)
    Hazineh = Column(Numeric(18, 0), default=0)
    CodeP = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)


class FactorKharidL(Base):
    """بدنه فاکتور خرید - Purchase Invoice Line"""
    __tablename__ = "acc_factorkharidl"
    id = Column(Integer, primary_key=True, autoincrement=True)
    NumF = Column(String(20), nullable=False, index=True)
    CodeK = Column(String(6), nullable=False)
    Tedad = Column(Numeric(18, 2), default=0)
    Price = Column(Numeric(18, 0), default=0)
    PriceKol = Column(Numeric(18, 0), default=0)
    CodeA = Column(String(6), nullable=True)
    CodeS = Column(String(6), nullable=True)
    BatchN = Column(String(30), nullable=True)
    DateE = Column(String(10), nullable=True)
    Code12 = Column(String(20), nullable=True)


# ============================================================================
# SALES AGENT MODULE - کارشناسان فروش
# ============================================================================

class SalesAgent(Base):
    """کارشناس فروش - Sales Agent profile (extends User)"""
    __tablename__ = "sales_agents"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    agent_code = Column(String(20), unique=True, nullable=False, index=True)  # کد کارشناس
    commission_rate = Column(Numeric(5, 2), default=0)  # درصد پورسانت
    target_monthly = Column(Numeric(18, 0), default=0)  # هدف ماهانه
    region = Column(String(100), nullable=True)  # منطقه کاری
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    user = relationship("User")


class ManualInvoice(Base):
    """فاکتور دستی - Manual Invoice (created by sales agent for offline customers)"""
    __tablename__ = "manual_invoices"
    id = Column(Integer, primary_key=True, autoincrement=True)
    invoice_number = Column(String(20), unique=True, nullable=False, index=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    
    # Customer info (can be offline customer - not registered)
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(15), nullable=True)
    customer_national_id = Column(String(11), nullable=True)
    customer_address = Column(Text, nullable=True)
    customer_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # if registered
    
    # Pricing
    subtotal = Column(Numeric(18, 0), default=0)
    discount_amount = Column(Numeric(18, 0), default=0)
    discount_percent = Column(Numeric(5, 2), default=0)
    tax_amount = Column(Numeric(18, 0), default=0)  # مالیات
    shipping_cost = Column(Numeric(18, 0), default=0)
    total = Column(Numeric(18, 0), default=0)
    
    # Payment
    payment_method = Column(String(20), default="cash")  # cash | card | check | online
    payment_status = Column(String(20), default="paid")  # paid | pending | partial
    paid_amount = Column(Numeric(18, 0), default=0)
    
    # Shipping
    shipping_method = Column(String(30), default="post")  # post | tipax | courier | in_person
    tracking_code = Column(String(50), nullable=True)  # بارکد رهگیری
    
    # Status
    status = Column(String(20), default="issued")  # issued | shipped | delivered | cancelled
    note = Column(Text, nullable=True)
    
    # Financial year
    sal_code = Column(String(6), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    agent = relationship("SalesAgent")
    items = relationship("ManualInvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("CashReceipt", back_populates="invoice")


class ManualInvoiceItem(Base):
    """اقلام فاکتور دستی"""
    __tablename__ = "manual_invoice_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    invoice_id = Column(Integer, ForeignKey("manual_invoices.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    product_name = Column(String(200), nullable=False)
    product_code = Column(String(20), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False)
    unit_price = Column(Numeric(18, 0), nullable=False)
    discount_percent = Column(Numeric(5, 2), default=0)
    total_price = Column(Numeric(18, 0), nullable=False)
    product_image = Column(Text, nullable=True)
    
    invoice = relationship("ManualInvoice", back_populates="items")
    product = relationship("Product")


class PreInvoice(Base):
    """پیش‌فاکتور - Proforma/Pre-invoice (quotation)"""
    __tablename__ = "pre_invoices"
    id = Column(Integer, primary_key=True, autoincrement=True)
    pre_invoice_number = Column(String(20), unique=True, nullable=False, index=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(15), nullable=True)
    customer_address = Column(Text, nullable=True)
    
    # Validity
    valid_until = Column(String(10), nullable=True)  # تاریخ اعتبار
    subtotal = Column(Numeric(18, 0), default=0)
    discount_amount = Column(Numeric(18, 0), default=0)
    total = Column(Numeric(18, 0), default=0)
    
    status = Column(String(20), default="draft")  # draft | sent | accepted | rejected | converted
    note = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")
    items = relationship("PreInvoiceItem", back_populates="pre_invoice", cascade="all, delete-orphan")


class PreInvoiceItem(Base):
    """اقلام پیش‌فاکتور"""
    __tablename__ = "pre_invoice_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    pre_invoice_id = Column(Integer, ForeignKey("pre_invoices.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    product_name = Column(String(200), nullable=False)
    product_code = Column(String(20), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False)
    unit_price = Column(Numeric(18, 0), nullable=False)
    total_price = Column(Numeric(18, 0), nullable=False)
    
    pre_invoice = relationship("PreInvoice", back_populates="items")
    product = relationship("Product")


class CashReceipt(Base):
    """رسید پرداخت دستی - Cash Receipt (for offline customers)"""
    __tablename__ = "cash_receipts"
    id = Column(Integer, primary_key=True, autoincrement=True)
    receipt_number = Column(String(20), unique=True, nullable=False, index=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    invoice_id = Column(Integer, ForeignKey("manual_invoices.id"), nullable=True)
    
    # Customer
    customer_name = Column(String(150), nullable=False)
    customer_phone = Column(String(15), nullable=True)
    customer_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # Payment
    amount = Column(Numeric(18, 0), nullable=False)
    payment_method = Column(String(20), nullable=False)  # cash | card | check
    payment_date = Column(String(10), nullable=True)
    
    # For check
    check_number = Column(String(30), nullable=True)
    check_bank = Column(String(50), nullable=True)
    check_due_date = Column(String(10), nullable=True)
    
    description = Column(Text, nullable=True)
    sal_code = Column(String(6), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")
    invoice = relationship("ManualInvoice", back_populates="payments")


# ============================================================================
# INVENTORY MANAGEMENT - مدیریت کامل انبار
# ============================================================================

class Warehouse(Base):
    """انبار - Warehouse (modern, separate from legacy Anbar)"""
    __tablename__ = "warehouses"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(10), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    address = Column(Text, nullable=True)
    manager = Column(String(100), nullable=True)
    phone = Column(String(20), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class InventoryTransaction(Base):
    """تراکنش انبار - رسید/حواله ورود و خروج"""
    __tablename__ = "inventory_transactions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    transaction_number = Column(String(20), unique=True, nullable=False, index=True)
    transaction_type = Column(String(20), nullable=False)  # receipt | issue | transfer_in | transfer_out | adjustment
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False)
    unit_price = Column(Numeric(18, 0), nullable=True)
    
    # Reference (purchase invoice, sales invoice, etc.)
    reference_type = Column(String(30), nullable=True)  # purchase | sale | return | adjustment
    reference_id = Column(String(50), nullable=True)
    
    # For transfer
    transfer_to_warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    
    note = Column(Text, nullable=True)
    transaction_date = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    warehouse = relationship("Warehouse", foreign_keys=[warehouse_id])
    transfer_to_warehouse = relationship("Warehouse", foreign_keys=[transfer_to_warehouse_id])
    product = relationship("Product")


class StockTake(Base):
    """انبارگردانی - Stock taking/inventory count"""
    __tablename__ = "stock_takes"
    id = Column(Integer, primary_key=True, autoincrement=True)
    take_number = Column(String(20), unique=True, nullable=False, index=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    start_date = Column(String(10), nullable=True)
    end_date = Column(String(10), nullable=True)
    status = Column(String(20), default="in_progress")  # in_progress | completed | cancelled
    note = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    warehouse = relationship("Warehouse")
    items = relationship("StockTakeItem", back_populates="stock_take", cascade="all, delete-orphan")


class StockTakeItem(Base):
    """اقلام انبارگردانی"""
    __tablename__ = "stock_take_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    stock_take_id = Column(Integer, ForeignKey("stock_takes.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    system_quantity = Column(Numeric(18, 2), default=0)  # موجودی سیستم
    counted_quantity = Column(Numeric(18, 2), default=0)  # موجودی شمارش شده
    difference = Column(Numeric(18, 2), default=0)  # اختلاف
    note = Column(Text, nullable=True)
    
    stock_take = relationship("StockTake", back_populates="items")
    product = relationship("Product")


class Shipment(Base):
    """ارسال/پیک - Shipment tracking"""
    __tablename__ = "shipments"
    id = Column(Integer, primary_key=True, autoincrement=True)
    shipment_number = Column(String(20), unique=True, nullable=False, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)  # online order
    manual_invoice_id = Column(Integer, ForeignKey("manual_invoices.id"), nullable=True)  # manual invoice
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=True)
    
    shipping_method = Column(String(30), nullable=False)  # post | tipax | courier | in_person
    tracking_code = Column(String(50), nullable=True)
    carrier_name = Column(String(100), nullable=True)  # نام شرکت حمل
    
    sender_address = Column(Text, nullable=True)
    receiver_name = Column(String(150), nullable=False)
    receiver_phone = Column(String(15), nullable=False)
    receiver_address = Column(Text, nullable=False)
    
    weight = Column(Numeric(10, 2), nullable=True)
    shipping_cost = Column(Numeric(18, 0), default=0)
    
    status = Column(String(20), default="pending")  # pending | picked | in_transit | delivered | returned
    note = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    delivered_at = Column(DateTime, nullable=True)
    
    agent = relationship("SalesAgent")


class DailyCash(Base):
    """صندوق روزانه - Daily cash register"""
    __tablename__ = "daily_cash"
    id = Column(Integer, primary_key=True, autoincrement=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    cash_date = Column(String(10), nullable=False)
    
    opening_balance = Column(Numeric(18, 0), default=0)
    cash_in = Column(Numeric(18, 0), default=0)  # نقدی دریافتی
    card_in = Column(Numeric(18, 0), default=0)  # کارتی دریافتی
    check_in = Column(Numeric(18, 0), default=0)  # چکی دریافتی
    cash_out = Column(Numeric(18, 0), default=0)  # پرداخت‌ها
    closing_balance = Column(Numeric(18, 0), default=0)
    
    note = Column(Text, nullable=True)
    is_closed = Column(Boolean, default=False)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")


# ============================================================================
# CUSTOMER MANAGEMENT - مدیریت مشتریان با طبقه‌بندی
# ============================================================================

class Customer(Base):
    """مشتری - Customer with tier system"""
    __tablename__ = "customers"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(20), unique=True, nullable=False, index=True)  # کد مشتری
    name = Column(String(150), nullable=False)
    family = Column(String(150), nullable=True)
    phone = Column(String(15), nullable=True, index=True)
    national_id = Column(String(11), nullable=True)
    
    # Tier: normal | special | vip | wholesale
    tier = Column(String(20), default="normal")
    discount_percent = Column(Numeric(5, 2), default=0)  # تخفیف خودکار بر اساس tier
    
    # Credit
    credit_limit = Column(Numeric(18, 0), default=0)  # سقف اعتبار
    current_balance = Column(Numeric(18, 0), default=0)  # مانده حساب (مثبت=بستانکار، منفی=بدهکار)
    
    # Contact
    address = Column(Text, nullable=True)
    province = Column(String(50), nullable=True)
    city = Column(String(50), nullable=True)
    postal_code = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    
    # Sales
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=True)  # کارشناس مسئول
    total_purchases = Column(Numeric(18, 0), default=0)
    total_paid = Column(Numeric(18, 0), default=0)
    
    note = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")
    settlements = relationship("Settlement", back_populates="customer")


# ============================================================================
# PURCHASE INVOICE - فاکتور خرید کامل
# ============================================================================

class Supplier(Base):
    """تأمین‌کننده - Supplier"""
    __tablename__ = "suppliers"
    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    phone = Column(String(15), nullable=True)
    national_id = Column(String(11), nullable=True)
    address = Column(Text, nullable=True)
    contact_person = Column(String(100), nullable=True)
    
    # Balance: positive = we owe them, negative = they owe us
    current_balance = Column(Numeric(18, 0), default=0)
    
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class PurchaseInvoice(Base):
    """فاکتور خرید - Purchase Invoice"""
    __tablename__ = "purchase_invoices"
    id = Column(Integer, primary_key=True, autoincrement=True)
    invoice_number = Column(String(20), unique=True, nullable=False, index=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    
    # Items
    items_count = Column(Integer, default=0)
    
    # Pricing
    subtotal = Column(Numeric(18, 0), default=0)
    discount_amount = Column(Numeric(18, 0), default=0)
    tax_amount = Column(Numeric(18, 0), default=0)  # مالیات بر ارزش افزوده
    shipping_cost = Column(Numeric(18, 0), default=0)
    total = Column(Numeric(18, 0), default=0)
    
    # Payment
    payment_method = Column(String(20), default="cash")  # cash | credit | check
    payment_status = Column(String(20), default="unpaid")  # unpaid | partial | paid
    paid_amount = Column(Numeric(18, 0), default=0)
    due_date = Column(String(10), nullable=True)  # سررسید پرداخت
    
    # Warehouse
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    
    # Status
    status = Column(String(20), default="issued")  # issued | received | cancelled
    note = Column(Text, nullable=True)
    sal_code = Column(String(6), nullable=True)
    
    invoice_date = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")
    supplier = relationship("Supplier")
    warehouse = relationship("Warehouse")
    items = relationship("PurchaseInvoiceItem", back_populates="invoice", cascade="all, delete-orphan")


class PurchaseInvoiceItem(Base):
    """اقلام فاکتور خرید"""
    __tablename__ = "purchase_invoice_items"
    id = Column(Integer, primary_key=True, autoincrement=True)
    invoice_id = Column(Integer, ForeignKey("purchase_invoices.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    product_name = Column(String(200), nullable=False)
    product_code = Column(String(20), nullable=False)
    quantity = Column(Numeric(18, 2), nullable=False)
    unit_price = Column(Numeric(18, 0), nullable=False)  # قیمت خرید
    total_price = Column(Numeric(18, 0), nullable=False)
    
    invoice = relationship("PurchaseInvoice", back_populates="items")
    product = relationship("Product")


# ============================================================================
# CHECK MANAGEMENT - مدیریت چک‌ها
# ============================================================================

class Check(Base):
    """چک - Bank check (receivable or payable)"""
    __tablename__ = "checks"
    id = Column(Integer, primary_key=True, autoincrement=True)
    check_number = Column(String(30), unique=True, nullable=False, index=True)
    
    # Type: received (دریافتی) | issued (پرداختی)
    check_type = Column(String(20), nullable=False)
    
    # Parties
    party_name = Column(String(150), nullable=False)  # نام طرف (مشتری/تأمین‌کننده)
    party_phone = Column(String(15), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    
    # Amount
    amount = Column(Numeric(18, 0), nullable=False)
    
    # Bank info
    bank_name = Column(String(100), nullable=True)
    branch = Column(String(100), nullable=True)
    account_number = Column(String(30), nullable=True)
    
    # Dates
    issue_date = Column(String(10), nullable=True)  # تاریخ صدور
    due_date = Column(String(10), nullable=False)  # سررسید
    
    # Status
    status = Column(String(20), default="pending")  # pending | deposited | cleared | bounced | cancelled
    deposited_at = Column(DateTime, nullable=True)
    cleared_at = Column(DateTime, nullable=True)
    
    # Reference
    reference_type = Column(String(30), nullable=True)  # invoice | purchase | settlement
    reference_id = Column(Integer, nullable=True)
    
    note = Column(Text, nullable=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    agent = relationship("SalesAgent")


# ============================================================================
# BANK & CASH MANAGEMENT - حساب بانکی و صندوق
# ============================================================================

class BankAccount(Base):
    """حساب بانکی"""
    __tablename__ = "bank_accounts"
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False)  # نام حساب
    bank_name = Column(String(100), nullable=True)
    branch = Column(String(100), nullable=True)
    account_number = Column(String(30), nullable=True)
    card_number = Column(String(20), nullable=True)
    iban = Column(String(30), nullable=True)  # شبا
    
    balance = Column(Numeric(18, 0), default=0)
    account_type = Column(String(20), default="bank")  # bank | cash | petty_cash
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class CashTransaction(Base):
    """تراکنش صندوق - واریز/برداشت"""
    __tablename__ = "cash_transactions"
    id = Column(Integer, primary_key=True, autoincrement=True)
    transaction_number = Column(String(20), unique=True, nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("bank_accounts.id"), nullable=False)
    
    # Type: deposit (واریز) | withdraw (برداشت)
    transaction_type = Column(String(20), nullable=False)
    
    amount = Column(Numeric(18, 0), nullable=False)
    
    # Party
    party_name = Column(String(150), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    
    # Payment method
    payment_method = Column(String(20), default="cash")  # cash | card | transfer | check
    
    # Reference
    reference_type = Column(String(30), nullable=True)  # invoice | purchase | settlement
    reference_id = Column(Integer, nullable=True)
    check_id = Column(Integer, ForeignKey("checks.id"), nullable=True)
    
    transaction_date = Column(String(10), nullable=True)
    description = Column(Text, nullable=True)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    
    account = relationship("BankAccount")
    agent = relationship("SalesAgent")


class Settlement(Base):
    """تسویه حساب - Settlement between customer and us"""
    __tablename__ = "settlements"
    id = Column(Integer, primary_key=True, autoincrement=True)
    settlement_number = Column(String(20), unique=True, nullable=False, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False)
    agent_id = Column(Integer, ForeignKey("sales_agents.id"), nullable=False)
    
    # Balance before settlement
    previous_balance = Column(Numeric(18, 0), default=0)
    
    # Settlement amount
    settlement_amount = Column(Numeric(18, 0), default=0)
    
    # How settled: cash | check | bank_transfer | offset
    settlement_method = Column(String(20), nullable=False)
    
    # New balance after settlement
    new_balance = Column(Numeric(18, 0), default=0)
    
    note = Column(Text, nullable=True)
    settlement_date = Column(String(10), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    customer = relationship("Customer", back_populates="settlements")
    agent = relationship("SalesAgent")


# ============================================================================
# SITE SETTINGS & ACCESS CONTROL - تنظیمات سایت و کنترل دسترسی
# ============================================================================

class SiteSettings(Base):
    """تنظیمات کلی سایت"""
    __tablename__ = "site_settings"
    id = Column(Integer, primary_key=True, autoincrement=True)
    site_name = Column(String(100), default="سلامت‌مارکت")
    site_name_en = Column(String(100), default="StoreManagement")
    default_theme = Column(String(20), default="red")  # red | blue | green | purple
    default_language = Column(String(10), default="fa")
    phone = Column(String(20), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    working_hours = Column(String(100), nullable=True)
    free_shipping_threshold = Column(Numeric(18, 0), default=500000)
    default_shipping_cost = Column(Numeric(18, 0), default=50000)
    tax_rate = Column(Numeric(5, 2), default=0)  # درصد مالیات
    logo_url = Column(Text, nullable=True)
    favicon_url = Column(Text, nullable=True)
    is_maintenance_mode = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class PageAccess(Base):
    """کنترل دسترسی به صفحات بر اساس نقش"""
    __tablename__ = "page_access"
    id = Column(Integer, primary_key=True, autoincrement=True)
    page_key = Column(String(50), nullable=False, index=True)  # homepage, products, cart, admin, agent, etc
    page_label = Column(String(100), nullable=False)
    page_category = Column(String(50), default="general")  # general | store | admin | sales | delivery | account
    # Roles that can view this page
    can_customer = Column(Boolean, default=True)
    can_admin = Column(Boolean, default=True)
    can_delivery = Column(Boolean, default=True)
    can_sales_agent = Column(Boolean, default=True)
    can_guest = Column(Boolean, default=True)  # کاربران لاگین نکرده
    # Operations allowed
    can_view = Column(Boolean, default=True)
    can_create = Column(Boolean, default=False)
    can_edit = Column(Boolean, default=False)
    can_delete = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)


class UserTheme(Base):
    """تم انتخابی کاربر"""
    __tablename__ = "user_themes"
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    theme = Column(String(20), default="red")  # red | blue | green | purple
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    user = relationship("User")
