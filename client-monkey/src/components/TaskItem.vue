<template>
  <div class="task-item" :class="{ selected: isSelected }" @click="handleClick">
    <div class="task-checkbox desktop-only">
      <input type="checkbox" class="checkbox" :checked="isSelected" @change="toggleSelect" />
    </div>
    <div class="task-info">
      <div class="task-main">
        <span class="task-name">{{ task.name }}</span>
        <div class="task-right">
          <span class="tag" :class="statusTagClass">{{ statusText }}</span>
          <button class="btn-icon btn-sm more-btn" @click.stop="showMenu">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="6" r="1.5" fill="currentColor"/>
              <circle cx="12" cy="12" r="1.5" fill="currentColor"/>
              <circle cx="12" cy="18" r="1.5" fill="currentColor"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="task-progress">
        <div class="progress-bar">
          <div class="progress-bar-fill" :style="{ width: progressPercent + '%' }"></div>
        </div>
      </div>
      <div class="task-meta desktop-only">
        <span class="task-speed" v-if="task.status === 'downloading'">{{ formatSpeed(task.speed) }}</span>
        <span class="task-threads" v-if="task.threads > 0">{{ activeThreads }}/{{ task.threads }} 线程</span>
        <span class="task-percent">{{ progressPercent }}%</span>
      </div>
    </div>
    <div class="task-mobile-info mobile-only">
      <span class="task-percent-mobile">{{ progressPercent }}%</span>
    </div>
    <ContextMenu
      v-if="menuVisible"
      :x="menuX"
      :y="menuY"
      :task="task"
      @close="menuVisible = false"
      @action="handleAction"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import ContextMenu from './ContextMenu.vue'

const props = defineProps({
  task: {
    type: Object,
    required: true
  },
  isSelected: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['select', 'action'])

const menuVisible = ref(false)
const menuX = ref(0)
const menuY = ref(0)

const progressPercent = computed(() => {
  if (props.task.size === 0) return 0
  return Math.round((props.task.downloaded / props.task.size) * 100)
})

const activeThreads = computed(() => {
  if (!props.task.threadProgress) return 0
  return props.task.threadProgress.filter(t => t.status === 'downloading').length
})

const statusText = computed(() => {
  const statusMap = {
    pending: '待下载',
    downloading: '下载中',
    paused: '已暂停',
    completed: '已完成',
    failed: '失败'
  }
  return statusMap[props.task.status] || props.task.status
})

const statusTagClass = computed(() => {
  const classMap = {
    pending: 'tag-warning',
    downloading: 'tag-normal',
    paused: 'tag-warning',
    completed: 'tag-success',
    failed: 'tag-error'
  }
  return classMap[props.task.status] || 'tag-normal'
})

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

const toggleSelect = (e) => {
  e.stopPropagation()
  emit('select', props.task.id)
}

const handleClick = () => {
  emit('action', 'detail', props.task)
}

const showMenu = (e) => {
  e.stopPropagation()
  menuX.value = e.clientX
  menuY.value = e.clientY
  menuVisible.value = true
}

const handleAction = (action, task) => {
  menuVisible.value = false
  emit('action', action, task)
}
</script>

<style scoped>
.task-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-lg);
  border-bottom: 1px solid var(--border-color);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.task-item:hover {
  background-color: var(--bg-secondary);
}

.task-item.selected {
  background-color: #F8F8F8;
}

.task-checkbox {
  flex-shrink: 0;
}

.task-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.task-main {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.task-name {
  flex: 1;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.task-right {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-shrink: 0;
}

.more-btn {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.more-btn:hover {
  color: var(--text-primary);
}

.task-progress {
  width: 100%;
}

.task-meta {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
  font-size: 12px;
  color: var(--text-secondary);
}

.task-speed {
  min-width: 70px;
}

.task-threads {
  min-width: 80px;
}

.task-percent {
  min-width: 40px;
  text-align: right;
}

.task-mobile-info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.task-percent-mobile {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

@media (max-width: 767px) {
  .task-item {
    padding: var(--space-md);
  }
}
</style>
