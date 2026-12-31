@echo off
cd /d "%~dp0"
title Portal Aplikasi 734 - KPP Pratama Batulicin

if not exist "dist\index.html" (
  echo Build belum ditemukan, menjalankan build terlebih dahulu...
  call npm run build
  if errorlevel 1 (
    echo [ERROR] Build gagal.
    pause
    exit /b 1
  )
)

if not exist "dist-server\index.js" (
  call npm run build:server
  if errorlevel 1 (
    echo [ERROR] Build server gagal.
    pause
    exit /b 1
  )
)

if "%PORT%"=="" set PORT=8070
if "%HOST%"=="" set HOST=0.0.0.0

echo Menjalankan Portal Aplikasi 734 pada port %PORT%...
node dist-server\index.js
pause
