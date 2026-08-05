import type { App } from 'vue'
import { createPinia } from 'pinia'

export function installAdminPlugins(app: App) {
  app.use(createPinia())
}
