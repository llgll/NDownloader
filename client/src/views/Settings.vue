<template>
  <div class="settings-page">
    <!-- 左侧分类导航 -->
    <div class="settings-nav">
      <div
        v-for="category in categories"
        :key="category.key"
        class="nav-item"
        :class="{ active: activeCategory === category.key }"
        @click="scrollToCategory(category.key)"
      >
        {{ category.label }}
      </div>
    </div>

    <!-- 可滚动的内容区域 -->
    <div ref="contentRef" class="settings-content" @scroll="handleScroll">
      <!-- 设置表单 -->
      <div class="settings-form">
        <!-- 基本设置 -->
        <div id="basic" ref="basicRef" class="form-section">
          <h3 class="section-title">基本设置</h3>

          <div class="form-item">
            <label class="form-label">默认下载线程数</label>
            <div class="form-control">
              <n-slider v-model:value="settings.defaultThreads" :min="1" :max="32" :step="1" style="width: 200px" />
              <n-input-number v-model:value="settings.defaultThreads" :min="1" :max="32" size="small" style="width: 70px;" />
            </div>
          </div>

          <div class="form-item">
            <label class="form-label">默认下载路径</label>
            <div class="form-control">
              <n-input v-model:value="settings.defaultDownloadDir" placeholder="选择默认下载路径" style="width: 300px" />
            </div>
          </div>

          <div class="form-item">
            <label class="form-label">默认限速 (KB/s)</label>
            <div class="form-control">
              <n-input-number v-model:value="settings.defaultSpeedLimit" :min="0" placeholder="0表示不限速" style="width: 150px" />
              <span class="form-hint text-muted">0 表示不限速</span>
            </div>
          </div>

          <div class="form-item">
            <label class="form-label">最大重试次数</label>
            <div class="form-control">
              <n-input-number v-model:value="settings.maxRetries" :min="0" :max="10" style="width: 100px" />
            </div>
          </div>

          <div class="form-item">
            <label class="form-label">自动清理临时文件</label>
            <div class="form-control">
              <n-switch v-model:value="settings.autoCleanTemp" />
            </div>
          </div>

          <div class="form-item">
            <label class="form-label">下载完成提醒</label>
            <div class="form-control">
              <n-switch v-model:value="settings.showNotification" />
            </div>
          </div>
        </div>

        <!-- 代理设置 -->
        <div id="proxy" ref="proxyRef" class="form-section">
          <h3 class="section-title">代理设置</h3>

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
        </div>

        <!-- 系统信息 -->
        <div id="system" ref="systemRef" class="form-section">
          <h3 class="section-title">系统信息</h3>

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
              <span class="info-label text-secondary">数据目录</span>
              <span class="info-value font-mono">/app/data</span>
            </div>
            <div class="info-item">
              <span class="info-label text-secondary">下载目录</span>
              <span class="info-value font-mono">/downloads</span>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="form-actions">
          <n-button type="primary" :loading="saving" @click="handleSave">保存设置</n-button>
          <n-button @click="fetchSettings">重置</n-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import { FlashOutline } from '@vicons/ionicons5'
import { getSettings, updateSettings } from '../api/system'
import { getProxySettings, saveProxySettings, testProxy } from '../api/proxy'

const message = useMessage()

// 分类配置
const categories = [
  { key: 'basic', label: '基本设置' },
  { key: 'proxy', label: '代理设置' },
  { key: 'system', label: '系统信息' }
]

// 当前激活的分类
const activeCategory = ref('basic')

// DOM 引用
const contentRef = ref(null)
const basicRef = ref(null)
const proxyRef = ref(null)
const systemRef = ref(null)

// 基本设置
const settings = ref({
  defaultThreads: 8,
  defaultDownloadDir: '',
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

const saving = ref(false)
const testing = ref(false)
const testResult = ref(null)

// 获取基本设置
const fetchSettings = async () => {
  try {
    const res = await getSettings()
    settings.value = { ...settings.value, ...res.data }
  } catch (error) {
    message.error('获取设置失败')
  }
}

// 获取代理设置
const fetchProxySettings = async () => {
  try {
    const res = await getProxySettings()
    proxySettings.value = { ...proxySettings.value, ...res.data }
    testResult.value = null
  } catch (error) {
    message.error('获取代理设置失败')
  }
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

// 保存设置
const handleSave = async () => {
  saving.value = true
  try {
    await updateSettings(settings.value)
    await saveProxySettings(proxySettings.value)
    message.success('设置已保存')
  } catch (error) {
    message.error(error.message)
  } finally {
    saving.value = false
  }
}

// 滚动到指定分类
const scrollToCategory = (key) => {
  const refMap = {
    basic: basicRef,
    proxy: proxyRef,
    system: systemRef
  }
  
  const targetRef = refMap[key]
  if (targetRef.value && contentRef.value) {
    const container = contentRef.value
    const target = targetRef.value
    const offsetTop = target.offsetTop - 20 // 留出一点间距
    
    container.scrollTo({
      top: offsetTop,
      behavior: 'smooth'
    })
    
    activeCategory.value = key
  }
}

// 处理滚动，更新当前激活的分类
const handleScroll = () => {
  if (!contentRef.value) return
  
  const container = contentRef.value
  const scrollTop = container.scrollTop
  
  // 获取各个分类的位置
  const sections = [
    { key: 'basic', ref: basicRef },
    { key: 'proxy', ref: proxyRef },
    { key: 'system', ref: systemRef }
  ]
  
  // 找到当前可见的分类
  for (let i = sections.length - 1; i >= 0; i--) {
    const section = sections[i]
    if (section.ref.value) {
      const offsetTop = section.ref.value.offsetTop - 30
      if (scrollTop >= offsetTop) {
        activeCategory.value = section.key
        break
      }
    }
  }
  
  // 如果在顶部，默认选中第一个
  if (scrollTop < 20) {
    activeCategory.value = 'basic'
  }
}

onMounted(() => {
  fetchSettings()
  fetchProxySettings()
})
</script>

<style scoped>
.settings-page {
  height: 100%;
  display: flex;
  background: var(--content-bg);
}

/* 左侧分类导航 */
.settings-nav {
  width: 160px;
  flex-shrink: 0;
  padding: var(--spacing-xl) 0;
  border-right: 1px solid var(--table-border-light);
  background: var(--text-primary);
}

.nav-item {
  padding: var(--spacing-sm) var(--spacing-lg);
  font-size: var(--font-size-md);
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.2s;
  border-left: 3px solid transparent;
}

.nav-item:hover {
  color: var(--text-primary);
  background: var(--hover-bg);
}

.nav-item.active {
  color: var(--color-primary);
  background: var(--active-bg);
  border-left-color: var(--color-primary);
}

/* 可滚动的内容区域 */
.settings-content {
  flex: 1;
  overflow: auto;
  padding: var(--spacing-xl) var(--spacing-2xl);
}

.settings-form {
  max-width: 600px;
}

.form-section {
  margin-bottom: var(--spacing-2xl);
  scroll-margin-top: 20px;
}

.section-title {
  font-size: var(--font-size-lg);
  font-weight: 500;
  color: var(--content-text);
  margin: 0 0 var(--spacing-lg) 0;
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--table-border-light);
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
  background: var(--table-header-bg);
  border-radius: var(--radius-sm);
}

.info-label {
  width: 120px;
  font-size: var(--font-size-md);
}

.info-value {
  flex: 1;
  color: var(--content-text);
  font-size: var(--font-size-md);
}

/* 操作按钮 */
.form-actions {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-lg) 0;
  border-top: 1px solid var(--table-border-light);
  margin-top: var(--spacing-xl);
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .settings-nav {
    width: 100px;
  }

  .nav-item {
    padding: var(--spacing-sm);
    font-size: var(--font-size-sm);
    text-align: center;
  }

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

@media screen and (max-width: 480px) {
  .settings-nav {
    width: 80px;
  }

  .nav-item {
    padding: var(--spacing-xs) var(--spacing-sm);
    font-size: var(--font-size-xs);
  }

  .settings-content {
    padding: var(--spacing-sm);
  }

  .section-title {
    font-size: var(--font-size-md);
  }
}
</style>
