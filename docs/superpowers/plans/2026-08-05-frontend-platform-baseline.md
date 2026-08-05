# ERP 前端基础技术栈与规约 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立 Element Plus、Vant、VisActor、Pinia、Axios 和 Oxlint 的可持续基础边界，并将规约写入项目文档。

**Architecture:** 平台组件依赖留在各自应用；Axios 集中在 `packages/api-sdk`；`packages/ui` 只保留纯渲染共享能力；业务组件留在应用业务模块；VChart 在两端按需使用，VTable 默认只用于后台，稳定复用后再上升共享适配包。

**Validation:** `pnpm install`、`pnpm lint`、`pnpm typecheck`、`pnpm test`、两个应用 build。

## Global Constraints

- 中文注释和项目文档。
- 保留现有业务行为，不批量迁移 fetch。
- 不创建不必要的跨应用抽象。
- 不提交 commit，除非用户明确要求。
- Node.js `>=20.19.0`，pnpm `9.12.0`。

## Task 1: 根工具链与 Node 前置条件

- Status: Done
- Files: `package.json`, `.oxlintrc.json`
- Result: 增加 `oxlint`、`lint` / `lint:fix`，声明 Node 版本和忽略目录。
- Acceptance: `pnpm lint` 可加载配置；文档说明 Oxlint 不替代格式化工具。

## Task 2: 应用平台依赖与入口装配

- Status: Done
- Files: `apps/admin-web/package.json`, `apps/admin-web/vite.config.ts`, `apps/admin-web/src/app/plugins.ts`, `apps/admin-web/src/main.ts`, `apps/mobile-web/package.json`, `apps/mobile-web/vite.config.ts`, `apps/mobile-web/src/app/plugins.ts`
- Result: 后台使用 Element Plus（resolver 按需导入）+ Pinia + `@visactor/vtable` + `@visactor/vchart`，移动端使用 Vant + Pinia + `@visactor/vchart`；自动导入 resolver 与平台隔离一致。
- Acceptance: 移动端不再引用 `ElementPlusResolver`；后台入口安装 Element Plus 和 Pinia。

## Task 3: Axios API SDK

- Status: Done
- Files: `packages/api-sdk/package.json`, `packages/api-sdk/src/index.ts`, `packages/api-sdk/src/request.ts`, `packages/api-sdk/src/request.spec.ts`
- Result: 提供统一 Axios client、响应信封解包、token 扩展点、请求错误类型和最小单测。
- Acceptance: `success: true` 返回 `data`；`success: false` 抛出 `ApiRequestError`；保留 HTTP status 和业务 code。

## Task 4: 文档和 superpowers 规约

- Status: Done
- Files: `CLAUDE.md`, `docs/前端技术规约.md`, `docs/superpowers/specs/2026-08-05-frontend-platform-baseline-design.md`, this plan
- Result: 固化包边界、组件库使用边界、状态归属、Axios 调用规约、Oxlint 流程、收益风险与后续建议。
- Acceptance: 新人可从 `CLAUDE.md` 跳转到完整规约，并能追溯 spec/plan。

## Task 5: 存量请求迁移

- Status: Todo
- Goal: 按领域将现有 `fetch` 调用迁移到 `@xbb-erp/api-sdk`，保持行为兼容。
- Depends on: Task 3
- Constraints: 每个领域单独提交；先更新测试 mock，再替换实现；不改 URL、请求体和用户可见错误语义。
- Acceptance: 新增业务无直接 `fetch`；受影响模块测试、类型检查和页面 smoke test 全部通过。

## Task 6: 后续工程能力

- Status: Todo
- Goal: 评估格式化、OpenAPI 类型生成、环境变量 schema、认证权限、错误监控、Playwright、组件文档和依赖安全扫描。
- Depends on: Task 4
- Acceptance: 形成独立 spec 或决策记录，不把未确认的工具提前塞入基础包。

## Review Checklist

- [x] Element Plus 与 Vant 依赖按应用隔离。
- [x] VTable/VChart 未被规定为所有 CRUD 表格的默认实现。
- [x] Pinia 没有被放进纯 `packages/shared`。
- [x] Axios 统一处理后端 envelope 和错误。
- [x] Oxlint Node 版本门槛已写入项目规约。
- [x] 现有 fetch 存量迁移被单独拆任务，避免基础设施提交扩大回归面。
- [x] 运行安装、构建、类型检查、测试和 lint，并在 spec 的“当前验证基线”记录结果；后台存量失败单独留档。
