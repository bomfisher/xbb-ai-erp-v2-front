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

  it.each([
    ['2', 'integer-number'],
    ['3', 'decimal-number'],
    ['4', 'decimal-number'],
    ['5', 'decimal-number'],
  ])('renders the same native number input contract as filters for field type %s', (fieldType, expectedKind) => {
    const wrapper = mount(DynamicFormField, {
      props: {
        field: { ...field, attr: 'main.quantity', attrName: '数量', fieldType },
        formData: createFormData({ quantity: 1 }),
      },
    })

    const input = wrapper.get('input[data-field="main.quantity"]')
    expect(input.attributes('type')).toBe('number')
    expect(input.attributes('step')).toBe(fieldType === '2' ? '1' : 'any')
    expect(expectedKind).toContain('number')
  })

  it('writes date and time values as 13-digit millisecond timestamps', async () => {
    const formData = createFormData({})
    const dateWrapper = mount(DynamicFormField, {
      props: { field: { ...field, attr: 'main.bizDate', attrName: '日期', fieldType: '6' }, formData },
    })
    const timeWrapper = mount(DynamicFormField, {
      props: { field: { ...field, attr: 'main.bizTime', attrName: '时间', fieldType: '7' }, formData },
    })

    await dateWrapper.get('input[data-field="main.bizDate"]').setValue('2026-08-10')
    await timeWrapper.get('input[data-field="main.bizTime"]').setValue('2026-08-10T14:30:45')

    expect(formData.main.bizDate).toBe(new Date('2026-08-10T00:00:00').getTime())
    expect(formData.main.bizTime).toBe(new Date('2026-08-10T14:30:45').getTime())
  })

  it('renders Element Plus multi-select and serializes selected values', async () => {
    const wrapper = mount(DynamicFormField, {
      props: {
        field: {
          ...field,
          attr: 'main.tags',
          attrName: '标签',
          fieldType: '9',
          itemList: [{ value: 'A', text: '甲' }, { value: 'B', text: '乙' }],
        },
        formData: createFormData({ tags: '' }),
      },
      global: {
        stubs: {
          ElSelect: {
            emits: ['update:modelValue'],
            template: '<button class="el-select-stub" @click="$emit(\'update:modelValue\', [\'A\', \'B\'])"><slot /></button>',
          },
          ElOption: { template: '<div class="el-option-stub" />' },
        },
      },
    })

    expect(wrapper.find('.el-select-stub').exists()).toBe(true)
    await wrapper.find('.el-select-stub').trigger('click')
    expect((wrapper.props('formData') as ReturnType<typeof createFormData>).main.tags).toBe('A,B')
  })
})
