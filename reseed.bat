@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0"
set "PYTHON="
for %%P in (python python3 py) do (
    where %%P >nul 2>nul
    if !errorlevel! equ 0 (
        set "PYTHON=%%P"
        goto :found
    )
)
echo Python not found!
pause
exit /b 1
:found
echo Reseeding database...
cd /d "%ROOT%backend"
del /q store.db 2>nul
%PYTHON% seed.py
echo.
echo Done. Run start.bat again.
pause
