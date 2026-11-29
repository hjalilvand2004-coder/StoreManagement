@echo off
chcp 65001 >nul
echo Stopping StoreManagement...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8000 " ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a 2>nul
)
taskkill /f /im uvicorn.exe 2>nul
echo Stopped.
timeout /t 2 /nobreak >nul
