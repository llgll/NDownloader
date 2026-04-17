# 使用Node.js 20 Alpine轻量版镜像
FROM node:20-alpine

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 复制package.json和package-lock.json
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production

# 复制服务器代码
COPY server ./server

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000
ENV DOWNLOAD_DIR=/downloads
ENV DATA_DIR=/app/data

# 启动命令
CMD ["node", "server/index.js"]
