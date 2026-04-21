<template>
  <Teleport to="body">
    <div class="context-menu-overlay" @click="close" @contextmenu.prevent="close">
      <div
        class="context-menu"
        :style="{ left: x + 'px', top: y + 'px' }"
        @click.stop
      >
        <button class="context-menu-item" @click="handleAction('detail')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          任务详情
        </button>
        <div class="context-menu-divider"></div>
        <button
          v-if="task.status === 'pending' || task.status === 'paused'"
          class="context-menu-item"
          @click="handleAction('start')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          {{ task.status === 'pending' ? '开始任务' : '继续任务' }}
        </button>
        <button
          v-if="task.status === 'downloading'"
          class="context-menu-item"
          @click="handleAction('pause')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          暂停任务
        </button>
        <button class="context-menu-item" @click="handleAction('delete')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          删除任务
        </button>
        <button class="context-menu-item danger" @click="handleAction('deleteWithFile')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          删除任务及文件
        </button>
        <div class="context-menu-divider"></div>
        <button class="context-menu-item" @click="handleAction('copy')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          复制链接
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'

const props = defineProps({
  x: {
    type: Number,
    required: true
  },
  y: {
    type: Number,
    required: true
  },
  task: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'action'])

const close = () => {
  emit('close')
}

const handleAction = (action) => {
  emit('action', action, props.task)
}

const handleEsc = (e) => {
  if (e.key === 'Escape') {
    close()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleEsc)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEsc)
})
</script>

<style scoped>
.context-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
}

.context-menu {
  position: fixed;
  min-width: 180px;
  padding: var(--space-xs) 0;
  background-color: var(--bg-primary);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  z-index: 1000;
}

.context-menu-item {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  width: 100%;
  padding: var(--space-sm) var(--space-lg);
  text-align: left;
  color: var(--text-primary);
  font-size: 14px;
  transition: background-color 0.15s ease;
}

.context-menu-item:hover {
  background-color: var(--bg-secondary);
}

.context-menu-item.danger {
  color: var(--error);
}

.context-menu-divider {
  height: 1px;
  background-color: var(--border-color);
  margin: var(--space-xs) 0;
}
</style>
