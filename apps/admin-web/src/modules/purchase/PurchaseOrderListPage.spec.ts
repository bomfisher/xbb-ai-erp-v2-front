import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PurchaseOrderListPage from './order/PurchaseOrderListPage.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('PurchaseOrderListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads common meta and purchase order list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'orderNo', attrName: '订单号', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [
          { attr: 'main.orderNo', attrName: '订单号', fieldType: '1', required: 0, editable: 1, itemList: [] },
          { attr: 'main.bizStatus', attrName: '业务状态', fieldType: '1', required: 0, editable: 1, itemList: [] },
        ] } })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      }
      if (url.endsWith('/erp/v1/common/list/bottomButton')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      }
      if (url.endsWith('/erp/v1/common/list/rowAction')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      }
      if (url.endsWith('/erp/v1/purchase/order/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, orderNo: 'PO-001', bizStatus: '草稿', vendorNameSnapshot: '供应商A' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(PurchaseOrderListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('采购订单列表')
    expect(wrapper.text()).toContain('订单号')
    expect(wrapper.text()).toContain('PO-001')
    expect(wrapper.text()).toContain('新增')
    expect(wrapper.text()).toContain('导出')
  })
})

function ok(payload: unknown) {
  return {
    ok: true,
    json: async () => payload,
  }
}
