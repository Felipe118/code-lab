import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { initTheme } from './composables/useTheme'
import './styles/tokens.css'
import './styles/base.css'
import './styles/prose.css'

initTheme()
createApp(App).use(router).mount('#app')
