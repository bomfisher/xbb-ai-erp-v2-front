import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn()
const pushMock = vi.fn()
const replaceMock = vi.fn()
const confirmMock = vi.fn(() => true)
const routeQuery = { view: 'sku', spuId: '101' } as Record<string, string>

vi.stubGlobal('fetch', fetchMock)
vi.stubGlobal('confirm', confirmMock)
vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')
  return {
    ...actual,
    useRoute: () => ({ query: routeQuery, fullPath: `/management/master/product-supplier-relations?view=${routeQuery.view}&spuId=${routeQuery.spuId ?? ''}` }),
    useRouter: () => ({ push: pushMock, replace: replaceMock }),
  }
})

import SkuSupplierRelationListPage from './SkuSupplierRelationListPage.vue'

describe('SkuSupplierRelationListPage', () => {
  beforeEach(() => {
    routeQuery.view = 'sku'
    routeQuery.spuId = '101'
    delete routeQuery.supplierId
    replaceMock.mockReset()
    pushMock.mockReset()
    confirmMock.mockReset()
    confirmMock.mockReturnValue(true)
  })

  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads sku options by spu and relation list with route context', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          spuId: 101,
        }))
        return ok({ code: '1', message: '', success: true, data: [{ skuId: 1001, skuCode: 'SKU-001', skuName: '红色款' }] })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          view: 'sku',
          spuId: 101,
          pageNum: 1,
        }))
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, skuCode: 'SKU-001', skuName: '红色款', supplierCode: 'SUP-001', supplierName: '杭州供应商', defaultFlag: 1, enableStatus: 1 }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('SKU-Supplier关系管理')
    expect(wrapper.text()).toContain('SKU-001')
    expect(wrapper.text()).toContain('杭州供应商')
    expect(wrapper.text()).toContain('当前商品范围')
  })

  it('opens create drawer after clicking create relation', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu')) {
        return ok({ code: '1', message: '', success: true, data: [{ skuId: 1001, skuCode: 'SKU-001', skuName: '红色款' }] })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/addItem')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({ spuId: 101 }))
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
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
                  requestPayload: { corpid: 'demo-corp', userId: '115014265324309213' },
                  dialogTitle: '选择供应商',
                },
              },
            ],
            data: { skuId: 1001, supplierId: 2001, defaultFlag: 0, enableStatus: 1 },
          },
        })
      }
      if (url.endsWith('/erp/v1/supplier/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: { id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    await wrapper.get('[data-action="create-relation"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('关系新建')
    expect(wrapper.get('[data-field="main.skuId"]').exists()).toBe(true)
    expect(wrapper.get('[data-field="main.supplierId"]').exists()).toBe(true)
  })

  it('opens history drawer from row more action', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu')) {
        return ok({ code: '1', message: '', success: true, data: [{ skuId: 1001, skuCode: 'SKU-001', skuName: '红色款' }] })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, skuCode: 'SKU-001', skuName: '红色款', supplierCode: 'SUP-001', supplierName: '杭州供应商', defaultFlag: 1, enableStatus: 1 }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/history')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({ id: 1 }))
        return ok({
          code: '1',
          message: '',
          success: true,
          data: [{ id: 11, operateType: 'UPDATE_TERM', operateTime: '2026-08-04 10:00:00' }],
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    await wrapper.get('[data-testid="row-actions-more"]').trigger('click')
    await wrapper.get('[data-row-action="HISTORY"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('关系历史')
    expect(wrapper.text()).toContain('UPDATE_TERM')
  })

  it('saves relation from drawer', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu')) {
        return ok({ code: '1', message: '', success: true, data: [{ skuId: 1001, skuCode: 'SKU-001', skuName: '红色款' }] })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/addItem')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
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
                  requestPayload: { corpid: 'demo-corp', userId: '115014265324309213' },
                  dialogTitle: '选择供应商',
                },
              },
            ],
            data: { skuId: 1001, supplierId: 2001, purchasePrice: '10.50', defaultFlag: 0, enableStatus: 1 },
          },
        })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/save')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          skuId: 1001,
          supplierId: 2001,
          purchasePrice: '12.80',
        }))
        return ok({ code: '1', message: '', success: true, data: { ok: 1 } })
      }
      if (url.endsWith('/erp/v1/supplier/businessSelect/getById')) {
        return ok({ code: '1', message: '', success: true, data: { id: 2001, code: 'SUP-001', name: '杭州供应商', label: 'SUP-001 杭州供应商' } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    await wrapper.get('[data-action="create-relation"]').trigger('click')
    await flushPromises()

    await wrapper.get('[data-field="main.purchasePrice"]').setValue('12.80')
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/erp/v1/product/sku-supplier-relation/save', expect.objectContaining({ method: 'POST' }))
  })

  it('shows back action for supplier context and returns to supplier list', async () => {
    routeQuery.view = 'supplier'
    delete routeQuery.spuId
    routeQuery.supplierId = '2001'
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('返回供应商列表')
    await wrapper.get('[data-action="back-to-context"]').trigger('click')

    expect(pushMock).toHaveBeenCalledWith({ name: 'supplier-list' })
  })

  it('executes set default action from row more menu', async () => {
    let listCallCount = 0
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu')) {
        return ok({ code: '1', message: '', success: true, data: [{ skuId: 1001, skuCode: 'SKU-001', skuName: '红色款' }] })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/list')) {
        listCallCount += 1
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, skuCode: 'SKU-001', skuName: '红色款', supplierCode: 'SUP-001', supplierName: '杭州供应商', defaultFlag: listCallCount > 1 ? 1 : 0, enableStatus: 1 }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      if (url.endsWith('/erp/v1/product/sku-supplier-relation/setDefault')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({ id: 1 }))
        return ok({ code: '1', message: '', success: true, data: { ok: 1 } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SkuSupplierRelationListPage)
    await flushPromises()

    await wrapper.get('[data-testid="row-actions-more"]').trigger('click')
    await wrapper.get('[data-row-action="SET_DEFAULT"]').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/erp/v1/product/sku-supplier-relation/setDefault', expect.objectContaining({ method: 'POST' }))
  })
})

function ok(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => payload,
  }
}
