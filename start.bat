@echo off
setlocal

rem ==================================================================
rem  Hamilim Sheli - Card Studio
rem  Double-click to start. On the first run this file downloads the
rem  app from GitHub; on every run after that it updates it.
rem ==================================================================

set "REPO=https://github.com/toko97/Hiam_humanity.git"
set "BRANCH=claude/trusting-wozniak-y16jau"

rem ---- Run from a copy in TEMP, so updating this file mid-run is safe ----
if /i not "%~1"=="--run" (
  copy /y "%~f0" "%TEMP%\hamilim-start.bat" >nul
  "%TEMP%\hamilim-start.bat" --run "%~dp0"
)
set "APP=%~2"
cd /d "%APP%"
title Hamilim Sheli - Card Studio

echo.
echo  ==========================================
echo    Hamilim Sheli - Card Studio
echo  ==========================================
echo.

rem ---- 1. Git: install automatically if missing ----
where git >nul 2>nul
if errorlevel 1 (
  echo  Git is not installed. Installing it now...
  where winget >nul 2>nul
  if errorlevel 1 goto :no_winget
  winget install --id Git.Git -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
)
where git >nul 2>nul
if errorlevel 1 goto :reopen

rem ---- 2. Download (first run) or update (every run) ----
set "BEFORE=none"
if exist ".git\" (
  for /f %%i in ('git rev-parse HEAD 2^>nul') do set "BEFORE=%%i"
) else (
  echo  Downloading the app for the first time...
  echo  If a GitHub sign-in window opens, sign in to continue.
  git init -q
  git remote add origin %REPO%
)
echo  Checking for updates...
git fetch -q origin %BRANCH%:refs/remotes/origin/%BRANCH%
if errorlevel 1 (
  if "%BEFORE%"=="none" goto :download_failed
  echo  Could not check for updates ^(no internet?^). Starting the current version.
) else (
  git reset -q --hard origin/%BRANCH%
)
set "AFTER=none"
for /f %%i in ('git rev-parse HEAD 2^>nul') do set "AFTER=%%i"
if not "%BEFORE%"=="%AFTER%" if not "%BEFORE%"=="none" echo  Updated to the newest version.

rem ---- 3. Node.js: install automatically if missing ----
where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js is not installed. Installing it now...
  where winget >nul 2>nul
  if errorlevel 1 goto :no_winget
  winget install --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
where node >nul 2>nul
if errorlevel 1 goto :reopen
node -e "process.exit(+process.versions.node.split('.')[0] >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo  Node.js is too old. Updating it now...
  winget upgrade --id OpenJS.NodeJS.LTS -e --silent --accept-package-agreements --accept-source-agreements
  goto :reopen
)

rem ---- 4. Packages: on the first run and after every update ----
set "NEED_INSTALL="
if not exist "node_modules\" set "NEED_INSTALL=1"
if not "%BEFORE%"=="%AFTER%" set "NEED_INSTALL=1"
if defined NEED_INSTALL (
  echo  Installing packages. This takes a minute...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo  Package installation failed. Check the internet connection and try again.
    pause
    exit /b 1
  )
)

rem ---- 5. API keys (first run only) ----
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

rem ---- 6. Start the server and open the browser ----
echo.
echo  Starting... the browser will open in a few seconds.
echo  Keep this window open while working. Close it to stop.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 3; Start-Process 'http://127.0.0.1:3000'"
call npm start
echo.
echo  The server stopped.
pause
exit /b 0

:no_winget
echo  Could not install automatically on this computer.
echo  Install Git from https://git-scm.com and Node.js LTS from https://nodejs.org,
echo  then double-click start.bat again.
pause
exit /b 1

:reopen
echo  The installation finished, but Windows needs a fresh window to see it.
echo  Close this window and double-click start.bat again.
pause
exit /b 1

:download_failed
echo.
echo  The download failed. Check the internet connection, make sure you
echo  signed in to GitHub with an account that can see the repository,
echo  and double-click start.bat again.
rmdir /s /q ".git" 2>nul
pause
exit /b 1
