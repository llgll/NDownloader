import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import naive from 'naive-ui'

// 引入公共样式
import './styles/variables.css'
import './styles/common.css'

const app = createApp(App)

// 注册Naive UI
app.use(naive)

app.use(createPinia())
app.use(router)

app.mount('#app')
