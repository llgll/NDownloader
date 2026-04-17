<template>
  <div class="app-wrapper">
    <!-- 左侧深色侧边栏 -->
    <aside class="sidebar">
      <!-- Logo -->
      <div class="sidebar-header">
        <span class="logo-text">NDownloader</span>
      </div>

      <!-- 下载分类 -->
      <div class="nav-section">
        <div class="section-title">下载</div>
        <nav class="nav-menu">
          <div
            class="nav-item"
            :class="{ active: activeStatus === 'active' }"
            @click="setStatus('active')"
          >
            <n-icon size="16"><DownloadOutline /></n-icon>
            <span class="nav-text">下载中</span>
            <n-badge
              v-if="activeTaskCount > 0"
              :value="activeTaskCount"
              class="nav-badge"
            />
          </div>
          <div
            class="nav-item"
            :class="{ active: activeStatus === 'completed' }"
            @click="setStatus('completed')"
          >
            <n-icon size="16"><CheckmarkDoneOutline /></n-icon>
            <span class="nav-text">已完成</span>
          </div>
        </nav>
      </div>

      <!-- 其他菜单 -->
      <div class="nav-section">
        <div class="section-title">其他</div>
        <nav class="nav-menu">
          <div
            class="nav-item"
            :class="{ active: route.name === 'Settings' && activeMenu === 'basic' }"
            @click="goToSettings('basic')"
          >
            <n-icon size="16"><SettingsOutline /></n-icon>
            <span class="nav-text">系统设置</span>
          </div>
          <div
            class="nav-item"
            :class="{ active: route.name === 'Logs' }"
            @click="router.push('/logs')"
          >
            <n-icon size="16"><DocumentTextOutline /></n-icon>
            <span class="nav-text">系统日志</span>
          </div>
        </nav>
      </div>
    </aside>

    <!-- 右侧主内容区 -->
    <div class="main-wrapper">
      <!-- 内容区域 -->
      <main class="content-area">
        <router-view />
      </main>

      <!-- 底部状态栏 -->
      <footer class="status-bar">
        <div class="status-left">
          <n-icon size="14"><ListOutline /></n-icon>
          <span class="status-text">NDownloader</span>
        </div>
        <div class="status-right">
          <span class="speed-item">
            <n-icon size="14" :color="'var(--color-primary)'"><ArrowDownOutline /></n-icon>
            {{ formatSpeed(downloadSpeed) }}
          </span>
          <span class="speed-item">
            <n-icon size="14" :color="'var(--color-success)'"><ArrowUpOutline /></n-icon>
            0 B/s
          </span>
        </div>
      </footer>
    </div>
  </div>

</template>

<script setup>
import { ref, computed, provide, onUnmounted, readonly } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  DownloadOutline,
  TimeOutline,
  CheckmarkDoneOutline,
  SettingsOutline,
  DocumentTextOutline,
  ArrowDownOutline,
  ArrowUpOutline,
  ListOutline
} from '@vicons/ionicons5'
import { useTasksStore } from '../stores/tasks'

const route = useRoute()
const router = useRouter()
const tasksStore = useTasksStore()

// 状态
const activeStatus = ref('active')
const activeMenu = ref('basic')

// 提供给子组件
provide('activeStatus', readonly(activeStatus))
provide('setActiveStatus', (status) => {
  activeStatus.value = status
})

// 计算下载速度
const downloadSpeed = computed(() => {
  return tasksStore.tasks
    .filter(t => t.status === 'downloading')
    .reduce((sum, t) => sum + (t.speed || 0), 0)
})

// 下载中任务数（包含待下载、下载中、已暂停、失败）
const activeTaskCount = computed(() => {
  return tasksStore.tasks.filter(t => 
    t.status === 'waiting' || t.status === 'downloading' || t.status === 'paused' || t.status === 'failed'
  ).length
})

// 格式化速度
const formatSpeed = (bytesPerSecond) => {
  if (!bytesPerSecond || bytesPerSecond === 0) return '0 B/s'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytesPerSecond) / Math.log(k))
  return parseFloat((bytesPerSecond / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i] + '/s'
}

// 设置状态
const setStatus = (status) => {
  activeStatus.value = status
  router.push('/tasks')
}

// 跳转到设置
const goToSettings = (menu) => {
  activeMenu.value = menu
  router.push('/settings')
}

// 页面卸载时断开所有 SSE 连接
onUnmounted(() => {
  tasksStore.disconnectAllSSE()
})
</script>

<style scoped>
.app-wrapper {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: var(--toolbar-bg);
}

/* 左侧深色侧边栏 */
.sidebar {
  width: var(--sidebar-width);
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: var(--spacing-sml);
  border-bottom: 1px solid var(--sidebar-border);
}

.logo-text {
  font-size: var(--font-size-2xl);
  font-weight: 500;
  color: var(--sidebar-text-active);
  letter-spacing: 0.5px;
  line-height: 34px;
  padding: var(--sidebar-item-padding);
}

.nav-section {
  padding: var(--sidebar-section-padding);
}

.section-title {
  padding: var(--spacing-sm) var(--spacing-xl);
  font-size: var(--font-size-xs);
  color: var(--sidebar-section-title);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.nav-menu {
  display: flex;
  flex-direction: column;
}

.nav-item {
  display: flex;
  align-items: center;
  padding: var(--sidebar-item-padding);
  color: var(--sidebar-text);
  cursor: pointer;
  transition: all var(--transition-normal);
  position: relative;
  font-size: var(--font-size-lg);
}

.nav-item:hover {
  color: var(--sidebar-text-active);
  background: rgba(255, 255, 255, 0.05);
}

.nav-item.active {
  color: var(--sidebar-text-active);
  background: var(--sidebar-bg-dark);
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--sidebar-active-indicator);
}

.nav-text {
  margin-left: var(--spacing-sm);
  flex: 1;
}

.nav-badge {
  margin-left: auto;
}

/* 右侧主内容区 */
.main-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 顶部工具栏 - 使用公共样式 */
.toolbar {
  composes: toolbar from '../styles/common.css';
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

/* 内容区域 - 使用公共样式 */
.content-area {
  composes: content-area from '../styles/common.css';
}

/* 底部状态栏 - 使用公共样式 */
.status-bar {
  composes: status-bar from '../styles/common.css';
}

.status-left,
.status-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.status-text {
  color: var(--toolbar-text);
}

.speed-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-family: 'Consolas', monospace;
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .sidebar {
    width: 60px;
  }

  .logo-text {
    font-size: var(--font-size-sm);
    padding: var(--spacing-xs);
    text-align: center;
  }

  .section-title {
    display: none;
  }

  .nav-text {
    display: none;
  }

  .nav-item {
    justify-content: center;
    padding: var(--spacing-md);
  }

  .nav-item.active::before {
    width: 2px;
  }

  .nav-badge {
    position: absolute;
    top: var(--spacing-xs);
    right: var(--spacing-xs);
  }

  .toolbar {
    padding: var(--spacing-sml) var(--spacing-sm);
  }

  .toolbar-right {
    display: none;
  }
}

@media screen and (max-width: 480px) {
  .sidebar {
    width: 50px;
    display: none;
  }

  .nav-item {
    padding: var(--spacing-sm);
  }

  .toolbar-left .n-button {
    padding: 0 var(--spacing-sm);
  }

  .toolbar-left .n-divider {
    display: none;
  }
}
</style>
