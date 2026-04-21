<template>
  <div class="page-container">
    <div class="page-header mobile-only" style="display: none;">
      <h1 class="page-title">下载中</h1>
    </div>
    <div class="page-header desktop-only">
      <div class="dropdown">
        <button class="btn btn-secondary btn-sm" @click="showBatchMenu = !showBatchMenu">
          批量操作
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <div v-if="showBatchMenu" class="dropdown-menu">
          <button class="dropdown-item" @click="handleBatchAction('start')">继续任务</button>
          <button class="dropdown-item" @click="handleBatchAction('pause')">暂停任务</button>
          <button class="dropdown-item danger" @click="handleBatchAction('delete')">删除任务</button>
        </div>
      </div>
    </div>

    <div class="status-tabs mobile-only">
      <button
        class="status-tab"
        :class="{ active: statusFilter === 'downloading' }"
        @click="setFilter('downloading')"
      >下载中</button>
      <button
        class="status-tab"
        :class="{ active: statusFilter === 'completed' }"
        @click="setFilter('completed')"
      >已完成</button>
      <button
        class="status-tab"
        :class="{ active: statusFilter === 'all' }"
        @click="setFilter('all')"
      >全部</button>
    </div>

    <div class="filter-bar">
      <div class="filter-left desktop-only">
        <label class="checkbox-label">
          <input type="checkbox" class="checkbox" v-model="selectAll" @change="toggleSelectAll" />
          <span>全选</span>
        </label>
        <span class="selected-count" v-if="selectedTasks.length > 0">已选择 {{ selectedTasks.length }} 项</span>
      </div>
      <div class="filter-right">
        <select class="select status-filter" v-model="statusFilter" @change="filterTasks">
          <option value="all">全部</option>
          <option value="pending">待下载</option>
          <option value="downloading">下载中</option>
          <option value="paused">已暂停</option>
          <option value="failed">失败</option>
        </select>
        <div class="mobile-batch-actions mobile-only">
          <button class="btn btn-secondary btn-sm" @click="handleBatchAction('pause')" :disabled="selectedTasks.length === 0">暂停</button>
          <button class="btn btn-secondary btn-sm" @click="handleBatchAction('delete')" :disabled="selectedTasks.length === 0">删除</button>
        </div>
      </div>
    </div>

    <div class="task-list card" v-if="filteredTasks.length > 0">
      <TaskItem
        v-for="task in filteredTasks"
        :key="task.id"
        :task="task"
        :is-selected="selectedTasks.includes(task.id)"
        @select="toggleSelect"
        @action="handleAction"
      />
    </div>
    <div class="empty-state" v-else>
      <svg class="empty-state-icon" width="48" height="48" viewBox="0 0 24 24" fill="none">
        <path d="M12 3v12m0 0l-4-4m4 4l4-4M5 18h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p class="empty-state-text">暂无下载任务</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useDownloadStore } from '../stores/download'
import TaskItem from '../components/TaskItem.vue'

const router = useRouter()
const store = useDownloadStore()

const selectedTasks = ref([])
const statusFilter = ref('all')
const showBatchMenu = ref(false)

const filteredTasks = computed(() => {
  if (statusFilter.value === 'all') {
    return store.downloadingTasks
  }
  if (statusFilter.value === 'completed') {
    return store.completedTasks
  }
  return store.downloadingTasks.filter(t => t.status === statusFilter.value)
})

const setFilter = (filter) => {
  statusFilter.value = filter
  selectedTasks.value = []
}

const selectAll = computed({
  get: () => filteredTasks.value.length > 0 && selectedTasks.value.length === filteredTasks.value.length,
  set: () => {}
})

const toggleSelectAll = () => {
  if (selectedTasks.value.length === filteredTasks.value.length) {
    selectedTasks.value = []
  } else {
    selectedTasks.value = filteredTasks.value.map(t => t.id)
  }
}

const toggleSelect = (taskId) => {
  const index = selectedTasks.value.indexOf(taskId)
  if (index > -1) {
    selectedTasks.value.splice(index, 1)
  } else {
    selectedTasks.value.push(taskId)
  }
}

const handleAction = (action, task) => {
  switch (action) {
    case 'detail':
      router.push(`/task/${task.id}`)
      break
    case 'start':
      store.updateTaskStatus(task.id, 'downloading')
      break
    case 'pause':
      store.updateTaskStatus(task.id, 'paused')
      break
    case 'delete':
      store.removeTask(task.id)
      break
    case 'deleteWithFile':
      store.removeTask(task.id)
      break
    case 'copy':
      navigator.clipboard.writeText(task.url)
      break
  }
}

const handleBatchAction = (action) => {
  showBatchMenu.value = false
  selectedTasks.value.forEach(taskId => {
    const task = store.getTaskById(taskId)
    if (task) {
      handleAction(action, task)
    }
  })
  selectedTasks.value = []
}

const filterTasks = () => {
  selectedTasks.value = []
}
</script>

<style scoped>
.status-tabs {
  display: flex;
  gap: var(--space-sm);
  margin-bottom: var(--space-lg);
  padding: var(--space-xs);
  background-color: var(--bg-secondary);
  border-radius: var(--radius-md);
}

.status-tab {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-sm);
  background-color: transparent;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  transition: all 0.2s ease;
  cursor: pointer;
  border: 1px solid transparent;
}

.status-tab:hover {
  color: var(--text-primary);
  background-color: var(--bg-secondary);
}

.status-tab.active {
  background-color: var(--bg-primary);
  color: var(--text-primary);
  border-color: var(--border-color);
  box-shadow: var(--shadow-sm);
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-lg);
  gap: var(--space-md);
}

.filter-left {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
}

.filter-right {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 14px;
  color: var(--text-secondary);
  cursor: pointer;
}

.selected-count {
  font-size: 12px;
  color: var(--text-placeholder);
}

.status-filter {
  width: 100px;
}

.task-list {
  overflow: hidden;
}

.mobile-batch-actions {
  display: flex;
  gap: var(--space-sm);
}

.mobile-only {
  display: none;
}

@media (max-width: 767px) {
  .filter-bar {
    flex-wrap: wrap;
  }

  .status-filter {
    flex: 1;
  }

  .mobile-only {
    display: flex;
  }
}
</style>
