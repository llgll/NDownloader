const path = require('path');

// 配置
const config = {
  // 服务端口
  port: process.env.PORT || 3000,

  // 默认下载线程数
  defaultThreads: parseInt(process.env.DEFAULT_THREADS) || 8,

  // 默认限速（0表示不限速，单位：KB/s）
  defaultSpeedLimit: parseInt(process.env.DEFAULT_SPEED_LIMIT) || 0,

  // 最大重试次数
  maxRetries: 3,

  // 进度保存间隔（毫秒）
  progressSaveInterval: 5000,

  // 分片大小（字节）
  chunkSize: 1024 * 1024, // 1MB

  // 最小分片大小（字节）
  minChunkSize: 64 * 1024, // 64KB

  // 并发请求数限制
  maxConcurrentRequests: 5,

  // 请求超时（毫秒）
  requestTimeout: 30000,

  // 磁盘空间预警阈值（GB）
  diskSpaceWarningThreshold: 5,

  // 临时文件后缀
  tempFileSuffix: '.ndownload',

  // 进度文件后缀
  progressFileSuffix: '.nprogress'
};

module.exports = config;
