const fs = require('fs-extra');
const path = require('path');
const http = require('http');
const https = require('https');
const { URL } = require('url');
const { HttpProxyAgent } = require('http-proxy-agent');
const { HttpsProxyAgent } = require('https-proxy-agent');
const { SocksProxyAgent } = require('socks-proxy-agent');
const config = require('../config');
const settingsManager = require('./settings-manager');
const EventEmitter = require('events');
const { createLogger } = require('../utils/logger');
const TokenBucket = require('./token-bucket');
const logger = createLogger('DownloadTask');

// 生成时间戳后缀
function generateTimestampSuffix() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hour = String(now.getHours()).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');
  const second = String(now.getSeconds()).padStart(2, '0');
  return `_${year}${month}${day}${hour}${minute}${second}`;
}

// 检查文件名是否存在，如果存在则添加时间戳后缀
async function checkAndRenameFile(filePath) {
  if (!await fs.pathExists(filePath)) {
    return filePath;
  }

  const dir = path.dirname(filePath);
  const ext = path.extname(filePath);
  const basename = path.basename(filePath, ext);

  // 递归检查，确保新文件名也不存在
  let newFilePath;
  do {
    newFilePath = path.join(dir, `${basename}${generateTimestampSuffix()}${ext}`);
  } while (await fs.pathExists(newFilePath));

  return newFilePath;
}

class DownloadTask extends EventEmitter {
  constructor(options) {
    super();
    this.id = options.id;
    this.url = options.url;
    this.filename = options.filename || '';
    this.originalFilename = this.filename; // 保存原始文件名，用于重命名时参考
    this.savePath = options.savePath || '';
    this.threads = options.threads || config.defaultThreads;
    this.speedLimit = options.speedLimit || 0;
    this.proxy = options.proxy || null;
    this.hashValue = options.hashValue || '';
    this.hashType = options.hashType || 'sha256';

    this.totalSize = 0;
    this.downloadedSize = 0;
    this.progress = 0;
    this.speed = 0;
    this.status = 'waiting'; // waiting, downloading, paused, completed, failed, insufficient_space
    this.error = null;
    this.createdAt = options.createdAt || new Date().toISOString();
    this.completedAt = null;

    this.chunks = [];
    this.supportsRange = false;
    this.tempDir = '';
    this.progressFile = '';
    this.finalFile = '';

    this._speedHistory = [];
    this._lastDownloadedSize = 0;
    this._speedInterval = null;
    this._activeConnections = new Map();
    this._retryCount = 0;
    
    // 初始化限速器（如果设置了限速）
    this._tokenBucket = null;
    if (this.speedLimit > 0) {
      // 限速单位是 KB/s，转换为 B/s
      const rateBytesPerSecond = this.speedLimit * 1024;
      this._tokenBucket = new TokenBucket(rateBytesPerSecond);
      logger.info('任务限速已启用, 任务ID:', this.id, '限速:', this.speedLimit, 'KB/s');
    }

    logger.info('任务实例创建, 任务ID:', this.id, 'URL:', this.url, '线程数:', this.threads, '哈希类型:', this.hashType || '无');
  }

  // 获取文件信息
  async fetchFileInfo() {
    logger.info('开始获取文件信息, 任务ID:', this.id, 'URL:', this.url);
    return new Promise((resolve, reject) => {
      const url = new URL(this.url);
      const agent = this.getProxyAgent();

      const options = {
        method: 'HEAD',
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        headers: {
          'User-Agent': 'NDownloader/1.0'
        },
        agent,
        timeout: config.requestTimeout
      };

      const request = (url.protocol === 'https:' ? https : http).request(options, async (response) => {
        // 处理重定向
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          logger.info('检测到重定向, 任务ID:', this.id, '新URL:', response.headers.location);
          this.url = new URL(response.headers.location, this.url).toString();
          return this.fetchFileInfo().then(resolve).catch(reject);
        }

        if (response.statusCode !== 200 && response.statusCode !== 206) {
          logger.error('获取文件信息失败, 任务ID:', this.id, 'HTTP状态码:', response.statusCode);
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }

        this.totalSize = parseInt(response.headers['content-length']) || 0;
        this.supportsRange = response.headers['accept-ranges'] === 'bytes';

        logger.info('获取文件信息成功, 任务ID:', this.id, '大小:', this.totalSize, '支持断点续传:', this.supportsRange);

        // 获取文件名
        if (!this.filename) {
          const contentDisposition = response.headers['content-disposition'];
          if (contentDisposition) {
            const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            if (match) {
              this.filename = decodeURIComponent(match[1].replace(/['"]/g, ''));
              logger.info('从响应头获取文件名, 任务ID:', this.id, '文件名:', this.filename);
            }
          }

          if (!this.filename) {
            this.filename = path.basename(url.pathname) || 'unknown';
            logger.info('从URL获取文件名, 任务ID:', this.id, '文件名:', this.filename);
          }
        }

        resolve({
          totalSize: this.totalSize,
          supportsRange: this.supportsRange,
          filename: this.filename
        });
      });

      request.on('error', (err) => {
        logger.error('获取文件信息请求失败, 任务ID:', this.id, '错误:', err.message);
        reject(err);
      });
      request.on('timeout', () => {
        logger.error('获取文件信息请求超时, 任务ID:', this.id);
        request.destroy();
        reject(new Error('请求超时'));
      });

      request.end();
    });
  }

  // 获取代理Agent
  getProxyAgent() {
    const proxyConfig = this.proxy || settingsManager.getSettings().proxy;

    if (!proxyConfig || !proxyConfig.enabled) {
      return undefined;
    }

    const { type, host, port, username, password } = proxyConfig;
    const auth = username && password ? `${username}:${password}@` : '';

    logger.debug('使用代理, 任务ID:', this.id, '代理类型:', type, '代理地址:', `${host}:${port}`);

    if (type === 'http' || type === 'https') {
      const proxyUrl = `http://${auth}${host}:${port}`;
      return new URL(this.url).protocol === 'https:'
        ? new HttpsProxyAgent(proxyUrl)
        : new HttpProxyAgent(proxyUrl);
    } else if (type === 'socks5') {
      const proxyUrl = `socks5://${auth}${host}:${port}`;
      return new SocksProxyAgent(proxyUrl);
    }

    return undefined;
  }

  // 从 URL 提取文件名
  extractFilenameFromUrl(url) {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const filename = pathname.substring(pathname.lastIndexOf('/') + 1);
      // 解码 URL 编码
      const decoded = decodeURIComponent(filename);
      // 如果没有文件名，使用默认名称
      if (!decoded || decoded.length === 0) {
        return 'unnamed_download';
      }
      return decoded;
    } catch (error) {
      return 'unnamed_download';
    }
  }

  // 初始化下载
  // fileInfo: 可选，传入已有的文件信息 { filename, totalSize, supportsRange }，用于重新下载时跳过 fetchFileInfo
  async init(fileInfo = null) {
    logger.info('开始初始化下载任务, 任务ID:', this.id);

    // 检查是否已设置下载目录
    if (!settingsManager.hasDownloadDir()) {
      throw new Error('未设置下载目录，请先在系统设置中配置下载路径');
    }

    const userDownloadDir = settingsManager.getDownloadDir();
    const userDataDir = settingsManager.getDataDir();
    logger.info('用户下载目录:', userDownloadDir, '数据目录:', userDataDir);

    // 设置保存路径
    // 如果 savePath 是绝对路径则直接使用，否则与用户设置的下载目录拼接
    const baseDir = path.isAbsolute(this.savePath)
      ? this.savePath
      : path.join(userDownloadDir, this.savePath);
    await fs.ensureDir(baseDir);

    this.tempDir = path.join(userDataDir, 'temp', this.id);
    this.progressFile = path.join(userDataDir, 'tasks', `${this.id}.json`);

    await fs.ensureDir(this.tempDir);

    // 获取文件信息（如果没有传入）
    if (fileInfo) {
      this.filename = fileInfo.filename || this.filename;
      this.totalSize = fileInfo.totalSize || 0;
      this.supportsRange = fileInfo.supportsRange !== false;
      logger.info('使用传入的文件信息, 任务ID:', this.id, '文件名:', this.filename, '大小:', this.totalSize);
    } else {
      // 先尝试获取文件信息，失败不阻塞任务创建
      try {
        await this.fetchFileInfo();
      } catch (error) {
        logger.warn('获取文件信息失败, 任务将继续创建, 任务ID:', this.id, '错误:', error.message);
        // 使用默认文件名（从URL提取）
        if (!this.filename) {
          this.filename = this.extractFilenameFromUrl(this.url);
          logger.info('使用URL提取的文件名, 任务ID:', this.id, '文件名:', this.filename);
        }
        // 状态设为 fetchFailed，前端需要显示获取文件信息失败
        this.status = 'fetchFailed';
        this.error = `获取文件信息失败: ${error.message}`;
        logger.info('任务状态设为 fetchFailed, 任务ID:', this.id);
      }
    }

    // 确保文件名已设置，避免 finalFile 变成目录路径
    if (!this.filename) {
      this.filename = this.extractFilenameFromUrl(this.url);
    }

    this.finalFile = path.join(baseDir, this.filename);

    // 检查磁盘空间
    try {
      const fs = require('fs-extra');
      const stats = await fs.statfs(baseDir);
      const freeSpace = stats.bfree * stats.bsize;
      logger.info('检查磁盘空间, 任务ID:', this.id, '可用空间:', freeSpace, '需要空间:', this.totalSize);
      if (freeSpace < this.totalSize) {
        this.status = 'insufficient_space';
        logger.error('磁盘空间不足, 任务ID:', this.id, '可用:', freeSpace, '需要:', this.totalSize);
        throw new Error('磁盘空间不足');
      }
    } catch (error) {
      // 如果无法获取磁盘信息，跳过检查
      logger.warn('无法检查磁盘空间, 任务ID:', this.id, '错误:', error.message);
    }

    // 加载已有进度
    await this.loadProgress();

    // 如果不支持Range或文件较小，使用单线程
    if (!this.supportsRange || this.totalSize < config.chunkSize * 2) {
      this.threads = 1;
      logger.info('使用单线程下载, 任务ID:', this.id, '原因:', !this.supportsRange ? '不支持断点续传' : '文件较小');
    }

    // 初始化分片
    if (this.chunks.length === 0) {
      this.initChunks();
    }

    // 计算已下载大小
    this.downloadedSize = this.chunks.reduce((sum, chunk) => sum + chunk.downloaded, 0);
    this.progress = this.totalSize > 0 ? (this.downloadedSize / this.totalSize) * 100 : 0;

    logger.info('任务初始化完成, 任务ID:', this.id, '已下载:', this.downloadedSize, '进度:', this.progress.toFixed(2) + '%', '分片数:', this.chunks.length);
  }

  // 初始化分片
  initChunks() {
    const chunkSize = Math.max(
      config.minChunkSize,
      Math.ceil(this.totalSize / this.threads)
    );

    this.chunks = [];
    for (let i = 0; i < this.threads; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize - 1, this.totalSize - 1);

      if (start >= this.totalSize) break;

      this.chunks.push({
        index: i,
        start,
        end,
        downloaded: 0,
        status: 'pending', // pending, downloading, completed
        tempFile: path.join(this.tempDir, `chunk_${i}.tmp`)
      });
    }

    logger.info('初始化分片完成, 任务ID:', this.id, '分片数:', this.chunks.length);
  }

  // 加载进度
  async loadProgress() {
    try {
      // 确保 progressFile 已设置
      if (!this.progressFile) {
        const userDataDir = settingsManager.getDataDir();
        this.progressFile = path.join(userDataDir, 'tasks', `${this.id}.json`);
      }
      if (await fs.pathExists(this.progressFile)) {
        const progress = await fs.readJson(this.progressFile);
        this.chunks = progress.chunks || [];
        this.downloadedSize = progress.downloadedSize || 0;
        logger.info('加载进度成功, 任务ID:', this.id, '已下载:', this.downloadedSize, '分片数:', this.chunks.length);
      } else {
        logger.info('无历史进度文件, 任务ID:', this.id);
      }
    } catch (error) {
      logger.error('加载进度失败, 任务ID:', this.id, '错误:', error.message);
    }
  }

  // 保存进度
  async saveProgress() {
    try {
      // 确保 progressFile 已设置
      if (!this.progressFile) {
        const userDataDir = settingsManager.getDataDir();
        this.progressFile = path.join(userDataDir, 'tasks', `${this.id}.json`);
      }

      const progress = {
        id: this.id,
        url: this.url,
        filename: this.filename,
        savePath: this.savePath,
        totalSize: this.totalSize,
        downloadedSize: this.downloadedSize,
        progress: this.progress,
        status: this.status,
        chunks: this.chunks,
        createdAt: this.createdAt,
        hashValue: this.hashValue,
        hashType: this.hashType,
        finalFile: this.finalFile
      };
      await fs.writeJson(this.progressFile, progress);
      logger.debug('保存进度成功, 任务ID:', this.id, '状态:', this.status, '进度:', this.progress.toFixed(2) + '%');
    } catch (error) {
      logger.error('保存进度失败, 任务ID:', this.id, '错误:', error.message);
    }
  }

  // 开始下载
  async start() {
    if (this.status === 'downloading') {
      logger.warn('任务已在下载中, 无需重复启动, 任务ID:', this.id);
      return;
    }

    // 实时获取最新系统设置（代理和限速）
    this._refreshSettings();

    // 如果之前获取文件信息失败，再次尝试
    if (this.totalSize === 0 || !this.filename) {
      try {
        logger.info('任务重新获取文件信息, 任务ID:', this.id);
        await this.fetchFileInfo();
        // 重新初始化分片
        if (this.chunks.length === 0) {
          this.initChunks();
        }
      } catch (error) {
        logger.error('重新获取文件信息失败, 任务ID:', this.id, '错误:', error.message);
        this.status = 'failed';
        this.error = `获取文件信息失败: ${error.message}`;
        this.emit('statusChange', this.status);
        return;
      }
    }

    const oldStatus = this.status;
    this.status = 'downloading';
    this.emit('statusChange', this.status);
    logger.info('任务状态变更, 任务ID:', this.id, '从:', oldStatus, '到: downloading');

    // 启动速度计算
    this._startSpeedCalculation();

    try {
      // 并发下载分片
      const concurrency = Math.min(this.chunks.length, config.maxConcurrentRequests);
      const queue = this.chunks.filter(c => c.status !== 'completed');

      logger.info('开始下载分片, 任务ID:', this.id, '总分片:', this.chunks.length, '待下载:', queue.length, '并发数:', concurrency);

      await this.downloadWithConcurrency(queue, concurrency);

      // 合并分片
      if (this.status === 'downloading') {
        logger.info('开始合并分片, 任务ID:', this.id);
        await this.mergeChunks();

        // 验证最终文件是否成功创建
        const fs = require('fs-extra');
        const finalFileExists = await fs.pathExists(this.finalFile);
        if (!finalFileExists) {
          throw new Error('合并文件失败：最终文件未创建');
        }

        const finalFileStats = await fs.stat(this.finalFile);
        if (finalFileStats.size !== this.totalSize) {
          logger.warn('文件大小不匹配, 任务ID:', this.id, '期望:', this.totalSize, '实际:', finalFileStats.size);
          // 如果大小不匹配但差距不大，继续完成
          if (Math.abs(finalFileStats.size - this.totalSize) > 1024 * 1024) {
            throw new Error('合并文件失败：文件大小不匹配');
          }
        }

        logger.info('任务合并完成, 任务ID:', this.id, '文件路径:', this.finalFile);

        const oldStatus = this.status;
        this.status = 'completed';
        this.completedAt = new Date().toISOString();
        this.progress = 100;

        logger.info('任务状态变更, 任务ID:', this.id, '从:', oldStatus, '到: completed');

        // 清理临时文件（合并成功后）
        await this.cleanup();
      }
    } catch (error) {
      // 如果是暂停导致的错误，不标记为失败
      if (this.status === 'paused') {
        logger.info('任务下载被暂停, 任务ID:', this.id);
      } else {
        const oldStatus = this.status;
        this.status = 'failed';
        this.error = error.message;
        logger.error('任务下载失败, 任务ID:', this.id, '错误:', error.message);

        // 自动重试
        if (this._retryCount < config.maxRetries) {
          this._retryCount++;
          logger.info('任务失败, 开始第', this._retryCount, '次重试, 任务ID:', this.id);
          await new Promise(r => setTimeout(r, 3000));
          this.status = 'waiting';
          return this.start();
        }
      }
    } finally {
      this._stopSpeedCalculation();
      this.emit('statusChange', this.status);
      await this.saveProgress();
    }
  }

  // 并发下载控制
  async downloadWithConcurrency(queue, concurrency) {
    const executing = new Set();

    for (const chunk of queue) {
      if (this.status !== 'downloading') {
        logger.info('下载已停止, 退出并发队列, 任务ID:', this.id, '当前状态:', this.status);
        break;
      }

      const promise = this.downloadChunk(chunk)
        .then(() => {
          executing.delete(promise);
        })
        .catch((err) => {
          executing.delete(promise);
          // 如果是暂停导致的错误，不抛出异常
          if (this.status === 'paused' && err.message === '下载已暂停') {
            logger.info('分片下载已暂停, 任务ID:', this.id, '分片索引:', chunk.index);
            return;
          }
          throw err;
        });

      executing.add(promise);

      if (executing.size >= concurrency) {
        await Promise.race(executing);
      }
    }

    await Promise.all(executing);
    logger.info('所有分片下载完成, 任务ID:', this.id);
  }

  // 下载单个分片
  async downloadChunk(chunk) {
    if (chunk.status === 'completed' || this.status !== 'downloading') {
      return;
    }

    const oldStatus = chunk.status;
    chunk.status = 'downloading';
    this.emit('chunkStatusChange', chunk);
    logger.debug('分片状态变更, 任务ID:', this.id, '分片索引:', chunk.index, '从:', oldStatus, '到: downloading');

    return new Promise((resolve, reject) => {
      const url = new URL(this.url);
      const agent = this.getProxyAgent();

      const options = {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        headers: {
          'User-Agent': 'NDownloader/1.0',
          'Range': `bytes=${chunk.start + chunk.downloaded}-${chunk.end}`
        },
        agent,
        timeout: config.requestTimeout
      };

      const request = (url.protocol === 'https:' ? https : http).request(options, (response) => {
        if (response.statusCode !== 206 && response.statusCode !== 200) {
          logger.error('分片下载失败, 任务ID:', this.id, '分片索引:', chunk.index, 'HTTP状态码:', response.statusCode);
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }

        const writeStream = fs.createWriteStream(chunk.tempFile, {
          flags: chunk.downloaded > 0 ? 'a' : 'w'
        });

        this._activeConnections.set(chunk.index, { request, response, writeStream });

        response.on('data', (data) => {
          if (this.status !== 'downloading') {
            // 状态改变时立即清理资源
            response.destroy();
            writeStream.destroy();
            this._activeConnections.delete(chunk.index);
            reject(new Error('下载已暂停'));
            return;
          }

          // 暂停响应流，防止继续接收数据
          response.pause();

          // 应用限速
          if (this._tokenBucket) {
            const waitTime = this._tokenBucket.consume(data.length);
            if (waitTime > 0) {
              logger.debug('限速等待, 任务ID:', this.id, '分片:', chunk.index, '数据大小:', data.length, '等待:', waitTime.toFixed(2), 'ms');
              setTimeout(() => {
                this._processChunkData(chunk, data, writeStream, response, resolve, reject, pendingWritesRef, allDataReceivedRef);
              }, waitTime);
              return;
            }
          }

          // 无需等待，直接处理数据
          this._processChunkData(chunk, data, writeStream, response, resolve, reject, pendingWritesRef, allDataReceivedRef);
        });

        // 标记是否所有数据已接收和待写入计数（使用对象引用传递）
        const allDataReceivedRef = { value: false };
        const pendingWritesRef = { count: 0 };

        response.on('end', () => {
          allDataReceivedRef.value = true;
          // 如果没有待写入的数据，直接结束
          if (pendingWritesRef.count === 0) {
            // 检查流是否已被销毁
            if (writeStream.destroyed) {
              logger.warn('写入流已被销毁, 无法结束流, 任务ID:', this.id, '分片索引:', chunk.index);
              reject(new Error('下载已暂停'));
              return;
            }
            writeStream.end(() => {
              const oldStatus = chunk.status;
              chunk.status = 'completed';
              this._activeConnections.delete(chunk.index);
              this.emit('chunkStatusChange', chunk);
              this.saveProgress();
              logger.debug('分片下载完成, 任务ID:', this.id, '分片索引:', chunk.index, '状态从:', oldStatus, '到: completed');
              resolve();
            });
          }
        });

        writeStream.on('error', (err) => {
          this._activeConnections.delete(chunk.index);
          logger.error('分片写入失败, 任务ID:', this.id, '分片索引:', chunk.index, '错误:', err.message);
          reject(err);
        });
      });

      request.on('error', (err) => {
        this._activeConnections.delete(chunk.index);
        logger.error('分片请求失败, 任务ID:', this.id, '分片索引:', chunk.index, '错误:', err.message);
        reject(err);
      });

      request.on('timeout', () => {
        request.destroy();
        this._activeConnections.delete(chunk.index);
        logger.error('分片请求超时, 任务ID:', this.id, '分片索引:', chunk.index);
        reject(new Error('请求超时'));
      });

      request.end();
    });
  }

  // 合并分片
  async mergeChunks() {
    // 合并前再次检查目标文件是否存在，如果存在则重命名（除非是重新开始任务）
    // 使用原始文件名重新构建文件路径，避免在已重命名的文件名上继续添加时间戳
    if (!this.shouldOverwrite) {
      const dir = path.dirname(this.finalFile);
      const ext = path.extname(this.originalFilename || this.filename);
      const basename = path.basename(this.originalFilename || this.filename, ext);
      const originalFilePath = path.join(dir, `${basename}${ext}`);

      this.finalFile = await checkAndRenameFile(originalFilePath);
      // 更新任务文件名（如果发生了变化）
      const newFilename = path.basename(this.finalFile);
      if (newFilename !== this.filename) {
        this.filename = newFilename;
        logger.info('合并前检测到文件名冲突, 重命名为:', this.filename, '任务ID:', this.id);
      }
    } else {
      logger.info('重新开始任务, 直接覆盖原文件, 任务ID:', this.id, '文件:', this.finalFile);
    }

    logger.info('开始合并分片, 任务ID:', this.id, '分片数:', this.chunks.length, '目标文件:', this.finalFile);

    const writeStream = fs.createWriteStream(this.finalFile);

    for (let i = 0; i < this.chunks.length; i++) {
      const chunk = this.chunks[i];
      if (await fs.pathExists(chunk.tempFile)) {
        logger.debug('合并分片, 任务ID:', this.id, '分片索引:', i, '文件:', chunk.tempFile);
        const readStream = fs.createReadStream(chunk.tempFile);
        await new Promise((resolve, reject) => {
          readStream.pipe(writeStream, { end: false });
          readStream.on('end', resolve);
          readStream.on('error', reject);
        });
      } else {
        logger.warn('分片文件不存在, 任务ID:', this.id, '分片索引:', i, '文件:', chunk.tempFile);
      }
    }

    writeStream.end();
    await new Promise((resolve) => writeStream.on('finish', resolve));
    logger.info('分片合并完成, 任务ID:', this.id, '最终文件:', this.finalFile);
  }

  // 暂停下载
  async pause() {
    if (this.status !== 'downloading') {
      logger.warn('任务不在下载状态, 无需暂停, 任务ID:', this.id, '当前状态:', this.status);
      return;
    }

    const oldStatus = this.status;
    // 先改变状态，让数据接收回调立即感知
    this.status = 'paused';

    logger.info('开始暂停任务, 任务ID:', this.id, '状态从:', oldStatus, '到: paused');

    // 关闭所有活动连接
    const connectionCount = this._activeConnections.size;
    for (const [index, connection] of this._activeConnections) {
      connection.request.destroy();
      connection.response.destroy();
      if (connection.writeStream) {
        connection.writeStream.destroy();
      }
    }
    this._activeConnections.clear();

    logger.info('已关闭所有活动连接, 任务ID:', this.id, '连接数:', connectionCount);

    this._stopSpeedCalculation();

    // 立即发送状态变更事件，让前端快速响应
    this.emit('statusChange', this.status);

    // 异步保存进度，不阻塞响应
    this.saveProgress().catch(err => {
      logger.error('保存进度失败, 任务ID:', this.id, '错误:', err.message);
    });
  }

  // 继续下载
  async resume() {
    if (this.status !== 'paused' && this.status !== 'failed') {
      logger.warn('任务状态不允许恢复, 任务ID:', this.id, '当前状态:', this.status);
      return;
    }

    // 实时获取最新系统设置（代理和限速）
    this._refreshSettings();

    const oldStatus = this.status;
    this.status = 'waiting';
    this.error = null;
    this._retryCount = 0;

    logger.info('任务状态变更, 任务ID:', this.id, '从:', oldStatus, '到: waiting');

    await this.saveProgress();
    this.emit('statusChange', this.status);

    // 启动下载但不等待完成（异步执行）
    this.start().catch(err => {
      logger.error('任务启动失败, 任务ID:', this.id, '错误:', err.message);
    });
  }

  // 清理临时文件
  // force: 是否强制清理，忽略 autoCleanTemp 配置
  async cleanup(force = false) {
    // 检查是否启用自动清理
    const settings = settingsManager.getSettings();
    const autoClean = settings.autoCleanTemp !== false;

    if (!autoClean && !force) {
      logger.info('自动清理临时文件已禁用, 跳过清理, 任务ID:', this.id);
      return;
    }

    try {
      logger.info('开始清理临时文件, 任务ID:', this.id, '临时目录:', this.tempDir, '强制清理:', force);
      await fs.remove(this.tempDir);
      await fs.remove(this.progressFile);
      logger.info('临时文件清理完成, 任务ID:', this.id);
    } catch (error) {
      logger.error('清理临时文件失败, 任务ID:', this.id, '错误:', error.message);
    }
  }

  // 开始速度计算
  _startSpeedCalculation() {
    this._speedInterval = setInterval(() => {
      const now = Date.now();
      const bytesDownloaded = this.downloadedSize - this._lastDownloadedSize;
      this.speed = bytesDownloaded; // bytes per second

      this._speedHistory.push({ time: now, speed: this.speed });
      if (this._speedHistory.length > 10) {
        this._speedHistory.shift();
      }

      this._lastDownloadedSize = this.downloadedSize;
    }, 1000);
    logger.debug('开始速度计算, 任务ID:', this.id);
  }

  // 停止速度计算
  _stopSpeedCalculation() {
    if (this._speedInterval) {
      clearInterval(this._speedInterval);
      this._speedInterval = null;
      logger.debug('停止速度计算, 任务ID:', this.id);
    }
    this.speed = 0;
  }

  // 处理分片数据（写入文件并恢复响应流）
  _processChunkData(chunk, data, writeStream, response, resolve, reject, pendingWritesRef, allDataReceivedRef) {
    pendingWritesRef.count++;

    // 检查流是否已被销毁
    if (writeStream.destroyed) {
      pendingWritesRef.count--;
      logger.warn('写入流已被销毁, 跳过数据写入, 任务ID:', this.id, '分片索引:', chunk.index);
      reject(new Error('下载已暂停'));
      return;
    }

    // 写入数据到文件
    writeStream.write(data, (err) => {
      pendingWritesRef.count--;

      if (err) {
        logger.error('分片写入失败, 任务ID:', this.id, '分片索引:', chunk.index, '错误:', err.message);
        reject(err);
        return;
      }

      chunk.downloaded += data.length;
      this.downloadedSize += data.length;
      this.progress = this.totalSize > 0 ? (this.downloadedSize / this.totalSize) * 100 : 0;

      this.emit('progress', {
        progress: this.progress,
        downloadedSize: this.downloadedSize,
        speed: this.speed,
        chunk
      });

      // 如果所有数据已接收且没有待写入的数据，结束写入流
      if (allDataReceivedRef.value && pendingWritesRef.count === 0) {
        // 检查流是否已被销毁
        if (writeStream.destroyed) {
          logger.warn('写入流已被销毁, 无法结束流, 任务ID:', this.id, '分片索引:', chunk.index);
          reject(new Error('下载已暂停'));
          return;
        }
        writeStream.end(() => {
          const oldStatus = chunk.status;
          chunk.status = 'completed';
          this._activeConnections.delete(chunk.index);
          this.emit('chunkStatusChange', chunk);
          this.saveProgress();
          logger.debug('分片下载完成, 任务ID:', this.id, '分片索引:', chunk.index, '状态从:', oldStatus, '到: completed');
          resolve();
        });
      } else {
        // 恢复响应流，继续接收数据
        response.resume();
      }
    });
  }

  // 刷新系统设置（实时获取最新的代理和限速配置）
  _refreshSettings() {
    const settings = settingsManager.getSettings();

    // 更新限速设置
    const newSpeedLimit = settings.speedLimit || 0;

    // 有限速值时启用限速器，无时禁用
    if (newSpeedLimit > 0) {
      this.speedLimit = newSpeedLimit;
      const rateBytesPerSecond = this.speedLimit * 1024;
      this._tokenBucket = new TokenBucket(rateBytesPerSecond);
      logger.info('限速器已启用, 任务ID:', this.id, '限速:', this.speedLimit, 'KB/s');
    } else {
      this.speedLimit = 0;
      this._tokenBucket = null;
      logger.info('限速器已禁用, 任务ID:', this.id);
    }

    // 代理设置在 getProxyAgent() 中实时获取，无需在此处更新
    logger.debug('刷新系统设置完成, 任务ID:', this.id, '当前限速:', this.speedLimit);
  }

  // 获取任务信息
  toJSON() {
    return {
      id: this.id,
      url: this.url,
      filename: this.filename,
      savePath: this.savePath,
      totalSize: this.totalSize,
      downloadedSize: this.downloadedSize,
      progress: parseFloat(this.progress.toFixed(2)),
      speed: this.speed,
      status: this.status,
      error: this.error,
      threads: this.threads,
      createdAt: this.createdAt,
      completedAt: this.completedAt,
      hashValue: this.hashValue,
      hashType: this.hashType,
      chunks: this.chunks.map(c => ({
        index: c.index,
        start: c.start,
        end: c.end,
        downloaded: c.downloaded,
        status: c.status,
        progress: c.end > c.start ? ((c.downloaded / (c.end - c.start + 1)) * 100).toFixed(2) : 100
      }))
    };
  }
}

module.exports = DownloadTask;
