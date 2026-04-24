const fs = require('fs-extra');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const config = require('../config');
const DownloadTask = require('./download-task');
const settingsManager = require('./settings-manager');
const { createLogger } = require('../utils/logger');
const logger = createLogger('DownloadManager');

class DownloadManager {
  constructor() {
    this.tasks = new Map();
    this.maxConcurrent = 3;
    this.runningCount = 0;
    logger.info('DownloadManager 初始化完成, 最大并发数:', this.maxConcurrent);
  }

  // 加载已有任务
  async loadTasks() {
    logger.info('开始加载已有任务');
    
    // 检查是否已设置下载目录
    if (!settingsManager.hasDownloadDir()) {
      logger.warn('未设置下载目录，跳过加载任务');
      return;
    }
    
    const dataDir = settingsManager.getDataDir();
    logger.info('数据目录:', dataDir);
    
    try {
      const tasksDir = path.join(dataDir, 'tasks');
      await fs.ensureDir(tasksDir);

      const files = await fs.readdir(tasksDir);
      const progressFiles = files.filter(f => f.endsWith('.json'));
      logger.info('发现任务进度文件数量:', progressFiles.length);

      let loadedCount = 0;
      let failedCount = 0;

      for (const file of progressFiles) {
        try {
          const progress = await fs.readJson(path.join(tasksDir, file));

          // 加载所有任务（包括已完成的），让用户可以查看历史
          const task = new DownloadTask({
            id: progress.id,
            url: progress.url,
            filename: progress.filename,
            savePath: progress.savePath,
            threads: progress.threads || config.defaultThreads,
            createdAt: progress.createdAt,
            hashValue: progress.hashValue,
            hashType: progress.hashType
          });

          task.totalSize = progress.totalSize;
          task.downloadedSize = progress.downloadedSize;
          task.progress = progress.progress;
          const oldStatus = progress.status;
          task.status = progress.status === 'downloading' ? 'paused' : progress.status;
          task.chunks = progress.chunks || [];

          // 如果状态从 downloading 变为 paused，记录日志
          if (oldStatus === 'downloading') {
            logger.info('任务状态从 downloading 恢复为 paused, 任务ID:', task.id);
          }

          // 初始化路径（不重新获取文件信息）
          const userDataDir = settingsManager.getDataDir();
          task.tempDir = path.join(userDataDir, 'temp', task.id);
          task.progressFile = path.join(userDataDir, 'tasks', `${task.id}.json`);
          // 优先使用保存的 finalFile，如果没有则重新计算
          if (progress.finalFile) {
            task.finalFile = progress.finalFile;
          } else {
            // 如果 savePath 是绝对路径则直接使用，否则与用户设置的下载目录拼接
            const userDownloadDir = settingsManager.getDownloadDir();
            const baseDir = path.isAbsolute(task.savePath)
              ? task.savePath
              : path.join(userDownloadDir, task.savePath);
            task.finalFile = path.join(baseDir, task.filename);
          }

          // 确保临时目录存在
          await fs.ensureDir(task.tempDir);

          // 为每个分片设置 tempFile 路径
          if (task.chunks.length > 0) {
            task.chunks.forEach((chunk, index) => {
              chunk.tempFile = path.join(task.tempDir, `chunk_${index}.tmp`);
            });
          }

          this.tasks.set(task.id, task);
          loadedCount++;
          logger.debug('任务加载成功, 任务ID:', task.id, '状态:', task.status);
        } catch (error) {
          failedCount++;
          logger.error('加载任务失败:', error.message);
        }
      }

      logger.info('任务加载完成, 成功:', loadedCount, '失败:', failedCount, '总计:', this.tasks.size);
    } catch (error) {
      logger.error('加载任务列表失败:', error.message);
    }
  }

  // 创建新任务
  // options.fileInfo: 可选，传入已有的文件信息 { filename, totalSize, supportsRange }，用于重新下载
  async createTask(options) {
    const id = uuidv4();
    logger.info('开始创建新任务, 任务ID:', id, 'URL:', options.url);

    // 获取全局设置中的限速（如果用户没有指定）
    const globalSettings = settingsManager.getSettings();
    const taskSpeedLimit = options.speedLimit > 0 
      ? options.speedLimit 
      : (globalSettings.defaultSpeedLimit || 0);
    
    logger.info('任务限速设置, 任务ID:', id, '限速:', taskSpeedLimit, 'KB/s');

    const task = new DownloadTask({
      id,
      url: options.url,
      filename: options.filename,
      savePath: options.savePath || '',
      threads: options.threads || config.defaultThreads,
      speedLimit: taskSpeedLimit,
      proxy: options.proxy
    });

    // 初始化任务（传入 fileInfo 可跳过 fetchFileInfo）
    logger.info('开始初始化任务, 任务ID:', id);
    await task.init(options.fileInfo || null);
    logger.info('任务初始化完成, 任务ID:', id, '文件名:', task.filename, '大小:', task.totalSize, '支持断点续传:', task.supportsRange);

    // 保存任务
    this.tasks.set(id, task);
    await task.saveProgress();
    logger.info('任务已保存到任务列表, 任务ID:', id);

    // 自动开始（如果有空闲槽位）
    if (this.runningCount < this.maxConcurrent) {
      logger.info('当前运行任务数:', this.runningCount, '小于最大并发数:', this.maxConcurrent, '自动开始任务:', id);
      this.startTask(id);
    } else {
      logger.info('当前运行任务数已达上限:', this.runningCount, '任务进入等待状态:', id);
      task.status = 'waiting';
    }

    return task.toJSON();
  }

  // 获取任务（JSON格式）
  getTask(id) {
    const task = this.tasks.get(id);
    return task ? task.toJSON() : null;
  }

  // 获取原始任务实例（用于事件监听）
  getTaskInstance(id) {
    return this.tasks.get(id) || null;
  }

  // 获取所有任务
  getTasks({ status, sortBy = 'createdAt', order = 'desc' } = {}) {
    let tasks = Array.from(this.tasks.values()).map(t => t.toJSON());

    // 筛选
    if (status && status !== 'all') {
      tasks = tasks.filter(t => t.status === status);
    }

    // 排序
    tasks.sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];

      if (sortBy === 'createdAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (order === 'desc') {
        return bVal - aVal;
      }
      return aVal - bVal;
    });

    return tasks;
  }

  // 开始任务
  async startTask(id) {
    const task = this.tasks.get(id);
    if (!task) {
      logger.error('开始任务失败, 任务不存在, 任务ID:', id);
      throw new Error('任务不存在');
    }

    logger.info('开始执行任务, 任务ID:', id, '当前状态:', task.status, '当前运行任务数:', this.runningCount);

    if (task.status === 'downloading' || task.status === 'completed') {
      logger.warn('任务无需启动, 当前状态:', task.status, '任务ID:', id);
      return;
    }

    if (this.runningCount >= this.maxConcurrent) {
      logger.info('任务进入等待队列, 当前运行任务数:', this.runningCount, '任务ID:', id);
      task.status = 'waiting';
      return;
    }

    this.runningCount++;
    logger.info('任务开始运行, 当前运行任务数:', this.runningCount, '任务ID:', id);

    task.on('statusChange', (status) => {
      logger.info('任务状态变更, 任务ID:', id, '新状态:', status);
      if (status === 'completed' || status === 'failed' || status === 'paused') {
        this.runningCount--;
        logger.info('任务结束运行, 当前运行任务数:', this.runningCount, '任务ID:', id, '最终状态:', status);
        this.processQueue();
      }
    });

    // 启动下载但不等待完成（异步执行）
    task.start().catch(err => {
      logger.error('任务执行异常, 任务ID:', id, '错误:', err.message);
    });
  }

  // 暂停任务
  async pauseTask(id) {
    const task = this.tasks.get(id);
    if (!task) {
      logger.error('暂停任务失败, 任务不存在, 任务ID:', id);
      throw new Error('任务不存在');
    }

    logger.info('开始暂停任务, 任务ID:', id, '当前状态:', task.status);

    // 异步执行暂停，不等待完成
    task.pause().catch(err => {
      logger.error('暂停任务异常, 任务ID:', id, '错误:', err.message);
    });
  }

  // 继续任务
  async resumeTask(id) {
    const task = this.tasks.get(id);
    if (!task) {
      logger.error('恢复任务失败, 任务不存在, 任务ID:', id);
      throw new Error('任务不存在');
    }

    logger.info('开始恢复任务, 任务ID:', id, '当前状态:', task.status, '当前运行任务数:', this.runningCount);

    if (this.runningCount >= this.maxConcurrent) {
      logger.info('任务进入等待队列, 当前运行任务数:', this.runningCount, '任务ID:', id);
      task.status = 'waiting';
      return;
    }

    await task.resume();
    logger.info('任务恢复成功, 任务ID:', id);
  }

  // 删除任务
  // deleteFile: 是否删除已下载的文件
  // forceCleanTemp: 是否强制清理临时文件（忽略 autoCleanTemp 配置）
  async deleteTask(id, deleteFile = false, forceCleanTemp = false) {
    const task = this.tasks.get(id);
    if (!task) {
      logger.error('删除任务失败, 任务不存在, 任务ID:', id);
      throw new Error('任务不存在');
    }

    logger.info('开始删除任务, 任务ID:', id, '当前状态:', task.status, '是否删除文件:', deleteFile, '是否强制清理临时文件:', forceCleanTemp);

    // 如果正在下载，先暂停
    if (task.status === 'downloading') {
      logger.info('任务正在下载, 先执行暂停, 任务ID:', id);
      await task.pause();
    }

    // 删除文件
    if (deleteFile && task.finalFile) {
      try {
        await fs.remove(task.finalFile);
        logger.info('已删除下载文件, 任务ID:', id, '文件路径:', task.finalFile);
      } catch (error) {
        logger.warn('删除下载文件失败, 任务ID:', id, '错误:', error.message);
      }
    }

    // 清理临时文件（根据配置或强制清理）
    await task.cleanup(forceCleanTemp);
    logger.info('已处理临时文件清理, 任务ID:', id);

    // 删除任务进度文件（json文件）
    if (task.progressFile) {
      try {
        await fs.remove(task.progressFile);
        logger.info('已删除任务进度文件, 任务ID:', id, '文件路径:', task.progressFile);
      } catch (error) {
        logger.warn('删除任务进度文件失败, 任务ID:', id, '错误:', error.message);
      }
    }

    // 从任务列表移除
    this.tasks.delete(id);
    logger.info('任务已从列表移除, 任务ID:', id);
  }

  // 处理队列
  processQueue() {
    const waitingTasks = Array.from(this.tasks.values())
      .filter(t => t.status === 'waiting')
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    logger.info('处理任务队列, 等待中任务数:', waitingTasks.length, '当前运行任务数:', this.runningCount);

    for (const task of waitingTasks) {
      if (this.runningCount >= this.maxConcurrent) {
        logger.info('已达最大并发数, 停止队列处理, 剩余等待任务:', waitingTasks.length - waitingTasks.indexOf(task));
        break;
      }
      logger.info('从队列中启动任务, 任务ID:', task.id);
      this.startTask(task.id);
    }
  }

  // 获取活跃任务数
  getActiveTaskCount() {
    return Array.from(this.tasks.values()).filter(t => t.status === 'downloading').length;
  }

  // 获取等待任务数
  getWaitingTaskCount() {
    return Array.from(this.tasks.values()).filter(t => t.status === 'waiting').length;
  }

  // 获取总任务数
  getTotalTaskCount() {
    return this.tasks.size;
  }

  // 重新开始任务（保留原ID，重置状态）
  async restartTask(id) {
    const task = this.tasks.get(id);
    if (!task) {
      logger.error('重新开始任务失败, 任务不存在, 任务ID:', id);
      throw new Error('任务不存在');
    }

    logger.info('开始重新开始任务, 任务ID:', id, '当前状态:', task.status);

    // 如果正在下载，先暂停
    if (task.status === 'downloading') {
      logger.info('任务正在下载, 先执行暂停, 任务ID:', id);
      await task.pause();
    }

    // 清理临时文件
    await task.cleanup(true);
    logger.info('已清理临时文件, 任务ID:', id);

    // 重置任务状态
    task.status = 'waiting';
    task.progress = 0;
    task.downloadedSize = 0;
    task.speed = 0;
    task.chunks = [];
    task.error = null;

    // 设置覆盖标志，重新开始时直接覆盖原文件
    task.shouldOverwrite = true;
    logger.info('设置覆盖标志, 任务完成时将覆盖原文件, 任务ID:', id);

    // 重新初始化（获取文件信息）
    logger.info('重新初始化任务, 任务ID:', id);
    await task.init();

    // 保存进度
    await task.saveProgress();
    logger.info('任务已重置并保存, 任务ID:', id);

    // 尝试开始任务
    if (this.runningCount < this.maxConcurrent) {
      logger.info('自动开始重新开始的任务, 任务ID:', id);
      this.startTask(id);
    }

    return task.toJSON();
  }
}

module.exports = new DownloadManager();
