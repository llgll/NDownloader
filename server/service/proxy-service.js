/**
 * 代理服务层 - 处理代理相关业务逻辑
 */

const axios = require('axios');
const { HttpProxyAgent } = require('http-proxy-agent');
const { HttpsProxyAgent } = require('https-proxy-agent');
const { SocksProxyAgent } = require('socks-proxy-agent');
const settingsManager = require('../core/settings-manager');

class ProxyService {
  /**
   * 创建代理 Agent
   */
  static createAgent(type, host, port, username, password, isHttps = true) {
    let agent;
    let proxyUrl;

    if (type === 'http') {
      const auth = username && password ? `${username}:${password}@` : '';
      proxyUrl = `http://${auth}${host}:${port}`;
      // HTTPS 请求使用 HttpsProxyAgent，HTTP 请求使用 HttpProxyAgent
      agent = isHttps ? new HttpsProxyAgent(proxyUrl) : new HttpProxyAgent(proxyUrl);
    } else if (type === 'https') {
      const auth = username && password ? `${username}:${password}@` : '';
      proxyUrl = `https://${auth}${host}:${port}`;
      agent = new HttpsProxyAgent(proxyUrl);
    } else if (type === 'socks5') {
      const auth = username && password ? `${username}:${password}@` : '';
      proxyUrl = `socks5://${auth}${host}:${port}`;
      agent = new SocksProxyAgent(proxyUrl);
    } else {
      throw new Error('不支持的代理类型');
    }

    return agent;
  }

  /**
   * 测试代理连接
   */
  static async testProxy({ type, host, port, username, password }) {
    // 参数校验
    if (!host || !port) {
      return {
        success: false,
        error: '代理地址和端口不能为空'
      };
    }

    try {
      const agent = this.createAgent(type, host, port, username, password);

      const startTime = Date.now();
      await axios.get('https://www.google.com/generate_204', {
        agent,
        timeout: 10000,
        validateStatus: () => true
      });
      const latency = Date.now() - startTime;

      return {
        success: true,
        latency: latency
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || '连接失败'
      };
    }
  }

  /**
   * 保存代理设置
   */
  static async saveProxySettings(proxySettings) {
    const settings = settingsManager.getSettings();
    settings.proxy = proxySettings;
    return await settingsManager.updateSettings(settings);
  }

  /**
   * 获取代理设置
   */
  static getProxySettings() {
    const settings = settingsManager.getSettings();
    return settings.proxy || {
      enabled: false,
      type: 'http',
      host: '',
      port: 8080,
      username: '',
      password: ''
    };
  }
}

module.exports = ProxyService;
