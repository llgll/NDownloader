/**
 * 任务控制器 - 处理任务相关 HTTP 请求
 */

const TaskService = require('../service/task-service');
const ResponseUtil = require('../utils/response');
const { createLogger } = require('../utils/logger');
const logger = createLogger('TaskController');

class TaskController {
  /**
   * 获取所有任务
   */
  static getTasks(req, res) {
    logger.info('收到获取任务列表请求, 查询参数:', req.query);
    try {
      const tasks = TaskService.getTasks(req.query);
      logger.info('获取任务列表成功, 返回任务数:', tasks.length);
      return ResponseUtil.success(res, tasks);
    } catch (error) {
      logger.error('获取任务列表失败, 错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取单个任务
   */
  static getTask(req, res) {
    logger.info('收到获取任务详情请求, 任务ID:', req.params.id);
    try {
      const task = TaskService.getTask(req.params.id);
      if (!task) {
        logger.warn('获取任务详情失败, 任务不存在, 任务ID:', req.params.id);
        return ResponseUtil.notFound(res, '任务不存在');
      }
      logger.info('获取任务详情成功, 任务ID:', req.params.id);
      return ResponseUtil.success(res, task);
    } catch (error) {
      logger.error('获取任务详情失败, 任务ID:', req.params.id, '错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 创建新任务 - 只管提交，异步执行下载
   * 支持传入 fileInfo 跳过文件信息获取（用于重新下载）
   */
  static async createTask(req, res) {
    logger.info('收到创建任务请求, 请求体:', { url: req.body.url, filename: req.body.filename });
    try {
      // 1. 参数校验
      const { url, filename, savePath, threads, fileInfo, proxy, hashValue, hashType } = req.body;
      if (!url) {
        logger.warn('创建任务失败, 下载链接为空');
        return ResponseUtil.badRequest(res, '下载链接不能为空');
      }

      // 2. 创建任务（只创建记录，不等待下载完成）
      logger.info('开始创建任务, URL:', url, '自定义文件名:', filename || '未指定', '代理:', proxy || '使用系统设置', '哈希类型:', hashType || '无', '哈希值:', hashValue ? '已提供' : '未提供');
      const task = await TaskService.createTask({
        url,
        filename,
        savePath,
        threads: threads || 8,
        fileInfo,
        proxy,
        hashValue,
        hashType
      });

      // 3. 异步启动下载（不等待）
      TaskService.startTask(task.id).catch(err => {
        logger.error('任务启动失败, 任务ID:', task.id, '错误:', err.message);
      });

      // 4. 立即返回成功
      logger.info('任务创建成功, 任务ID:', task.id);
      return ResponseUtil.success(res, task, '任务已提交');
    } catch (error) {
      logger.error('创建任务失败, 错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 批量创建任务
   */
  static async batchCreateTasks(req, res) {
    logger.info('收到批量创建任务请求');
    try {
      const { urls, ...commonOptions } = req.body;

      // 1. 参数校验
      if (!urls || !Array.isArray(urls) || urls.length === 0) {
        logger.warn('批量创建任务失败, URL列表为空或格式错误');
        return ResponseUtil.badRequest(res, '下载链接列表不能为空');
      }

      logger.info('批量创建任务, URL数量:', urls.length, '公共选项:', Object.keys(commonOptions));

      // 2. 批量创建任务
      const tasks = await TaskService.batchCreateTasks(urls, commonOptions);

      // 3. 异步启动所有任务
      tasks.forEach(task => {
        TaskService.startTask(task.id).catch(err => {
          logger.error('批量任务启动失败, 任务ID:', task.id, '错误:', err.message);
        });
      });

      // 4. 立即返回成功
      logger.info('批量创建任务成功, 创建数量:', tasks.length);
      return ResponseUtil.success(res, tasks, `成功提交 ${tasks.length} 个任务`);
    } catch (error) {
      logger.error('批量创建任务失败, 错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 开始任务
   */
  static async startTask(req, res) {
    logger.info('收到开始任务请求, 任务ID:', req.params.id);
    try {
      await TaskService.startTask(req.params.id);
      logger.info('任务开始成功, 任务ID:', req.params.id);
      return ResponseUtil.success(res, null, '任务已开始');
    } catch (error) {
      logger.error('开始任务失败, 任务ID:', req.params.id, '错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 暂停任务
   */
  static async pauseTask(req, res) {
    logger.info('收到暂停任务请求, 任务ID:', req.params.id);
    try {
      await TaskService.pauseTask(req.params.id);
      logger.info('任务暂停成功, 任务ID:', req.params.id);
      return ResponseUtil.success(res, null, '任务已暂停');
    } catch (error) {
      logger.error('暂停任务失败, 任务ID:', req.params.id, '错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 继续任务
   */
  static async resumeTask(req, res) {
    logger.info('收到恢复任务请求, 任务ID:', req.params.id);
    try {
      await TaskService.resumeTask(req.params.id);
      logger.info('任务恢复成功, 任务ID:', req.params.id);
      return ResponseUtil.success(res, null, '任务已恢复');
    } catch (error) {
      logger.error('恢复任务失败, 任务ID:', req.params.id, '错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 删除任务
   * query 参数:
   *   - deleteFile: 是否删除已下载的文件 ('true'/'false')
   *   - forceCleanTemp: 是否强制清理临时文件 ('true'/'false')
   */
  static async deleteTask(req, res) {
    logger.info('收到删除任务请求, 任务ID:', req.params.id, '查询参数:', req.query);
    try {
      const { deleteFile = 'false', forceCleanTemp = 'false' } = req.query;
      await TaskService.deleteTask(
        req.params.id,
        deleteFile === 'true',
        forceCleanTemp === 'true'
      );
      logger.info('任务删除成功, 任务ID:', req.params.id);
      return ResponseUtil.success(res, null, '任务已删除');
    } catch (error) {
      logger.error('删除任务失败, 任务ID:', req.params.id, '错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 批量删除任务
   * body 参数:
   *   - ids: 任务ID数组
   *   - deleteFile: 是否删除已下载的文件
   *   - forceCleanTemp: 是否强制清理临时文件
   */
  static async batchDeleteTasks(req, res) {
    logger.info('收到批量删除任务请求, 请求体:', req.body);
    try {
      const { ids, deleteFile = false, forceCleanTemp = false } = req.body;
      const count = await TaskService.batchDeleteTasks(ids, deleteFile, forceCleanTemp);
      logger.info('批量删除任务成功, 删除数量:', count);
      return ResponseUtil.success(res, null, `成功删除 ${count} 个任务`);
    } catch (error) {
      logger.error('批量删除任务失败, 错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 批量暂停任务
   */
  static async batchPauseTasks(req, res) {
    logger.info('收到批量暂停任务请求, 请求体:', req.body);
    try {
      const { ids } = req.body;
      const count = await TaskService.batchPauseTasks(ids);
      logger.info('批量暂停任务成功, 暂停数量:', count);
      return ResponseUtil.success(res, null, `成功暂停 ${count} 个任务`);
    } catch (error) {
      logger.error('批量暂停任务失败, 错误:', error.message);
      return ResponseUtil.badRequest(res, error.message);
    }
  }

  /**
   * 重新开始任务
   */
  static async restartTask(req, res) {
    const taskId = req.params.id;
    logger.info('收到重新开始任务请求, 任务ID:', taskId);
    try {
      const task = await TaskService.restartTask(taskId);
      logger.info('重新开始任务成功, 任务ID:', taskId);
      return ResponseUtil.success(res, task);
    } catch (error) {
      logger.error('重新开始任务失败, 任务ID:', taskId, '错误:', error.message);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取任务进度（SSE 事件驱动推送，带节流）
   */
  static getTaskProgress(req, res) {
    const taskId = req.params.id;
    logger.info('收到SSE连接请求, 任务ID:', taskId);

    // 获取原始任务实例
    const task = TaskService.getTaskInstance(taskId);
    if (!task) {
      logger.warn('SSE连接失败, 任务不存在, 任务ID:', taskId);
      res.status(404).json({ code: 404, msg: '任务不存在', success: false });
      return;
    }

    // 设置 SSE 响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // 禁用 Nginx 缓冲

    // 节流控制：每 200ms 最多推送一次
    const THROTTLE_INTERVAL = 200;
    let lastPushTime = 0;
    let pendingData = null;
    let throttleTimer = null;

    // 发送进度数据
    const sendProgress = (data = null) => {
      try {
        const progressData = data || {
          progress: task.progress,
          speed: task.speed,
          downloadedSize: task.downloadedSize,
          totalSize: task.totalSize,
          status: task.status,
          chunks: task.chunks
        };
        res.write(`data: ${JSON.stringify(progressData)}\n\n`);
      } catch (error) {
        logger.error('SSE发送进度失败, 任务ID:', taskId, '错误:', error.message);
      }
    };

    // 节流推送函数
    const throttledSendProgress = (data) => {
      const now = Date.now();

      // 如果有待发送的数据，更新它
      pendingData = data;

      // 检查是否满足节流间隔
      if (now - lastPushTime >= THROTTLE_INTERVAL) {
        // 立即发送
        sendProgress(pendingData);
        lastPushTime = now;
        pendingData = null;

        // 清除待处理的定时器
        if (throttleTimer) {
          clearTimeout(throttleTimer);
          throttleTimer = null;
        }
      } else if (!throttleTimer) {
        // 设置定时器，在间隔结束后发送
        throttleTimer = setTimeout(() => {
          if (pendingData) {
            sendProgress(pendingData);
            lastPushTime = Date.now();
            pendingData = null;
          }
          throttleTimer = null;
        }, THROTTLE_INTERVAL - (now - lastPushTime));
      }
    };

    // 立即发送一次当前状态
    sendProgress();

    // 监听进度事件（带节流）
    const onProgress = (data) => {
      throttledSendProgress({
        progress: data.progress,
        speed: data.speed,
        downloadedSize: data.downloadedSize,
        totalSize: task.totalSize,
        status: task.status,
        chunks: task.chunks
      });
    };

    // 监听状态变化事件（状态变化立即推送，不节流）
    const onStatusChange = (status) => {
      logger.info('SSE状态变更, 任务ID:', taskId, '新状态:', status);
      // 清除节流定时器，立即发送
      if (throttleTimer) {
        clearTimeout(throttleTimer);
        throttleTimer = null;
      }
      sendProgress({
        progress: task.progress,
        speed: task.speed,
        downloadedSize: task.downloadedSize,
        totalSize: task.totalSize,
        status: status,
        chunks: task.chunks
      });
      lastPushTime = Date.now();
    };

    // 注册事件监听
    task.on('progress', onProgress);
    task.on('statusChange', onStatusChange);

    // 客户端断开连接时清理
    req.on('close', () => {
      task.off('progress', onProgress);
      task.off('statusChange', onStatusChange);
      if (throttleTimer) {
        clearTimeout(throttleTimer);
      }
      logger.info('SSE客户端断开连接, 任务ID:', taskId);
    });

    req.on('error', (err) => {
      logger.error('SSE连接错误, 任务ID:', taskId, '错误:', err.message);
      task.off('progress', onProgress);
      task.off('statusChange', onStatusChange);
      if (throttleTimer) {
        clearTimeout(throttleTimer);
      }
    });

    logger.info('SSE客户端连接成功, 任务ID:', taskId, '节流间隔:', THROTTLE_INTERVAL + 'ms');
  }
}

module.exports = TaskController;
