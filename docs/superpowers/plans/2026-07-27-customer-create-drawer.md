# Customer Create Drawer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在客户列表页点击顶部 `ADD` 按钮后，打开右侧公共新建抽屉，请求 `/erp/v1/customer/addItem`，并基于 `SaveItemVO.headList + data` 渲染客户新建页。

**Architecture:** 保持列表页现有加载链路不变，在 `CustomerListPage` 里只增加抽屉开关与顶部按钮行为绑定。新建页拆成三层：公共抽屉壳、公共动态表单、客户模块装配层；公共层围绕后端 `headList + data` 协议设计，不写死客户业务字段逻辑。

**Tech Stack:** `Vue 3`、`TypeScript 5`、`Vite 5`、`Vitest`、`@vue/test-utils`、ES Module

## Global Constraints

- 对话永远在中文语境下。
- 前端仓库位置固定为 `/Users/bomfish/xbb-ai-erp-v2-front`。
- 工程组织保持 `pnpm monorepo` 与 `workspace` 结构。
- 包管理固定为 `pnpm@9.12.0`。
- 前端框架固定为 `Vue 3`，模块规范固定为 ES Module。
- 路由能力虽然存在 `vue-router 4`，但本期新建页不走独立路由，而是侧开抽屉。
- 测试框架固定为 `Vitest`，类型检查命令必须可用：`pnpm --filter @xbb-erp/admin-web typecheck`。
- UI 参考固定为 `docs/UI/ui-v2/pages/standard/create-drawer.html`。
- 后端接口存在通用外层包装，业务数据在 `data` 字段中，前端必须先拆包装再读业务对象。
- 本期只接通 `/erp/v1/customer/addItem`，不实现 `/save`、`/updateItem`、`/detail`。
- 动态字段按 `attr` 前缀分组：`main.*`、`contacts.*`、`addresses.*`、`bankAccounts.*`、`invoiceProfiles.*`。
- 若业务字段无法用现有 `FieldTypeEnum` 准确表达，需在后端 `FieldTypeEnum` 中从 `100` 之后新增类型，再由前端做显式映射；本期前端不得偷偷用业务 if/else 硬编码规避。
- 本期数组区只做默认数据展示，不做增删行、默认项切换、远程搜索和复杂联动。

---

## File Map

- `apps/admin-web/src/components/list/types.ts` — 扩展通用接口包装、`SaveItemVO`、动态表单分组等前端类型。
- `apps/admin-web/src/components/list/ListTableHeaderActions.vue` — 从纯展示按钮升级为可抛出按钮点击事件。
- `apps/admin-web/src/components/form/FormDrawerShell.vue` — 新增公共右侧抽屉壳，负责标题、遮罩、关闭、加载与错误态。
- `apps/admin-web/src/components/form/FormDrawerShell.spec.ts` — 覆盖抽屉壳显示、关闭、加载、错误态。
- `apps/admin-web/src/components/form/formSchema.ts` — 新增公共动态表单协议工具：接口拆包、字段分组、路径取值、字段类型映射入口。
- `apps/admin-web/src/components/form/formSchema.spec.ts` — 覆盖拆包、分组、主对象取值、数组取值与未知字段类型退化逻辑。
- `apps/admin-web/src/components/form/DynamicFormSection.vue` — 新增公共动态表单区，根据字段分组渲染表单块。
- `apps/admin-web/src/components/form/DynamicFormField.vue` — 新增单字段渲染器，负责文本、下拉、只读退化、必填、禁用展示。
- `apps/admin-web/src/components/form/DynamicFormSection.spec.ts` — 覆盖分组渲染、默认值回填、数组区展示、必填与禁用态。
- `apps/admin-web/src/modules/customer/list/customerCreate.ts` — 客户新建装配层的接口请求与上下文常量。
- `apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue` — 新增客户新建装配组件，请求 `/erp/v1/customer/addItem` 并组合公共组件。
- `apps/admin-web/src/modules/customer/list/CustomerListPage.vue` — 接入 `ADD` 点击行为与抽屉开关，不改现有列表请求逻辑。
- `apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts` — 扩展为覆盖点击 `ADD` 打开抽屉、请求 `addItem`、错误态与重新打开重拉。
- `apps/admin-web/src/styles/admin-shell.css` — 新增抽屉、遮罩、表单区、字段栅格样式。

### Task 1: 建立动态表单协议工具与失败测试

**Files:**
- Modify: `apps/admin-web/src/components/list/types.ts`
- Create: `apps/admin-web/src/components/form/formSchema.ts`
- Test: `apps/admin-web/src/components/form/formSchema.spec.ts`

**Interfaces:**
- Consumes: 后端通用包装 `{"code":"1","message":"","success":true,"data":{}}`
- Produces: `ApiEnvelope<T>`、`SaveItemPayload<T>`、`FormSectionKey`、`FormSectionDescriptor`、`unwrapApiEnvelope<T>()`、`groupFieldsBySection()`、`readFieldValue()`、`resolveFieldKind()`

- [ ] **Step 1: 先写失败测试，锁定协议拆包与字段分组行为**

```ts
import { describe, expect, it } from 'vitest'
import {
  groupFieldsBySection,
  readFieldValue,
  resolveFieldKind,
  unwrapApiEnvelope,
} from './formSchema'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'addresses.detailAddress', attrName: '联系地址', fieldType: '101', required: 0, editable: 1, itemList: [] },
]

const payload = {
  headList,
  data: {
    main: { customerName: '杭州客户' },
    contacts: [{ contactName: '张三' }],
    addresses: [{ detailAddress: '滨江区' }],
    bankAccounts: [],
    invoiceProfiles: [],
  },
}

describe('formSchema', () => {
  it('unwraps latest api envelope and returns business payload', () => {
    const result = unwrapApiEnvelope({
      code: '1',
      message: '',
      success: true,
      data: payload,
    })

    expect(result.headList).toHaveLength(3)
    expect(result.data.main.customerName).toBe('杭州客户')
  })

  it('groups fields by attr prefix in backend order', () => {
    const sections = groupFieldsBySection(headList)

    expect(sections.map(section => section.key)).toEqual(['main', 'contacts', 'addresses'])
    expect(sections[0].fields[0].attr).toBe('main.customerName')
    expect(sections[2].title).toBe('地址')
  })

  it('reads nested object and array values by attr path', () => {
    expect(readFieldValue(payload.data, 'main.customerName')).toBe('杭州客户')
    expect(readFieldValue(payload.data, 'contacts.contactName', 0)).toBe('张三')
    expect(readFieldValue(payload.data, 'addresses.detailAddress', 0)).toBe('滨江区')
  })

  it('falls back to readonly text for unsupported field kinds', () => {
    expect(resolveFieldKind('1')).toBe('text')
    expect(resolveFieldKind('8')).toBe('select')
    expect(resolveFieldKind('101')).toBe('readonly')
  })
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/formSchema.spec.ts`
Expected: FAIL，报错指向 `./formSchema` 尚不存在，或导出的协议函数未定义。

- [ ] **Step 3: 写最小类型与协议工具实现**

`apps/admin-web/src/components/list/types.ts`

```ts
export type FilterField = {
  attr: string
  attrName: string
  fieldType: number
}

export type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
}

export type FieldOptionItem = {
  itemCode?: string
  itemName?: string
  label?: string
  value?: string
}

export type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}

export type ApiEnvelope<T> = {
  code: string
  message: string
  success: boolean
  data: T
}

export type SaveItemFormData = {
  main: Record<string, unknown>
  contacts: Record<string, unknown>[]
  addresses: Record<string, unknown>[]
  bankAccounts: Record<string, unknown>[]
  invoiceProfiles: Record<string, unknown>[]
}

export type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  data: T
}
```

`apps/admin-web/src/components/form/formSchema.ts`

```ts
import type { ApiEnvelope, HeaderField, SaveItemPayload } from '../list/types'

export type FormSectionKey = 'main' | 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles'

export type FormSectionDescriptor = {
  key: FormSectionKey
  title: string
  fields: HeaderField[]
}

const SECTION_TITLES: Record<FormSectionKey, string> = {
  main: '基础信息',
  contacts: '联系人',
  addresses: '地址',
  bankAccounts: '银行账户',
  invoiceProfiles: '开票信息',
}

export function unwrapApiEnvelope<T>(payload: ApiEnvelope<T>): T {
  return payload.data
}

export function groupFieldsBySection(fields: HeaderField[]): FormSectionDescriptor[] {
  const orderedKeys: FormSectionKey[] = ['main', 'contacts', 'addresses', 'bankAccounts', 'invoiceProfiles']
  const grouped = new Map<FormSectionKey, HeaderField[]>()

  for (const field of fields) {
    const key = field.attr.split('.')[0] as FormSectionKey
    if (!orderedKeys.includes(key)) {
      continue
    }
    const current = grouped.get(key) ?? []
    current.push(field)
    grouped.set(key, current)
  }

  return orderedKeys
    .filter(key => (grouped.get(key) ?? []).length > 0)
    .map(key => ({
      key,
      title: SECTION_TITLES[key],
      fields: grouped.get(key) ?? [],
    }))
}

export function readFieldValue(
  source: SaveItemPayload['data'],
  attr: string,
  rowIndex = 0,
): unknown {
  const [sectionKey, fieldKey] = attr.split('.')
  if (sectionKey === 'main') {
    return source.main?.[fieldKey]
  }

  const collection = source[sectionKey as keyof SaveItemPayload['data']]
  if (!Array.isArray(collection)) {
    return undefined
  }

  return collection[rowIndex]?.[fieldKey]
}

export function resolveFieldKind(fieldType: string): 'text' | 'select' | 'readonly' {
  if (fieldType === '1') {
    return 'text'
  }
  if (fieldType === '8') {
    return 'select'
  }
  return 'readonly'
}
```

- [ ] **Step 4: 运行协议测试，确认转绿**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/formSchema.spec.ts`
Expected: PASS，4 个用例全部通过。

- [ ] **Step 5: 提交这一小步**

```bash
git add \
  apps/admin-web/src/components/list/types.ts \
  apps/admin-web/src/components/form/formSchema.ts \
  apps/admin-web/src/components/form/formSchema.spec.ts

git commit -m "feat: add shared save-item form schema helpers"
```

### Task 2: 落地公共抽屉壳与动态表单组件

**Files:**
- Create: `apps/admin-web/src/components/form/FormDrawerShell.vue`
- Create: `apps/admin-web/src/components/form/FormDrawerShell.spec.ts`
- Create: `apps/admin-web/src/components/form/DynamicFormField.vue`
- Create: `apps/admin-web/src/components/form/DynamicFormSection.vue`
- Test: `apps/admin-web/src/components/form/DynamicFormSection.spec.ts`
- Modify: `apps/admin-web/src/styles/admin-shell.css`

**Interfaces:**
- Consumes: `FormSectionDescriptor[]`、`SaveItemPayload['data']`、`HeaderField[]`
- Produces: `FormDrawerShell` props `open/loading/errorMessage/title/description` 与 emits `close`; `DynamicFormSection` props `headList/formData`

- [ ] **Step 1: 先写抽屉壳和动态表单的失败测试**

`apps/admin-web/src/components/form/FormDrawerShell.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import FormDrawerShell from './FormDrawerShell.vue'

describe('FormDrawerShell', () => {
  it('renders title and emits close when cancel button is clicked', async () => {
    const wrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '侧开抽屉承载客户新建表单。',
        loading: false,
        errorMessage: '',
      },
      slots: {
        default: '<div class="inner-body">body</div>',
      },
    })

    expect(wrapper.text()).toContain('客户新建')
    await wrapper.get('.form-drawer__cancel').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('renders loading and error states inside drawer body', () => {
    const loadingWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: true,
        errorMessage: '',
      },
    })
    expect(loadingWrapper.text()).toContain('新建页加载中')

    const errorWrapper = mount(FormDrawerShell, {
      props: {
        open: true,
        title: '客户新建',
        description: '',
        loading: false,
        errorMessage: '请求失败：500',
      },
    })
    expect(errorWrapper.text()).toContain('请求失败：500')
  })
})
```

`apps/admin-web/src/components/form/DynamicFormSection.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DynamicFormSection from './DynamicFormSection.vue'

const headList = [
  { attr: 'main.customerName', attrName: '客户名称', fieldType: '1', required: 1, editable: 1, itemList: [] },
  { attr: 'contacts.contactName', attrName: '联系人', fieldType: '1', required: 0, editable: 1, itemList: [] },
  { attr: 'main.customerType', attrName: '客户类型', fieldType: '8', required: 0, editable: 0, itemList: [{ itemCode: 'A', itemName: '普通客户' }] },
]

const formData = {
  main: { customerName: '杭州客户', customerType: 'A' },
  contacts: [{ contactName: '张三' }],
  addresses: [],
  bankAccounts: [],
  invoiceProfiles: [],
}

describe('DynamicFormSection', () => {
  it('renders sections, values, required marks and disabled state', () => {
    const wrapper = mount(DynamicFormSection, {
      props: { headList, formData },
    })

    expect(wrapper.text()).toContain('基础信息')
    expect(wrapper.text()).toContain('联系人')
    expect(wrapper.text()).toContain('客户名称')
    expect(wrapper.text()).toContain('杭州客户')
    expect(wrapper.text()).toContain('张三')
    expect(wrapper.find('[data-field="main.customerType"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('.dynamic-form__required').exists()).toBe(true)
  })
})
```

- [ ] **Step 2: 运行组件测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
Expected: FAIL，报错指向组件文件尚不存在。

- [ ] **Step 3: 写最小公共抽屉壳与字段渲染实现**

`apps/admin-web/src/components/form/FormDrawerShell.vue`

```vue
<script setup lang="ts">
defineProps<{
  open: boolean
  title: string
  description: string
  loading: boolean
  errorMessage: string
}>()

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="form-drawer">
      <button class="form-drawer__backdrop" type="button" @click="emit('close')" />
      <aside class="form-drawer__panel" aria-label="新建抽屉">
        <header class="form-drawer__header">
          <div class="section-head">
            <h2>{{ title }}</h2>
            <p>{{ description }}</p>
          </div>
          <button class="ghost-btn form-drawer__cancel" type="button" @click="emit('close')">关闭</button>
        </header>

        <div v-if="loading" class="form-drawer__state">新建页加载中</div>
        <div v-else-if="errorMessage" class="form-drawer__state">{{ errorMessage }}</div>
        <div v-else class="form-drawer__body">
          <slot />
        </div>
      </aside>
    </div>
  </Teleport>
</template>
```

`apps/admin-web/src/components/form/DynamicFormField.vue`

```vue
<script setup lang="ts">
import type { HeaderField, SaveItemPayload } from '../list/types'
import { readFieldValue, resolveFieldKind } from './formSchema'

const props = defineProps<{
  field: HeaderField
  formData: SaveItemPayload['data']
  rowIndex?: number
}>()

const value = readFieldValue(props.formData, props.field.attr, props.rowIndex ?? 0)
const fieldKind = resolveFieldKind(props.field.fieldType)
</script>

<template>
  <div class="label-block dynamic-form__field" :data-field="field.attr">
    <label>
      {{ field.attrName }}
      <span v-if="field.required === 1" class="dynamic-form__required">*</span>
    </label>

    <input
      v-if="fieldKind === 'text'"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      readonly
    />

    <select
      v-else-if="fieldKind === 'select'"
      class="select"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
    >
      <option
        v-for="item in field.itemList"
        :key="item.itemCode ?? item.value ?? item.itemName ?? item.label"
        :value="item.itemCode ?? item.value ?? ''"
      >
        {{ item.itemName ?? item.label ?? '' }}
      </option>
    </select>

    <div v-else class="field dynamic-form__readonly">
      {{ String(value ?? '—') }}
    </div>
  </div>
</template>
```

`apps/admin-web/src/components/form/DynamicFormSection.vue`

```vue
<script setup lang="ts">
import type { HeaderField, SaveItemPayload } from '../list/types'
import { groupFieldsBySection } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'

const props = defineProps<{
  headList: HeaderField[]
  formData: SaveItemPayload['data']
}>()

const sections = groupFieldsBySection(props.headList)
</script>

<template>
  <div class="dynamic-form">
    <section v-for="section in sections" :key="section.key" class="surface-card dynamic-form__section">
      <div class="section-head">
        <h3>{{ section.title }}</h3>
      </div>

      <template v-if="section.key === 'main'">
        <div class="form-grid">
          <DynamicFormField
            v-for="field in section.fields"
            :key="field.attr"
            :field="field"
            :form-data="formData"
          />
        </div>
      </template>

      <template v-else>
        <div
          v-for="(row, rowIndex) in formData[section.key]"
          :key="`${section.key}-${rowIndex}`"
          class="form-grid dynamic-form__row"
        >
          <DynamicFormField
            v-for="field in section.fields"
            :key="`${field.attr}-${rowIndex}`"
            :field="field"
            :form-data="formData"
            :row-index="rowIndex"
          />
        </div>
      </template>
    </section>
  </div>
</template>
```

`apps/admin-web/src/styles/admin-shell.css`

```css
.form-drawer {
  position: fixed;
  inset: 0;
  z-index: 40;
}

.form-drawer__backdrop {
  position: absolute;
  inset: 0;
  border: 0;
  background: rgba(15, 23, 42, 0.28);
}

.form-drawer__panel {
  position: absolute;
  top: 0;
  right: 0;
  width: min(720px, 100vw);
  height: 100vh;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 0;
  padding: 24px;
  background: var(--bg-panel);
  border-left: 1px solid var(--line);
  box-shadow: var(--shadow-pop);
  overflow: auto;
}

.form-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.form-drawer__body,
.form-drawer__state,
.dynamic-form {
  display: grid;
  gap: 16px;
}

.dynamic-form__section h3 {
  margin: 0;
  font-size: 18px;
}

.dynamic-form__required {
  color: var(--danger);
}

.dynamic-form__readonly {
  display: flex;
  align-items: center;
  color: var(--text-sub);
}
```

- [ ] **Step 4: 运行组件测试，确认转绿**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
Expected: PASS，抽屉壳与动态表单的 3 个用例全部通过。

- [ ] **Step 5: 提交这一小步**

```bash
git add \
  apps/admin-web/src/components/form/FormDrawerShell.vue \
  apps/admin-web/src/components/form/FormDrawerShell.spec.ts \
  apps/admin-web/src/components/form/DynamicFormField.vue \
  apps/admin-web/src/components/form/DynamicFormSection.vue \
  apps/admin-web/src/components/form/DynamicFormSection.spec.ts \
  apps/admin-web/src/styles/admin-shell.css

git commit -m "feat: add shared create drawer form components"
```

### Task 3: 接入客户新建装配层与列表页行为

**Files:**
- Create: `apps/admin-web/src/modules/customer/list/customerCreate.ts`
- Create: `apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue`
- Modify: `apps/admin-web/src/components/list/ListTableHeaderActions.vue`
- Modify: `apps/admin-web/src/modules/customer/list/CustomerListPage.vue`
- Test: `apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts`

**Interfaces:**
- Consumes: `/erp/v1/customer/addItem`、`ListButtonItem`、`ApiEnvelope<SaveItemPayload>`
- Produces: `fetchCustomerCreatePayload()`、`CustomerCreateDrawer` props `open/context` emits `close`; `ListTableHeaderActions` emit `action`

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

    await wrapper.get('.form-drawer__cancel').trigger('click')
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
  (open) => {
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
Expected: PASS，无 TypeScript / Vue 类型错误。

- [ ] **Step 6: 提交这一小步**

```bash
git add \
  apps/admin-web/src/modules/customer/list/customerCreate.ts \
  apps/admin-web/src/modules/customer/list/CustomerCreateDrawer.vue \
  apps/admin-web/src/components/list/ListTableHeaderActions.vue \
  apps/admin-web/src/modules/customer/list/CustomerListPage.vue \
  apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts

git commit -m "feat: wire customer create drawer from list add action"
```

## Self-Review Checklist

- [ ] 计划覆盖了设计文档中的三层结构：公共抽屉壳、公共动态表单、客户装配层。
- [ ] 计划没有把 `/save`、`/updateItem`、`/detail` 混入本期范围。
- [ ] 计划明确要求先拆接口外层包装，再读取业务 `data`。
- [ ] 计划中的动态字段分组固定为 `main`、`contacts`、`addresses`、`bankAccounts`、`invoiceProfiles`。
- [ ] 计划中的未知字段类型退化与 `100+` 新类型扩展规则已经落到实现步骤。
- [ ] 每个任务都先写失败测试，再写最小实现，再运行通过验证。
- [ ] 所有命令均以 `@xbb-erp/admin-web` 为目标，避免跑整个 monorepo。
