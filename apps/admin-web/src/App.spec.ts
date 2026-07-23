import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import App from './App.vue'
import * as menuService from './services/menu'

vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([])

describe('App', () => {
  it('renders admin shell root', () => {
    const wrapper = mount(App)

    expect(wrapper.find('.admin-shell').exists()).toBe(true)
  })
})
