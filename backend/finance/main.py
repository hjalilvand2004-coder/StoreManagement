# -*- coding: utf-8 -*-
"""نقطه ورود FastAPI — سرویس API + ارائه فرانت‌اند ساخته‌شده"""
from __future__ import annotations

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .database import Base, engine, SessionLocal
from .seed import ensure_seed
from .routers import (auth, users, settings, members, accounts, expenses, funding,
                      payments, vouchers, reports, dashboard, services, wallet, meta,
                      assistant)

app = FastAPI(
    title="سامانه مالیار — مدیریت هزینه، تأمین مالی اعضا و حسابداری",
    version="1.10.3",
    description="FastAPI + React + SQLite | هسته دوبل با تولید خودکار اسناد + دستیار هوشمند نقش‌محور + خانه، اعلان‌ها و ویجت وضعیت | استقرار سرور ۸۰۷۹ + پکیج ویندوزی کامل با پایتون همراه | پرتیبل ۸۰۹۷",
)

app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)


@app.exception_handler(ValueError)
async def value_error_handler(request, exc: ValueError):
    """خطاهای قواعد کسب‌وکار → 400 با پیام فارسی"""
    return JSONResponse(status_code=400, content={"detail": str(exc)})

for r in (auth, users, settings, members, accounts, expenses, funding,
          payments, vouchers, reports, dashboard, services, wallet, meta, assistant):
    app.include_router(r.router)


@app.on_event("startup")
def on_startup():
    ensure_seed()


# مسیر باندل فرانت‌اند: باید هم در مخزن و هم در پکیج ویندوزی کار کند.
# مخزن:  backend/app/main.py → frontend در ریشه پروژه (backend/../frontend/dist)
# پکیج:  Maliyar-App/app/main.py → frontend کنار app (Maliyar-App/frontend/dist)
_APP_DIR = os.path.dirname(os.path.abspath(__file__))     # مخزن: backend/app | پکیج: Maliyar-App/app
_PARENT_DIR = os.path.dirname(_APP_DIR)                    # مخزن: backend      | پکیج: Maliyar-App
_ROOT_DIR = os.path.dirname(_PARENT_DIR)                   # مخزن: ریشه پروژه   | والد پکیج
FRONTEND_CANDIDATES = [
    os.path.join(_PARENT_DIR, "frontend", "dist"),   # پکیج ویندوزی
    os.path.join(_ROOT_DIR, "frontend", "dist"),     # مخزن
    os.path.normpath(os.path.join(os.getcwd(), "frontend", "dist")),  # پشتیبان: cwd
]
FRONTEND_DIST = next(
    (c for c in FRONTEND_CANDIDATES if os.path.isdir(c)), FRONTEND_CANDIDATES[0])


@app.get("/api/health")
def health():
    return {"ok": True, "app": "samane-maliyar"}


if os.path.isdir(FRONTEND_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets")

    @app.get("/")
    def index():
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))

    @app.get("/{path:path}")
    def spa(path: str):
        """پشتیبانی از مسیرهای SPA"""
        candidate = os.path.join(FRONTEND_DIST, path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
else:
    @app.get("/")
    @app.get("/{path:path}")
    def index_missing():
        """باندل فرانت‌اند پیدا نشد — پیام راهنمای فارسی به‌جای 404 خالی"""
        return HTMLResponse(
            '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">'
            '<title>سامانه مالیار</title></head>'
            '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:3rem;line-height:2">'
            '<h2>سامانه مالیار — ماه افزار هوشمند رسا (MahAI.ir)</h2>'
            '<p>پوشه <b>frontend/dist</b> پیدا نشد — فایل zip را کامل و بدون تغییر Extract کنید '
            '(پوشه frontend باید کنار پوشه app باشد).</p>'
            '<p>وب‌سرویس سالم است: <a href="/api/health">/api/health</a></p>'
            '</body></html>')
