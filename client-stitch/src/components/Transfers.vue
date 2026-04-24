<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import {
  Pause,
  Play,
  X,
  Trash2,
  MoreVertical,
  Download,
  Clock,
  AlertCircle,
  FileVideo,
  Database,
  FileArchive,
  ArrowDown,
  ArrowUp,
  Cpu,
  Zap,
  Globe,
  Plus,
  FileText,
  RotateCcw,
  Copy,
  Link
} from 'lucide-vue-next';

const props = defineProps(['tasks', 'initialFilter']);

const emit = defineEmits(['viewDetails', 'open-new-task', 'pauseTask', 'resumeTask', 'restartTask', 'deleteTask', 'deleteTaskAndFile']);

const filter = ref(props.initialFilter || 'all');

// 监听 initialFilter 变化，更新 filter
watch(() => props.initialFilter, (newFilter) => {
  if (newFilter !== undefined && newFilter !== null) {
    filter.value = newFilter;
  }
});

// 根据状态过滤任务
const filteredTasks = computed(() => {
  if (!props.tasks || props.tasks.length === 0) return [];

  if (filter.value === 'all') {
    return props.tasks;
  }

  if (filter.value === 'downloading') {
    return props.tasks.filter(task => task.status === 'downloading' || task.status === 'paused');
  }

  if (filter.value === 'failed') {
    return props.tasks.filter(task => task.status === 'failed' || task.status === 'fetchFailed');
  }

  return props.tasks.filter(task => task.status === filter.value);
});

// 右键菜单状态
const contextMenu = ref({
  show: false,
  x: 0,
  y: 0,
  task: null
});

// 显示右键菜单
const showContextMenu = (event, task) => {
  event.preventDefault();
  event.stopPropagation();
  contextMenu.value = {
    show: true,
    x: event.clientX,
    y: event.clientY,
    task: task
  };
};

// 隐藏右键菜单
const hideContextMenu = () => {
  contextMenu.value.show = false;
};

// 复制链接到剪贴板
const copyLink = async (url) => {
  try {
    await navigator.clipboard.writeText(url);
    hideContextMenu();
  } catch (err) {
    console.error('复制失败:', err);
  }
};

// 点击外部关闭菜单
const handleClickOutside = (event) => {
  if (contextMenu.value.show) {
    hideContextMenu();
  }
};

onMounted(() => {
  document.addEventListener('click', handleClickOutside);
});

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside);
});

// 格式化文件大小
const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
};

// 格式化速度
const formatSpeed = (bytesPerSecond) => {
  if (!bytesPerSecond || bytesPerSecond === 0) return '0 B/s';
  return formatSize(bytesPerSecond) + '/s';
};

// 计算剩余时间（倒计时）
const calculateETA = (task) => {
  if (!task || task.status !== 'downloading') return '--';
  
  const remainingBytes = task.totalSize - task.downloadedSize;
  const speed = task.speed || 0;
  
  if (speed <= 0 || remainingBytes <= 0) return '--';
  
  const seconds = Math.ceil(remainingBytes / speed);
  
  if (seconds < 60) {
    return `${seconds}s`;
  } else if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  }
};

// 获取文件图标
const getFileIcon = (filename) => {
  if (!filename) return FileVideo;
  const ext = filename.split('.').pop()?.toLowerCase();
  const iconMap = {
    'zip': FileArchive,
    'rar': FileArchive,
    '7z': FileArchive,
    'tar': FileArchive,
    'gz': FileArchive,
    'pkg': Database,
    'deb': Database,
    'rpm': Database,
    'dmg': FileVideo,
    'iso': FileVideo
  };
  return iconMap[ext] || FileVideo;
};

const getStatusColor = (status) => {
  switch (status) {
    case 'downloading': return 'text-green-600';
    case 'waiting': return 'text-secondary';
    case 'failed': return 'text-error';
    case 'paused': return 'text-secondary';
    default: return 'text-secondary';
  }
};
</script>

<template>
  <div class="space-y-6">

    <!-- Filter Navigation Section -->
    <div>
      <nav class="flex gap-4 border-b border-outline-variant/30 overflow-x-auto no-scrollbar scroll-smooth">
        <button 
          v-for="f in ['全部', '下载中', '等待中', '已完成','失败']" 
          :key="f"
          @click="filter = f === '全部' ? 'all' : f === '下载中' ? 'downloading' : f === '等待中' ? 'waiting' : f === '已完成' ? 'completed' : 'failed'"
          :class="[
            'pb-2 px-1 text-label-caps whitespace-nowrap transition-all border-b-2 font-bold tracking-widest',
            (filter === 'all' && f === '全部') || 
            (filter === 'downloading' && f === '下载中') ||
            (filter === 'completed' && f === '已完成') ||
            (filter === 'waiting' && f === '等待中') || 
            (filter === 'failed' && f === '失败') ? 'border-primary text-primary' : 'border-transparent text-secondary'
          ]"
        >
          {{ f }}
        </button>
      </nav>
    </div>

    <!-- Task List -->
    <div class="grid grid-cols-1 gap-3">
      <div
        v-for="task in filteredTasks"
        :key="task.id"
        @click="$emit('viewDetails', task)"
        @contextmenu="showContextMenu($event, task)"
        class="bg-white border border-outline-variant/30 p-4 rounded-lg hover:border-primary/40 transition-all cursor-pointer group animate-fade-in"
      >
        <div class="flex justify-between items-start mb-3">
          <div class="flex gap-4 items-center overflow-hidden">
            <div class="hidden md:block w-10 h-10 bg-surface-container-low border border-outline-variant/20 rounded shrink-0 relative">
              <component :is="getFileIcon(task.filename)" class="w-5 h-5 text-secondary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div class="min-w-0">
              <h3 class="text-body-lg font-bold text-primary truncate">{{ task.filename }}</h3>
              <div class="flex items-center gap-2 mt-1 hidden md:flex font-data-mono text-[11px] text-secondary">
                <span class="flex items-center gap-1 opacity-70"><Download class="w-3 h-3" /> {{ task.savePath || '/Downloads' }}</span>
                <span v-if="task.hashValue" class="w-1 h-1 bg-outline-variant rounded-full opacity-30"></span>
                <span v-if="task.hashValue" class="opacity-70">{{ task.hashType?.toUpperCase() }} 待校验</span>
              </div>
              <div class="flex items-center gap-2 mt-1 md:hidden font-data-mono text-data-mono text-secondary">
                <span>{{ formatSize(task.downloadedSize) }} / {{ formatSize(task.totalSize) }}</span>
                <span v-if="task.hashValue" class="w-1 h-1 bg-outline-variant rounded-full"></span>
                <span v-if="task.hashValue" class="opacity-70">{{ task.hashType?.toUpperCase() }}</span>
              </div>
            </div>
          </div>
          <div class="flex items-center gap-1">
            <!-- PC端 任务操作项-->
            <div class="hidden md:flex items-center gap-2">
              <template v-if="task.status === 'downloading'">
                <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[12px] whitespace-nowrap">下载中</span>
                <button class="p-1 hover:bg-surface-container rounded shrink-0 flex items-center justify-center" @click.stop="$emit('pauseTask', task)">
                  <Pause class="w-5 h-5" />
                </button>
              </template>
              <template v-else-if="task.status === 'paused'">
                <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[12px] whitespace-nowrap">已暂停</span>
                <button class="p-1 hover:bg-surface-container rounded shrink-0 flex items-center justify-center" @click.stop="$emit('resumeTask', task)">
                  <Play class="w-5 h-5" />
                </button>
              </template>
              <template v-else-if="task.status === 'waiting'">
                <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[12px] whitespace-nowrap"><Clock class="w-3 h-3" /> 队列等待中</span>
                <button class="p-1 hover:bg-surface-container rounded shrink-0 flex items-center justify-center" @click.stop="$emit('resumeTask', task)">
                  <Play class="w-5 h-5" />
                </button>
              </template>
              <template v-else-if="task.status === 'fetchFailed'">
                <span class="flex items-center gap-1 text-error shrink-0 font-black text-[12px] uppercase tracking-widest whitespace-nowrap"><AlertCircle class="w-3 h-3" /> 获取文件信息失败</span>
                <button class="p-1 hover:bg-surface-container rounded shrink-0 flex items-center justify-center" @click.stop="$emit('restartTask', task)">
                  <RotateCcw class="w-5 h-5" />
                </button>
              </template>
              <template v-else-if="task.status === 'failed'">
                <span class="flex items-center gap-1 text-error shrink-0 font-black text-[12px] uppercase tracking-widest whitespace-nowrap"><AlertCircle class="w-3 h-3" /> {{ task.error || '下载失败' }}</span>
                <button class="p-1 hover:bg-surface-container rounded shrink-0 flex items-center justify-center" @click.stop="$emit('restartTask', task)">
                  <RotateCcw class="w-5 h-5" />
                </button>
              </template>
              <template v-else-if="task.status === 'completed'">
                <span class="flex items-center gap-1 text-green-600 shrink-0 font-black text-[12px] uppercase tracking-widest whitespace-nowrap">已完成</span>
              </template>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div
              class="h-full transition-all duration-500"
              :class="task.status === 'failed' ? 'bg-error' : task.status === 'fetchFailed' ? 'bg-warning' : task.status === 'waiting' ? 'bg-outline-variant/30' : 'bg-green-600'"
              :style="{ width: (task.progress || 0) + '%' }"
            ></div>
          </div>

          <div class="flex justify-between items-center text-data-mono text-secondary">
            <div class="flex gap-4 md:gap-6">
              <span class="hidden md:inline shrink-0 opacity-70">{{ formatSize(task.downloadedSize) }} / {{ formatSize(task.totalSize) }}</span>
              <span class="font-bold shrink-0">{{ (task.progress || 0).toFixed(1) }}%</span>
            </div>

            <div class="flex gap-4 md:gap-6 items-center">
              <span class="flex items-center gap-1 shrink-0"><Zap class="w-3 h-3 text-green-600" /> {{ formatSpeed(task.speed) }}</span>
              <span class="flex items-center gap-1 shrink-0"><Clock class="w-3 h-3 text-green-600" /> {{ calculateETA(task) }}</span>
             

              <!-- 移动端 任务操作项-->
              <div class="flex md:hidden items-center gap-2">
                <template v-if="task.status === 'downloading'">
                  <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[10px]">下载中</span>
                  <div class="flex gap-1" @click.stop="">
                    <button class="p-1 hover:bg-surface-container rounded" @click.stop="$emit('pauseTask', task)"><Pause class="w-4 h-4" /></button>
                  </div>
                </template>
                <template v-else-if="task.status === 'paused'">
                  <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[10px]">已暂停</span>
                  <div class="flex gap-1" @click.stop="">
                    <button class="p-1 hover:bg-surface-container rounded" @click.stop="$emit('resumeTask', task)"><Play class="w-4 h-4" /></button>
                  </div>
                </template>
                <template v-else-if="task.status === 'waiting'">
                  <span class="flex items-center gap-1 shrink-0 uppercase tracking-widest font-black text-[10px]"><Clock class="w-3 h-3" /> 队列等待中</span>
                  <div class="flex gap-1" @click.stop="">
                    <button class="p-1 hover:bg-surface-container rounded" @click.stop="$emit('resumeTask', task)"><Play class="w-4 h-4" /></button>
                  </div>
                </template>
                <template v-else-if="task.status === 'fetchFailed'">
                  <span class="flex items-center gap-1 text-error shrink-0 font-black text-[10px] uppercase tracking-widest"><AlertCircle class="w-3 h-3" /> 获取文件信息失败</span>
                  <div class="flex gap-1" @click.stop="">
                    <button class="p-1 hover:bg-surface-container rounded" @click.stop="$emit('restartTask', task)"><RotateCcw class="w-4 h-4" /></button>
                  </div>
                </template>
                <template v-else-if="task.status === 'failed'">
                  <span class="flex items-center gap-1 text-error shrink-0 font-black text-[10px] uppercase tracking-widest"><AlertCircle class="w-3 h-3" /> {{ task.error || '下载失败' }}</span>
                  <div class="flex gap-1" @click.stop="">
                    <button class="p-1 hover:bg-surface-container rounded" @click.stop="$emit('restartTask', task)"><RotateCcw class="w-4 h-4" /></button>
                  </div>
                </template>
                <template v-else-if="task.status === 'completed'">
                  <span class="flex items-center gap-1 text-green-600 shrink-0 font-black text-[10px] uppercase tracking-widest">已完成</span>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- Context Menu -->
    <div
      v-if="contextMenu.show"
      class="fixed bg-white border border-outline-variant/30 rounded-lg shadow-xl z-50 py-1 min-w-[180px]"
      :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
      @click.stop
    >
      <button
        @click="$emit('viewDetails', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-primary hover:bg-surface-container-low flex items-center gap-2 transition-colors"
      >
        <FileText class="w-4 h-4" />
        任务详情
      </button>
      <div class="border-t border-outline-variant/20 my-1"></div>
      <button
        v-if="contextMenu.task?.status === 'downloading'"
        @click="$emit('pauseTask', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-primary hover:bg-surface-container-low flex items-center gap-2 transition-colors"
      >
        <Pause class="w-4 h-4" />
        暂停任务
      </button>
      <button
        v-if="contextMenu.task?.status === 'paused' || contextMenu.task?.status === 'waiting' || contextMenu.task?.status === 'failed'"
        @click="$emit('resumeTask', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-primary hover:bg-surface-container-low flex items-center gap-2 transition-colors"
      >
        <Play class="w-4 h-4" />
        继续任务
      </button>
      <button
        @click="$emit('restartTask', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-primary hover:bg-surface-container-low flex items-center gap-2 transition-colors"
      >
        <RotateCcw class="w-4 h-4" />
        重新开始
      </button>
      <div class="border-t border-outline-variant/20 my-1"></div>
      <button
        @click="$emit('deleteTask', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-error hover:bg-error-container/20 flex items-center gap-2 transition-colors"
      >
        <Trash2 class="w-4 h-4" />
        删除任务
      </button>
      <button
        @click="$emit('deleteTaskAndFile', contextMenu.task); hideContextMenu()"
        class="w-full px-4 py-2 text-left text-sm text-error hover:bg-error-container/20 flex items-center gap-2 transition-colors"
      >
        <Trash2 class="w-4 h-4" />
        删除任务及文件
      </button>
      <div class="border-t border-outline-variant/20 my-1"></div>
      <button
        @click="copyLink(contextMenu.task?.url)"
        class="w-full px-4 py-2 text-left text-sm text-primary hover:bg-surface-container-low flex items-center gap-2 transition-colors"
      >
        <Link class="w-4 h-4" />
        复制链接
      </button>
    </div>

    <!-- Mobile FAB for Clearing -->
    <button
      @click="$emit('open-new-task')"
      class="md:hidden fixed bottom-20 right-6 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-transform">
      <Plus class="w-6 h-6" />
    </button>
  </div>
</template>
