<template>
  <div class="page-container">
    <div class="page-header mobile-only" style="display: none;">
      <h1 class="page-title">已完成</h1>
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
          <button class="dropdown-item" @click="handleBatchAction('openDir')">打开目录</button>
          <button class="dropdown-item danger" @click="handleBatchAction('delete')">删除</button>
        </div>
      </div>
    </div>

    <div class="filter-bar">
      <div class="filter-left desktop-only">
        <label class="checkbox-label">
          <input type="checkbox" class="checkbox" v-model="selectAll" @change="toggleSelectAll" />
          <span>全选</span>
        </label>
        <span class="selected-count" v-if="selectedTasks.length > 0">已选择 {{ selectedTasks.length }} 项</span>
      </div>
      <div class="filter-right desktop-only">
        <span class="completed-count">共 {{ completedTasks.length }} 个文件</span>
      </div>
    </div>

    <div class="task-list card" v-if="completedTasks.length > 0">
      <TaskItem
        v-for="task in completedTasks"
        :key="task.id"
        :task="task"
        :is-selected="selectedTasks.includes(task.id)"
        @select="toggleSelect"
        @action="handleAction"
      />
    </div>
    <div class="empty-state" v-else>
      <svg class="empty-state-icon" width="48" height="48" viewBox="0 0 24 24" fill="none">
        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <p class="empty-state-text">暂无已完成任务</p>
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
const showBatchMenu = ref(false)

const completedTasks = computed(() => store.completedTasks)

const selectAll = computed({
  get: () => completedTasks.value.length > 0 && selectedTasks.value.length === completedTasks.value.length,
  set: () => {}
})

const toggleSelectAll = () => {
  if (selectedTasks.value.length === completedTasks.value.length) {
    selectedTasks.value = []
  } else {
    selectedTasks.value = completedTasks.value.map(t => t.id)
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
    case 'open':
      console.log('Open file:', task.savePath)
      break
    case 'openDir':
      console.log('Open directory:', task.savePath)
      break
    case 'delete':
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
</script>

<style scoped>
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

.selected-count,
.completed-count {
  font-size: 12px;
  color: var(--text-placeholder);
}

.task-list {
  overflow: hidden;
}
</style>
