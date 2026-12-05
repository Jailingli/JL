@echo off
chcp 65001 > nul
title 库存管理系统 — 一键打包

echo ================================================
echo    库存管理系统 Electron — 打包 EXE
echo ================================================
echo.

cd /d "%~dp0"

if not exist node_modules\electron-builder (
  echo [❌] 未检测到依赖，请先双击"一键安装.bat"安装
  pause
  exit /b 1
)

echo [▶] 开始打包 Windows x64...
echo     （首次打包会下载 Electron 运行时，约 150MB）
echo.
echo     输出目录：%~dp0dist
echo.
call npm run dist:win

if errorlevel 1 (
  echo.
  echo [❌] 打包失败
  pause
  exit /b 1
)

echo.
echo ================================================
echo  ✅ 打包完成！
echo.
echo  输出目录：%~dp0dist
echo  里面有：
echo    📦 安装版（.exe）：双击安装到桌面
echo    🚀 便携版（portable.exe）：双击即用，无需安装
echo ================================================
pause
