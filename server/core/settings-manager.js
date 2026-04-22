const fs = require('fs-extra');
const path = require('path');
const config = require('../config');
const { createLogger } = require('../utils/logger');
const logger = createLogger('SettingsManager');

class SettingsManager {
  constructor() {
    // 设置文件存储路径（使用系统临时目录或固定位置存储设置）
    this.settingsDir = path.join(__dirname, '../.appdata');
    this.settingsPath = path.join(this.settingsDir, 'settings.json');

    // 从 config 统一获取基础目录
    this.baseDir = config.baseDir;

    this.settings = this.loadSettings();

    logger.info('SettingsManager 初始化完成，基础目录:', this.baseDir);
  }

  loadSettings() {
    try {
      if (fs.existsSync(this.settingsPath)) {
        return fs.readJsonSync(this.settingsPath);
      }
    } catch (error) {
      logger.error('加载设置失败:', error);
    }

    // 默认设置
    return {
      defaultThreads: config.defaultThreads,
      defaultSpeedLimit: config.defaultSpeedLimit,
      maxRetries: config.maxRetries,
      autoCleanTemp: true,
      showNotification: true,
      proxy: {
        enabled: false,
        type: 'http',
        host: '',
        port: 8080,
        username: '',
        password: ''
      }
    };
  }

  getSettings() {
    // 返回设置时，将 defaultSpeedLimit 映射为 speedLimit（前端使用的字段名）
    return {
      ...this.settings,
      speedLimit: this.settings.defaultSpeedLimit || 0
    };
  }

  /**
   * 获取基础目录
   * 统一从 config 获取
   */
  getBaseDir() {
    return this.baseDir;
  }

  /**
   * 获取下载目录
   * 统一从 config 获取
   */
  getDownloadDir() {
    return config.downloadDir;
  }

  /**
   * 获取数据目录
   * 统一从 config 获取
   */
  getDataDir() {
    return config.dataDir;
  }

  /**
   * 获取临时文件目录
   * 统一从 config 获取
   */
  getTempDir() {
    return config.tempDir;
  }

  /**
   * 获取任务数据目录
   * 统一从 config 获取
   */
  getTasksDir() {
    return config.tasksDir;
  }

  /**
   * 获取日志目录
   * 统一从 config 获取
   */
  getLogDir() {
    return config.logDir;
  }

  /**
   * 检查是否已设置基础目录
   * 现在基础目录始终有值（通过 config 配置）
   */
  hasDownloadDir() {
    return !!this.baseDir;
  }

  /**
   * 获取相对路径配置（用于前端显示）
   */
  getRelativePaths() {
    return {
      downloadDir: 'downloads',
      dataDir: '.data'
    };
  }

  async updateSettings(newSettings) {
    // 映射前端字段到后端字段
    const mappedSettings = { ...newSettings };
    
    // 如果前端传递了 speedLimit，映射到 defaultSpeedLimit
    if (newSettings.speedLimit !== undefined) {
      mappedSettings.defaultSpeedLimit = parseInt(newSettings.speedLimit) || 0;
      delete mappedSettings.speedLimit; // 删除前端字段，避免重复
    }
    
    this.settings = { ...this.settings, ...mappedSettings };
    // 确保设置目录存在
    await fs.ensureDir(this.settingsDir);
    await fs.writeJson(this.settingsPath, this.settings, { spaces: 2 });
    
    // 同时更新 config 中的默认值（影响新创建的任务）
    if (mappedSettings.defaultSpeedLimit !== undefined) {
      config.defaultSpeedLimit = mappedSettings.defaultSpeedLimit;
    }
  }
}

module.exports = new SettingsManager();
