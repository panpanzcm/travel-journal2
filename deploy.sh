#!/bin/bash
set -e

echo "========================================="
echo "  Travel Journal - Railway 一键部署"
echo "========================================="
echo ""

PROJECT_DIR="/Users/panpanpan/Documents/travel-journal"
cd "$PROJECT_DIR"

# Ensure Railway CLI is accessible
export PATH="$HOME/.npm-global/bin:$PATH"

# Step 1: Ensure Railway CLI is installed
if ! command -v railway &> /dev/null; then
  echo "📦 安装 Railway CLI..."
  mkdir -p "$HOME/.npm-global"
  npm config set prefix "$HOME/.npm-global" 2>/dev/null
  npm install -g @railway/cli
  export PATH="$HOME/.npm-global/bin:$PATH"
fi

echo "✅ Railway CLI 就绪"
echo ""

# Step 2: Login
echo "🔐 请登录 Railway（会打开浏览器）..."
echo "   如果还没有账号，会引导你创建一个。"
railway login

# Step 3: Build client
echo ""
echo "🔨 构建前端..."
cd "$PROJECT_DIR/client"
npm install --silent
npx vite build

# Step 4: Start project
echo ""
echo "🚀 部署到 Railway..."
cd "$PROJECT_DIR"

# Clean any test data.db before deploying
rm -f server/data.db server/data.db-shm server/data.db-wal
# Restore fresh data.json for first migration
if [ -f server/data.json.backup ]; then
  mv server/data.json.backup server/data.json
fi

railway init --yes

# Step 5: Deploy
echo ""
echo "📤 上传代码..."
railway up

echo ""
echo "========================================="
echo "  🎉 部署完成！"
echo "========================================="
echo ""
echo "在 Railway 后台查看你的公网链接。"
echo "输入以下命令获取地址："
echo "  railway status"
