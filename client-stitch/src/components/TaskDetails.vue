<script setup>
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
  Zap
} from 'lucide-vue-next';

defineProps(['task']);
const emit = defineEmits(['back']);
</script>

<template>
  <div class="space-y-8 animate-slide-up">
    <!-- Mobile Header Extra Info -->
    <div class="md:hidden space-y-4">
      <h1 class="text-h1">{{ task?.name || 'debian-12.5.0-amd64-netinst.iso' }}</h1>
      <div class="space-y-2">
        <div class="flex items-center gap-2 text-secondary">
          <LinkIcon class="w-4 h-4 shrink-0" />
          <p class="text-data-mono truncate text-[11px]">https://cdimage.debian.org/debian-cd/current/amd64/iso-cd/debian-12.5.0-amd64-netinst.iso</p>
        </div>
        <div class="flex items-center gap-2 text-secondary">
          <Folder class="w-4 h-4 shrink-0" />
          <p class="text-data-mono text-[11px]">/volume1/Downloads/Distros/</p>
        </div>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="grid grid-cols-12 gap-4 md:gap-6">
      <!-- Progress Circle (Mobile/Desktop Hybrid) -->
      <div class="col-span-12 lg:col-span-4 bg-white border border-outline-variant/30 p-6 md:p-8 flex flex-col items-center justify-center rounded-lg shadow-sm">
        <div class="relative w-40 h-40 md:w-48 md:h-48">
          <svg class="w-full h-full transform -rotate-90">
            <circle class="text-surface-container" cx="50%" cy="50%" fill="transparent" r="45%" stroke="currentColor" stroke-width="8"></circle>
            <circle class="text-green-500 transition-all duration-1000" cx="50%" cy="50%" fill="transparent" r="45%" stroke="currentColor" stroke-dasharray="283" stroke-dashoffset="70" stroke-width="8"></circle>
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center">
            <span class="text-3xl md:text-4xl font-black text-primary">75%</span>
            <span class="text-[9px] md:text-label-caps font-black text-secondary uppercase tracking-[0.2em]">已下载</span>
          </div>
        </div>
        <div class="mt-6 text-center">
          <p class="text-h2">12.4 MB/s</p>
          <p class="text-data-mono text-secondary mt-1 opacity-70">预计剩余: 00:04:12</p>
        </div>
      </div>

      <!-- Bento Info Cards -->
      <div class="col-span-12 lg:col-span-8 grid grid-cols-2 gap-4">
        <div class="bg-white border border-outline-variant/30 p-6 flex flex-col justify-between rounded-lg">
          <div>
            <span class="text-label-caps text-secondary opacity-60 block mb-1">总大小</span>
          <p class="text-h1 leading-none">3.82 GB</p>
          </div>
          <div class="flex items-center gap-2 mt-4 text-secondary">
            <Monitor class="w-4 h-4" />
            <span class="text-data-mono text-[11px]">ISO 镜像文件</span>
          </div>
        </div>
        
        <div class="bg-white border border-outline-variant/30 p-6 flex flex-col justify-between rounded-lg">
          <div>
            <span class="text-label-caps text-secondary opacity-60 block mb-1">活动线程</span>
          <p class="text-h1 leading-none">16 / 32</p>
          </div>
          <div class="flex items-center gap-2 mt-4 text-secondary">
            <Zap class="w-4 h-4 text-green-600" />
            <span class="text-data-mono text-[11px]">多流下载已启用</span>
          </div>
        </div>

        <div class="bg-white border border-outline-variant/30 p-6 col-span-2 rounded-lg">
          <span class="text-label-caps text-secondary opacity-60 block mb-3">目标路径</span>
          <div class="flex items-center justify-between bg-surface-container-low p-2 md:p-3 rounded-sm border border-outline-variant/10">
            <span class="text-data-mono text-[11px] text-primary truncate mr-4">/volumes/raid_01/downloads/isos/debian-stable/</span>
            <button class="text-secondary hover:text-primary transition-colors">
              <Copy class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Detailed Visualization Section -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <!-- Segment Map -->
      <section class="bg-white border border-outline-variant/30 p-6 md:p-8 rounded-lg shadow-sm">
        <div class="flex items-center justify-between mb-6">
          <h3 class="text-h2 flex items-center gap-2">
            <Activity class="w-5 h-5 text-secondary opacity-50" />
            线程分段图
          </h3>
          <div class="flex items-center gap-3 hidden md:flex">
            <div class="flex items-center gap-1.5"><div class="w-2.5 h-2.5 bg-green-500 rounded-xs"></div><span class="text-[9px] font-black uppercase text-secondary">已完成</span></div>
            <div class="flex items-center gap-1.5"><div class="w-2.5 h-2.5 bg-primary rounded-xs"></div><span class="text-[9px] font-black uppercase text-secondary">活动中</span></div>
          </div>
        </div>
        <div class="grid grid-cols-10 md:grid-cols-20 gap-1 p-2 bg-surface-container-low rounded-sm">
          <div v-for="i in 100" :key="i" 
            class="w-full aspect-square rounded-[1px]"
            :class="i < 65 ? 'bg-green-500' : i < 75 ? 'bg-primary' : 'bg-outline-variant/20'"
          ></div>
        </div>
        <p class="text-body-sm text-secondary mt-4 opacity-70">检测到32个活动分段。颜色强度表示块密度。</p>
      </section>

      <!-- Thread Activity List -->
      <section class="bg-white border border-outline-variant/30 rounded-lg overflow-hidden flex flex-col shadow-sm">
        <div class="p-6 border-b border-outline-variant/10 flex items-center justify-between">
          <h3 class="text-h2 flex items-center gap-2">
            <ArrowUpDown class="w-5 h-5 text-secondary opacity-50" />
            线程活动
          </h3>
          <span class="text-data-mono text-secondary text-[11px]">16 活动中</span>
        </div>
        <div class="flex-1 divide-y divide-outline-variant/10 overflow-y-auto max-h-[300px] no-scrollbar">
          <div v-for="i in 6" :key="i" class="p-4 flex items-center justify-between hover:bg-surface-container-low transition-colors">
            <div>
              <p class="text-label-caps text-primary text-[11px]">Thread #0{{ i }}</p>
              <p class="text-data-mono text-secondary text-[10px] uppercase opacity-70">{{ i % 3 === 0 ? '等待中' : '活动中' }} · {{ i * 150 }} KB/s</p>
            </div>
            <div class="text-right">
              <p class="text-data-mono text-primary text-[11px]">{{ (i * 2.4).toFixed(1) }} MB</p>
              <span class="text-[9px] px-1 rounded-sm font-black border uppercase" :class="i % 3 === 0 ? 'bg-surface-container text-secondary border-outline-variant/30' : 'bg-green-50 text-green-700 border-green-200'">{{ i % 3 === 0 ? '空闲' : '正常' }}</span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- Action Buttons (Mobile Footer Floating Bar could work, but sticking to design) -->
    <div class="flex gap-4">
      <button class="flex-1 bg-primary text-white py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform shadow-lg">
        <Pause class="w-5 h-5 text-white" />
        暂停任务
      </button>
      <button class="flex-1 bg-white border-2 border-outline-variant text-primary py-4 rounded-sm font-label-caps flex items-center justify-center gap-3 active:scale-95 transition-transform">
        <Trash2 class="w-5 h-5 text-error" />
        删除
      </button>
    </div>

    <!-- Bottom Metadata Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="p-5 bg-white border border-outline-variant/30 rounded-lg">
        <h4 class="text-label-caps text-secondary opacity-60 mb-4 uppercase tracking-widest text-[10px]">源信息</h4>
        <div class="space-y-3">
          <div class="flex justify-between text-sm">
            <span class="font-medium">主机名</span>
            <span class="text-data-mono opacity-80">mirror.debian.org</span>
          </div>
          <div class="flex justify-between text-sm">
            <span class="font-medium">延迟</span>
            <span class="text-data-mono text-green-600 font-bold">24ms</span>
          </div>
        </div>
      </div>
      <div class="p-5 bg-white border border-outline-variant/30 rounded-lg">
        <h4 class="text-label-caps text-secondary opacity-60 mb-4 uppercase tracking-widest text-[10px]">完整性监控</h4>
        <div class="space-y-3">
          <div class="flex justify-between text-sm">
             <span class="font-medium">哈希算法</span>
             <span class="text-data-mono opacity-80">SHA-256</span>
          </div>
          <div class="flex justify-between text-sm">
             <span class="font-medium">状态</span>
             <span class="px-2 py-0.5 bg-green-50 text-green-700 text-[10px] font-black rounded-sm border border-green-200 uppercase">已验证</span>
          </div>
        </div>
      </div>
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
