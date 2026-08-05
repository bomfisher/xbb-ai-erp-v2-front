import { createApp } from 'vue'
import App from './App.vue'
import { installMobilePlugins } from './app/plugins'

const app = createApp(App)

installMobilePlugins(app)
app.mount('#app')
