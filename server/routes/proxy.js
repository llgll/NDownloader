const express = require('express');
const router = express.Router();
const ProxyController = require('../controller/proxy-controller');

// 测试代理连接
router.post('/test', ProxyController.testProxy);

// 保存代理设置
router.post('/settings', ProxyController.saveProxySettings);

// 获取代理设置
router.get('/settings', ProxyController.getProxySettings);

module.exports = router;
