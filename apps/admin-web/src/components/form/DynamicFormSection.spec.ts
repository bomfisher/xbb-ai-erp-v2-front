import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicFormSection from './DynamicFormSection.vue'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'main.customerType', attrName: '客户类型', fieldType: '8', required: 0, editable: 0, itemList: [{ itemCode: 'A', itemName: '普通客户' }] },
]

const formData = {
  main: { customerName: '杭州客户', customerType: 'A' },
  contacts: [{ contactName: '张三' }],
  addresses: [],
  bankAccounts: [],
  invoiceProfiles: [],
}

describe('DynamicFormSection', () => {
  it('renders sections, values, required marks and disabled state', () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList, formData },
    })

    expect(wrapper.text()).toContain('基础信息')
    expect(wrapper.text()).toContain('联系人')
    expect(wrapper.text()).toContain('客户名称')
    expect(wrapper.text()).toContain('杭州客户')
    expect(wrapper.text()).toContain('张三')
    expect(wrapper.find('[data-field="main.customerType"] select').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.dynamic-form__required').exists()).toBe(true)
  })

  it('updates rendered sections when headList changes', async () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList: headList.slice(0, 1), formData },
    })

    expect(wrapper.text()).not.toContain('联系人')

    await wrapper.setProps({ headList })

    expect(wrapper.text()).toContain('联系人')
  })
})
