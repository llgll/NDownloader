const fs = require('fs-extra');
const path = require('path');
const config = require('../config');

class SettingsManager {
  constructor() {
    // 使用固定的数据目录存储设置文件本身（在应用目录下）
    this.appDataDir = path.join(__dirname, '../../.appdata');
    this.settingsPath = path.join(this.appDataDir, 'settings.json');
    this.settings = this.loadSettings();
  }

  loadSettings() {
    try {
      if (fs.existsSync(this.settingsPath)) {
        return fs.readJsonSync(this.settingsPath);
      }
    } catch (error) {
      console.error('加载设置失败:', error);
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
   * 如果未设置，返回空字符串（表示必须设置）
   */
  getDownloadDir() {
    const downloadDir = this.settings.defaultDownloadDir;
    if (!downloadDir || downloadDir.trim() === '') {
      return '';
    }
    return downloadDir;
  }

  /**
   * 获取数据目录（基于用户设置的下载路径）
   */
  getDataDir() {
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
