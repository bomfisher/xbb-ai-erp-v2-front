import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MenuWorkspacePage from './MenuWorkspacePage.vue'

describe('MenuWorkspacePage', () => {
  it('shows empty placeholder when no leaf is selected', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: { selectedMenu: null },
    })

    expect(wrapper.text()).toContain('暂无页面内容')
  })

  it('shows selected menu details', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'PURCHASE_REQUISITION',
          menuName: '采购申请',
          routePath: '/purchase/requisitions',
          componentPath: 'purchase/requisition/create',
        },
      },
    })

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
    expect(wrapper.text()).toContain('purchase/requisition/create')
    expect(wrapper.text()).toContain('页面内容待后续接入')
  })
})
