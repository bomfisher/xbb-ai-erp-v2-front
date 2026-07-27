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


## 公共约束
- 后端接口会有通用的外层包装,接口很新数据在data中
`{"code":"1","message":"错误描述","success":true,"data":{}}`