@echo off
setlocal
cd /d "%~dp0backend"
if not exist .env (
  echo ERROR: backend\.env is missing.
  echo Copy backend\.env.example to backend\.env and set your MySQL password first.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing backend dependencies using npm.cmd...
  call npm.cmd install
  if errorlevel 1 goto failed
)
echo Starting four microservices and API gateway...
call npm.cmd start
if errorlevel 1 goto failed
exit /b 0
:failed
echo.
echo Backend failed. Read the error above. Check backend\.env and MySQL first.
pause
exit /b 1
