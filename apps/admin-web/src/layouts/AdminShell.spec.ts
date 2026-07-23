import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AdminShell from './AdminShell.vue'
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

    const wrapper = mount(AdminShell)
    await flushPromises()

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
  })

  it('updates workspace when clicking another leaf', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([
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
          {
            menuCode: 'PURCHASE_ORDER',
            menuName: '采购订单',
            routePath: '/purchase/orders',
            componentPath: 'purchase/order/list',
            children: [],
          },
        ],
      },
    ])

    const wrapper = mount(AdminShell)
    await flushPromises()

    await wrapper.get('[data-menu-code="PURCHASE_ORDER"]').trigger('click')

    expect(wrapper.text()).toContain('采购订单')
    expect(wrapper.text()).toContain('/purchase/orders')
  })
})
