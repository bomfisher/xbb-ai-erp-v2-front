# 后台通用列表页规范

本文档是 `apps/admin-web` 动态列表页的实现手册。它以
`apps/admin-web/src/modules/customer/list/CustomerListPage.vue` 为真实装配参考，
同时按当前工程规约补充新代码必须遵守的请求层和验证要求。

快速导航见 [`list-page-navigation.md`](./list-page-navigation.md)。需要直接复制页面骨架时，使用
`apps/admin-web/src/modules/template/list/ListPageTemplate.vue`；需要确认公共组件真实行为时，查看
`apps/admin-web/src/components/list/` 下的源码和测试。

## 一、先建立页面模型

一个标准后台列表页由四层组成：

```text
页面状态与业务事件
        ↓
ListPageLayout 页面外壳
        ├─ footer-actions → ListPageFooterActions（页面头部右侧按钮）
        └─ 默认插槽
             ├─ ListFilterPanel（筛选项、关键字、查询/重置）
             ├─ ListDataTable（表头、数据行、行操作）
             │    └─ header-actions → ListTableHeaderActions（表格头部按钮）
             └─ ListPagination（分页）
```

页面只负责四类事情：

1. 请求并保存后端元数据和列表数据。
2. 把后端 `actionCode` 映射成业务动作，例如打开新增抽屉或跳转详情。
3. 把后端表头 `attr` 映射成当前列表行字段。
4. 管理 loading、error、筛选、分页和业务弹层状态。

公共组件只负责渲染、局部交互和事件派发，不负责业务请求、路由和权限判断。

## 二、组件导航表

公共组件目录：`apps/admin-web/src/components/list/`

| 页面区域 | 组件 | 页面传入 | 组件派发 | 页面需要处理什么 |
| --- | --- | --- | --- | --- |
| 页面外壳 | `ListPageLayout` | `title`、`description` | `footer-actions` 插槽、默认插槽 | 页面标题和整体布局 |
| 页面头部按钮 | `ListPageFooterActions` | `buttons: ListButtonItem[]` | 当前没有动作事件 | 新增按钮事件能力前不要假设它会触发业务逻辑 |
| 筛选区 | `ListFilterPanel` | `filters`、`keyword`、`conditions` | `submit`、`reset`、`update:keyword`、`update:conditions` | 更新条件并重新请求第 1 页 |
| 表格头部按钮 | `ListTableHeaderActions` | `buttons: ListButtonItem[]` | `action(button)` | 按 `buttonCode/actionCode` 执行业务动作 |
| 数据表格 | `ListDataTable` | `headers`、`rows`、`renderCell`、可选 `rowActions` | `row-action`、`header-actions` 插槽 | 处理单行动作、字段映射和业务跳转 |
| 行操作 | `ListRowActions` | `row`、`actions` | `action({ actionCode, row })` | 处理编辑、详情、关联业务等动作 |
| 分页 | `ListPagination` | `page`、`count`、`hasLeft`、`hasRight` | `previous`、`next` | 调用 `loadList(page)` |

注意：这里的“头部按钮”有两个位置：

- 页面头部右侧：`ListPageFooterActions`，来自 `bottomButton` 元数据，当前只渲染按钮。
- 表格头部右侧：`ListTableHeaderActions`，来自 `topButton` 元数据，支持 `action` 事件。

名称是后端协议命名，不要根据组件名把 `bottomButton` 误认为页面底部布局。

## 三、后端协议与页面状态

### 3.1 通用响应信封

后端响应统一是：

```ts
type ApiEnvelope<T> = {
  code: string | number
  message: string
  success?: boolean
  data: T
}
```

请求层负责解包 `data`。页面和业务 API 不应重复读取 `result.data.data`，也不应忽略
`success: false`。当前客户页中的 `postJson` 仅用于理解存量实现；新代码必须通过
`@xbb-erp/api-sdk` 调用，不得新增 `fetch` 或页面级 Axios 实例。

### 3.2 元数据请求

列表首屏通常并行请求以下元数据：

| 接口 | 保存状态 | 用途 | 数据形状 |
| --- | --- | --- | --- |
| `/erp/v1/common/list/filter` | `filters` | 动态筛选项和操作符 | `{ list: FilterField[] }` |
| `/erp/v1/common/list/header` | `headers` | 表格列顺序和列名 | `{ list: HeaderField[] }` |
| `/erp/v1/common/list/topButton` | `topButtons` | 表格头部按钮 | `{ list: ListButtonItem[] }` |
| `/erp/v1/common/list/bottomButton` | `bottomButtons` | 页面头部右侧按钮 | `{ list: ListButtonItem[] }` |
| `/erp/v1/common/list/rowAction` | `rowActions` | 每行操作按钮 | `{ list: ListRowActionItem[] }` |

请求上下文至少包含：

```ts
const businessContext = {
  corpid: '当前企业 ID',
  userId: '当前用户 ID',
  businessCode: 'CUSTOMER',
}
```

### 3.3 列表请求与返回

业务列表请求的公共部分：

```ts
{
  corpid,
  userId,
  pageNum: page,
  pageSize: 20,
  keyword,
  conditions,
}
```

列表返回通常是：

```ts
type ListResponse<T> = {
  headList: null
  list: T[]
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}
```

`headList` 在普通列表页当前通常为 `null`；表格列使用通用 header 接口返回的
`headers`。不要因为返回了 `headList` 就在页面中重复建立第二套路由表头，除非接口契约明确要求。

## 四、类型和字段规则

公共类型定义在 `apps/admin-web/src/components/list/types.ts`。

### 4.1 筛选项

```ts
type FilterField = {
  attr: string
  attrName: string
  fieldType: string
  supportedSymbols: string[]
  itemList: FieldOptionItem[]
  businessSelectConfig?: BusinessSelectConfig
}

type ListFilterCondition = {
  attr: string
  fieldType: string
  symbol: string
  value: string[]
}
```

`ListFilterPanel` 会为每个 `FilterField` 建立显示条件，但只有有效条件才会提交：

- 普通操作符：第一个值非空才提交。
- `BETWEEN`：两个值都非空才提交。
- `IN`：至少一个值非空才提交。
- `IS_EMPTY`、`IS_NOT_EMPTY`：无值也提交。

因此页面不要自行把所有筛选项都塞进请求体；以组件派发的 `conditions` 为准。

### 4.2 表头和单元格

```ts
type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
  businessSelectConfig?: BusinessSelectConfig
  productSelectConfig?: ProductSelectConfig
}
```

`ListDataTable` 按 `headers` 数组顺序渲染列，并调用页面传入的
`renderCell(row, header.attr)` 渲染单元格。页面应维护明确的白名单映射：

```ts
const attrMap: Record<string, keyof DemoListItem> = {
  'main.code': 'code',
  'main.name': 'name',
}

function renderCell(row: DemoListItem, attr: string) {
  const key = attrMap[attr]
  return key ? String(row[key] ?? '—') : '—'
}
```

不要直接把后端 `attr` 当作对象路径用 `row[attr]` 读取：`main.customerCode` 和
`customerCode` 不是同一个 key，且显式映射便于接口变更时定位问题。

### 4.3 按钮和行操作

```ts
type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}

type ListRowActionItem = {
  actionCode: string
  actionName: string
  sort: number
  showMode: 'PRIMARY' | 'MORE'
  confirmType?: string
}
```

按钮展示前按 `sort` 升序排列。业务处理优先读取 `actionCode`，`buttonCode` 主要用于
展示样式和兼容新增按钮判断。行操作由 `ListRowActions` 按 `showMode` 分为直接展示和“更多”。

## 五、标准装配流程

### 步骤 1：定义业务模型

在业务模块列表目录中定义 `DemoListItem` 和 `DemoListResponse`，至少保证每行有
`id: number | string`。不要把业务字段类型直接塞入公共组件。

### 步骤 2：定义页面状态

至少准备：

```ts
const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<DemoListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref({ page: 1, count: 1, hasLeft: false, hasRight: false })
```

页面输入、筛选、抽屉开关和分页是页面状态，不要没有跨页面需求就提升到 Pinia。

### 步骤 3：加载元数据后加载列表

五个元数据请求可以并行，全部完成后再调用 `loadList(1)`。这样可以保证表格、筛选区和
按钮同时进入可用状态。任何请求失败都要设置用户可读的 `errorMessage`，不要留下永久 loading。

新页面的请求形状建议是：

```ts
onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topPayload, bottomPayload, rowPayload] = await Promise.all([
      listApi.getFilters(businessContext),
      listApi.getHeaders(businessContext),
      listApi.getTopButtons(businessContext),
      listApi.getBottomButtons(businessContext),
      listApi.getRowActions(businessContext),
    ])

    filters.value = filterPayload.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomPayload.list ?? [])
    rowActions.value = sortRowActions(rowPayload.list ?? [])
    await loadList(1)
  } catch (error) {
    errorMessage.value = getUserMessage(error, '列表加载失败')
  } finally {
    loading.value = false
  }
})
```

### 步骤 4：接通筛选和分页

```ts
async function handleSubmit() {
  await loadList(1)
}

async function handleReset() {
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}

function handleConditionsUpdate(value: ListFilterCondition[]) {
  conditions.value = value
}
```

查询、重置、上一页、下一页都必须明确调用 `loadList`。仅更新 ref 不会自动请求业务列表。

### 步骤 5：按固定插槽组装模板

```vue
<ListPageLayout title="示例列表" description="列表说明。">
  <template #footer-actions>
    <ListPageFooterActions :buttons="bottomButtons" />
  </template>

  <ListFilterPanel
    :filters="filters"
    :keyword="keyword"
    :conditions="conditions"
    @submit="handleSubmit"
    @reset="handleReset"
    @update:keyword="keyword = $event"
    @update:conditions="handleConditionsUpdate"
  />

  <ListDataTable
    :headers="headers"
    :rows="rows"
    :render-cell="renderCell"
    :row-actions="rowActions"
    title="数据列表"
    description="数据区域说明。"
    @row-action="handleRowAction"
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
```

## 六、业务动作接入

公共组件不认识“新增客户”或“编辑供应商”，页面通过事件分派业务动作：

```ts
function handleHeaderAction(button: ListButtonItem) {
  if (button.actionCode === 'ADD' || button.buttonCode === 'ADD') {
    openCreateDrawer()
  }
}

function handleRowAction(payload: { actionCode: string; row: DemoListItem }) {
  if (payload.actionCode === 'EDIT') {
    openEditDrawer(payload.row.id)
  }
}
```

跨页面、关联业务或需要路由的动作由当前业务模块处理。不要把业务 URL、权限码和路由写入
`ListDataTable` 或 `packages/ui`。

当前 `ListPageFooterActions` 没有动作事件；如果底部按钮需要导出、打印等行为，应先补充
组件事件和对应测试，再接业务处理，不要在页面里依赖 DOM 查询绑定。

## 七、Harness 导航地图

把本节当作代码生成器或排查代理的入口。先定位节点，再沿“输入 → 组件 → 事件 → 请求”方向检查。

```text
要创建/排查列表页
├─ 页面打不开？
│  ├─ 看 router.ts / pageRegistry.ts 是否注册
│  ├─ 看页面 import 路径和组件文件是否存在
│  └─ 看 loading/error 分支是否遮住了主体
├─ 筛选区不显示？
│  ├─ 检查 filter 接口是否成功解包到 data.list
│  ├─ 检查 filters 是否传给 ListFilterPanel
│  └─ 检查 FilterField.attr、supportedSymbols、itemList
├─ 条件改了但结果不变？
│  ├─ 检查 update:conditions 是否更新页面 conditions
│  ├─ 检查 submit/reset 是否调用 loadList(1)
│  └─ 检查列表请求体是否包含 conditions.value
├─ 表头不显示？
│  ├─ 检查 header 接口和 headers.value
│  ├─ 检查 HeaderField.attrName 是否为空
│  └─ 区分 headers 与列表返回的 headList
├─ 数据行为空或显示“—”？
│  ├─ 检查列表响应是否在 data.list
│  ├─ 检查每行是否有 id
│  ├─ 检查 renderCell 的 attrMap
│  └─ 检查后端 attr 前缀是否为 main./contacts. 等
├─ 按钮显示但点击无效？
│  ├─ 表格头部按钮：检查 @action 和 actionCode
│  ├─ 页面头部按钮：确认 ListPageFooterActions 当前只渲染
│  └─ 行按钮：检查 @row-action、showMode 和 actionCode
└─ 分页不工作？
   ├─ 检查 pageHelper 是否来自 data
   ├─ 检查 hasLeft/hasRight 是否正确绑定
   └─ 检查 loadList 是否使用传入 page，而不是固定第 1 页
```

## 八、生成前检查清单

- [ ] 已从 `ListPageTemplate.vue` 或 `CustomerListPage.vue` 复制结构，而不是重新发明布局。
- [ ] 已替换 `businessCode`、业务列表 URL、页面文案和业务行类型。
- [ ] 五类元数据均按 `data.list` 解包，并按 `sort` 排序。
- [ ] 新请求全部经 `@xbb-erp/api-sdk`，没有新增 `fetch` 或 Axios 实例。
- [ ] `loadList` 请求包含分页、关键字和组件派发的 `conditions`。
- [ ] `renderCell` 使用显式 `attrMap`，未知字段返回 `—`。
- [ ] 每行有稳定的 `id`，分页绑定了完整 `pageHelper`。
- [ ] 顶部按钮、表格按钮、行按钮的事件边界已分别确认。
- [ ] 有 loading、error、empty 三种状态。
- [ ] 补充了页面行为测试，至少覆盖元数据加载、数据展示、查询/重置和关键业务动作。
- [ ] 提交前执行 `pnpm lint`、`pnpm typecheck` 和受影响包测试。

## 九、参考入口

- 真实完整装配：`apps/admin-web/src/modules/customer/list/CustomerListPage.vue`
- 可复制页面骨架：`apps/admin-web/src/modules/template/list/ListPageTemplate.vue`
- 同类真实实现：`apps/admin-web/src/modules/supplier/list/SupplierListPage.vue`
- 组件源码：`apps/admin-web/src/components/list/`
- 类型定义：`apps/admin-web/src/components/list/types.ts`
- 组件测试：`apps/admin-web/src/components/list/ListFilterPanel.spec.ts`
- 页面测试：`apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts`
- 工程规约：`docs/前端技术规约.md`
