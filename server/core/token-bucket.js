/**
 * Token Bucket 限速器
 * 用于控制下载速度的令牌桶算法实现
 */
class TokenBucket {
  /**
   * @param {number} rate - 令牌生成速率（字节/秒）
   * @param {number} capacity - 桶容量（字节），默认为速率的 2 倍
   */
  constructor(rate, capacity) {
    this.rate = rate;              // 每秒生成的令牌数（字节）
    this.capacity = capacity || rate * 2;  // 桶容量，默认是速率的 2 倍
    this.tokens = this.capacity;   // 当前令牌数
    this.lastUpdate = Date.now();  // 上次更新时间
  }

  /**
   * 添加令牌到桶中
   * 根据时间差计算应该添加的令牌数
   */
  _addTokens() {
    const now = Date.now();
    const elapsed = (now - this.lastUpdate) / 1000; // 转换为秒
    const tokensToAdd = elapsed * this.rate;
    
    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastUpdate = now;
  }

  /**
   * 消费令牌
   * @param {number} tokens - 需要消费的令牌数（字节数）
   * @returns {number} - 需要等待的时间（毫秒），0 表示无需等待
   */
  consume(tokens) {
    this._addTokens();
    
    if (this.tokens >= tokens) {
      // 令牌充足，直接消费
      this.tokens -= tokens;
      return 0;
    }
    
    // 令牌不足，计算需要等待的时间
    const needTokens = tokens - this.tokens;
    const waitTime = (needTokens / this.rate) * 1000; // 转换为毫秒
    
    // 消费所有可用令牌
    this.tokens = 0;
    
    return waitTime;
  }

  /**
   * 批量消费令牌（用于大数据块）
   * @param {number} tokens - 需要消费的总令牌数
   * @returns {Promise<void>}
   */
  async consumeAsync(tokens) {
    const waitTime = this.consume(tokens);
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  /**
   * 获取当前令牌数
   * @returns {number}
   */
  getTokens() {
    this._addTokens();
    return this.tokens;
  }

  /**
   * 重置桶
   */
  reset() {
    this.tokens = this.capacity;
    this.lastUpdate = Date.now();
  }
}

module.exports = TokenBucket;
