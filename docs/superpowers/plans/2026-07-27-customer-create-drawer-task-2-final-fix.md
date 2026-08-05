# Task 2 Final Tiny Fix

只修最后一个残留问题：

- 文件：`apps/admin-web/src/components/form/DynamicFormField.vue`
- 问题：文本展示分支仍在 `div.field.dynamic-form__readonly` 上保留 `:disabled="field.editable !== 1"`，这是无语义属性，应该移除。

## 约束
- 只改这一个文件；如果需要补测试，只能顺手补 Task 2 已有测试文件，不能扩范围。
- 不创建 commit。
- 跑聚焦测试：
  `pnpm --dir /Users/bomfish/xbb-ai-erp-v2-front --filter @xbb-erp/admin-web exec vitest run src/components/form/FormDrawerShell.spec.ts src/components/form/DynamicFormSection.spec.ts`
- 把结果追加写入：
  `/Users/bomfish/xbb-ai-erp-v2-front/docs/superpowers/plans/2026-07-27-customer-create-drawer-task-2-report.md`

## 返回格式
- Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
- One-line test summary
- Concerns（如有）
- Report file path
