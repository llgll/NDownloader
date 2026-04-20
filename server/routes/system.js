const express = require('express');
const router = express.Router();
const SystemController = require('../controller/system-controller');

// 获取磁盘信息
router.get('/disk', SystemController.getDiskInfo);

// 获取系统设置
router.get('/settings', SystemController.getSettings);

// 更新系统设置
router.post('/settings', SystemController.updateSettings);

// 获取日志
router.get('/logs', SystemController.getLogs);

// 清空日志
router.delete('/logs', SystemController.clearLogs);

// 获取系统状态
router.get('/status', SystemController.getSystemStatus);

// SSE 日志流
router.get('/logs/stream', SystemController.getLogsStream);

module.exports = router;
