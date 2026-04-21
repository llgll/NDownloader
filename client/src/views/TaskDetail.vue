<template>
  <div class="task-detail-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <n-button strong secondary round @click="goBack">
        <template #icon>
          <n-icon><ArrowBackOutline /></n-icon>
        </template>
        返回
      </n-button>
      <h2 class="page-title">任务详情</h2>
      <div class="header-actions">
        <n-button
          v-if="task && (task.status === 'paused' || task.status === 'failed')"
          strong
          secondary
          round
          :loading="btnLoading.resume"
          @click="handleResume"
        >
          <template #icon>
            <n-icon><PlayOutline /></n-icon>
          </template>
          继续
        </n-button>
        <n-button
          v-if="task && task.status === 'downloading'"
          strong
          secondary
          round
          :loading="btnLoading.pause"
          @click="handlePause"
        >
          <template #icon>
            <n-icon><PauseOutline /></n-icon>
          </template>
          暂停
        </n-button>
        <n-button
          v-if="task && (task.status === 'completed' || task.status === 'failed')"
          strong
          secondary
          round
          :loading="btnLoading.restart"
          @click="handleRestart"
        >
          <template #icon>
            <n-icon><RefreshOutline /></n-icon>
          </template>
          重新开始
        </n-button>
        <n-button
          strong
          secondary
          round
          :loading="btnLoading.delete"
          @click="handleDelete"
          type="error"
        >
          <template #icon>
            <n-icon><TrashOutline /></n-icon>
          </template>
          删除
        </n-button>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="loading" class="loading-state">
      <n-spin size="large" />
      <p>加载中...</p>
    </div>

    <!-- 错误状态 -->
    <div v-else-if="error" class="error-state">
      <n-icon size="48" depth="3" color="#ff4d4f">
        <AlertCircleOutline />
      </n-icon>
      <p>{{ error }}</p>
      <n-button strong secondary round @click="fetchTaskDetail">重试</n-button>
    </div>

    <!-- 任务详情内容 -->
    <template v-else-if="task">
      <div class="detail-content">
        <!-- 基本信息卡片 -->
        <n-card title="基本信息" class="detail-card">
          <template #header-extra>
            <n-tag :type="getStatusType(task.status)" size="small">
              {{ getStatusText(task.status) }}
            </n-tag>
          </template>
          <div class="info-row">
            <span class="info-label">文件名</span>
            <span class="info-value filename" :title="task.filename">{{ task.filename }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">下载地址</span>
            <span class="info-value url" :title="task.url">{{ task.url }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">保存路径</span>
            <span class="info-value path" :title="task.savePath">{{ task.savePath }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">任务ID</span>
            <span class="info-value task-id">{{ task.id }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">创建时间</span>
            <span class="info-value">{{ formatTime(task.createdAt) }}</span>
          </div>
          <div class="info-row" v-if="task.completedAt">
            <span class="info-label">完成时间</span>
            <span class="info-value">{{ formatTime(task.completedAt) }}</span>
          </div>
          <div class="info-row" v-if="task.error">
            <span class="info-label">错误信息</span>
            <span class="info-value error">{{ task.error }}</span>
          </div>
        </n-card>

        <!-- 下载进度卡片 -->
        <n-card title="下载进度" class="detail-card">
          <!-- 总进度 -->
          <div class="total-progress-section">
            <div class="progress-header">
              <span class="progress-percent">{{ task.progress.toFixed(1) }}%</span>
              <span class="progress-size">{{ formatSize(task.downloadedSize) }} / {{ formatSize(task.totalSize) }}</span>
            </div>
            <div class="progress-bar-wrapper">
              <!-- 分片化进度条 -->
              <div v-if="task.chunks && task.chunks.length > 0" class="progress-bar-chunks">
                <div
                  v-for="(chunk, index) in task.chunks"
                  :key="index"
                  class="progress-chunk-segment"
                  :style="{ width: ((chunk.end - chunk.start + 1) / task.totalSize * 100) + '%' }"
                >
                  <div
                    class="progress-chunk-fill"
                    :style="{ width: calculateChunkProgress(chunk) + '%' }"
                    :class="{
                      completed: calculateChunkProgress(chunk) >= 100,
                      downloading: chunk.status === 'downloading' && calculateChunkProgress(chunk) < 100
                    }"
                  ></div>
                </div>
              </div>
              <!-- 普通进度条（无分片时） -->
              <div v-else class="progress-bar-bg">
                <div
                  class="progress-bar-fill"
                  :style="{ width: task.progress + '%' }"
                  :class="task.status"
                ></div>
              </div>
            </div>
            <div class="progress-stats">
              <div class="stat-item">
                <span class="stat-label">下载速度</span>
                <span class="stat-value">{{ task.status === 'downloading' ? formatSpeed(task.speed) : '-' }}</span>
              </div>
              <div class="stat-item">
                <span class="stat-label">线程数</span>
                <span class="stat-value">{{ task.threads }}</span>
              </div>
              <div class="stat-item" v-if="task.status === 'downloading' && task.speed > 0">
                <span class="stat-label">预计剩余</span>
                <span class="stat-value">{{ formatTimeRemaining((task.totalSize - task.downloadedSize) / task.speed) }}</span>
              </div>
            </div>
          </div>
        </n-card>

        <!-- 分片详情 - n-card 样式 + 折叠功能 -->
        <n-card
          v-if="task.chunks && task.chunks.length > 0"
          title="分片详情"
          class="detail-card chunks-collapse-card"
          :class="{ 'is-collapsed': !chunksExpanded }"
        >
          <template #header-extra>
            <span class="chunks-summary">共 {{ task.chunks.length }} 个分片</span>
            <n-button text size="small" @click.stop="toggleChunksExpand">
              <template #icon>
                <n-icon :class="{ 'is-expanded': chunksExpanded }">
                  <ChevronDownOutline />
                </n-icon>
              </template>
              {{ chunksExpanded ? '收起' : '展开' }}
            </n-button>
          </template>
          <div v-show="chunksExpanded" class="chunks-list">
            <div
              v-for="(chunk, index) in task.chunks"
              :key="index"
              class="chunk-item"
            >
              <div class="chunk-info">
                <span class="chunk-name">分片 {{ index + 1 }} ({{ formatSize(chunk.downloaded) }} / {{ formatSize(chunk.end - chunk.start + 1) }})</span>
                <span class="chunk-status" :class="chunk.status">{{ getChunkStatusText(chunk.status) }} ({{ calculateChunkProgress(chunk).toFixed(1) }}%)</span>
              </div>
              <div class="chunk-progress-bar">
                <div
                  class="chunk-progress-fill"
                  :style="{ width: calculateChunkProgress(chunk) + '%' }"
                  :class="{
                    completed: calculateChunkProgress(chunk) >= 100,
                    downloading: chunk.status === 'downloading' && calculateChunkProgress(chunk) < 100
                  }"
                ></div>
              </div>
            </div>
          </div>
        </n-card>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMessage, useDialog } from 'naive-ui'
import {
  ArrowBackOutline,
  PlayOutline,
  PauseOutline,
  RefreshOutline,
  TrashOutline,
  AlertCircleOutline,
  ChevronDownOutline
} from '@vicons/ionicons5'
import { useTasksStore } from '../stores/tasks'
import { getTaskDetail, restartTask } from '../api/tasks'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const dialog = useDialog()
const tasksStore = useTasksStore()

const task = ref(null)
const loading = ref(true)
const error = ref(null)
const sseConnection = ref(null)
const chunksExpanded = ref(false)
const btnLoading = ref({
  resume: false,
  pause: false,
  restart: false,
  delete: false
})

// 切换分片详情展开/折叠
const toggleChunksExpand = () => {
  chunksExpanded.value = !chunksExpanded.value
}

// 获取任务详情
const fetchTaskDetail = async (showLoading = true) => {
  const taskId = route.params.id
  if (!taskId) {
    error.value = '任务ID不能为空'
    loading.value = false
    return
  }

  if (showLoading) {
    loading.value = true
  }
  error.value = null

  try {
    const res = await getTaskDetail(taskId)
    if (res.data) {
      task.value = res.data
      // 如果任务正在下载，建立SSE连接
      if (task.value.status === 'downloading' || task.value.status === 'waiting' || task.value.status === 'paused') {
        connectSSE(taskId)
      }
    } else {
      error.value = '任务不存在'
    }
  } catch (err) {
    error.value = err.message || '获取任务详情失败'
  } finally {
    if (showLoading) {
      loading.value = false
    }
  }
}

// 建立SSE连接获取实时进度
const connectSSE = (taskId) => {
  if (sseConnection.value) {
    sseConnection.value.close()
  }

  const eventSource = new EventSource(`/api/tasks/${taskId}/progress`)

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      if (task.value) {
        task.value.progress = data.progress
        task.value.speed = data.speed
        task.value.downloadedSize = data.downloadedSize
        task.value.status = data.status
        if (data.chunks) {
          task.value.chunks = data.chunks
        }
      }
    } catch (err) {
      console.error('解析SSE数据失败:', err)
    }
  }

  eventSource.onerror = (err) => {
    console.error('SSE连接错误:', err)
    eventSource.close()
  }

  sseConnection.value = eventSource
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 继续任务
const handleResume = async () => {
  btnLoading.value.resume = true
  try {
    await tasksStore.resume(task.value.id)
    message.success('任务已开始')
    await fetchTaskDetail(false)
  } catch (err) {
    message.error('操作失败: ' + err.message)
  } finally {
    btnLoading.value.resume = false
  }
}

// 暂停任务
const handlePause = async () => {
  btnLoading.value.pause = true
  try {
    await tasksStore.pause(task.value.id)
    message.success('任务已暂停')
    await fetchTaskDetail(false)
  } catch (err) {
    message.error('操作失败: ' + err.message)
  } finally {
    btnLoading.value.pause = false
  }
}

// 重新开始任务
const handleRestart = async () => {
  btnLoading.value.restart = true
  try {
    await restartTask(task.value.id)
    message.success('任务已重新开始')
    await fetchTaskDetail(false)
  } catch (err) {
    message.error('操作失败: ' + err.message)
  } finally {
    btnLoading.value.restart = false
  }
}

// 删除任务
const handleDelete = () => {
  dialog.warning({
    title: '确认删除',
    content: `确定要删除任务 "${task.value?.filename || '未知文件'}" 吗？`,
    positiveText: '删除',
    negativeText: '取消',
    positiveButtonProps: {
      strong: true,
      secondary: true,
      round: true
    },
    negativeButtonProps: {
      strong: true,
      secondary: true,
      round: true
    },
    onPositiveClick: async () => {
      btnLoading.value.delete = true
      try {
        await tasksStore.remove(task.value.id, false)
        message.success('任务已删除')
        router.push('/tasks')
      } catch (err) {
        message.error('删除失败: ' + err.message)
        btnLoading.value.delete = false
      }
    }
  })
}

// 计算分片进度（实时根据下载量计算）
const calculateChunkProgress = (chunk) => {
  if (!chunk) return 0
  const chunkSize = chunk.end - chunk.start + 1
  if (!chunkSize || chunkSize <= 0) return 0
  const downloaded = chunk.downloaded || 0
  return Math.min(100, (downloaded / chunkSize) * 100)
}

// 格式化文件大小
const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 格式化速度
const formatSpeed = (bytesPerSecond) => {
  if (!bytesPerSecond || bytesPerSecond === 0) return '0 B/s'
  return formatSize(bytesPerSecond) + '/s'
}

// 格式化时间
const formatTime = (isoString) => {
  if (!isoString) return '-'
  const date = new Date(isoString)
  return date.toLocaleString('zh-CN')
}

// 格式化剩余时间
const formatTimeRemaining = (seconds) => {
  if (!seconds || seconds < 0) return '-'
  if (seconds < 60) return Math.ceil(seconds) + ' 秒'
  if (seconds < 3600) return Math.ceil(seconds / 60) + ' 分钟'
  if (seconds < 86400) return Math.ceil(seconds / 3600) + ' 小时'
  return Math.ceil(seconds / 86400) + ' 天'
}

// 获取状态颜色
const getStatusColor = (status) => {
  const colors = {
    waiting: '#1890ff',
    downloading: '#1890ff',
    paused: '#faad14',
    completed: '#52c41a',
    failed: '#ff4d4f'
  }
  return colors[status] || '#1890ff'
}

// 获取状态文本
const getStatusText = (status) => {
  const texts = {
    waiting: '等待中',
    downloading: '下载中',
    paused: '已暂停',
    completed: '已完成',
    failed: '失败'
  }
  return texts[status] || status
}

// 获取状态类型
const getStatusType = (status) => {
  const types = {
    waiting: 'info',
    downloading: 'primary',
    paused: 'warning',
    completed: 'success',
    failed: 'error'
  }
  return types[status] || 'default'
}

// 获取分片状态文本
const getChunkStatusText = (status) => {
  const texts = {
    pending: '等待中',
    downloading: '下载中',
    completed: '已完成',
    failed: '失败'
  }
  return texts[status] || status
}

onMounted(() => {
  fetchTaskDetail()
})

onUnmounted(() => {
  if (sseConnection.value) {
    sseConnection.value.close()
  }
})
</script>

<style scoped>
.task-detail-page {
  height: 100%;
  background: var(--content-bg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 页面头部 */
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sml) var(--spacing-lg);
  background: var(--toolbar-bg);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.page-title {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--content-text);
  margin: 0;
}

.header-actions {
  display: flex;
  gap: var(--spacing-sm);
}

/* 加载和错误状态 */
.loading-state,
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xl);
  gap: var(--spacing-md);
  color: var(--text-secondary);
  flex: 1;
  overflow-y: auto;
}

.error-state {
  color: var(--color-error);
}

/* 详情内容 */
.detail-content {
  padding: var(--spacing-lg);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
  max-width: 1200px;
  margin: 0 auto;
  flex: 1;
  overflow-y: auto;
  width: 100%;
  background: var(--content-bg);
}

/* n-card 样式覆盖 */
.detail-card {
  --n-title-font-size: 16px;
}

/* 信息行 */
.info-row {
  display: flex;
  padding: var(--spacing-sm) 0;
  border-bottom: 1px solid var(--border-color-light);
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  width: 100px;
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
  flex-shrink: 0;
}

.info-value {
  flex: 1;
  color: var(--content-text);
  font-size: var(--font-size-sm);
  word-break: break-all;
}

.info-value.filename {
  font-weight: 500;
}

.info-value.url,
.info-value.path,
.info-value.task-id {
  font-family: monospace;
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.info-value.error {
  color: var(--color-error);
}

/* 进度区域 */
.total-progress-section {
  margin-bottom: var(--spacing-lg);
}

.progress-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.progress-percent {
  font-size: 32px;
  font-weight: 700;
  color: var(--content-text);
}

.progress-size {
  font-size: var(--font-size-md);
  color: var(--text-secondary);
}

.progress-bar-wrapper {
  margin-bottom: var(--spacing-lg);
}

.progress-bar-bg {
  width: 100%;
  height: 16px;
  background: var(--border-color);
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  transition: width 0.3s ease;
  background: linear-gradient(90deg, #1890ff 0%, #36cfc9 100%);
  box-shadow: 0 0 10px rgba(24, 144, 255, 0.3);
}

.progress-bar-fill.waiting {
  background: linear-gradient(90deg, #1890ff 0%, #69c0ff 100%);
  box-shadow: 0 0 10px rgba(24, 144, 255, 0.3);
}

.progress-bar-fill.downloading {
  background: linear-gradient(90deg, #1890ff 0%, #36cfc9 50%, #52c41a 100%);
  box-shadow: 0 0 15px rgba(82, 196, 26, 0.4);
  animation: shimmer 2s infinite;
  background-size: 200% 100%;
}

.progress-bar-fill.paused {
  background: linear-gradient(90deg, #faad14 0%, #ffc53d 100%);
  box-shadow: 0 0 10px rgba(250, 173, 20, 0.3);
}

.progress-bar-fill.completed {
  background: linear-gradient(90deg, #52c41a 0%, #73d13d 100%);
  box-shadow: 0 0 15px rgba(82, 196, 26, 0.5);
}

.progress-bar-fill.failed {
  background: linear-gradient(90deg, #ff4d4f 0%, #ff7875 100%);
  box-shadow: 0 0 10px rgba(255, 77, 79, 0.3);
}

/* 下载中动画效果 */
@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

/* 分片化进度条 */
.progress-bar-chunks {
  display: flex;
  width: 100%;
  height: 16px;
  background: #d9d9d9;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.1);
}

.progress-chunk-segment {
  height: 100%;
  background: #d9d9d9;
  position: relative;
  overflow: hidden;
}

.progress-chunk-fill {
  height: 100%;
  background: linear-gradient(180deg, #e8e8e8 0%, #d9d9d9 100%);
  transition: width 0.3s ease;
}

.progress-chunk-fill.downloading {
  background: linear-gradient(180deg, #73d13d 0%, #52c41a 50%, #389e0d 100%);
  box-shadow: 0 0 8px rgba(82, 196, 26, 0.6);
  animation: pulse 1.5s ease-in-out infinite;
}

.progress-chunk-fill.completed {
  background: linear-gradient(180deg, #95de64 0%, #52c41a 50%, #389e0d 100%);
  box-shadow: 0 0 6px rgba(82, 196, 26, 0.4);
}

/* 分片脉冲动画 */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
    box-shadow: 0 0 8px rgba(82, 196, 26, 0.6);
  }
  50% {
    opacity: 0.8;
    box-shadow: 0 0 15px rgba(82, 196, 26, 0.8);
  }
}

/* 统计信息 */
.progress-stats {
  display: flex;
  gap: var(--spacing-xl);
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.stat-label {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.stat-value {
  font-size: var(--font-size-md);
  font-weight: 500;
  color: var(--content-text);
}

/* 分片详情卡片折叠样式 */
.chunks-collapse-card {
  transition: all 0.3s ease;
}

.chunks-collapse-card.is-collapsed {
  /* 折叠状态下的样式 */
}

.chunks-summary {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  margin-right: var(--spacing-sm);
}

.expand-btn .n-icon,
.n-button .n-icon {
  transition: transform 0.3s ease;
}

.expand-btn .n-icon.is-expanded,
.n-button .n-icon.is-expanded {
  transform: rotate(180deg);
}

/* 分片列表 */
.chunks-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.chunk-item {
  background: var(--bg-secondary);
  padding: var(--spacing-xs);
  border-radius: var(--border-radius-sm);
}

.chunk-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-xs);
}

.chunk-name {
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--content-text);
}

.chunk-status {
  font-size: var(--font-size-xs);
  padding: 2px 8px;
  border-radius: var(--border-radius-xs);
  background: var(--border-color);
  color: var(--text-secondary);
}

.chunk-status.downloading {
  background: var(--color-primary);
  color: white;
}

.chunk-status.completed {
  background: var(--color-success);
  color: white;
}

.chunk-status.failed {
  background: var(--color-error);
  color: white;
}

.chunk-progress-bar {
  width: 100%;
  height: 8px;
  background: #e8e8e8;
  overflow: hidden;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.1);
}

.chunk-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #d9d9d9 0%, #e8e8e8 100%);
  transition: width 0.3s ease;
}

.chunk-progress-fill.downloading {
  background: linear-gradient(90deg, #52c41a 0%, #73d13d 50%, #52c41a 100%);
  box-shadow: 0 0 6px rgba(82, 196, 26, 0.5);
  animation: shimmer 2s infinite;
  background-size: 200% 100%;
}

.chunk-progress-fill.completed {
  background: linear-gradient(90deg, #389e0d 0%, #52c41a 50%, #95de64 100%);
  box-shadow: 0 0 4px rgba(82, 196, 26, 0.4);
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .page-header {
    padding: var(--spacing-sml) var(--spacing-md);
  }


  .header-actions {
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  .detail-content {
    padding: var(--spacing-md);
  }

  .progress-percent {
    font-size: 24px;
  }

  .progress-stats {
    flex-wrap: wrap;
    gap: var(--spacing-md);
  }

}

@media screen and (max-width: 480px) {
  .info-label {
    width: 80px;
  }

  .progress-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-xs);
  }
}
</style>
