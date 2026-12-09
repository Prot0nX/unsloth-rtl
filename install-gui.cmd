@echo off
setlocal
cd /d "%~dp0"
node tools\gui-installer.js %*
if errorlevel 1 (
  echo.
  echo Failed to start Unsloth RTL GUI. Ensure Node.js 22+ is installed.
  pause
)
