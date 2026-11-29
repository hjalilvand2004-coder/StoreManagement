"""StoreManagement v2.0 - Main FastAPI App"""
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

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="StoreManagement v3.2 - سامانه چندمنظوره فروش پیشرفته",
    description="فروشگاه + پنل مدیر + کارشناس فروش + انبارداری + حسابداری + تنظیمات",
    version="3.2.0",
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


@app.get("/api", tags=["info"])
def api_root():
    return {
        "name": "StoreManagement",
        "persian_name": "فروشگاه محصولات سلامت",
        "version": "2.0.0",
        "endpoints": {
            "auth": ["/api/auth/register", "/api/auth/login", "/api/auth/me", "/api/auth/addresses"],
            "catalog": ["/api/catalog/categories", "/api/catalog/products", "/api/catalog/products/{id}"],
            "cart_orders": ["/api/orders/cart", "/api/orders/checkout", "/api/orders/my"],
            "payments": ["/api/orders/payments/request", "/api/orders/payments/verify"],
            "wallet": ["/api/wallet/balance", "/api/wallet/topup"],
            "reports": ["/api/reports/dashboard", "/api/reports/admin/dashboard"],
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
