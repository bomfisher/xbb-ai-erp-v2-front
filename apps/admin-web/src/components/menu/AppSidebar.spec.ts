import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AppSidebar from './AppSidebar.vue'
import * as menuService from '../../services/menu'

const nodes = [
  {
    menuCode: 'PURCHASE_CENTER',
    menuName: '采购业务',
    children: [],
  },
]

describe('AppSidebar', () => {
  it('shows loading then renders menu tree after success', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue(nodes)

    const wrapper = mount(AppSidebar)
    expect(wrapper.get('aside').classes()).toContain('app-sidebar--sticky')
    expect(wrapper.text()).toContain('菜单加载中')

    await flushPromises()

    expect(wrapper.text()).toContain('采购业务')
    expect(wrapper.emitted('menu-loaded')?.[0]).toEqual([nodes])
  })

  it('shows retry state when request fails', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockRejectedValue(new Error('菜单加载失败：500'))

    const wrapper = mount(AppSidebar)
    await flushPromises()

    expect(wrapper.text()).toContain('菜单加载失败：500')
    expect(wrapper.get('button').text()).toContain('重试')
  })

  it('shows empty state when backend returns no menus', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([])

    const wrapper = mount(AppSidebar)
    await flushPromises()

    expect(wrapper.text()).toContain('暂无菜单')
  })
})
