#!/usr/bin/env bash
# 库存管理系统 Web 服务启动脚本（Linux / macOS）
cd "$(dirname "$0")" || exit 1

echo "============================================"
echo "  库存管理系统 Web 服务"
echo "============================================"
echo

if ! command -v node >/dev/null 2>&1; then
  echo "[错误] 未检测到 Node.js，请先安装（建议 LTS 版本）"
  echo "  Ubuntu/Debian: sudo apt install nodejs npm"
  echo "  CentOS/RHEL:   sudo yum install nodejs"
  echo "  官网:          https://nodejs.org/"
  exit 1
fi

echo -n "Node.js 版本："; node --version
echo

PORT="${PORT:-8080}"
echo "服务地址：http://localhost:${PORT}"
echo "局域网访问：http://服务器IP:${PORT}"
echo "数据文件：$(pwd)/data/db.json"
echo
echo "按 Ctrl+C 可停止服务"
echo "============================================"
echo

exec node server.js "$PORT"
