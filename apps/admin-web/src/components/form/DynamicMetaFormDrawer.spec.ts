import { flushPromises, mount } from '@vue/test-utils'
import { ElMessageBox } from 'element-plus'
import { describe, expect, it, vi } from 'vitest'
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from './DynamicMetaFormDrawer.vue'

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }))

vi.mock('@xbb-erp/api-sdk', () => ({ post: postMock }))

const adapter: DynamicFormAdapter = {
  loadForm: async () => ({
    headList: [{ attr: 'main.name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
    formSections: [{ key: 'basic', title: '基本信息', order: 10, fields: ['main.name'] }],
    data: { main: { name: '测试数据' } },
  }),
  saveAndSubmit: async () => undefined,
}

describe('DynamicMetaFormDrawer', () => {
  it('loads and renders fields through the supplied adapter', async () => {
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter,
      },
    })

    await flushPromises()

    expect(wrapper.text()).toContain('新建测试')
    expect(wrapper.text()).toContain('基本信息')
    expect((wrapper.get('input[data-field="main.name"]').element as HTMLInputElement).value).toBe('测试数据')
  })

  it('applies the consumer selection fill patch', async () => {
    const resolveSelectionFill = async () => ({ patch: { 'main.parentName': '父级DEMO' } })
    const dataIdField = {
      attr: 'main.dataId',
      attrName: '关联DEMO',
      fieldType: '16',
      required: 1,
      editable: 1,
      itemList: [],
      businessSelectConfig: { businessType: 'supplier' },
      selectionFillConfig: { enabled: true },
    }
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [dataIdField, { attr: 'main.parentName', attrName: '父级名称', fieldType: '1', required: 0, editable: 1, itemList: [] }],
            data: { main: { parentName: '' } },
          }),
          resolveSelectionFill,
        },
      },
    })

    await flushPromises()
    wrapper.findComponent({ name: 'DynamicFormSection' }).vm.$emit('selected', { id: 100 }, dataIdField, 0)
    await flushPromises()

    expect((wrapper.get('input[data-field="main.parentName"]').element as HTMLInputElement).value).toBe('父级DEMO')
  })

  it('选择销售订单回填产品仓库后刷新即时库存', async () => {
    const resolveItemStock = vi.fn().mockResolvedValue(36)
    const salesOrderField = {
      attr: 'main.salesOrderId', attrName: '销售订单', fieldType: '16', required: 1, editable: 1, itemList: [],
      businessSelectConfig: { businessCode: 'SALES_ORDER' }, selectionFillConfig: { enabled: true },
    }
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建销售出库单',
        updateTitle: '编辑销售出库单',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [salesOrderField],
            linkageConfig: { itemStock: { tableAttr: 'items', skuAttr: 'skuId', warehouseAttr: 'warehouseId', stockAttr: 'stockQty' } },
            data: { main: {}, items: [] },
          }),
          resolveSelectionFill: async () => ({ patch: { items: [{ skuId: 10, warehouseId: 3, stockQty: null }] } }),
          resolveItemStock,
        },
      },
    })

    await flushPromises()
    wrapper.findComponent({ name: 'DynamicFormSection' }).vm.$emit('selected', { id: 101 }, salesOrderField, 0)
    await flushPromises()

    expect(resolveItemStock).toHaveBeenCalledWith(10, 3)
    expect((wrapper.vm as any).formData.items[0].stockQty).toBe(36)
  })

  it('在新建时回填来源单据并锁定指定字段', async () => {
    const resolveSelectionFill = vi.fn().mockResolvedValue({
      patch: {
        'main.salesOrderId': 101,
        'main.customerId': 202,
        items: [{ skuId: 301, warehouseId: 401, stockQty: null, qty: 2 }],
      },
    })
    const resolveItemStock = vi.fn().mockResolvedValue(27)
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        initialSelection: { fieldAttr: 'main.salesOrderId', referenceId: 101 },
        readonlyFieldAttrs: ['main.salesOrderId', 'main.customerId'],
        createTitle: '新建销售出库单',
        updateTitle: '编辑销售出库单',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [
              { attr: 'main.salesOrderId', attrName: '销售订单', fieldType: '1', required: 1, editable: 1, itemList: [] },
              { attr: 'main.customerId', attrName: '客户', fieldType: '1', required: 1, editable: 1, itemList: [] },
            ],
            linkageConfig: { itemStock: { tableAttr: 'items', skuAttr: 'skuId', warehouseAttr: 'warehouseId', stockAttr: 'stockQty' } },
            data: { main: {}, items: [] },
          }),
          resolveSelectionFill,
          resolveItemStock,
        },
      },
    })

    await flushPromises()

    expect(resolveSelectionFill).toHaveBeenCalledWith('main.salesOrderId', 101)
    expect((wrapper.get('input[data-field="main.salesOrderId"]').element as HTMLInputElement).value).toBe('101')
    expect((wrapper.get('input[data-field="main.salesOrderId"]').element as HTMLInputElement).disabled).toBe(true)
    expect(resolveItemStock).toHaveBeenCalledWith(301, 401)
    expect((wrapper.vm as any).formData.items).toEqual([{ skuId: 301, warehouseId: 401, stockQty: 27, qty: 2 }])
  })

  it('does not request selection fill when metadata does not enable it', async () => {
    const resolveSelectionFill = vi.fn()
    const dataIdField = {
      attr: 'main.dataId',
      attrName: '关联供应商',
      fieldType: '16',
      required: 1,
      editable: 1,
      itemList: [],
      businessSelectConfig: { businessType: 'supplier' },
    }
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({ headList: [dataIdField], data: { main: {} } }),
          resolveSelectionFill,
        },
      },
    })

    await flushPromises()
    wrapper.findComponent({ name: 'DynamicFormSection' }).vm.$emit('selected', { id: 100 }, dataIdField, 0)
    await flushPromises()

    expect(resolveSelectionFill).not.toHaveBeenCalled()
  })

  it('在产品或仓库变更时刷新子档即时库存', async () => {
    const resolveItemStock = vi.fn().mockResolvedValue(36)
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [{
              attr: 'items', attrName: '产品明细', fieldType: '49', required: 1, editable: 1, itemList: [],
              subField: [
                { attr: 'skuId', attrName: '产品', fieldType: '50', required: 1, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'PRODUCT_SKU' } },
                { attr: 'warehouseId', attrName: '仓库', fieldType: '16', required: 0, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'WAREHOUSE' } },
                { attr: 'stockQty', attrName: '即时库存', fieldType: '5', required: 0, editable: 0, itemList: [] },
              ],
            }],
            linkageConfig: { itemStock: { tableAttr: 'items', skuAttr: 'skuId', warehouseAttr: 'warehouseId', stockAttr: 'stockQty' } },
            data: { main: {}, items: [{ skuId: 10, warehouseId: 3, stockQty: null }] },
          }),
          resolveItemStock,
        },
      },
    })

    await flushPromises()
    wrapper.findComponent({ name: 'DynamicFormSection' }).vm.$emit('selected', { id: 10 }, { attr: 'skuId' }, 0)
    await flushPromises()

    expect(resolveItemStock).toHaveBeenCalledWith(10, 3)
    expect((wrapper.vm as any).formData.items[0].stockQty).toBe(36)
  })

  it('在仓库变更时按新仓库刷新子档即时库存', async () => {
    const resolveItemStock = vi.fn().mockResolvedValue(18)
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [{ attr: 'main.name', attrName: '名称', fieldType: '1', required: 0, editable: 1, itemList: [] }],
            linkageConfig: { itemStock: { tableAttr: 'items', skuAttr: 'skuId', warehouseAttr: 'warehouseId', stockAttr: 'currentStock' } },
            data: { main: {}, items: [{ skuId: 10, warehouseId: 5, currentStock: null }] },
          }),
          resolveItemStock,
        },
      },
    })

    await flushPromises()
    wrapper.findComponent({ name: 'DynamicFormSection' }).vm.$emit('changed', { attr: 'warehouseId' }, 5, 3, 0)
    await flushPromises()

    expect(resolveItemStock).toHaveBeenLastCalledWith(10, 5)
    expect((wrapper.vm as any).formData.items[0].currentStock).toBe(18)
  })

  it('按发票明细实时计算行金额和表头金额', async () => {
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建销售发票',
        updateTitle: '编辑销售发票',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          loadForm: async () => ({
            headList: [],
            linkageConfig: {
              invoiceAmount: {
                tableAttr: 'lines',
                quantityAttr: 'quantity',
                unitPriceAttr: 'unitPrice',
                taxRateAttr: 'taxRate',
                untaxedAmountAttr: 'untaxedAmount',
                taxAmountAttr: 'taxAmount',
                amountAttr: 'amount',
                untaxedTargetAttr: 'main.untaxedAmount',
                taxTargetAttr: 'main.taxAmount',
                amountTargetAttr: 'main.amount',
              },
            },
            data: {
              main: {},
              lines: [
                { quantity: 2, unitPrice: 10, taxRate: 13 },
                { quantity: 3, unitPrice: 5, taxRate: 0 },
              ],
            },
          }),
        },
      },
    })

    await flushPromises()

    expect((wrapper.vm as any).formData.lines).toEqual([
      expect.objectContaining({ untaxedAmount: 20, taxAmount: 2.6, amount: 22.6 }),
      expect.objectContaining({ untaxedAmount: 15, taxAmount: 0, amount: 15 }),
    ])
    expect((wrapper.vm as any).formData.main).toEqual(
      expect.objectContaining({ untaxedAmount: 35, taxAmount: 2.6, amount: 37.6 }),
    )
  })

  it('keeps the form visible when saving fails', async () => {
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          ...adapter,
          saveAndSubmit: async () => { throw new Error('保存失败') },
        },
      },
    })

    await flushPromises()
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('input[data-field="main.name"]')).toBeTruthy()
    expect(wrapper.text()).not.toContain('保存失败')
  })

  it('按元数据规则在清空供应商时清空采购订单和产品', async () => {
    postMock.mockImplementation((url: string) => {
      if (url.endsWith('/getById')) return Promise.resolve({ id: 1, label: '已选数据' })
      return Promise.resolve([])
    })
    const saveAndSubmit = vi.fn()
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          loadForm: async () => ({
            headList: linkageHeadList(),
            linkageConfig: linkageConfig(),
            data: linkageFormData(),
          }),
          saveAndSubmit,
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[data-field="main.supplierId"]').setValue('')
    await flushPromises()
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(saveAndSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ main: expect.objectContaining({ supplierId: null, purchaseOrderId: null }), items: [] }),
      expect.any(String),
    )
  })

  it('按元数据规则在清空采购订单时清空产品', async () => {
    postMock.mockImplementation((url: string) => {
      if (url.endsWith('/getById')) return Promise.resolve({ id: 1, label: '已选数据' })
      return Promise.resolve([])
    })
    const saveAndSubmit = vi.fn()
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          loadForm: async () => ({ headList: linkageHeadList(), linkageConfig: linkageConfig(), data: linkageFormData() }),
          saveAndSubmit,
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[data-field="main.purchaseOrderId"]').setValue('')
    await flushPromises()
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(saveAndSubmit).toHaveBeenCalledWith(expect.objectContaining({ items: [] }), expect.any(String))
  })

  it('按元数据规则确认后同步表头仓库到所有产品', async () => {
    postMock.mockImplementation((url: string) => {
      if (url.endsWith('/getById')) return Promise.resolve({ id: 1, label: '已选数据' })
      if (url.endsWith('/quickSearch')) return Promise.resolve([{ id: 9, label: '九号仓' }])
      return Promise.resolve([])
    })
    const confirm = vi.spyOn(ElMessageBox, 'confirm').mockImplementation(
      () => Promise.resolve('confirm') as ReturnType<typeof ElMessageBox.confirm>,
    )
    const saveAndSubmit = vi.fn()
    const wrapper = mount(DynamicMetaFormDrawer, {
      props: {
        open: true,
        createTitle: '新建测试',
        updateTitle: '编辑测试',
        description: '字段由元数据驱动',
        adapter: {
          loadForm: async () => ({ headList: linkageHeadList(), linkageConfig: linkageConfig(), data: linkageFormData() }),
          saveAndSubmit,
        },
      },
    })
    await flushPromises()

    await wrapper.get('input[data-field="main.warehouseId"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-option-id="9"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-action="save-submit"]').trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledOnce()
    expect(saveAndSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ items: [expect.objectContaining({ warehouseId: 9 })] }),
      expect.any(String),
    )
    confirm.mockRestore()
  })
})

function linkageHeadList() {
  return [
    { attr: 'main.supplierId', attrName: '供应商', fieldType: '16', required: 1, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'SUPPLIER' } },
    { attr: 'main.purchaseOrderId', attrName: '采购订单', fieldType: '16', required: 1, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'PURCHASE_ORDER' } },
    { attr: 'main.warehouseId', attrName: '入库仓库', fieldType: '16', required: 0, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'WAREHOUSE' } },
    {
      attr: 'items', attrName: '入库产品', fieldType: '49', required: 0, editable: 1, itemList: [],
      subField: [{ attr: 'skuId', attrName: '产品', fieldType: '50', required: 1, editable: 1, itemList: [], businessSelectConfig: { businessCode: 'PRODUCT_SKU' } }],
    },
  ]
}

function linkageConfig() {
  return {
    warehouseSync: { headerAttr: 'main.warehouseId', tableAttr: 'items', itemAttr: 'warehouseId', message: '是否同步仓库' },
    clearRules: [
      { fieldAttr: 'main.supplierId', patch: { 'main.purchaseOrderId': null, items: [] } },
      { fieldAttr: 'main.purchaseOrderId', patch: { items: [] } },
    ],
  }
}

function linkageFormData() {
  return {
    main: { supplierId: 1, purchaseOrderId: 2, warehouseId: 3 },
    items: [{ skuId: 10, warehouseId: 3 }],
  }
}
