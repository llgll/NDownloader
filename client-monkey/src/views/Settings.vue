<template>
  <div class="page-container">
    <div class="page-header mobile-only" style="display: none;">
      <h1 class="page-title">系统设置</h1>
    </div>

    <div class="settings-content">
      <div class="settings-section">
        <div class="panel-header" @click="togglePanel('download')">
          <h2 class="panel-title">下载设置</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedPanels.download }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedPanels.download }">
          <div class="panel-inner">
          <div class="settings-form">
            <div class="form-group">
              <label class="form-label">下载线程数</label>
              <div class="form-row">
                <input type="number" class="input form-input" v-model.number="localSettings.threadCount" min="1" max="100" />
                <span class="form-unit">线程</span>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">基础目录</label>
              <input type="text" class="input form-input" v-model="localSettings.basePath" />
            </div>
            <div class="form-group">
              <label class="form-label">限速</label>
              <div class="form-row">
                <input type="number" class="input form-input" v-model.number="localSettings.speedLimit" min="0" />
                <span class="form-unit">KB/s</span>
              </div>
              <p class="form-hint">设置为 0 表示不限速</p>
            </div>
            <div class="form-group">
              <label class="form-checkbox">
                <input type="checkbox" class="checkbox" v-model="localSettings.autoCleanup" />
                <span>自动清理临时文件</span>
              </label>
            </div>
            <div class="form-group" v-if="localSettings.autoCleanup">
              <label class="form-label">清理时间</label>
              <div class="form-row">
                <input type="number" class="input form-input" v-model.number="localSettings.cleanupHours" min="1" />
                <span class="form-unit">小时</span>
              </div>
            </div>
          </div>
          <div class="settings-actions">
            <button class="btn btn-primary" @click="saveSettings">保存设置</button>
          </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="panel-header" @click="togglePanel('proxy')">
          <h2 class="panel-title">代理设置</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedPanels.proxy }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedPanels.proxy }">
          <div class="panel-inner">
          <div class="settings-form">
            <div class="form-group">
              <label class="form-label">代理类型</label>
              <select class="select form-input" v-model="localSettings.proxyType">
                <option value="none">无</option>
                <option value="http">HTTP</option>
                <option value="https">HTTPS</option>
                <option value="socks5">SOCKS5</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">地址</label>
              <input type="text" class="input form-input" v-model="localSettings.proxyAddress" :disabled="localSettings.proxyType === 'none'" />
            </div>
            <div class="form-group">
              <label class="form-label">端口</label>
              <input type="number" class="input form-input" v-model.number="localSettings.proxyPort" :disabled="localSettings.proxyType === 'none'" />
            </div>
            <div class="form-group">
              <label class="form-label">用户名</label>
              <input type="text" class="input form-input" v-model="localSettings.proxyUsername" :disabled="localSettings.proxyType === 'none'" />
            </div>
            <div class="form-group">
              <label class="form-label">密码</label>
              <input type="password" class="input form-input" v-model="localSettings.proxyPassword" :disabled="localSettings.proxyType === 'none'" />
            </div>
          </div>
          <div class="settings-actions">
            <button class="btn btn-primary" @click="saveSettings">保存设置</button>
          </div>
          </div>
        </div>
      </div>

      <div class="settings-section">
        <div class="panel-header" @click="togglePanel('info')">
          <h2 class="panel-title">系统信息</h2>
          <svg class="panel-arrow" :class="{ expanded: expandedPanels.info }" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="panel-content" :class="{ expanded: expandedPanels.info }">
          <div class="panel-inner">
          <div class="info-list">
            <div class="info-item">
              <span class="info-label">应用版本</span>
              <span class="info-value">v1.0.0</span>
            </div>
            <div class="info-item">
              <span class="info-label">内核版本</span>
              <span class="info-value">NDownloader Core 1.0.0</span>
            </div>
            <div class="info-item">
              <span class="info-label">运行时间</span>
              <span class="info-value">3 天 5 小时 23 分钟</span>
            </div>
            <div class="info-item">
              <span class="info-label">总下载量</span>
              <span class="info-value">128.5 GB</span>
            </div>
            <div class="info-item">
              <span class="info-label">磁盘空间</span>
              <span class="info-value">剩余 1.2 TB / 4 TB</span>
            </div>
            <div class="info-item">
              <span class="info-label">网络状态</span>
              <span class="info-value">
                <span class="status-dot status-online"></span>
                已连接
              </span>
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useDownloadStore } from '../stores/download'

const store = useDownloadStore()

const expandedPanels = reactive({
  download: true,
  proxy: false,
  info: false
})

const localSettings = reactive({
  threadCount: 10,
  basePath: '/downloads',
  speedLimit: 0,
  autoCleanup: false,
  cleanupHours: 24,
  proxyType: 'none',
  proxyAddress: '',
  proxyPort: '',
  proxyUsername: '',
  proxyPassword: ''
})

onMounted(() => {
  Object.assign(localSettings, store.settings)
})

const togglePanel = (panel) => {
  expandedPanels[panel] = !expandedPanels[panel]
}

const saveSettings = () => {
  Object.assign(store.settings, localSettings)
  alert('设置已保存')
}
</script>

<style scoped>
.settings-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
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
  transition: transform 0.2s ease;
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

.settings-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.form-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.form-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.form-input {
  max-width: 300px;
}

.form-unit {
  font-size: 14px;
  color: var(--text-secondary);
}

.form-hint {
  font-size: 12px;
  color: var(--text-placeholder);
}

.form-checkbox {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  cursor: pointer;
  font-size: 14px;
}

.settings-actions {
  margin-top: var(--space-xl);
  padding-top: var(--space-lg);
  border-top: 1px solid var(--border-color);
}

.info-list {
  display: flex;
  flex-direction: column;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-md) 0;
  border-bottom: 1px solid var(--border-color);
}

.info-item:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-online {
  background-color: var(--success);
}

@media (max-width: 767px) {
  .form-input {
    max-width: none;
  }
}
</style>
