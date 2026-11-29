@echo off
chcp 65001 >nul
title StoreManagement - Reset Database

cd /d "%~dp0"
color 0E

echo.
echo  ============================================================
echo            بازنشانی بانک اطلاعاتی StoreManagement
echo  ============================================================
echo.
echo  [!] هشدار: این عملیات تمام داده‌های فعلی را حذف می‌کند
echo      و دیتابیس را به حالت اولیه (داده‌های نمونه) برمی‌گرداند.
echo.
echo  داده‌های زیر حذف خواهند شد:
echo    - تمام کاربران، مشتریان، سفارش‌ها
echo    - تمام فاکتورها، تراکنش‌ها، چک‌ها
echo    - تمام تنظیمات سفارشی
echo.
set /p CONFIRM="آیا مطمئن هستید؟ (Y/N): "

if /i not "%CONFIRM%"=="Y" (
    echo.
    echo  [INFO] عملیات لغو شد.
    pause
    exit /b 0
)

echo.
echo  ------------------------------------------------------------
echo  [1/3] توقف سرور در صورت اجرا...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)
echo  [OK] انجام شد

echo  [2/3] حذف دیتابیس قدیمی...
if exist "app\backend\store.db" (
    del /q "app\backend\store.db"
    echo  [OK] store.db حذف شد
) else (
    echo  [INFO] دیتابیس قبلی یافت نشد
)

echo  [3/3] ساخت دیتابیس جدید با داده‌های نمونه...
set PYTHONHOME=%~dp0python
set PYTHONPATH=%~dp0app\backend
python\python.exe "app\backend\seed.py"

if errorlevel 1 (
    color 0C
    echo.
    echo  [ERROR] خطا در ساخت دیتابیس!
    pause
    exit /b 1
)

echo.
echo  ============================================================
echo  [OK] دیتابیس با موفقیت بازنشانی شد!
echo.
echo  اکنون می‌توانید start.bat را اجرا کنید.
echo  ============================================================
echo.
pause
