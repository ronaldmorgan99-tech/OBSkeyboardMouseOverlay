@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  echo Install Python 3.10 or newer with the Python launcher, then try again.
  pause
  exit /b 1
)
if not exist dist\index.html (
  echo First run npm ci and npm run build in this folder.
  pause
  exit /b 1
)
py companion\server.py
if errorlevel 1 pause
