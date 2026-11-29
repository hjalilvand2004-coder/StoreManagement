#!/usr/bin/env python3
"""
build_portable.py - ساخت نسخه قابل حمل ویندوزی StoreManagement

این اسکریپت یک نسخه پرتیبل کامل می‌سازد که بدون نصب پایتون اجرا می‌شود.

روش کار:
  1. دانلود پایتون embeddable ویندوز 3.12 از python.org
  2. دانلود wheelهای ویندوزی همه وابستگی‌ها (با pip download)
  3. استخراج مستقیم embeddable Python + wheelها در site-packages
  4. کپی کد backend + frontend/dist + store.db
  5. ساخت فایل‌های start.bat / stop.bat / run.py / README.txt

پیش‌نیازها (روی ماشین سازنده):
  - Python 3.10+ (با pip)
  - اینترنت (برای دانلود wheels)
  - کد پروژه در StoreManagement/ (با frontend/dist از پیش build شده)

نحوه اجرا:
  python build_portable.py

خروجی:
  StoreManagement_Portable/  → پوشه پرتیبل آماده
  سپس آن را zip کنید.
"""
import os
import sys
import shutil
import subprocess
import urllib.request
import zipfile
from pathlib import Path

# ===================== تنظیمات =====================
PYTHON_VERSION = "3.12.7"
PYTHON_URL = f"https://www.python.org/ftp/python/{PYTHON_VERSION}/python-{PYTHON_VERSION}-embed-amd64.zip"

# وابستگی‌های پین‌شده (مطابق نصب فعلی پروژه)
WHEELS = [
    "fastapi==0.115.0",
    "starlette==0.38.6",
    "uvicorn==0.32.0",
    "sqlalchemy==2.0.54",
    "pydantic==2.9.2",
    "pydantic_core==2.23.4",
    "PyJWT==2.10.1",
    "python-dotenv==1.2.4",
    "typing-extensions==4.16.0",
    "annotated-types==0.8.0",
    "anyio==4.15.1",
    "h11==0.16.0",
    "idna==3.20",
    "click==8.5.0",
    "greenlet==3.5.6",
    "pyyaml==6.0.3",
    "python-multipart==0.0.9",
]

# مسیرها (نسبی به محل این اسکریپت)
SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent  # مخزن ریشه
SRC_BACKEND = PROJECT_ROOT / "StoreManagement" / "backend"
SRC_FRONTEND = PROJECT_ROOT / "StoreManagement" / "frontend"
OUT_DIR = SCRIPT_DIR / "build_output"
BUILD_TMP = SCRIPT_DIR / "_build_tmp"


def log(msg):
    print(f"  {msg}")


def run(cmd, **kw):
    log(f"$ {' '.join(cmd) if isinstance(cmd, list) else cmd}")
    return subprocess.run(cmd, check=True, **kw)


def main():
    print("=" * 60)
    print("  ساخت نسخه پرتیبل StoreManagement")
    print("=" * 60)

    # پاکسازی
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    if BUILD_TMP.exists():
        shutil.rmtree(BUILD_TMP)
    BUILD_TMP.mkdir(parents=True)

    portable = OUT_DIR / "StoreManagement_Portable"
    portable.mkdir(parents=True)

    # ---------- 1. دانلود پایتون embeddable ----------
    print("\n[1/6] دانلود پایتون embeddable...")
    py_zip = BUILD_TMP / f"python-{PYTHON_VERSION}-embed-amd64.zip"
    if not py_zip.exists():
        log(f"دانلود از {PYTHON_URL}")
        urllib.request.urlretrieve(PYTHON_URL, py_zip)
    log(f"حجم: {py_zip.stat().st_size // 1024 // 1024} MB")

    print("\n[2/6] استخراج پایتون...")
    py_dir = portable / "python"
    py_dir.mkdir()
    with zipfile.ZipFile(py_zip) as z:
        z.extractall(py_dir)
    log("✓ استخراج شد")

    # ایجاد site-packages
    site_pkg = py_dir / "Lib" / "site-packages"
    site_pkg.mkdir(parents=True)

    # ---------- 2. دانلود wheelهای ویندوزی ----------
    print("\n[3/6] دانلود wheelهای ویندوزی...")
    wheels_dir = BUILD_TMP / "winwheels"
    wheels_dir.mkdir()
    cmd = [
        sys.executable, "-m", "pip", "download",
        "--platform", "win_amd64",
        "--python-version", "3.12",
        "--only-binary=:all:",
        "--no-deps",
        "--dest", str(wheels_dir),
    ] + WHEELS
    run(cmd)
    log(f"✓ {len(list(wheels_dir.glob('*.whl')))} wheel دانلود شد")

    # ---------- 3. استخراج wheelها در site-packages ----------
    print("\n[4/6] استخراج wheelها در site-packages...")
    for whl in wheels_dir.glob("*.whl"):
        with zipfile.ZipFile(whl) as z:
            z.extractall(site_pkg)
    log("✓ استخراج شد")

    # پاکسازی فایل‌های غیرضروری
    for d in site_pkg.glob("*.dist-info"):
        shutil.rmtree(d)
    for d in site_pkg.glob("*-*.data"):
        # فقط headers را حذف می‌کنیم، نه فایل‌های binary که در data/platlib هستند
        headers = d / "headers"
        if headers.exists():
            shutil.rmtree(headers)
    for d in site_pkg.glob("*/tests"):
        shutil.rmtree(d)
    for d in site_pkg.glob("*/test"):
        if d.is_dir():
            shutil.rmtree(d)
    log("✓ فایل‌های اضافی حذف شد")

    # ---------- 4. کانفیگ _pth ----------
    print("\n[5/6] کانفیگ python312._pth...")
    pth_file = py_dir / "python312._pth"
    pth_content = f"""python312.zip
.
Lib\\site-packages

# Uncomment to run site.main() automatically
import site
"""
    pth_file.write_text(pth_content, encoding="utf-8")
    log("✓ _pth نوشته شد")

    # ---------- 5. کپی اپلیکیشن ----------
    print("\n[6/6] کپی اپلیکیشن...")
    app_dir = portable / "app"
    app_backend = app_dir / "backend"
    app_backend.mkdir(parents=True)

    # backend .py + store.db
    for py in SRC_BACKEND.glob("*.py"):
        shutil.copy(py, app_backend)
    db = SRC_BACKEND / "store.db"
    if db.exists():
        shutil.copy(db, app_backend)
    # routers
    routers = app_backend / "routers"
    routers.mkdir()
    for py in (SRC_BACKEND / "routers").glob("*.py"):
        shutil.copy(py, routers)
    log("✓ backend کپی شد")

    # frontend dist
    app_frontend = app_dir / "frontend"
    app_frontend.mkdir()
    shutil.copytree(SRC_FRONTEND / "dist", app_frontend / "dist")
    if (SRC_FRONTEND / "public").exists():
        shutil.copytree(SRC_FRONTEND / "public", app_frontend / "public")
    log("✓ frontend کپی شد")

    # ---------- 6. فایل‌های اجرایی و README ----------
    print("\n[7/7] ساخت فایل‌های اجرایی و README...")
    src_files = SCRIPT_DIR / "files"
    if src_files.exists():
        for f in src_files.iterdir():
            shutil.copy(f, portable)
    log("✓ فایل‌ها کپی شد")

    # ---------- گزارش ----------
    print("\n" + "=" * 60)
    print("  ✓ نسخه پرتیبل ساخته شد!")
    print("=" * 60)
    print(f"  مسیر: {portable}")

    # محاسبه حجم
    total = sum(f.stat().st_size for f in portable.rglob("*") if f.is_file())
    print(f"  حجم: {total // 1024 // 1024} MB")
    print(f"  تعداد فایل: {sum(1 for _ in portable.rglob('*') if _.is_file())}")
    print()
    print("  برای ساخت ZIP:")
    print(f"    cd {OUT_DIR}")
    print(f"    zip -r StoreManagement_Portable_v3.2.zip StoreManagement_Portable")

    # پاکسازی tmp
    shutil.rmtree(BUILD_TMP)


if __name__ == "__main__":
    main()
