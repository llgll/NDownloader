<template>
  <header class="toolbar">
    <div class="toolbar-left">
      <slot name="left">
        <n-button size="medium" type="primary" @click="$emit('add')">
          <template #icon>
            <n-icon><AddOutline /></n-icon>
          </template>
          新建
        </n-button>
        <n-divider vertical />
        <n-button
          size="medium"
          :disabled="!hasSelection"
          :loading="loadingResume"
          @click="$emit('resume')"
        >
          <template #icon>
            <n-icon><PlayOutline /></n-icon>
          </template>
        </n-button>
        <n-button
          size="medium"
          :disabled="!hasSelection"
          :loading="loadingPause"
          @click="$emit('pause')"
        >
          <template #icon>
            <n-icon><PauseOutline /></n-icon>
          </template>
        </n-button>
        <n-button
          size="medium"
          :disabled="!hasSelection"
          :loading="loadingDelete"
          @click="$emit('delete')"
        >
          <template #icon>
            <n-icon><TrashOutline /></n-icon>
          </template>
        </n-button>
        <n-divider vertical />
        <n-button size="medium" :loading="loadingRefresh" @click="$emit('refresh')">
          <template #icon>
            <n-icon><RefreshOutline /></n-icon>
          </template>
        </n-button>
      </slot>
    </div>
    <div class="toolbar-right">
      <slot name="right">
        <n-input
          v-model:value="searchValue"
          placeholder="搜索"
          size="medium"
          clearable
          style="width: 160px"
          @update:value="$emit('search', $event)"
        >
          <template #suffix>
            <n-icon size="14"><SearchOutline /></n-icon>
          </template>
        </n-input>
      </slot>
    </div>
  </header>
</template>

<script setup>
import { ref, watch } from 'vue'
import {
  AddOutline,
  PauseOutline,
  PlayOutline,
  TrashOutline,
  RefreshOutline,
  SearchOutline
} from '@vicons/ionicons5'

const props = defineProps({
  hasSelection: {
    type: Boolean,
    default: false
  },
  loadingResume: {
    type: Boolean,
    default: false
  },
  loadingPause: {
    type: Boolean,
    default: false
  },
  loadingDelete: {
    type: Boolean,
    default: false
  },
  loadingRefresh: {
    type: Boolean,
    default: false
  },
  searchKeyword: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['add', 'resume', 'pause', 'delete', 'refresh', 'search'])

const searchValue = ref(props.searchKeyword)

watch(() => props.searchKeyword, (val) => {
  searchValue.value = val
})
</script>

<style scoped>
.toolbar {
  composes: toolbar from '../styles/common.css';
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sml) var(--spacing-lg);
  background: var(--toolbar-bg);
  border-bottom: 1px solid var(--border-color);
  position: sticky;
  top: 0;
  z-index: 100;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

/* ==================== 移动端适配 ==================== */
@media screen and (max-width: 768px) {
  .toolbar {
    padding: var(--spacing-sml) var(--spacing-sm);
  }

  .toolbar-right {
    display: none;
  }
}

@media screen and (max-width: 480px) {
  .toolbar-left .n-button {
    padding: 0 var(--spacing-sm);
  }

  .toolbar-left .n-divider {
    display: none;
  }
}
</style>
