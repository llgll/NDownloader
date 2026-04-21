<template>
  <div class="page-container task-detail">
    <div class="detail-header">
      <div class="header-back" @click="goBack">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M19 12H5m0 0l6 6m-6-6l6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span>返回</span>
      </div>
    </div>
    <div class="detail-sections" v-if="task">
      <div class="settings-section">
        <div class="panel-header" @click="expandedSections.info = !expandedSections.info">
          <h2 class="panel-title">任务信息</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedSections.info }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedSections.info }">
          <div class="panel-inner">
            <div class="info-list">
              <div class="info-row">
                <span class="info-label">文件名</span>
                <span class="info-value task-name">{{ task.name }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">文件大小</span>
                <span class="info-value">{{ formatSize(task.size) }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">线程数</span>
                <span class="info-value">{{ task.threads }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">保存路径</span>
                <span class="info-value">{{ task.savePath }}</span>
              </div>
              <div class="info-row">
                <span class="info-label">创建时间</span>
                <span class="info-value">{{ task.createTime }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="panel-header" @click="expandedSections.progress = !expandedSections.progress">
          <h2 class="panel-title">下载进度</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedSections.progress }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedSections.progress }">
          <div class="panel-inner">
            <div class="progress-content">
              <div class="progress-header">
                <span class="progress-percent">{{ progressPercent }}%</span>
              </div>
              <div class="progress-bar large">
                <div class="progress-bar-fill" :style="{ width: progressPercent + '%' }"></div>
              </div>
              <div class="progress-stats">
                <div class="stat-item">
                  <span class="stat-label">已下载</span>
                  <span class="stat-value">{{ formatSize(task.downloaded) }} / {{ formatSize(task.size) }}</span>
                </div>
                <div class="stat-item">
                  <span class="stat-label">当前速度</span>
                  <span class="stat-value">{{ formatSpeed(task.speed) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-section" v-if="task.threadProgress.length > 0">
        <div class="panel-header" @click="expandedSections.threads = !expandedSections.threads">
          <h2 class="panel-title">分片详情</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedSections.threads }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedSections.threads }">
          <div class="panel-inner">
            <div class="threads-table-wrapper">
              <table class="threads-table">
                <thead>
                  <tr>
                    <th>分片</th>
                    <th>状态</th>
                    <th class="desktop-only">进度</th>
                    <th class="desktop-only">速度</th>
                    <th class="desktop-only">连接</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="thread in task.threadProgress" :key="thread.id">
                    <td class="thread-id">{{ thread.id }}</td>
                    <td>
                      <span class="tag" :class="getThreadStatusClass(thread.status)">
                        {{ getThreadStatusText(thread.status) }}
                      </span>
                    </td>
                    <td class="desktop-only">
                      <div class="thread-progress">
                        <div class="progress-bar">
                          <div class="progress-bar-fill" :style="{ width: thread.progress + '%' }"></div>
                        </div>
                        <span class="thread-progress-text">{{ thread.progress }}%</span>
                      </div>
                    </td>
                    <td class="desktop-only thread-speed">{{ thread.status === 'downloading' ? formatSpeed(thread.speed) : '---' }}</td>
                    <td class="desktop-only thread-address">{{ thread.address || '---' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="actions-bar mobile-only" v-if="task">
      <button class="btn btn-secondary" @click="handlePause" v-if="task.status === 'downloading'">暂停</button>
      <button class="btn btn-primary" @click="handleStart" v-else-if="task.status !== 'completed'">继续</button>
      <button class="btn btn-danger" @click="handleDelete">删除</button>
    </div>

    <div class="actions-card card desktop-only" v-if="task">
      <button class="btn btn-secondary" @click="handlePause" v-if="task.status === 'downloading'">暂停任务</button>
      <button class="btn btn-primary" @click="handleStart" v-else-if="task.status !== 'completed'">继续任务</button>
      <button class="btn btn-danger" @click="handleDelete">删除任务</button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDownloadStore } from '../stores/download'

const route = useRoute()
const router = useRouter()
const store = useDownloadStore()

const expandedSections = reactive({
  info: true,
  progress: true,
  threads: false
})

const task = computed(() => {
  return store.getTaskById(route.params.id)
})

const goBack = () => {
  router.back()
}

const progressPercent = computed(() => {
  if (!task.value || task.value.size === 0) return 0
  return Math.round((task.value.downloaded / task.value.size) * 100)
})

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let size = bytes
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024
    i++
  }
  return size.toFixed(1) + ' ' + units[i]
}

const formatSpeed = (bytes) => {
  if (bytes === 0) return '0 B/s'
  const units = ['B/s', 'KB/s', 'MB/s', 'GB/s']
  let i = 0
  let speed = bytes
  while (speed >= 1024 && i < units.length - 1) {
    speed /= 1024
    i++
  }
  return speed.toFixed(1) + ' ' + units[i]
}

const getThreadStatusClass = (status) => {
  const classMap = {
    completed: 'tag-success',
    downloading: 'tag-normal',
    waiting: 'tag-warning',
    connecting: 'tag-warning',
    failed: 'tag-error'
  }
  return classMap[status] || 'tag-normal'
}

const getThreadStatusText = (status) => {
  const textMap = {
    completed: '完成',
    downloading: '下载中',
    waiting: '等待',
    connecting: '连接中',
    failed: '失败'
  }
  return textMap[status] || status
}

const handleStart = () => {
  if (task.value) {
    store.updateTaskStatus(task.value.id, 'downloading')
  }
}

const handlePause = () => {
  if (task.value) {
    store.updateTaskStatus(task.value.id, 'paused')
  }
}

const handleDelete = () => {
  if (task.value) {
    store.removeTask(task.value.id)
    router.push('/downloading')
  }
}
</script>

<style scoped>
.task-detail {
  max-width: 800px;
}

.detail-header {
  display: flex;
  align-items: center;
  margin-bottom: var(--space-lg);
}

.header-back {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  color: var(--text-secondary);
  cursor: pointer;
  transition: color 0.15s ease;
}

.header-back:hover {
  color: var(--text-primary);
}

.detail-sections {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  margin-bottom: var(--space-lg);
}

.settings-section {
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-lg);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.panel-header:hover {
  background-color: var(--bg-secondary);
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.panel-arrow {
  color: var(--text-secondary);
  transition: transform 0.3s ease;
}

.panel-arrow.expanded {
  transform: rotate(180deg);
}

.panel-content {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.3s ease;
}

.panel-content > .panel-inner {
  overflow: hidden;
}

.panel-content.expanded {
  grid-template-rows: 1fr;
}

.panel-content {
  padding: 0 var(--space-lg);
}

.panel-content.expanded {
  padding-top: var(--space-sm);
  padding-bottom: var(--space-lg);
}

.info-list {
  display: flex;
  flex-direction: column;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: var(--space-sm) 0;
  border-bottom: 1px solid var(--border-color);
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 14px;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.info-value {
  font-size: 14px;
  color: var(--text-primary);
  text-align: right;
  word-break: break-all;
}

.task-name {
  max-width: 60%;
  font-weight: 500;
}

.progress-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.progress-header {
  display: flex;
  justify-content: flex-end;
}

.progress-percent {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
}

.progress-bar.large {
  height: 8px;
}

.progress-stats {
  display: flex;
  justify-content: space-between;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.stat-label {
  font-size: 12px;
  color: var(--text-placeholder);
}

.stat-value {
  font-size: 14px;
  color: var(--text-primary);
}

.threads-table-wrapper {
  overflow-x: auto;
}

.threads-table {
  width: 100%;
  border-collapse: collapse;
}

.threads-table th,
.threads-table td {
  padding: var(--space-sm) var(--space-md);
  text-align: left;
  border-bottom: 1px solid var(--border-color);
}

.threads-table th {
  background-color: var(--bg-secondary);
  color: var(--text-secondary);
  font-weight: 500;
  font-size: 12px;
  text-transform: uppercase;
}

.thread-id {
  font-family: var(--font-mono);
  font-weight: 500;
}

.thread-progress {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.thread-progress .progress-bar {
  width: 80px;
}

.thread-progress-text {
  font-size: 12px;
  color: var(--text-secondary);
  min-width: 40px;
}

.thread-speed,
.thread-address {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-secondary);
}

.actions-card {
  padding: var(--space-lg);
  display: flex;
  gap: var(--space-md);
}

.actions-bar {
  position: fixed;
  bottom: calc(var(--space-md));
  left: var(--space-md);
  right: var(--space-md);
  display: flex;
  gap: var(--space-md);
  padding: var(--space-md);
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.actions-bar .btn {
  flex: 1;
}

@media (max-width: 767px) {
  .panel-header {
    padding: var(--space-md);
  }

  .threads-table th:nth-child(3),
  .threads-table td:nth-child(3),
  .threads-table th:nth-child(4),
  .threads-table td:nth-child(4),
  .threads-table th:nth-child(5),
  .threads-table td:nth-child(5) {
    display: none;
  }
}
</style>
