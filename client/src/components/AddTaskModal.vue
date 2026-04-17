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
        <template #feedback>
          <n-text type="error" style="font-size: 12px;">
            <n-icon size="12" style="margin-right: 4px;"><WarningOutline /></n-icon>
            文件名自动生成，如果文件名已存在，系统会自动添加时间戳后缀。
            <br>
            <n-icon size="12" style="margin-right: 4px;"><WarningOutline /></n-icon>
            例如：example.txt → example_20240115143025.txt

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
            默认为全局设置的下载路径，可修改为子目录如: videos/music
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
const defaultDownloadDir = ref('')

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
    defaultDownloadDir.value = res.data?.defaultDownloadDir || ''
    // 只有当保存路径为空时，才设置默认路径
    if (!formData.value.savePath) {
      formData.value.savePath = defaultDownloadDir.value
    }
  } catch (error) {
    console.error('获取默认下载路径失败:', error)
  }
}

// 恢复默认路径
const resetToDefaultPath = () => {
  formData.value.savePath = defaultDownloadDir.value
  message.success('已恢复默认路径')
}

// 组件挂载时获取默认路径
onMounted(() => {
  fetchDefaultDownloadDir()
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
      proxy: formData.value.proxyType === 'custom' ? formData.value.proxy :
             formData.value.proxyType === 'none' ? { enabled: false } : undefined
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
/* 设置模态框宽度 */
.add-task-modal :deep(.n-card) {
  width: 480px !important;
  max-width: 90vw;
}
.add-task-form{
  padding: var(--spacing-md) 0;
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .add-task-modal :deep(.n-card) {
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
  .add-task-modal :deep(.n-card) {
    width: 95vw !important;
  }

  .add-task-form :deep(.n-input__textarea-el) {
    min-height: 80px;
  }
}
</style>
