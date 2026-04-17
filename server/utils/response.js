/**
 * 统一响应工具类
 */

class ResponseUtil {
  /**
   * 成功响应
   * @param {Object} res - Express response 对象
   * @param {*} data - 响应数据
   * @param {string} msg - 成功消息
   * @param {number} code - 状态码
   */
  static success(res, data = null, msg = '操作成功', code = 200) {
    return res.status(code).json({
      code,
      msg,
      data,
      success: true
    });
  }

  /**
   * 错误响应
   * @param {Object} res - Express response 对象
   * @param {string} msg - 错误消息
   * @param {number} code - 错误码
   * @param {*} data - 错误数据
   */
  static error(res, msg = '操作失败', code = 500, data = null) {
    return res.status(code).json({
      code,
      msg,
      data,
      success: false
    });
  }

  /**
   * 参数错误响应
   * @param {Object} res - Express response 对象
   * @param {string} msg - 错误消息
   */
  static badRequest(res, msg = '参数错误') {
    return this.error(res, msg, 400);
  }

  /**
   * 未找到资源响应
   * @param {Object} res - Express response 对象
   * @param {string} msg - 错误消息
   */
  static notFound(res, msg = '资源不存在') {
    return this.error(res, msg, 404);
  }

  /**
   * 服务器内部错误响应
   * @param {Object} res - Express response 对象
   * @param {string} msg - 错误消息
   */
  static serverError(res, msg = '服务器内部错误') {
    return this.error(res, msg, 500);
  }
}

module.exports = ResponseUtil;
