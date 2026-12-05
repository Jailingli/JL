@echo off
chcp 65001 > nul
title 库存管理系统 — 一键安装依赖

echo ================================================
echo    库存管理系统 Electron 工程 — 安装依赖
echo ================================================
echo.

REM 1. 检查 Node.js
where node >nul 2>&1
if errorlevel 1 (
  echo [❌] 未检测到 Node.js，需要先安装。
  echo.
  echo 下载地址：https://nodejs.org/zh-cn/download
  echo 建议安装 LTS 版本（v20+），安装时勾选"Add to PATH"。
  echo.
  echo 安装完成后请重启此脚本。
  pause
  exit /b 1
)
echo [✅] Node.js: %node --version%

where npm >nul 2>&1
if errorlevel 1 ( echo [❌] npm 不可用 & pause & exit /b 1 )
echo [✅] npm: %npm --version%

echo.
echo ----------------------------------------
echo  开始安装 Electron & electron-builder...
echo  （首次安装需要下载 ~200MB，请耐心等待）
echo ----------------------------------------
echo.

cd /d "%~dp0"
call npm install --registry=https://registry.npmmirror.com

if errorlevel 1 (
  echo.
  echo [❌] 依赖安装失败，请检查网络或手动运行 npm install
  pause
  exit /b 1
)

echo.
echo ================================================
echo  ✅ 安装完成！
echo.
echo  接下来可以：
echo    ① 开发预览：双击 一键运行.bat
echo    ② 打包 EXE： 双击 一键打包.bat
echo    ③ 直接启动： 双击 一键运行.bat
echo ================================================
pause
