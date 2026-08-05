# Admin Web 菜单壳层接入设计

**日期：** 2026-07-23  
**前端应用：** `apps/admin-web`  
**设计基线：** `docs/UI/ui-v2`

## 1. 目标

在现有前端仓库中，为 `apps/admin-web` 落地一个真实可运行的后台菜单壳层页面：

- 页面启动后，请求本地 `8080` 后端菜单接口
- 使用固定入参拉取菜单数据
- 左侧展示多级菜单树
- 右侧展示空白工作区占位页
- 整体视觉对齐 `docs/UI/ui-v2` 设计稿

本次交付不是静态 HTML 原型，而是运行在 `apps/admin-web` 中的真实 Vue 页面。

## 2. 已确认约束

### 2.1 接口与请求参数

菜单数据来自后端本地运行的 `8080` 服务。

本次固定请求体：

```json
{
  "corpid": "demo-corp",
  "userId": "115014265324309213",
  "surface": "PC_ADMIN"
}
```

本期无需把这组参数做成登录态驱动或环境注入，先写死在菜单请求服务中。

### 2.2 页面范围

本次只做：

- 左侧菜单树
- 顶部轻量壳层头部
- 右侧空白工作区占位页

本次明确不做：

- 真实业务页面挂载
- 完整路由系统
- 权限路由守卫
- 面包屑
- 多标签页
- 用户中心
- 消息中心
- 菜单图标体系

### 2.3 右侧内容策略

右侧菜单内容暂时使用空白页占位。

点击叶子菜单后，右侧只展示：

- 当前菜单名称
- 当前 `routePath`
- 当前 `componentPath`
- 提示文案：页面内容待后续接入

后续等用户下一步命令，再继续把右侧替换为真实页面容器。

### 2.4 UI 设计来源

本次视觉与结构直接参考：

- `docs/UI/ui-v2/layout/admin-shell.html`
- `docs/UI/ui-v2/partials/sidebar.html`
- `docs/UI/ui-v2/pages/standard/menu-overview.html`

实现时采用“设计稿结构映射成 Vue 组件”的方式，而不是继续维护静态 HTML 副本。

## 3. 整体方案

采用 **先组件化设计基线，再接入真实运行入口** 的方案。

### 3.1 推荐原因

用户明确选择先走组件化设计沉淀，而不是直接在 app 内堆一个临时单页。这意味着本次的最佳路径是：

- 从 `ui-v2` 抽取后台壳层与侧栏结构
- 沉淀为 `apps/admin-web` 内的可复用 Vue 组件
- 再由真实应用入口组合这些组件，并接上菜单数据请求

这种做法比“直接做一个临时页面”更适合后续扩展，因为下一步接真实右侧内容时，不需要重做壳层与左侧导航。

### 3.2 不采用的方案

#### 方案 A：直接在 `apps/admin-web` 中堆一个一次性单页

不采用原因：

- 虽然启动更快，但会弱化 `ui-v2` 到真实组件的映射关系
- 后续扩展右侧真实页面时需要返工拆组件
- 不符合这次已选定的“先组件化沉淀”的方向

#### 方案 C：先只做 `docs/UI/ui-v2` 静态页，不接真实 app

不采用原因：

- 无法满足“真实接入”的目标
- 无法验证与后端菜单接口的联动
- 用户已经明确要求在前端仓库里生成真实 Web 菜单页面

## 4. 分层设计

### 4.1 组件层

建议在 `apps/admin-web/src/components` 下拆分：

- `layout/AppTopbar.vue`
- `menu/AppSidebar.vue`
- `menu/MenuTree.vue`
- `menu/MenuTreeNode.vue`

职责：

- `AppTopbar`：承接轻量顶部栏
- `AppSidebar`：管理左侧菜单区加载、错误、空态、树数据
- `MenuTree`：渲染整棵菜单树
- `MenuTreeNode`：递归渲染单个节点，处理展开 / 选中交互

### 4.2 布局层

建议新增：

- `src/layouts/AdminShell.vue`

职责：

- 负责页面的左右壳层布局
- 组合顶部栏、侧栏、工作区
- 管理当前选中菜单节点与右侧工作区的联动

### 4.3 页面层

建议新增：

- `src/pages/MenuWorkspacePage.vue`

职责：

- 承接右侧工作区占位显示
- 根据当前选中的叶子菜单展示标题与路径信息
- 当未选中任何叶子节点时展示空白占位提示

### 4.4 数据服务层

建议新增：

- `src/services/menu.ts`
- `src/types/menu.ts`

职责：

- `menu.ts`：封装菜单接口请求
- `menu.ts` 中固定发起 `POST http://localhost:8080/erp/v1/menu/list`
- `types/menu.ts`：维护请求 DTO、返回 VO、前端视图节点类型

### 4.5 应用入口层

建议补齐：

- `src/main.ts`
- `src/App.vue`
- `src/styles/admin-shell.css`

职责：

- `main.ts`：挂载 Vue 应用
- `App.vue`：只挂一个 `AdminShell`
- `admin-shell.css`：从 `ui-v2` 抽取壳层、侧栏、工作区的最小样式

## 5. 文件落位

### 5.1 新增文件

- `apps/admin-web/src/main.ts`
- `apps/admin-web/src/App.vue`
- `apps/admin-web/src/layouts/AdminShell.vue`
- `apps/admin-web/src/components/layout/AppTopbar.vue`
- `apps/admin-web/src/components/menu/AppSidebar.vue`
- `apps/admin-web/src/components/menu/MenuTree.vue`
- `apps/admin-web/src/components/menu/MenuTreeNode.vue`
- `apps/admin-web/src/pages/MenuWorkspacePage.vue`
- `apps/admin-web/src/services/menu.ts`
- `apps/admin-web/src/types/menu.ts`
- `apps/admin-web/src/styles/admin-shell.css`

### 5.2 参考但不直接修改的设计文件

- `docs/UI/ui-v2/layout/admin-shell.html`
- `docs/UI/ui-v2/partials/sidebar.html`
- `docs/UI/ui-v2/pages/standard/menu-overview.html`

本次实现以这些文件为参考，不要求反向修改它们。

## 6. 数据流与交互设计

### 6.1 启动流程

页面加载后：

1. `AdminShell` 挂载
2. `AppSidebar` 调用 `fetchMenuTree()`
3. `fetchMenuTree()` 请求后端菜单接口
4. 成功后把 `data.list` 渲染成左侧菜单树
5. 自动定位首个叶子菜单作为默认选中项
6. 右侧 `MenuWorkspacePage` 显示该叶子的占位信息

### 6.2 菜单交互

- 有 `children` 的节点：点击切换展开 / 收起
- 无 `children` 的节点：点击后设为当前选中菜单
- 当前选中节点高亮显示
- 展开状态由前端本地状态维护，不回写后端

### 6.3 默认选中策略

首次加载成功后：

- 若存在叶子节点，自动选中树中的首个叶子节点
- 若没有任何叶子节点，右侧展示“暂无页面内容”占位

### 6.4 错误与空态

- 加载中：左侧显示简化 loading 状态
- 请求失败：左侧显示失败提示 + 重试按钮
- 返回空菜单：左侧显示空状态，右侧显示空白占位

### 6.5 后端数据假设

前端默认后端返回的数据已经满足：

- 节点树结构已正确组装
- 孤儿节点已丢弃
- 叶子节点带 `routePath` / `componentPath`

前端本次不负责二次修正脏数据。

## 7. 视觉与样式设计

### 7.1 壳层结构

页面结构采用三段式：

- 左：固定宽度侧栏
- 上：轻量顶部栏
- 右：工作区内容区

整体密度、留白、卡片感沿用 `ui-v2` 的后台壳层风格。

### 7.2 左侧菜单样式

菜单树样式要求：

- 一级菜单有更高权重和更明显分组感
- 子级菜单通过缩进体现层级
- 当前选中项有高亮背景和强调色
- 展开节点有清晰的状态反馈

### 7.3 工作区样式

右侧占位页采用：

- 页面标题
- 路径信息卡片
- 空白说明区

目标是让右侧看起来像真实后台页面，而不是一个随意的空白块。

### 7.4 顶部栏样式

顶部栏保持极简：

- 系统标题或产品名
- 当前区域提示

本次不加复杂全局操作，避免把范围拉大。

## 8. 为什么本期不引入完整路由系统

本期先不引入 `vue-router` 的原因是：

- `apps/admin-web` 当前仍是空壳
- 用户已经明确右侧内容暂时空白占位
- 若现在就引入完整动态路由、守卫、菜单映射，会显著扩大范围

因此本期更合适的路径是：

- 先完成真实数据驱动的后台壳层
- 左侧菜单真实可点
- 右侧用状态驱动的占位页承接
- 等下一步命令再决定是否升级为完整路由模式

## 9. 测试策略

遵循 TDD：先写失败测试，再写最小实现。

### 9.1 类型与服务测试

优先覆盖：

- 菜单接口返回结构能被正确转换
- 空菜单返回空数组
- 请求失败时抛出可被页面消费的错误

### 9.2 组件行为测试

优先覆盖：

- 菜单树递归渲染
- 分组节点能展开 / 收起
- 叶子节点点击后触发选中
- 首个叶子节点自动选中
- 空状态与错误状态展示

### 9.3 应用级验证

至少验证：

- `pnpm --filter @xbb-erp/admin-web typecheck`
- `pnpm --filter @xbb-erp/admin-web build`

如果可运行预览环境可用，再补实际页面打开验证。

## 10. 边界与留白

### 10.1 本期明确不做

- 完整路由系统
- 路由守卫
- 菜单权限控制
- 顶部用户中心
- 顶部消息中心
- 图标体系
- 面包屑
- 多标签页
- 真实业务内容页

### 10.2 后续可扩展方向

后续用户若继续推进，可以在当前结构上自然扩展：

- 将 `MenuWorkspacePage` 替换为真实路由容器
- 把固定请求参数切换为登录态或环境注入
- 为菜单节点挂接真实页面组件
- 加入面包屑、页签、权限控制

## 11. 结论

本次前端菜单接入采用“先把 `ui-v2` 设计稿映射成 Vue 组件，再在 `apps/admin-web` 内真实挂载运行”的方案。

这样既满足了真实接入目标，又为后续右侧真实页面接入保留了清晰的扩展边界；本期聚焦后台壳层、左侧菜单树与右侧空白工作区，不把范围提前放大到完整路由与权限系统。
