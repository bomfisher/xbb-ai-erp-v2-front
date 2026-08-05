import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PurchaseSourceRelationListPage from './sourceRelation/PurchaseSourceRelationListPage.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('PurchaseSourceRelationListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads common meta and source-relation list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'sourceDocType', attrName: '来源单据类型', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [
          { attr: 'main.sourceDocType', attrName: '来源单据类型', fieldType: '1', required: 0, editable: 1, itemList: [] },
          { attr: 'main.relationStatus', attrName: '关系状态', fieldType: '1', required: 0, editable: 1, itemList: [] },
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
      if (url.endsWith('/erp/v1/purchase/source-relation/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, sourceDocType: 'PURCHASE_REQUEST', relationStatus: 'ACTIVE', targetDocType: 'PURCHASE_ORDER' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(PurchaseSourceRelationListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('采购来源关系列表')
    expect(wrapper.text()).toContain('来源单据类型')
    expect(wrapper.text()).toContain('PURCHASE_REQUEST')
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
