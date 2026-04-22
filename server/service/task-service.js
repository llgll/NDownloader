/**
 * 任务服务层 - 处理任务相关业务逻辑
 */

const downloadManager = require('../core/download-manager');
const { createLogger } = require('../utils/logger');
const logger = createLogger('TaskService');

class TaskService {
  /**
   * 获取所有任务
   */
  static getTasks(query) {
    logger.info('开始获取任务列表, 查询条件:', query);
    const { status, sortBy = 'createdAt', order = 'desc' } = query;
    const tasks = downloadManager.getTasks({ status, sortBy, order });
    logger.info('获取任务列表完成, 任务数量:', tasks.length);
    return tasks;
  }

  /**
   * 获取单个任务
   */
  static getTask(id) {
    logger.info('开始获取任务详情, 任务ID:', id);
    const task = downloadManager.getTask(id);
    if (task) {
      logger.info('获取任务详情成功, 任务ID:', id, '状态:', task.status);
    } else {
      logger.warn('获取任务详情失败, 任务不存在, 任务ID:', id);
    }
    return task;
  }

  /**
   * 创建新任务
   * taskData.fileInfo: 可选，传入已有的文件信息 { filename, totalSize, supportsRange }，用于重新下载
   * taskData.hashValue: 可选，预期的文件哈希值
   * taskData.hashType: 可选，哈希类型 (sha256, md5, sha1)
   */
  static async createTask(taskData) {
    logger.info('开始创建任务, URL:', taskData.url, '文件名:', taskData.filename || '未指定', '哈希类型:', taskData.hashType || '无');
    try {
      const task = await downloadManager.createTask(taskData);
      logger.info('任务创建成功, 任务ID:', task.id, '文件名:', task.filename);
      return task;
    } catch (error) {
      logger.error('任务创建失败, URL:', taskData.url, '错误:', error.message);
      throw error;
    }
  }

  /**
   * 批量创建任务
   */
  static async batchCreateTasks(urls, commonOptions) {
    logger.info('开始批量创建任务, URL数量:', urls.length);
    const tasks = [];
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      logger.info('批量创建任务进度:', `${i + 1}/${urls.length}`, '当前URL:', url);
      try {
        const task = await downloadManager.createTask({
          url,
          ...commonOptions
        });
        tasks.push(task);
        logger.info('批量创建任务成功, 任务ID:', task.id);
      } catch (error) {
        logger.error('批量创建任务失败, URL:', url, '错误:', error.message);
        throw error;
      }
    }
    logger.info('批量创建任务完成, 成功创建:', tasks.length, '个任务');
    return tasks;
  }

  /**
   * 开始任务
   */
  static async startTask(id) {
    logger.info('开始启动任务, 任务ID:', id);
    try {
      await downloadManager.startTask(id);
      logger.info('任务启动成功, 任务ID:', id);
    } catch (error) {
      logger.error('任务启动失败, 任务ID:', id, '错误:', error.message);
      throw error;
    }
  }

  /**
   * 暂停任务
   */
  static async pauseTask(id) {
    logger.info('开始暂停任务, 任务ID:', id);
    try {
      await downloadManager.pauseTask(id);
      logger.info('任务暂停成功, 任务ID:', id);
    } catch (error) {
      logger.error('任务暂停失败, 任务ID:', id, '错误:', error.message);
      throw error;
    }
  }

  /**
   * 继续任务
   */
  static async resumeTask(id) {
    logger.info('开始恢复任务, 任务ID:', id);
    try {
      await downloadManager.resumeTask(id);
      logger.info('任务恢复成功, 任务ID:', id);
    } catch (error) {
      logger.error('任务恢复失败, 任务ID:', id, '错误:', error.message);
      throw error;
    }
  }

  /**
   * 删除任务
   * deleteFile: 是否删除已下载的文件
   * forceCleanTemp: 是否强制清理临时文件（忽略 autoCleanTemp 配置）
   */
  static async deleteTask(id, deleteFile, forceCleanTemp = false) {
    logger.info('开始删除任务, 任务ID:', id, '是否删除文件:', deleteFile, '是否强制清理临时文件:', forceCleanTemp);
    try {
      await downloadManager.deleteTask(id, deleteFile, forceCleanTemp);
      logger.info('任务删除成功, 任务ID:', id);
    } catch (error) {
      logger.error('任务删除失败, 任务ID:', id, '错误:', error.message);
      throw error;
    }
  }

  /**
   * 批量删除任务
   * deleteFile: 是否删除已下载的文件
   * forceCleanTemp: 是否强制清理临时文件（忽略 autoCleanTemp 配置）
   */
  static async batchDeleteTasks(ids, deleteFile, forceCleanTemp = false) {
    logger.info('开始批量删除任务, 任务数量:', ids.length, '是否删除文件:', deleteFile, '是否强制清理临时文件:', forceCleanTemp);
    let successCount = 0;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      logger.info('批量删除任务进度:', `${i + 1}/${ids.length}`, '当前任务ID:', id);
      try {
        await downloadManager.deleteTask(id, deleteFile, forceCleanTemp);
        successCount++;
        logger.info('批量删除任务成功, 任务ID:', id);
      } catch (error) {
        logger.error('批量删除任务失败, 任务ID:', id, '错误:', error.message);
      }
    }
    logger.info('批量删除任务完成, 成功删除:', successCount, '/', ids.length);
    return successCount;
  }

  /**
   * 批量暂停任务
   */
  static async batchPauseTasks(ids) {
    logger.info('开始批量暂停任务, 任务数量:', ids.length);
    let successCount = 0;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      logger.info('批量暂停任务进度:', `${i + 1}/${ids.length}`, '当前任务ID:', id);
      try {
        await downloadManager.pauseTask(id);
        successCount++;
        logger.info('批量暂停任务成功, 任务ID:', id);
      } catch (error) {
        logger.error('批量暂停任务失败, 任务ID:', id, '错误:', error.message);
      }
    }
    logger.info('批量暂停任务完成, 成功暂停:', successCount, '/', ids.length);
    return successCount;
  }

  /**
   * 获取任务进度
   */
  static getTaskProgress(id) {
    logger.debug('获取任务进度, 任务ID:', id);
    const task = downloadManager.getTask(id);
    if (!task) {
      logger.warn('获取任务进度失败, 任务不存在, 任务ID:', id);
      return null;
    }
    logger.debug('获取任务进度成功, 任务ID:', id, '进度:', task.progress + '%');
    return {
      progress: task.progress,
      speed: task.speed,
      downloadedSize: task.downloadedSize,
      status: task.status,
      chunks: task.chunks
    };
  }

  /**
   * 获取任务原始实例（用于事件监听）
   */
  static getTaskInstance(id) {
    logger.debug('获取任务实例, 任务ID:', id);
    const instance = downloadManager.getTaskInstance(id);
    if (!instance) {
      logger.warn('获取任务实例失败, 任务不存在, 任务ID:', id);
    }
    return instance;
  }

  /**
   * 重新开始任务（保留原ID）
   */
  static async restartTask(id) {
    logger.info('重新开始任务, 任务ID:', id);
    try {
      const task = await downloadManager.restartTask(id);
      logger.info('重新开始任务成功, 任务ID:', id);
      return task;
    } catch (error) {
      logger.error('重新开始任务失败, 任务ID:', id, '错误:', error.message);
      throw error;
    }
  }
}

module.exports = TaskService;
