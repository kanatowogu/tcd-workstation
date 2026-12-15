@echo off
setlocal
cd /d "%~dp0" || goto fail
where node.exe >nul 2>&1 || goto missing
where npm.cmd >nul 2>&1 || goto missing
if not exist "node_modules\.bin\vite.cmd" (
    echo Installing game dependencies...
    call npm.cmd ci --prefer-offline --no-audit --no-fund
    if errorlevel 1 goto fail
)
echo Keep this window open while playing. Press Ctrl+C to stop.
call npm.cmd run dev -- --host 127.0.0.1 --open /tcd-workstation/
if errorlevel 1 goto fail
exit /b 0

:missing
echo Please install Node.js with npm from https://nodejs.org/
:fail
echo Game startup failed. See the message above.
pause
exit /b 1
