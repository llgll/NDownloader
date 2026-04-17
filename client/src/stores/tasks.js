import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getTasks, createTask, startTask, pauseTask, resumeTask, deleteTask } from '../api/tasks'

export const useTasksStore = defineStore('tasks', () => {
  // 状态
  const tasks = ref([])
  const loading = ref(false)
  const filterStatus = ref('all')
  const sseConnections = ref(new Map()) // 存储 SSE 连接

  // 计算属性
  const filteredTasks = computed(() => {
    if (filterStatus.value === 'all') return tasks.value
    return tasks.value.filter(task => task.status === filterStatus.value)
  })

  const taskStats = computed(() => {
    const stats = {
      total: tasks.value.length,
      downloading: 0,
      waiting: 0,
      paused: 0,
      completed: 0,
      failed: 0
    }

    tasks.value.forEach(task => {
      if (stats[task.status] !== undefined) {
        stats[task.status]++
      }
    })

    return stats
  })

  // 方法
  const fetchTasks = async () => {
    loading.value = true
    try {
      const res = await getTasks()
      tasks.value = res.data
    } catch (error) {
      console.error('获取任务失败:', error)
    } finally {
      loading.value = false
    }
  }

  const addTask = async (taskData) => {
    const res = await createTask(taskData)
    tasks.value.unshift(res.data)
    return res.data
  }

  const start = async (id) => {
    await startTask(id)
    await fetchTasks()
  }

  const pause = async (id) => {
    await pauseTask(id)
    await fetchTasks()
  }

  const resume = async (id) => {
    await resumeTask(id)
    await fetchTasks()
  }

  const remove = async (id, deleteFile = false) => {
    await deleteTask(id, deleteFile)
    tasks.value = tasks.value.filter(t => t.id !== id)
  }

  const removeRecord = async (id) => {
    // 仅移除记录，不删除文件
    await deleteTask(id, false)
    tasks.value = tasks.value.filter(t => t.id !== id)
  }

  const setFilter = (status) => {
    filterStatus.value = status
  }

  const updateTaskProgress = (id, progress) => {
    const task = tasks.value.find(t => t.id === id)
    if (task) {
      Object.assign(task, progress)
    }
  }

  // 连接 SSE 实时推送
  const connectSSE = (id) => {
    // 如果已有连接，先断开
    if (sseConnections.value.has(id)) {
      sseConnections.value.get(id).close()
    }

    const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'
    const eventSource = new EventSource(`${baseURL}/tasks/${id}/progress`)

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        updateTaskProgress(id, data)
      } catch (error) {
        console.error('SSE 数据解析失败:', error)
      }
    }

    eventSource.onerror = (error) => {
      console.error(`SSE 连接错误，任务 ${id}:`, error)
      // 如果任务已完成或失败，关闭连接
      const task = tasks.value.find(t => t.id === id)
      if (task && (task.status === 'completed' || task.status === 'failed')) {
        disconnectSSE(id)
      }
    }

    sseConnections.value.set(id, eventSource)
    console.log(`[SSE] 已连接任务 ${id}`)
  }

  // 断开 SSE 连接
  const disconnectSSE = (id) => {
    const connection = sseConnections.value.get(id)
    if (connection) {
      connection.close()
      sseConnections.value.delete(id)
      console.log(`[SSE] 已断开任务 ${id}`)
    }
  }

  // 断开所有 SSE 连接
  const disconnectAllSSE = () => {
    sseConnections.value.forEach((connection, id) => {
      connection.close()
      console.log(`[SSE] 已断开任务 ${id}`)
    })
    sseConnections.value.clear()
  }

  // 为所有下载中/等待中/已暂停的任务建立 SSE 连接
  const connectAllDownloadingSSE = () => {
    tasks.value.forEach(task => {
      if (task.status === 'downloading' || task.status === 'waiting' || task.status === 'paused') {
        connectSSE(task.id)
      }
    })
  }

  return {
    tasks,
    loading,
    filterStatus,
    filteredTasks,
    taskStats,
    fetchTasks,
    addTask,
    start,
    pause,
    resume,
    remove,
    removeRecord,
    setFilter,
    updateTaskProgress,
    connectSSE,
    disconnectSSE,
    disconnectAllSSE,
    connectAllDownloadingSSE
  }
})
