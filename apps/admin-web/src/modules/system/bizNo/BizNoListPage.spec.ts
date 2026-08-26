import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import BizNoListPage from './BizNoListPage.vue'
import { fetchBizNoBusinessTree, fetchBizNoRule } from './bizNoApi'

vi.mock('./bizNoApi', () => ({
  fetchBizNoBusinessTree: vi.fn(),
  fetchBizNoRule: vi.fn(),
  saveBizNoRule: vi.fn(),
}))

describe('BizNoListPage', () => {
  it('loads available businesses without selecting a rule by default', async () => {
    vi.mocked(fetchBizNoBusinessTree).mockResolvedValue([
      {
        businessCode: 'DOCUMENT',
        businessName: '单据',
        children: [
          {
            businessCode: 'PURCHASE_ORDER',
            businessName: '采购订单',
            overridden: 0,
            children: [],
          },
        ],
      },
    ])

    const wrapper = mount(BizNoListPage)
    await flushPromises()

    expect(wrapper.text()).toContain('单据')
    expect(wrapper.text()).toContain('采购订单')
    expect(wrapper.text()).toContain('请选择左侧业务以查看编号规则')
    expect(wrapper.find('.biz-no-tree__item.is-active').exists()).toBe(false)
    expect(fetchBizNoRule).not.toHaveBeenCalled()
  })
})
