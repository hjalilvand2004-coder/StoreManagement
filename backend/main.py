"""StoreManagement v3.3 - فروشگاه + امور مالی و حسابداری یکپارچه"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pathlib import Path

from database import Base, engine
from api_routes import router
from routers.acc_routes import router as acc_router
from routers.sales_routes import router as sales_router
from routers.inventory_routes import router as inventory_router
from routers.advanced_sales_routes import router as advanced_router
from routers.settings_routes import router as settings_router

# ماژول امور مالی و حسابداری (پورت مالیار) — db اختصاصی samane.db
from finance.routers import (auth as fin_auth, users as fin_users, settings as fin_settings,
                             members as fin_members, accounts as fin_accounts,
                             expenses as fin_expenses, funding as fin_funding,
                             payments as fin_payments, vouchers as fin_vouchers,
                             reports as fin_reports, dashboard as fin_dashboard,
                             services as fin_services, wallet as fin_wallet,
                             meta as fin_meta, assistant as fin_assistant)
from finance.seed import ensure_seed as fin_ensure_seed

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="StoreManagement v3.3 - سامانه فروش + امور مالی و حسابداری",
    description="فروشگاه + پنل مدیر + کارشناس فروش + انبارداری + حسابداری فروشگاهی + امور مالی/حسابداری دوطرفه + تنظیمات",
    version="3.3.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(acc_router)
app.include_router(sales_router)
app.include_router(inventory_router)
app.include_router(advanced_router)
app.include_router(settings_router)

# ثبت routerهای ماژول امور مالی/حسابداری (همگی تحت /api/finance/*)
for r in (fin_auth, fin_users, fin_settings, fin_members, fin_accounts,
          fin_expenses, fin_funding, fin_payments, fin_vouchers,
          fin_reports, fin_dashboard, fin_services, fin_wallet, fin_meta, fin_assistant):
    app.include_router(r.router)
# دو router فرعی accounts (projects/banks) که مستقیم APIRouter هستند
app.include_router(fin_accounts.projects_router)
app.include_router(fin_accounts.banks_router)


@app.on_event("startup")
def _startup_finance_seed():
    """ایجاد جداول و داده نمونه ماژول مالی در اولین اجرا (samane.db)"""
    try:
        fin_ensure_seed()
    except Exception as e:
        print(f"[finance] هشدار در seed: {e}")


@app.exception_handler(ValueError)
async def _value_error_handler(request, exc: ValueError):
    """خطاهای قواعد کسب‌وکار ماژول مالی → 400 با پیام فارسی"""
    return JSONResponse(status_code=400, content={"detail": str(exc)})


@app.get("/api", tags=["info"])
def api_root():
    return {
        "name": "StoreManagement",
        "persian_name": "فروشگاه محصولات سلامت",
        "version": "3.3.0",
        "endpoints": {
            "auth": ["/api/auth/register", "/api/auth/login", "/api/auth/me", "/api/auth/addresses"],
            "catalog": ["/api/catalog/categories", "/api/catalog/products", "/api/catalog/products/{id}"],
            "cart_orders": ["/api/orders/cart", "/api/orders/checkout", "/api/orders/my"],
            "payments": ["/api/orders/payments/request", "/api/orders/payments/verify"],
            "wallet": ["/api/wallet/balance", "/api/wallet/topup"],
            "reports": ["/api/reports/dashboard", "/api/reports/admin/dashboard"],
            "finance": ["/api/finance/auth/login", "/api/finance/dashboard", "/api/finance/vouchers",
                        "/api/finance/reports/trial-balance", "/api/finance/reports/pnl",
                        "/api/finance/reports/balance-sheet", "/api/finance/health"],
        },
    }


# SPA frontend
frontend_dist = Path(__file__).parent.parent / "frontend" / "dist"
frontend_public = Path(__file__).parent.parent / "frontend" / "public"


@app.get("/", include_in_schema=False)
def root():
    index = frontend_dist / "index.html"
    if index.exists():
        return FileResponse(index)
    return JSONResponse({"message": "Frontend not built", "api_docs": "/docs"})


# Serve APK file for download
@app.get("/StoreManagement.apk", include_in_schema=False)
def download_apk():
    apk = frontend_public / "StoreManagement.apk"
    if apk.exists():
        return FileResponse(apk, filename="StoreManagement.apk", media_type="application/vnd.android.package-archive")
    raise HTTPException(404, "APK not found")


if frontend_dist.exists():
    assets = frontend_dist / "assets"
    if assets.exists():
        app.mount("/assets", StaticFiles(directory=assets), name="assets")


@app.get("/{full_path:path}", include_in_schema=False)
def spa_fallback(full_path: str):
    if full_path.startswith("api"):
        raise HTTPException(404, f"Endpoint not found: /{full_path}")
    candidate = frontend_dist / full_path
    if candidate.is_file():
        return FileResponse(candidate)
    index = frontend_dist / "index.html"
    if index.exists():
        return FileResponse(index)
    raise HTTPException(404, "Not found")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
