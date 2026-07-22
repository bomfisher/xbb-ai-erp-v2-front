# ERP 前端项目骨架 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 初始化一个最小可安装的 ERP 前端 monorepo 骨架，包含两个应用空壳和三个共享包空壳。

**Architecture:** 采用 pnpm monorepo 组织 `apps/` 与 `packages/`，根目录负责 workspace 与基础 TypeScript 配置，应用包只保留目录与最小构建配置，共享包只保留包边界与入口占位。先保证依赖安装和工程识别成立，再把运行时入口与业务内容留到后续模块开发。

**Tech Stack:** pnpm@9.12.0, Vue 3, vue-router 4, Vite 5, @vitejs/plugin-vue, TypeScript 5, vue-tsc, Vitest, ES Module

## Global Constraints

- 对话永远在中文语境下
- 前端仓库位置 `/Users/bomfish/xbb-ai-erp-v2-front`
- 项目工程组织：pnpm monorepo，workspace
- 包管理：pnpm@9.12.0
- 前端框架：Vue 3
- 路由：vue-router 4
- 构建工具：Vite 5
- Vue 构建插件：@vitejs/plugin-vue
- 语言：TypeScript 5
- 类型检查：vue-tsc
- 测试：Vitest
- 模块规范：整体采用 ES Module
- 本次不删除任何现有文件
- 本次不创建具体业务模块
- 本次不创建 `main.ts`、`App.vue`、`index.html`
- 本次目标是 `pnpm install` 可用，不要求页面可运行

---

### Task 1: 建立仓库级 workspace 骨架

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Modify: `.gitignore:1-40`

**Interfaces:**
- Consumes: `apps/*`、`packages/*` 的 workspace 目录约定
- Produces: 根级 workspace 配置、TypeScript 基础配置、仓库级脚本入口

- [ ] **Step 1: 写根目录配置草案**

```json
{
  "name": "xbb-ai-erp-front",
  "private": true,
  "packageManager": "pnpm@9.12.0",
  "scripts": {
    "build": "pnpm -r build",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "vue-tsc": "^2.0.0",
    "vitest": "^2.0.0"
  }
}
```

- [ ] **Step 2: 写 workspace 与 TS 基础配置**

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "baseUrl": "."
  }
}
```

- [ ] **Step 3: 校准 ignore 规则**

确认 `target/`、`dist/`、`node_modules/`、`.DS_Store` 等已覆盖，避免 workspace 构建产物进入版本控制。

- [ ] **Step 4: 验证 workspace 识别**

Run: `pnpm install`

Expected: workspace 解析成功，根依赖安装完成，无缺失 workspace 路径错误。

### Task 2: 初始化 `apps/admin-web`

**Files:**
- Create: `apps/admin-web/package.json`
- Create: `apps/admin-web/tsconfig.json`
- Create: `apps/admin-web/vite.config.ts`
- Create: `apps/admin-web/src/app/.gitkeep`
- Create: `apps/admin-web/src/router/.gitkeep`
- Create: `apps/admin-web/src/layouts/.gitkeep`
- Create: `apps/admin-web/src/assets/.gitkeep`
- Create: `apps/admin-web/src/components/.gitkeep`
- Create: `apps/admin-web/src/composables/.gitkeep`
- Create: `apps/admin-web/src/core/.gitkeep`
- Create: `apps/admin-web/src/constants/.gitkeep`
- Create: `apps/admin-web/src/utils/.gitkeep`
- Create: `apps/admin-web/src/modules/.gitkeep`
- Create: `apps/admin-web/src/types/.gitkeep`

**Interfaces:**
- Consumes: 根 `tsconfig.base.json`、根 workspace 依赖、`packages/*` 包名
- Produces: `admin-web` 最小应用包边界与目录骨架

- [ ] **Step 1: 写应用包配置**

```json
{
  "name": "@xbb-erp/admin-web",
  "private": true,
  "type": "module",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "build": "vite build"
  },
  "dependencies": {
    "@xbb-erp/api-sdk": "workspace:*",
    "@xbb-erp/shared": "workspace:*",
    "@xbb-erp/ui": "workspace:*",
    "vue": "^3.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.0.0"
  }
}
```

- [ ] **Step 2: 写最小 Vite / TS 配置**

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
})
```

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": false,
    "types": []
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

- [ ] **Step 3: 建目录占位**

为 `src/app/`、`src/router/`、`src/layouts/`、`src/assets/`、`src/components/`、`src/composables/`、`src/core/`、`src/constants/`、`src/utils/`、`src/modules/`、`src/types/` 放入 `.gitkeep`，只保留目录边界。

- [ ] **Step 4: 验证包可被 workspace 识别**

Run: `pnpm --filter @xbb-erp/admin-web typecheck`

Expected: 由于尚无运行时入口，不应报 workspace 缺失；若只剩目录占位导致无源码文件，则允许 typecheck 只验证配置可解析。

### Task 3: 初始化 `apps/mobile-web`

**Files:**
- Create: `apps/mobile-web/package.json`
- Create: `apps/mobile-web/tsconfig.json`
- Create: `apps/mobile-web/vite.config.ts`
- Create: `apps/mobile-web/src/app/.gitkeep`
- Create: `apps/mobile-web/src/router/.gitkeep`
- Create: `apps/mobile-web/src/layouts/.gitkeep`
- Create: `apps/mobile-web/src/assets/.gitkeep`
- Create: `apps/mobile-web/src/components/.gitkeep`
- Create: `apps/mobile-web/src/composables/.gitkeep`
- Create: `apps/mobile-web/src/core/.gitkeep`
- Create: `apps/mobile-web/src/constants/.gitkeep`
- Create: `apps/mobile-web/src/utils/.gitkeep`
- Create: `apps/mobile-web/src/modules/.gitkeep`
- Create: `apps/mobile-web/src/types/.gitkeep`

**Interfaces:**
- Consumes: 根 `tsconfig.base.json`、共享包 workspace 名称
- Produces: `mobile-web` 最小应用包边界与目录骨架

- [ ] **Step 1: 写应用包配置**

```json
{
  "name": "@xbb-erp/mobile-web",
  "private": true,
  "type": "module",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "build": "vite build"
  },
  "dependencies": {
    "@xbb-erp/api-sdk": "workspace:*",
    "@xbb-erp/shared": "workspace:*",
    "@xbb-erp/ui": "workspace:*",
    "vue": "^3.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "vite": "^5.0.0"
  }
}
```

- [ ] **Step 2: 写最小 Vite / TS 配置**

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
})
```

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "composite": false,
    "types": []
  },
  "include": ["src/**/*.ts", "src/**/*.tsx", "src/**/*.vue"]
}
```

- [ ] **Step 3: 建目录占位**

为 `src/app/`、`src/router/`、`src/layouts/`、`src/assets/`、`src/components/`、`src/composables/`、`src/core/`、`src/constants/`、`src/utils/`、`src/modules/`、`src/types/` 放入 `.gitkeep`，只保留目录边界。

- [ ] **Step 4: 验证包可被 workspace 识别**

Run: `pnpm --filter @xbb-erp/mobile-web typecheck`

Expected: 由于尚无运行时入口，不应报 workspace 缺失；若只剩目录占位导致无源码文件，则允许 typecheck 只验证配置可解析。

### Task 4: 初始化 `packages/api-sdk`

**Files:**
- Create: `packages/api-sdk/package.json`
- Create: `packages/api-sdk/tsconfig.json`
- Create: `packages/api-sdk/src/index.ts`

**Interfaces:**
- Consumes: 根 workspace 与基础 TS 配置
- Produces: 统一接口访问包的最小边界与导出入口

- [ ] **Step 1: 写包配置与导出入口**

```json
{
  "name": "@xbb-erp/api-sdk",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json"
  },
  "dependencies": {},
  "devDependencies": {}
}
```

```ts
export {}
```

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src/**/*.ts"]
}
```

- [ ] **Step 2: 验证包解析**

Run: `pnpm --filter @xbb-erp/api-sdk typecheck`

Expected: 包可被 workspace 解析，入口文件存在且可通过基础类型检查。

### Task 5: 初始化 `packages/shared`

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/index.ts`

**Interfaces:**
- Consumes: 根 workspace 与基础 TS 配置
- Produces: 跨应用共享常量、类型、纯函数的最小边界与导出入口

- [ ] **Step 1: 写包配置与导出入口**

```json
{
  "name": "@xbb-erp/shared",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json"
  },
  "dependencies": {},
  "devDependencies": {}
}
```

```ts
export {}
```

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src/**/*.ts"]
}
```

- [ ] **Step 2: 验证包解析**

Run: `pnpm --filter @xbb-erp/shared typecheck`

Expected: 包可被 workspace 解析，入口文件存在且可通过基础类型检查。

### Task 6: 初始化 `packages/ui`

**Files:**
- Create: `packages/ui/package.json`
- Create: `packages/ui/tsconfig.json`
- Create: `packages/ui/src/index.ts`

**Interfaces:**
- Consumes: 根 workspace 与基础 TS 配置
- Produces: 共享 UI 组件、样式令牌、基础样式能力的最小边界与导出入口

- [ ] **Step 1: 写包配置与导出入口**

```json
{
  "name": "@xbb-erp/ui",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json"
  },
  "dependencies": {
    "vue": "^3.0.0"
  },
  "devDependencies": {}
}
```

```ts
export {}
```

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src/**/*.ts", "src/**/*.vue"]
}
```

- [ ] **Step 2: 验证包解析**

Run: `pnpm --filter @xbb-erp/ui typecheck`

Expected: 包可被 workspace 解析，入口文件存在且可通过基础类型检查。

### Task 7: 做全仓验证与收尾

**Files:**
- Modify: 以上所有新建文件的最终一致性

**Interfaces:**
- Consumes: 所有应用包与共享包配置
- Produces: 可安装、可识别、边界清晰的前端 monorepo 骨架

- [ ] **Step 1: 运行全量安装**

Run: `pnpm install`

Expected: 依赖安装成功，workspace 识别 `apps/*` 和 `packages/*`。

- [ ] **Step 2: 运行 workspace 类型检查**

Run: `pnpm -r typecheck`

Expected: 所有包的基础 TypeScript 配置可解析。

- [ ] **Step 3: 检查仓库状态**

Run: `git status --short`

Expected: 只包含本次骨架新增文件，没有意外删除或未预期变更。

- [ ] **Step 4: 整理交付说明**

确认本次仍未包含页面、路由、布局和业务模块，仅完成工程骨架初始化。
