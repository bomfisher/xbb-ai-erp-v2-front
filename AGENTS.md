# Claude Rules

## agent约束
- 对话永远在中文语境下，注释使用中文
- 后端仓库位置/Users/bomfish/xbb-ai-erp-v2
- 主动询问我，代码修改是否要创建worktree
- ui参考在 `doc/UI`

## 项目约束
- 工程组织：pnpm monorepo，workspace 
- 包管理：pnpm@9.12.0
- 前端框架：Vue 3
- 路由：vue-router 4
- 构建工具：Vite 5
- Vue 构建插件：@vitejs/plugin-vue
- 语言：TypeScript 5
- 类型检查：vue-tsc
- 测试：Vitest
- 模块规范：整体采用 ES Module
- Node.js：>=20.19.0

## 启动命令
- pnpm --filter @xbb-erp/admin-web dev 运行web端


## 前端技术规约
- 完整规约见 `docs/前端技术规约.md`，涉及组件库、状态管理、图表、请求层、lint 和包边界时，以该文档为准。
- `apps/admin-web` 使用 Element Plus；`apps/mobile-web` 使用 Vant。两个平台的基础组件不得交叉引入。
- `packages/ui` 只承载跨业务、偏渲染的共享组件和设计令牌，不承载具体业务模块组件；业务组件放在对应应用的 `src/modules/**/components`。
- 接口请求统一经 `@xbb-erp/api-sdk` 的 Axios 封装调用；新代码禁止直接创建 Axios 实例或新增 `fetch` 请求。
- Pinia store 按应用或业务模块就近放置，禁止把页面临时状态无理由提升为全局状态。
- 后台和移动端均可按需使用 VChart；VTable 默认仅用于后台高性能表格和透视分析，普通 CRUD 表格优先使用平台组件库。
- 提交前至少执行 `pnpm lint`、`pnpm typecheck` 和受影响包的测试。
- 需求开发遵循 `docs/superpowers/specs` 与 `docs/superpowers/plans` 的先设计、再拆解、再验证流程。
- 


## 公共约束
- 后端接口会有通用的外层包装,接口很新数据在data中
`{"code":"1","message":"错误描述","success":true,"data":{}}`
- 禁用 SKILL `superpowers`。
- 所有新增或修改的 TypeScript、Vue、CSS 文件必须按项目既有风格格式化；禁止压缩为单行或将多个语句堆叠在一行。没有格式化器时必须在交付前人工整理缩进、换行和导入顺序。
