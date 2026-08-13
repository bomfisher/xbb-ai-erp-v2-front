import { createApp } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { setApiRequestErrorHandler } from '@xbb-erp/api-sdk'
import App from './App.vue'
import { installAdminPlugins } from './app/plugins'
import { createAdminRouter } from './router'
import './styles/admin-shell.css'

const app = createApp(App)

setApiRequestErrorHandler(error => {
  ElMessage.error(error.message)
})

installAdminPlugins(app)
app.use(createAdminRouter()).mount('#app')
