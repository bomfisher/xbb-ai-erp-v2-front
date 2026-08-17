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
2. 使用仓库根 `scripts/scaffold_frontend_page.py --spec <规格> --project-root . [--field-metadata <field-metadata.json>]` 执行 dry-run；该脚本是页面、路由、注册表和列表元数据接入的唯一生成入口。字段元数据含非空 `formSections` 时必须传入同一份 JSON，脚本生成分组模式的新建/编辑抽屉与 `formSections` API 类型；缺失或为空时生成默认动态抽屉，并由公共组件按 `headList.attr` 兼容布局。
3. 经确认后使用 `--apply` 生成 ROOT_PAGE；若页面、抽屉和 API Adapter 已存在但缺少 Vue Router 或 `pageRegistry` 接入，使用 `--route-only --apply`，它只能补路由与注册表，禁止重建已有页面文件。存量生成页需要补齐列表能力时，额外使用 `--upgrade-list-page --apply`，需要补齐新建/编辑动态表单时使用 `--upgrade-form-drawer --apply`，不得手工复制客户列表代码。
4. ROOT_PAGE 列表必须使用 `DynamicMetaListPage` 作为唯一大容器；容器统一请求、排序并动态装配 `filter`、`header`、`topButton`、`bottomButton`、`rowAction` 五类公共元数据，内部固定复用 `ListFilterPanel`、`ListDataTable`、`ListTableHeaderActions`、`ListPageFooterActions` 与 `ListPagination`。业务页面只允许提供业务编码、列表数据请求、业务抽屉和动作事件，禁止自行维护五类元数据的请求、状态、筛选、分页或渲染编排。
5. API 请求必须使用 `@xbb-erp/api-sdk`；新建通过 `addItem`、编辑通过 `updateItem` 获取同一结构的 `headList + data`。ROOT_PAGE 的业务抽屉必须只装配 `DynamicMetaFormDrawer` 和业务 Adapter；公共容器统一承担加载、保存、草稿、错误状态和 `DynamicFormSection` 渲染，禁止业务抽屉重复编排这些状态。普通字段由完整 `headList` 按 `fieldType` 渲染；`SUB_ITEM(49)` 加 `subField` 是唯一的可增删子表区块契约，联系人、地址、银行账户、开票信息等不得根据属性名或前端固定分区建模。动态表单必须置于分区卡片和响应式网格内，禁止在全屏抽屉裸放字段或让少量字段在超宽四列网格中产生大面积空白。不得假定存在 `items`、子表、明细区或“添加明细”按钮；`PRODUCT(50)` 等复杂交互属于字段组件能力。业务页面不得硬编码表单字段、筛选字段、列表表头或按钮元数据。
6. `draftMode=CREATE_ONLY` 时仅新建态展示并调用 `saveDraft`、`draftList`、`loadDraft`；编辑态只能加载 `updateItem` 并正式保存，禁止出现任何草稿 UI 或请求。
7. 再次运行同一脚本（不带 `--apply`）验证列表页、动态表单与 API Adapter；随后运行 `pnpm lint`、`pnpm typecheck` 和受影响 Vitest。

## 契约门禁

- 列表元数据来自公共列表接口；表单字段来自 `headList + data`，不得把后端字段规则硬编码为页面事实源。
- `formSections` 是后端字段元数据可选的展示协议：存在非空数组时，前端必须按 `order` 使用 `key/title/columns/collapsed/fields` 分组渲染；缺失或空数组时仅使用既有的 `headList.attr` 回退分组。页面脚手架以 `--field-metadata` 的同一事实源判断两种模式，禁止以模块名、路由或字段属性名推断分组。
- 脚本校验不到 `DynamicMetaListPage`、五个公共元数据接口或业务动作事件时必须失败，禁止交付空壳列表页；页面不得直接导入并拼装 `ListFilterPanel`、`ListDataTable`、`ListTableHeaderActions`、`ListPageFooterActions`、`ListPagination`。
- 脚本校验不到 `DynamicMetaFormDrawer`、业务 Adapter、`addItem/updateItem` 链路或错误生成草稿模式时必须失败，禁止交付硬编码字段表单；`SUB_ITEM(49)` 必须由公共子表字段组件依据 `subField` 装配，禁止把联系人、地址、银行账户或开票信息写为前端分区白名单。
- 所有选择数据字段（`USER`、`DEPT`、`BUSINESS`、`PRODUCT` 及其多选变体）统一使用 `BusinessDataSelectField`。后端 `businessSelectConfig` 只能携带目标 `businessCode`；前端 `businessSelectRegistry` 是快捷搜索、弹窗搜索、按 ID 回显、占位文案、标题和请求上下文的唯一事实源。禁止从后端读取或在业务页面硬编码选择 URL、请求体和展示语义；未注册编码或缺少编码时必须渲染禁用的待配置状态和原因。
- 选择回填由后端 `headList` 的独立 `selectionFillConfig.enabled` 显式开启；缺失、`false` 或非选择字段均不得触发回填请求。`DynamicFormField` 只上抛选择事件，`DynamicMetaFormDrawer` 仅在开关启用时调用当前业务 `DynamicFormAdapter.resolveSelectionFill(fieldAttr, referenceId)` 并应用服务端返回的 `patch`。业务 Drawer/API Adapter 只维护自身的 `/erp/v1/{business}/selectionFill` 路径一次，禁止按上游业务编码或目标字段在页面维护 URL、字段映射或 `if/else`；前端不得直接构造 patch。回填失败必须显示表单错误态，且选择字段未启用回填时不得调用 Adapter。
- 页面规格声明 `selectionFill: true` 时，必须由 `scripts/scaffold_frontend_page.py` 生成 `resolve{Business}SelectionFill` API 与 `resolveSelectionFill` Adapter 接入；脚本验证二者存在。规格未声明或为 `false` 时不得生成回填链路。为该能力补齐启用回填、未启用不请求、服务端 patch 应用和失败错误态测试。
- 列表筛选的 `fieldType` 是源字段类型，负责组件装配；`filterFieldType` 是查询协议类型，负责写入 `conditions[].fieldType`，禁止混用。仅 `DEMO`、`DEMO_SUB` 列表页开启源字段类型渲染：`COMB_MULTI(9)`、`CHECKBOX(10)` 在“同时包含 / 同时不包含”等组合操作下使用与表单相同的 `ElSelect multiple`，并由 `itemList` 驱动；`NUM_INT`、`NUM_DOUBLE`、`AMOUNT`、`STOCK`、`DATE`、`TIME` 以源类型选择与表单一致的输入控件。其他存量业务列表继续使用既有协议类型，除非其后端契约同时下发 `fieldType + filterFieldType` 且页面明确开启迁移开关。USER、DEPT、BUSINESS、PRODUCT 的表单和筛选均复用 `BusinessDataSelectField`；候选下拉必须脱离文档流，对话框必须使用高层级遮罩，避免在网格字段间错位。为动态筛选或表单新增、修改字段类型时，补齐已配置、缺失配置与选项渲染组件测试；新建页至少验证字段标签、禁用态和窄屏单列布局。
- `DATE` 和 `TIME` 控件展示本地日期/时间，但筛选条件值及新建、编辑保存数据必须转换为 13 位毫秒时间戳；回显时将时间戳转换回 `date` 或 `datetime-local` 可识别的格式，禁止提交 ISO 日期文本。
- 每个写入请求传递 `corpid` 与 `userId`；入库、提交等幂等操作额外传递 `idempotentNo`。
- 后端接口尚未实现的正式动作只显示为待接入状态，不伪造成功反馈。
- 菜单数据库返回的 `routePath/componentPath` 是后端菜单开通事实；前端 `--route-only` 只确保对应 Vue Router 与 `pageRegistry` 可解析，交付时必须用 `scripts/validate_menu_activation.py` 校验 `POST /erp/v1/menu/list` 返回了同一对路径。菜单返回的 `componentPath` 允许带前导 `/`，前端在查 `pageRegistry` 前必须规范化移除；规格中的 `componentPath/registryKey` 仍使用无前导 `/` 的标准键。
