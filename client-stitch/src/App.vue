<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import Transfers from './components/Transfers.vue';
import TaskDetails from './components/TaskDetails.vue';
import Logs from './components/Logs.vue';
import Settings from './components/Settings.vue';
import Sidebar from './components/Sidebar.vue';
import BottomNav from './components/BottomNav.vue';
import TopAppBar from './components/TopAppBar.vue';
import AddNewTask from './components/AddNewTask.vue';
import { taskApi } from './api/index.js';

const currentPage = ref('transfers');
const selectedTask = ref(null);
const tasks = ref([]);
const sseConnections = ref(new Map());
const taskFilter = ref('all'); // 任务列表过滤器

// 加载任务列表
const loadTasks = async () => {
  try {
    const data = await taskApi.getTasks();
    tasks.value = data;
  } catch (error) {
    console.error('加载任务列表失败:', error);
  }
};

// 创建新任务
const handleNewTask = async (taskData) => {
  try {
    const task = await taskApi.createTask({
      url: taskData.url,
      filename: taskData.filename,
      savePath: taskData.directory,
      hashValue: taskData.hashValue,
      hashType: taskData.hashType,
      proxy: taskData.useProxy ? { enabled: true } : null
    });
    
    // 添加到任务列表
    tasks.value.unshift(task);
    
    // 连接 SSE 监听进度
    connectTaskProgress(task.id);
    
    currentPage.value = 'transfers';
  } catch (error) {
    console.error('创建任务失败:', error);
    alert('创建任务失败: ' + error.message);
  }
};

// 连接任务进度 SSE
const connectTaskProgress = (taskId) => {
  // 如果已存在连接，先关闭
  if (sseConnections.value.has(taskId)) {
    sseConnections.value.get(taskId)();
    sseConnections.value.delete(taskId);
  }

  const closeConnection = taskApi.connectProgress(
    taskId,
    (data) => {
      // 更新任务进度
      const index = tasks.value.findIndex(t => t.id === taskId);
      if (index !== -1) {
        tasks.value[index] = { ...tasks.value[index], ...data };
      }
      
      // 如果当前正在查看该任务详情，也更新选中任务
      if (selectedTask.value?.id === taskId) {
        selectedTask.value = { ...selectedTask.value, ...data };
      }
    },
    (error) => {
      console.error(`任务 ${taskId} SSE 连接错误:`, error);
    }
  );

  sseConnections.value.set(taskId, closeConnection);
};

// 查看任务详情
const viewDetails = (task) => {
  selectedTask.value = task;
  currentPage.value = 'details';
};

// 返回
const goBack = () => {
  currentPage.value = 'transfers';
  selectedTask.value = null;
};

// 页面导航
const navigate = (page, filter = null) => {
  currentPage.value = page;
  if (page !== 'details' && page !== 'newTask') selectedTask.value = null;
  
  // 设置任务过滤器（如果提供了 filter 则使用，否则重置为 'all'）
  taskFilter.value = filter || 'all';
};

// 暂停任务
const pauseTask = async (task) => {
  try {
    await taskApi.pauseTask(task.id);
    // 本地更新状态
    const index = tasks.value.findIndex(t => t.id === task.id);
    if (index !== -1) {
      tasks.value[index].status = 'paused';
    }
    // 如果当前正在查看该任务详情，也更新选中任务
    if (selectedTask.value?.id === task.id) {
      selectedTask.value = { ...selectedTask.value, status: 'paused' };
    }
  } catch (error) {
    console.error('暂停任务失败:', error);
  }
};

// 继续任务
const resumeTask = async (task) => {
  try {
    await taskApi.resumeTask(task.id);
    // 本地更新状态
    const index = tasks.value.findIndex(t => t.id === task.id);
    if (index !== -1) {
      tasks.value[index].status = 'downloading';
    }
    // 如果当前正在查看该任务详情，也更新选中任务
    if (selectedTask.value?.id === task.id) {
      selectedTask.value = { ...selectedTask.value, status: 'downloading' };
    }
    // 连接 SSE 监听进度
    connectTaskProgress(task.id);
  } catch (error) {
    console.error('继续任务失败:', error);
  }
};

// 重新开始任务
const restartTask = async (task) => {
  try {
    const updatedTask = await taskApi.restartTask(task.id);
    // 更新任务列表
    const index = tasks.value.findIndex(t => t.id === task.id);
    if (index !== -1) {
      tasks.value[index] = updatedTask;
    }
    // 连接 SSE 监听进度
    connectTaskProgress(task.id);
  } catch (error) {
    console.error('重新开始任务失败:', error);
  }
};

// 删除任务
const deleteTask = async (task) => {
  try {
    await taskApi.deleteTask(task.id, false);
    // 关闭 SSE 连接
    if (sseConnections.value.has(task.id)) {
      sseConnections.value.get(task.id)();
      sseConnections.value.delete(task.id);
    }
    // 从列表中移除
    tasks.value = tasks.value.filter(t => t.id !== task.id);
  } catch (error) {
    console.error('删除任务失败:', error);
  }
};

// 删除任务及文件
const deleteTaskAndFile = async (task) => {
  try {
    await taskApi.deleteTask(task.id, true);
    // 关闭 SSE 连接
    if (sseConnections.value.has(task.id)) {
      sseConnections.value.get(task.id)();
      sseConnections.value.delete(task.id);
    }
    // 从列表中移除
    tasks.value = tasks.value.filter(t => t.id !== task.id);
  } catch (error) {
    console.error('删除任务及文件失败:', error);
  }
};

// 组件挂载时加载任务
onMounted(() => {
  loadTasks();
  
  // 为所有进行中的任务连接 SSE
  tasks.value.forEach(task => {
    if (task.status === 'downloading') {
      connectTaskProgress(task.id);
    }
  });
});

// 组件卸载时关闭所有 SSE 连接
onUnmounted(() => {
  sseConnections.value.forEach(closeConnection => closeConnection());
  sseConnections.value.clear();
});
</script>

<template>
  <div class="min-h-screen bg-background flex flex-col md:flex-row">
    <!-- Desktop Sidebar -->
    <Sidebar :current-page="currentPage" @navigate="navigate" class="hidden md:flex" />

    <!-- Desktop Modal Triggered by state? No, let's use the same logic for simplicity in App.vue -->
    <div v-if="currentPage === 'newTask'" class="hidden md:flex fixed inset-0 z-[100] items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/50" @click="goBack"></div>
      <AddNewTask class="relative animate-dropdown rounded-none" :is-modal="true" @close="goBack" @submit="handleNewTask" />
    </div>

    <div class="flex-1 flex flex-col min-h-screen relative md:ml-0">
      <!-- Top App Bar - Hide on mobile if newTask is active -->
      <TopAppBar 
        v-if="currentPage !== 'newTask'"
        :current-page="currentPage" 
        :selected-task="selectedTask" 
        @back="goBack" 
        @navigate="navigate"
        @open-new-task="navigate('newTask')"
      />

      <!-- Main Content -->
      <main class="flex-1 pb-20 md:pb-8 overflow-x-hidden flex flex-col">
        <div :class="['flex-1', currentPage !== 'newTask' ? 'max-w-7xl mx-auto p-4 md:p-8 w-full' : 'w-full h-full md:h-auto animate-slide-up bg-white z-40']">
          <Transfers 
            v-if="currentPage === 'transfers'" 
            :tasks="tasks"
            :initial-filter="taskFilter"
            @view-details="viewDetails" 
            @open-new-task="navigate('newTask')"
            @pause-task="pauseTask"
            @resume-task="resumeTask"
            @restart-task="restartTask"
            @delete-task="deleteTask"
            @delete-task-and-file="deleteTaskAndFile"
          />
          <TaskDetails v-else-if="currentPage === 'details'" :task="selectedTask" @pause-task="pauseTask" @resume-task="resumeTask" @restart-task="restartTask" @delete-task="deleteTask" />
          <Logs v-else-if="currentPage === 'logs'" />
          <Settings v-else-if="currentPage === 'settings'" />
          <AddNewTask v-else-if="currentPage === 'newTask'" class="md:hidden flex-1" @close="goBack" @submit="handleNewTask" />
        </div>
      </main>

      <!-- Mobile Bottom Nav -->
      <BottomNav :current-page="currentPage" :current-filter="taskFilter" @navigate="navigate" class="md:hidden" />
    </div>
  </div>
</template>

<style>
/* Global animations */
@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

@keyframes dropdown {
  from { opacity: 0; transform: translateY(-30px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slide-up {
  animation: slideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.animate-dropdown {
  animation: dropdown 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
</style>

<style>
/* Global styles already in index.css */
</style>
