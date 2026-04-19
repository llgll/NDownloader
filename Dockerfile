# 使用国内镜像源
FROM node:20-alpine

WORKDIR /app

# 安装系统依赖
RUN apk add --no-cache libc6-compat

RUN npm config set registry https://registry.npmmirror.com


# 复制后端代码和依赖
COPY server/package*.json ./
RUN npm install

# 复制后端代码（包含已构建的前端文件 server/public）
COPY server ./

# 创建下载目录和数据目录
RUN mkdir -p /downloads /app/data

# 暴露端口
EXPOSE 3000

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3000

# 启动命令
CMD ["node", "index.js"]
