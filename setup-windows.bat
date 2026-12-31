@echo off
cd /d "%~dp0"
echo === Setup Portal Aplikasi 734 KPP Pratama Batulicin ===
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js belum terinstal. Instal Node.js LTS dari https://nodejs.org/
  pause
  exit /b 1
)

echo [1/2] Menginstal dependensi...
call npm install
if errorlevel 1 (
  echo [ERROR] Gagal menjalankan npm install.
  pause
  exit /b 1
)

echo [2/2] Melakukan build frontend & server TypeScript...
call npm run build
if errorlevel 1 (
  echo [ERROR] Gagal melakukan build.
  pause
  exit /b 1
)

echo.
echo Setup selesai! Jalankan "start-server.bat" untuk membuka portal.
pause
