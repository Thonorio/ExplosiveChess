@echo off
setlocal
title Volatile Chess
echo Starting Volatile Chess on http://localhost:3000 ...
start "" "http://localhost:3000"

where npx >nul 2>nul
if %errorlevel%==0 (
  npx --yes serve dist -l 3000
  goto :eof
)

where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 3000 --directory dist
  goto :eof
)

echo.
echo Please install Node.js or Python 3 (or run "docker compose up --build") to launch Volatile Chess.
pause
