import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import DynamicMetaListPage from './DynamicMetaListPage.vue'

describe('DynamicMetaListPage', () => {
  it('loads five metadata groups and renders the dynamic list', async () => {
    const fetchMeta = vi.fn().mockResolvedValue([
      { list: [{ attr: 'main.name', attrName: '名称', fieldType: 'TEXT', supportedSymbols: ['CONTAINS'], itemList: [] }] },
      { list: [{ attr: 'main.name', attrName: '名称', fieldType: '1', required: 1, editable: 1, itemList: [] }] },
      { list: [{ buttonCode: 'ADD', buttonName: '新建', sort: 10, actionCode: 'ADD' }] },
      { list: [] },
      { list: [{ actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' }] },
    ])
    const fetchList = vi.fn().mockResolvedValue({
      list: [{ id: 1, name: '示例数据' }],
      pageHelper: { page: 1, count: 1, hasLeft: false, hasRight: false },
    })

    const wrapper = mount(DynamicMetaListPage, {
      props: {
        title: '示例', description: '示例说明', tableTitle: '示例列表', tableDescription: '列表说明',
        loadingMessage: '加载中', errorMessage: '加载失败', fetchMeta, fetchList,
      },
    })
    await flushPromises()

    expect(fetchMeta).toHaveBeenCalledOnce()
    expect(fetchList).toHaveBeenCalledWith({ pageNum: 1, pageSize: 20, keyword: '', conditions: [] })
    expect(wrapper.text()).toContain('示例数据')
    await wrapper.findAll('button').find(button => button.text() === '新建')!.trigger('click')
    expect(wrapper.emitted('top-action')?.[0]).toEqual([{ buttonCode: 'ADD', buttonName: '新建', sort: 10, actionCode: 'ADD' }])
  })
})
