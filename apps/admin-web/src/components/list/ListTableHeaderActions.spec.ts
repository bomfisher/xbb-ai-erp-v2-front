import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ListTableHeaderActions from './ListTableHeaderActions.vue'

describe('ListTableHeaderActions', () => {
  it('renders audit as one split button and emits the selected action', async () => {
    const wrapper = mount(ListTableHeaderActions, {
      props: {
        buttons: [
          { buttonCode: 'ADD', buttonName: '新建', sort: 10, actionCode: 'ADD' },
          { buttonCode: 'AUDIT', buttonName: '审核', sort: 20, actionCode: 'AUDIT' },
          { buttonCode: 'UNAUDIT', buttonName: '反审核', sort: 30, actionCode: 'UNAUDIT' },
        ],
      },
    })

    expect(wrapper.text()).toContain('审核')
    expect(wrapper.text()).not.toContain('反审核')

    await wrapper.get('.list-header-audit-action__primary').trigger('click')
    expect(wrapper.emitted('action')).toEqual([[{
      buttonCode: 'AUDIT',
      buttonName: '审核',
      sort: 20,
      actionCode: 'AUDIT',
    }]])

    await wrapper.get('.list-header-audit-action__trigger').trigger('click')
    expect(wrapper.text()).toContain('反审核')
    await wrapper.get('[role="menuitem"]').trigger('click')
    expect(wrapper.emitted('action')?.[1]).toEqual([{
      buttonCode: 'UNAUDIT',
      buttonName: '审核',
      sort: 20,
      actionCode: 'UNAUDIT',
    }])
  })
})
