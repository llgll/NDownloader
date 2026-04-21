<template>
  <div class="tasks-page">
    <!-- Toolbar 直接内联 -->
    <header class="toolbar">
      <div class="toolbar-left">
        <div class="toolbar-logo">
          <n-icon size="24" class="logo-icon"><CloudDownloadOutline /></n-icon>
          <span class="logo-text">NDownloader</span>
        </div>
        <n-divider vertical class="logo-divider" />
        <div class="pc-container toolbar-left-container">
          <n-button strong secondary round class="btn-primary" @click="showAddTask">
            <template #icon>
              <n-icon size="18"><AddOutline /></n-icon>
            </template>
            新建
          </n-button>
          <n-divider vertical />
          <n-button
            strong
            secondary
            round
            :disabled="selectedTasks.length === 0"
            :loading="loadingResume"
            @click="handleResume"
          >
            <template #icon>
              <n-icon><PlayOutline /></n-icon>
            </template>
            开始
          </n-button>
          <n-button
            strong
            secondary
            round
            :disabled="selectedTasks.length === 0"
            :loading="loadingPause"
            @click="handlePause"
          >
            <template #icon>
              <n-icon><PauseOutline /></n-icon>
            </template>
            暂停
          </n-button>
          <n-button
            strong
            secondary
            round
            :disabled="selectedTasks.length === 0"
            :loading="loadingDelete"
            @click="handleDelete"
          >
            <template #icon>
              <n-icon><TrashOutline /></n-icon>
            </template>
            删除
          </n-button>
          <n-divider vertical />
          <n-button strong secondary round :loading="loadingRefresh" @click="refreshData">
            <template #icon>
              <n-icon><RefreshOutline /></n-icon>
            </template>
            刷新
          </n-button>
        </div>
      </div>
      <div class="toolbar-right">
        <div class="pc-container">
          <n-input
            v-model:value="searchKeyword"
            placeholder="搜索"
            size="medium"
            clearable
            style="width: 160px"
          >
            <template #suffix>
              <n-icon size="14"><SearchOutline /></n-icon>
            </template>
          </n-input>
        </div>
        <div class="mobile-container">
          <!-- 设置按钮 -->
          <n-button strong quaternary circle @click="$router.push('/settings')">
            <template #icon>
              <n-icon size="28"><SettingsOutline /></n-icon>
            </template>
            
          </n-button>
          <!-- 新建按钮-->
          <n-button strong quaternary circle @click="showAddTask">
            <template #icon>
              <n-icon size="32"><AddCircleOutline /></n-icon>
            </template>
          </n-button>
        </div>

      </div>
    </header>

    <div class="task-body">
      <!-- 移动端筛选按钮 - 始终显示 -->
      <div class="mobile-filter-buttons mobile-container">
        <n-button
          strong
          secondary
          round
          :class="{ 'filter-btn-active': currentFilter === 'all' }"
          @click="setFilter('all')"
        >
          全部
        </n-button>
        <n-button
          strong
          secondary
          round
          :class="{ 'filter-btn-active': currentFilter === 'downloading' }"
          @click="setFilter('downloading')"
        >
          下载中
        </n-button>
        <n-button
          strong
          secondary
          round
          :class="{ 'filter-btn-active': currentFilter === 'completed' }"
          @click="setFilter('completed')"
        >
          已完成
        </n-button>
      </div>

      <!-- 有任务时显示表格 -->
      <template v-if="filteredTasks.length > 0">
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-name">文件名</th>
                <th class="col-size">大小</th>
                <th class="col-progress">进度</th>
                <th class="col-status">状态</th>
                <th class="col-remaining">剩余时间</th>
                <th class="col-speed">下载速度</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="task in filteredTasks"
                :key="task.id"
                :class="{ selected: selectedTasks.includes(task.id), [task.status]: true }"
                @click="toggleSelect(task.id)"
                @contextmenu.prevent="handleContextMenu($event, task)"
              >
                <td class="col-name">
                  <div class="file-info">
                    <n-icon
                      size="18"
                      class="file-icon"
                      :style="{ color: getStatusColor(task.status) }"
                    >
                      <DocumentOutline v-if="task.status !== 'completed'" />
                      <CheckmarkCircleOutline v-else />
                    </n-icon>
                    <span class="filename-text" :title="task.filename">{{ task.filename }}</span>
                  </div>
                </td>
                <td class="col-size text-secondary ">{{ formatSize(task.totalSize) }}</td>
                <td class="col-progress ">
                  <div class="progress-wrapper">
                    <div class="progress-bar">
                      <div
                        class="progress-fill"
                        :style="{ width: task.progress + '%' }"
                        :class="task.status"
                      ></div>
                    </div>
                    <span class="progress-text text-muted">{{ task.progress.toFixed(1) }}%</span>
                  </div>
                </td>
                <td class="col-status">
                  <n-tag :type="getStatusType(task.status)" size="small">
                    {{ getStatusText(task.status) }}
                  </n-tag>
                </td>
                <td class="col-remaining text-secondary ">
                  <span v-if="task.status === 'downloading' && task.speed > 0">
                    {{ formatTimeRemaining((task.totalSize - task.downloadedSize) / task.speed) }}
                  </span>
                  <span v-else-if="task.status === 'completed'">-</span>
                  <span v-else>-</span>
                </td>
                <td class="col-speed text-secondary font-mono ">
                  <span v-if="task.status === 'downloading'">{{ formatSpeed(task.speed) }}</span>
                  <span v-else-if="task.status === 'completed'">-</span>
                  <span v-else>-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- 空状态 -->
      <template v-else>
        <div class="empty-state">
          <div class="empty-content">
            <n-icon size="48" depth="3" color="#ccc">
              <DownloadOutline v-if="activeStatus === 'active'" />
              <CheckmarkDoneOutline v-else />
            </n-icon>
            <p class="empty-text">{{ getEmptyText() }}</p>
          </div>
        </div>
      </template>

    </div>

    <!-- 右键菜单 -->
    <n-dropdown
      :show="contextMenu.show"
      :options="contextMenuOptions"
      :x="contextMenu.x"
      :y="contextMenu.y"
      placement="bottom-start"
      @clickoutside="hideContextMenu"
      @select="handleMenuSelect"
    />

    <!-- 新建任务弹窗 -->
    <AddTaskModal v-model:show="showAddModal" @success="handleAddSuccess" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h, watch, inject } from 'vue'
import { useMessage, useDialog } from 'naive-ui'
import {
  DocumentOutline,
  CheckmarkCircleOutline,
  DownloadOutline,
  TimeOutline,
  CheckmarkDoneOutline,
  PlayOutline,
  PauseOutline,
  TrashOutline,
  LinkOutline,
  RefreshOutline,
  InformationCircleOutline,
  AddOutline,
  SearchOutline,
  SettingsOutline,
  AddCircleOutline,
  CloudDownloadOutline
} from '@vicons/ionicons5'
import { useRouter } from 'vue-router'
import { useTasksStore } from '../stores/tasks'
import AddTaskModal from '../components/AddTaskModal.vue'

const tasksStore = useTasksStore()
const message = useMessage()
const dialog = useDialog()
const router = useRouter()

// 注入来自 Layout 的状态
const activeStatus = inject('activeStatus', ref('active'))
const setActiveStatus = inject('setActiveStatus', () => {})

// 本地状态
const selectedTasks = ref([])
const searchKeyword = ref('')
const showAddModal = ref(false)

// 设置筛选状态
const setFilter = (filter) => {
  if (filter === 'all') {
    setActiveStatus('all')
  } else if (filter === 'downloading') {
    setActiveStatus('active')
  } else if (filter === 'completed') {
    setActiveStatus('completed')
  }
}

// 当前筛选状态（用于移动端按钮显示）
const currentFilter = computed(() => {
  if (activeStatus.value === 'all') return 'all'
  if (activeStatus.value === 'active') return 'downloading'
  if (activeStatus.value === 'completed') return 'completed'
  return 'all'
})

// 按钮 loading 状态
const loadingResume = ref(false)
const loadingPause = ref(false)
const loadingDelete = ref(false)
const loadingRefresh = ref(false)

// 右键菜单状态
const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  task: null
})

// 当前右键选中的任务
const currentTask = computed(() => contextMenu.value.task)

// 右键菜单选项
const contextMenuOptions = computed(() => {
  const task = currentTask.value
  if (!task) return []

  const options = []

  // 详情选项（放在第一位）
  options.push({
    key: 'detail',
    label: '任务详情',
    icon: () => h('n-icon', null, { default: () => h(InformationCircleOutline) })
  })

  options.push({ type: 'divider', key: 'd0' })

  // 根据状态显示开始/暂停/继续
  if (task.status === 'downloading') {
    options.push({
      key: 'pause',
      label: '暂停任务',
      icon: () => h('n-icon', null, { default: () => h(PauseOutline) })
    })
  } else if (task.status === 'paused' || task.status === 'failed') {
    options.push({
      key: 'resume',
      label: '继续任务',
      icon: () => h('n-icon', null, { default: () => h(PlayOutline) })
    })
  } else if (task.status === 'waiting') {
    options.push({
      key: 'start',
      label: '开始任务',
      icon: () => h('n-icon', null, { default: () => h(PlayOutline) })
    })
  }

  // 重新开始（已完成或失败的任务）
  if (task.status === 'completed' || task.status === 'failed') {
    options.push({
      key: 'restart',
      label: '重新开始',
      icon: () => h('n-icon', null, { default: () => h(RefreshOutline) })
    })
  }

  // 分隔线
  if (options.length > 0) {
    options.push({ type: 'divider', key: 'd1' })
  }

  // 删除任务
  options.push({
    key: 'delete',
    label: '删除任务',
    icon: () => h('n-icon', null, { default: () => h(TrashOutline) })
  })

  options.push({
    key: 'deleteFile',
    label: '删除任务及文件',
    icon: () => h('n-icon', null, { default: () => h(TrashOutline) })
  })

  // 分隔线
  options.push({ type: 'divider', key: 'd2' })

  // 复制链接
  options.push({
    key: 'copyLink',
    label: '复制链接',
    icon: () => h('n-icon', null, { default: () => h(LinkOutline) })
  })

  return options
})

// 过滤后的任务
const filteredTasks = computed(() => {
  let tasks = tasksStore.tasks

  // 按状态筛选
  if (activeStatus.value === 'active') {
    // 下载中：包含待下载(waiting)、下载中(downloading)、已暂停(paused)、失败(failed)
    tasks = tasks.filter(t => t.status === 'waiting' || t.status === 'downloading' || t.status === 'paused' || t.status === 'failed')
  } else if (activeStatus.value === 'completed') {
    // 已完成：只包含已完成的任务
    tasks = tasks.filter(t => t.status === 'completed')
  }

  // 按关键词搜索
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    tasks = tasks.filter(t => t.filename.toLowerCase().includes(keyword))
  }

  return tasks
})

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
    waiting: 'var(--color-info)',
    downloading: 'var(--color-primary)',
    paused: 'var(--color-warning)',
    completed: 'var(--color-success)',
    failed: 'var(--color-error)'
  }
  return colors[status] || 'var(--color-info)'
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

// 获取状态类型（用于 n-tag）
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

// 获取空状态文本
const getEmptyText = () => {
  const texts = {
    active: '没有下载中的任务',
    completed: '没有已完成的任务'
  }
  return texts[activeStatus.value] || '暂无任务'
}

// 切换选中
const toggleSelect = (id) => {
  const index = selectedTasks.value.indexOf(id)
  if (index > -1) {
    selectedTasks.value.splice(index, 1)
  } else {
    selectedTasks.value.push(id)
  }
}

// 显示右键菜单
const handleContextMenu = (e, task) => {
  e.preventDefault()
  contextMenu.value = {
    show: true,
    x: e.clientX,
    y: e.clientY,
    task: task
  }
}

// 隐藏右键菜单
const hideContextMenu = () => {
  contextMenu.value.show = false
}

// 处理菜单选择
const handleMenuSelect = async (key) => {
  const task = currentTask.value
  if (!task) return

  hideContextMenu()

  try {
    switch (key) {
      case 'detail':
        router.push(`/task/${task.id}`)
        break
      case 'start':
      case 'resume':
        await tasksStore.resume(task.id)
        message.success('任务已开始')
        break
      case 'pause':
        await tasksStore.pause(task.id)
        message.success('任务已暂停')
        break
      case 'restart':
        // 删除旧任务并创建新任务（传入 fileInfo 避免重新获取文件信息）
        await tasksStore.remove(task.id, false)
        await tasksStore.addTask({
          url: task.url,
          filename: task.filename,
          savePath: task.savePath,
          fileInfo: {
            filename: task.filename,
            totalSize: task.totalSize,
            supportsRange: true
          }
        })
        message.success('任务已重新开始')
        break
      case 'delete':
        await tasksStore.remove(task.id, false)
        message.success('任务已删除')
        break
      case 'deleteFile':
        await tasksStore.remove(task.id, true)
        message.success('任务及文件已删除')
        break
      case 'copyLink':
        await navigator.clipboard.writeText(task.url)
        message.success('链接已复制到剪贴板')
        break
    }
  } catch (error) {
    message.error('操作失败: ' + error.message)
  }
}

onMounted(() => {
  tasksStore.fetchTasks().then(() => {
    // 为所有下载中/等待中的任务建立 SSE 连接
    tasksStore.connectAllDownloadingSSE()
  })
})

// 监听任务列表变化，为新任务建立 SSE 连接
watch(() => tasksStore.tasks, (newTasks, oldTasks) => {
  if (!oldTasks) return
  newTasks.forEach(task => {
    // 为下载中、等待中、已暂停的任务建立 SSE 连接
    if (task.status === 'downloading' || task.status === 'waiting' || task.status === 'paused') {
      // 新任务或之前未连接的任务
      const oldTask = oldTasks.find(t => t.id === task.id)
      if (!oldTask || (oldTask.status !== 'downloading' && oldTask.status !== 'waiting' && oldTask.status !== 'paused')) {
        tasksStore.connectSSE(task.id)
      }
    }
  })
}, { deep: true })

// Toolbar 事件处理
const showAddTask = () => {
  showAddModal.value = true
}

const handleResume = async () => {
  loadingResume.value = true
  try {
    await Promise.all(selectedTasks.value.map(id => tasksStore.resume(id)))
    message.success('任务已开始')
  } finally {
    loadingResume.value = false
  }
}

const handlePause = async () => {
  loadingPause.value = true
  try {
    await Promise.all(selectedTasks.value.map(id => tasksStore.pause(id)))
    message.success('任务已暂停')
  } finally {
    loadingPause.value = false
  }
}

const handleDelete = () => {
  const count = selectedTasks.value.length
  dialog.warning({
    title: '确认删除',
    content: `确定要删除选中的 ${count} 个任务吗？`,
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
      loadingDelete.value = true
      try {
        await Promise.all(selectedTasks.value.map(id => tasksStore.remove(id)))
        selectedTasks.value = []
        message.success('任务已删除')
      } finally {
        loadingDelete.value = false
      }
    }
  })
}

const refreshData = async () => {
  loadingRefresh.value = true
  try {
    await tasksStore.fetchTasks()
  } finally {
    loadingRefresh.value = false
  }
}

const handleSearch = (keyword) => {
  searchKeyword.value = keyword
}

const handleAddSuccess = () => {
  tasksStore.fetchTasks()
}
</script>

<style scoped>
.tasks-page {
  height: 100%;
  background: var(--toolbar-bg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Toolbar 样式 */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sml) var(--spacing-lg);
  background: var(--toolbar-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.toolbar-logo {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 0 var(--spacing-sm);
}

.logo-icon {
  color: var(--color-primary);
}

.logo-text {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--content-text);
  letter-spacing: 0.5px;
}

.logo-divider {
  margin: 0 var(--spacing-md);
}

.toolbar-left-container {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.toolbar-left-container .n-button {
  font-weight: 600;
}

.toolbar-left-container .n-button.btn-primary {
  background-color: #000;
  color: #fff;
}

.toolbar-left-container .n-button.btn-primary :deep(.n-icon) {
  color: #fff !important;
  font-size: 18px !important;
  opacity: 1 !important;
  stroke-width: 48px !important;
}

.toolbar-right {
  justify-content: flex-end;
  flex: 1;
}

.task-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: var(--content-bg);
  border-top-left-radius: var(--spacing-mdl);
  border-top-right-radius: var(--spacing-mdl);
  overflow: hidden;
}

/* 移动端筛选按钮 */
.mobile-filter-buttons {
  display: none;
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--border-color);
  gap: var(--spacing-sm);
  justify-content: space-between;
}

.mobile-filter-buttons .n-button {
  flex: 1;
}

.filter-btn {
  flex: 1;
  padding: var(--spacing-sm) var(--spacing-md);
  border: none;
  border-radius: var(--border-radius-sm);
  background-color: #e0e0e0;
  color: #333;
  font-size: var(--font-size-md);
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: var(--spacing-md);
}

.filter-btn.active {
  background-color: #000;
  color: #fff;
  font-weight: 600;
}

.filter-btn:active {
  opacity: 0.8;
}

/* Naive UI Button 选中样式 */
.mobile-filter-buttons .n-button.filter-btn-active {
  background-color: #000;
  color: #fff;
}

/* 表格包装器 - 只有这里有滚动条 */
.table-wrapper, .mobile-table-wrapper{
  flex: 1;
  overflow: auto;
  background: var(--content-bg);
}

/* 表格列宽 */
.col-name {
  width: 40%;
}

.col-size {
  width: 150px;
}

.col-progress {
  width: 200px;
}

.col-remaining {
  width: 120px;
}

.col-speed {
  width: 120px;
}

.col-status {
  width: 80px;
}
.col-operate {
  width: 5%;
}

/* 文件信息 */
.file-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.file-icon {
  flex-shrink: 0;
}

.filename-text {
  composes: text-ellipsis from '../styles/common.css';
  color: var(--content-text);
}

/* 进度条包装 */
.progress-wrapper {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.progress-text {
  font-size: var(--font-size-xs);
  min-width: 40px;
  text-align: right;
}
.mobile-toolbar{
    display: none;
}

.empty-state {
  background: var(--content-bg);
}
 .toolbar-right{
  gap: var(--spacing-lg);
 }


/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .toolbar {
    padding: var(--spacing-sml);
  }

  .toolbar-logo,
  .logo-divider {
    display: none;
  }

  .mobile-toolbar {
    display: flex;
    gap: var(--spacing-md);
    align-items: center;
  }

  .mobile-filter-buttons {
    display: flex;
  }


  .col-remaining,
  .col-speed {
    display: none;
  }

  .col-name {
    width: 50%;
  }

  .col-size {
    width: 80px;
  }

  .col-progress {
    width: 120px;
  }

  .col-status {
    width: 70px;
  }


}

@media screen and (max-width: 480px) {
  .toolbar-left .n-button {
    padding: 0 var(--spacing-sm);
  }

  .toolbar-left .n-divider {
    display: none;
  }

  .col-size {
    display: none;
  }

  .col-name {
    width: 60%;
  }

  .col-progress {
    width: 100px;
  }


}
</style>
