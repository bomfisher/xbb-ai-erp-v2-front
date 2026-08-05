import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PurchaseRequestItemListPage from './requestItem/PurchaseRequestItemListPage.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('PurchaseRequestItemListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads common meta and request-item list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'skuCodeSnapshot', attrName: '物料编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [
          { attr: 'main.lineNo', attrName: '行号', fieldType: '1', required: 0, editable: 1, itemList: [] },
          { attr: 'main.skuCodeSnapshot', attrName: '物料编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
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
      if (url.endsWith('/erp/v1/purchase/request-item/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, lineNo: 1, skuCodeSnapshot: 'SKU-REQ-001', requestQty: 10 }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(PurchaseRequestItemListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('采购申请单行列表')
    expect(wrapper.text()).toContain('物料编码')
    expect(wrapper.text()).toContain('SKU-REQ-001')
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
