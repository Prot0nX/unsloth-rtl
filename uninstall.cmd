@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Patch-UnslothRTL.ps1" -Restore %*
if errorlevel 1 pause
