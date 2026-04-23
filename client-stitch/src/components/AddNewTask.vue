<script setup>
import { ref, onMounted } from 'vue';
import { X, Folder } from 'lucide-vue-next';
import { systemApi } from '../api/index.js';

const props = defineProps(['isModal']);
const emit = defineEmits(['close', 'submit']);

const url = ref('');
const directory = ref('');
const filename = ref('');
const useProxy = ref(false);
const hashValue = ref('');
const hashType = ref('sha256');

// 获取设置中的下载目录
const fetchDownloadDir = async () => {
  try {
    const settings = await systemApi.getSettings();
    if (settings?.relativePaths?.downloadDir) {
      directory.value = settings.relativePaths.downloadDir;
    }
  } catch (error) {
    console.error('获取下载目录失败:', error);
  }
};

onMounted(() => {
  fetchDownloadDir();
});

const resetForm = () => {
  url.value = '';
  directory.value = 'downloads';
  filename.value = '';
  useProxy.value = false;
  hashValue.value = '';
  hashType.value = 'sha256';
};

const handleClose = () => {
  resetForm();
  emit('close');
};

const handleSubmit = () => {
  emit('submit', {
    url: url.value,
    directory: directory.value,
    filename: filename.value,
    useProxy: useProxy.value,
    hashValue: hashValue.value,
    hashType: hashType.value
  });
};
</script>

<template>
  <div :class="[
    'bg-white flex flex-col transition-all duration-300',
    isModal ? 'w-full max-w-[580px] shadow-2xl' : 'h-full w-full'
  ]">
    <!-- Header -->
    <div class="px-6 md:px-8 py-5 md:py-6 border-b border-gray-100 flex items-center justify-between shrink-0">
      <h2 class="text-xl md:text-2xl font-bold text-[#1a1a1a]">新建下载</h2>
      <button @click="handleClose" class="p-1 text-gray-400 hover:text-black transition-colors">
        <X class="w-6 h-6" />
      </button>
    </div>

    <!-- Scrollable Content -->
    <div class="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 no-scrollbar pb-40">
      <!-- Download URL -->
      <div class="space-y-4">
        <label class="text-[11px] font-bold text-gray-500 uppercase tracking-widest leading-none">下载链接</label>
        <div class="relative">
          <textarea 
            v-model="url"
            rows="4"
            placeholder="https://example.com/file.zip"
            class="w-full bg-white border border-gray-200 px-4 py-3.5 text-sm focus:border-gray-900 focus:outline-none transition-colors rounded-none resize-none"
          ></textarea>
        </div>
      </div>

      <!-- Directory -->
      <div class="space-y-4">
        <label class="text-[11px] font-bold text-gray-500 uppercase tracking-widest leading-none">下载目录</label>
        <div class="flex flex-row gap-2">
          <div class="relative flex-1">
            <Folder class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              v-model="directory"
              type="text" 
              class="w-full bg-[#f8f8f8] border border-gray-200 px-4 py-3.5 pl-10 text-sm font-mono focus:border-gray-900 focus:outline-none transition-colors rounded-none"
            />
          </div>
          <button class="bg-[#e9e9e9] border border-gray-200 px-6 py-3.5 text-[11px] font-bold uppercase tracking-widest text-[#1a1a1a] hover:bg-gray-200 transition-colors flex items-center justify-center rounded-none shrink-0">
            浏览
          </button>
        </div>
      </div>

      <!-- Filename -->
      <div class="space-y-4">
        <label class="text-[11px] font-bold text-gray-500 uppercase tracking-widest leading-none">文件名（可选）</label>
        <input 
          v-model="filename"
          type="text" 
          placeholder="输入自定义文件名..."
          class="w-full bg-[#fcfcfc] md:bg-white border border-gray-200 px-4 py-3.5 text-sm focus:border-gray-900 focus:outline-none transition-colors rounded-none"
        />
      </div>

      <!-- Hash Value -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <label class="text-[11px] font-bold text-gray-500 uppercase tracking-widest leading-none">校验哈希值（可选）</label>
          <select 
            v-model="hashType"
            class="bg-transparent border-none text-[11px] font-bold text-gray-500 uppercase tracking-widest focus:ring-0 cursor-pointer"
          >
            <option value="sha256">SHA-256</option>
            <option value="md5">MD5</option>
            <option value="sha1">SHA-1</option>
          </select>
        </div>
        <input 
          v-model="hashValue"
          type="text" 
          placeholder="输入预期的哈希值用于下载完成后校验..."
          class="w-full bg-[#fcfcfc] md:bg-white border border-gray-200 px-4 py-3.5 text-sm focus:border-gray-900 focus:outline-none transition-colors rounded-none"
        />
        <p class="text-[10px] text-gray-400">下载完成后将自动校验文件哈希值，最终会展示匹配结果</p>
      </div>

      <!-- Proxy Toggle -->
      <div class="flex items-center justify-between py-4 border-t border-gray-50">
        
         <div class="space-y-1">
           <p class="text-[11px] text-gray-500 font-bold text-[#1a1a1a]">使用代理</p>
           <p class="text-xs text-gray-500">通过系统代理路由流量(开启后将不受系统设置影响)</p>
         </div>
         <div class="flex items-center gap-3">
           <button 
            @click="useProxy = !useProxy"
            :class="[
              'w-12 h-6 rounded-full relative transition-all duration-300',
              useProxy ? 'bg-[#181f21]' : 'bg-[#e0e0e0]'
            ]"
           >
             <div :class="['absolute top-1 bg-white w-4 h-4 rounded-full transition-all duration-300', useProxy ? 'right-1' : 'left-1']"></div>
           </button>
         </div>
      </div>
    </div>

    <!-- Fixed Footer for Mobile -->
    <div :class="[
      'md:px-8 py-6 md:py-8 border-t border-gray-100 flex items-center shrink-0 w-full bg-white',
      isModal ? 'px-8 justify-end gap-4' : 'px-4 fixed bottom-[72px] left-0 z-50'
    ]">
      <button v-if="isModal" @click="handleClose"  class="bg-[#e9e9e9] border border-gray-200 px-6 py-3.5 text-[11px] font-bold uppercase tracking-widest text-[#1a1a1a] hover:bg-gray-200 transition-colors flex items-center justify-center rounded-none shrink-0">
        取消
      </button>
      <button @click="handleSubmit" :class="[
        'bg-[#1a1c1e] text-white text-[11px] font-bold uppercase tracking-widest hover:bg-black active:scale-95 transition-all shadow-lg',
        isModal ? 'px-10 py-3.5 rounded-none' : 'w-full py-5 rounded-none'
      ]">
        {{ isModal ? '添加任务' : '开始下载' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
