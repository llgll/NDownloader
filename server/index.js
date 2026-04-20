const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');

const config = require('./config');
const taskRoutes = require('./routes/tasks');
const systemRoutes = require('./routes/system');
const proxyRoutes = require('./routes/proxy');
const downloadManager = require('./core/download-manager');
const settingsManager = require('./core/settings-manager');
const { setLogFilePath } = require('./utils/logger');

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
    // 创建所有必要的目录
    const dirs = [
      settingsManager.getDownloadDir(),
      settingsManager.getDataDir(),
      settingsManager.getTasksDir(),
      settingsManager.getTempDir(),
      settingsManager.getLogDir()
    ];

    for (const dir of dirs) {
      await fs.ensureDir(dir);
    }

    // 设置日志文件路径
    const logFilePath = path.join(settingsManager.getLogDir(), 'app.log');
    setLogFilePath(logFilePath);

    console.log('下载目录:', settingsManager.getDownloadDir());
    console.log('数据目录:', settingsManager.getDataDir());
    console.log('日志目录:', settingsManager.getLogDir());
    console.log('日志文件:', logFilePath);

    // 加载未完成的任务
    await downloadManager.loadTasks();

    // 启动服务器
    const PORT = config.port;
    app.listen(PORT, () => {
      // 获取目录信息
      const baseDir = settingsManager.getBaseDir();
      const downloadDir = settingsManager.getDownloadDir();
      const dataDir = settingsManager.getDataDir();

      // 确定配置来源
      let configSource = '默认配置';
      if (process.env.BASE_DIR) {
        configSource = '环境变量 (BASE_DIR)';
      } else {
        configSource = '配置文件 (config.js)';
      }

      console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   NDownloader - NAS网页下载器                          ║
║   服务已启动，访问 http://localhost:${PORT}               ║
║                                                        ║
╠════════════════════════════════════════════════════════╣
║   配置来源: ${configSource.padEnd(45)}║
║   基础目录: ${baseDir.padEnd(45)}║
║   下载目录: ${downloadDir.padEnd(45)}║
║   数据目录: ${dataDir.padEnd(45)}║
╚════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('初始化失败:', error);
    process.exit(1);
  }
}

init();
