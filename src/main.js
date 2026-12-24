import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'
import App from './App.vue'
import '@/styles/index.scss'

// 初始化 vconsole（仅在 URL 参数包含 vconsole=true 时显示）
const initVConsole = () => {
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.get('vconsole') === 'true') {
    import('vconsole').then(module => {
      const VConsole = module.default || module
      // eslint-disable-next-line no-new
      new VConsole()
    })
  }
}

// 初始化 vconsole
initVConsole()

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
