import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import AdminShell from './AdminShell.vue'
import { createAdminRouter } from '../router'
import * as menuService from '../services/menu'

const nodes = [
  {
    menuCode: 'PURCHASE_CENTER',
    menuName: '采购业务',
    children: [
      {
        menuCode: 'PURCHASE_REQUISITION',
        menuName: '采购申请',
        routePath: '/purchase/requisitions',
        componentPath: 'purchase/requisition/create',
        children: [],
      },
    ],
  },
]

describe('AdminShell', () => {
  it('selects first leaf after sidebar loads menus', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue(nodes)
    const router = createAdminRouter(createMemoryHistory())

    const wrapper = mount(AdminShell, {
      global: {
        plugins: [router],
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
  })

  it('selects route-matched leaf when current route already exists', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([
      {
        menuCode: 'MASTER',
        menuName: '主数据',
        children: [
          {
            menuCode: 'CUSTOMER',
            menuName: '客户列表',
            routePath: '/management/master/customers',
            componentPath: 'management/master/customer/list',
            children: [],
          },
        ],
      },
    ])
    const router = createAdminRouter(createMemoryHistory())
    await router.push('/management/master/customers')
    await router.isReady()

    const wrapper = mount(AdminShell, {
      global: {
        plugins: [router],
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('客户列表')
    expect(wrapper.get('[data-menu-code="CUSTOMER"]').classes()).toContain('is-active')
  })
})
