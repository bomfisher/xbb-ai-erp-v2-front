<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'
import ProductCreateDrawer from './ProductCreateDrawer.vue'
import { fetchProductList, productBusinessContext, type ProductDrawerMode, type ProductListItem, type ProductListResponse } from './productCreate'

const loading = ref(true)
const router = useRouter()
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<ProductListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<ProductListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const createDrawerOpen = ref(false)
const drawerMode = ref<ProductDrawerMode>('create')
const editingProductId = ref<number | string | undefined>(undefined)

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await Promise.all([
      postJson<ListPayload<FilterField>>('/erp/v1/common/list/filter', productBusinessContext),
      postJson<ListPayload<HeaderField>>('/erp/v1/common/list/header', productBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', productBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', productBusinessContext),
      postJson<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', productBusinessContext),
    ])

    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '商品列表加载失败'
  } finally {
    loading.value = false
  }
})

type ListPayload<T> = {
  list: T[]
}

async function loadList(page = 1) {
  const payload = await fetchProductList(page, keyword.value)
  rows.value = payload.list
  pageHelper.value = payload.pageHelper
}

async function handleSubmit() {
  await loadList(1)
}

async function handleReset() {
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}

function handleKeywordUpdate(value: string) {
  keyword.value = value
}

function handleConditionsUpdate(value: ListFilterCondition[]) {
  conditions.value = value
}

function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const attrMap: Record<string, keyof ProductListItem> = {
    'main.spuCode': 'spuCode',
    'main.spuName': 'spuName',
    'main.productType': 'productType',
    'main.spuEnableStatus': 'spuEnableStatus',
  }
  const key = attrMap[attr]
  return key ? String((row as ProductListItem)[key] ?? '—') : '—'
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

function sortRowActions(actions: ListRowActionItem[]) {
  const sorted = [...actions].sort((left, right) => left.sort - right.sort)
  return [...sorted, { actionCode: 'SUPPLIER_RELATION', actionName: '供应商关系', sort: 999, showMode: 'MORE' }]
}

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    drawerMode.value = 'create'
    editingProductId.value = undefined
    createDrawerOpen.value = true
  }
}

function handleRowAction(payload: { actionCode: string; row: ProductListItem }) {
  if (payload.actionCode === 'EDIT') {
    drawerMode.value = 'edit'
    editingProductId.value = payload.row.spuId ?? payload.row.id
    createDrawerOpen.value = true
  }
  if (payload.actionCode === 'SUPPLIER_RELATION') {
    void router.push({
      name: 'sku-supplier-relation-list',
      query: {
        view: 'sku',
        spuId: String(payload.row.spuId ?? payload.row.id),
      },
    })
  }
}

function closeCreateDrawer() {
  createDrawerOpen.value = false
}

async function handleDrawerSaved() {
  await loadList(1)
}

async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const result = await response.json() as ApiEnvelope<T>
  if (result.success === false) {
    throw new Error(result.message)
  }
  return result.data
}
</script>

<template>
  <section class="product-list-page">
    <div v-if="loading" class="menu-workspace__empty">商品列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="商品列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel
        :filters="filters"
        :keyword="keyword"
        :conditions="conditions"
        @submit="handleSubmit"
        @reset="handleReset"
        @update:keyword="handleKeywordUpdate"
        @update:conditions="handleConditionsUpdate"
      />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        :row-actions="rowActions"
        title="商品数据"
        description="当前按商品主档维度展示列表信息。"
        @row-action="handleRowAction"
      >
        <template #header-actions>
          <div class="product-list-page__toolbar">
            <ListTableHeaderActions :buttons="topButtons" @action="handleHeaderAction" />
          </div>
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

    <ProductCreateDrawer
      :open="createDrawerOpen"
      :mode="drawerMode"
      :product-id="editingProductId"
      @close="closeCreateDrawer"
      @saved="handleDrawerSaved"
    />
  </section>
</template>
