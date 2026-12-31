@echo off
cd /d "%~dp0"
title Portal Aplikasi 734 - KPP Pratama Batulicin

if "%PORT%"=="" set PORT=8070
if "%HOST%"=="" set HOST=0.0.0.0
if "%DATA_DIR%"=="" set DATA_DIR=%~dp0data

if not exist "%DATA_DIR%" mkdir "%DATA_DIR%"

if exist "%~dp0runtime\node.exe" (
  "%~dp0runtime\node.exe" "%~dp0dist-server\index.js"
) else (
  node "%~dp0dist-server\index.js"
)
