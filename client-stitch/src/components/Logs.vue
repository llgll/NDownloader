<script setup>
import {
  Terminal,
  Search,
  Filter,
  Download,
  RefreshCw,
  Trash2,
  AlertCircle,
  Info,
  Clock,
  Database
} from 'lucide-vue-next';
import { ref, onMounted, computed, onUnmounted } from 'vue';
import { systemApi, connectSSE } from '../api/index.js';

const logs = ref([]);
const loading = ref(false);
const filterLevel = ref('all');
const timeRange = ref('1h');
const sseConnection = ref(null);
const isRealtime = ref(true);

// 加载日志
const loadLogs = async () => {
  loading.value = true;
  try {
    const data = await systemApi.getLogs({ lines: 100 });
    // 解析日志数据
    logs.value = parseLogs(data);
  } catch (error) {
    console.error('加载日志失败:', error);
  } finally {
    loading.value = false;
  }
};

// 解析日志文本为结构化数据
const parseLogs = (logLines) => {
  if (!Array.isArray(logLines)) return [];
  
  return logLines.map((line, index) => {
    // 尝试解析标准日志格式: [时间] [级别] [组件] 消息
    const match = line.match(/^\[(.*?)\]\s*\[(.*?)\]\s*\[(.*?)\]\s*(.+)$/);
    if (match) {
      return {
        id: index,
        time: match[1],
        level: match[2].toUpperCase(),
        component: match[3],
        message: match[4]
      };
    }
    
    // 简化格式解析
    const simpleMatch = line.match(/^(\d{4}-\d{2}-\d{2}[\sT]\d{2}:\d{2}:\d{2}).*?(ERROR|WARN|INFO|DEBUG).*?:?\s*(.+)$/i);
    if (simpleMatch) {
      return {
        id: index,
        time: simpleMatch[1],
        level: simpleMatch[2].toUpperCase(),
        component: 'system',
        message: simpleMatch[3]
      };
    }
    
    // 无法解析的返回原始内容
    return {
      id: index,
      time: new Date().toISOString(),
      level: 'INFO',
      component: 'unknown',
      message: line
    };
  });
};

// 过滤后的日志
const filteredLogs = computed(() => {
  if (filterLevel.value === 'all') return logs.value;
  return logs.value.filter(log => log.level === filterLevel.value);
});

// 导出日志
const exportLogs = async () => {
  try {
    const data = await systemApi.getLogs({ lines: 1000 });
    const blob = new Blob([data.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('导出日志失败:', error);
  }
};

// 刷新日志
const refreshLogs = () => {
  loadLogs();
};

// 连接 SSE 实时日志流
const connectLogStream = () => {
  // 如果已有连接，先关闭
  if (sseConnection.value) {
    sseConnection.value();
    sseConnection.value = null;
  }

  sseConnection.value = connectSSE(
    '/system/logs/stream',
    (data) => {
      if (data.type === 'init') {
        // 初始日志数据
        logs.value = parseLogs(data.logs);
      } else if (data.type === 'update') {
        // 更新的日志数据
        logs.value = parseLogs(data.logs);
      }
    },
    (error) => {
      console.error('SSE 连接错误:', error);
      // 连接失败时，回退到轮询模式
      isRealtime.value = false;
    }
  );
};

// 断开 SSE 连接
const disconnectLogStream = () => {
  if (sseConnection.value) {
    sseConnection.value();
    sseConnection.value = null;
  }
};

// 切换实时模式
const toggleRealtime = () => {
  isRealtime.value = !isRealtime.value;
  if (isRealtime.value) {
    connectLogStream();
  } else {
    disconnectLogStream();
  }
};

const getLevelClass = (level) => {
  switch (level) {
    case 'ERROR': return 'bg-error-container text-on-error-container border-error/20';
    case 'WARN': return 'bg-tertiary-fixed text-on-tertiary-fixed-variant border-tertiary-fixed-dim/30';
    case 'INFO': return 'bg-secondary-container text-on-secondary-container border-outline-variant/10';
    default: return 'bg-surface-container text-secondary';
  }
};

onMounted(() => {
  // 优先使用 SSE 实时推送
  connectLogStream();
});

onUnmounted(() => {
  // 组件卸载时断开 SSE 连接
  disconnectLogStream();
});
</script>

<template>
  <div class="space-y-6">

    <!-- Filter Bar -->
    <div class="bg-white border border-outline-variant/30 p-4 flex flex-wrap items-center gap-6 rounded-lg shadow-sm">
      <div class="flex items-center gap-3">
        <span class="text-[10px] font-black uppercase tracking-widest text-secondary opacity-50">过滤级别：</span>
        <div class="flex gap-1">
          <button 
            @click="filterLevel = 'all'"
            :class="[
              'px-3 py-1 text-[10px] font-black rounded-sm uppercase tracking-widest transition-colors',
              filterLevel === 'all' ? 'bg-primary text-white' : 'bg-surface-container-low text-secondary hover:bg-surface-container'
            ]"
          >全部</button>
          <button 
            @click="filterLevel = 'INFO'"
            :class="[
              'px-3 py-1 text-[10px] font-black rounded-sm uppercase tracking-widest transition-colors',
              filterLevel === 'INFO' ? 'bg-primary text-white' : 'bg-surface-container-low text-secondary hover:bg-surface-container'
            ]"
          >信息</button>
          <button 
            @click="filterLevel = 'WARN'"
            :class="[
              'px-3 py-1 text-[10px] font-black rounded-sm uppercase tracking-widest transition-colors',
              filterLevel === 'WARN' ? 'bg-primary text-white' : 'bg-surface-container-low text-secondary hover:bg-surface-container'
            ]"
          >警告</button>
          <button 
            @click="filterLevel = 'ERROR'"
            :class="[
              'px-3 py-1 text-[10px] font-black rounded-sm uppercase tracking-widest transition-colors',
              filterLevel === 'ERROR' ? 'bg-primary text-white' : 'bg-surface-container-low text-secondary hover:bg-surface-container'
            ]"
          >错误</button>
        </div>
      </div>
      <div class="hidden md:flex items-center gap-3 border-l border-outline-variant/20 pl-6">
        <span class="text-[10px] font-black uppercase tracking-widest text-secondary opacity-50">时间范围：</span>
        <select v-model="timeRange" class="bg-transparent border-none text-[10px] font-black uppercase tracking-widest text-primary focus:ring-0 cursor-pointer">
          <option value="1h">最近1小时</option>
          <option value="24h">最近24小时</option>
          <option value="7d">最近7天</option>
        </select>
      </div>
      <div class="flex items-center gap-3 border-l border-outline-variant/20 pl-6">
        <button
          @click="toggleRealtime"
          :class="[
            'flex items-center gap-2 px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-widest transition-colors',
            isRealtime 
              ? 'bg-green-100 text-green-700 border border-green-200' 
              : 'bg-surface-container-low text-secondary border border-outline-variant/30'
          ]"
        >
          <span class="w-2 h-2 rounded-full" :class="isRealtime ? 'bg-green-500 animate-pulse' : 'bg-gray-400'"></span>
          {{ isRealtime ? '实时' : '静态' }}
        </button>
      </div>
    </div>

    <!-- Mobile Simplified Logs -->
    <div class="md:hidden space-y-3">
      <div v-for="log in filteredLogs" :key="log.id" class="bg-white border border-outline-variant/30 p-4 rounded-lg flex flex-col gap-2">
        <div class="flex justify-between items-start">
          <span class="text-data-mono text-secondary text-[11px]">{{ log.time }}</span>
          <span :class="['px-2 py-0.5 rounded text-[9px] font-black tracking-widest border', getLevelClass(log.level)]">{{ log.level }}</span>
        </div>
        <p class="text-data-mono text-[12px] leading-relaxed text-primary">{{ log.message }}</p>
        <div class="flex items-center gap-1.5 opacity-40 text-secondary">
          <Terminal class="w-3 h-3" />
          <span class="text-data-mono text-[10px]">{{ log.component }}</span>
        </div>
      </div>
    </div>

    <!-- Desktop Log Table -->
    <div class="hidden md:block bg-white border border-outline-variant/30 shadow-sm rounded-lg overflow-hidden">
      <table class="w-full text-left">
        <thead>
          <tr class="bg-surface-container-low border-b border-outline-variant/10">
            <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-secondary opacity-60 w-48">时间戳</th>
            <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-secondary opacity-60 w-32">级别</th>
            <th class="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-secondary opacity-60">消息</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-outline-variant/10">
          <tr v-for="log in filteredLogs" :key="log.id" class="hover:bg-surface-container-low transition-colors group">
            <td class="px-6 py-3 text-data-mono text-[12px] text-secondary">{{ log.time }}</td>
            <td class="px-6 py-3">
              <span :class="['inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10px] font-black border', getLevelClass(log.level)]">
                {{ log.level }}
              </span>
            </td>
            <td class="px-6 py-3 text-body-sm text-secondary group-hover:text-primary transition-colors">{{ log.message }}</td>
          </tr>
        </tbody>
      </table>
    </div>  

    
    <!-- Mobile FAB for Clearing -->
    <button class="md:hidden fixed bottom-20 right-6 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center shadow-xl active:scale-90 transition-transform">
      <Trash2 class="w-6 h-6" />
    </button>
  </div>
</template>
