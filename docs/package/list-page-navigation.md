# 后台页面导航地图

这是后台列表页和新建编辑页相关代码、组件与文档的索引页。生成代码、评审实现或排查问题时，从这里选择入口，避免在整个仓库盲目搜索。

## 目标导航

| 你要做什么 | 首先打开 | 然后查看 |
| --- | --- | --- |
| 新建一个标准列表页 | `apps/admin-web/src/modules/template/list/ListPageTemplate.vue` | [`list-page-components.md`](./list-page-components.md) 的“标准装配流程” |
| 理解完整真实业务 | `apps/admin-web/src/modules/customer/list/CustomerListPage.vue` | `apps/admin-web/src/modules/customer/list/CustomerListPage.spec.ts` |
| 对照另一个领域实现 | `apps/admin-web/src/modules/supplier/list/SupplierListPage.vue` | `apps/admin-web/src/modules/product/list/ProductListPage.vue` |
| 查公共组件 props/events | `apps/admin-web/src/components/list/` | `apps/admin-web/src/components/list/types.ts` |
| 查筛选条件行为 | `apps/admin-web/src/components/list/ListFilterPanel.vue` | `apps/admin-web/src/components/list/ListFilterConditionRow.vue` |
| 查表头、单元格和行操作 | `apps/admin-web/src/components/list/ListDataTable.vue` | `apps/admin-web/src/components/list/ListRowActions.vue` |
| 查分页和按钮布局 | `apps/admin-web/src/components/list/ListPagination.vue` | `ListTableHeaderActions.vue`、`ListPageFooterActions.vue` |
| 查接口、请求层和提交要求 | `docs/前端技术规约.md` | 第 5、6 节 |
| 查 UI 视觉参考 | `docs/UI/ui-v2/pages/standard/list-page.html` | `docs/UI/ui-v2/partials/list-toolbar.html` |
| 新建/编辑页字段组件 | [`form-page-components.md`](./form-page-components.md) | `DynamicFormField`、`DynamicFormSection` 和 `fieldType` 映射 |
| 查 12/16 选择和 50 子档容器 | `field-business-select.md` | 业务选择、产品明细和回显协议 |

## 页面数据流

```text
businessContext
  ├─ common/list/filter     → filters       → ListFilterPanel
  ├─ common/list/header     → headers       → ListDataTable
  ├─ common/list/topButton  → topButtons    → ListTableHeaderActions
  ├─ common/list/bottomButton → bottomButtons → ListPageFooterActions
  ├─ common/list/rowAction  → rowActions    → ListDataTable/ListRowActions
  └─ <domain>/list          → rows/pageHelper → ListDataTable/ListPagination

ListFilterPanel
  ├─ update:keyword    → keyword
  ├─ update:conditions → conditions
  ├─ submit            → loadList(1)
  └─ reset             → 清空条件并 loadList(1)

ListTableHeaderActions → handleHeaderAction → 新增/批量操作/导入
ListRowActions         → handleRowAction    → 编辑/详情/关联业务
ListPagination         → loadList(page)     → 更新 rows/pageHelper
```

## 按问题跳转

- 看不到筛选项：先查 `common/list/filter` 的 `data.list`，再查 `ListFilterPanel` 的 `filters` prop。
- 筛选条件格式不对：查 `ListFilterPanel` 的 `serializeConditions` 和 `ListFilterCondition`。
- 看不到表头：查 `common/list/header`、`HeaderField.attrName`，不要先查列表返回的 `headList`。
- 单元格显示“—”：查页面 `renderCell` 的 `attrMap`，再对照后端 header 的 `attr`。
- 表格按钮无动作：查 `ListTableHeaderActions` 的 `@action` 和页面 `handleHeaderAction`。
- 页面头部按钮无动作：确认 `ListPageFooterActions` 当前只有渲染能力，不能直接接业务事件。
- 行编辑无动作：查 `rowActions` 是否传给 `ListDataTable`，以及 `@row-action` 是否接通。
- 查询没有刷新：查 `handleSubmit` 是否调用 `loadList(1)`，以及请求体是否带 `conditions`。
- 翻页越界或不动：查 `pageHelper.page`、`hasLeft`、`hasRight` 和 `loadList(page)`。
- 页面一直空白：先看 `loading`、`errorMessage`，再看请求是否正确从 `data` 解包。

## 目录关系

```text
apps/admin-web/src/
├─ components/list/                 # 只做通用列表渲染和交互
│  ├─ types.ts                      # Filter/Header/Button/RowAction 协议
│  ├─ ListPageLayout.vue
│  ├─ ListFilterPanel.vue
│  ├─ ListDataTable.vue
│  ├─ ListTableHeaderActions.vue
│  ├─ ListPageFooterActions.vue
│  ├─ ListPagination.vue
│  └─ ListRowActions.vue
├─ modules/<domain>/list/            # 业务页面、行类型、字段映射、动作处理
└─ modules/template/list/            # 可复制的页面骨架

docs/package/
├─ README.md                          # 统一文档入口和目录约定
├─ list-page-navigation.md             # 列表页/表单页导航索引
├─ list-page-components.md              # 列表页协议、装配、生成和排查
├─ form-page-components.md              # 新建编辑页字段组件规范
├─ field-business-select.md             # fieldType 12/16/50 选择字段协议
└─ product-module-components.md         # 商品模块对接说明
```

## 最小执行路径

1. 复制模板并替换业务上下文、列表接口和行类型。
2. 读取五类元数据，确认响应均从 `data` 解包。
3. 连接四个页面状态：`filters`、`headers`、`buttons`、`rows/pageHelper`。
4. 实现 `renderCell` 显式字段映射和头部/行操作处理。
5. 对照导航中的问题清单补测试，再执行 `pnpm lint`、`pnpm typecheck` 和受影响包测试。

新建/编辑页字段问题：先看 [`form-page-components.md`](./form-page-components.md)，遇到
`fieldType 12` 或 `50` 再转到 [`field-business-select.md`](./field-business-select.md)。
