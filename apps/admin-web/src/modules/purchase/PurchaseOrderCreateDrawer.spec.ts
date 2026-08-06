import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PurchaseOrderCreateDrawer from './order/PurchaseOrderCreateDrawer.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('PurchaseOrderCreateDrawer', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads create payload when drawer opens in create mode', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/purchase/order/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.orderNo', attrName: '订单号', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'items', attrName: '产品明细', fieldType: '50', required: 1, editable: 1, itemList: [], subField: [
              { attr: 'skuCodeSnapshot', attrName: '物料编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
            ] },
          ],
          data: {
            main: { orderNo: 'PO-001' },
            items: [{ skuCodeSnapshot: 'SKU-001' }],
            sectionState: { items: 1 },
          },
        } })
      }
      if (url.endsWith('/erp/v1/product/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: null })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(PurchaseOrderCreateDrawer, {
      props: {
        open: true,
        mode: 'create',
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('采购订单新建')
    expect(wrapper.get('input[data-field="main.orderNo"]').element).toHaveProperty('value', 'PO-001')
    expect(wrapper.get('input[data-field="items.skuCodeSnapshot"]').element).toHaveProperty('value', 'SKU-001')
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/purchase/order/addItem',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('supports selecting products into order detail rows', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/purchase/order/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.orderNo', attrName: '订单号', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'items', attrName: '产品明细', fieldType: '50', required: 1, editable: 1, itemList: [], subField: [
              { attr: 'skuId', attrName: '产品', fieldType: '12', required: 1, editable: 1, itemList: [], businessSelectConfig: { businessType: 'product-sku', productType: 'product-sku', businessCode: 'PURCHASE_ORDER', requestPayload: { corpid: 'demo-corp', businessCode: 'PURCHASE_ORDER' }, multiple: true } },
              { attr: 'skuCodeSnapshot', attrName: '物料编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
            ] },
          ],
          data: {
            main: { orderNo: 'PO-001' },
            items: [{ skuId: null, skuCodeSnapshot: null }],
            sectionState: { items: 1 },
          },
        } })
      }
      if (url.endsWith('/erp/v1/product/businessSelect/dialogSearch')) {
        return ok({ code: '1', message: '', success: true, data: {
          list: [
            { id: 1001, label: 'SKU-001 红色款', linePatch: { skuId: 1001, skuCodeSnapshot: 'SKU-001' } },
            { id: 1002, label: 'SKU-002 蓝色款', linePatch: { skuId: 1002, skuCodeSnapshot: 'SKU-002' } },
          ],
          pageHelper: { page: 1, count: 2, hasLeft: false, hasRight: false },
        } })
      }
      if (url.endsWith('/erp/v1/product/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: null })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(PurchaseOrderCreateDrawer, {
      props: {
        open: true,
        mode: 'create',
      },
    })
    await flushPromises()

    await wrapper.get('[data-action="open-business-select"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-dialog-option-id="1001"]').trigger('click')
    await wrapper.get('[data-dialog-option-id="1002"]').trigger('click')
    await wrapper.get('[data-action="confirm-business-select"]').trigger('click')
    await flushPromises()

    const skuCodeInputs = wrapper.findAll('input[data-field="items.skuCodeSnapshot"]')
    expect(skuCodeInputs).toHaveLength(2)
    expect((skuCodeInputs[0].element as HTMLInputElement).value).toBe('SKU-001')
    expect((skuCodeInputs[1].element as HTMLInputElement).value).toBe('SKU-002')
  })
})

function ok(payload: unknown) {
  return {
    ok: true,
    json: async () => payload,
  }
}
