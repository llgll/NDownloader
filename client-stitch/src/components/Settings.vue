<script setup>
import {
  Download,
  Globe,
  Info,
  Monitor,
  HardDrive,
  Cpu,
  Shield,
  Save,
  RefreshCw,
  FolderOpen,
  ChevronDown,
  CheckCircle,
  XCircle
} from 'lucide-vue-next';
import { ref, onMounted, onUnmounted } from 'vue';
import { systemApi } from '../api/index.js';

const maxThreads = ref(5);
const autoClean = ref(true);
const speedLimit = ref('');
const baseDir = ref('/mnt/nas/downloads');
const relativePaths = ref({
  downloadDir: 'downloads'
});
const proxyType = ref('无（直接连接）');
const proxyAddress = ref('');
const proxyPort = ref('');
const isDocker = ref(false);  // 是否为 Docker 环境

const systemInfo = ref({
  version: 'v2.4.1',
  buildDate: '2023-11-24',
  platform: 'Synology DSM 7.2 / Linux 4.4.180 x86_64',
  diskUsed: '4.2 TB',
  diskTotal: '14.0 TB',
  diskPercent: 30
});

const loading = ref(false);
const saveSuccess = ref(false);
const testConnectionStatus = ref(''); // 'success' | 'error' | ''

const emit = defineEmits(['settings-saved']);

const expanded = ref({
  downloads: true,
  proxy: false,
  profile: false
});

const isMobile = ref(typeof window !== 'undefined' ? window.innerWidth < 768 : false);

const updateMobileStatus = () => {
  isMobile.value = window.innerWidth < 768;
};

const toggle = (section) => {
  if (isMobile.value) {
    expanded.value[section] = !expanded.value[section];
  }
};

// 加载设置
const loadSettings = async () => {
  try {
    const settings = await systemApi.getSettings();
    if (settings) {
      maxThreads.value = settings.maxThreads || 5;
      autoClean.value = settings.autoClean !== false;
      speedLimit.value = settings.speedLimit || '';
      baseDir.value = settings.baseDir || '/mnt/nas/downloads';
      isDocker.value = settings.isDocker || false;  // 获取 Docker 环境标识
      relativePaths.value.downloadDir = settings.relativePaths?.downloadDir || 'downloads';
      proxyType.value = settings.proxyType || '无（直接连接）';
      proxyAddress.value = settings.proxyAddress || '';
      proxyPort.value = settings.proxyPort || '';
    }
  } catch (error) {
    console.error('加载设置失败:', error);
  }
};

// 加载系统信息
const loadSystemInfo = async () => {
  try {
    const info = await systemApi.getSystemInfo();
    if (info) {
      systemInfo.value = {
        version: info.version || 'v2.4.1',
        buildDate: info.buildDate || '2023-11-24',
        platform: info.platform || 'Unknown',
        diskUsed: info.diskUsed || '0 TB',
        diskTotal: info.diskTotal || '0 TB',
        diskPercent: info.diskPercent || 0
      };
    }
  } catch (error) {
    console.error('加载系统信息失败:', error);
  }
};

// 保存设置
const saveSettings = async () => {
  loading.value = true;
  saveSuccess.value = false;

  try {
    const settings = {
      maxThreads: parseInt(maxThreads.value) || 5,
      autoClean: autoClean.value,
      speedLimit: speedLimit.value ? parseInt(speedLimit.value) : 0,
      relativePaths: {
        downloadDir: relativePaths.value.downloadDir
      },
      proxyType: proxyType.value,
      proxyAddress: proxyAddress.value,
      proxyPort: proxyPort.value
    };

    // Docker 环境下不保存 baseDir（由环境变量决定）
    if (!isDocker.value) {
      settings.baseDir = baseDir.value;
    }

    await systemApi.saveSettings(settings);

    saveSuccess.value = true;
    emit('settings-saved');

    // 3秒后隐藏成功提示
    setTimeout(() => {
      saveSuccess.value = false;
    }, 3000);
  } catch (error) {
    console.error('保存设置失败:', error);
    alert('保存设置失败: ' + error.message);
  } finally {
    loading.value = false;
  }
};

// 测试代理连接
const testConnection = async () => {
  testConnectionStatus.value = '';

  if (proxyType.value === '无（直接连接）') {
    testConnectionStatus.value = 'success';
    return;
  }

  // 验证输入
  if (!proxyAddress.value || !proxyPort.value) {
    testConnectionStatus.value = 'error';
    setTimeout(() => {
      testConnectionStatus.value = '';
    }, 3000);
    return;
  }

  try {
    // 转换代理类型为后端需要的格式
    const typeMap = {
      'SOCKS5': 'socks5',
      'https': 'https',
      'HTTP': 'http'
    };

    const result = await systemApi.testProxyConnection({
      type: typeMap[proxyType.value] || 'http',
      host: proxyAddress.value,
      port: parseInt(proxyPort.value)
    });

    if (result && result.success) {
      testConnectionStatus.value = 'success';
    } else {
      testConnectionStatus.value = 'error';
    }

    setTimeout(() => {
      testConnectionStatus.value = '';
    }, 3000);
  } catch (error) {
    console.error('代理测试失败:', error);
    testConnectionStatus.value = 'error';
    setTimeout(() => {
      testConnectionStatus.value = '';
    }, 3000);
  }
};

// 重置设置
const resetSettings = () => {
  if (confirm('确定要重置所有设置吗？')) {
    maxThreads.value = 5;
    autoClean.value = true;
    speedLimit.value = '';
    baseDir.value = '/mnt/nas/downloads';
    relativePaths.value.downloadDir = 'downloads';
    proxyType.value = '无（直接连接）';
    proxyAddress.value = '';
    proxyPort.value = '';
  }
};

onMounted(() => {
  updateMobileStatus();
  window.addEventListener('resize', updateMobileStatus);
  
  // 加载设置和系统信息
  loadSettings();
  loadSystemInfo();
});

onUnmounted(() => {
  window.removeEventListener('resize', updateMobileStatus);
});
</script>

<template>
  <div class="space-y-6 animate-fade-in">
    
    <!-- Layout Grid -->
    <div class="pb-20">
      <div class="space-y-6">
        
        <!-- Download Settings -->
        <section class="bg-white border border-outline-variant/30 rounded-lg shadow-sm overflow-hidden">
          <div 
            @click="toggle('downloads')"
            class="flex items-center justify-between p-6 md:p-8 cursor-pointer md:cursor-default"
          >
            <div class="flex items-center gap-3">
                <Download class="w-5 h-5 text-primary" />
                <h3 class="text-h2">下载设置</h3>
              </div>
            <ChevronDown 
              class="w-5 h-5 text-secondary transition-transform duration-300 md:hidden"
              :class="{ 'rotate-180': expanded.downloads }"
            />
          </div>
          
          <div 
            class="grid transition-[grid-template-rows,opacity] duration-300 ease-in-out"
            :class="(expanded.downloads || !isMobile) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
          >
            <div class="overflow-hidden">
              <div class="p-6 md:p-8 pt-0 md:pt-0">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 border-t border-outline-variant/10 md:border-none pt-6 md:pt-0">
                  <div class="space-y-2">
                    <label class="text-label-caps text-secondary opacity-60 text-[10px]">最大线程数</label>
                    <input 
                      v-model="maxThreads"
                      type="number" 
                      class="w-full bg-surface-container-low border-outline-variant/30 rounded px-4 py-2.5 font-data-mono text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                    <p class="text-[10px] text-secondary opacity-50">数值越高，CPU使用率越高。</p>
                  </div>

                  <div class="space-y-2">
                    <label class="text-label-caps text-secondary opacity-60 text-[10px]">速度限制 (KB/s)</label>
                    <input 
                      v-model="speedLimit"
                      placeholder="无限制" 
                      type="text" 
                      class="w-full bg-surface-container-low border-outline-variant/30 rounded px-4 py-2.5 font-data-mono text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>

                  <div class="col-span-1 md:col-span-2 space-y-2">
                    <label class="text-label-caps text-secondary opacity-60 text-[10px]">基础目录</label>
                    <div class="flex gap-2">
                      <input
                        v-model="baseDir"
                        type="text"
                        :disabled="isDocker"
                        :class="[
                          'flex-1 rounded px-4 py-2.5 font-data-mono text-sm focus:ring-1 focus:ring-primary focus:outline-none',
                          isDocker
                            ? 'bg-surface-container-low/50 border-outline-variant/20 text-secondary cursor-not-allowed'
                            : 'bg-surface-container-low border-outline-variant/30'
                        ]"
                      />
                    </div>
                    <p v-if="isDocker" class="text-[10px] text-secondary opacity-50">Docker 环境下基础目录由环境变量 BASE_DIR 决定，不可修改</p>
                  </div>
                  <div class="col-span-1 md:col-span-2 space-y-2">
                    <label class="text-label-caps text-secondary opacity-60 text-[10px]">下载目录</label>
                    <div class="flex gap-2">
                      <input 
                        v-model="relativePaths.downloadDir"
                        type="text" 
                        class="flex-1 bg-surface-container-low border-outline-variant/30 rounded px-4 py-2.5 font-data-mono text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <div class="col-span-1 md:col-span-2 flex items-center justify-between p-4 bg-surface-container-low/50 rounded-lg border border-outline-variant/5 mt-2">
                     <div>
                       <p class="text-body-sm font-bold text-primary">自动清理临时文件</p>
                       <p class="text-[11px] text-secondary">完成之后自动删除临时数据</p>
                     </div>
                     <button 
                      @click="autoClean = !autoClean"
                      :class="[
                        'w-11 h-6 rounded-full relative transition-all duration-300',
                        autoClean ? 'bg-primary' : 'bg-outline-variant/30'
                      ]"
                     >
                       <div :class="['absolute top-1 bg-white w-4 h-4 rounded-full transition-all duration-300', autoClean ? 'right-1' : 'left-1']"></div>
                     </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Connectivity -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section class="bg-white border border-outline-variant/30 rounded-lg shadow-sm overflow-hidden">
            <div 
              @click="toggle('proxy')"
              class="flex items-center justify-between p-6 cursor-pointer md:cursor-default"
            >
              <div class="flex items-center gap-3">
                <Globe class="w-5 h-5 text-primary" />
                <h3 class="text-h2">代理设置</h3>
              </div>
              <ChevronDown 
                class="w-5 h-5 text-secondary transition-transform duration-300 md:hidden"
                :class="{ 'rotate-180': expanded.proxy }"
              />
            </div>
            
            <div 
              class="grid transition-[grid-template-rows,opacity] duration-300 ease-in-out"
              :class="(expanded.proxy || !isMobile) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
            >
              <div class="overflow-hidden">
                <div class="p-6 pt-0">
                  <div class="space-y-4 border-t border-outline-variant/10 md:border-none pt-6 md:pt-0">
                    <div class="space-y-1">
                      <label class="text-label-caps text-[10px] text-secondary opacity-60">代理类型</label>
                      <select v-model="proxyType" class="w-full bg-surface-container-low border-outline-variant/30 rounded px-3 py-2 text-sm focus:ring-1 focus:ring-primary">
                        <option>无（直接连接）</option>
                        <option>SOCKS5</option>
                        <option>https</option>
                        <option>HTTP</option>
                      </select>
                    </div>
                    <div class="flex gap-4">
                      <div class="flex-1 space-y-1">
                        <label class="text-label-caps text-[10px] text-secondary opacity-60">地址</label>
                        <input 
                          v-model="proxyAddress"
                          type="text" 
                          placeholder="127.0.0.1" 
                          class="w-full bg-surface-container-low border-outline-variant/30 rounded px-3 py-2 text-sm font-data-mono" 
                        />
                      </div>
                      <div class="w-24 space-y-1">
                        <label class="text-label-caps text-[10px] text-secondary opacity-60">端口</label>
                        <input 
                          v-model="proxyPort"
                          type="text" 
                          placeholder="1080" 
                          class="w-full bg-surface-container-low border-outline-variant/30 rounded px-3 py-2 text-sm font-data-mono" 
                        />
                      </div>
                    </div>
                    <button 
                      @click="testConnection"
                      :disabled="proxyType === '无（直接连接）'"
                      :class="[
                        'w-full py-2 text-white text-[10px] font-black uppercase tracking-widest mt-2 transition-all flex items-center justify-center gap-2',
                        proxyType === '无（直接连接）' 
                          ? 'bg-outline-variant/50 cursor-not-allowed' 
                          : testConnectionStatus === 'success'
                            ? 'bg-green-600 hover:bg-green-700'
                            : testConnectionStatus === 'error'
                              ? 'bg-red-600 hover:bg-red-700'
                              : 'bg-primary hover:opacity-90 active:scale-95'
                      ]"
                    >
                      <template v-if="testConnectionStatus === 'success'">
                        <CheckCircle class="w-4 h-4" />
                        连接成功
                      </template>
                      <template v-else-if="testConnectionStatus === 'error'">
                        <XCircle class="w-4 h-4" />
                        连接失败
                      </template>
                      <template v-else>
                        测试连接
                      </template>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- System Info -->
          <section class="bg-surface-container-low border border-outline-variant/20 rounded-lg overflow-hidden">
            <div 
              @click="toggle('profile')"
              class="flex items-center justify-between p-6 cursor-pointer md:cursor-default"
            >
              <div class="flex items-center gap-3">
                <Monitor class="w-5 h-5 text-secondary" />
                <h3 class="text-[10px] font-black uppercase tracking-widest text-secondary">系统信息</h3>
              </div>
              <ChevronDown 
                class="w-5 h-5 text-secondary transition-transform duration-300 md:hidden"
                :class="{ 'rotate-180': expanded.profile }"
              />
            </div>
            
            <div 
              class="grid transition-[grid-template-rows,opacity] duration-300 ease-in-out"
              :class="(expanded.profile || !isMobile) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
            >
              <div class="overflow-hidden">
                <div class="p-6 pt-0">
                  <div class="grid grid-cols-2 gap-y-4 border-t border-outline-variant/10 md:border-none pt-6 md:pt-0">
                    <div>
                      <span class="block text-[8px] font-black text-secondary tracking-[0.2em] uppercase opacity-60">应用版本</span>
                      <span class="text-data-mono font-bold text-primary">v2.4.1 (稳定版)</span>
                    </div>
                    <div>
                      <span class="block text-[8px] font-black text-secondary tracking-[0.2em] uppercase opacity-60">构建日期</span>
                      <span class="text-data-mono font-bold text-primary">2023-11-24</span>
                    </div>
                    <div class="col-span-2 border-t border-outline-variant/10 pt-4">
                      <span class="block text-[8px] font-black text-secondary tracking-[0.2em] uppercase opacity-60">平台信息</span>
                      <span class="text-[11px] font-medium text-secondary">Synology DSM 7.2 / Linux 4.4.180 x86_64</span>
                    </div>
                    <div class="col-span-2 border-t border-outline-variant/10 pt-4">
                      <div class="flex justify-between items-center mb-1">
                         <span class="text-[8px] font-black text-secondary tracking-[0.2em] uppercase opacity-60">磁盘使用率</span>
                         <span class="text-[10px] font-bold text-primary tracking-tight">{{ systemInfo.diskUsed }} / {{ systemInfo.diskTotal }}</span>
                      </div>
                      <div class="w-full bg-surface-container h-1 rounded-full overflow-hidden">
                        <div class="bg-green-600 h-full" :style="{ width: systemInfo.diskPercent + '%' }"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Action Bar -->
        <div class="flex gap-4 pt-10 sticky bottom-20 md:bottom-0 bg-background/80 backdrop-blur-md pb-4 z-10 border-t border-outline-variant/10">
          <button 
            @click="saveSettings"
            :disabled="loading"
            :class="[
              'flex-1 py-4 rounded-sm text-label-caps font-black flex items-center justify-center gap-3 shadow-lg transition-all',
              saveSuccess 
                ? 'bg-green-600 text-white' 
                : 'bg-primary text-white hover:opacity-95 active:scale-98'
            ]"
          >
            <Save class="w-5 h-5" v-if="!saveSuccess" />
            <CheckCircle class="w-5 h-5" v-else />
            {{ saveSuccess ? '保存成功' : (loading ? '保存中...' : '保存更改') }}
          </button>
          <button 
            @click="resetSettings"
            class="px-8 border-2 border-outline-variant text-secondary font-black uppercase tracking-widest text-[10px] hover:bg-white transition-colors"
          >
            重置
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* High-performance layout transitions using CSS Grid */
.grid-rows-\[0fr\] {
  grid-template-rows: 0fr;
}
.grid-rows-\[1fr\] {
  grid-template-rows: 1fr;
}
</style>
