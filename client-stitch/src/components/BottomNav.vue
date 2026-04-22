<script setup>
import { 
  Download, 
  CheckCircle, 
  Terminal, 
  Settings 
} from 'lucide-vue-next';

const props = defineProps(['currentPage', 'currentFilter']);
const emit = defineEmits(['navigate']);

const navItems = [
  { id: 'transfers', label: '传输', icon: Download, filter: 'all', page: 'transfers' },
  { id: 'finished', label: '已完成', icon: CheckCircle, filter: 'completed', page: 'transfers' },
  { id: 'logs', label: '日志', icon: Terminal, page: 'logs' },
  { id: 'settings', label: '设置', icon: Settings, page: 'settings' },
];

const handleNavigate = (item) => {
  // 跳转到对应的页面，并传递过滤器
  emit('navigate', item.page, item.filter);
};

// 判断导航项是否激活
const isActive = (item) => {
  if (item.page !== 'transfers') {
    return props.currentPage === item.page;
  }
  // 对于传输页面，需要同时判断 currentFilter
  return props.currentPage === 'transfers' && props.currentFilter === item.filter;
};
</script>

<template>
  <nav class="fixed bottom-0 left-0 w-full bg-white border-t border-outline-variant/30 flex justify-around items-center h-16 px-4 z-50">
    <button 
      v-for="item in navItems"
      :key="item.id"
      @click="handleNavigate(item)"
      :class="[
        'flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all',
        isActive(item) ? 'text-primary border-t-2 border-primary pt-1' : 'text-secondary opacity-60 hover:opacity-100 pt-[3px]'
      ]"
    >
      <component :is="item.icon" class="w-5 h-5" :class="{ 'fill-current': isActive(item) }" />
      <span class="text-[10px] font-bold uppercase tracking-wider">{{ item.label }}</span>
    </button>
  </nav>
</template>
