import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BusinessDataSelectField from './BusinessDataSelectField.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('BusinessDataSelectField', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads current option by id and renders inline clear and select actions', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: { id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: 2001,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          requestPayload: { corpid: 'demo-corp', userId: 'u-1' },
          placeholder: '请选择供应商',
          dialogTitle: '选择供应商',
        },
      },
    })
    await flushPromises()

    expect((wrapper.get('input[data-field="main.supplierId"]').element as HTMLInputElement).value).toBe('SUP-001 杭州供应商')
    expect(wrapper.get('[data-action="open-business-select"]').text()).toBe('添加')
    expect(wrapper.get('[data-action="clear-business-select"]').text()).toBe('×')
  })

  it('hides inline clear action when no value is selected', () => {
    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          requestPayload: { corpid: 'demo-corp' },
          dialogTitle: '选择供应商',
        },
      },
    })

    expect(wrapper.find('[data-action="clear-business-select"]').exists()).toBe(false)
    expect(wrapper.get('[data-action="open-business-select"]').text()).toBe('添加')
  })

  it('supports quick search and selecting an option', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/quickSearch')) {
        const body = JSON.parse(String(init?.body))
        expect(body).toEqual(expect.objectContaining({ keyword: '宁波', corpid: 'demo-corp' }))
        return ok({ code: '1', message: '', success: true, data: [{ id: 2002, code: 'SUP-002', name: '宁波供应商', label: 'SUP-002 宁波供应商' }] })
      }
      return ok({ code: '1', message: '', success: true, data: null })
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          quickSearchUrl: '/erp/v1/supplier/businessSelect/quickSearch',
          dialogSearchUrl: '/erp/v1/supplier/businessSelect/dialogSearch',
          getByIdUrl: '/erp/v1/supplier/businessSelect/getById',
          requestPayload: { corpid: 'demo-corp' },
        },
      },
    })

    await wrapper.get('input[data-field="main.supplierId"]').setValue('宁波')
    await flushPromises()
    await wrapper.get('[data-option-id="2002"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2002])
    expect(wrapper.emitted('selected')?.[0]?.[0]).toEqual(expect.objectContaining({ id: 2002, label: 'SUP-002 宁波供应商' }))
  })

  it('opens dialog, renders headers and selects an option from dialog results', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/dialogSearch')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ id: 2003, code: 'SUP-003', name: '上海供应商', label: 'SUP-003 上海供应商' }], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      return ok({ code: '1', message: '', success: true, data: null })
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          requestPayload: { corpid: 'demo-corp' },
          dialogTitle: '选择供应商',
        },
      },
    })

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('选择供应商')
    expect(wrapper.text()).toContain('编码')
    expect(wrapper.text()).toContain('名称')

    await wrapper.get('[data-dialog-option-id="2003"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2003])
  })

  it('closes dialog, resets dialog keyword and supports clearing selection', async () => {
    const dialogBodies: Array<Record<string, unknown>> = []
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: { id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' } })
      }
      if (url.endsWith('/erp/v1/supplier/businessSelect/dialogSearch')) {
        dialogBodies.push(JSON.parse(String(init?.body)))
        return ok({ code: '1', message: '', success: true, data: { list: [{ id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' }], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      return ok({ code: '1', message: '', success: true, data: null })
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: 2001,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          requestPayload: { corpid: 'demo-corp' },
          dialogTitle: '选择供应商',
        },
      },
    })
    await flushPromises()

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-action="close-business-select"]').trigger('click')
    expect(wrapper.find('.business-select-field__dialog-mask').exists()).toBe(false)

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(dialogBodies.at(-1)).toEqual(expect.objectContaining({ keyword: '' }))

    await wrapper.get('[data-action="clear-business-select"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([null])
    expect((wrapper.get('input[data-field="main.supplierId"]').element as HTMLInputElement).value).toBe('')
  })

  it('supports dialog keyword search with independent input and query action', async () => {
    const dialogBodies: Array<Record<string, unknown>> = []
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/dialogSearch')) {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>
        dialogBodies.push(body)
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            list: body.keyword === '宁波'
              ? [{ id: 2002, code: 'SUP-002', name: '宁波供应商', label: 'SUP-002 宁波供应商' }]
              : [{ id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      return ok({ code: '1', message: '', success: true, data: null })
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'main.supplierId',
        config: {
          businessType: 'supplier',
          requestPayload: { corpid: 'demo-corp' },
          dialogTitle: '选择供应商',
        },
      },
    })
    await flushPromises()

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    expect(dialogBodies[0]).toEqual(expect.objectContaining({ keyword: '' }))

    await wrapper.get('[data-field="dialog-keyword"]').setValue('宁波')
    await wrapper.get('[data-action="search-business-select"]').trigger('click')
    await flushPromises()

    expect(dialogBodies.at(-1)).toEqual(expect.objectContaining({ keyword: '宁波', corpid: 'demo-corp' }))
    expect(wrapper.text()).toContain('SUP-002')
  })

  it('supports multiple dialog selection and confirm', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/businessSelect/dialogSearch')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            list: [
              { id: 1001, code: 'SKU-001', name: '红色款', label: 'SKU-001 红色款', linePatch: { skuId: 1001 } },
              { id: 1002, code: 'SKU-002', name: '蓝色款', label: 'SKU-002 蓝色款', linePatch: { skuId: 1002 } },
            ],
            pageHelper: { page: 1, count: 2, hasLeft: false, hasRight: false },
          },
        })
      }
      return ok({ code: '1', message: '', success: true, data: null })
    })

    const wrapper = mount(BusinessDataSelectField, {
      props: {
        modelValue: null,
        dataField: 'items.skuId',
        config: {
          businessType: 'product-sku',
          requestPayload: { corpid: 'demo-corp' },
          multiple: true,
        },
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

function ok(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => payload,
  }
}
