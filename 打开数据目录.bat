@echo off
chcp 65001 > nul
title 库存管理系统 — 打开数据存储目录

echo 所有数据（商品/入库/领用/人员/地点）都存放在这个目录：
echo.

cd /d "%~dp0"
REM 用 Node 拿到 app.getPath('userData') 比较麻烦，这里直接打开默认位置
REM Windows 默认：%APPDATA%\库存管理系统
explorer "%APPDATA%\..\Local\库存管理系统" 2>nul || explorer "%APPDATA%\库存管理系统" 2>nul

echo.
echo 如果目录为空或找不到，请先运行一次程序（双击 一键运行.bat）
pause
