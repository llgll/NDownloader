<template>
  <n-modal
    v-model:show="showModal"
    title="新建下载任务"
    preset="card"
    class="add-task-modal"
    :mask-closable="false"
    style="width: 560px; max-width: 90vw;"
  >
    <n-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-placement="left"
      label-width="50"
      class="add-task-form"
    >
      <n-form-item label="链接" path="url">
        <n-input
          v-model:value="formData.url"
          type="textarea"
          placeholder="支持批量添加，每行一个链接"
          :rows="4"
        />
        
      </n-form-item>

      <n-form-item label="名称" path="filename">
        <n-input
          v-model:value="formData.filename"
          placeholder="留空自动生成文件名"
          clearable
        />
        <template #feedback>
          <n-text depth="3" style="font-size: 12px;">
            留空时从链接自动提取文件名，可自定义修改(重名会自动添加时间戳后缀)
          </n-text>
        </template>
      </n-form-item>

      <n-form-item label="路径" path="savePath">
        <n-input-group>
          <n-input
            v-model:value="formData.savePath"
            placeholder="请输入保存路径"
            clearable
          />
          <n-button @click="resetToDefaultPath" title="恢复默认路径">
            <template #icon>
              <n-icon><RefreshOutline /></n-icon>
            </template>
            默认
          </n-button>
        </n-input-group>
        <template #feedback>
          <n-text depth="3" style="font-size: 12px;">
            基础目录: {{ baseDir || '未设置' }} 
          </n-text>


          <n-text depth="3" style="font-size: 12px;">
            /{{ formData.savePath || '未设置' }}
          </n-text>
        </template>
      </n-form-item>

      <n-form-item label="代理" path="useProxy">
        <n-switch v-model:value="formData.useProxy">
          <template #checked></template>
          <template #unchecked></template>
        </n-switch>
        <template #feedback>
          <n-text depth="3" style="font-size: 12px;">
            开启后将使用系统设置的代理配置
          </n-text>
        </template>
      </n-form-item>

    </n-form>

    <template #footer>
      <n-space justify="end">
        <n-button @click="showModal = false">取消</n-button>
        <n-button type="primary" :loading="submitting" @click="handleSubmit">确定</n-button>
      </n-space>
    </template>
  </n-modal>
</template>

<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { useMessage } from 'naive-ui'
import { RefreshOutline, WarningOutline } from '@vicons/ionicons5'
import { createTask, batchCreateTasks } from '../api/tasks'
import { getSettings } from '../api/system'

const props = defineProps({
  show: Boolean
})

const emit = defineEmits(['update:show', 'success'])

const message = useMessage()
const formRef = ref(null)
const submitting = ref(false)
const baseDir = ref('')
const defaultDownloadDir = ref('')
const relativeDownloadDir = ref('downloads')

const showModal = computed({
  get: () => props.show,
  set: (val) => emit('update:show', val)
})

const formData = ref({
  url: '',
  savePath: '',
  filename: '',
  threads: 8,
  speedLimit: 0,
  useProxy: false,
  proxyType: 'global',
  proxy: {
    type: 'http',
    host: '',
    port: 8080,
    username: '',
    password: ''
  }
})

// 获取默认下载路径
const fetchDefaultDownloadDir = async () => {
  try {
    const res = await getSettings()
    baseDir.value = res.data?.baseDir || ''
    defaultDownloadDir.value = res.data?.downloadDir || ''
    // 获取相对路径，默认为 'downloads'
    relativeDownloadDir.value = res.data?.relativePaths?.downloadDir || 'downloads'
    // 只有当保存路径为空时，才设置默认路径（使用相对路径）
    if (!formData.value.savePath) {
      formData.value.savePath = relativeDownloadDir.value
    }
  } catch (error) {
    console.error('获取默认下载路径失败:', error)
  }
}

// 恢复默认路径
const resetToDefaultPath = () => {
  formData.value.savePath = relativeDownloadDir.value
  message.success('已恢复默认路径')
}

// 组件挂载时获取默认路径
onMounted(() => {
  fetchDefaultDownloadDir()
})

// 监听弹窗显示状态，打开时重新获取默认路径
watch(() => props.show, (newVal) => {
  if (newVal) {
    fetchDefaultDownloadDir()
  }
})

const rules = {
  url: {
    required: true,
    trigger: 'blur',
    validator: (rule, value) => {
      if (!value || !value.trim()) {
        return new Error('请输入下载链接')
      }
      const urls = value.trim().split('\n').filter(u => u.trim())
      for (const url of urls) {
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          return new Error('链接必须以 http:// 或 https:// 开头')
        }
      }
      return true
    }
  }
}

const handleSubmit = async () => {
  try {
    await formRef.value?.validate()

    submitting.value = true

    const urls = formData.value.url.trim().split('\n').filter(u => u.trim())

    const taskOptions = {
      savePath: formData.value.savePath,
      filename: formData.value.filename || undefined,
      threads: formData.value.threads,
      speedLimit: formData.value.speedLimit,
      proxy: formData.value.useProxy ? undefined : { enabled: false }
    }

    if (urls.length === 1) {
      await createTask({
        url: urls[0],
        ...taskOptions
      })
    } else {
      await batchCreateTasks({
        urls,
        ...taskOptions
      })
    }

    message.success(urls.length === 1 ? '任务创建成功' : `成功创建 ${urls.length} 个任务`)
    emit('success')
    showModal.value = false

    // 重置表单
    formData.value = {
      url: '',
      savePath: '',
      filename: '',
      threads: 8,
      speedLimit: 0,
      useProxy: false,
      proxyType: 'global',
      proxy: {
        type: 'http',
        host: '',
        port: 8080,
        username: '',
        password: ''
      }
    }
  } catch (error) {
    if (error.message) {
      message.error(error.message)
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
/* 设置模态框样式 */
.add-task-modal :deep(.n-modal-content) {
  border-radius: var(--spacing-md);
  overflow: hidden;
}
.add-task-form{
  padding: var(--spacing-md) 0;
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .add-task-modal :deep(.n-modal-content) {
    width: 90vw !important;
  }

  .add-task-form :deep(.n-form-item) {
    flex-direction: column;
  }

  .add-task-form :deep(.n-form-item-label) {
    width: 100% !important;
    text-align: left;
    margin-bottom: var(--spacing-xs);
  }

  .add-task-form :deep(.n-form-item-blank) {
    margin-left: 0 !important;
  }
}

@media screen and (max-width: 480px) {
  .add-task-modal :deep(.n-modal-content) {
    width: 95vw !important;
  }

  .add-task-form :deep(.n-input__textarea-el) {
    min-height: 80px;
  }
}
</style>
