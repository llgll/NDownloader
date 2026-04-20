/**
 * 系统控制器 - 处理系统相关 HTTP 请求
 */

const SystemService = require('../service/system-service');
const ResponseUtil = require('../utils/response');
const { createLogger } = require('../utils/logger');
const logger = createLogger('SystemController');

class SystemController {
  /**
   * 获取磁盘信息
   */
  static async getDiskInfo(req, res) {
    logger.info('收到获取磁盘信息请求');
    try {
      const data = await SystemService.getDiskInfo();
      logger.info('获取磁盘信息成功, 总空间:', data.total, 'GB, 可用:', data.free, 'GB');
      return ResponseUtil.success(res, data);
    } catch (error) {
      logger.error('获取磁盘信息失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取系统设置
   */
  static getSettings(req, res) {
    logger.info('收到获取系统设置请求');
    try {
      const data = SystemService.getSettings();
      logger.info('获取系统设置成功, autoCleanTemp:', data.autoCleanTemp);
      return ResponseUtil.success(res, data);
    } catch (error) {
      logger.error('获取系统设置失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 更新系统设置
   */
  static async updateSettings(req, res) {
    logger.info('收到更新系统设置请求, 设置项:', Object.keys(req.body));
    try {
      await SystemService.updateSettings(req.body);
      
      // 记录关键设置变更
      if (req.body.autoCleanTemp !== undefined) {
        logger.info('自动清理临时文件设置已更新为:', req.body.autoCleanTemp);
      }
      if (req.body.defaultThreads !== undefined) {
        logger.info('默认线程数设置已更新为:', req.body.defaultThreads);
      }
      if (req.body.defaultDownloadDir !== undefined) {
        logger.info('默认下载目录设置已更新为:', req.body.defaultDownloadDir);
      }
      
      logger.info('系统设置保存成功');
      return ResponseUtil.success(res, null, '设置已保存');
    } catch (error) {
      logger.error('更新系统设置失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取日志
   */
  static async getLogs(req, res) {
    const { lines = 100 } = req.query;
    //logger.info('收到获取日志请求, 行数:', lines);
    try {
      const data = await SystemService.getLogs(parseInt(lines));
      //logger.info('获取日志成功, 返回行数:', data.length);
      return ResponseUtil.success(res, data);
    } catch (error) {
      logger.error('获取日志失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 清空日志
   */
  static async clearLogs(req, res) {
    logger.info('收到清空日志请求');
    try {
      await SystemService.clearLogs();
      logger.info('日志清空成功');
      return ResponseUtil.success(res, null, '日志已清空');
    } catch (error) {
      logger.error('清空日志失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取系统状态
   */
  static getSystemStatus(req, res) {
    logger.debug('收到获取系统状态请求');
    try {
      const data = SystemService.getSystemStatus();
      logger.debug('获取系统状态成功, 活跃任务:', data.activeTasks, '等待任务:', data.waitingTasks);
      return ResponseUtil.success(res, data);
    } catch (error) {
      logger.error('获取系统状态失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * SSE 日志流推送
   */
  static async getLogsStream(req, res) {
    logger.info('收到 SSE 日志流连接请求');

    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // 发送初始日志
    try {
      const logs = await SystemService.getLogs(100);
      res.write(`data: ${JSON.stringify({ type: 'init', logs })}\n\n`);
    } catch (error) {
      logger.error('发送初始日志失败:', error.message);
    }

    // 每 2 秒推送一次新日志
    const interval = setInterval(async () => {
      try {
        const logs = await SystemService.getLogs(100);
        res.write(`data: ${JSON.stringify({ type: 'update', logs })}\n\n`);
      } catch (error) {
        logger.error('推送日志失败:', error.message);
      }
    }, 2000);

    // 客户端断开连接时清理
    req.on('close', () => {
      clearInterval(interval);
      logger.info('SSE 日志流连接已关闭');
    });

    req.on('error', (err) => {
      clearInterval(interval);
      logger.error('SSE 日志流连接错误:', err.message);
    });
  }
}

module.exports = SystemController;
