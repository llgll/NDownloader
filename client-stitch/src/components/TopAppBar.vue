<script setup>
import { 
  ArrowLeft, 
  MoreVertical, 
  Search, 
  Plus, 
  Bell, 
  RefreshCcw, 
  Server 
} from 'lucide-vue-next';
import Logo from './Logo.vue';

defineProps(['currentPage', 'selectedTask']);
const emit = defineEmits(['back', 'navigate', 'open-new-task']);
</script>

<template>
  <header class="sticky top-0 w-full bg-white border-b border-outline-variant/30 px-4 md:px-6 h-14 z-40 flex items-center justify-between">
    <div class="flex items-center gap-3">
      <template v-if="currentPage === 'details'">
        <button @click="$emit('back')" class="p-2 -ml-2 text-secondary hover:text-primary rounded-full hover:bg-surface-container transition-colors">
          <ArrowLeft class="w-5 h-5" />
        </button>
        <div>
          <h2 class="text-sm md:text-lg font-bold text-primary truncate max-w-[150px] md:max-w-none">{{ selectedTask?.filename || '任务详情' }}</h2>
          <p class="text-[9px] font-bold text-secondary uppercase tracking-widest leading-none">任务 ID: {{ selectedTask?.id || 'TX-8829-DEB' }}</p>
        </div>
      </template>
      <template v-else>
        <div class="md:hidden w-8 h-8 bg-primary rounded flex items-center justify-center text-white p-1 shadow-sm">
          <Logo size="sm" />
        </div>
        <h1 class="text-lg font-bold tracking-tighter text-primary font-sans ml-1">
          {{ 
            currentPage === 'transfers' ? 'NDownloader' : 
            currentPage === 'logs' ? '系统日志' : 
            currentPage === 'settings' ? '系统设置' : 'NDownloader'
          }}
        </h1>
      </template>
    </div>

    <!-- Toolbar for Desktop/Mobile -->
    <div class="flex items-center gap-2 md:gap-4">
      <div v-if="!['details', 'settings'].includes(currentPage)" class="relative hidden md:block w-72">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-secondary w-4 h-4 opacity-50" />
        <input 
          type="text" 
          placeholder="搜索任务、哈希或文件..." 
          class="w-full bg-surface-container-low border border-outline-variant/50 rounded py-1.5 pl-10 pr-4 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
        />
      </div>
      <button class="p-2 text-secondary hover:text-primary rounded-full hover:bg-surface-container transition-colors hidden md:block">
        <Plus class="w-5 h-5" v-if="false" />
        <Bell class="w-5 h-5" />
      </button>

      <button class="p-2 text-secondary hover:text-primary rounded-full hover:bg-surface-container transition-colors hidden md:block">
        <RefreshCcw class="w-5 h-5" />
      </button>

      <div class="h-6 w-[1px] bg-outline-variant/30 mx-1 hidden md:block"></div>

      <button 
        v-if="currentPage !== 'details'"
        @click="$emit('open-new-task')"
        class="bg-primary text-white px-3 md:px-4 py-1.5 rounded-sm hover:bg-primary/90 transition-all active:scale-95 flex items-center gap-2 text-xs md:text-sm font-bold shadow-sm"
      >
        <Plus class="w-4 h-4" />
        <span class="hidden md:inline">新建任务</span>
      </button>

      <button v-else class="p-2 text-secondary hover:text-primary rounded-full hover:bg-surface-container">
        <MoreVertical class="w-5 h-5" />
      </button>
    </div>
  </header>
</template>
