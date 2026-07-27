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
        return ok({ list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: 1 }] })
      }
      if (url.endsWith('/erp/v1/common/list/header')) {
        return ok({ list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] })
      }
      if (url.endsWith('/erp/v1/common/list/topButton')) {
        return ok({ list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] })
      }
      if (url.endsWith('/erp/v1/common/list/bottomButton')) {
        return ok({ list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] })
      }
      if (url.endsWith('/erp/v1/customer/list')) {
        return ok({
          headList: null,
          list: [{ id: 1, customerCode: 'CUST-001', customerName: '杭州客户' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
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
})

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => data,
  }
}
