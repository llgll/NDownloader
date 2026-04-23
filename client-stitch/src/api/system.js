import { get, post } from './request.js';

/**
 * 系统相关 API
 */
export const systemApi = {
  /**
   * 获取系统信息
   */
  getSystemInfo() {
    return get('/system/status');
  },

  /**
   * 获取系统设置
   */
  getSettings() {
    return get('/system/settings');
  },

  /**
   * 保存系统设置
   * @param {Object} settings - 设置数据
   */
  saveSettings(settings) {
    return post('/system/settings', settings);
  },

  /**
   * 获取下载目录
   */
  getDownloadDir() {
    return get('/system/download-dir');
  },

  /**
   * 设置下载目录
   * @param {string} dir - 下载目录路径
   */
  setDownloadDir(dir) {
    return post('/system/download-dir', { downloadDir: dir });
  },

  /**
   * 获取日志
   * @param {Object} params - 查询参数 { level, startTime, endTime, page, pageSize }
   */
  getLogs(params = {}) {
    return get('/system/logs', params);
  },

  /**
   * 清空日志
   */
  clearLogs() {
    return post('/system/logs/clear');
  },

  /**
   * 导出日志
   */
  exportLogs() {
    return get('/system/logs/export');
  },

  /**
   * 获取磁盘使用情况
   */
  getDiskUsage() {
    return get('/system/disk-usage');
  },

  /**
   * 检查下载目录是否已设置
   */
  checkDownloadDir() {
    return get('/system/check-download-dir');
  },

  /**
   * 测试代理连接
   * @param {Object} proxyConfig - 代理配置 { type, host, port, username, password }
   */
  testProxyConnection(proxyConfig) {
    return post('/proxy/test', proxyConfig);
  },
};

export default systemApi;
