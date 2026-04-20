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
    
    // Docker 环境变量配置的下载目录（优先级最高）
    this.dockerDownloadDir = process.env.DOWNLOAD_DIR || '';
    this.dockerDataDir = process.env.DATA_DIR || '';
    
    this.settings = this.loadSettings();
    
    // 如果存在 Docker 环境变量，直接赋值到 settings 中
    if (this.dockerDownloadDir) {
      logger.info('Docker 环境变量 DOWNLOAD_DIR:', this.dockerDownloadDir);
      this.settings.defaultDownloadDir = this.dockerDownloadDir;
      logger.info('已将 Docker 下载目录赋值到设置中:', this.settings.defaultDownloadDir);
    }
    
    if (this.dockerDataDir) {
      logger.info('Docker 环境变量 DATA_DIR:', this.dockerDataDir);
      this.settings.defaultDataDir = this.dockerDataDir;
      logger.info('已将 Docker 数据目录赋值到设置中:', this.settings.defaultDataDir);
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
      defaultDownloadDir: '',  // 空表示未设置，必须设置才能下载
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
   * 获取用户设置的下载目录
   * 优先级：1. Docker环境变量 2. 用户设置 3. 空字符串
   */
  getDownloadDir() {
    // 优先使用 Docker 环境变量
    if (this.dockerDownloadDir) {
      return this.dockerDownloadDir;
    }
    
    const downloadDir = this.settings.defaultDownloadDir;
    if (!downloadDir || downloadDir.trim() === '') {
      return '';
    }
    return downloadDir;
  }

  /**
   * 获取数据目录
   * 优先级：1. Docker环境变量 2. 基于下载路径计算
   */
  getDataDir() {
    // 优先使用 Docker 环境变量
    if (this.dockerDataDir) {
      return this.dockerDataDir;
    }
    
    const downloadDir = this.getDownloadDir();
    if (!downloadDir) {
      return '';
    }
    return path.join(downloadDir, '.data');
  }

  /**
   * 检查是否已设置下载目录
   */
  hasDownloadDir() {
    // Docker 环境变量也算已设置
    if (this.dockerDownloadDir) {
      return true;
    }
    const dir = this.settings.defaultDownloadDir;
    return dir && dir.trim() !== '';
  }

  async updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    // 确保应用数据目录存在
    await fs.ensureDir(this.appDataDir);
    await fs.writeJson(this.settingsPath, this.settings, { spaces: 2 });
  }
}

module.exports = new SettingsManager();
