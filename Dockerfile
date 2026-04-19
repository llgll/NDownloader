# 构建阶段 - 构建前端
FROM node:20-alpine AS builder

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 复制并安装前端依赖
COPY client/package*.json ./client/
RUN cd client && npm install

# 复制前端代码并构建
COPY client ./client
RUN cd client && npm run build

# 生产阶段 - 运行后端 + 前端
FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 复制后端代码和依赖
COPY server/package*.json ./server/
RUN cd server && npm install
COPY server ./server

# 复制构建好的前端文件到后端 public 目录
RUN mkdir -p server/public
COPY --from=builder /app/client/dist ./server/public

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动命令
CMD ["node", "server/index.js"]
