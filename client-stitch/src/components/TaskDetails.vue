<script setup>
import { ref, watch, onMounted, onUnmounted, computed, nextTick } from 'vue';
import {
  ArrowLeft,
  Link as LinkIcon,
  Folder,
  Pause,
  Trash2,
  Copy,
  Bell,
  ArrowUpDown,
  Monitor,
  Activity,
  ShieldCheck,
  Zap,
  Play,
  RotateCcw
} from 'lucide-vue-next';
import { taskApi, connectSSE } from '../api/index.js';

const props = defineProps(['task']);
const emit = defineEmits(['back', 'pauseTask', 'resumeTask', 'restartTask', 'deleteTask']);

const taskDetail = ref(null);
const loading = ref(false);
let closeSSE = null;

// 初始化获取任务详情
const fetchTaskDetail = async () => {
  if (!props.task?.id) return;
  loading.value = true;
  try {
    const data = await taskApi.getTask(props.task.id);
    taskDetail.value = data;
  } catch (error) {
    console.error('获取任务详情失败:', error);
  } finally {
    loading.value = false;
  }
};

// 连接 SSE 实时更新
const startSSE = () => {
  if (!props.task?.id) return;

  // 关闭已有连接
  if (closeSSE) {
    closeSSE();
    closeSSE = null;
  }

  // 使用 API 模块的 connectSSE 函数
  closeSSE = connectSSE(
    `/tasks/${props.task.id}/progress`,
    (data) => {
      // 更新 taskDetail 中的实时数据
      if (taskDetail.value) {
        // 使用 Object.assign 确保响应式更新
        Object.assign(taskDetail.value, {
          progress: data.progress,
          speed: data.speed,
          downloadedSize: data.downloadedSize,
          totalSize: data.totalSize,
          status: data.status
        });
        // 替换 chunks 数组以触发响应式更新
        if (data.chunks && Array.isArray(data.chunks)) {
          // 深拷贝确保响应式追踪
          taskDetail.value.chunks = JSON.parse(JSON.stringify(data.chunks));
        }
        // 强制触发更新
        nextTick(() => {
          const firstSeg = threadSegments.value?.[0];
          console.log('SSE 数据更新:', {
            progress: taskDetail.value?.progress,
            totalSize: taskDetail.value?.totalSize,
            chunksCount: taskDetail.value?.chunks?.length,
            threadSegmentsCount: threadSegments.value?.length,
            firstSegment: firstSeg ? {
              index: firstSeg.index,
              left: firstSeg.left,
              width: firstSeg.width,
              progress: firstSeg.progress,
              start: firstSeg.start,
              end: firstSeg.end
            } : null
          });
        });
      }
    },
    (error) => {
      console.error('SSE 连接错误:', error);
      // 3秒后自动重连
      setTimeout(() => {
        if (props.task?.id) {
          startSSE();
        }
      }, 3000);
    }
  );
};

// 关闭 SSE 连接
const stopSSE = () => {
  if (closeSSE) {
    closeSSE();
    closeSSE = null;
  }
};

// 监听任务ID变化
watch(() => props.task?.id, async (newId, oldId) => {
  if (newId !== oldId) {
    stopSSE();
    await fetchTaskDetail();
    // 只有任务下载中时才连接 SSE
    if (taskDetail.value && taskDetail.value.status === 'downloading') {
      startSSE();
    }
  }
}, { immediate: true });

// 监听 props.task 变化，同步更新 taskDetail 的状态
watch(() => props.task?.status, (newStatus) => {
  if (newStatus && taskDetail.value && taskDetail.value.status !== newStatus) {
    taskDetail.value.status = newStatus;
  }
});

// 监听任务状态变化
watch(() => taskDetail.value?.status, (newStatus, oldStatus) => {
  // 非下载中时断开 SSE
  if (newStatus !== 'downloading') {
    stopSSE();
  }
  // 从非下载中变为下载中时，开启 SSE
  if (newStatus === 'downloading' && oldStatus !== 'downloading') {
    startSSE();
  }
});

// 组件卸载时清理
onUnmounted(() => {
  stopSSE();
});

const formatSize = (bytes) => {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
};

const formatSpeed = (bytesPerSecond) => {
  if (!bytesPerSecond || bytesPerSecond === 0) return '0 B/s';
  return formatSize(bytesPerSecond) + '/s';
};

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

const getFileType = (filename) => {
  if (!filename) return '文件';
  const ext = filename.split('.').pop()?.toLowerCase();
  const typeMap = {
    'iso': 'ISO 镜像文件',
    'zip': '压缩文件',
    'rar': '压缩文件',
    '7z': '压缩文件',
    'tar': '压缩文件',
    'gz': '压缩文件',
    'deb': '安装包',
    'rpm': '安装包',
    'dmg': '安装包',
    'exe': '可执行文件',
    'mp4': '视频文件',
    'mkv': '视频文件',
    'avi': '视频文件',
    'mp3': '音频文件',
    'flac': '音频文件',
    'jpg': '图片文件',
    'png': '图片文件',
    'pdf': '文档'
  };
  return typeMap[ext] || '文件';
};

const activeThreads = computed(() => {
  if (!taskDetail.value?.chunks || !Array.isArray(taskDetail.value.chunks)) return 0;
  return taskDetail.value.chunks.filter(c => c.status === 'downloading').length;
}); 

const totalThreads = computed(() => {
  if (!taskDetail.value?.chunks || !Array.isArray(taskDetail.value.chunks)) return 0;
  return taskDetail.value.chunks.length;
});

const progressPercent = computed(() => {
  if (!taskDetail.value) return 0;
  return taskDetail.value.progress || 0;
});

const dashOffset = computed(() => {
  // 圆周长 = 2 × π × 42 ≈ 263.89
  // 进度 0% = 整圈空白，100% = 整圈绿色
  // dashoffset = 周长 × (1 - 进度百分比)
  const circumference = 2 * Math.PI * 42;
  return circumference * (1 - progressPercent.value / 100);
});

// 根据 chunks 数据计算线程分段图
const threadSegments = computed(() => {
  const chunks = taskDetail.value?.chunks;
  if (!chunks || !Array.isArray(chunks) || chunks.length === 0) {
    return [];
  }

  const totalSize = taskDetail.value.totalSize || 1;

  return chunks.map((chunk) => {
    const startPercent = (chunk.start / totalSize) * 100;
    const endPercent = ((chunk.end + 1) / totalSize) * 100;
    const width = endPercent - startPercent;
    // 计算进度：使用 downloaded / (end - start + 1) * 100
    const chunkSize = chunk.end - chunk.start + 1;
    const downloaded = chunk.downloaded || 0;
    const progress = chunkSize > 0 ? Math.min((downloaded / chunkSize) * 100, 100) : 0;
    return {
      ...chunk,
      left: startPercent,
      width: Math.max(width, 0.5), // 最小宽度确保可见
      progress
    };
  });
});

const totalProgress = computed(() => {
  if (!taskDetail.value) return 0;
  return taskDetail.value.progress || 0;
});

const handleAction = (action) => {
  if (!props.task) return;
  emit(action, props.task);
};
</script>

<template>
  <div class="space-y-8 animate-slide-up">
    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-20">
      <div class="text-secondary">加载中...</div>
    </div>

    <template v-else-if="taskDetail">
      <!-- Mobile Header Extra Info -->
      <div class="md:hidden space-y-4">
        <h1 class="text-h1">{{ taskDetail.filename || task?.filename || '未命名任务' }}</h1>
        <div class="space-y-2">
          <div class="flex items-center gap-2 text-secondary">
            <LinkIcon class="w-4 h-4 shrink-0" />
            <p class="text-data-mono truncate text-[11px]">{{ taskDetail.url || task?.url || '-' }}</p>
          </div>
          <div class="flex items-center gap-2 text-secondary">
            <Folder class="w-4 h-4 shrink-0" />
            <p class="text-data-mono text-[11px]">{{ taskDetail.savePath || task?.savePath || '-' }}</p>
          </div>
        </div>
      </div>

      <!-- Desktop Header -->
      <div class="hidden md:block space-y-4">
        <h1 class="text-2xl lg:text-3xl font-bold text-[#1a1a1a] truncate">{{ taskDetail.filename || task?.filename || '未命名任务' }}</h1>
        <div class="space-y-2">
          <div class="flex items-center gap-2 text-secondary">
            <LinkIcon class="w-4 h-4 shrink-0" />
            <p class="text-data-mono truncate text-[11px]">{{ taskDetail.url || task?.url || '-' }}</p>
          </div>
          <div class="flex items-center gap-2 text-secondary">
            <Folder class="w-4 h-4 shrink-0" />
            <p class="text-data-mono text-[11px]">{{ taskDetail.savePath || task?.savePath || '-' }}</p>
          </div>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="grid grid-cols-12 gap-4 md:gap-6">
        <!-- Progress Circle (Mobile/Desktop Hybrid) -->
        <div class="col-span-12 lg:col-span-4 bg-white border border-outline-variant/30 p-6 md:p-8 flex flex-col items-center justify-center rounded-lg shadow-sm">
          <div class="relative w-40 h-40 md:w-48 md:h-48">
            <svg class="w-full h-full" viewBox="0 0 100 100">
              <circle class="text-gray-200" cx="50" cy="50" fill="transparent" r="42" stroke="currentColor" stroke-width="8"></circle>
              <circle class="text-green-500 transition-all duration-500" cx="50" cy="50" fill="transparent" r="42" stroke="currentColor" 
              stroke-width="8" stroke-linecap="round" stroke-dasharray="263.89" :stroke-dashoffset="dashOffset" transform="rotate(-90 50 50)"></circle>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-3xl md:text-4xl font-black text-primary">{{ progressPercent.toFixed(1) }}%</span>
              <span class="text-[9px] md:text-label-caps font-black text-secondary uppercase tracking-[0.2em]">已下载</span>
            </div>
          </div>
          <div class="mt-6 text-center">
            <p class="text-h2">{{ formatSpeed(taskDetail.speed) }}</p>
            <p class="text-data-mono text-secondary mt-1 opacity-70">预计剩余: {{ calculateETA(taskDetail) }}</p>
          </div>
        </div>

        <!-- Bento Info Cards -->
        <div class="col-span-12 lg:col-span-8 grid grid-cols-2 gap-4">
          <div class="bg-white border border-outline-variant/30 p-6 flex flex-col justify-between rounded-lg">
            <div>
              <span class="text-label-caps text-secondary opacity-60 block mb-1">总大小</span>
              <p class="text-h1 leading-none">{{ formatSize(taskDetail.totalSize) }}</p>
            </div>
            <div class="flex items-center gap-2 mt-4 text-secondary">
              <Monitor class="w-4 h-4" />
              <span class="text-data-mono text-[11px]">{{ getFileType(taskDetail.filename) }}</span>
            </div>
          </div>

          <div class="bg-white border border-outline-variant/30 p-6 flex flex-col justify-between rounded-lg">
            <div>
              <span class="text-label-caps text-secondary opacity-60 block mb-1">活动线程</span>
              <p class="text-h1 leading-none">{{ activeThreads }} / {{ taskDetail.threads }}</p>
            </div>
            <div class="flex items-center gap-2 mt-4 text-secondary">
              <Zap class="w-4 h-4 text-green-600" />
              <span class="text-data-mono text-[11px]">{{ totalThreads > 1 ? '多线程下载已启用' : '单线程下载' }}</span>
            </div>
          </div>

          <div class="bg-white border border-outline-variant/30 p-6 col-span-2 rounded-lg">
            <span class="text-label-caps text-secondary opacity-60 block mb-3">目标路径</span>
            <div class="flex items-center justify-between bg-surface-container-low p-2 md:p-3 rounded-sm border border-outline-variant/10">
              <span class="text-data-mono text-[11px] text-primary truncate mr-4">{{ taskDetail.savePath || '-' }}</span>
              <button class="text-secondary hover:text-primary transition-colors">
                <Copy class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="grid grid-cols-1">
        <section class="bg-white border border-outline-variant/30 p-6 md:p-8 rounded-lg shadow-sm">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-h2 flex items-center gap-2">
              <Activity class="w-5 h-5 text-secondary opacity-50" />
              线程分段图
            </h3>
            <div class="flex items-center gap-3 hidden md:flex">
              <div class="flex items-center gap-1.5"><div class="w-2.5 h-2.5 bg-green-500 rounded-xs"></div><span class="text-[9px] font-black uppercase text-secondary">已下载</span></div>
              <div class="flex items-center gap-1.5"><div class="w-2.5 h-2.5 bg-gray-300 rounded-xs"></div><span class="text-[9px] font-black uppercase text-secondary">未下载</span></div>
            </div>
          </div>

          <!-- File Size Axis -->
          <div class="flex justify-between text-[10px] text-secondary mb-2 px-1">
            <span>0 B</span>
            <span>{{ formatSize(taskDetail.totalSize || 0) }}</span>
          </div>

          <!-- Thread Segments Horizontal Bar -->
          <div class="relative h-12 bg-gray-300 rounded-lg overflow-hidden border border-gray-200">
            <!-- Thread segment blocks - 每个分片显示已下载(绿色)和未下载(灰色) -->
            <div
              v-for="segment in threadSegments"
              :key="segment.index"
              class="absolute top-0 h-full bg-gray-300"
              :class="segment.progress >= 100 ? 'border-r border-green-600' : 'border-r border-white/30'"
              :style="{
                left: segment.left + '%',
                width: segment.width + '%'
              }"
              :title="`线程 #${segment.index}: ${formatSize(segment.start)} - ${formatSize(segment.end)} | 已下载: ${formatSize(segment.downloaded)} | 进度: ${segment.progress.toFixed(1)}%`"
            >
              <!-- 已下载部分 - 绿色 -->
              <div
                class="h-full bg-green-500"
                :style="{ width: segment.progress + '%' }"
              ></div>
            </div>
          </div>

        </section>
      </div>

      <!-- Detailed Visualization Section -->
      <div class="grid grid-cols-1">
       
        

        <!-- Thread Activity List - 使用 chunks 数据 -->
        <section class="bg-white border border-outline-variant/30 rounded-lg overflow-hidden flex flex-col shadow-sm">
          <div class="p-6 border-b border-outline-variant/10 flex items-center justify-between">
            <h3 class="text-h2 flex items-center gap-2">
              <ArrowUpDown class="w-5 h-5 text-secondary opacity-50" />
              线程活动
            </h3>
            <span class="text-data-mono text-secondary text-[11px]">{{ threadSegments.filter(c => c.progress > 0 && c.progress < 100).length }} 活动中</span>
          </div>
          <div class="flex-1 divide-y divide-outline-variant/10 overflow-y-auto max-h-[300px] no-scrollbar">
      
            <div v-for="thread in threadSegments" :key="thread.index" class="px-4 py-2 hover:bg-surface-container-low transition-colors">
              <!-- Row 1: 线程名、状态、进度百分比 -->
              <div class="flex justify-between items-center mb-1">
                <div class="flex items-center gap-3">
                  <p class="text-label-caps text-primary text-[11px] font-bold w-12">线程 #{{ thread.index + 1 }}</p>
                  <span class="text-[9px] px-1.5 py-0.5 rounded font-bold" :class="{
                    'bg-green-100 text-green-700': thread.progress >= 100,
                    'bg-blue-100 text-blue-700': thread.progress > 0 && thread.progress < 100,
                    'bg-gray-100 text-gray-500': thread.progress === 0
                  }">{{ thread.progress >= 100 ? '已完成' : thread.progress > 0 ? '下载中' : '等待中' }}</span>
                </div>
                <p class="text-data-mono text-primary text-[11px] font-bold">{{ thread.progress.toFixed(1) }}%</p>
              </div>
              <!-- Row 2: 下载量/分片大小、下载速度 -->
              <div class="flex justify-between items-center mb-1 text-[10px] text-secondary">
                <span class="text-data-mono">{{ formatSize(thread.downloaded) }} / {{ formatSize(thread.end - thread.start + 1) }}</span>
                <span class="text-data-mono text-blue-600">{{ formatSpeed(thread.speed) }}</span>
              </div>
              <!-- Row 3: 进度条 -->
              <div>
                <div class="w-full h-1 bg-gray-200 rounded-full overflow-hidden">
                  <div class="h-full bg-green-500 transition-all duration-500" :style="{ width: thread.progress + '%' }"></div>
                </div>
              </div>
            </div>
            <div v-if="threadSegments.length === 0" v-for="i in 6" :key="'empty-thread-'+i" class="p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors">
              <div>
                <p class="text-label-caps text-primary text-[11px]">线程 #{{ i-1 }}</p>
                <p class="text-data-mono text-secondary text-[10px] uppercase opacity-70">等待中</p>
              </div>
              <div class="text-right">
                <p class="text-data-mono text-primary text-[11px]">0%</p>
                <span class="text-[9px] px-1 rounded-sm font-black border uppercase bg-surface-container text-secondary border-outline-variant/30">空闲</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Action Buttons -->
      <div class="flex gap-4">
        <button v-if="taskDetail.status === 'downloading'" @click="handleAction('pauseTask')" class="flex-1 bg-primary text-white py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-lg">
          <Pause class="w-5 h-5 text-white" />
          暂停任务
        </button>
        <button v-else-if="taskDetail.status === 'paused' || taskDetail.status === 'waiting'" @click="handleAction('resumeTask')" class="flex-1 bg-primary text-white py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-lg">
          <Play class="w-5 h-5 text-white" />
          继续任务
        </button>
        <button v-else-if="taskDetail.status === 'failed' || taskDetail.status === 'completed'" @click="handleAction('restartTask')" class="flex-1 bg-primary text-white py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-lg">
          <RotateCcw class="w-5 h-5 text-white" />
          重新开始
        </button>

        <button @click="handleAction('deleteTask')" class="flex-1 bg-white border-2 border-outline-variant text-primary py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform">
          <Trash2 class="w-5 h-5 text-error" />
          删除
        </button>
      </div>
    </template>

    <!-- Empty State -->
    <div v-else class="flex flex-col items-center justify-center py-20 text-secondary">
      <p>暂无任务详情</p>
    </div>
  </div>
</template>

<style scoped>
@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-slide-up {
  animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.md\:grid-cols-20 {
  grid-template-columns: repeat(20, minmax(0, 1fr));
}
</style>
