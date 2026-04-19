const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');

const config = require('./config');
const taskRoutes = require('./routes/tasks');
const systemRoutes = require('./routes/system');
const proxyRoutes = require('./routes/proxy');
const downloadManager = require('./core/downloadManager');
const settingsManager = require('./core/settingsManager');

const app = express();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API路由（放在静态文件之前，避免被覆盖）
app.use('/api/tasks', taskRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/proxy', proxyRoutes);

// 静态文件服务（前端构建文件）
app.use(express.static(path.join(__dirname, 'public')));

// 前端路由兜底 - 处理前端路由
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send('Frontend not found. Please build the client first.');
  }
});

// 错误处理中间件
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    code: 500,
    msg: err.message || '服务器内部错误',
    data: null
  });
});

// 初始化
async function init() {
  try {
    // 确保应用数据目录存在（存储设置和日志）
    await fs.ensureDir(settingsManager.appDataDir);

    // 如果用户已设置下载目录，则创建相关目录
    if (settingsManager.hasDownloadDir()) {
      const userDownloadDir = settingsManager.getDownloadDir();
      const userDataDir = settingsManager.getDataDir();

      console.log('用户下载目录:', userDownloadDir);
      console.log('用户数据目录:', userDataDir);

      await fs.ensureDir(userDownloadDir);
      await fs.ensureDir(userDataDir);
      await fs.ensureDir(path.join(userDataDir, 'tasks'));
      await fs.ensureDir(path.join(userDataDir, 'temp'));

      // 加载未完成的任务
      await downloadManager.loadTasks();
    } else {
      console.log('警告: 未设置下载目录，请在系统设置中配置下载路径');
    }

    // 启动服务器
    const PORT = config.port;
    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   NDownloader - NAS网页下载器                          ║
║   服务已启动，访问 http://localhost:${PORT}               ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('初始化失败:', error);
    process.exit(1);
  }
}

init();
