# ERP 前端基础技术栈与规约设计

## 1. 基本信息

| 字段 | 内容 |
| --- | --- |
| 需求名称 | ERP 前端基础组件、请求层、状态管理与 lint 基线 |
| 文档状态 | Review |
| 日期 | 2026-08-05 |
| 关联规约 | `docs/前端技术规约.md` |
| 关联计划 | `docs/superpowers/plans/2026-08-05-frontend-platform-baseline.md` |

## 2. 背景与现状

仓库已经建立 pnpm monorepo、Vue 3、Vite、TypeScript、Vitest 和 `apps/admin-web` / `apps/mobile-web` 双应用结构，同时存在 `packages/api-sdk`、`packages/shared`、`packages/ui` 三个共享包。

当前存在以下事实：

- 后台页面已有运行态实现，但大量领域请求仍直接使用 `fetch`。
- `packages/ui` 目前只是空的共享包边界，真实公共业务组件主要位于 `apps/admin-web/src/components`。
- 移动端仍处于骨架阶段，现有 Vite 配置误用了 `ElementPlusResolver`，且依赖未声明。
- 尚未安装 Element Plus、Vant、VisActor、Pinia、Axios 或 Oxlint。
- 仓库已有 `docs/superpowers/specs` 和 `docs/superpowers/plans` 约定，适合继续用同一流程沉淀技术决策。

## 3. 预期结果

- 后台端基础渲染能力统一到 Element Plus。
- 移动端基础渲染能力统一到 Vant，避免和后台组件库混用。
- 后台复杂数据表格具备 VTable 基础依赖，后台和移动端都具备 VChart 基础依赖和使用边界。
- 两个应用都可使用 Pinia，但 store 归属遵循应用和业务模块边界。
- `packages/api-sdk` 提供 Axios 实例、响应信封解包和统一错误类型。
- 根目录提供 Oxlint 命令和可审阅配置。
- 新规约写入项目文档，后续业务开发能据此拆分基础组件、业务组件和请求层。

## 4. 目标与非目标

### 目标

- 建立依赖归属和应用边界。
- 建立 Axios 请求层的最小可用 API。
- 建立组件、图表、状态和静态检查规约。
- 保持现有业务页面和测试行为兼容。

### 非目标

- 本次不批量重写全部现有 `fetch` 调用。
- 本次不重做现有业务页面视觉和组件实现。
- 本次不预建复杂的 `packages/visualization` 或跨应用 store 包。
- 本次不引入 Storybook、格式化工具、OpenAPI 生成器或 E2E 框架。

## 5. 方案总览

采用“应用平台组件隔离、共享请求协议集中、业务组件按需上升”的方案：

1. `apps/admin-web` 安装 Element Plus、Pinia、`@visactor/vtable`、`@visactor/vchart` 以及自动导入工具；Element Plus 组件由 resolver 按需导入。
2. `apps/mobile-web` 安装 Vant、Pinia、`@visactor/vchart` 以及 Vant 自动导入工具，并删除 Element Plus resolver。
3. `packages/api-sdk` 安装 Axios，导出 `createApiClient`、`apiClient`、`get`、`post`、`request` 和 `ApiRequestError`。
4. 根目录安装 Oxlint，锁定 Node.js `>=20.19.0`，提供 `lint` 和 `lint:fix`。
5. 业务组件继续留在应用或模块目录，只有纯渲染且出现稳定跨场景复用后才进入 `packages/ui`。

### 备选方案

- **两个应用都使用 Element Plus**：放弃。移动端触控、体积和交互模型不如 Vant，且会破坏平台边界。
- **所有表格都替换成 VTable**：放弃。VTable 的复杂度和生命周期成本不适合普通 CRUD，Element Plus 表格更适合常规业务列表。
- **直接在每个页面创建 Axios 实例**：放弃。会造成 baseURL、鉴权、错误处理和超时策略分裂。
- **立即迁移全部 fetch**：延期。一次修改面过大，应按领域模块拆分迁移并保留现有行为回归测试。

## 6. 详细设计

### 6.1 依赖与入口

依赖表和入口文件以 `docs/前端技术规约.md` 为准。本次实际建立 Pinia 插件装配、移动端插件装配和 Vite 自动导入 resolver 配置；Element Plus 不做全量全局注册，以控制首屏包体积。

### 6.2 Axios 协议

SDK 以 `{ code, message, success, data }` 为统一响应信封。HTTP 错误和 `success: false` 都转换成 `ApiRequestError`，领域调用者只接收 `data`。

### 6.3 VisActor 使用边界

VChart 核心依赖安装在后台和移动端，供两端按页面动态导入；VTable 默认只安装在后台。VChart 没有官方 Vue wrapper，项目需由 Vue 适配组件负责实例生命周期；出现第二个跨页面稳定复用场景后，再创建专门的 `packages/visualization` 适配包，避免把尚未稳定的原始 API 过早固化为共享契约。

### 6.4 不影响其他业务的约束

- 保持现有 URL、请求体和后端响应协议。
- 不批量修改现有页面请求实现。
- 平台组件依赖不进入另一端应用。
- 新基础设施先补独立测试，再按模块迁移。

## 7. 验收标准

| ID | 场景 | 预期结果 | 验证方式 |
| --- | --- | --- | --- |
| AC-1 | 安装 workspace 依赖 | `pnpm install` 成功，锁文件包含新增依赖 | 命令验证 |
| AC-2 | 后台构建配置 | Element Plus resolver、Pinia 插件和 VisActor 依赖可解析 | `pnpm --filter @xbb-erp/admin-web build` |
| AC-3 | 移动端构建配置 | 使用 Vant resolver，不再引用 Element Plus resolver，VChart 依赖可解析 | `pnpm --filter @xbb-erp/mobile-web build` |
| AC-4 | Axios 信封解包 | 成功响应返回 `data`，业务失败抛出 `ApiRequestError` | `packages/api-sdk` 单测 |
| AC-5 | 静态检查 | Oxlint 配置可加载，根 `pnpm lint` 可执行 | 命令验证 |
| AC-6 | 既有业务回归 | 基础设施接入不新增后台构建错误；现有后台类型检查和部分测试存在本次变更前已存在的基线失败，需单独治理 | 后台 build、受影响包测试、基线对照 |
| AC-7 | 规约可发现 | `CLAUDE.md` 与技术规约指向一致，superpowers spec/plan 可追溯 | 文档审查 |

## 8. 风险与缓解

详见 `docs/前端技术规约.md` 的“收益与风险”。最高风险是 VisActor 的包体积和生命周期、双组件库主题维护、Oxlint Node 版本门槛，以及一次性迁移现有 fetch 造成回归；本次均采用按应用隔离、按场景懒加载、版本前置条件和分批迁移控制。

## 9. 测试策略

- API SDK：纯函数协议测试、错误类型测试；后续增加 Axios adapter 的请求头和 token 测试。
- 应用：后台和移动端构建、类型检查；平台插件装配保持最小 smoke test。
- 回归：现有 `apps/admin-web` Vitest 套件完整执行，fetch 存量迁移时逐模块替换测试 mock。
- 发布前：补 Playwright 关键页面、图表 resize/unmount 和大表格滚动验证。

## 10. 待确认问题

1. Axios 是否需要统一支持文件上传、下载和取消请求；默认按需要保留 `AxiosRequestConfig` 扩展。
2. 是否由前端维护 OpenAPI 生成物；默认建议接入并在 CI 校验。
3. 是否统一引入 Prettier 或 Oxfmt；本次只落 Oxlint，格式化工具另行决策。

## 11. 当前验证基线

- `pnpm install --registry=https://registry.npmjs.org`：通过。
- `pnpm --filter @xbb-erp/admin-web build`：通过；按需导入后产物约 220 kB JS / 22.6 kB CSS。
- `pnpm --filter @xbb-erp/mobile-web build`：通过。
- `pnpm --filter @xbb-erp/mobile-web typecheck`：通过。
- `pnpm --filter @xbb-erp/api-sdk typecheck && pnpm --filter @xbb-erp/api-sdk test`：通过，2 个测试通过。
- `pnpm lint`：通过但有 4 个现有 warning，未作为本次基础设施变更修复。
- `pnpm typecheck`：后台应用保留现有类型错误，集中在组织权限、商品/供应商列表和 SKU 供应商关联测试；共享包、API SDK 和移动端通过。
- `pnpm test`：后台保留 2 个现有失败测试及 4 个异步 mock 警告，未因本次入口和依赖接入新增可归因错误。
