import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ProductCreateDrawer from './ProductCreateDrawer.vue'
import ProductListPage from './ProductListPage.vue'

const pushMock = vi.fn()
vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')
  return {
    ...actual,
    useRouter: () => ({ push: pushMock }),
  }
})

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('ProductListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
    pushMock.mockReset()
    vi.useRealTimers()
  })

  it('loads product common meta and product list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [
          { attr: 'main.spuCode', attrName: '商品编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
          { attr: 'main.spuName', attrName: '商品名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
        ] } })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/product/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ spuId: 1, spuCode: 'SPU-001', spuName: '测试商品' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('商品编码')
    expect(wrapper.text()).toContain('新增')
    expect(wrapper.text()).toContain('SPU-001')
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('opens create drawer and requests addItem after clicking ADD', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.spuCode', attrName: '商品编码', fieldType: '1', required: 1, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/product/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/product/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.spuCode', attrName: '商品编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
            { attr: 'main.enableSpec', attrName: '启用规格', fieldType: '19', required: 1, editable: 1, itemList: [{ value: '1', text: '启用' }, { value: '0', text: '不启用' }] },
            { attr: 'skus.skuCode', attrName: 'SKU编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { spuCode: 'SPU-001', enableSpec: '0' },
            skus: [{ skuCode: 'SKU-001' }],
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductListPage)
    await flushPromises()

    await wrapper.get('.product-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('商品新建')
    expect(wrapper.get('input[data-field="main.spuCode"]').element).toHaveProperty('value', 'SPU-001')
    expect(wrapper.get('[data-field="main.enableSpec"]').attributes('aria-checked')).toBe('false')
    expect(wrapper.get('input[data-field="skus.skuCode"]').element).toHaveProperty('value', 'SKU-001')
  })

  it('opens edit drawer with row action and requests updateItem', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.spuCode', attrName: '商品编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/product/list')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: null,
          list: [{ spuId: 1, spuCode: 'SPU-001', spuName: '测试商品' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
        } })
      }
      if (url.endsWith('/erp/v1/product/updateItem')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({ corpid: 'demo-corp', userId: '115014265324309213', id: 1 }))
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.spuCode', attrName: '商品编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
            { attr: 'main.enableSpec', attrName: '启用规格', fieldType: '19', required: 1, editable: 1, itemList: [{ value: '1', text: '启用' }, { value: '0', text: '不启用' }] },
            { attr: 'skus.skuCode', attrName: 'SKU编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { spuCode: 'SPU-001', enableSpec: '0' },
            skus: [{ skuCode: 'SKU-001' }],
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductListPage)
    await flushPromises()

    await wrapper.get('[data-row-action="EDIT"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('商品编辑')
    expect(wrapper.get('input[data-field="main.spuCode"]').element).toHaveProperty('value', 'SPU-001')
  })

  it('saves draft and final payloads with spu plus sku array', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.spuCode', attrName: '商品编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
            { attr: 'main.enableSpec', attrName: '启用规格', fieldType: '19', required: 1, editable: 1, itemList: [{ value: '1', text: '启用' }, { value: '0', text: '不启用' }] },
            { attr: 'skus.skuCode', attrName: 'SKU编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { spuCode: 'SPU-001', enableSpec: '0' },
            skus: [{ skuCode: 'SKU-001' }],
          },
        } })
      }
      if (url.endsWith('/erp/v1/product/saveDraft')) {
        const body = JSON.parse(String(init?.body))
        expect(body.main.spuCode).toBe('SPU-001')
        expect(body.skus).toHaveLength(1)
        expect(body.skus[0].skuCode).toBe('SKU-001')
        return ok({ code: '1', message: '', success: true, data: { draftId: 10 } })
      }
      if (url.endsWith('/erp/v1/product/saveAndSubmit')) {
        const body = JSON.parse(String(init?.body))
        expect(body.main.spuCode).toBe('SPU-001')
        expect(body.skus).toHaveLength(1)
        expect(body.skus[0].skuCode).toBe('SKU-001')
        return ok({ code: '1', message: '', success: true, data: { ok: 1 } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductCreateDrawer, { props: { open: true, mode: 'create' } })
    await flushPromises()

    await wrapper.get('[data-action="save-draft"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/erp/v1/product/saveDraft', expect.objectContaining({ method: 'POST' }))
    expect(fetchMock).toHaveBeenCalledWith('/erp/v1/product/saveAndSubmit', expect.objectContaining({ method: 'POST' }))
  })

  it('keeps single-sku mode when enableSpec is off and allows multi-sku when enabled', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/product/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.spuCode', attrName: '商品编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
            { attr: 'main.enableSpec', attrName: '启用规格', fieldType: '19', required: 1, editable: 1, itemList: [{ value: '1', text: '启用' }, { value: '0', text: '不启用' }] },
            { attr: 'skus.skuCode', attrName: 'SKU编码', fieldType: 'input', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { spuCode: 'SPU-001', enableSpec: '0' },
            skus: [{ skuCode: 'SKU-001' }],
          },
        } })
      }
      if (url.endsWith('/erp/v1/product/saveDraft')) {
        const body = JSON.parse(String(init?.body))
        expect(body.main.enableSpec).toBe('1')
        expect(body.skus).toHaveLength(2)
        return ok({ code: '1', message: '', success: true, data: { draftId: 10 } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductCreateDrawer, { props: { open: true, mode: 'create' } })
    await flushPromises()

    expect(wrapper.findAll('.product-create-drawer__sku-row')).toHaveLength(1)
    expect(wrapper.get('[data-action="add-sku-row"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('[data-action="remove-sku-row-0"]').attributes('disabled')).toBeDefined()

    await wrapper.get('[data-field="main.enableSpec"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-field="main.enableSpec"]').attributes('aria-checked')).toBe('true')
    expect(wrapper.get('[data-action="add-sku-row"]').attributes('disabled')).toBeUndefined()

    await wrapper.get('[data-action="add-sku-row"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('.product-create-drawer__sku-row')).toHaveLength(2)
    expect(wrapper.get('[data-action="remove-sku-row-0"]').attributes('disabled')).toBeUndefined()

    await wrapper.get('[data-action="save-draft"]').trigger('click')
    await flushPromises()
  })

  it('navigates to sku supplier relation page from row more action', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.spuCode', attrName: '商品编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/product/list')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: null,
          list: [{ spuId: 1, spuCode: 'SPU-001', spuName: '测试商品' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(ProductListPage)
    await flushPromises()

    await wrapper.get('[data-testid="row-actions-more"]').trigger('click')
    await wrapper.get('[data-row-action="SUPPLIER_RELATION"]').trigger('click')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'sku-supplier-relation-list',
      query: { view: 'sku', spuId: '1' },
    })
  })
})

function ok(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => data,
  }
}
