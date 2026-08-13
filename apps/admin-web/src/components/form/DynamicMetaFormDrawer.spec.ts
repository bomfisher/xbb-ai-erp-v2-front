import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from './DynamicMetaFormDrawer.vue'

const adapter: DynamicFormAdapter = {
  loadForm: async () => ({
    headList: [{ attr: 'main.name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }],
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
})
