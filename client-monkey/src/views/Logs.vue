<template>
  <div class="page-container">
    <div class="page-header mobile-only" style="display: none;">
      <h1 class="page-title">系统日志</h1>
    </div>
    <div class="page-header desktop-only">
      <h1 class="page-title">系统日志</h1>
      <button class="btn btn-secondary btn-sm" @click="clearLogs">清空</button>
    </div>

    <div class="log-list card" v-if="logs.length > 0">
      <div class="log-item" v-for="log in logs" :key="log.id">
        <span class="log-time">{{ log.time }}</span>
        <span class="log-type" :class="getTypeClass(log.type)">{{ log.type }}</span>
        <span class="log-message">{{ log.message }}</span>
      </div>
    </div>
    <div class="empty-state" v-else>
      <svg class="empty-state-icon" width="48" height="48" viewBox="0 0 24 24" fill="none">
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p class="empty-state-text">暂无日志记录</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDownloadStore } from '../stores/download'

const store = useDownloadStore()

const logs = computed(() => store.logs)

const getTypeClass = (type) => {
  const classMap = {
    'INFO': 'log-type-info',
    'WARN': 'log-type-warn',
    'ERROR': 'log-type-error'
  }
  return classMap[type] || 'log-type-info'
}

const clearLogs = () => {
  store.logs.splice(0, store.logs.length)
}
</script>

<style scoped>
.log-list {
  overflow: hidden;
}

.log-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  border-bottom: 1px solid var(--border-color);
  font-size: 13px;
}

.log-item:last-child {
  border-bottom: none;
}

.log-time {
  flex-shrink: 0;
  width: 150px;
  color: var(--text-placeholder);
  font-family: var(--font-mono);
}

.log-type {
  flex-shrink: 0;
  width: 60px;
  padding: 2px 6px;
  border-radius: 3px;
  text-align: center;
  font-size: 11px;
  font-weight: 600;
}

.log-type-info {
  background-color: #E0E7FF;
  color: #3730A3;
}

.log-type-warn {
  background-color: #FEF3C7;
  color: #92400E;
}

.log-type-error {
  background-color: #FEE2E2;
  color: #991B1B;
}

.log-message {
  flex: 1;
  color: var(--text-primary);
  word-break: break-all;
}

@media (max-width: 767px) {
  .log-item {
    flex-wrap: wrap;
    gap: var(--space-sm);
  }

  .log-time {
    width: auto;
    font-size: 11px;
  }

  .log-message {
    width: 100%;
    margin-top: var(--space-xs);
  }
}
</style>
