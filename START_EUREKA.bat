@echo off
setlocal
cd /d "%~dp0eureka-server"
where mvn >nul 2>nul
if errorlevel 1 (
  echo Maven was not found. Install Maven and ensure mvn is on PATH.
  pause
  exit /b 1
)
call mvn spring-boot:run
pause
