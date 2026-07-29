import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ListRowActions from './ListRowActions.vue'

describe('ListRowActions', () => {
  it('renders primary action and emits row payload', async () => {
    const wrapper = mount(ListRowActions, {
      props: {
        row: { id: 1, customerCode: 'CUST-001' },
        actions: [
          { actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' },
        ],
      },
    })

    expect(wrapper.text()).toContain('编辑')
    await wrapper.get('[data-row-action="EDIT"]').trigger('click')
    expect(wrapper.emitted('action')).toEqual([[{ actionCode: 'EDIT', row: { id: 1, customerCode: 'CUST-001' } }]])
  })

  it('moves non-primary actions into more menu', async () => {
    const wrapper = mount(ListRowActions, {
      props: {
        row: { id: 1 },
        actions: [
          { actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' },
          { actionCode: 'DELETE', actionName: '删除', sort: 20, showMode: 'MORE' },
        ],
      },
    })

    expect(wrapper.text()).toContain('编辑')
    expect(wrapper.text()).toContain('更多')
  })
})
