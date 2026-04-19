# 使用官方 Node.js 镜像
FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 设置 npm 国内镜像源
RUN npm config set registry https://registry.npmmirror.com

# 复制后端 package.json 并安装依赖
COPY server/package*.json ./
RUN npm install

# 复制后端所有代码（包含 public 目录）
COPY server .

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动命令
CMD ["node", "index.js"]
