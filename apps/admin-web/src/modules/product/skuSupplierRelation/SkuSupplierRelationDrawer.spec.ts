import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SkuSupplierRelationDrawer from './SkuSupplierRelationDrawer.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('SkuSupplierRelationDrawer', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('renders supplier business select with quick-search input and choose button', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/supplier/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: { id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationDrawer, {
      props: {
        open: true,
        mode: 'edit',
        payload: {
          headList: [
            {
              attr: 'main.skuId',
              attrName: 'SKU',
              fieldType: '8',
              required: 1,
              editable: 1,
              itemList: [{ value: 1001, text: 'SKU-001 红色款' }],
            },
            {
              attr: 'main.supplierId',
              attrName: '供应商',
              fieldType: '16',
              required: 1,
              editable: 1,
              itemList: [],
              businessSelectConfig: {
                businessType: 'supplier',
                requestPayload: { corpid: 'demo-corp', userId: 'u-1' },
                dialogTitle: '选择供应商',
              },
            },
          ],
          data: { id: 1, skuId: 1001, supplierId: 2001, defaultFlag: 0, enableStatus: 1 },
        },
      },
    })
    await flushPromises()

    expect(wrapper.get('input[data-field="main.supplierId"]').exists()).toBe(true)
    expect(wrapper.get('[data-action="open-business-select"]').text()).toContain('添加')
  })
})

function ok(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => payload,
  }
}
