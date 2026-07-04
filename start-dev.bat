@echo off
setlocal
cd /d "%~dp0"
echo.
echo LuckGem Boutique - development mode
echo Installing or repairing packages...
call npm install
if errorlevel 1 goto error
if not exist .env copy .env.example .env >nul
echo.
echo Public website: http://localhost:5173
echo Content studio: http://localhost:5173/admin
echo API health: http://localhost:8787/api/health
echo.
call npm run dev
goto end
:error
echo.
echo Installation failed. Confirm that Node.js 20 or newer is installed.
pause
:end
endlocal
