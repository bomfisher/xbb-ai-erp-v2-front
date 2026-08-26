import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BusinessDataSelectField from './BusinessDataSelectField.vue'

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }))

vi.mock('@xbb-erp/api-sdk', () => ({ post: postMock }))

describe('BusinessDataSelectField', () => {
  afterEach(() => {
    postMock.mockReset()
  })

  it('resolves supplier URLs from businessCode without businessType', async () => {
    postMock.mockResolvedValue({ list: [] })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.supplierId',
        config: { businessCode: 'SUPPLIER' },
      },
    })

    expect((wrapper.get('input[data-field="main.supplierId"]').element as HTMLInputElement).placeholder).toBe('请选择供应商')
    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()

    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/masterData/supplier/businessSelect/dialogSearch',
      expect.objectContaining({ corpid: 'demo-corp', keyword: '', pageNum: 1, pageSize: 20 }),
    )
  })

  it('uses the registered provider for existing-value display and quick search', async () => {
    postMock.mockImplementation((url: string) => {
      if (url.endsWith('/getById')) {
        return Promise.resolve({ id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' })
      }
      return Promise.resolve([{ id: 2002, code: 'SUP-002', name: '宁波供应商', label: 'SUP-002 宁波供应商' }])
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: 2001,
        dataField: 'main.supplierId',
        config: { businessCode: 'SUPPLIER' },
      },
    })
    await flushPromises()

    expect((wrapper.get('input[data-field="main.supplierId"]').element as HTMLInputElement).value).toBe('SUP-001 杭州供应商')
    await wrapper.get('input[data-field="main.supplierId"]').setValue('宁波')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/masterData/supplier/businessSelect/quickSearch',
      expect.objectContaining({ keyword: '宁波', pageSize: 5 }),
    )
  })

  it('删空已选文本时同步清空真实值并发出清空事件', async () => {
    postMock.mockImplementation((url: string) => {
      if (url.endsWith('/getById')) {
        return Promise.resolve({ id: 2001, label: 'SUP-001 杭州供应商' })
      }
      return Promise.resolve([])
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: 2001,
        dataField: 'main.supplierId',
        config: { businessCode: 'SUPPLIER' },
      },
    })
    await flushPromises()

    await wrapper.get('input[data-field="main.supplierId"]').setValue('')
    await flushPromises()

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
    expect(wrapper.emitted('cleared')).toHaveLength(1)
  })

  it('queries five default options on focus and limits the displayed options', async () => {
    postMock.mockResolvedValue(Array.from({ length: 6 }, (_, index) => ({ id: index + 1, label: `候选${index + 1}` })))
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.memberId',
        config: { businessCode: 'ORG_MEMBER' },
      },
    })

    await wrapper.get('input[data-field="main.memberId"]').trigger('click')
    await flushPromises()

    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/org/memberSelect/quickSearch',
      expect.objectContaining({ keyword: '', pageSize: 5 }),
    )
    expect(wrapper.findAll('[data-option-id]')).toHaveLength(5)
  })

  it('closes quick options after focus leaves the selector', async () => {
    postMock.mockResolvedValue([{ id: 1, label: '候选产品' }])
    const wrapper = mount(BusinessDataSelectField, {
      attachTo: document.body,
      props: {
        modelValue: null,
        dataField: 'items.skuId',
        config: { businessCode: 'PRODUCT_SKU' },
      },
    })

    await wrapper.get('input[data-field="items.skuId"]').trigger('focus')
    await flushPromises()
    expect(wrapper.find('[data-option-id="1"]').exists()).toBe(true)

    await wrapper.get('input[data-field="items.skuId"]').trigger('blur', { relatedTarget: document.body })
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(wrapper.find('[data-option-id="1"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('searches as the user types and does not query for disabled fields', async () => {
    postMock.mockResolvedValue([])
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.departmentId',
        config: { businessCode: 'ORG_DEPARTMENT' },
      },
    })

    await wrapper.get('input[data-field="main.departmentId"]').setValue('研发')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/org/departmentSelect/quickSearch',
      expect.objectContaining({ keyword: '研发', pageSize: 5 }),
    )

    postMock.mockReset()
    const disabledWrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.businessId',
        config: { businessCode: 'DEMO' },
        disabled: true,
      },
    })
    await disabledWrapper.get('input[data-field="main.businessId"]').trigger('focus')
    expect(postMock).not.toHaveBeenCalled()
  })

  it('resolves warehouse URLs from businessCode', async () => {
    postMock.mockResolvedValue({ list: [] })
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.warehouseId',
        config: { businessCode: 'WAREHOUSE' },
      },
    })

    expect((wrapper.get('input[data-field="main.warehouseId"]').element as HTMLInputElement).placeholder).toBe('请选择仓库')
    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/masterData/warehouse/businessSelect/dialogSearch',
      expect.objectContaining({ corpid: 'demo-corp', keyword: '', pageNum: 1, pageSize: 20 }),
    )
  })

  it('resolves purchase-order URLs from businessCode', async () => {
    postMock.mockResolvedValue({ list: [] })
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.purchaseOrderId',
        config: { businessCode: 'PURCHASE_ORDER' },
      },
    })

    expect((wrapper.get('input[data-field="main.purchaseOrderId"]').element as HTMLInputElement).placeholder).toBe('请选择采购订单')
    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/purchase/purchaseOrder/businessSelect/dialogSearch',
      expect.objectContaining({ corpid: 'demo-corp', keyword: '', pageNum: 1, pageSize: 20 }),
    )
  })

  it('resolves customer URLs from businessCode', async () => {
    postMock.mockResolvedValue({ list: [] })
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.customerId',
        config: { businessCode: 'CUSTOMER' },
      },
    })

    expect((wrapper.get('input[data-field="main.customerId"]').element as HTMLInputElement).placeholder).toBe('请选择客户')
    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/masterData/customer/businessSelect/dialogSearch',
      expect.objectContaining({ corpid: 'demo-corp', keyword: '', pageNum: 1, pageSize: 20 }),
    )
  })

  it('resolves sales-order URLs from businessCode', async () => {
    postMock.mockResolvedValue({ list: [] })
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.salesOrderId',
        config: { businessCode: 'SALES_ORDER' },
      },
    })

    expect((wrapper.get('input[data-field="main.salesOrderId"]').element as HTMLInputElement).placeholder).toBe('请选择销售订单')
    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(postMock).toHaveBeenCalledWith(
      '/erp/v1/sales/salesOrder/businessSelect/dialogSearch',
      expect.objectContaining({ corpid: 'demo-corp', keyword: '', pageNum: 1, pageSize: 20 }),
    )
  })

  it('supports multiple selection through the registered product provider', async () => {
    postMock.mockResolvedValue({
      list: [
        { id: 1001, label: 'SKU-001 红色款' },
        { id: 1002, label: 'SKU-002 蓝色款' },
      ],
    })
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'items.skuId',
        config: { businessCode: 'PRODUCT_SKU', multiple: true },
      },
    })

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-dialog-option-id="1001"]').trigger('click')
    await wrapper.get('[data-dialog-option-id="1002"]').trigger('click')
    await wrapper.get('[data-action="confirm-business-select"]').trigger('click')

    expect(wrapper.emitted('selected-multiple')?.[0]?.[0]).toEqual([
      expect.objectContaining({ id: 1001 }),
      expect.objectContaining({ id: 1002 }),
    ])
  })
})
