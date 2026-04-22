import { get, post, del, connectSSE } from './request.js';

/**
 * 任务相关 API
 */
export const taskApi = {
  /**
   * 获取所有任务
   * @param {Object} params - 查询参数 { status, sortBy, order }
   */
  getTasks(params = {}) {
    return get('/tasks', params);
  },

  /**
   * 获取单个任务
   * @param {string} id - 任务ID
   */
  getTask(id) {
    return get(`/tasks/${id}`);
  },

  /**
   * 创建新任务
   * @param {Object} data - 任务数据
   *   - url: 下载链接
   *   - filename: 文件名（可选）
   *   - savePath: 保存路径（可选）
   *   - threads: 线程数（可选，默认8）
   *   - proxy: 代理配置（可选）
   *   - hashValue: 哈希值（可选）
   *   - hashType: 哈希类型（可选，默认sha256）
   */
  createTask(data) {
    return post('/tasks', data);
  },

  /**
   * 批量创建任务
   * @param {string[]} urls - URL列表
   * @param {Object} commonOptions - 公共选项
   */
  batchCreateTasks(urls, commonOptions = {}) {
    return post('/tasks/batch', { urls, ...commonOptions });
  },

  /**
   * 开始任务
   * @param {string} id - 任务ID
   */
  startTask(id) {
    return post(`/tasks/${id}/start`);
  },

  /**
   * 暂停任务
   * @param {string} id - 任务ID
   */
  pauseTask(id) {
    return post(`/tasks/${id}/pause`);
  },

  /**
   * 继续任务
   * @param {string} id - 任务ID
   */
  resumeTask(id) {
    return post(`/tasks/${id}/resume`);
  },

  /**
   * 删除任务
   * @param {string} id - 任务ID
   * @param {boolean} deleteFile - 是否删除文件
   * @param {boolean} forceCleanTemp - 是否强制清理临时文件
   */
  deleteTask(id, deleteFile = false, forceCleanTemp = false) {
    return del(`/tasks/${id}`, { deleteFile, forceCleanTemp });
  },

  /**
   * 批量删除任务
   * @param {string[]} ids - 任务ID列表
   * @param {boolean} deleteFile - 是否删除文件
   * @param {boolean} forceCleanTemp - 是否强制清理临时文件
   */
  batchDeleteTasks(ids, deleteFile = false, forceCleanTemp = false) {
    return post('/tasks/batch-delete', { ids, deleteFile, forceCleanTemp });
  },

  /**
   * 批量暂停任务
   * @param {string[]} ids - 任务ID列表
   */
  batchPauseTasks(ids) {
    return post('/tasks/batch-pause', { ids });
  },

  /**
   * 重新开始任务
   * @param {string} id - 任务ID
   */
  restartTask(id) {
    return post(`/tasks/${id}/restart`);
  },

  /**
   * 连接任务进度 SSE
   * @param {string} id - 任务ID
   * @param {Function} onProgress - 进度回调
   * @param {Function} onError - 错误回调
   * @returns {Function} - 关闭连接的函数
   */
  connectProgress(id, onProgress, onError) {
    return connectSSE(`/tasks/${id}/progress`, onProgress, onError);
  },
};

export default taskApi;
