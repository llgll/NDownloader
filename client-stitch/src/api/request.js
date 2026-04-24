// API 请求封装
// 使用相对路径，Vite开发服务器会代理到后端
const BASE_URL = '/api';

/**
 * 发送 HTTP 请求
 * @param {string} url - 请求路径
 * @param {Object} options - 请求选项
 * @returns {Promise} - 返回响应数据
 */
async function request(url, options = {}) {
  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const response = await fetch(fullUrl, {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.msg || `请求失败: ${response.status}`);
  }

  return data.data;
}

/**
 * GET 请求
 */
export function get(url, params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return request(fullUrl, { method: 'GET' });
}

/**
 * POST 请求
 */
export function post(url, body = {}) {
  return request(url, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * DELETE 请求
 */
export function del(url, params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return request(fullUrl, { method: 'DELETE' });
}

/**
 * SSE 连接（用于实时进度）
 * @param {string} url - SSE 连接路径
 * @param {Function} onMessage - 消息回调
 * @param {Function} onError - 错误回调
 * @returns {Function} - 返回关闭连接的函数
 */
export function connectSSE(url, onMessage, onError) {
  const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  const eventSource = new EventSource(fullUrl);

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (err) {
      console.error('解析 SSE 数据失败:', err);
    }
  };

  eventSource.onerror = (err) => {
    console.error('SSE 连接错误:', err);
    if (onError) onError(err);
  };

  // 返回关闭函数
  return () => {
    eventSource.close();
  };
}

export default request;
