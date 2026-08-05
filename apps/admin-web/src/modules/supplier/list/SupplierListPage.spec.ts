import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SupplierCreateDrawer from './SupplierCreateDrawer.vue'
import SupplierListPage from './SupplierListPage.vue'

const fetchMock = vi.fn()
const confirmMock = vi.fn(() => true)
const pushMock = vi.fn()

vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof import('vue-router')>('vue-router')
  return {
    ...actual,
    useRouter: () => ({ push: pushMock }),
  }
})

vi.stubGlobal('fetch', fetchMock)
vi.stubGlobal('confirm', confirmMock)

describe('SupplierListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
    confirmMock.mockReset()
    pushMock.mockReset()
    confirmMock.mockReturnValue(true)
    vi.useRealTimers()
  })

  it('loads common meta and supplier list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'supplierCode', attrName: '供应商编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.supplierCode', attrName: '供应商编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/supplier/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, supplierCode: 'SUP-001', supplierName: '杭州供应商' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SupplierListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('供应商编码')
    expect(wrapper.text()).toContain('新增')
    expect(wrapper.text()).toContain('导出')
    expect(wrapper.text()).toContain('SUP-001')
  })

  it('opens create drawer and requests addItem after clicking ADD', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'supplierCode', attrName: '供应商编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.supplierCode', attrName: '供应商编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/supplier/list')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: null,
          list: [{ id: 1, supplierCode: 'SUP-001', supplierName: '杭州供应商' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
        } })
      }
      if (url.endsWith('/erp/v1/supplier/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.supplierName', attrName: '供应商名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
          data: {
            main: { supplierName: '默认供应商' },
            contacts: [{ contactName: '默认联系人' }],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SupplierListPage)
    await flushPromises()

    await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('供应商新建')
    expect(wrapper.get('input[data-field="main.supplierName"]').element).toHaveProperty('value', '默认供应商')
    expect(wrapper.get('input[data-field="contacts.contactName"]').element).toHaveProperty('value', '默认联系人')
    expect(fetchMock).toHaveBeenCalledWith('/erp/v1/supplier/addItem', expect.objectContaining({ method: 'POST' }))
  })

  it('loads supplier draft list and fills form from draft detail', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/supplier/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/supplier/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [{ attr: 'main.supplierName', attrName: '供应商名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
          data: {
            main: { supplierName: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      if (url.endsWith('/erp/v1/supplier/draftList')) return ok({ code: '1', message: '', success: true, data: [{ draftCode: 'draft-001', draftTitle: '供应商草稿', supplierCode: 'SUP-001' }] })
      if (url.endsWith('/erp/v1/supplier/loadDraft')) {
        return ok({ code: '1', message: '', success: true, data: {
          main: { supplierName: '草稿供应商' },
          ext: { contacts: [], addresses: [], bankAccounts: [], invoiceProfiles: [] },
          sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
          draftMeta: { draftCode: 'draft-001', draftTitle: '供应商草稿', updatedTime: 123 },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SupplierListPage)
    await flushPromises()

    await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()
    await wrapper.get('[data-action="view-drafts"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('供应商草稿')

    await wrapper.get('[data-draft-code="draft-001"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('input[data-field="main.supplierName"]').element).toHaveProperty('value', '草稿供应商')
  })

  it('navigates to sku supplier relation page from row more action', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'supplierCode', attrName: '供应商编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.supplierCode', attrName: '供应商编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/supplier/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, supplierCode: 'SUP-001', supplierName: '杭州供应商' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(SupplierListPage)
    await flushPromises()

    await wrapper.get('[data-testid="row-actions-more"]').trigger('click')
    await wrapper.get('[data-row-action="SUPPLY_PRODUCT"]').trigger('click')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'sku-supplier-relation-list',
      query: { view: 'supplier', supplierId: '1' },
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
