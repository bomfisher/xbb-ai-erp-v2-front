---
name: erp-frontend-page-delivery
description: 根据页面规格在本仓库生成 Vue 3 组件化 ERP 管理端页面、API Adapter、路由、注册表和测试。用于新增列表页、抽屉表单页或嵌入式主子表区块，并校验页面角色、后端契约和组件复用。
---

# ERP 前端页面交付

先读取前端 `AGENTS.md`、相关后端 API 原子文档、已有同类模块和 `docs/前端技术规约.md`。修改前检查工作区并确认是否创建 worktree。

## 页面角色

- `ROOT_PAGE`：生成列表页、抽屉表单、API Adapter、路由、`pageRegistry` 和测试。
- `EMBEDDED_SECTION`：只作为 ROOT_PAGE 的 `items`、Tab 或表单分区；禁止生成路由、列表页和独立抽屉。
- `READ_ONLY_TAB`：仅生成宿主页面的只读 Tab 适配，不产生写操作。

## 执行步骤

1. 编写规格 YAML，明确模块、路由、业务编码、后端 API 前缀、根页面和嵌入区块；`draftMode` 默认 `CREATE_ONLY`，仅在后端尚未提供草稿接口时显式设为 `NONE`。
2. 使用仓库根 `scripts/scaffold_frontend_page.py --spec <规格> --project-root .` 执行 dry-run；该脚本是页面、路由、注册表和列表元数据接入的唯一生成入口。
3. 经确认后使用 `--apply` 生成 ROOT_PAGE；存量生成页需要补齐列表能力时，额外使用 `--upgrade-list-page --apply`，需要补齐新建/编辑动态表单时使用 `--upgrade-form-drawer --apply`，不得手工复制客户列表代码。
4. ROOT_PAGE 列表必须同时生成并消费 `filter`、`header`、`topButton`、`bottomButton`、`rowAction` 五类公共元数据：筛选复用 `ListFilterPanel`，表格复用 `ListDataTable`，顶部/底部操作分别复用 `ListTableHeaderActions`、`ListPageFooterActions`，分页复用 `ListPagination`。
5. API 请求必须使用 `@xbb-erp/api-sdk`；新建通过 `addItem`、编辑通过 `updateItem` 获取同一结构的 `headList + data`，页面必须遍历完整 `headList` 并由 `DynamicFormField` 按 `fieldType` 渲染。不得假定存在 `items`、子表、明细区或“添加明细”按钮；`PRODUCT(50)` 等复杂交互属于字段组件能力。业务页面不得硬编码表单字段、筛选字段、列表表头或按钮元数据。
6. `draftMode=CREATE_ONLY` 时仅新建态展示并调用 `saveDraft`、`draftList`、`loadDraft`；编辑态只能加载 `updateItem` 并正式保存，禁止出现任何草稿 UI 或请求。
7. 再次运行同一脚本（不带 `--apply`）验证列表页、动态表单与 API Adapter；随后运行 `pnpm lint`、`pnpm typecheck` 和受影响 Vitest。

## 契约门禁

- 列表元数据来自公共列表接口；表单字段来自 `headList + data`，不得把后端字段规则硬编码为页面事实源。
- 脚本校验不到 `ListFilterPanel`、`ListTableHeaderActions`、`ListPageFooterActions`、`ListDataTable`、`ListPagination` 或五个公共元数据接口时必须失败，禁止交付空壳列表页。
- 脚本校验不到 `headList`、`DynamicFormField`、`addItem/updateItem` 链路或错误生成草稿模式时必须失败，禁止交付硬编码字段表单。
- 每个写入请求传递 `corpid` 与 `userId`；入库、提交等幂等操作额外传递 `idempotentNo`。
- 后端接口尚未实现的正式动作只显示为待接入状态，不伪造成功反馈。
