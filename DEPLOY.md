# 部署指南

## 方案一：Railway（推荐）

[Railway](https://railway.app) 免费额度包含持久存储，支持 Socket.io。

1. 注册并安装 CLI:
```bash
npm i -g @railway/cli
```

2. 登录并部署:
```bash
cd /Users/panpanpan/Documents/travel-journal
railway login
railway init
railway up
```

3. 部署完成后获得公网 URL，如 `travel-journal.up.railway.app`

**特性**:
- 内置 SQLite 数据库，数据持久化
- Socket.io 实时协同
- 文件上传到服务器磁盘（Railway 有持久卷）

---

## 方案二：Render

1. 注册 https://render.com
2. 创建 New Web Service → 连接 Git 仓库
3. 配置:
   - Build Command: `cd client && npm install && npm run build && cd ../server && npm install`
   - Start Command: `cd server && NODE_ENV=production tsx src/index.ts`
   - Plan: Free

部署后获得 `https://travel-journal.onrender.com` 地址。
免费计划：15 分钟无活动后休眠，首次访问自动唤醒。

---

## 方案三：自建 VPS

```bash
# 安装 Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 部署
git clone <你的仓库> /app/travel-journal
cd /app/travel-journal
cd client && npm install && npm run build && cd ..
cd server && npm install

# 启动 (使用 PM2 持久化)
npm i -g pm2
cd server && pm2 start "NODE_ENV=production tsx src/index.ts" --name travel-journal
pm2 save && pm2 startup
```

---

## 本地开发

```bash
# 终端1 - 后端  http://localhost:3001
cd server && npm run dev

# 终端2 - 前端  http://localhost:5173
cd client && npm run dev
```
