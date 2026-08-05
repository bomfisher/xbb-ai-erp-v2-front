# Admin Web 菜单壳层 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `apps/admin-web` 中落地一个真实可运行的后台菜单壳层：启动后请求本地 `8080` 菜单接口，左侧展示树形菜单，右侧展示占位工作区。

**Architecture:** 保持 `apps/admin-web` 轻量单应用结构，不提前引入完整动态路由。页面以 `AdminShell` 为中心，组合顶部栏、左侧菜单区和右侧占位工作区；数据从 `src/services/menu.ts` 拉取，经 `src/types/menu.ts` 统一建模，由布局层维护默认选中叶子节点和当前交互状态。

**Tech Stack:** `Vue 3`、`TypeScript 5`、`Vite 5`、`vue-tsc`、`Vitest`、`@vue/test-utils`、ES Module

## Global Constraints

- 对话永远在中文语境下。
- 前端仓库位置固定为 `/Users/bomfish/xbb-ai-erp-v2-front`。
- 工程组织保持 `pnpm monorepo` 与 `workspace` 结构。
- 包管理固定为 `pnpm@9.12.0`。
- 前端框架固定为 `Vue 3`。
- 路由能力虽然存在 `vue-router 4`，但本期不引入完整路由系统。
- 构建工具固定为 `Vite 5`，Vue 构建插件固定为 `@vitejs/plugin-vue`。
- 语言固定为 `TypeScript 5`，模块规范固定为 ES Module。
- 类型检查命令必须可用：`pnpm --filter @xbb-erp/admin-web typecheck`。
- 测试框架固定为 `Vitest`。
- UI 结构参考 `docs/UI/ui-v2/layout/admin-shell.html`、`docs/UI/ui-v2/partials/sidebar.html`、`docs/UI/ui-v2/pages/standard/menu-overview.html`。
- 菜单请求体本期固定写死为 `{ "corpid": "demo-corp", "userId": "115014265324309213", "surface": "PC_ADMIN" }`。
- 菜单接口固定为 `POST http://localhost:8080/erp/v1/menu/list`。
- 本期只做顶部栏、左侧菜单树、右侧空白工作区占位，不做真实业务页、权限路由守卫、面包屑、多标签页、用户中心、消息中心、图标体系。
- 点击叶子节点后，右侧只展示 `menuName`、`routePath`、`componentPath` 和“页面内容待后续接入”提示。
- 后端返回树结构视为可信，本期前端不做脏数据修复，只处理加载、失败、空态和本地展开/选中状态。

---

## File Map

- `apps/admin-web/package.json` — 补充 `test` 脚本与测试依赖。
- `apps/admin-web/vite.config.ts` — 增加 Vitest `jsdom` 测试环境配置。
- `apps/admin-web/src/env.d.ts` — 仅在测试类型报错时补充 `vite/client` 声明；如果现有内容足够，则不修改。
- `apps/admin-web/src/types/menu.ts` — 定义后端返回类型、前端树节点类型、工作区选中类型和默认请求常量。
- `apps/admin-web/src/services/menu.ts` — 封装固定请求体的菜单拉取与首个叶子节点查找逻辑。
- `apps/admin-web/src/services/menu.spec.ts` — 覆盖服务层数据转换、空菜单、失败透传、默认叶子查找。
- `apps/admin-web/src/components/layout/AppTopbar.vue` — 极简顶部栏。
- `apps/admin-web/src/components/menu/MenuTreeNode.vue` — 单节点递归渲染与展开/选中事件抛出。
- `apps/admin-web/src/components/menu/MenuTree.vue` — 组合整棵树并把选中、展开事件传递到父层。
- `apps/admin-web/src/components/menu/AppSidebar.vue` — 管理加载、失败、空态，显示树并提供重试。
- `apps/admin-web/src/components/menu/MenuTree.spec.ts` — 覆盖递归渲染、展开、叶子选中。
- `apps/admin-web/src/components/menu/AppSidebar.spec.ts` — 覆盖 loading / error / empty / success 状态。
- `apps/admin-web/src/pages/MenuWorkspacePage.vue` — 右侧占位工作区。
- `apps/admin-web/src/pages/MenuWorkspacePage.spec.ts` — 覆盖选中与未选中占位文案。
- `apps/admin-web/src/layouts/AdminShell.vue` — 组合壳层并管理默认选中叶子。
- `apps/admin-web/src/layouts/AdminShell.spec.ts` — 覆盖首次默认选中叶子与点击叶子更新工作区。
- `apps/admin-web/src/App.vue` — 应用根组件，仅挂载 `AdminShell`。
- `apps/admin-web/src/main.ts` — 挂载应用并引入样式。
- `apps/admin-web/src/styles/admin-shell.css` — 壳层、侧栏、工作区的最小样式实现。

### Task 1: 建立菜单类型、请求服务与测试基线

**Files:**
- Modify: `apps/admin-web/package.json`
- Modify: `apps/admin-web/vite.config.ts`
- Create: `apps/admin-web/src/types/menu.ts`
- Create: `apps/admin-web/src/services/menu.ts`
- Test: `apps/admin-web/src/services/menu.spec.ts`

**Interfaces:**
- Consumes: 后端接口 `POST http://localhost:8080/erp/v1/menu/list`
- Produces: `MenuApiResponse`、`MenuTreeNode`、`SelectedMenuLeaf`、`MENU_REQUEST_BODY`、`fetchMenuTree(): Promise<MenuTreeNode[]>`、`findFirstLeaf(nodes: MenuTreeNode[]): SelectedMenuLeaf | null`

- [ ] **Step 1: 写失败测试，先锁定服务层行为**

```ts
import { describe, expect, it, vi, afterEach } from 'vitest'
import { fetchMenuTree, findFirstLeaf, MENU_REQUEST_BODY } from './menu'

const successPayload = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  data: {
    list: [
      {
        menuCode: 'PURCHASE_CENTER',
        menuName: '采购业务',
        children: [
          {
            menuCode: 'PURCHASE_REQUISITION',
            menuName: '采购申请',
            routePath: '/purchase/requisitions',
            componentPath: 'purchase/requisition/create',
            children: [],
          },
        ],
      },
    ],
  },
}

describe('menu service', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('posts fixed request body and returns menu tree', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => successPayload,
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchMenuTree()

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/erp/v1/menu/list',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(MENU_REQUEST_BODY),
      },
    )
    expect(result[0].menuCode).toBe('PURCHASE_CENTER')
    expect(result[0].children[0].componentPath).toBe('purchase/requisition/create')
  })

  it('returns empty array when backend returns no menus', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ corpid: 'demo-corp', userId: '115014265324309213', data: { list: [] } }),
    }))

    await expect(fetchMenuTree()).resolves.toEqual([])
  })

  it('throws readable error when request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }))

    await expect(fetchMenuTree()).rejects.toThrow('菜单加载失败：500')
  })

  it('finds first leaf node in depth-first order', () => {
    const leaf = findFirstLeaf(successPayload.data.list)

    expect(leaf).toEqual({
      menuCode: 'PURCHASE_REQUISITION',
      menuName: '采购申请',
      routePath: '/purchase/requisitions',
      componentPath: 'purchase/requisition/create',
    })
  })
})
```

- [ ] **Step 2: 运行测试，确认按预期失败**

Run: `pnpm --filter @xbb-erp/admin-web exec vitest run src/services/menu.spec.ts`
Expected: FAIL，报错指向 `./menu` 尚不存在，或导出的 `fetchMenuTree` / `findFirstLeaf` 未定义。

- [ ] **Step 3: 写最小实现与测试基线配置**

`apps/admin-web/package.json`

```json
{
  "name": "@xbb-erp/admin-web",
  "private": true,
  "type": "module",
  "scripts": {
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "build": "vite build",
    "test": "vitest run"
  },
  "dependencies": {
    "@xbb-erp/api-sdk": "workspace:*",
    "@xbb-erp/shared": "workspace:*",
    "@xbb-erp/ui": "workspace:*",
    "vue": "^3.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.0.0",
    "@vue/test-utils": "^2.4.6",
    "jsdom": "^24.1.1",
    "vite": "^5.0.0",
    "vitest": "^2.0.0"
  }
}
```

`apps/admin-web/vite.config.ts`

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
  },
})
```

`apps/admin-web/src/types/menu.ts`

```ts
export type MenuTreeNode = {
  menuCode: string
  menuName: string
  routePath?: string
  componentPath?: string
  children: MenuTreeNode[]
}

export type MenuApiResponse = {
  corpid: string
  userId: string
  data: {
    list: MenuTreeNode[]
  }
}

export type SelectedMenuLeaf = {
  menuCode: string
  menuName: string
  routePath?: string
  componentPath?: string
}

export const MENU_REQUEST_BODY = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  surface: 'PC_ADMIN',
} as const
```

`apps/admin-web/src/services/menu.ts`

```ts
import type { MenuApiResponse, MenuTreeNode, SelectedMenuLeaf } from '../types/menu'
import { MENU_REQUEST_BODY } from '../types/menu'

const MENU_API_URL = 'http://localhost:8080/erp/v1/menu/list'

export async function fetchMenuTree(): Promise<MenuTreeNode[]> {
  const response = await fetch(MENU_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(MENU_REQUEST_BODY),
  })

  if (!response.ok) {
    throw new Error(`菜单加载失败：${response.status}`)
  }

  const payload = (await response.json()) as MenuApiResponse
  return payload.data.list ?? []
}

export function findFirstLeaf(nodes: MenuTreeNode[]): SelectedMenuLeaf | null {
  for (const node of nodes) {
    if (!node.children.length) {
      return {
        menuCode: node.menuCode,
        menuName: node.menuName,
        routePath: node.routePath,
        componentPath: node.componentPath,
      }
    }

    const leaf = findFirstLeaf(node.children)
    if (leaf) {
      return leaf
    }
  }

  return null
}

export { MENU_REQUEST_BODY }
```

- [ ] **Step 4: 运行测试，确认服务层变绿**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/services/menu.spec.ts`
Expected: PASS，4 个用例全部通过。

- [ ] **Step 5: 提交当前最小可验证结果**

```bash
git add apps/admin-web/package.json \
  apps/admin-web/vite.config.ts \
  apps/admin-web/src/types/menu.ts \
  apps/admin-web/src/services/menu.ts \
  apps/admin-web/src/services/menu.spec.ts
git commit -m "feat: add admin menu service baseline"
```

### Task 2: 实现菜单树组件与侧栏状态机

**Files:**
- Create: `apps/admin-web/src/components/menu/MenuTreeNode.vue`
- Create: `apps/admin-web/src/components/menu/MenuTree.vue`
- Create: `apps/admin-web/src/components/menu/AppSidebar.vue`
- Test: `apps/admin-web/src/components/menu/MenuTree.spec.ts`
- Test: `apps/admin-web/src/components/menu/AppSidebar.spec.ts`

**Interfaces:**
- Consumes: `MenuTreeNode`、`fetchMenuTree()`
- Produces:
  - `MenuTree` props: `{ nodes: MenuTreeNode[]; activeMenuCode?: string }`
  - `MenuTree` emits: `'select-leaf'` with `SelectedMenuLeaf`
  - `AppSidebar` emits: `'menu-loaded'` with `MenuTreeNode[]`
  - `AppSidebar` emits: `'select-leaf'` with `SelectedMenuLeaf`

- [ ] **Step 1: 写失败测试，锁定递归渲染与侧栏状态**

`apps/admin-web/src/components/menu/MenuTree.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MenuTree from './MenuTree.vue'

const nodes = [
  {
    menuCode: 'PURCHASE_CENTER',
    menuName: '采购业务',
    children: [
      {
        menuCode: 'PURCHASE_REQUISITION',
        menuName: '采购申请',
        routePath: '/purchase/requisitions',
        componentPath: 'purchase/requisition/create',
        children: [],
      },
    ],
  },
]

describe('MenuTree', () => {
  it('renders parent node and toggles child visibility', async () => {
    const wrapper = mount(MenuTree, {
      props: { nodes },
    })

    expect(wrapper.text()).toContain('采购业务')
    expect(wrapper.text()).not.toContain('采购申请')

    await wrapper.get('[data-menu-code="PURCHASE_CENTER"]').trigger('click')

    expect(wrapper.text()).toContain('采购申请')
  })

  it('emits leaf payload when clicking leaf node', async () => {
    const wrapper = mount(MenuTree, {
      props: { nodes },
    })

    await wrapper.get('[data-menu-code="PURCHASE_CENTER"]').trigger('click')
    await wrapper.get('[data-menu-code="PURCHASE_REQUISITION"]').trigger('click')

    expect(wrapper.emitted('select-leaf')?.[0]).toEqual([
      {
        menuCode: 'PURCHASE_REQUISITION',
        menuName: '采购申请',
        routePath: '/purchase/requisitions',
        componentPath: 'purchase/requisition/create',
      },
    ])
  })
})
```

`apps/admin-web/src/components/menu/AppSidebar.spec.ts`

```ts
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AppSidebar from './AppSidebar.vue'
import * as menuService from '../../services/menu'

const nodes = [
  {
    menuCode: 'PURCHASE_CENTER',
    menuName: '采购业务',
    children: [],
  },
]

describe('AppSidebar', () => {
  it('shows loading then renders menu tree after success', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue(nodes)

    const wrapper = mount(AppSidebar)
    expect(wrapper.text()).toContain('菜单加载中')

    await flushPromises()

    expect(wrapper.text()).toContain('采购业务')
    expect(wrapper.emitted('menu-loaded')?.[0]).toEqual([nodes])
  })

  it('shows retry state when request fails', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockRejectedValue(new Error('菜单加载失败：500'))

    const wrapper = mount(AppSidebar)
    await flushPromises()

    expect(wrapper.text()).toContain('菜单加载失败：500')
    expect(wrapper.get('button').text()).toContain('重试')
  })

  it('shows empty state when backend returns no menus', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([])

    const wrapper = mount(AppSidebar)
    await flushPromises()

    expect(wrapper.text()).toContain('暂无菜单')
  })
})
```

- [ ] **Step 2: 运行测试，确认失败原因正确**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/components/menu/MenuTree.spec.ts src/components/menu/AppSidebar.spec.ts`
Expected: FAIL，报错指向 `MenuTree.vue` / `AppSidebar.vue` 不存在。

- [ ] **Step 3: 写最小组件实现**

`apps/admin-web/src/components/menu/MenuTreeNode.vue`

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'

const props = defineProps<{
  node: MenuTreeNode
  level: number
  activeMenuCode?: string
}>()

const emit = defineEmits<{
  selectLeaf: [SelectedMenuLeaf]
}>()

const expanded = ref(false)
const hasChildren = computed(() => props.node.children.length > 0)
const isActive = computed(() => props.activeMenuCode === props.node.menuCode)

function handleClick() {
  if (hasChildren.value) {
    expanded.value = !expanded.value
    return
  }

  emit('selectLeaf', {
    menuCode: props.node.menuCode,
    menuName: props.node.menuName,
    routePath: props.node.routePath,
    componentPath: props.node.componentPath,
  })
}
</script>

<template>
  <li class="menu-tree-node">
    <button
      type="button"
      class="menu-tree-button"
      :class="{ 'is-active': isActive, 'is-group': hasChildren }"
      :style="{ paddingLeft: `${16 + level * 16}px` }"
      :data-menu-code="node.menuCode"
      @click="handleClick"
    >
      <span>{{ node.menuName }}</span>
      <span v-if="hasChildren">{{ expanded ? '−' : '+' }}</span>
    </button>

    <ul v-if="hasChildren && expanded" class="menu-tree-children">
      <MenuTreeNode
        v-for="child in node.children"
        :key="child.menuCode"
        :node="child"
        :level="level + 1"
        :active-menu-code="activeMenuCode"
        @select-leaf="emit('selectLeaf', $event)"
      />
    </ul>
  </li>
</template>
```

`apps/admin-web/src/components/menu/MenuTree.vue`

```vue
<script setup lang="ts">
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'
import MenuTreeNode from './MenuTreeNode.vue'

defineProps<{
  nodes: MenuTreeNode[]
  activeMenuCode?: string
}>()

const emit = defineEmits<{
  selectLeaf: [SelectedMenuLeaf]
}>()
</script>

<template>
  <ul class="menu-tree">
    <MenuTreeNode
      v-for="node in nodes"
      :key="node.menuCode"
      :node="node"
      :level="0"
      :active-menu-code="activeMenuCode"
      @select-leaf="emit('selectLeaf', $event)"
    />
  </ul>
</template>
```

`apps/admin-web/src/components/menu/AppSidebar.vue`

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchMenuTree } from '../../services/menu'
import type { MenuTreeNode, SelectedMenuLeaf } from '../../types/menu'
import MenuTree from './MenuTree.vue'

const props = defineProps<{
  activeMenuCode?: string
}>()

const emit = defineEmits<{
  menuLoaded: [MenuTreeNode[]]
  selectLeaf: [SelectedMenuLeaf]
}>()

const loading = ref(true)
const errorMessage = ref('')
const nodes = ref<MenuTreeNode[]>([])

async function loadMenus() {
  loading.value = true
  errorMessage.value = ''

  try {
    nodes.value = await fetchMenuTree()
    emit('menuLoaded', nodes.value)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '菜单加载失败'
  } finally {
    loading.value = false
  }
}

onMounted(loadMenus)
</script>

<template>
  <aside class="app-sidebar">
    <div v-if="loading" class="sidebar-state">菜单加载中</div>
    <div v-else-if="errorMessage" class="sidebar-state">
      <p>{{ errorMessage }}</p>
      <button type="button" @click="loadMenus">重试</button>
    </div>
    <div v-else-if="!nodes.length" class="sidebar-state">暂无菜单</div>
    <MenuTree
      v-else
      :nodes="nodes"
      :active-menu-code="props.activeMenuCode"
      @select-leaf="emit('selectLeaf', $event)"
    />
  </aside>
</template>
```

- [ ] **Step 4: 运行测试，确认侧栏与树组件变绿**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/components/menu/MenuTree.spec.ts src/components/menu/AppSidebar.spec.ts`
Expected: PASS，递归渲染、展开、叶子选中、加载/失败/空态用例全部通过。

- [ ] **Step 5: 提交组件层结果**

```bash
git add apps/admin-web/src/components/menu/MenuTreeNode.vue \
  apps/admin-web/src/components/menu/MenuTree.vue \
  apps/admin-web/src/components/menu/AppSidebar.vue \
  apps/admin-web/src/components/menu/MenuTree.spec.ts \
  apps/admin-web/src/components/menu/AppSidebar.spec.ts
git commit -m "feat: add admin menu sidebar components"
```

### Task 3: 实现右侧工作区与整体壳层联动

**Files:**
- Create: `apps/admin-web/src/pages/MenuWorkspacePage.vue`
- Create: `apps/admin-web/src/layouts/AdminShell.vue`
- Create: `apps/admin-web/src/components/layout/AppTopbar.vue`
- Test: `apps/admin-web/src/pages/MenuWorkspacePage.spec.ts`
- Test: `apps/admin-web/src/layouts/AdminShell.spec.ts`

**Interfaces:**
- Consumes: `AppSidebar`、`findFirstLeaf()`、`SelectedMenuLeaf`
- Produces:
  - `MenuWorkspacePage` props: `{ selectedMenu: SelectedMenuLeaf | null }`
  - `AdminShell` 维护 `selectedMenu` 与 `activeMenuCode` 的本地状态

- [ ] **Step 1: 写失败测试，锁定壳层默认选中与工作区显示**

`apps/admin-web/src/pages/MenuWorkspacePage.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MenuWorkspacePage from './MenuWorkspacePage.vue'

describe('MenuWorkspacePage', () => {
  it('shows empty placeholder when no leaf is selected', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: { selectedMenu: null },
    })

    expect(wrapper.text()).toContain('暂无页面内容')
  })

  it('shows selected menu details', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'PURCHASE_REQUISITION',
          menuName: '采购申请',
          routePath: '/purchase/requisitions',
          componentPath: 'purchase/requisition/create',
        },
      },
    })

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
    expect(wrapper.text()).toContain('purchase/requisition/create')
    expect(wrapper.text()).toContain('页面内容待后续接入')
  })
})
```

`apps/admin-web/src/layouts/AdminShell.spec.ts`

```ts
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import AdminShell from './AdminShell.vue'
import * as menuService from '../services/menu'

const nodes = [
  {
    menuCode: 'PURCHASE_CENTER',
    menuName: '采购业务',
    children: [
      {
        menuCode: 'PURCHASE_REQUISITION',
        menuName: '采购申请',
        routePath: '/purchase/requisitions',
        componentPath: 'purchase/requisition/create',
        children: [],
      },
    ],
  },
]

describe('AdminShell', () => {
  it('selects first leaf after sidebar loads menus', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue(nodes)

    const wrapper = mount(AdminShell)
    await flushPromises()

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
  })

  it('updates workspace when clicking another leaf', async () => {
    vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([
      {
        menuCode: 'PURCHASE_CENTER',
        menuName: '采购业务',
        children: [
          {
            menuCode: 'PURCHASE_REQUISITION',
            menuName: '采购申请',
            routePath: '/purchase/requisitions',
            componentPath: 'purchase/requisition/create',
            children: [],
          },
          {
            menuCode: 'PURCHASE_ORDER',
            menuName: '采购订单',
            routePath: '/purchase/orders',
            componentPath: 'purchase/order/list',
            children: [],
          },
        ],
      },
    ])

    const wrapper = mount(AdminShell)
    await flushPromises()

    await wrapper.get('[data-menu-code="PURCHASE_CENTER"]').trigger('click')
    await wrapper.get('[data-menu-code="PURCHASE_ORDER"]').trigger('click')

    expect(wrapper.text()).toContain('采购订单')
    expect(wrapper.text()).toContain('/purchase/orders')
  })
})
```

- [ ] **Step 2: 运行测试，确认壳层尚未实现而失败**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/pages/MenuWorkspacePage.spec.ts src/layouts/AdminShell.spec.ts`
Expected: FAIL，报错指向 `MenuWorkspacePage.vue` / `AdminShell.vue` / `AppTopbar.vue` 尚不存在。

- [ ] **Step 3: 写最小壳层实现**

`apps/admin-web/src/components/layout/AppTopbar.vue`

```vue
<template>
  <header class="app-topbar">
    <div class="app-topbar__title">XBB AI ERP</div>
    <div class="app-topbar__meta">管理后台</div>
  </header>
</template>
```

`apps/admin-web/src/pages/MenuWorkspacePage.vue`

```vue
<script setup lang="ts">
import type { SelectedMenuLeaf } from '../types/menu'

defineProps<{
  selectedMenu: SelectedMenuLeaf | null
}>()
</script>

<template>
  <section class="menu-workspace">
    <template v-if="selectedMenu">
      <h1 class="menu-workspace__title">{{ selectedMenu.menuName }}</h1>
      <div class="menu-workspace__card">
        <p>routePath：{{ selectedMenu.routePath || '—' }}</p>
        <p>componentPath：{{ selectedMenu.componentPath || '—' }}</p>
      </div>
      <div class="menu-workspace__empty">页面内容待后续接入</div>
    </template>
    <template v-else>
      <div class="menu-workspace__empty">暂无页面内容</div>
    </template>
  </section>
</template>
```

`apps/admin-web/src/layouts/AdminShell.vue`

```vue
<script setup lang="ts">
import { ref } from 'vue'
import AppTopbar from '../components/layout/AppTopbar.vue'
import AppSidebar from '../components/menu/AppSidebar.vue'
import MenuWorkspacePage from '../pages/MenuWorkspacePage.vue'
import { findFirstLeaf } from '../services/menu'
import type { MenuTreeNode, SelectedMenuLeaf } from '../types/menu'

const selectedMenu = ref<SelectedMenuLeaf | null>(null)
const activeMenuCode = ref<string>('')

function handleMenuLoaded(nodes: MenuTreeNode[]) {
  const firstLeaf = findFirstLeaf(nodes)
  if (!selectedMenu.value && firstLeaf) {
    selectedMenu.value = firstLeaf
    activeMenuCode.value = firstLeaf.menuCode
  }
}

function handleLeafSelected(menu: SelectedMenuLeaf) {
  selectedMenu.value = menu
  activeMenuCode.value = menu.menuCode
}
</script>

<template>
  <div class="admin-shell">
    <AppSidebar
      class="admin-shell__sidebar"
      :active-menu-code="activeMenuCode"
      @menu-loaded="handleMenuLoaded"
      @select-leaf="handleLeafSelected"
    />
    <div class="admin-shell__main">
      <AppTopbar />
      <MenuWorkspacePage :selected-menu="selectedMenu" />
    </div>
  </div>
</template>
```

- [ ] **Step 4: 运行测试，确认壳层联动通过**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/pages/MenuWorkspacePage.spec.ts src/layouts/AdminShell.spec.ts`
Expected: PASS，默认选中首个叶子与点击更新工作区用例全部通过。

- [ ] **Step 5: 提交布局层结果**

```bash
git add apps/admin-web/src/components/layout/AppTopbar.vue \
  apps/admin-web/src/pages/MenuWorkspacePage.vue \
  apps/admin-web/src/layouts/AdminShell.vue \
  apps/admin-web/src/pages/MenuWorkspacePage.spec.ts \
  apps/admin-web/src/layouts/AdminShell.spec.ts
git commit -m "feat: add admin menu shell layout"
```

### Task 4: 接入应用入口与视觉样式

**Files:**
- Create: `apps/admin-web/src/App.vue`
- Create: `apps/admin-web/src/main.ts`
- Create: `apps/admin-web/src/styles/admin-shell.css`
- Modify: `apps/admin-web/src/components/layout/AppTopbar.vue`
- Modify: `apps/admin-web/src/components/menu/AppSidebar.vue`
- Modify: `apps/admin-web/src/components/menu/MenuTree.vue`
- Modify: `apps/admin-web/src/components/menu/MenuTreeNode.vue`
- Modify: `apps/admin-web/src/pages/MenuWorkspacePage.vue`

**Interfaces:**
- Consumes: `AdminShell`
- Produces: 可构建、可运行的 `apps/admin-web` 前端入口

- [ ] **Step 1: 先写一个最小入口测试，锁定根挂载结构**

Create `apps/admin-web/src/App.spec.ts`

```ts
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import App from './App.vue'
import * as menuService from './services/menu'

vi.spyOn(menuService, 'fetchMenuTree').mockResolvedValue([])

describe('App', () => {
  it('renders admin shell root', () => {
    const wrapper = mount(App)

    expect(wrapper.find('.admin-shell').exists()).toBe(true)
  })
})
```

- [ ] **Step 2: 运行测试，确认入口文件缺失导致失败**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/App.spec.ts`
Expected: FAIL，报错指向 `App.vue` 尚不存在。

- [ ] **Step 3: 写最小入口与样式实现**

`apps/admin-web/src/App.vue`

```vue
<script setup lang="ts">
import AdminShell from './layouts/AdminShell.vue'
</script>

<template>
  <AdminShell />
</template>
```

`apps/admin-web/src/main.ts`

```ts
import { createApp } from 'vue'
import App from './App.vue'
import './styles/admin-shell.css'

createApp(App).mount('#app')
```

`apps/admin-web/src/styles/admin-shell.css`

```css
:root {
  color: #0f172a;
  background: #f3f6fb;
  font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
}

#app {
  min-height: 100vh;
}

.admin-shell {
  display: grid;
  grid-template-columns: 280px 1fr;
  min-height: 100vh;
  background: #eef3f9;
}

.admin-shell__sidebar {
  border-right: 1px solid #d9e2ef;
  background: #ffffff;
}

.admin-shell__main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.app-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid #d9e2ef;
  background: rgba(255, 255, 255, 0.92);
}

.app-topbar__title {
  font-size: 18px;
  font-weight: 700;
}

.app-topbar__meta {
  font-size: 13px;
  color: #64748b;
}

.app-sidebar {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 20px 12px;
  overflow: auto;
}

.sidebar-state {
  padding: 16px;
  color: #475569;
}

.menu-tree,
.menu-tree-children {
  list-style: none;
  padding: 0;
  margin: 0;
}

.menu-tree-node + .menu-tree-node {
  margin-top: 4px;
}

.menu-tree-button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: #0f172a;
  cursor: pointer;
  text-align: left;
}

.menu-tree-button.is-group {
  font-weight: 600;
}

.menu-tree-button.is-active {
  background: #dbeafe;
  color: #1d4ed8;
}

.menu-tree-button:hover {
  background: #eef4ff;
}

.menu-workspace {
  flex: 1;
  padding: 24px;
}

.menu-workspace__title {
  margin: 0 0 16px;
  font-size: 28px;
}

.menu-workspace__card {
  padding: 16px 18px;
  border: 1px solid #d9e2ef;
  border-radius: 16px;
  background: #ffffff;
  color: #334155;
}

.menu-workspace__empty {
  margin-top: 20px;
  min-height: 240px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed #cbd5e1;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.8);
  color: #64748b;
}
```

- [ ] **Step 4: 运行入口测试与构建验证**

Run: `pnpm --filter @xbb-erp/admin-web test -- src/App.spec.ts && pnpm --filter @xbb-erp/admin-web typecheck && pnpm --filter @xbb-erp/admin-web build`
Expected: 全部 PASS，`vite build` 产出成功。

- [ ] **Step 5: 提交入口与样式结果**

```bash
git add apps/admin-web/src/App.vue \
  apps/admin-web/src/App.spec.ts \
  apps/admin-web/src/main.ts \
  apps/admin-web/src/styles/admin-shell.css \
  apps/admin-web/src/components/layout/AppTopbar.vue \
  apps/admin-web/src/components/menu/AppSidebar.vue \
  apps/admin-web/src/components/menu/MenuTree.vue \
  apps/admin-web/src/components/menu/MenuTreeNode.vue \
  apps/admin-web/src/pages/MenuWorkspacePage.vue
git commit -m "feat: wire admin menu shell entry"
```

### Task 5: 运行端到端自检并准备交付

**Files:**
- Modify: `apps/admin-web/src/components/menu/AppSidebar.vue`（仅当自检暴露真实问题时）
- Modify: `apps/admin-web/src/layouts/AdminShell.vue`（仅当自检暴露真实问题时）
- Modify: `apps/admin-web/src/styles/admin-shell.css`（仅当自检暴露真实问题时）

**Interfaces:**
- Consumes: 前四个任务全部产物
- Produces: 可演示的真实菜单壳层、验证记录、可继续等待下一步指令的交付状态

- [ ] **Step 1: 运行全量应用测试**

Run: `pnpm --filter @xbb-erp/admin-web test`
Expected: PASS，服务层、树组件、侧栏、布局、页面、入口测试全部通过。

- [ ] **Step 2: 运行类型检查与构建**

Run: `pnpm --filter @xbb-erp/admin-web typecheck && pnpm --filter @xbb-erp/admin-web build`
Expected: PASS，无 TypeScript 报错，无 Vite 构建报错。

- [ ] **Step 3: 启动本地预览并人工验证真实页面**

Run: `pnpm --filter @xbb-erp/admin-web dev -- --host 0.0.0.0`
Expected: 本地开发服务器启动成功，可在浏览器打开应用。

人工验证清单：

```text
1. 页面启动后左侧先出现“菜单加载中”。
2. 当后端 8080 可访问时，左侧渲染真实菜单树。
3. 默认选中第一个叶子节点，右侧显示 menuName / routePath / componentPath。
4. 点击分组节点可以展开和收起。
5. 点击不同叶子节点，右侧内容同步切换。
6. 断开或关闭后端后，页面能显示失败提示和“重试”按钮。
7. 当接口返回空 list 时，左侧显示“暂无菜单”，右侧显示“暂无页面内容”。
```

- [ ] **Step 4: 只修复自检暴露的真实问题并回归验证**

Run: `pnpm --filter @xbb-erp/admin-web test && pnpm --filter @xbb-erp/admin-web typecheck && pnpm --filter @xbb-erp/admin-web build`
Expected: PASS；如果 Step 3 暴露问题，只修复与菜单壳层直接相关的问题，不扩展到完整路由、业务页或共享包重构。

- [ ] **Step 5: 提交最终交付结果**

```bash
git add apps/admin-web
git commit -m "feat: add admin web menu shell"
```

## Spec Coverage Check

- 固定请求体、固定接口地址：由 Task 1 `MENU_REQUEST_BODY` 与 `fetchMenuTree()` 覆盖。
- 左侧树形菜单、右侧空白工作区、轻量顶部栏：由 Task 2、Task 3、Task 4 覆盖。
- 默认选中首个叶子节点：由 Task 1 `findFirstLeaf()` 与 Task 3 `AdminShell` 覆盖。
- loading / error / empty 三种状态：由 Task 2 `AppSidebar` 与对应测试覆盖。
- 不引入完整路由系统：所有任务都以本地状态驱动工作区，不创建 `router` 入口。
- 真实运行入口与样式对齐：由 Task 4、Task 5 覆盖。

## Placeholder Scan

- 本计划没有 `TBD`、`TODO`、`后续补充` 之类占位步骤。
- 每个任务都给出了明确文件路径、函数名、组件名、命令和预期结果。
- 允许“仅当自检暴露真实问题时修改”的文件仅出现在 Task 5，范围明确且不扩展功能。

## Type Consistency Check

- 菜单树统一使用 `MenuTreeNode`。
- 右侧选中项统一使用 `SelectedMenuLeaf`。
- 服务层接口统一为 `fetchMenuTree()` 与 `findFirstLeaf()`。
- 组件事件统一为 `select-leaf` / `menu-loaded`，由 `AdminShell` 负责状态汇总。

## Notes For Execution

- 如果执行阶段发现 `apps/admin-web` 还缺少 `index.html`，把它纳入 Task 4 的最小入口补齐，不单独扩展新任务；内容保持 Vite 默认最小壳即可。
- 如果执行阶段发现根仓库尚未安装 `@vue/test-utils` 或 `jsdom`，优先通过 `apps/admin-web/package.json` 增补，不要把测试依赖散落到共享包。
- 如果本地预览时遇到跨域问题，先确认后端 `8080` 是否已允许当前前端地址访问；不在本计划内引入代理或后端改造，除非这是唯一阻塞路径。
