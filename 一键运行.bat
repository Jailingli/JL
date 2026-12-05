@echo off
chcp 65001 > nul
title 库存管理系统 — 一键运行（开发预览）

echo ================================================
echo    库存管理系统 Electron — 运行预览
echo ================================================
echo.

cd /d "%~dp0"

if not exist node_modules\electron (
  echo [❌] 未检测到依赖，请先双击"一键安装.bat"安装
  pause
  exit /b 1
)

echo [▶] 正在启动 Electron...
echo.
call npm start

pause
