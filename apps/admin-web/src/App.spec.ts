import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App.vue'
import { createAdminRouter } from './router'
import * as menuService from './services/menu'

vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([])

describe('App', () => {
  it('renders router root', async () => {
    const router = createAdminRouter(createMemoryHistory())
    const wrapper = mount(App, {
      global: {
        plugins: [router],
      },
    })

    await router.push('/')
    await router.isReady()
    await flushPromises()

    expect(wrapper.find('.admin-shell').exists()).toBe(true)
  })
})
