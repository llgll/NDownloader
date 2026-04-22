<script setup>
import { 
  Download, 
  Calendar, 
  Activity, 
  Terminal, 
  Settings, 
  HelpCircle, 
  LogOut,
  Server
} from 'lucide-vue-next';
import Logo from './Logo.vue';

defineProps(['currentPage']);
const emit = defineEmits(['navigate']);

const menuItems = [
  { id: 'transfers', label: '传输', icon: Download },
  { id: 'settings', label: '设置', icon: Settings },
  { id: 'logs', label: '系统日志', icon: Terminal },
];
</script>

<template>
  <aside class="w-64 border-r border-outline-variant bg-white flex flex-col h-screen sticky top-0">
    <div class="p-6 mb-4">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 bg-primary rounded flex items-center justify-center text-white p-1.5 shadow-lg shadow-primary/20">
          <Logo size="lg" />
        </div>
        <div>
          <h1 class="text-xl font-black text-primary tracking-tight leading-none">NDownloader</h1>
          <div class="flex items-center gap-2 mt-1">
            <div class="w-2 h-2 rounded-full bg-green-500"></div>
            <span class="text-[10px] font-bold text-secondary uppercase tracking-widest">v2.4.1 • 在线</span>
          </div>
        </div>
      </div>
    </div>

    <nav class="flex-1 px-3 space-y-1">
      <p class="px-4 text-[10px] font-black text-secondary uppercase tracking-widest mb-2">主控制台</p>
      <button 
        v-for="item in menuItems" 
        :key="item.id"
        @click="$emit('navigate', item.id)"
        :class="[
          'w-full flex items-center gap-3 px-4 py-3 rounded-sm transition-all duration-200 group text-left',
          currentPage === item.id 
            ? 'bg-surface-container-low text-primary border-l-4 border-primary' 
            : 'text-secondary hover:bg-surface-container-lowest hover:text-primary border-l-4 border-transparent'
        ]"
      >
        <component :is="item.icon" class="w-5 h-5" />
        <span class="text-sm font-medium">{{ item.label }}</span>
      </button>
    </nav>

    <div class="p-4 mt-auto border-t border-outline-variant/30 space-y-4">
      <button class="w-full py-2 border border-outline-variant text-[10px] font-black uppercase tracking-wider hover:bg-surface-container transition-colors">
        清除已完成
      </button>
      <div class="space-y-1">
        <button class="w-full flex items-center gap-3 px-4 py-2 text-secondary hover:text-primary group text-left">
          <HelpCircle class="w-5 h-5 opacity-60" />
          <span class="text-sm">帮助</span>
        </button>
        <button class="w-full flex items-center gap-3 px-4 py-2 text-secondary hover:text-primary group text-left">
          <LogOut class="w-5 h-5 opacity-60" />
          <span class="text-sm">退出登录</span>
        </button>
      </div>
    </div>
  </aside>
</template>
