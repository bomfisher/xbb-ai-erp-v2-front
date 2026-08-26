import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicFormSection from './DynamicFormSection.vue'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'main.customerType', attrName: '客户类型', fieldType: '8', required: 0, editable: 0, itemList: [{ itemCode: 'A', itemName: '普通客户' }] },
  { attr: 'main.bizStatus', attrName: '业务状态', fieldType: '8', required: 0, editable: 1, itemList: [{ value: '1', text: '启用' }, { value: '0', text: '停用' }] },
]

function createFormData(overrides: Record<string, unknown> = {}) {
  return {
    main: { customerName: '杭州客户', customerType: 'A' },
    contacts: [{ contactName: '张三' }],
    addresses: [],
    bankAccounts: [],
    invoiceProfiles: [],
    sectionState: {
      contacts: 1,
      addresses: 0,
      bankAccounts: 0,
      invoiceProfiles: 0,
    },
    ...overrides,
  } as any
}

describe('DynamicFormSection', () => {
  it('renders sections, values, required marks and disabled state', () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList, formData: createFormData() },
    })

    expect(wrapper.text()).toContain('基础信息')
    expect(wrapper.text()).toContain('contacts')
    expect(wrapper.text()).toContain('客户名称')
    expect((wrapper.get('input[data-field="main.customerName"]').element as HTMLInputElement).value).toBe('杭州客户')
    expect((wrapper.get('input[data-field="contacts.contactName"]').element as HTMLInputElement).value).toBe('张三')
    expect(wrapper.get('select[data-field="main.bizStatus"]').text()).toContain('启用')
    expect(wrapper.get('select[data-field="main.bizStatus"]').text()).toContain('停用')
    expect(wrapper.find('.dynamic-form__required').exists()).toBe(true)
  })

  it('shows add button instead of empty optional section row', () => {
    const wrapper = mount(DynamicFormSection, {
      props: {
        headList,
        formData: createFormData({
          contacts: [],
          sectionState: {
            contacts: 0,
            addresses: 0,
            bankAccounts: 0,
            invoiceProfiles: 0,
          },
        }),
      },
    })

    expect(wrapper.find('input[data-field="contacts.contactName"]').exists()).toBe(false)
    expect(wrapper.get('[data-action="add-section-row"][data-section-key="contacts"]').text()).toContain('新增contacts')
  })

  it('renders first row after clicking add button', async () => {
    const wrapper = mount(DynamicFormSection, {
      props: {
        headList,
        formData: createFormData({
          contacts: [],
          sectionState: {
            contacts: 0,
            addresses: 0,
            bankAccounts: 0,
            invoiceProfiles: 0,
          },
        }),
      },
    })

    await wrapper.get('[data-action="add-section-row"][data-section-key="contacts"]').trigger('click')

    expect(wrapper.find('input[data-field="contacts.contactName"]').exists()).toBe(true)
    expect(wrapper.find('[data-action="close-section"]').exists()).toBe(false)
  })

  it('uses the returned collection regardless of legacy section state', () => {
    const wrapper = mount(DynamicFormSection, {
      props: {
        headList,
        formData: createFormData({
          contacts: [{ contactName: '张三' }],
          sectionState: {
            contacts: 0,
            addresses: 0,
            bankAccounts: 0,
            invoiceProfiles: 0,
          },
        }),
      },
    })

    expect(wrapper.find('input[data-field="contacts.contactName"]').exists()).toBe(true)
    expect(wrapper.find('[data-action="add-section-row"][data-section-key="contacts"]').exists()).toBe(true)
    expect((wrapper.get('input[data-field="contacts.contactName"]').element as HTMLInputElement).value).toBe('张三')
  })

  it('renders SUB_ITEM using metadata instead of a fixed section name', () => {
    const wrapper = mount(DynamicFormSection, {
      props: {
        headList: [{ attr: 'invoiceItems', attrName: '开票明细', fieldType: '49', required: 0, editable: 1, itemList: [], subField: [{ attr: 'taxNo', attrName: '税号', fieldType: '1', required: 1, editable: 1, itemList: [] }] }],
        formData: createFormData({ invoiceItems: [] }),
      },
    })

    expect(wrapper.text()).toContain('开票明细')
    expect(wrapper.findAll('[data-action="add-sub-row-invoiceItems"]').length).toBe(1)
    expect(wrapper.find('[data-action="add-sub-row-invoiceItems"]').attributes('aria-label')).toBe('新增子档')
  })

  it('updates rendered sections when headList changes', async () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList: headList.slice(0, 1), formData: createFormData() },
    })

    expect(wrapper.text()).not.toContain('联系人')

    await wrapper.setProps({ headList })

    expect(wrapper.text()).toContain('联系人')
  })

  it('uses returned form sections and renders sub tables in their configured group', () => {
    const wrapper = mount(DynamicFormSection, {
      props: {
        headList: [
          headList[0],
          { attr: 'items', attrName: '商品信息', fieldType: '49', required: 0, editable: 1, itemList: [], subField: [] },
        ],
        formSections: [
          { key: 'items', title: '商品信息', order: 20, fields: ['items'] },
          { key: 'basic', title: '基本信息', order: 10, fields: ['main.customerName'] },
        ],
        formData: createFormData({ items: [] }),
      },
    })

    expect(wrapper.findAll('.dynamic-form__section h3').map(node => node.text())).toEqual(['基本信息', '商品信息'])
    expect(wrapper.find('details').exists()).toBe(false)
    expect(wrapper.find('[data-action="add-sub-row-items"]').exists()).toBe(true)
  })
})
