import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CustomerListPage from './CustomerListPage.vue'

const fetchMock = vi.fn()

vi.stubGlobal('fetch', fetchMock)

describe('CustomerListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })

  it('loads common meta and customer list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: 1 }] } })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      }
      if (url.endsWith('/erp/v1/common/list/bottomButton')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      }
      if (url.endsWith('/erp/v1/customer/list')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            headList: null,
            list: [{ id: 1, customerCode: 'CUST-001', customerName: '杭州客户' }],
            pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
          },
        })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('客户编码')
    expect(wrapper.text()).toContain('新增')
    expect(wrapper.text()).toContain('导出')
    expect(wrapper.text()).toContain('CUST-001')
    expect(wrapper.find('.customer-list-page__hero').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__filters').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__table-card').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__pagination').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__toolbar .brand-btn').text()).toBe('新增')
    expect(wrapper.find('.customer-list-page__hero .ghost-btn').text()).toBe('导出')
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it('opens create drawer and requests addItem after clicking ADD', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: 1 }] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/customer/list')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: null,
          list: [{ id: 1, customerCode: 'CUST-001', customerName: '杭州客户' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
        } })
      }
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerName: '默认客户' },
            contacts: [{ contactName: '默认联系人' }],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('客户新建')
    expect(wrapper.get('input[data-field="main.customerName"]').element).toHaveProperty('value', '默认客户')
    expect(wrapper.get('input[data-field="contacts.contactName"]').element).toHaveProperty('value', '默认联系人')
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/customer/addItem',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows drawer error state and retries after reopening', async () => {
    let addItemCalls = 0
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/customer/addItem')) {
        addItemCalls += 1
        if (addItemCalls === 1) {
          return { ok: false, status: 500, json: async () => ({}) }
        }
        return ok({ code: '1', message: '', success: true, data: {
          headList: [],
          data: { main: {}, contacts: [], addresses: [], bankAccounts: [], invoiceProfiles: [] },
        } })
      }
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('请求失败：500')

    const cancelButtons = wrapper.findAll('.form-drawer__cancel')
    await cancelButtons[0].trigger('click')
    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(addItemCalls).toBe(2)
  })

  it('renders editable inputs for main fields and one empty row for advanced sections', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'main.ownerSalesId', attrName: '归属销售', fieldType: '12', required: 0, editable: 1, itemList: [] },
            { attr: 'main.bizStatus', attrName: '业务状态', fieldType: '8', required: 1, editable: 1, itemList: [{ itemCode: '1', itemName: '启用' }] },
            { attr: 'contacts.contactName', attrName: '联系人姓名', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'contacts.defaultFlag', attrName: '是否默认', fieldType: '11', required: 0, editable: 1, itemList: [] },
            { attr: 'addresses.detailAddress', attrName: '详细地址', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'addresses.defaultFlag', attrName: '是否默认', fieldType: '11', required: 0, editable: 1, itemList: [] },
            { attr: 'bankAccounts.accountName', attrName: '账户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'bankAccounts.defaultFlag', attrName: '是否默认', fieldType: '11', required: 0, editable: 1, itemList: [] },
            { attr: 'invoiceProfiles.invoiceTitle', attrName: '开票抬头', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'invoiceProfiles.defaultFlag', attrName: '是否默认', fieldType: '11', required: 0, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerCode: null, ownerSalesId: null, bizStatus: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(wrapper.find('input[data-field="main.customerCode"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="main.ownerSalesId"]').exists()).toBe(true)
    expect(wrapper.find('select[data-field="main.bizStatus"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="contacts.contactName"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="contacts.defaultFlag"][type="radio"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="addresses.detailAddress"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="addresses.defaultFlag"][type="radio"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="bankAccounts.accountName"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="bankAccounts.defaultFlag"][type="radio"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="invoiceProfiles.invoiceTitle"]').exists()).toBe(true)
    expect(wrapper.find('input[data-field="invoiceProfiles.defaultFlag"][type="radio"]').exists()).toBe(true)
  })
})

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => data,
  }
}
