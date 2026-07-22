# ERP 前端项目骨架设计

## 1. 背景与目标

本次工作基于 `docs/前端架构设计文档.md`，在前端仓库内初始化一个最小可安装的 ERP 前端 monorepo 骨架。

目标是：

- 建立 `pnpm workspace` 根结构
- 初始化 `apps/admin-web` 与 `apps/mobile-web` 两个应用空壳
- 初始化 `packages/api-sdk`、`packages/shared`、`packages/ui` 三个共享包空壳
- 补齐最小基础配置，使 `pnpm install` 能识别 workspace 并完成依赖安装

本次目标不是运行前端页面，也不是开始业务模块开发。

## 2. 范围确认

### 2.1 本次包含

- 根目录 workspace 配置
- 根目录基础 `package.json`
- `pnpm-workspace.yaml`
- 根级 TypeScript 基础配置
- `apps/admin-web` 目录骨架与基础配置
- `apps/mobile-web` 目录骨架与基础配置
- `packages/api-sdk` 包骨架与基础配置
- `packages/shared` 包骨架与基础配置
- `packages/ui` 包骨架与基础配置
- 共享包与应用包之间的最小依赖关系建立

### 2.2 本次不包含

- 不删除任何现有文件
- 不创建具体业务模块目录
- 不创建页面、布局、路由实现
- 不创建 `main.ts`、`App.vue`、`index.html`
- 不实现请求层、状态管理、权限、主题、组件库细节
- 不填充真实接口代码、共享工具代码、共享组件代码

## 3. 设计原则

### 3.1 最小可安装

所有配置以“先能完成 `pnpm install` 并建立工程结构”为目标，不提前扩展到运行态实现。

### 3.2 结构先行，内容后置

先把目录层次、包边界、依赖方向和配置关系搭好；具体业务与运行时代码留到后续模块开发时按需补充。

### 3.3 避免预建过深空目录

遵循主文档“按需增加”原则，仅预建当前骨架真正需要的应用级目录与共享包基础目录，不提前生成具体业务实体目录。

### 3.4 保持与架构文档一致

目录职责、应用与共享包边界遵循 `docs/前端架构设计文档.md` 中的推荐结构。

## 4. 仓库级骨架设计

### 4.1 顶层结构

仓库维持以下核心结构：

```text
apps/
  admin-web/
  mobile-web/
packages/
  api-sdk/
  shared/
  ui/
docs/
package.json
pnpm-workspace.yaml
tsconfig.base.json
```

### 4.2 顶层职责

- `apps/`：放可运行应用，但本次仅初始化空壳与配置
- `packages/`：放跨应用共享能力，但本次仅初始化空包
- `docs/`：保留现有架构文档和 UI 参考文件，不做删除
- 根 `package.json`：承载 workspace 级脚本与开发依赖入口
- `pnpm-workspace.yaml`：声明 workspace 范围
- 根 TypeScript 配置：作为各应用与各包的继承基础

## 5. 应用层骨架设计

### 5.1 应用清单

本次初始化两个应用：

- `apps/admin-web`
- `apps/mobile-web`

### 5.2 应用目录骨架

两个应用均预留最小 `src/` 结构：

```text
src/
  app/
  router/
  layouts/
  assets/
  components/
  composables/
  core/
  constants/
  utils/
  modules/
  types/
```

### 5.3 应用配置文件

每个应用初始化以下最小配置：

- `package.json`
- `tsconfig.json`
- `vite.config.ts`

用途如下：

- `package.json`：声明应用名、基础脚本、依赖
- `tsconfig.json`：继承根配置，作为应用侧 TypeScript 入口
- `vite.config.ts`：建立 Vue 3 + Vite 5 的最小构建配置

### 5.4 当前刻意不创建的运行态文件

为了严格符合“只建目录和基础配置”的范围，本次不创建：

- `main.ts`
- `App.vue`
- `index.html`
- 路由表
- 页面组件
- 布局组件

因此两个应用当前是“工程骨架已成立”，但不是“已可运行页面应用”。

## 6. 共享包骨架设计

### 6.1 `packages/api-sdk`

职责定位：后续统一接口访问层。

本次只建立：

- `package.json`
- `tsconfig.json`
- `src/`
- 必要的入口占位文件

本次不放：

- OpenAPI 生成结果
- 请求客户端实现
- 业务接口封装

### 6.2 `packages/shared`

职责定位：跨应用共享常量、类型、纯函数。

本次只建立：

- `package.json`
- `tsconfig.json`
- `src/`
- 必要的入口占位文件

本次不放：

- 具体业务常量
- 业务语义工具函数
- Vue 运行时相关代码

### 6.3 `packages/ui`

职责定位：跨应用共享 UI 组件、样式令牌、基础样式能力。

本次只建立：

- `package.json`
- `tsconfig.json`
- `src/`
- 必要的入口占位文件

本次不放：

- 基础组件实现
- 主题实现
- 设计令牌细节
- 组件样式实现

## 7. 配置策略

### 7.1 workspace 配置

根目录使用 `pnpm-workspace.yaml` 纳入：

- `apps/*`
- `packages/*`

这样 `pnpm install` 时可以一次识别所有应用包与共享包。

### 7.2 包管理策略

使用 `pnpm@9.12.0`，与仓库现有约束保持一致。

根 `package.json` 提供统一的 workspace 入口和基础脚本，但不过度设计复杂脚本体系。

### 7.3 TypeScript 配置策略

采用“根基础配置 + 子包继承”的方式：

- 根配置负责公共编译选项
- 应用和共享包各自拥有本地 `tsconfig.json`
- 当前只解决工程联通，不提前引入复杂路径别名和多层构建链

### 7.4 Vite 配置策略

两个应用各自保留最小 `vite.config.ts`：

- 使用 Vue 插件
- 保持 ESM 规范
- 只提供基础构建配置

当前不增加运行时入口相关配置，因为没有页面入口文件。

## 8. 依赖关系设计

### 8.1 允许建立的依赖方向

- `apps/admin-web` → `packages/api-sdk`
- `apps/admin-web` → `packages/shared`
- `apps/admin-web` → `packages/ui`
- `apps/mobile-web` → `packages/api-sdk`
- `apps/mobile-web` → `packages/shared`
- `apps/mobile-web` → `packages/ui`

### 8.2 当前不建立的复杂依赖

- 共享包之间不强行建立复杂互相依赖
- 不引入业务域之间的依赖
- 不加入状态管理、请求库、UI 框架等额外技术决策，除非基础构建联通所必需

## 9. 验证策略

本次验证目标限定为：

1. `pnpm install` 可以成功执行
2. workspace 可以识别 `apps/*` 与 `packages/*`
3. 基础配置文件之间无明显断链

本次不以以下结果作为验收目标：

- 页面能打开
- 路由能跳转
- 应用能渲染 UI
- 业务模块能工作

## 10. 风险与约束

### 10.1 有意保留的空壳状态

由于不创建 `main.ts`、`App.vue`、`index.html`，后续若要运行应用，必须补齐运行时入口文件。

### 10.2 不删除现有文件

现有 `docs/UI`、架构文档、示例资源全部保留，因此本次不会解决“历史文件是否冗余”的问题。

### 10.3 暂不引入额外工程复杂度

当前不会预建过深目录，不会补齐尚未确定的构建脚本、lint、test、CI、路径别名体系，避免骨架阶段过度设计。

## 11. 实施后的预期状态

完成后，前端仓库将具备：

- 明确的 monorepo 顶层结构
- 两个应用空壳目录
- 三个共享包空壳目录
- 最小可安装的 workspace 配置
- 后续继续补 `main.ts`、路由、布局、模块代码时可直接演进的目录基础

但不会具备：

- 可直接启动的页面应用
- 可用的业务模块
- 已落地的共享组件和共享工具实现

## 12. 后续建议

本次骨架完成后，下一步建议按主文档顺序推进：

1. 先补某一个应用的最小运行时入口
2. 再补应用壳层布局和路由装配
3. 然后再按 `modules/<domain>/<entity>` 方式落具体业务模块
4. 当出现稳定复用后，再把能力上移到 `packages/shared` 或 `packages/ui`
