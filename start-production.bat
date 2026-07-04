@echo off
setlocal
cd /d "%~dp0"
echo.
echo LuckGem Boutique - production mode
echo Installing or repairing packages...
call npm install
if errorlevel 1 goto error
if not exist .env copy .env.example .env >nul
call npm run verify
if errorlevel 1 goto error
echo.
echo Website and CMS: http://localhost:8787
echo Content studio: http://localhost:8787/admin
echo.
call npm start
goto end
:error
echo.
echo Startup verification failed. Review the messages above.
pause
:end
endlocal
