# 后端 Dockerfile
FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

# 复制 package.json
COPY package*.json ./

# 安装依赖
RUN npm install

# 复制服务端代码
COPY . .

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动命令
CMD ["node", "index.js"]
