@echo off
setlocal
title Hamilim Sheli - Card Studio
cd /d "%~dp0"

echo.
echo  ==========================================
echo    Hamilim Sheli - Card Studio
echo  ==========================================
echo.

rem ---- 1. Node.js: install automatically if missing ----
where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js is not installed. Installing it now...
  where winget >nul 2>nul
  if errorlevel 1 (
    echo  Could not install automatically. Opening the Node.js download page.
    echo  Install the LTS version, then double-click start.bat again.
    start "" https://nodejs.org/en/download
    pause
    exit /b 1
  )
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
)

where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js was installed, but Windows needs a fresh window to find it.
  echo  Close this window and double-click start.bat again.
  pause
  exit /b 1
)

rem ---- 2. Node.js version 22 or newer ----
node -e "process.exit(+process.versions.node.split('.')[0] >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo  Node.js is too old. Updating it now...
  winget upgrade --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  echo  Close this window and double-click start.bat again.
  pause
  exit /b 1
)

rem ---- 3. Packages (first run only) ----
if not exist "node_modules\" (
  echo  Installing packages for the first time. This takes a minute...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo  Package installation failed. Check the internet connection and try again.
    pause
    exit /b 1
  )
)

rem ---- 4. API keys (first run only) ----
if not exist ".env" (
  copy /y ".env.example" ".env" >nul
  echo.
  echo  Notepad will open now. Paste your keys after the = sign:
  echo    ANTHROPIC_API_KEY=...   ^(Claude^)
  echo    OPENAI_API_KEY=...      ^(images^)
  echo  Save the file ^(Ctrl+S^) and close Notepad to continue.
  echo.
  notepad ".env"
)

rem ---- 5. Start the server and open the browser ----
echo  Starting... the browser will open in a few seconds.
echo  Keep this window open while working. Close it to stop.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:3000'"
call npm start

echo.
echo  The server stopped.
pause
