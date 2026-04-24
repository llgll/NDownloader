const path = require('path');

/**
 * 应用配置文件
 * 用于配置系统所有配置项
 *
 * 配置优先级（从高到低）:
 * 1. 环境变量 (适用于 Docker 部署或自定义配置)
 * 2. 配置文件默认值
 *
 * 目录结构说明:
 * - baseDir: 基础目录
 *   ├── downloads/     # 下载文件存放目录 (baseDir + '/downloads')
 *   └── .data/         # 数据目录
 *       ├── tasks/     # 任务数据
 *       ├── temp/      # 临时文件
 *       └── logs/      # 日志文件 (baseDir + '/.data/logs')
 */

// 默认基础目录
const defaultBaseDir = "D://Own-WorkSplace/App/NDownloader";

// 获取当前基础目录（支持环境变量覆盖）
function getBaseDir() {
  const envBaseDir = process.env.BASE_DIR;
  console.log("[Config] 环境变量 BASE_DIR:", envBaseDir);
  console.log("[Config] 默认基础目录:", defaultBaseDir);

  if (envBaseDir) {
    console.log("[Config] 使用环境变量作为基础目录:", envBaseDir);
    return envBaseDir;
  }
  console.log("[Config] 使用默认基础目录:", defaultBaseDir);
  return defaultBaseDir;
}

// 获取基础目录（只调用一次）
const baseDir = getBaseDir();

const config = {
  // ==================== 服务配置 ====================
  // 服务端口
  port: parseInt(process.env.PORT) || 3000,

  // ==================== 下载配置 ====================
  // 默认下载线程数
  defaultThreads: parseInt(process.env.DEFAULT_THREADS) || 8,

  // 默认限速（0表示不限速，单位：KB/s）
  defaultSpeedLimit: parseInt(process.env.DEFAULT_SPEED_LIMIT) || 0,

  // 最大重试次数
  maxRetries: 3,

  // 分片大小（字节）
  chunkSize: 1024 * 1024, // 1MB

  // 最小分片大小（字节）
  minChunkSize: 64 * 1024, // 64KB

  // 并发请求数限制
  maxConcurrentRequests: 5,

  // 请求超时（毫秒）
  requestTimeout: 30000,

  // ==================== 目录配置 ====================
  // 基础目录 - 可通过环境变量 BASE_DIR 覆盖
  baseDir: baseDir,

  // 下载目录 - baseDir + '/downloads'
  downloadDir: path.join(baseDir, 'downloads'),

  // 数据目录 - baseDir + '/.data'
  dataDir: path.join(baseDir, '.data'),

  // 日志目录 - baseDir + '/.data/logs'
  logDir: path.join(baseDir, '.data', 'logs'),

  // 临时文件目录 - baseDir + '/.data/temp'
  tempDir: path.join(baseDir, '.data', 'temp'),

  // 任务数据目录 - baseDir + '/.data/tasks'
  tasksDir: path.join(baseDir, '.data', 'tasks'),

  // ==================== 系统配置 ====================
  // 磁盘空间预警阈值（GB）
  diskSpaceWarningThreshold: 5
};

// 打印最终配置
console.log("[Config] ========== 最终配置 ==========");
console.log("[Config] baseDir:", config.baseDir);
console.log("[Config] downloadDir:", config.downloadDir);
console.log("[Config] dataDir:", config.dataDir);
console.log("[Config] ==============================");

module.exports = config;
