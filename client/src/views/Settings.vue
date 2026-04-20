<template>
  <div class="settings-page">
    <div class="settings-header">
      <n-button quaternary class="back-btn" @click="$router.back()">
        <template #icon>
          <n-icon><ArrowBackOutline /></n-icon>
        </template>
      </n-button>
      <h2 class="page-title">系统设置</h2>
      <div class="header-placeholder"></div>
    </div>

    <div class="settings-content">
      <n-collapse v-model:expanded-names="expandedNames" accordion>
        <!-- 基本设置 -->
        <n-collapse-item name="basic" title="基本设置">
          <template #header-extra>
            <n-tag v-if="basicChanged" type="warning" size="small">已修改</n-tag>
          </template>
          <div class="collapse-content">
            <div class="form-item">
              <label class="form-label">默认下载线程数</label>
              <div class="form-control">
                <n-slider v-model:value="basicSettings.defaultThreads" :min="1" :max="32" :step="1" style="width: 200px" />
                <n-input-number v-model:value="basicSettings.defaultThreads" :min="1" :max="32" size="small" style="width: 70px;" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">基础目录</label>
              <div class="form-control">
                <n-input v-model:value="basicSettings.defaultBaseDir" placeholder="选择基础目录（下载和数据文件将存放于此）" style="width: 400px" />
              </div>
            </div>

            <!-- 显示计算后的实际路径 -->
            <div class="form-item" v-if="systemInfo.baseDir">
              <label class="form-label"></label>
              <div class="form-control path-display">
                <div class="path-item">
                  <span class="path-label">基础路径:</span>
                  <n-tag type="info" size="small">{{ systemInfo.baseDir }}</n-tag>
                </div>
                <div class="path-item">
                  <span class="path-label">默认下载地址:</span>
                  <n-tag type="success" size="small">{{ systemInfo.downloadDir }}</n-tag>
                </div>
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">默认限速 (KB/s)</label>
              <div class="form-control">
                <n-input-number v-model:value="basicSettings.defaultSpeedLimit" :min="0" placeholder="0表示不限速" style="width: 150px" />
                <span class="form-hint text-muted">0 表示不限速</span>
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">最大重试次数</label>
              <div class="form-control">
                <n-input-number v-model:value="basicSettings.maxRetries" :min="0" :max="10" style="width: 100px" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">自动清理临时文件</label>
              <div class="form-control">
                <n-switch v-model:value="basicSettings.autoCleanTemp" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">下载完成提醒</label>
              <div class="form-control">
                <n-switch v-model:value="basicSettings.showNotification" />
              </div>
            </div>

            <div class="form-actions">
              <n-button type="primary" :loading="savingBasic" @click="handleSaveBasic">保存基本设置</n-button>
              <n-button @click="resetBasic">重置</n-button>
            </div>
          </div>
        </n-collapse-item>

        <!-- 代理设置 -->
        <n-collapse-item name="proxy" title="代理设置">
          <template #header-extra>
            <n-tag v-if="proxyChanged" type="warning" size="small">已修改</n-tag>
          </template>
          <div class="collapse-content">
            <div class="form-item">
              <label class="form-label">启用代理</label>
              <div class="form-control">
                <n-switch v-model:value="proxySettings.enabled" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">代理类型</label>
              <div class="form-control">
                <n-radio-group v-model:value="proxySettings.type">
                  <n-radio-button value="http">HTTP</n-radio-button>
                  <n-radio-button value="https">HTTPS</n-radio-button>
                  <n-radio-button value="socks5">SOCKS5</n-radio-button>
                </n-radio-group>
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">代理地址</label>
              <div class="form-control">
                <n-input-group>
                  <n-input v-model:value="proxySettings.host" placeholder="例如: 127.0.0.1" style="width: 180px" />
                  <n-input-number v-model:value="proxySettings.port" placeholder="端口" style="width: 100px" />
                </n-input-group>
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">用户名</label>
              <div class="form-control">
                <n-input v-model:value="proxySettings.username" placeholder="可选" style="width: 200px" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label">密码</label>
              <div class="form-control">
                <n-input v-model:value="proxySettings.password" placeholder="可选" type="password" style="width: 200px" />
              </div>
            </div>

            <div class="form-item">
              <label class="form-label"></label>
              <div class="form-control">
                <n-button :loading="testing" @click="handleTestProxy" size="small">
                  <template #icon>
                    <n-icon><FlashOutline /></n-icon>
                  </template>
                  测试连接
                </n-button>
                <n-text v-if="testResult" :type="testResult.success ? 'success' : 'error'" style="margin-left: 12px; font-size: 13px;">
                  {{ testResult.success ? `连接成功，延迟: ${testResult.latency}ms` : `连接失败: ${testResult.error}` }}
                </n-text>
              </div>
            </div>

            <div class="form-actions">
              <n-button type="primary" :loading="savingProxy" @click="handleSaveProxy">保存代理设置</n-button>
              <n-button @click="resetProxy">重置</n-button>
            </div>
          </div>
        </n-collapse-item>

        <!-- 系统信息 -->
        <n-collapse-item class="n-collapse-item" name="system" title="系统信息">
          <div class="collapse-content">
            <div class="info-list">
              <div class="info-item">
                <span class="info-label text-secondary">应用版本</span>
                <span class="info-value font-mono">v1.0.0</span>
              </div>
              <div class="info-item">
                <span class="info-label text-secondary">Node.js 版本</span>
                <span class="info-value font-mono">20.x</span>
              </div>
              <div class="info-item">
                <span class="info-label text-secondary">基础目录</span>
                <span class="info-value font-mono">{{ systemInfo.baseDir || '未设置' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label text-secondary">下载目录</span>
                <span class="info-value font-mono">{{ systemInfo.downloadDir || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label text-secondary">数据目录</span>
                <span class="info-value font-mono">{{ systemInfo.dataDir || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label text-secondary">临时目录</span>
                <span class="info-value font-mono">{{ systemInfo.tempDir || '-' }}</span>
              </div>
              <div class="info-item" v-if="systemInfo.isDocker">
                <span class="info-label text-secondary">运行环境</span>
                <n-tag type="success" size="small">Docker</n-tag>
              </div>
            </div>
          </div>
        </n-collapse-item>
      </n-collapse>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useMessage } from 'naive-ui'
import {
  FlashOutline,
  ArrowBackOutline
} from '@vicons/ionicons5'
import { getSettings, updateSettings } from '../api/system'
import { getProxySettings, saveProxySettings, testProxy } from '../api/proxy'

const message = useMessage()

// 展开的面板
const expandedNames = ref(['basic'])

// 原始设置（用于比较是否修改）
const originalBasicSettings = ref({})
const originalProxySettings = ref({})

// 基本设置
const basicSettings = ref({
  defaultThreads: 8,
  defaultBaseDir: '',  // 基础目录
  defaultSpeedLimit: 0,
  maxRetries: 3,
  autoCleanTemp: true,
  showNotification: true
})

// 代理设置
const proxySettings = ref({
  enabled: false,
  type: 'http',
  host: '',
  port: 8080,
  username: '',
  password: ''
})

const savingBasic = ref(false)
const savingProxy = ref(false)
const testing = ref(false)
const testResult = ref(null)

// 系统信息
const systemInfo = ref({
  baseDir: '',
  dataDir: '',
  downloadDir: '',
  tempDir: '',
  relativePaths: {},
  isDocker: false
})

// 计算是否修改
const basicChanged = computed(() => {
  return JSON.stringify(basicSettings.value) !== JSON.stringify(originalBasicSettings.value)
})

const proxyChanged = computed(() => {
  return JSON.stringify(proxySettings.value) !== JSON.stringify(originalProxySettings.value)
})

// 获取基本设置
const fetchBasicSettings = async () => {
  try {
    const res = await getSettings()
    basicSettings.value = { ...basicSettings.value, ...res.data }
    originalBasicSettings.value = JSON.parse(JSON.stringify(basicSettings.value))
    
    // 更新系统信息
    systemInfo.value.baseDir = res.data.baseDir || ''
    systemInfo.value.downloadDir = res.data.downloadDir || ''
    systemInfo.value.dataDir = res.data.dataDir || ''
    systemInfo.value.tempDir = res.data.tempDir || ''
    systemInfo.value.relativePaths = res.data.relativePaths || {}
    systemInfo.value.isDocker = res.data.isDocker || false
  } catch (error) {
    message.error('获取基本设置失败')
  }
}

// 获取代理设置
const fetchProxySettings = async () => {
  try {
    const res = await getProxySettings()
    proxySettings.value = { ...proxySettings.value, ...res.data }
    originalProxySettings.value = JSON.parse(JSON.stringify(proxySettings.value))
    testResult.value = null
  } catch (error) {
    message.error('获取代理设置失败')
  }
}

// 保存基本设置
const handleSaveBasic = async () => {
  savingBasic.value = true
  try {
    await updateSettings(basicSettings.value)
    originalBasicSettings.value = JSON.parse(JSON.stringify(basicSettings.value))
    message.success('基本设置已保存')
  } catch (error) {
    message.error(error.message)
  } finally {
    savingBasic.value = false
  }
}

// 保存代理设置
const handleSaveProxy = async () => {
  savingProxy.value = true
  try {
    await saveProxySettings(proxySettings.value)
    originalProxySettings.value = JSON.parse(JSON.stringify(proxySettings.value))
    message.success('代理设置已保存')
  } catch (error) {
    message.error(error.message)
  } finally {
    savingProxy.value = false
  }
}

// 重置基本设置
const resetBasic = () => {
  basicSettings.value = JSON.parse(JSON.stringify(originalBasicSettings.value))
  message.info('已重置为基本设置')
}

// 重置代理设置
const resetProxy = () => {
  proxySettings.value = JSON.parse(JSON.stringify(originalProxySettings.value))
  testResult.value = null
  message.info('已重置为代理设置')
}

// 测试代理
const handleTestProxy = async () => {
  if (!proxySettings.value.host || !proxySettings.value.port) {
    message.warning('请输入代理地址和端口')
    return
  }

  testing.value = true
  testResult.value = null

  try {
    const res = await testProxy(proxySettings.value)
    testResult.value = res.data
  } catch (error) {
    testResult.value = { success: false, error: error.message }
  } finally {
    testing.value = false
  }
}

onMounted(() => {
  fetchBasicSettings()
  fetchProxySettings()
})
</script>

<style scoped>
.settings-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--toolbar-bg);
  overflow: hidden;
}

.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sml) var(--spacing-lg);
  background: var(--toolbar-bg);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
}

.back-btn {
  flex-shrink: 0;
}

.page-title {
  font-size: var(--font-size-lg);
  font-weight: 600;
  color: var(--content-text);
  margin: 0;
  text-align: center;
  flex: 1;
}

.header-placeholder {
  width: 32px;
  flex-shrink: 0;
}

.settings-content {
  flex: 1;
  overflow: auto;
  padding: var(--spacing-lg);
  margin: 0 auto;
  width: 100%;
  background: var(--content-bg);
}

.collapse-content {
  padding: var(--spacing-md) 0;
}

.form-item {
  display: flex;
  align-items: center;
  margin-bottom: var(--spacing-md);
}

.form-label {
  width: 140px;
  text-align: right;
  font-size: var(--font-size-md);
  color: var(--content-text-secondary);
  margin-right: var(--spacing-lg);
  flex-shrink: 0;
}

.form-control {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.form-hint {
  font-size: var(--font-size-xs);
  color: var(--text-secondary);
}

.form-actions {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-lg) 0 var(--spacing-sm);
  margin-top: var(--spacing-md);
  border-top: 1px solid var(--border-color-light);
}

/* 路径显示 */
.path-display {
  flex-direction: column;
  align-items: flex-start;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--bg-secondary);
  border-radius: var(--border-radius-sm);
  border: 1px dashed var(--border-color);
}

.path-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.path-label {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
  min-width: 100px;
}

/* 系统信息 */
.info-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.info-item {
  display: flex;
  align-items: center;
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--bg-secondary);
  border-radius: var(--border-radius-sm);
}

.info-label {
  width: 120px;
  font-size: var(--font-size-md);
  color: var(--text-secondary);
}

.info-value {
  flex: 1;
  color: var(--content-text);
  font-size: var(--font-size-md);
  font-family: monospace;
}
.n-collapse-item{
  /* padding: var(--spacing-md); */
  /* border: 1px solid #efeff5; */
}



/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .settings-content {
    padding: var(--spacing-md);
  }

  .form-item {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-sm);
  }

  .form-label {
    width: auto;
    text-align: left;
    margin-right: 0;
  }

  .form-control {
    width: 100%;
  }

  .info-item {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-xs);
  }

  .info-label {
    width: auto;
  }
}
</style>
