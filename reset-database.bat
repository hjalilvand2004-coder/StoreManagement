@echo off
chcp 65001 >nul
title StoreManagement - Reset Database

cd /d "%~dp0"
color 0E

echo.
echo  ============================================================
echo            Reset StoreManagement Database
echo  ============================================================
echo.
echo  [!] WARNING: this operation deletes all current data
echo      and restores the database to its initial state (sample data).
echo.
echo  The following data will be deleted:
echo    - All users, customers, orders
echo    - All invoices, transactions, checks
echo    - All custom settings
echo.
set /p CONFIRM="Are you sure? (Y/N): "

if /i not "%CONFIRM%"=="Y" (
    echo.
    echo  [INFO] Operation cancelled.
    pause
    exit /b 0
)

echo.
echo  ------------------------------------------------------------
echo  [1/3] Stopping server if running...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)
echo  [OK] Done.

echo  [2/3] Removing old database...
if exist "app\backend\store.db" (
    del /q "app\backend\store.db"
    echo  [OK] store.db removed.
) else (
    echo  [INFO] Previous database not found.
)

echo  [3/3] Creating new database with sample data...
set PYTHONHOME=%~dp0python
set PYTHONPATH=%~dp0app\backend
python\python.exe "app\backend\seed.py"

if errorlevel 1 (
    color 0C
    echo.
    echo  [ERROR] Failed to create database!
    pause
    exit /b 1
)

echo.
echo  ============================================================
echo  [OK] Database reset successfully!
echo.
echo  You can now run start.bat.
echo  ============================================================
echo.
pause
