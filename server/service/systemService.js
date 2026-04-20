/**
 * 系统服务层 - 处理系统相关业务逻辑
 */

const path = require('path');
const fs = require('fs-extra');
const config = require('../config');
const settingsManager = require('../core/settingsManager');
const downloadManager = require('../core/downloadManager');
const { createLogger } = require('../utils/logger');
const logger = createLogger('SystemService');

class SystemService {
  /**
   * 获取磁盘信息
   */
  static async getDiskInfo() {
    // 使用用户设置的下载目录，如果未设置则使用默认路径
    const downloadDir = settingsManager.hasDownloadDir() 
      ? settingsManager.getDownloadDir() 
      : config.downloadDir;
    logger.info('开始获取磁盘信息, 路径:', downloadDir);
    try {
      // 使用 Node.js 内置的 fs.statfs (Node.js 18+)
      const stats = await fs.statfs(downloadDir);
      const total = stats.blocks * stats.bsize;
      const free = stats.bfree * stats.bsize;
      const used = total - free;

      const totalGB = (total / 1024 / 1024 / 1024).toFixed(2);
      const freeGB = (free / 1024 / 1024 / 1024).toFixed(2);
      const usedGB = (used / 1024 / 1024 / 1024).toFixed(2);

      const result = {
        total: parseFloat(totalGB),
        free: parseFloat(freeGB),
        used: parseFloat(usedGB),
        warning: free < config.diskSpaceWarningThreshold * 1024 * 1024 * 1024
      };

      logger.info('磁盘信息获取成功, 总空间:', totalGB, 'GB, 已用:', usedGB, 'GB, 可用:', freeGB, 'GB');
      return result;
    } catch (error) {
      logger.error('获取磁盘信息失败, 错误:', error.message);
      // 返回默认值
      return {
        total: 0,
        free: 0,
        used: 0,
        warning: false
      };
    }
  }

  /**
   * 获取系统设置
   */
  static getSettings() {
    logger.info('开始获取系统设置');
    const settings = settingsManager.getSettings();
    const relativePaths = settingsManager.getRelativePaths();
    
    // 添加实际的下载目录和数据目录信息（用于前端显示）
    const enrichedSettings = {
      ...settings,
      baseDir: settingsManager.getBaseDir(),
      downloadDir: settingsManager.getDownloadDir(),
      dataDir: settingsManager.getDataDir(),
      tempDir: settingsManager.getTempDir(),
      relativePaths: relativePaths,
      isDocker: !!process.env.BASE_DIR // 如果有 BASE_DIR 环境变量，说明是 Docker 环境
    };
    
    logger.info('系统设置获取成功, baseDir:', enrichedSettings.baseDir, '下载目录:', enrichedSettings.downloadDir);
    return enrichedSettings;
  }

  /**
   * 更新系统设置
   */
  static async updateSettings(settings) {
    logger.info('开始更新系统设置, 更新项:', Object.keys(settings));
    
    // 记录关键设置变更
    if (settings.autoCleanTemp !== undefined) {
      const oldValue = settingsManager.getSettings().autoCleanTemp;
      logger.info('自动清理临时文件设置变更, 从:', oldValue, '到:', settings.autoCleanTemp);
    }
    
    await settingsManager.updateSettings(settings);
    logger.info('系统设置更新成功');
  }

  /**
   * 获取日志
   */
  static async getLogs(lines = 100) {
    logger.info('开始获取日志, 请求行数:', lines);
    const logPath = path.join(settingsManager.appDataDir, 'app.log');

    if (!await fs.pathExists(logPath)) {
      logger.warn('日志文件不存在, 路径:', logPath);
      return [];
    }

    const content = await fs.readFile(logPath, 'utf-8');
    const logLines = content.split('\n').filter(line => line.trim()).slice(-lines);
    logger.info('日志获取成功, 返回行数:', logLines.length);
    return logLines;
  }

  /**
   * 清空日志
   */
  static async clearLogs() {
    logger.info('开始清空日志');
    const logPath = path.join(settingsManager.appDataDir, 'app.log');
    await fs.writeFile(logPath, '');
    logger.info('日志清空成功, 文件:', logPath);
    return true;
  }

  /**
   * 获取系统状态
   */
  static getSystemStatus() {
    logger.debug('开始获取系统状态');
    const status = {
      activeTasks: downloadManager.getActiveTaskCount(),
      waitingTasks: downloadManager.getWaitingTaskCount(),
      totalTasks: downloadManager.getTotalTaskCount(),
      uptime: process.uptime()
    };
    logger.debug('系统状态获取成功, 活跃任务:', status.activeTasks, '等待任务:', status.waitingTasks, '总任务:', status.totalTasks);
    return status;
  }
}

module.exports = SystemService;
