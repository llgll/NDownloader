const express = require('express');
const router = express.Router();
const TaskController = require('../controller/task-controller');

// 获取所有任务
router.get('/', TaskController.getTasks);

// 获取单个任务
router.get('/:id', TaskController.getTask);

// 创建新任务
router.post('/', TaskController.createTask);

// 批量创建任务
router.post('/batch', TaskController.batchCreateTasks);

// 开始任务
router.post('/:id/start', TaskController.startTask);

// 暂停任务
router.post('/:id/pause', TaskController.pauseTask);

// 继续任务
router.post('/:id/resume', TaskController.resumeTask);

// 删除任务
router.delete('/:id', TaskController.deleteTask);

// 批量删除任务
router.post('/batch-delete', TaskController.batchDeleteTasks);

// 批量暂停任务
router.post('/batch-pause', TaskController.batchPauseTasks);

// 重新开始任务
router.post('/:id/restart', TaskController.restartTask);

// 获取任务进度（SSE实时推送）
router.get('/:id/progress', TaskController.getTaskProgress);

module.exports = router;
