# NDownloader - NAS网页下载器

一款专为NAS设计的轻量级HTTP/HTTPS直链下载工具，纯Node.js自研内核，无需依赖Aria2等第三方下载引擎。

## 核心特性

- **纯自研内核**：基于Node.js原生Stream流 + HTTP Range分片，无第三方依赖
- **多线程下载**：支持1-32线程并发，最大化利用带宽
- **断点续传**：支持主动暂停、网络中断、NAS重启后自动续传
- **代理支持**：HTTP/HTTPS/SOCKS5代理，支持全局/单任务配置
- **Web管理**：Vue3 + Naive UI，响应式设计，支持深色模式
- **Docker部署**：一键部署，支持目录挂载，配置持久化

## 技术栈

- **前端**：Vue3 + Naive UI + Vite
- **后端**：Node.js 20+ + Express
- **下载内核**：原生HTTP/HTTPS模块 + Stream流
- **数据存储**：JSON文件轻量存储
- **部署**：Docker + Docker Compose

## 快速开始

### Docker部署（推荐）

```bash
# 克隆项目
git clone <repository-url>
cd ndownloader

# 启动服务
docker-compose up -d

# 访问 http://localhost:3000
```

### 本地开发

```bash
# 安装依赖
npm install
cd client && npm install && cd ..

# 启动开发服务器
npm run dev

# 访问 http://localhost:5173
```

### 生产构建

```bash
# 构建前端
npm run build

# 启动生产服务
npm start
```

## 项目结构

```
ndownloader/
├── server/                 # 后端服务
│   ├── index.js           # 入口文件
│   ├── config.js          # 配置文件
│   ├── routes/            # API路由
│   │   ├── tasks.js       # 任务管理
│   │   ├── files.js       # 文件管理
│   │   ├── system.js      # 系统设置
│   │   └── proxy.js       # 代理设置
│   └── core/              # 核心模块
│       ├── downloadTask.js      # 下载任务类
│       ├── downloadManager.js   # 下载管理器
│       └── settingsManager.js   # 设置管理器
├── client/                # 前端项目
│   ├── src/
│   │   ├── views/         # 页面视图
│   │   ├── components/    # 组件
│   │   ├── stores/        # Pinia状态管理
│   │   └── api/           # API接口
│   └── package.json
├── docker-compose.yml     # Docker编排
├── Dockerfile             # Docker镜像
└── package.json
```

## 配置说明

### 环境变量

| 变量名 | 默认值 | 说明 |
|--------|--------|------|
| PORT | 3000 | 服务端口 |
| DOWNLOAD_DIR | /downloads | 下载目录 |
| DATA_DIR | /app/data | 数据目录 |
| DEFAULT_THREADS | 8 | 默认下载线程数 |
| DEFAULT_SPEED_LIMIT | 0 | 默认限速(KB/s) |

### Docker目录挂载

```yaml
volumes:
  - ./downloads:/downloads      # 下载文件
  - ./data:/app/data            # 配置和任务数据
```

## API接口

### 任务管理

- `GET /api/tasks` - 获取任务列表
- `POST /api/tasks` - 创建任务
- `POST /api/tasks/batch` - 批量创建任务
- `POST /api/tasks/:id/start` - 开始任务
- `POST /api/tasks/:id/pause` - 暂停任务
- `POST /api/tasks/:id/resume` - 继续任务
- `DELETE /api/tasks/:id` - 删除任务

### 文件管理

- `GET /api/files/list` - 获取文件列表
- `GET /api/files/tree` - 获取目录树
- `POST /api/files/mkdir` - 创建文件夹
- `POST /api/files/rename` - 重命名
- `DELETE /api/files/delete` - 删除文件

### 系统设置

- `GET /api/system/disk` - 磁盘信息
- `GET /api/system/settings` - 获取设置
- `POST /api/system/settings` - 保存设置
- `GET /api/system/logs` - 系统日志

## 断点续传原理

1. **分片计算**：根据文件大小和线程数，将文件划分为多个Range区间
2. **进度记录**：每个分片的下载进度实时保存到JSON文件
3. **续传恢复**：服务重启后读取进度文件，跳过已下载部分
4. **临时文件**：每个分片独立写入临时文件，完成后合并

## 注意事项

1. 仅支持HTTP/HTTPS直链下载，不支持BT/磁力链
2. 部分服务器不支持Range请求，将自动降级为单线程下载
3. 确保NAS磁盘空间充足，空间不足时任务会自动暂停
4. 建议设置合理的线程数，避免过多线程导致资源占用过高

## License

MIT
