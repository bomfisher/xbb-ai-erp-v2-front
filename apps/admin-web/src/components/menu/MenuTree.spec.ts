import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MenuTree from './MenuTree.vue'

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

describe('MenuTree', () => {
  it('expands first top-level group by default', () => {
    const wrapper = mount(MenuTree, {
      props: { nodes },
    })

    expect(wrapper.text()).toContain('采购业务')
    expect(wrapper.text()).toContain('采购申请')
  })

  it('renders parent node and toggles child visibility', async () => {
    const wrapper = mount(MenuTree, {
      props: { nodes },
    })

    expect(wrapper.text()).toContain('采购业务')
    expect(wrapper.text()).toContain('采购申请')

    await wrapper.get('[data-menu-code="PURCHASE_CENTER"]').trigger('click')

    expect(wrapper.text()).not.toContain('采购申请')

    await wrapper.get('[data-menu-code="PURCHASE_CENTER"]').trigger('click')

    expect(wrapper.text()).toContain('采购申请')
  })

  it('emits leaf payload when clicking leaf node', async () => {
    const wrapper = mount(MenuTree, {
      props: { nodes },
    })

    await wrapper.get('[data-menu-code="PURCHASE_REQUISITION"]').trigger('click')

    expect(wrapper.emitted('select-leaf')?.[0]).toEqual([
      {
        menuCode: 'PURCHASE_REQUISITION',
        menuName: '采购申请',
        routePath: '/purchase/requisitions',
        componentPath: 'purchase/requisition/create',
      },
    ])
  })
})
