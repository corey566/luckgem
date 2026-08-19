@echo off
setlocal
cd /d "%~dp0"
echo.
echo LuckGem Boutique - development mode
echo Installing or refreshing packages...
call npm install
if errorlevel 1 goto install_error
if not exist .env copy .env.example .env >nul

echo.
echo Running LuckGem preflight checks...
call npm run preflight
if errorlevel 1 goto preflight_error

echo.
echo Public website: http://localhost:5173
echo Content studio: http://localhost:5173/admin
echo API health: http://localhost:8787/api/health
echo.
call npm run dev
goto end

:install_error
echo.
echo Package installation failed. Confirm Node.js 20.19 or newer and an active internet connection.
pause
goto end

:preflight_error
echo.
echo Preflight checks failed. The message above identifies the file or type error that must be corrected before development starts.
pause

:end
endlocal
