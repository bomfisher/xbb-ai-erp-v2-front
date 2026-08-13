---
name: business-select-provider-registry
description: 在本前端仓库为新增或变更的业务选择编码维护公共 URL 常量和展示语义。用于字段元数据下发 businessSelectConfig.businessCode、业务选择报未注册 provider、或接入新的 quickSearch/dialogSearch/getById 后端接口时。
---

# 业务选择前端注册

先阅读前端 `AGENTS.md`、`docs/前端技术规约.md`、`docs/package/field-business-select.md` 与后端原子接口文档；修改前检查工作区并确认 worktree。

## 固定边界

- `businessCode` 是唯一注册键；后端字段元数据仅允许 `businessSelectConfig: { businessCode }`。
- 所有 URL、占位文案、弹窗标题和选择语义只维护在 `apps/admin-web/src/components/form/businessSelectRegistry.ts`，不得放在业务页面、Drawer、业务 API Adapter 或后端元数据。
- 使用 `BusinessDataSelectField` 完成所有 `BUSINESS`、`USER`、`DEPT` 选择；页面不得按字段名、路由或业务模块分支。
- 选择 URL 固定为 `/erp/v1/{moduleApiName}/{businessName}/businessSelect/{quickSearch|dialogSearch|getById}`；不得继续使用历史非标准前缀。
- 请求统一使用 `@xbb-erp/api-sdk`，禁止在选择组件使用 `fetch` 或新建 Axios 实例。

## 实施

1. 确认目标 `businessCode`、三条后端端点和候选展示语义；缺少后端端点时停止并要求先使用后端 skill。
2. 在公共注册表增加一个 `BusinessSelectProvider` 常量，并以大写 `businessCode` 注册；历史别名只在已有兼容需求时保留。
3. 确保解析优先使用 `businessCode`；后端缺失编码或未注册编码必须显示禁用的待配置状态与原因，不得抛未捕获异常。
4. 不修改任何业务页面以适配一个选择对象；同一编码的所有表单和筛选自动复用 provider。
5. 为“仅 businessCode、businessType 为 null”的真实元数据写回归测试，并验证三端点、候选回显及未注册编码的禁用态。
6. 运行 `pnpm --filter @xbb-erp/admin-web typecheck` 与受影响 Vitest；接口路径变更时同步检查主目录 `业务选择能力调用说明.md`。
