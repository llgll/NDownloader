/**
 * 代理控制器 - 处理代理相关 HTTP 请求
 */

const ProxyService = require('../service/proxy-service');
const ResponseUtil = require('../utils/response');

class ProxyController {
  /**
   * 测试代理连接
   */
  static async testProxy(req, res) {
    try {
      const { type, host, port, username, password } = req.body;
      const result = await ProxyService.testProxy({ type, host, port, username, password });
      return ResponseUtil.success(res, result, '代理连接成功');
    } catch (error) {
      console.error('[ProxyController.testProxy] 错误:', error);
      return ResponseUtil.success(res, {
        success: false,
        error: error.message
      }, '代理连接失败');
    }
  }

  /**
   * 保存代理设置
   */
  static async saveProxySettings(req, res) {
    try {
      await ProxyService.saveProxySettings(req.body);
      return ResponseUtil.success(res, null, '代理设置已保存');
    } catch (error) {
      console.error('[ProxyController.saveProxySettings] 错误:', error);
      return ResponseUtil.error(res, error.message);
    }
  }

  /**
   * 获取代理设置
   */
  static getProxySettings(req, res) {
    try {
      const data = ProxyService.getProxySettings();
      return ResponseUtil.success(res, data);
    } catch (error) {
      console.error('[ProxyController.getProxySettings] 错误:', error);
      return ResponseUtil.error(res, error.message);
    }
  }
}

module.exports = ProxyController;
