@echo off
chcp 65001 >nul
title StoreManagement Portable

REM ============================================================
REM  StoreManagement Portable - Windows Launcher
REM  No Python installation required - everything bundled
REM ============================================================

cd /d "%~dp0"
color 0A

echo.
echo  ============================================================
echo            StoreManagement Portable Edition
echo  ============================================================
echo.
echo  [INFO] Starting the system...
echo  [INFO] Do NOT close this window - server is running.
echo.
echo  Steps:
echo    1. Check portable Python
echo    2. Load FastAPI and SQLAlchemy modules
echo    3. Connect to SQLite database
echo    4. Start web server on port 8000
echo    5. Open browser
echo  ------------------------------------------------------------
echo.

REM --- Check portable Python ---
if not exist "python\python.exe" (
    color 0C
    echo  [ERROR] python folder not found!
    echo          The ZIP archive may not have been fully extracted.
    echo          Please extract the ENTIRE archive, including the "python" folder.
    echo.
    pause
    exit /b 1
)

REM --- Check application files ---
if not exist "app\backend\main.py" (
    color 0C
    echo  [ERROR] Application files not found!
    echo          The "app\backend" folder must exist.
    echo          Please extract the ENTIRE archive.
    echo.
    pause
    exit /b 1
)

echo  [OK] File structure verified.
echo  [..] Starting server...
echo.
echo  ============================================================
echo.

REM --- Run the server ---
set PYTHONHOME=%~dp0python
set PYTHONPATH=%~dp0app\backend
python\python.exe run.py

REM --- If server stopped ---
echo.
echo  ============================================================
echo  [INFO] Server stopped.
echo.
pause
