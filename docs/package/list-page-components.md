# 通用列表页组件说明

## 组件位置

通用列表页组件统一放在：

`apps/admin-web/src/components/list/`

当前包含以下文件：

- `ListPageLayout.vue`
- `ListFilterPanel.vue`
- `ListTableHeaderActions.vue`
- `ListDataTable.vue`
- `ListPagination.vue`
- `ListPageFooterActions.vue`
- `types.ts`

## 组件作用

### 1. `ListPageLayout.vue`
- 作用：列表页外层壳组件。
- 负责内容：页面标题、页面描述、页面顶部区域布局。
- 插槽：
  - `footer-actions`：页面顶部右侧按钮区。
  - 默认插槽：列表页主体内容。

### 2. `ListFilterPanel.vue`
- 作用：渲染统一动态筛选区。
- 负责内容：关键字输入、高级条件列表、运算符联动、查询按钮、重置按钮。
- 输入：
  - `filters: FilterField[]`
  - `keyword: string`
  - `conditions: ListFilterCondition[]`
- 输出事件：
  - `submit`
  - `reset`
  - `update:keyword`
  - `update:conditions`

### 3. `ListTableHeaderActions.vue`
- 作用：渲染表格区域顶部按钮。
- 典型场景：新增、批量操作、导入等。
- 输入：
  - `buttons: ListButtonItem[]`

### 4. `ListDataTable.vue`
- 作用：渲染列表表格。
- 负责内容：表头、空数据态、数据行。
- 输入：
  - `title: string`
  - `description: string`
  - `headers: HeaderField[]`
  - `rows: { id: number | string; [key: string]: unknown }[]`
  - `renderCell: (row, attr) => string`
- 插槽：
  - `header-actions`：表格头部右侧按钮区。

### 5. `ListPagination.vue`
- 作用：渲染分页器。
- 负责内容：当前页展示、上一页、下一页。
- 输入：
  - `page: number`
  - `count: number`
  - `hasLeft: boolean`
  - `hasRight: boolean`
- 输出事件：
  - `previous`
  - `next`

### 6. `ListPageFooterActions.vue`
- 作用：渲染页面顶部右侧按钮区。
- 当前客户列表页里主要用于底部按钮元数据的展示。
- 典型场景：导出、打印、全局操作按钮。
- 输入：
  - `buttons: ListButtonItem[]`

### 7. `types.ts`
- 作用：定义通用列表页元数据类型。
- 当前包含：
  - `FilterField`
  - `ListFilterCondition`
  - `HeaderField`
  - `ListButtonItem`

## 如何用这 6 个组件构建一个通用列表页

一个通用列表页建议按下面顺序组装：

1. 页面加载时，请求通用元数据接口：
   - `/erp/v1/common/list/filter`
   - `/erp/v1/common/list/header`
   - `/erp/v1/common/list/topButton`
   - `/erp/v1/common/list/bottomButton`
2. 保存筛选项、表头、头部按钮、底部按钮。
3. 再请求业务列表接口，例如：`/erp/v1/customer/list`。
4. 将业务列表数据和分页信息绑定到表格与分页组件。
5. 在页面内实现一个 `renderCell` 方法，把后端表头 `attr` 映射到当前业务行对象字段。

## 推荐组装方式

```vue
<script setup lang="ts">
import { ref } from 'vue'
import ListPageLayout from '@/components/list/ListPageLayout.vue'
import ListFilterPanel from '@/components/list/ListFilterPanel.vue'
import ListTableHeaderActions from '@/components/list/ListTableHeaderActions.vue'
import ListDataTable from '@/components/list/ListDataTable.vue'
import ListPagination from '@/components/list/ListPagination.vue'
import ListPageFooterActions from '@/components/list/ListPageFooterActions.vue'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition } from '@/components/list/types'

const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rows = ref<{ id: number | string; [key: string]: unknown }[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref({ page: 1, count: 1, hasLeft: false, hasRight: false })

function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const attrMap: Record<string, string> = {
    'main.code': 'code',
    'main.name': 'name',
  }
  const key = attrMap[attr]
  return key ? String(row[key] ?? '—') : '—'
}
</script>

<template>
  <ListPageLayout title="示例列表" description="通过通用组件拼装出的列表页。">
    <template #footer-actions>
      <ListPageFooterActions :buttons="bottomButtons" />
    </template>

    <ListFilterPanel
      :filters="filters"
      :keyword="keyword"
      :conditions="conditions"
      @update:keyword="keyword = $event"
      @update:conditions="conditions = $event"
      @submit="loadList(1)"
      @reset="handleReset"
    />

    <ListDataTable
      :headers="headers"
      :rows="rows"
      :render-cell="renderCell"
      title="数据列表"
      description="列表数据区域。"
    >
      <template #header-actions>
        <ListTableHeaderActions :buttons="topButtons" />
      </template>
    </ListDataTable>

    <ListPagination
      :page="pageHelper.page"
      :count="pageHelper.count"
      :has-left="pageHelper.hasLeft"
      :has-right="pageHelper.hasRight"
      @previous="loadList(pageHelper.page - 1)"
      @next="loadList(pageHelper.page + 1)"
    />
  </ListPageLayout>
</template>
```

## 复用时你需要替换的内容

如果要快速复制第二个列表页，通常只需要替换下面几项：

- `businessCode`
- 业务列表接口 URL
- 列表行数据类型
- 列表请求体中的 `keyword`、`conditions` 与分页基础字段
- `renderCell` 中的字段映射关系
- 页面标题与说明文案

## 脚手架页面

已经提供一份可直接复制的脚手架页面：

`apps/admin-web/src/modules/template/list/ListPageTemplate.vue`

这份脚手架页面的用途是：

- 不直接接入现有业务路由
- 只作为第二个列表页的复制模板
- 保留完整的列表页拼装结构
- 明确标出需要替换的业务编码、接口地址和字段映射

建议复制步骤：

1. 复制 `apps/admin-web/src/modules/template/list/ListPageTemplate.vue`
2. 重命名为你的业务页面，例如 `ProductListPage.vue`
3. 替换 `businessCode`
4. 替换业务列表接口地址
5. 替换 `TemplateListItem` 类型定义
6. 接入当前业务的 `keyword + conditions` 请求协议
7. 替换 `renderCell`
8. 替换标题与说明文案
9. 再把新页面接入 `router.ts` 或 `pageRegistry.ts`

## 当前参考实现

现成业务页面可参考：

`apps/admin-web/src/modules/customer/list/CustomerListPage.vue`

可复制脚手架页面可参考：

`apps/admin-web/src/modules/template/list/ListPageTemplate.vue`

`CustomerListPage.vue` 适合看真实业务接法，`ListPageTemplate.vue` 适合直接复制去做第二个列表页。
