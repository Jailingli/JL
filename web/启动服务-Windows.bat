@echo off
chcp 65001 >nul
title 库存管理系统 Web 服务
cd /d "%~dp0"

echo ============================================
echo   库存管理系统 Web 服务
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js
    echo.
    echo 请先安装 Node.js（建议 LTS 版本）：
    echo   https://nodejs.org/
    echo.
    echo 安装后重新双击本文件即可。
    echo.
    pause
    exit /b 1
)

echo Node.js 版本：
node --version
echo.

REM 默认端口 8080，可通过环境变量 PORT 修改，例如：set PORT=9000
if "%PORT%"=="" set PORT=8080

echo 服务地址：http://localhost:%PORT%
echo 局域网访问：http://本机IP:%PORT%
echo 数据文件：%~dp0data\db.json
echo.
echo 按 Ctrl+C 可停止服务
echo ============================================
echo.

node server.js %PORT%

pause
