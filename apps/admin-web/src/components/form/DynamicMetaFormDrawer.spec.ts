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
