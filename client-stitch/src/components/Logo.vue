<template>
  <div class="relative flex items-center justify-center" :class="sizeClasses">
    <!-- Outer hexagonal frame or tech shape -->
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      class="w-full h-full"
    >
      <!-- Base 'N' Construction with download arrow integration -->
      <path 
        d="M7 4V20M7 4L17 20M17 4V20" 
        stroke="currentColor" 
        stroke-width="3" 
        stroke-linecap="round" 
        stroke-linejoin="round"
        class="text-current opacity-20"
      />
      <!-- Active high-contrast 'N' path -->
      <path 
        d="M7 20V4L17 20V4" 
        stroke="currentColor" 
        stroke-width="2.5" 
        stroke-linecap="round" 
        stroke-linejoin="round"
        class="text-current"
      />
      <!-- Downward speed accent (arrow head point) -->
      <!-- <path 
        d="M17 14L17 20L14 17" 
        stroke="currentColor" 
        stroke-width="2.5" 
        stroke-linecap="round" 
        stroke-linejoin="round"
        class="text-current animate-bounce-slow"
      /> -->
    </svg>
    
    <!-- Branding accent -->
    <div 
      v-if="withBackdrop"
      class="absolute inset-0 bg-primary/10 rounded-lg -z-10"
    ></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  size: {
    type: String,
    default: 'md'
  },
  withBackdrop: {
    type: Boolean,
    default: false
  }
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm': return 'w-5 h-5';
    case 'lg': return 'w-10 h-10';
    case 'xl': return 'w-12 h-12';
    default: return 'w-8 h-8';
  }
});
</script>

<style scoped>
@keyframes bounce-slow {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(1.5px); }
}
.animate-bounce-slow {
  animation: bounce-slow 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
</style>
