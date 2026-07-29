import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import ListFilterPanel from './ListFilterPanel.vue'

describe('ListFilterPanel', () => {
  it('renders persistent filter rows and emits dynamic conditions from filled values', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'ownerSalesId',
            attrName: '负责人',
            fieldType: 'ID',
            supportedSymbols: ['EQ', 'IN'],
            itemList: [
              { label: '张三', value: 'emp-001' },
              { label: '李四', value: 'emp-002' },
            ],
          },
          {
            attr: 'customerCategory',
            attrName: '客户性质',
            fieldType: 'ENUM',
            supportedSymbols: ['EQ', 'IN'],
            itemList: [
              { label: '渠道', value: 'channel' },
              { label: '直营网点', value: 'direct' },
            ],
          },
        ],
        keyword: '',
        conditions: [],
      },
    })

    await nextTick()

    expect(wrapper.findAll('[data-testid="persistent-filter-row"]').length).toBe(2)
    expect(wrapper.find('[data-testid="filter-reset"]').exists()).toBe(true)

    await wrapper.get('[data-testid="filter-keyword"]').setValue('杭州')
    await wrapper.get('[data-testid="condition-value-ownerSalesId-0"]').setValue('emp-001')
    await wrapper.get('[data-testid="condition-value-customerCategory-0"]').setValue('channel')

    expect(wrapper.emitted('update:keyword')?.at(-1)?.[0]).toBe('杭州')
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'ownerSalesId', fieldType: 'ID', symbol: 'EQ', value: ['emp-001'] },
      { attr: 'customerCategory', fieldType: 'ENUM', symbol: 'EQ', value: ['channel'] },
    ])
  })

  it('hides the value input for IS_EMPTY symbol while keeping the filter row visible', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'bizStatus',
            attrName: '业务状态',
            fieldType: 'ENUM',
            supportedSymbols: ['EQ', 'IS_EMPTY'],
            itemList: [{ label: '启用', value: 'ENABLED' }],
          },
        ],
        keyword: '',
        conditions: [{ attr: 'bizStatus', fieldType: 'ENUM', symbol: 'EQ', value: ['ENABLED'] }],
      },
    })

    await nextTick()
    await wrapper.get('[data-testid="condition-symbol-bizStatus"]').setValue('IS_EMPTY')

    expect(wrapper.find('[data-testid="condition-value-bizStatus-0"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="persistent-filter-row"]').exists()).toBe(true)
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'bizStatus', fieldType: 'ENUM', symbol: 'IS_EMPTY', value: [] },
    ])
  })

  it('keeps all filter rows visible after reset and clears emitted conditions', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'createTime',
            attrName: '创建时间',
            fieldType: 'DATE',
            supportedSymbols: ['EQ', 'BETWEEN'],
            itemList: [],
          },
          {
            attr: 'customerCode',
            attrName: '客户编码',
            fieldType: 'TEXT',
            supportedSymbols: ['EQ', 'CONTAINS'],
            itemList: [],
          },
        ],
        keyword: '杭州',
        conditions: [
          { attr: 'createTime', fieldType: 'DATE', symbol: 'BETWEEN', value: ['2026-07-01', '2026-07-31'] },
          { attr: 'customerCode', fieldType: 'TEXT', symbol: 'CONTAINS', value: ['CUST'] },
        ],
      },
    })

    await nextTick()
    await wrapper.get('[data-testid="filter-reset"]').trigger('click')

    expect(wrapper.findAll('[data-testid="persistent-filter-row"]').length).toBe(2)
    expect(wrapper.emitted('update:keyword')?.at(-1)?.[0]).toBe('')
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([])
    expect(wrapper.emitted('reset')).toHaveLength(1)
  })
})
