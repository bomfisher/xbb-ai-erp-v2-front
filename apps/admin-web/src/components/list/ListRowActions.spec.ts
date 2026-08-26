import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import ListRowActions from './ListRowActions.vue'

describe('ListRowActions', () => {
  it('renders primary action and emits row payload', async () => {
    const wrapper = mount(ListRowActions, {
      attachTo: document.body,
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
    wrapper.unmount()
  })

  it('moves non-primary actions into more menu', async () => {
    const wrapper = mount(ListRowActions, {
      attachTo: document.body,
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

    await wrapper.get('[data-testid="row-actions-more"]').trigger('click')
    expect(document.body.querySelector('.list-row-actions__menu')?.getAttribute('style')).toMatch(/top: \d+px; right: \d+px;/)

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(document.body.querySelector('.list-row-actions__menu')).toBeNull()

    wrapper.unmount()
  })
})
