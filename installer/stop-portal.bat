@echo off
echo Menghentikan Portal Aplikasi 734...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*dist-server*index.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }"
echo Selesai.
