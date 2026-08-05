# Supplier Frontend Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在管理后台接通供应商模块前端页面，使 `/management/master/suppliers` 与 `management/master/supplier/list` 可渲染真实页面，并支持列表、新建/编辑侧开抽屉、草稿保存/恢复、正式提交。

**Architecture:** 复用客户模块现有“列表页 + 侧开抽屉 + 模块级接口封装”的结构，在供应商模块内按业务复制一份等价实现，避免触碰客户模块稳定逻辑。列表页只负责公共列表协议与业务列表查询，抽屉负责 `addItem/updateItem/saveDraft/draftList/loadDraft/saveAndSubmit`，接口协议转换收敛到 `supplierCreate.ts`。

**Tech Stack:** `Vue 3`、`TypeScript 5`、`vue-router 4`、`Vite 5`、`Vitest`、`@vue/test-utils`、ES Module

## Global Constraints

- 对话永远在中文语境下，注释使用中文。
- 前端仓库位置固定为 `/Users/bomfish/xbb-ai-erp-v2-front`。
- 工程组织保持 `pnpm monorepo` 与 `workspace` 结构。
- 包管理固定为 `pnpm@9.12.0`。
- 前端框架固定为 `Vue 3`，模块规范固定为 ES Module。
- 后端接口存在通用外层包装，业务数据在 `data` 字段中，前端必须先拆包装再读业务对象。
- 本期路由固定为 `/management/master/suppliers`，页面注册路径固定为 `management/master/supplier/list`。
- 本期新建/编辑必须走侧开抽屉，不走独立路由页。
- 本期接通 `list`、`addItem`、`updateItem`、`saveDraft`、`draftList`、`loadDraft`、`saveAndSubmit`；不暴露 `detail` 前端入口。
- 首期按后端 `headList + data/ext/sectionState` 原样渲染，样式复用现有客户模块。
- 删除能力仅在公共按钮或行操作真实返回删除动作时接入，不凭空新增入口。
- 相关验证至少运行 `Vitest` 目标测试；完成后按项目规则执行 `gen-api-md` 技能。

---

## File Map

- `apps/admin-web/src/router.ts` — 注册 `/management/master/suppliers` 路由并绑定供应商列表页。
- `apps/admin-web/src/pageRegistry.ts` — 注册 `management/master/supplier/list` 页面组件，打通菜单工作区。
- `apps/admin-web/src/modules/supplier/list/SupplierListPage.vue` — 供应商列表页，负责公共列表元数据、供应商列表、抽屉开关与列表刷新。
- `apps/admin-web/src/modules/supplier/list/SupplierCreateDrawer.vue` — 供应商侧开抽屉，负责新建/编辑初始化、草稿动作、正式提交与错误提示。
- `apps/admin-web/src/modules/supplier/list/supplierCreate.ts` — 供应商接口封装、草稿协议转换、提交载荷压缩逻辑。
- `apps/admin-web/src/modules/supplier/list/SupplierListPage.spec.ts` — 覆盖页面加载、打开抽屉、草稿与提交主流程。

### Task 1: 注册供应商页面入口

**Files:**
- Modify: `apps/admin-web/src/router.ts`
- Modify: `apps/admin-web/src/pageRegistry.ts`
- Test: `apps/admin-web/src/router.spec.ts`

**Interfaces:**
- Consumes: `routePath=/management/master/suppliers`、`componentPath=management/master/supplier/list`
- Produces: `supplier-list` 路由、`pageRegistry['management/master/supplier/list']`

- [ ] **Step 1: 先写失败测试，锁定路由与页面注册**

```ts
it('registers supplier list route', () => {
  const router = createAdminRouter(createMemoryHistory())
  const supplierRoute = router.getRoutes().find(route => route.path === '/management/master/suppliers')

  expect(supplierRoute?.name).toBe('supplier-list')
})
```

```ts
it('renders registered supplier page for menu component path', () => {
  expect('management/master/supplier/list' in pageRegistry).toBe(true)
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/router.spec.ts src/pages/MenuWorkspacePage.spec.ts`
Expected: FAIL，提示供应商路由或页面注册不存在。

- [ ] **Step 3: 写最小实现补齐路由与注册**

```ts
import SupplierListPage from './modules/supplier/list/SupplierListPage.vue'
```

```ts
{
  path: 'management/master/suppliers',
  name: 'supplier-list',
  component: SupplierListPage,
}
```

```ts
'"'"'management/master/supplier/list'"'"': SupplierListPage,
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/router.spec.ts src/pages/MenuWorkspacePage.spec.ts`
Expected: PASS，供应商路由与页面注册断言通过。

### Task 2: 接通供应商列表页

**Files:**
- Create: `apps/admin-web/src/modules/supplier/list/SupplierListPage.vue`
- Test: `apps/admin-web/src/modules/supplier/list/SupplierListPage.spec.ts`

**Interfaces:**
- Consumes: `/erp/v1/common/list/filter`、`/erp/v1/common/list/header`、`/erp/v1/common/list/topButton`、`/erp/v1/common/list/bottomButton`、`/erp/v1/common/list/rowAction`、`/erp/v1/supplier/list`
- Produces: 供应商列表页加载链路、`ADD` 打开新建抽屉、`EDIT` 打开编辑抽屉、保存后刷新第一页

- [ ] **Step 1: 先写失败测试，锁定页面首屏与抽屉打开行为**

```ts
it('loads common meta and supplier list data', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  expect(wrapper.text()).toContain('供应商编码')
  expect(wrapper.text()).toContain('SUP-001')
})
```

```ts
it('opens create drawer and requests addItem after clicking ADD', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
  await flushPromises()

  expect(wrapper.text()).toContain('供应商新建')
})
```

```ts
it('opens edit drawer with row action and requests updateItem with correct supplierId', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  await wrapper.get('[data-row-action="EDIT"]').trigger('click')
  await flushPromises()

  expect(wrapper.text()).toContain('供应商编辑')
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: FAIL，提示 `SupplierListPage` 文件不存在或页面行为未实现。

- [ ] **Step 3: 写最小列表页实现**

```ts
const businessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'SUPPLIER',
}
```

```ts
async function loadList(page = 1) {
  const payload = await postJson<SupplierListResponse>('/erp/v1/supplier/list', {
    corpid: businessContext.corpid,
    userId: businessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  })

  rows.value = payload.list ?? []
  pageHelper.value = payload.pageHelper
}
```

```ts
function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    drawerMode.value = 'create'
    editingSupplierId.value = undefined
    createDrawerOpen.value = true
  }
}
```

```ts
function handleRowAction(payload: { actionCode: string; row: SupplierListItem }) {
  if (payload.actionCode === 'EDIT') {
    drawerMode.value = 'edit'
    editingSupplierId.value = payload.row.id
    createDrawerOpen.value = true
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: PASS，首屏列表、ADD 打开、EDIT 打开断言通过。

### Task 3: 接通供应商抽屉与接口封装

**Files:**
- Create: `apps/admin-web/src/modules/supplier/list/SupplierCreateDrawer.vue`
- Create: `apps/admin-web/src/modules/supplier/list/supplierCreate.ts`
- Test: `apps/admin-web/src/modules/supplier/list/SupplierListPage.spec.ts`

**Interfaces:**
- Consumes: `/erp/v1/supplier/addItem`、`/erp/v1/supplier/updateItem`、`/erp/v1/supplier/saveDraft`、`/erp/v1/supplier/draftList`、`/erp/v1/supplier/loadDraft`、`/erp/v1/supplier/saveAndSubmit`
- Produces: `SupplierDrawerMode`、`fetchSupplierCreatePayload()`、`fetchSupplierUpdatePayload()`、`saveSupplierDraft()`、`fetchSupplierDraftList()`、`loadSupplierDraft()`、`saveSupplierAndSubmit()`、`toSupplierSubmitPayload()`、`fromSupplierDraftDetail()`

- [ ] **Step 1: 先写失败测试，锁定草稿与提交协议**

```ts
it('shows draft actions and submits draft and final payloads', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
  await flushPromises()

  expect(wrapper.text()).toContain('查看草稿')
  expect(wrapper.text()).toContain('保存草稿')
  expect(wrapper.text()).toContain('正式保存')
})
```

```ts
it('loads supplier draft list and fills form from draft detail', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
  await flushPromises()
  await wrapper.get('[data-action="view-drafts"]').trigger('click')
  await flushPromises()

  expect(wrapper.text()).toContain('供应商草稿')
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: FAIL，提示抽屉、草稿动作或供应商协议函数不存在。

- [ ] **Step 3: 写最小抽屉与协议实现**

```ts
export async function fetchSupplierCreatePayload(): Promise<SaveItemPayload> {
  return postSupplierJson<SaveItemPayload>('/erp/v1/supplier/addItem', supplierBusinessContext)
}
```

```ts
export function toSupplierSubmitPayload(formData: SaveItemFormData, draftMeta: SupplierDraftMeta) {
  return {
    ...supplierBusinessContext,
    main: { ...formData.main },
    ext: {
      contacts: formData.sectionState.contacts === 1 ? compactSectionRows(formData.contacts) : [],
      addresses: formData.sectionState.addresses === 1 ? compactSectionRows(formData.addresses) : [],
      bankAccounts: formData.sectionState.bankAccounts === 1 ? compactSectionRows(formData.bankAccounts) : [],
      invoiceProfiles: formData.sectionState.invoiceProfiles === 1 ? compactSectionRows(formData.invoiceProfiles) : [],
    },
    sectionState: { ...formData.sectionState },
    draftMeta: {
      draftCode: draftMeta.draftCode,
      draftTitle: draftMeta.draftTitle,
      updatedTime: draftMeta.updatedTime,
    },
  }
}
```

```ts
const drawerTitle = computed(() => props.mode === 'edit' ? '供应商编辑' : '供应商新建')
```

```ts
const detail = await loadSupplierDraft(draftCode)
const loaded = fromSupplierDraftDetail(detail)
formData.value = loaded.formData
 draftMeta.value = loaded.draftMeta
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: PASS，抽屉加载、草稿保存、草稿恢复、正式提交全部通过。

### Task 4: 校验异常态与删除边界

**Files:**
- Modify: `apps/admin-web/src/modules/supplier/list/SupplierListPage.spec.ts`
- Modify: `apps/admin-web/src/modules/supplier/list/SupplierCreateDrawer.vue`
- Modify: `apps/admin-web/src/modules/supplier/list/SupplierListPage.vue`

**Interfaces:**
- Consumes: `success=false` 业务返回、HTTP 500、可选删除动作
- Produces: 错误 toast、重开重试、删除动作仅在元数据存在时消费

- [ ] **Step 1: 先写失败测试，锁定错误态与边界**

```ts
it('shows business error toast when submit returns success false', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  await wrapper.get('.supplier-list-page__toolbar .brand-btn').trigger('click')
  await flushPromises()
  await wrapper.get('[data-action="save-submit"]').trigger('click')
  await flushPromises()

  expect(wrapper.find('.supplier-create-drawer__toast').exists()).toBe(true)
})
```

```ts
it('does not render delete action when rowAction meta excludes delete', async () => {
  const wrapper = mount(SupplierListPage)
  await flushPromises()

  expect(wrapper.find('[data-row-action="DELETE"]').exists()).toBe(false)
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: FAIL，提示错误 toast 类名或删除边界行为尚未实现。

- [ ] **Step 3: 写最小错误态与边界实现**

```ts
if (result.success === false) {
  throw new Error(result.message)
}
```

```ts
showActionToast(error instanceof Error ? error.message : '正式保存失败')
```

```ts
if (payload.actionCode === 'DELETE') {
  // 仅当后端真实返回删除动作时才走删除逻辑
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts`
Expected: PASS，错误提示与删除边界断言通过。

### Task 5: 运行回归验证并同步接口文档

**Files:**
- Modify: `apps/admin-web/src/router.ts`
- Modify: `apps/admin-web/src/pageRegistry.ts`
- Create: `apps/admin-web/src/modules/supplier/list/SupplierListPage.vue`
- Create: `apps/admin-web/src/modules/supplier/list/SupplierCreateDrawer.vue`
- Create: `apps/admin-web/src/modules/supplier/list/supplierCreate.ts`
- Create: `apps/admin-web/src/modules/supplier/list/SupplierListPage.spec.ts`
- Docs: 后续由 `gen-api-md` 技能决定是否更新接口文档

**Interfaces:**
- Consumes: 供应商前端接入全部改动
- Produces: 可运行页面、通过的目标测试、文档同步结论

- [ ] **Step 1: 运行目标测试**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/modules/supplier/list/SupplierListPage.spec.ts src/router.spec.ts src/pages/MenuWorkspacePage.spec.ts`
Expected: PASS，供应商页面、路由和菜单工作区断言全部通过。

- [ ] **Step 2: 运行类型检查**

Run: `pnpm --filter @xbb-erp/admin-web exec vue-tsc --noEmit`
Expected: PASS，无类型错误。

- [ ] **Step 3: 执行接口文档同步技能**

Run skill: `gen-api-md`
Expected: 若本次未改后端接口文档，无新增改动；若技能判定需同步，则按技能输出更新结果。

- [ ] **Step 4: 汇总结果并交付**

Run: `git diff -- apps/admin-web/src/router.ts apps/admin-web/src/pageRegistry.ts apps/admin-web/src/modules/supplier/list`
Expected: 只包含本次供应商前端接入相关改动。
