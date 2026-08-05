### Task 3: 接入客户新建装配层与列表页行为

**Files:**
- Create: `apps/admin-web/src/modules/customer/list/customerCreate.ts`
- Create: `apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue`
- Modify: `apps/admin-web/src/components/list/ListTableHeaderActions.vue`
- Modify: `apps/admin-web/src/modules/customer/list/CustomerListPage.vue`
- Test: `apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts`

**Interfaces:**
- Consumes: `/erp/v1/customer/addItem`、`ListButtonItem`、`ApiEnvelope<SaveItemPayload>`
- Produces: `fetchCustomerCreatePayload()`、`CustomerCreateDrawer` props `open` emits `close`; `ListTableHeaderActions` emit `action`

- [ ] **Step 1: 先扩写失败测试，锁定点击 ADD 后的完整链路**

`apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts`

```ts
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CustomerListPage from './CustomerListPage.vue'

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

describe('CustomerListPage', () => {
  afterEach(() => {
    fetchMock.mockReset()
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
    expect(wrapper.text()).toContain('默认客户')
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
})

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => data,
  }
}
```

- [ ] **Step 2: 运行客户列表页测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/customer/list/CustomerListPage.spec.ts`
Expected: FAIL，报错指向 `CustomerCreateDrawer`、`action` 事件或通用包装拆取逻辑尚不存在。

- [ ] **Step 3: 写最小客户装配层与列表页集成实现**

`apps/admin-web/src/modules/customer/list/customerCreate.ts`

```ts
import type { ApiEnvelope, SaveItemPayload } from '../../../components/list/types'

export const customerBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export async function fetchCustomerCreatePayload(): Promise<SaveItemPayload> {
  const response = await fetch('/erp/v1/customer/addItem', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(customerBusinessContext),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const payload = await response.json() as ApiEnvelope<SaveItemPayload>
  return payload.data
}
```

`apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue`

```vue
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import DynamicFormSection from '../../../components/form/DynamicFormSection.vue'
import type { SaveItemPayload } from '../../../components/list/types'
import { fetchCustomerCreatePayload } from './customerCreate'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const loading = ref(false)
const errorMessage = ref('')
const payload = ref<SaveItemPayload | null>(null)

async function loadCreatePayload() {
  loading.value = true
  errorMessage.value = ''
  payload.value = null

  try {
    payload.value = await fetchCustomerCreatePayload()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '客户新建页加载失败'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.open,
  open => {
    if (open) {
      void loadCreatePayload()
    }
  },
)

onMounted(() => {
  if (props.open) {
    void loadCreatePayload()
  }
})
</script>

<template>
  <FormDrawerShell
    :open="open"
    title="客户新建"
    description="侧开抽屉承载客户新建表单。"
    :loading="loading"
    :error-message="errorMessage"
    @close="emit('close')"
  >
    <DynamicFormSection
      v-if="payload"
      :head-list="payload.headList"
      :form-data="payload.data"
    />
  </FormDrawerShell>
</template>
```

`apps/admin-web/src/components/list/ListTableHeaderActions.vue`

```vue
<script setup lang="ts">
import type { ListButtonItem } from './types'

defineProps<{
  buttons: ListButtonItem[]
}>()

const emit = defineEmits<{
  action: [button: ListButtonItem]
}>()
</script>

<template>
  <div class="action-row customer-list-page__toolbar">
    <button
      v-for="button in buttons"
      :key="button.buttonCode"
      :class="button.buttonCode === 'ADD' ? 'brand-btn' : 'ghost-btn'"
      type="button"
      @click="emit('action', button)"
    >
      {{ button.buttonName }}
    </button>
  </div>
</template>
```

`apps/admin-web/src/modules/customer/list/CustomerListPage.vue`

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import CustomerCreateDrawer from './CustomerCreateDrawer.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem } from '../../../components/list/types'

// 保留现有 CustomerListItem / CustomerListResponse 定义

const createDrawerOpen = ref(false)

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    createDrawerOpen.value = true
  }
}

function closeCreateDrawer() {
  createDrawerOpen.value = false
}

async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const result = await response.json() as ApiEnvelope<T>
  return result.data
}
</script>

<template>
  <section class="customer-list-page">
    <div v-if="loading" class="menu-workspace__empty">客户列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="客户列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel
        :filters="filters"
        :query-form="queryForm"
        @submit="handleSubmit"
        @reset="handleReset"
        @update:query-form="handleQueryFormUpdate"
      />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        title="客户数据"
        description="当前按客户主档维度展示列表信息。"
      >
        <template #header-actions>
          <ListTableHeaderActions :buttons="topButtons" @action="handleHeaderAction" />
        </template>
      </ListDataTable>

      <ListPagination
        :page="pageHelper.page"
        :count="pageHelper.count"
        :has-left="pageHelper.hasLeft"
        :has-right="pageHelper.hasRight"
        @previous="loadList(pageHelper.page - 1)"
        @next="loadList(pageHelper.page + 1)"
      />
    </ListPageLayout>

    <CustomerCreateDrawer :open="createDrawerOpen" @close="closeCreateDrawer" />
  </section>
</template>
```

- [ ] **Step 4: 运行客户列表页测试，确认转绿**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/customer/list/CustomerListPage.spec.ts`
Expected: PASS，列表首屏、抽屉打开、`addItem` 请求、错误态重试全部通过。

- [ ] **Step 5: 运行回归验证命令**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/formSchema.spec.ts src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts src/modules/customer/list/CustomerListPage.spec.ts`
Expected: PASS，所有本次新增与修改的前端测试通过。

Run: `pnpm --filter @xbb-erp/admin-web typecheck`
Expected: PASS，无 TypeScript / Vue 类型错误；如果存在既有仓库问题，需在报告中明确区分是既有问题还是本任务引入。

- [ ] **Step 6: 提交这一小步**

本会话禁止提交 commit，改为：保留本地改动并在报告中说明未提交。
