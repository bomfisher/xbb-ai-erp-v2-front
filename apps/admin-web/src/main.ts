import { createApp } from 'vue'
import App from './App.vue'
import { installAdminPlugins } from './app/plugins'
import { createAdminRouter } from './router'
import './styles/admin-shell.css'

const app = createApp(App)

installAdminPlugins(app)
app.use(createAdminRouter()).mount('#app')
