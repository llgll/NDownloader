<template>
  <div class="proxy-page">
    <n-card title="代理设置">
      <n-form
        ref="formRef"
        :model="formData"
        label-placement="left"
        label-width="120"
      >
        <n-form-item label="启用代理">
          <n-switch v-model:value="formData.enabled" />
        </n-form-item>

        <template v-if="formData.enabled">
          <n-form-item label="代理类型">
            <n-radio-group v-model:value="formData.type">
              <n-radio-button value="http">HTTP</n-radio-button>
              <n-radio-button value="https">HTTPS</n-radio-button>
              <n-radio-button value="socks5">SOCKS5</n-radio-button>
            </n-radio-group>
          </n-form-item>

          <n-form-item label="代理地址">
            <n-input-group>
              <n-input v-model:value="formData.host" placeholder="例如: 127.0.0.1" />
              <n-input-number v-model:value="formData.port" placeholder="端口" style="width: 120px" />
            </n-input-group>
          </n-form-item>

          <n-form-item label="认证信息">
            <n-space vertical style="width: 100%">
              <n-input v-model:value="formData.username" placeholder="用户名（可选）" />
              <n-input v-model:value="formData.password" placeholder="密码（可选）" type="password" />
            </n-space>
          </n-form-item>

          <n-form-item>
            <n-button :loading="testing" @click="handleTest">
              <template #icon>
                <n-icon><FlashOutline /></n-icon>
              </template>
              测试连接
            </n-button>
            <n-text v-if="testResult" :type="testResult.success ? 'success' : 'error'" style="margin-left: 12px;">
              {{ testResult.success ? `连接成功，延迟: ${testResult.latency}ms` : `连接失败: ${testResult.error}` }}
            </n-text>
          </n-form-item>
        </template>

        <n-divider />

        <n-form-item>
          <n-space>
            <n-button type="primary" :loading="saving" @click="handleSave">保存设置</n-button>
            <n-button @click="fetchSettings">重置</n-button>
          </n-space>
        </n-form-item>
      </n-form>
    </n-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import { FlashOutline } from '@vicons/ionicons5'
import { getProxySettings, saveProxySettings, testProxy } from '../api/proxy'

const message = useMessage()

const formData = ref({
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

// 获取设置
const fetchSettings = async () => {
  try {
    const res = await getProxySettings()
    formData.value = { ...formData.value, ...res.data }
    testResult.value = null
  } catch (error) {
    message.error('获取代理设置失败')
  }
}

// 测试代理
const handleTest = async () => {
  if (!formData.value.host || !formData.value.port) {
    message.warning('请输入代理地址和端口')
    return
  }

  testing.value = true
  testResult.value = null

  try {
    const res = await testProxy(formData.value)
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
    await saveProxySettings(formData.value)
    message.success('代理设置已保存')
  } catch (error) {
    message.error(error.message)
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchSettings()
})
</script>

<style scoped>
.proxy-page {
  max-width: 800px;
  margin: 0 auto;
}
</style>
