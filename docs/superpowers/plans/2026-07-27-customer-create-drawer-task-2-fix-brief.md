# Task 2 Fix Brief

请修复 Task 2 复审中的 Important / Minor 问题，仅修改 Task 2 已涉及文件：

- `apps/admin-web/src/components/form/FormDrawerShell.vue`
- `apps/admin-web/src/components/form/FormDrawerShell.spec.ts`
- `apps/admin-web/src/components/form/DynamicFormField.vue`
- `apps/admin-web/src/components/form/DynamicFormSection.vue`
- `apps/admin-web/src/components/form/DynamicFormSection.spec.ts`
- `apps/admin-web/src/styles/admin-shell.css`

## 必修问题

1. `FormDrawerShell` 缺少底部关闭/取消操作区
- 当前只有头部关闭按钮
- 需要补 `form-drawer__footer`
- 底部需要有关闭/取消按钮
- 同步补样式与测试断言

2. `DynamicFormField` 的 `fieldKind` 与 `value` 不是响应式派生
- 当前在 setup 阶段只算一次
- 改成 `computed`
- 模板读取计算属性

3. `DynamicFormSection` 的 `sections` 不是响应式派生
- 当前在 setup 阶段只算一次
- 改成 `computed(() => groupFieldsBySection(props.headList))`

## 顺手修正的 Minor

4. 去掉 `DynamicFormField` 外层 wrapper 上无语义的 `disabled` 属性
- 只在真实控件上表达 disabled

5. 修正 `DynamicFormSection.spec.ts` 的禁用态断言
- 不再断 wrapper
- 改为断该字段内部真实控件的 `disabled`

## 约束
- 继续保持无客户业务请求、无路由、无保存流程
- 继续不创建 commit
- 只跑聚焦测试：
  `pnpm --dir /Users/bomfish/xbb-ai-erp-v2-front --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
- 把修复结果追加写入：
  `/Users/bomfish/xbb-ai-erp-v2-front/docs/superpowers/plans/2026-07-27-customer-create-drawer-task-2-report.md`

## 返回格式
- Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
- One-line test summary
- Concerns（如有）
- Report file path
