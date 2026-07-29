import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CustomerCreateDrawer from './CustomerCreateDrawer.vue'
import CustomerListPage from './CustomerListPage.vue'

const fetchMock = vi.fn()
const confirmMock = vi.fn(() => true)

vi.stubGlobal('fetch', fetchMock)
vi.stubGlobal('confirm', confirmMock)

describe('CustomerListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
    confirmMock.mockReset()
    confirmMock.mockReturnValue(true)
    vi.useRealTimers()
  })

  it('loads common meta and customer list data', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'customerCode', attrName: '客户编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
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
      if (url.endsWith('/erp/v1/common/list/rowAction')) {
        return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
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
    expect(wrapper.findAll('[data-testid="persistent-filter-row"]').length).toBeGreaterThan(0)
    expect(wrapper.find('.customer-list-page__table-card').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__pagination').exists()).toBe(true)
    expect(wrapper.find('.customer-list-page__toolbar .brand-btn').text()).toBe('新增')
    expect(wrapper.find('.customer-list-page__hero .ghost-btn').text()).toBe('导出')
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/common/list/rowAction',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(wrapper.find('th[data-column="row-actions"]').text()).toContain('操作')
    expect(fetchMock).toHaveBeenCalledTimes(6)
  })

  it('opens create drawer and requests addItem after clicking ADD', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'customerCode', attrName: '客户编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'EXPORT', buttonName: '导出', sort: 20, actionCode: 'EXPORT' }] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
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

  it('opens edit drawer with row action and requests updateItem with correct customerId', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'customerCode', attrName: '客户编码', fieldType: 'TEXT', supportedSymbols: ['EQ', 'CONTAINS'], itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [{ attr: 'main.customerCode', attrName: '客户编码', fieldType: '1', required: 0, editable: 1, itemList: [] }] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: null,
          list: [{ id: 1, customerCode: 'CUST-001', customerName: '杭州客户' }],
          pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
        } })
      }
      if (url.endsWith('/erp/v1/customer/updateItem')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          id: '1',
        }))
        return ok({ code: '1', message: '', success: true, data: {
          headList: [{ attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
          data: {
            main: { id: 1, customerName: '杭州客户' },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
            sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('[data-row-action="EDIT"]').trigger('click')
    await flushPromises()
    await flushPromises()

    expect(wrapper.text()).toContain('客户编辑')
    expect(wrapper.get('input[data-field="main.customerName"]').element).toHaveProperty('value', '杭州客户')
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/customer/updateItem',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('loads edit payload when drawer opens in edit mode', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/customer/updateItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [{ attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
          data: {
            main: { id: 1, customerName: '杭州客户' },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
            sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerCreateDrawer, {
      props: {
        open: true,
        mode: 'edit',
        customerId: 1,
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('客户编辑')
    expect(wrapper.get('input[data-field="main.customerName"]').element).toHaveProperty('value', '杭州客户')
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/customer/updateItem',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('loads create payload when drawer opens in create mode', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [{ attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
          data: {
            main: { customerName: '默认客户' },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
            sectionState: { contacts: 0, addresses: 0, bankAccounts: 0, invoiceProfiles: 0 },
          },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerCreateDrawer, {
      props: {
        open: true,
        mode: 'create',
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('客户新建')
    expect(wrapper.get('input[data-field="main.customerName"]').element).toHaveProperty('value', '默认客户')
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
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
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

  it('renders editable inputs for main fields and add buttons for advanced sections', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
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
    expect(wrapper.find('input[data-field="contacts.contactName"]').exists()).toBe(false)
    expect(wrapper.find('input[data-field="addresses.detailAddress"]').exists()).toBe(false)
    expect(wrapper.find('input[data-field="bankAccounts.accountName"]').exists()).toBe(false)
    expect(wrapper.find('input[data-field="invoiceProfiles.invoiceTitle"]').exists()).toBe(false)
    expect(wrapper.get('[data-action="add-section-row"][data-section-key="contacts"]').text()).toContain('添加联系人')
    expect(wrapper.get('[data-action="add-section-row"][data-section-key="addresses"]').text()).toContain('添加地址')
    expect(wrapper.get('[data-action="add-section-row"][data-section-key="bankAccounts"]').text()).toContain('添加银行账户')
    expect(wrapper.get('[data-action="add-section-row"][data-section-key="invoiceProfiles"]').text()).toContain('添加开票信息')
  })

  it('shows draft actions and submits draft and final payloads', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'contacts.contactName', attrName: '联系人姓名', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerName: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      if (url.endsWith('/erp/v1/customer/saveDraft')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          main: expect.objectContaining({ customerName: '草稿客户' }),
          ext: {
            contacts: [{ contactName: '张三' }],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
          draftMeta: expect.any(Object),
        }))
        return ok({ code: '1', message: '', success: true, data: { draftCode: 'draft-001' } })
      }
      if (url.endsWith('/erp/v1/customer/saveAndSubmit')) {
        expect(JSON.parse(String(init?.body))).toEqual(expect.objectContaining({
          corpid: 'demo-corp',
          userId: '115014265324309213',
          main: expect.objectContaining({ customerName: '草稿客户' }),
          ext: {
            contacts: [{ contactName: '张三' }],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
          draftMeta: expect.objectContaining({ draftCode: 'draft-001' }),
        }))
        return ok({ code: '1', message: '', success: true, data: {} })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('查看草稿')
    expect(wrapper.text()).toContain('保存草稿')
    expect(wrapper.text()).toContain('正式保存')

    await wrapper.get('input[data-field="main.customerName"]').setValue('草稿客户')
    await wrapper.get('[data-action="add-section-row"][data-section-key="contacts"]').trigger('click')
    await wrapper.get('input[data-field="contacts.contactName"]').setValue('张三')

    await wrapper.get('[data-action="save-draft"]').trigger('click')
    await flushPromises()

    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/customer/saveDraft',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/customer/saveAndSubmit',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows business error toast when submit returns success false', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerName: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      if (url.endsWith('/erp/v1/customer/saveAndSubmit')) {
        return ok({ code: 4001, message: '客户名称不能为空', success: false, data: null })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('.customer-create-drawer__toast').text()).toContain('客户名称不能为空')
    expect(wrapper.get('[data-toast-close]').text()).toContain('关闭')
    expect(wrapper.text()).toContain('客户新建')
  })

  it('hides business error toast after close and timeout', async () => {
    vi.useFakeTimers()

    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerName: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      if (url.endsWith('/erp/v1/customer/saveAndSubmit')) {
        return ok({ code: 4001, message: '客户名称不能为空', success: false, data: null })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('.customer-create-drawer__toast').exists()).toBe(true)

    await wrapper.get('[data-toast-close]').trigger('click')
    await flushPromises()

    expect(wrapper.find('.customer-create-drawer__toast').exists()).toBe(false)

    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('.customer-create-drawer__toast').exists()).toBe(true)

    vi.advanceTimersByTime(3000)
    await flushPromises()

    expect(wrapper.find('.customer-create-drawer__toast').exists()).toBe(false)
  })

  it('loads draft list and fills form after selecting a draft', async () => {
    fetchMock.mockImplementation(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [{ buttonCode: 'ADD', buttonName: '新增', sort: 10, actionCode: 'ADD' }] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      if (url.endsWith('/erp/v1/customer/addItem')) {
        return ok({ code: '1', message: '', success: true, data: {
          headList: [
            { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
            { attr: 'contacts.contactName', attrName: '联系人姓名', fieldType: '1', required: 0, editable: 1, itemList: [] },
          ],
          data: {
            main: { customerName: null },
            contacts: [],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
        } })
      }
      if (url.endsWith('/erp/v1/customer/draftList')) {
        return ok({ code: '1', message: '', success: true, data: [
          { draftCode: 'draft-001', draftTitle: '客户草稿A', customerName: '草稿客户A', customerCode: 'A001', updatedTime: 1720000000000 },
        ] })
      }
      if (url.endsWith('/erp/v1/customer/loadDraft')) {
        return ok({ code: '1', message: '', success: true, data: {
          main: { customerName: '草稿客户A' },
          ext: {
            contacts: [{ contactName: '李四' }],
            addresses: [],
            bankAccounts: [],
            invoiceProfiles: [],
          },
          draftMeta: { draftCode: 'draft-001', draftTitle: '客户草稿A', updatedTime: 1720000000000 },
        } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('.customer-list-page__toolbar .brand-btn').trigger('click')
    await flushPromises()

    await wrapper.get('[data-action="view-drafts"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('客户草稿A')

    await wrapper.get('[data-draft-code="draft-001"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('input[data-field="main.customerName"]').element).toHaveProperty('value', '草稿客户A')
    expect(wrapper.get('input[data-field="contacts.contactName"]').element).toHaveProperty('value', '李四')
  })

  it('posts only keyword and conditions to customer list', async () => {
    let listCallCount = 0

    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/erp/v1/common/list/filter')) {
        return ok({
          code: '1',
          message: '',
          success: true,
          data: {
            list: [
              {
                attr: 'customerName',
                attrName: '客户名称',
                fieldType: 'TEXT',
                supportedSymbols: ['CONTAINS'],
                itemList: [],
              },
            ],
          },
        })
      }
      if (url.endsWith('/erp/v1/common/list/header')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/topButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/bottomButton')) return ok({ code: '1', message: '', success: true, data: { list: [] } })
      if (url.endsWith('/erp/v1/common/list/rowAction')) return ok({ code: '1', message: '', success: true, data: { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] } })
      if (url.endsWith('/erp/v1/customer/list')) {
        listCallCount += 1
        if (listCallCount === 2) {
          expect(JSON.parse(String(init?.body))).toEqual({
            corpid: 'demo-corp',
            userId: '115014265324309213',
            pageNum: 1,
            pageSize: 20,
            keyword: '杭州',
            conditions: [{ attr: 'customerName', fieldType: 'TEXT', symbol: 'CONTAINS', value: ['客户'] }],
          })
        }
        return ok({ code: '1', message: '', success: true, data: { headList: null, list: [], pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false } } })
      }
      throw new Error(`unexpected url: ${url}`)
    })

    const wrapper = mount(CustomerListPage)
    await flushPromises()

    await wrapper.get('[data-testid="filter-keyword"]').setValue('杭州')
    await wrapper.get('[data-testid="condition-value-customerName-0"]').setValue('客户')
    await wrapper.get('.compact-filter form').trigger('submit')
    await flushPromises()

    expect(listCallCount).toBe(2)
  })

})

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => data,
  }
}
