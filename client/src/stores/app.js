import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 状态
  const isDarkMode = ref(false)
  const isCollapsed = ref(false)
  const diskInfo = ref({
    total: 0,
    free: 0,
    used: 0,
    warning: false
  })

  // 计算属性
  const diskUsagePercent = computed(() => {
    if (diskInfo.value.total === 0) return 0
    return ((diskInfo.value.total - diskInfo.value.free) / diskInfo.value.total * 100).toFixed(1)
  })

  // 方法
  const toggleDarkMode = () => {
    isDarkMode.value = !isDarkMode.value
  }

  const toggleSidebar = () => {
    isCollapsed.value = !isCollapsed.value
  }

  const setDiskInfo = (info) => {
    diskInfo.value = info
  }

  return {
    isDarkMode,
    isCollapsed,
    diskInfo,
    diskUsagePercent,
    toggleDarkMode,
    toggleSidebar,
    setDiskInfo
  }
})
