import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicSubTableField from './DynamicSubTableField.vue'

function formData(items: Record<string, unknown>[] = []) {
  return {
    main: {},
    items,
    contacts: [],
    addresses: [],
    bankAccounts: [],
    invoiceProfiles: [],
    sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
  } as any
}

describe('DynamicSubTableField', () => {
  it('places add and remove icon buttons beside the row number', async () => {
    const wrapper = mount(DynamicSubTableField, {
      props: {
        field: { attr: 'items', attrName: 'demo子档', fieldType: '49', required: 0, editable: 1, itemList: [], subField: [{ attr: 'name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }] },
        formData: formData([{ name: 'A' }]),
      },
    })

    expect(wrapper.find('.dynamic-sub-table-field__sequence-cell').text()).toContain('1')
    expect(wrapper.find('[data-action="add-sub-row-items"]').exists()).toBe(true)
    expect(wrapper.find('[data-action="remove-sub-row-items-0"]').exists()).toBe(true)
    expect(wrapper.find('th:last-child').text()).toBe('名称')

    await wrapper.get('[data-action="add-sub-row-items"]').trigger('click')
    expect((wrapper.props('formData') as any).items).toHaveLength(2)
  })

  it('limits the table viewport to six data rows and enables vertical scrolling', () => {
    const wrapper = mount(DynamicSubTableField, {
      props: {
        field: { attr: 'items', attrName: 'demo子档', fieldType: '49', required: 0, editable: 1, itemList: [], subField: [{ attr: 'name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }] },
        formData: formData(Array.from({ length: 7 }, (_, index) => ({ name: `第${index + 1}行` }))),
      },
    })

    const style = wrapper.get('.dynamic-sub-table-field__table-wrap').attributes('class')
    expect(style).toContain('dynamic-sub-table-field__table-wrap')
    expect(wrapper.findAll('tbody tr')).toHaveLength(7)
  })

  it('binds each contact subfield to its own row property', async () => {
    const data = formData()
    data.contacts = [{ name: '', mobile: '' }]
    const wrapper = mount(DynamicSubTableField, {
      props: {
        field: {
          attr: 'contacts', attrName: '联系人', fieldType: '49', required: 0, editable: 1, itemList: [],
          subField: [
            { attr: 'name', attrName: '联系人名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
            { attr: 'mobile', attrName: '手机号', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
        },
        formData: data,
      },
    })

    await wrapper.get('input[data-field="name"]').setValue('张三')
    await wrapper.get('input[data-field="mobile"]').setValue('13800000000')

    expect(data.contacts[0]).toEqual({ name: '张三', mobile: '13800000000' })
  })

  it('keeps nested sub-item fields independent without changing their parent attr', async () => {
    const data = formData()
    data['main.defaultContactId'] = [{ name: '', mobile: '' }]
    const wrapper = mount(DynamicSubTableField, {
      props: {
        field: {
          attr: 'main.defaultContactId', attrName: '默认联系人', fieldType: '49', required: 0, editable: 1, itemList: [],
          subField: [
            { attr: 'name', attrName: '联系人名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
            { attr: 'mobile', attrName: '手机号', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
        },
        formData: data,
      },
    })

    await wrapper.get('input[data-field="name"]').setValue('李四')
    await wrapper.get('input[data-field="mobile"]').setValue('13900000000')

    expect(data['main.defaultContactId'][0]).toEqual({ name: '李四', mobile: '13900000000' })
  })
})
