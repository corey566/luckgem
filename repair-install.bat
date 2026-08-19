@echo off
setlocal
cd /d "%~dp0"
echo Removing the existing package installation...
if exist node_modules rmdir /s /q node_modules
if exist package-lock.json del /q package-lock.json
call npm cache verify
call npm install
if errorlevel 1 (
  echo Installation repair failed.
) else (
  echo Installation repaired.
  call npm run preflight
  if errorlevel 1 (
    echo Preflight checks found a problem.
  ) else (
    echo Preflight checks passed. Run start-dev.bat.
  )
)
pause
endlocal
