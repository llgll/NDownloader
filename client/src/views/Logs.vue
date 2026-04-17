<template>
  <div class="logs-page">
    <!-- 日志表格 -->
    <div v-if="logs.length > 0" class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th class="col-time">时间</th>
            <th class="col-level">级别</th>
            <th class="col-message">消息</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(log, index) in displayedLogs"
            :key="index"
            :class="getLogLevel(log)"
          >
            <td class="col-time text-secondary">{{ formatTime(log) }}</td>
            <td class="col-level">
              <span class="level-badge" :class="getLogLevel(log)">{{ getLevelText(log) }}</span>
            </td>
            <td class="col-message font-mono">{{ formatContent(log) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 空状态 -->
    <div v-else class="empty-state">
      <div class="empty-content">
        <n-icon size="48" depth="3" color="#ccc"><DocumentTextOutline /></n-icon>
        <p class="empty-text">暂无日志</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { DocumentTextOutline } from '@vicons/ionicons5'
import { getLogs } from '../api/system'

const logs = ref([])
const currentPage = ref(1)
const pageSize = ref(100)
const refreshInterval = ref(null)

// 计算当前页显示的日志
const displayedLogs = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return logs.value.slice(start, end)
})

// 获取日志级别
const getLogLevel = (log) => {
  if (log.includes('[error]') || log.includes('Error:') || log.includes('失败')) {
    return 'error'
  }
  if (log.includes('[warn]') || log.includes('警告')) {
    return 'warn'
  }
  if (log.includes('success') || log.includes('成功')) {
    return 'success'
  }
  return 'info'
}

// 获取级别文本
const getLevelText = (log) => {
  const level = getLogLevel(log)
  const map = {
    error: 'ERROR',
    warn: 'WARN',
    success: 'SUCCESS',
    info: 'INFO'
  }
  return map[level]
}

// 格式化时间
const formatTime = (log) => {
  const match = log.match(/^\[(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2})/)
  if (match) {
    return match[1].replace('T', ' ')
  }
  const match2 = log.match(/^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})/)
  if (match2) {
    return match2[1]
  }
  return new Date().toLocaleString()
}

// 格式化内容
const formatContent = (log) => {
  return log.replace(/^\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}\]?\s*/, '').trim()
}

// 获取日志
const fetchLogs = async () => {
  try {
    const res = await getLogs(500)
    logs.value = res.data
  } catch (error) {
    console.error('获取日志失败:', error)
  }
}

onMounted(() => {
  fetchLogs()
  // 每3秒自动刷新
  refreshInterval.value = setInterval(fetchLogs, 3000)
})

onUnmounted(() => {
  if (refreshInterval.value) {
    clearInterval(refreshInterval.value)
  }
})
</script>

<style scoped>
.logs-page {
  height: 100%;
  background: var(--content-bg);
}

/* 表格列宽 */
.col-time {
  width: 160px;
}

.col-level {
  width: 80px;
}

/* 日志行样式 */
.logs-page :deep(.data-table tbody tr.error .col-message) {
  color: var(--color-error);
}

.logs-page :deep(.data-table tbody tr.warn .col-message) {
  color: var(--color-warning);
}
</style>
