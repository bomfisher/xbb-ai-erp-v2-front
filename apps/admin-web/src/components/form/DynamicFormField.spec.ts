import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicFormField from './DynamicFormField.vue'

const field = {
  attr: 'main.dataId',
  attrName: '关联数据',
  fieldType: '16',
  required: 1,
  editable: 1,
  itemList: [],
}

function createFormData(main: Record<string, unknown>) {
  return {
    main,
    contacts: [],
    addresses: [],
    bankAccounts: [],
    invoiceProfiles: [],
    sectionState: {
      contacts: 0,
      addresses: 0,
      bankAccounts: 0,
      invoiceProfiles: 0,
    },
  }
}

describe('DynamicFormField', () => {
  it('renders an explicit disabled state when a business field has no select configuration', () => {
    const wrapper = mount(DynamicFormField, {
      props: {
        field,
        formData: createFormData({ dataId: 101 }),
      },
    })

    const input = wrapper.get('input[data-field="main.dataId"]').element as HTMLInputElement
    expect(input.disabled).toBe(true)
    expect(input.value).toBe('101')
    expect(wrapper.text()).toContain('后端未返回业务选择配置')
    expect(wrapper.text()).not.toContain('—')
  })

  it('renders the business selection component when the configuration is available', () => {
    const wrapper = mount(DynamicFormField, {
      props: {
        field: {
          ...field,
          businessSelectConfig: {
            businessType: 'supplier',
            requestPayload: { corpid: 'demo-corp' },
          },
        },
        formData: createFormData({}),
      },
    })

    expect(wrapper.find('.business-select-field').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('后端未返回业务选择配置')
  })

  it.each([
    ['12', 'main.userId', '成员'],
    ['14', 'main.departmentId', '部门'],
  ])('renders selection component for field type %s', (fieldType, attr, attrName) => {
    const wrapper = mount(DynamicFormField, {
      props: {
        field: {
          ...field,
          attr,
          attrName,
          fieldType,
          businessSelectConfig: {
            businessType: fieldType === '12' ? 'member' : 'department',
            requestPayload: { corpid: 'demo-corp' },
          },
        },
        formData: createFormData({}),
      },
    })

    expect(wrapper.find('.business-select-field').exists()).toBe(true)
  })
})
