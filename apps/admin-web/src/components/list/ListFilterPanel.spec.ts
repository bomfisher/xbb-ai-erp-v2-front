import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ListFilterPanel from './ListFilterPanel.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

const businessSelectStub = defineComponent({
  name: 'BusinessDataSelectField',
  emits: ['update:modelValue'],
  template: '<div />',
})

describe('ListFilterPanel', () => {
  afterEach(() => {
    fetchMock.mockReset()
  })
  it('renders persistent filter rows and emits dynamic conditions from filled values', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'ownerSalesId',
            attrName: '负责人',
            fieldType: 'ID',
            supportedSymbols: ['EQ', 'IN'],
            itemList: [
              { label: '张三', value: 'emp-001' },
              { label: '李四', value: 'emp-002' },
            ],
          },
          {
            attr: 'customerCategory',
            attrName: '客户性质',
            fieldType: 'ENUM',
            supportedSymbols: ['EQ', 'IN'],
            itemList: [
              { label: '渠道', value: 'channel' },
              { label: '直营网点', value: 'direct' },
            ],
          },
        ],
        keyword: '',
        conditions: [],
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    await nextTick()

    expect(wrapper.findAll('[data-testid="persistent-filter-row"]').length).toBe(2)
    expect(wrapper.find('[data-testid="filter-reset"]').exists()).toBe(true)

    await wrapper.get('[data-testid="filter-keyword"]').setValue('杭州')
    await wrapper.get('[data-testid="condition-value-ownerSalesId-0"]').setValue('emp-001')
    await wrapper.get('[data-testid="condition-value-customerCategory-0"]').setValue('channel')

    expect(wrapper.emitted('update:keyword')?.at(-1)?.[0]).toBe('杭州')
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'ownerSalesId', fieldType: 'ID', symbol: 'EQ', value: ['emp-001'] },
      { attr: 'customerCategory', fieldType: 'ENUM', symbol: 'EQ', value: ['channel'] },
    ])
  })

  it('hides the value input for IS_EMPTY symbol while keeping the filter row visible', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'bizStatus',
            attrName: '业务状态',
            fieldType: 'ENUM',
            supportedSymbols: ['EQ', 'IS_EMPTY'],
            itemList: [{ label: '启用', value: 'ENABLED' }],
          },
        ],
        keyword: '',
        conditions: [{ attr: 'bizStatus', fieldType: 'ENUM', symbol: 'EQ', value: ['ENABLED'] }],
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    await nextTick()
    await wrapper.get('[data-testid="condition-symbol-bizStatus"]').setValue('IS_EMPTY')

    expect(wrapper.find('[data-testid="condition-value-bizStatus-0"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="persistent-filter-row"]').exists()).toBe(true)
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'bizStatus', fieldType: 'ENUM', symbol: 'IS_EMPTY', value: [] },
    ])
  })

  it('uses numeric, date, time and multi-select controls from filter field types', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          { attr: 'quantity', attrName: '数量', fieldType: 'NUM_INT', supportedSymbols: ['EQ'], itemList: [] },
          { attr: 'amount', attrName: '金额', fieldType: 'AMOUNT', supportedSymbols: ['EQ'], itemList: [] },
          { attr: 'bizDate', attrName: '日期', fieldType: 'DATE', supportedSymbols: ['EQ'], itemList: [] },
          { attr: 'bizTime', attrName: '时间', fieldType: 'TIME', supportedSymbols: ['EQ'], itemList: [] },
          {
            attr: 'tags', attrName: '标签', fieldType: 'ENUM_MULTI',
            supportedSymbols: ['CONTAINS_ALL'], itemList: [{ value: 'A', text: '甲' }, { value: 'B', text: '乙' }],
          },
        ],
        keyword: '',
        conditions: [],
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')

    expect(wrapper.get('[data-testid="condition-value-quantity-0"]').attributes('type')).toBe('number')
    expect(wrapper.get('[data-testid="condition-value-quantity-0"]').attributes('step')).toBe('1')
    expect(wrapper.get('[data-testid="condition-value-amount-0"]').attributes('step')).toBe('any')
    expect(wrapper.get('[data-testid="condition-value-bizDate-0"]').attributes('type')).toBe('date')
    expect(wrapper.get('[data-testid="condition-value-bizTime-0"]').attributes('type')).toBe('datetime-local')
    expect(wrapper.get('[data-testid="condition-value-bizTime-0"]').attributes('step')).toBe('1')

    await wrapper.get('[data-testid="condition-value-bizDate-0"]').setValue('2026-08-10')
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toContainEqual(
      { attr: 'bizDate', fieldType: 'DATE', symbol: 'EQ', value: [String(new Date('2026-08-10T00:00:00').getTime())] },
    )

    await wrapper.get('[data-testid="condition-value-bizTime-0"]').setValue('2026-08-10T14:30:45')
    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toContainEqual(
      { attr: 'bizTime', fieldType: 'TIME', symbol: 'EQ', value: [String(new Date('2026-08-10T14:30:45').getTime())] },
    )

    const multiSelect = wrapper.findComponent({ name: 'ElSelect' })
    expect(multiSelect.exists()).toBe(true)
    await multiSelect.vm.$emit('update:modelValue', ['A', 'B'])

    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toContainEqual(
      { attr: 'tags', fieldType: 'ENUM_MULTI', symbol: 'CONTAINS_ALL', value: ['A', 'B'] },
    )
  })

  it('uses DEMO source field type for multi-select rendering but submits the filter protocol type', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        useSourceFieldType: true,
        filters: [{
          attr: 'main.combMulti',
          attrName: '下拉多选',
          fieldType: '9',
          filterFieldType: 'ENUM_MULTI',
          supportedSymbols: ['CONTAINS_ALL'],
          itemList: [{ value: '0', text: '禁用' }, { value: '1', text: '启用' }],
        }],
        keyword: '',
        conditions: [],
      },
      global: {
        stubs: { BusinessDataSelectField: businessSelectStub },
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    const multiSelect = wrapper.findComponent({ name: 'ElSelect' })
    expect(multiSelect.exists()).toBe(true)
    await multiSelect.vm.$emit('update:modelValue', ['0', '1'])

    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'main.combMulti', fieldType: 'ENUM_MULTI', symbol: 'CONTAINS_ALL', value: ['0', '1'] },
    ])
  })

  it('keeps selected operators after the parent synchronizes only valid conditions', async () => {
    const Host = defineComponent({
      components: { ListFilterPanel },
      setup() {
        const conditions = ref([
          { attr: 'customerName', fieldType: 'TEXT', symbol: 'IS_EMPTY', value: [] },
        ])

        return {
          conditions,
          filters: [
            {
              attr: 'customerName',
              attrName: '客户名称',
              fieldType: 'TEXT',
              supportedSymbols: ['IS_EMPTY', 'IS_NOT_EMPTY', 'NE', 'CONTAINS', 'NOT_CONTAINS', 'IN'],
              itemList: [],
            },
          ],
        }
      },
      template: `
        <ListFilterPanel
          :filters="filters"
          keyword=""
          :conditions="conditions"
          @update:conditions="conditions = $event"
        />
      `,
    })

    const wrapper = mount(Host)
    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    const symbolSelect = wrapper.get('[data-testid="condition-symbol-customerName"]')

    for (const symbol of ['IS_NOT_EMPTY', 'NE', 'CONTAINS', 'NOT_CONTAINS', 'IN']) {
      await symbolSelect.setValue(symbol)
      await nextTick()

      expect((symbolSelect.element as HTMLSelectElement).value).toBe(symbol)
    }
  })

  it('renders no rows when the backend returns no filter fields or null itemList', async () => {
    const emptyWrapper = mount(ListFilterPanel, {
      props: { filters: [], keyword: '', conditions: [] },
    })
    expect(emptyWrapper.findAll('[data-testid="persistent-filter-row"]').length).toBe(0)

    const nullOptionsWrapper = mount(ListFilterPanel, {
      props: {
        filters: [{
          attr: 'customerName',
          attrName: '客户名称',
          fieldType: 'TEXT',
          supportedSymbols: ['EQ'],
          itemList: null,
        }],
        keyword: '',
        conditions: [],
      },
    })
    await nextTick()
    expect(nullOptionsWrapper.find('[data-testid="persistent-filter-row"]').exists()).toBe(false)
    await nullOptionsWrapper.get('[data-testid="filter-toggle"]').trigger('click')
    expect(nullOptionsWrapper.find('[data-testid="persistent-filter-row"]').exists()).toBe(true)
  })

  it('renders business filter with business select config and emits selected id', async () => {
    fetchMock.mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ code: '1', message: '', success: true, data: { id: 'EMP-1001', code: 'E001', name: '张三', label: 'E001 张三' } }),
    }))

    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [
          {
            attr: 'ownerPurchaserId',
            attrName: '归属采购',
            fieldType: 'BUSINESS',
            supportedSymbols: ['EQ', 'IN'],
            itemList: [],
            businessSelectConfig: {
              businessType: 'member',
              quickSearchUrl: '/erp/v1/org/memberSelect/quickSearch',
              dialogSearchUrl: '/erp/v1/org/memberSelect/dialogSearch',
              getByIdUrl: '/erp/v1/org/memberSelect/getById',
              requestPayload: { corpid: 'corp-001' },
            },
          },
        ],
        keyword: '',
        conditions: [],
      },
      global: {
        stubs: { BusinessDataSelectField: businessSelectStub },
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    await nextTick()
    wrapper.findComponent({ name: 'BusinessDataSelectField' }).vm.$emit('update:modelValue', 'EMP-1001')
    await nextTick()

    expect(wrapper.emitted('update:conditions')?.at(-1)?.[0]).toEqual([
      { attr: 'ownerPurchaserId', fieldType: 'BUSINESS', symbol: 'EQ', value: ['EMP-1001'] },
    ])
  })

  it.each([
    ['userId', '成员', 'member'],
    ['departmentId', '部门', 'department'],
  ])('renders %s filter with an ID selection configuration', async (attr, attrName, businessType) => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [{
          attr,
          attrName,
          fieldType: 'ID',
          supportedSymbols: ['EQ'],
          itemList: [],
          businessSelectConfig: {
            businessType,
            requestPayload: { corpid: 'corp-001' },
          },
        }],
        keyword: '',
        conditions: [],
      },
    })

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')
    expect(wrapper.findComponent({ name: 'BusinessDataSelectField' }).exists()).toBe(true)
  })

  it('keeps advanced filters collapsed until the user expands them', async () => {
    const wrapper = mount(ListFilterPanel, {
      props: {
        filters: [{ attr: 'customerName', attrName: '客户名称', fieldType: 'TEXT', supportedSymbols: ['EQ'], itemList: [] }],
        keyword: '',
        conditions: [],
      },
    })

    expect(wrapper.find('[data-testid="filter-condition-list"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="filter-toggle"]').attributes('aria-expanded')).toBe('false')

    await wrapper.get('[data-testid="filter-toggle"]').trigger('click')

    expect(wrapper.find('[data-testid="filter-condition-list"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="filter-toggle"]').attributes('aria-expanded')).toBe('true')
  })
})
