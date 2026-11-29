@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM StoreManagement v2.0 - Windows Quick Start
REM Just double-click this file to run the entire system

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "DIST=%FRONTEND%\dist"
set "DB=%BACKEND%\store.db"
set "LOGS=%ROOT%logs"

if not exist "%LOGS%" mkdir "%LOGS%"

echo ==========================================
echo   StoreManagement v2.0 - Windows
echo ==========================================
echo.

REM Detect Python
set "PYTHON="
for %%P in (python python3 py) do (
    where %%P >nul 2>nul
    if !errorlevel! equ 0 (
        set "PYTHON=%%P"
        goto :found
    )
)
echo [ERROR] Python not found!
echo Please install Python 3.10+ from https://python.org
echo During install, check "Add Python to PATH"
pause
exit /b 1

:found
echo [OK] Python: %PYTHON%
%PYTHON% --version

REM Install Python packages if needed
%PYTHON% -c "import fastapi, sqlalchemy, jwt" 2>nul
if %errorlevel% neq 0 (
    echo.
    echo [INFO] Installing Python packages (offline^)...
    cd /d "%BACKEND%"
    %PYTHON% install_offline.py
    if !errorlevel! neq 0 (
        echo [ERROR] Failed to install packages
        pause
        exit /b 1
    )
)

REM Seed database if missing
if not exist "%DB%" (
    echo.
    echo [INFO] Creating database...
    cd /d "%BACKEND%"
    %PYTHON% seed.py
)

REM Kill any process on port 8000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a 2>nul
)

REM Start backend
echo.
echo [INFO] Starting server...
cd /d "%BACKEND%"
start "StoreManagement Server" /MIN cmd /c "%PYTHON% -m uvicorn main:app --host 0.0.0.0 --port 8000 > "%LOGS%\backend.log" 2>&1"

REM Wait for server to start
echo [INFO] Waiting for server...
set /a tries=0
:wait
timeout /t 1 /nobreak >nul
set /a tries+=1
curl -s -o nul http://localhost:8000/api 2>nul
if errorlevel 1 (
    if !tries! lss 15 goto :wait
    echo [ERROR] Server failed to start
    pause
    exit /b 1
)

echo [OK] Server is running!

REM Open browser
echo.
echo ==========================================
echo   SUCCESS! StoreManagement v2.0 is running
echo ==========================================
echo.
echo  Store:     http://localhost:8000
echo  Admin:     http://localhost:8000/admin
echo  Delivery:  http://localhost:8000/delivery
echo  API Docs:  http://localhost:8000/docs
echo.
echo  Login:
echo    Customer: 09120000002 / 123456
echo    Admin:    09120000001 / 123456
echo    Courier:  09120000004 / 123456
echo.
echo  To stop: close the "StoreManagement Server" window
echo  Or run: stop.bat
echo.

start http://localhost:8000

pause
