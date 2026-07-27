import { createApp } from 'vue'
import App from './App.vue'
import { createAdminRouter } from './router'
import './styles/admin-shell.css'

createApp(App).use(createAdminRouter()).mount('#app')
