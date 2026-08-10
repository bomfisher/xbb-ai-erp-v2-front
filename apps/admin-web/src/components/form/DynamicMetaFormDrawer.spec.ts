import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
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
})
