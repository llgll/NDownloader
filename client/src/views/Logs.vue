<template>
  <div class="logs-page">
    <!-- 工具栏 -->
    <header class="toolbar">
      <div class="toolbar-left">
        <n-button tertiary size="small" @click="reconnectSSE">
          <template #icon>
            <n-icon><RefreshOutline /></n-icon>
          </template>
          重连
        </n-button>

        <n-tag :type="connectionStatus === 'connected' ? 'success' : 'error'" size="small">
          {{ connectionStatus === 'connected' ? '已连接' : '已断开' }}
        </n-tag>

        <n-switch v-model:value="autoScroll" size="small">
          <template #checked>自动滚动</template>
          <template #unchecked>自动滚动</template>
        </n-switch>
      </div>
      <div class="toolbar-right">
        <n-button size="small" type="error" @click="handleClearLogs">
          <template #icon>
            <n-icon><TrashOutline /></n-icon>
          </template>
          清空
        </n-button>
      </div>
    </header>

    <!-- 终端日志显示区域 -->
    <div ref="terminalRef" class="terminal-container" @scroll="handleScroll">
      <div v-if="logs.length === 0" class="terminal-empty">
        <n-icon size="48" color="#666"><TerminalOutline /></n-icon>
        <p>暂无日志</p>
      </div>
      <div v-else class="terminal-content">
        <div
          v-for="(log, index) in logs"
          :key="index"
          class="terminal-line"
          :class="getLogLevel(log)"
        >
          <span class="terminal-time">{{ formatTime(log) }}</span>
          <span class="terminal-level" :class="getLogLevel(log)">{{ getLevelText(log) }}</span>
          <span class="terminal-message">{{ formatContent(log) }}</span>
        </div>
      </div>
    </div>

    <!-- 底部状态栏 -->
    <footer class="status-bar">
      <span class="status-item">总计: {{ logs.length }} 条</span>
      <span v-if="newLogCount > 0" class="status-item new-logs" @click="scrollToBottom">
        {{ newLogCount }} 条新日志 ↓
      </span>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useMessage, useDialog } from 'naive-ui'
import {
  RefreshOutline,
  TrashOutline,
  TerminalOutline
} from '@vicons/ionicons5'
import { clearLogs } from '../api/system'

const message = useMessage()
const dialog = useDialog()
const terminalRef = ref(null)

// 日志数据
const logs = ref([])
const autoScroll = ref(true)
const newLogCount = ref(0)
const isAtBottom = ref(true)
const connectionStatus = ref('disconnected')
let eventSource = null

// 获取日志级别
const getLogLevel = (log) => {
  if (log.includes('[error]') || log.includes('Error:') || log.includes('失败') || log.includes('错误')) {
    return 'error'
  }
  if (log.includes('[warn]') || log.includes('警告') || log.includes('warn')) {
    return 'warn'
  }
  if (log.includes('[info]') || log.includes('info') || log.includes('成功')) {
    return 'info'
  }
  return 'info'
}

// 获取级别文本
const getLevelText = (log) => {
  const level = getLogLevel(log)
  const map = {
    error: 'ERR',
    warn: 'WRN',
    info: 'INF'
  }
  return map[level] || 'INF'
}

// 格式化时间
const formatTime = (log) => {
  // 匹配 [2024-01-15T10:30:25.123Z] 或 [2024-01-15 10:30:25] 格式
  const match = log.match(/^\[?(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})\.?\d*Z?\]?/)
  if (match) {
    return `${match[1]} ${match[2]}`
  }
  return ''
}

// 格式化内容
const formatContent = (log) => {
  // 移除时间前缀和级别标记
  return log
    .replace(/^\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}\.?\d*Z?\]?\s*/, '')
    .replace(/\[(error|warn|info)\]\s*/i, '')
    .trim()
}

// 连接 SSE
const connectSSE = () => {
  // 关闭已有连接
  if (eventSource) {
    eventSource.close()
  }

  connectionStatus.value = 'connecting'

  // 创建 SSE 连接
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''
  eventSource = new EventSource(`${apiBaseUrl}/api/system/logs/stream`)

  eventSource.onopen = () => {
    connectionStatus.value = 'connected'
    console.log('SSE 日志连接已建立')
  }

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)

      if (data.type === 'init') {
        // 初始日志
        logs.value = data.logs || []
      } else if (data.type === 'update') {
        // 更新日志
        const newLogs = data.logs || []

        // 检查是否有新日志
        if (newLogs.length > logs.value.length) {
          const diff = newLogs.length - logs.value.length
          if (!isAtBottom.value) {
            newLogCount.value += diff
          }
        }

        logs.value = newLogs

        // 如果在底部且开启自动滚动，自动滚动到底部
        if (isAtBottom.value && autoScroll.value) {
          nextTick(() => {
            scrollToBottom()
          })
        }
      }
    } catch (error) {
      console.error('解析日志数据失败:', error)
    }
  }

  eventSource.onerror = (error) => {
    console.error('SSE 连接错误:', error)
    connectionStatus.value = 'disconnected'

    // 3秒后自动重连
    setTimeout(() => {
      if (connectionStatus.value !== 'connected') {
        console.log('尝试重新连接 SSE...')
        connectSSE()
      }
    }, 3000)
  }
}

// 重连 SSE
const reconnectSSE = () => {
  message.info('正在重新连接...')
  connectSSE()
}

// 清空日志
const handleClearLogs = () => {
  dialog.warning({
    title: '确认清空',
    content: '确定要清空所有日志吗？此操作不可恢复。',
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: async () => {
      try {
        await clearLogs()
        logs.value = []
        message.success('日志已清空')
      } catch (error) {
        message.error('清空日志失败')
      }
    }
  })
}

// 滚动到底部
const scrollToBottom = () => {
  if (terminalRef.value) {
    terminalRef.value.scrollTop = terminalRef.value.scrollHeight
    isAtBottom.value = true
    newLogCount.value = 0
  }
}

// 处理滚动
const handleScroll = () => {
  if (terminalRef.value) {
    const { scrollTop, scrollHeight, clientHeight } = terminalRef.value
    isAtBottom.value = scrollHeight - scrollTop - clientHeight < 50
    if (isAtBottom.value) {
      newLogCount.value = 0
    }
  }
}

onMounted(() => {
  connectSSE()
})

onUnmounted(() => {
  if (eventSource) {
    eventSource.close()
  }
})
</script>

<style scoped>
.logs-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #1e1e1e;
  color: #d4d4d4;
}

/* 工具栏 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-md);
  background: var(--sidebar-bg);
  border-bottom: 1px solid #333;
  gap: 12px;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 工具栏按钮文字颜色 */
.toolbar :deep(.n-button) {
  color: #fff;
}

.toolbar :deep(.n-button:not(.n-button--primary):not(.n-button--error)) {
  color: #fff;
  border-color: #555;
}

.toolbar :deep(.n-button:not(.n-button--primary):not(.n-button--error):hover) {
  color: #fff;
  border-color: #777;
}

/* 开关 */
.toolbar :deep(.n-switch__checked) {
  color: #fff;
}

/* 终端容器 */
.terminal-container {
  flex: 1;
  overflow-y: auto;
  padding: 12px 16px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
}

.terminal-container::-webkit-scrollbar {
  width: 10px;
}

.terminal-container::-webkit-scrollbar-track {
  background: #1e1e1e;
}

.terminal-container::-webkit-scrollbar-thumb {
  background: #424242;
  border-radius: 5px;
}

.terminal-container::-webkit-scrollbar-thumb:hover {
  background: #4f4f4f;
}

/* 空状态 */
.terminal-empty {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #666;
  gap: 12px;
}

/* 终端内容 */
.terminal-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.terminal-line {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 2px 0;
  word-break: break-all;
}

.terminal-line:hover {
  background: #2a2d2e;
}

.terminal-time {
  color: #858585;
  min-width: 140px;
  flex-shrink: 0;
}

.terminal-level {
  min-width: 40px;
  flex-shrink: 0;
  font-weight: bold;
}

.terminal-level.info {
  color: #4fc1ff;
}

.terminal-level.warn {
  color: #ffcc00;
}

.terminal-level.error {
  color: #f48771;
}

.terminal-message {
  color: #d4d4d4;
  flex: 1;
}

.terminal-line.error .terminal-message {
  color: #f48771;
}

.terminal-line.warn .terminal-message {
  color: #ffcc00;
}

/* 状态栏 */
.status-bar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 6px 16px;
  background: #007acc;
  color: #fff;
  font-size: 12px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.new-logs {
  cursor: pointer;
  background: #ffcc00;
  color: #1e1e1e;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: bold;
}

.new-logs:hover {
  background: #ffd700;
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .toolbar {
    flex-wrap: wrap;
    padding: 8px;
  }

  .toolbar-left {
    flex-wrap: wrap;
    width: 100%;
  }

  .toolbar-right {
    width: 100%;
    justify-content: flex-end;
  }

  .terminal-container {
    font-size: 12px;
    padding: 8px;
  }

  .terminal-time {
    min-width: 120px;
    font-size: 11px;
  }

  .terminal-level {
    min-width: 35px;
  }

  .status-bar {
    flex-wrap: wrap;
    gap: 8px;
    padding: 4px 8px;
  }
}
</style>
