/**
 * 日志工具类
 * 格式: 时间戳 [日志级别] [模块名] [函数名:行号] 消息
 */

const fs = require('fs');
const path = require('path');

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

// 当前日志级别，可通过环境变量设置
const CURRENT_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL?.toUpperCase()] ?? LOG_LEVELS.INFO;

// 日志文件路径
let logFilePath = '';

/**
 * 设置日志文件路径
 */
function setLogFilePath(filePath) {
  logFilePath = filePath;
  // 确保日志目录存在
  const logDir = path.dirname(filePath);
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
}

/**
 * 获取日志文件路径
 */
function getLogFilePath() {
  return logFilePath;
}

/**
 * 写入日志到文件
 */
function writeToFile(formattedLog) {
  if (!logFilePath) return;

  try {
    fs.appendFileSync(logFilePath, formattedLog + '\n', { encoding: 'utf-8' });
  } catch (error) {
    console.error('写入日志文件失败:', error.message);
  }
}

class Logger {
  constructor(module) {
    this.module = module;
  }

  /**
   * 获取当前时间戳
   */
  _getTimestamp() {
    const now = new Date();
    return now.toISOString();
  }

  /**
   * 获取调用位置信息
   */
  _getCallerInfo() {
    const stack = new Error().stack;
    const lines = stack.split('\n');
    // 跳过当前函数和_logger函数，找到实际调用者
    const callerLine = lines[4] || lines[3] || '';
    const match = callerLine.match(/at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?/);
    if (match) {
      const functionName = match[1] || 'anonymous';
      const line = match[3];
      return { functionName, line };
    }
    return { functionName: 'unknown', line: '0' };
  }

  /**
   * 格式化日志消息
   */
  _format(level, message, ...args) {
    const timestamp = this._getTimestamp();
    const { functionName, line } = this._getCallerInfo();
    let formattedMessage = message;
    if (args.length > 0) {
      formattedMessage = args.reduce((msg, arg, index) => {
        const placeholder = `{${index}}`;
        if (msg.includes(placeholder)) {
          return msg.replace(placeholder, typeof arg === 'object' ? JSON.stringify(arg) : arg);
        }
        return msg + ' ' + (typeof arg === 'object' ? JSON.stringify(arg) : arg);
      }, message);
    }
    return `${timestamp} [${level}] [${this.module}] [${functionName}:${line}] ${formattedMessage}`;
  }

  /**
   * 输出日志
   */
  _log(level, levelName, message, ...args) {
    if (level < CURRENT_LEVEL) return;

    const formatted = this._format(levelName, message, ...args);

    // 输出到控制台
    switch (levelName) {
      case 'ERROR':
        console.error(formatted);
        break;
      case 'WARN':
        console.warn(formatted);
        break;
      case 'DEBUG':
        console.debug(formatted);
        break;
      default:
        console.log(formatted);
    }

    // 写入文件
    writeToFile(formatted);
  }

  /**
   * 调试日志
   */
  debug(message, ...args) {
    this._log(LOG_LEVELS.DEBUG, 'DEBUG', message, ...args);
  }

  /**
   * 信息日志
   */
  info(message, ...args) {
    this._log(LOG_LEVELS.INFO, 'INFO', message, ...args);
  }

  /**
   * 警告日志
   */
  warn(message, ...args) {
    this._log(LOG_LEVELS.WARN, 'WARN', message, ...args);
  }

  /**
   * 错误日志
   */
  error(message, ...args) {
    this._log(LOG_LEVELS.ERROR, 'ERROR', message, ...args);
  }
}

/**
 * 创建日志实例
 * @param {string} module - 模块名称
 */
function createLogger(module) {
  return new Logger(module);
}

module.exports = {
  createLogger,
  LOG_LEVELS,
  setLogFilePath,
  getLogFilePath
};
