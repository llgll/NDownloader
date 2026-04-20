const fs = require('fs-extra');
const path = require('path');
const config = require('../config');
const { createLogger } = require('../utils/logger');
const logger = createLogger('SettingsManager');

class SettingsManager {
  constructor() {
    // 使用固定的数据目录存储设置文件本身（在应用目录下）
    this.appDataDir = path.join(__dirname, '../../.appdata');
    this.settingsPath = path.join(this.appDataDir, 'settings.json');
    
    // Docker 环境变量配置的基础目录（优先级最高）
    this.dockerBaseDir = process.env.BASE_DIR || '';
    
    // 固定的相对路径（相对于基础目录）
    this.RELATIVE_DOWNLOAD_DIR = '/downloads';
    this.RELATIVE_DATA_DIR = '/.data';
    
    this.settings = this.loadSettings();
    
    // 如果存在 Docker 环境变量，直接赋值到 settings 中
    if (this.dockerBaseDir) {
      logger.info('Docker 环境变量 BASE_DIR:', this.dockerBaseDir);
      this.settings.defaultBaseDir = this.dockerBaseDir;
      logger.info('已将 Docker 基础目录赋值到设置中:', this.settings.defaultBaseDir);
    }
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
      defaultBaseDir: '',  // 基础目录，空表示未设置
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
    return this.settings;
  }

  /**
   * 获取基础目录
   * 优先级：1. Docker环境变量 2. 用户设置 3. 空字符串
   */
  getBaseDir() {
    // 优先使用 Docker 环境变量
    if (this.dockerBaseDir) {
      return this.dockerBaseDir;
    }
    
    const baseDir = this.settings.defaultBaseDir;
    if (!baseDir || baseDir.trim() === '') {
      return '';
    }
    return baseDir;
  }

  /**
   * 获取下载目录（基础目录 + 相对路径）
   */
  getDownloadDir() {
    const baseDir = this.getBaseDir();
    if (!baseDir) {
      return '';
    }
    return path.join(baseDir, this.RELATIVE_DOWNLOAD_DIR);
  }

  /**
   * 获取数据目录（基础目录 + 相对路径）
   */
  getDataDir() {
    const baseDir = this.getBaseDir();
    if (!baseDir) {
      return '';
    }
    return path.join(baseDir, this.RELATIVE_DATA_DIR);
  }

  /**
   * 获取临时文件目录
   */
  getTempDir() {
    const dataDir = this.getDataDir();
    if (!dataDir) {
      return '';
    }
    return path.join(dataDir, 'temp');
  }

  /**
   * 检查是否已设置基础目录
   */
  hasDownloadDir() {
    // Docker 环境变量也算已设置
    if (this.dockerBaseDir) {
      return true;
    }
    const dir = this.settings.defaultBaseDir;
    return dir && dir.trim() !== '';
  }

  /**
   * 获取相对路径配置（用于前端显示）
   */
  getRelativePaths() {
    return {
      downloadDir: this.RELATIVE_DOWNLOAD_DIR,
      dataDir: this.RELATIVE_DATA_DIR
    };
  }

  async updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    // 确保应用数据目录存在
    await fs.ensureDir(this.appDataDir);
    await fs.writeJson(this.settingsPath, this.settings, { spaces: 2 });
  }
}

module.exports = new SettingsManager();
