@echo off
chcp 65001 >nul
title StoreManagement - Stop

cd /d "%~dp0"
color 0E

echo.
echo  ============================================================
echo            Stopping StoreManagement server...
echo  ============================================================
echo.

REM --- Find and kill processes on ports 8000-8004 (fallback ports) ---
set "FOUND=0"
for /L %%P in (8000,1,8004) do (
    for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%%P " ^| findstr "LISTENING"') do (
        echo  [..] Stopping process PID: %%a (port %%P)
        taskkill /F /PID %%a >nul 2>&1
        if not errorlevel 1 (
            echo  [OK] Process %%a terminated.
            set "FOUND=1"
        )
    )
)

REM --- Also kill any python.exe running run.py ---
for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq python.exe" /FO list ^| findstr "PID:"') do (
    for /f "tokens=*" %%c in ('wmic process where "ProcessId=%%a" get CommandLine 2^>nul ^| findstr /I "run.py"') do (
        taskkill /F /PID %%a >nul 2>&1
        echo  [OK] Python run.py process terminated (PID: %%a)
        set "FOUND=1"
    )
)

if "%FOUND%"=="0" (
    echo  [INFO] No running server was found.
    echo          It may have already been stopped.
) else (
    echo.
    echo  [OK] Server stopped successfully.
)

echo.
echo  ============================================================
timeout /t 3 >nul
exit /b 0
