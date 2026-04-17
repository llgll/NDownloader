<template>
  <n-config-provider :theme="theme" :theme-overrides="themeOverrides" :locale="zhCN">
    <n-loading-bar-provider>
      <n-dialog-provider>
        <n-message-provider>
          <router-view />
        </n-message-provider>
      </n-dialog-provider>
    </n-loading-bar-provider>
  </n-config-provider>
</template>

<script setup>
import { computed } from 'vue'
import { darkTheme, zhCN } from 'naive-ui'
import { useAppStore } from './stores/app'

const appStore = useAppStore()

const theme = computed(() => appStore.isDarkMode ? darkTheme : null)

const themeOverrides = {
  common: {
    primaryColor: '#2080f0',
    primaryColorHover: '#4098f7',
    primaryColorPressed: '#1060c9',
    primaryColorSuppl: '#2080f0'
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

#app {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
</style>
