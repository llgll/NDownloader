import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useDownloadStore = defineStore('download', () => {
  const tasks = ref([
    {
      id: '1',
      name: 'ubuntu-22.04-desktop-amd64.iso',
      url: 'https://releases.ubuntu.com/22.04/ubuntu-22.04-desktop-amd64.iso',
      size: 4700000000,
      downloaded: 2100000000,
      speed: 2500000,
      threads: 10,
      threadProgress: [
        { id: 1, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 2, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 3, status: 'downloading', progress: 78, speed: 520000, address: '192.168.1.5' },
        { id: 4, status: 'downloading', progress: 65, speed: 510000, address: '192.168.1.6' },
        { id: 5, status: 'downloading', progress: 45, speed: 480000, address: '192.168.1.7' },
        { id: 6, status: 'waiting', progress: 0, speed: 0, address: '' },
        { id: 7, status: 'waiting', progress: 0, speed: 0, address: '' },
        { id: 8, status: 'waiting', progress: 0, speed: 0, address: '' },
        { id: 9, status: 'waiting', progress: 0, speed: 0, address: '' },
        { id: 10, status: 'waiting', progress: 0, speed: 0, address: '' }
      ],
      status: 'downloading',
      savePath: '/downloads/iso',
      createTime: '2026-04-21 09:30:15'
    },
    {
      id: '2',
      name: 'deepin-desktop-community-20.6.iso',
      url: 'https://www.deepin.org/download/center/20.6',
      size: 3800000000,
      downloaded: 3800000000,
      speed: 0,
      threads: 8,
      threadProgress: [
        { id: 1, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 2, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 3, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 4, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 5, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 6, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 7, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 8, status: 'completed', progress: 100, speed: 0, address: '' }
      ],
      status: 'completed',
      savePath: '/downloads/iso',
      createTime: '2026-04-20 14:20:00'
    },
    {
      id: '3',
      name: 'fedora-workstation-39.iso',
      url: 'https://download.fedoraproject.org/pub/fedora/linux/releases/39',
      size: 2200000000,
      downloaded: 0,
      speed: 0,
      threads: 5,
      threadProgress: [],
      status: 'pending',
      savePath: '/downloads/iso',
      createTime: '2026-04-21 10:00:00'
    },
    {
      id: '4',
      name: 'debian-12.5.0-amd64-DVD-1.iso',
      url: 'https://cdimage.debian.org/debian-cd/12.5.0/amd64/iso-dvd',
      size: 3700000000,
      downloaded: 1850000000,
      speed: 0,
      threads: 6,
      threadProgress: [
        { id: 1, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 2, status: 'completed', progress: 100, speed: 0, address: '' },
        { id: 3, status: 'failed', progress: 45, speed: 0, address: '192.168.1.8' },
        { id: 4, status: 'failed', progress: 30, speed: 0, address: '192.168.1.9' },
        { id: 5, status: 'waiting', progress: 0, speed: 0, address: '' },
        { id: 6, status: 'waiting', progress: 0, speed: 0, address: '' }
      ],
      status: 'failed',
      savePath: '/downloads/iso',
      createTime: '2026-04-21 08:15:30'
    },
    {
      id: '5',
      name: 'manjaro-kde-23.1.0-240529.iso',
      url: 'https://download.manjaro.org/kde/23.1.0/manjaro-kde-23.1.0-240529.iso',
      size: 3400000000,
      downloaded: 1020000000,
      speed: 1800000,
      threads: 8,
      threadProgress: [],
      status: 'paused',
      savePath: '/downloads/iso',
      createTime: '2026-04-20 22:45:00'
    }
  ])

  const settings = ref({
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

  const logs = ref([
    { id: 1, time: '2026-04-21 10:23:45', type: 'INFO', message: '下载完成: deepin-desktop-community-20.6.iso' },
    { id: 2, time: '2026-04-21 10:20:12', type: 'ERROR', message: '连接失败: fedora-workstation-39.iso - timeout' },
    { id: 3, time: '2026-04-21 10:18:33', type: 'WARN', message: '磁盘空间不足，建议清理临时文件' },
    { id: 4, time: '2026-04-21 10:15:00', type: 'INFO', message: '任务已暂停: manjaro-kde-23.1.0-240529.iso' },
    { id: 5, time: '2026-04-21 10:10:22', type: 'INFO', message: '任务已开始: ubuntu-22.04-desktop-amd64.iso' },
    { id: 6, time: '2026-04-21 09:30:15', type: 'INFO', message: '任务已创建: ubuntu-22.04-desktop-amd64.iso' },
    { id: 7, time: '2026-04-21 09:00:00', type: 'INFO', message: '系统启动，当前下载队列: 3个任务' },
    { id: 8, time: '2026-04-20 23:00:00', type: 'INFO', message: '系统进入休眠模式' }
  ])

  const downloadingTasks = computed(() => {
    return tasks.value.filter(t => t.status !== 'completed')
  })

  const completedTasks = computed(() => {
    return tasks.value.filter(t => t.status === 'completed')
  })

  const getTaskById = (id) => {
    return tasks.value.find(t => t.id === id)
  }

  const updateTaskStatus = (id, status) => {
    const task = tasks.value.find(t => t.id === id)
    if (task) {
      task.status = status
    }
  }

  const removeTask = (id) => {
    const index = tasks.value.findIndex(t => t.id === id)
    if (index > -1) {
      tasks.value.splice(index, 1)
    }
  }

  const addLog = (type, message) => {
    logs.value.unshift({
      id: Date.now(),
      time: new Date().toFormatString(),
      type,
      message
    })
  }

  return {
    tasks,
    settings,
    logs,
    downloadingTasks,
    completedTasks,
    getTaskById,
    updateTaskStatus,
    removeTask,
    addLog
  }
})

Date.prototype.toFormatString = function() {
  const y = this.getFullYear()
  const m = String(this.getMonth() + 1).padStart(2, '0')
  const d = String(this.getDate()).padStart(2, '0')
  const h = String(this.getHours()).padStart(2, '0')
  const i = String(this.getMinutes()).padStart(2, '0')
  const s = String(this.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${d} ${h}:${i}:${s}`
}
