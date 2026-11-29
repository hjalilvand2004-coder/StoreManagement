@echo off
chcp 65001 >nul
title StoreManagement - Stop

cd /d "%~dp0"
color 0E

echo.
echo  ============================================================
echo            در حال توقف سرور StoreManagement...
echo  ============================================================
echo.

REM پیدا کردن و بستن پردازشی که روی پورت 8000 در حال گوش دادن است
set "FOUND=0"
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    echo  [..] در حال بستن پردازش PID: %%a
    taskkill /F /PID %%a >nul 2>&1
    if not errorlevel 1 (
        echo  [OK] پردازش %%a بسته شد
        set "FOUND=1"
    )
)

REM همچنین هر python.exe که run.py را اجرا می‌کند را ببند
for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq python.exe" /FO list ^| findstr "PID:"') do (
    for /f "tokens=*" %%c in ('wmic process where "ProcessId=%%a" get CommandLine 2^>nul ^| findstr /I "run.py"') do (
        taskkill /F /PID %%a >nul 2>&1
        echo  [OK] پردازش پایتون run.py بسته شد (PID: %%a)
        set "FOUND=1"
    )
)

if "%FOUND%"=="0" (
    echo  [INFO] هیچ سرور در حال اجرا یافت نشد.
    echo         ممکن است قبلاً متوقف شده باشد.
) else (
    echo.
    echo  [OK] سرور با موفقیت متوقف شد.
)

echo.
echo  ============================================================
timeout /t 3 >nul
exit /b 0
