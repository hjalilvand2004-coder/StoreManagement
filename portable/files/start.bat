@echo off
chcp 65001 >nul
title StoreManagement v3.2 - Portable

REM ============================================================
REM   StoreManagement v3.2 - Portable Edition
REM   نسخه قابل حمل - بدون نیاز به نصب پایتون
REM ============================================================

cd /d "%~dp0"

color 0A

echo.
echo  ============================================================
echo                                                           
echo            StoreManagement v3.2 - Portable Edition        
echo            نسخه قابل حمل سامانه فروش                      
echo                                                           
echo  ============================================================
echo.
echo  [INFO] در حال راه‌اندازی سامانه...
echo  [INFO] این پنجره را نبندید - سرور در حال اجراست
echo.
echo  ------------------------------------------------------------
echo  مراحل اجرا:
echo    1. بررسی پایتون قابل حمل (Python 3.12)
echo    2. بارگذاری ماژول‌های FastAPI و SQLAlchemy
echo    3. اتصال به بانک اطلاعاتی SQLite
echo    4. راه‌اندازی سرور وب روی پورت 8000
echo    5. باز کردن مرورگر
echo  ------------------------------------------------------------
echo.

REM بررسی وجود پایتون
if not exist "python\python.exe" (
    color 0C
    echo  [ERROR] پوشه python یافت نشد!
    echo          ممکن است فایل ZIP ناقص استخراج شده باشد.
    echo.
    pause
    exit /b 1
)

REM بررسی وجود اپلیکیشن
if not exist "app\backend\main.py" (
    color 0C
    echo  [ERROR] فایل‌های اپلیکیشن یافت نشد!
    echo          پوشه app\backend باید وجود داشته باشد.
    echo.
    pause
    exit /b 1
)

echo  [OK] ساختار فایل‌ها بررسی شد
echo  [..] در حال اجرای سرور...
echo.
echo  ============================================================
echo.

REM اجرای پایتون با run.py
REM --dev برای نمایش لاگ‌های کامل، بدون reload (پرتیبل)
set PYTHONHOME=%~dp0python
set PYTHONPATH=%~dp0app\backend
python\python.exe run.py

REM اگر سرور متوقف شد
echo.
echo  ============================================================
echo  [INFO] سرور متوقف شد.
echo.
pause
