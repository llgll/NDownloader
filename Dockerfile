# 构建阶段
FROM node:20-alpine AS builder

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 复制根目录 package.json
COPY package*.json ./

# 复制客户端代码
COPY client ./client

# 复制服务端代码
COPY server ./server

# 安装客户端依赖并构建
RUN cd client && npm install && npm run build

# 安装服务端依赖
RUN cd server && npm install

# 生产阶段
FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 从构建阶段复制构建好的文件
COPY --from=builder /app/server ./server
COPY --from=builder /app/client/dist ./client/dist

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动命令
CMD ["node", "server/index.js"]
