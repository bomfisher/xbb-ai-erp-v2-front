import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ListDataTable from './ListDataTable.vue'

describe('ListDataTable', () => {
  it('renders left fixed operation column when rowActions exist', () => {
    const wrapper = mount(ListDataTable, {
      props: {
        title: '客户数据',
        description: '测试表格',
        headers: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }],
        rows: [{ id: 1, customerCode: 'CUST-001' }],
        renderCell: (row, attr) => attr === 'main.customerCode' ? String(row.customerCode ?? '') : '—',
        rowActions: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }],
      },
    })

    expect(wrapper.text()).toContain('操作')
    expect(wrapper.get('th[data-column="row-actions"]').classes()).toContain('data-table__cell--sticky-left')
    expect(wrapper.get('tr').findAll('th').at(1)?.text()).toBe('操作')
  })

  it('re-emits row action event from row actions component', async () => {
    const wrapper = mount(ListDataTable, {
      props: {
        title: '客户数据',
        description: '测试表格',
        headers: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }],
        rows: [{ id: 1, customerCode: 'CUST-001' }],
        renderCell: (row, attr) => attr === 'main.customerCode' ? String(row.customerCode ?? '') : '—',
        rowActions: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }],
      },
    })

    await wrapper.get('[data-row-action="EDIT"]').trigger('click')
    expect(wrapper.emitted('row-action')).toEqual([[{ actionCode: 'EDIT', row: { id: 1, customerCode: 'CUST-001' } }]])
  })

  it('supports selecting multiple rows for future batch actions', async () => {
    const wrapper = mount(ListDataTable, {
      props: {
        title: '客户数据',
        description: '测试表格',
        headers: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }],
        rows: [{ id: 1, customerCode: 'CUST-001' }, { id: 2, customerCode: 'CUST-002' }],
        renderCell: (row, attr) => attr === 'main.customerCode' ? String(row.customerCode ?? '') : '—',
      },
    })

    await wrapper.get('[data-testid="table-select-all"]').setValue(true)

    expect(wrapper.emitted('selection-change')?.at(-1)).toEqual([[
      { id: 1, customerCode: 'CUST-001' },
      { id: 2, customerCode: 'CUST-002' },
    ]])
  })
})
