<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import PurchaseInboundDrawer from './PurchaseInboundDrawer.vue'
import { fetchPurchaseInboundListPage, fetchPurchaseInboundListMeta } from './inboundApi'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

type ListRow = {
  id: string | number
  [key: string]: unknown
}

const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<ListRow[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref({ page: 1, count: 0, hasLeft: false, hasRight: false })
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await fetchPurchaseInboundListMeta()
    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])
    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '采购入库单加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await fetchPurchaseInboundListPage({ pageNum: page, pageSize: 20, keyword: keyword.value, conditions: conditions.value })
  rows.value = (payload.list ?? []).map((row, index) => ({ id: String(row.id ?? index), ...row }))
  pageHelper.value = payload.pageHelper ?? { page, count: 0, hasLeft: false, hasRight: false }
}

function handleKeywordUpdate(value: string) {
  keyword.value = value
}

function handleConditionsUpdate(value: ListFilterCondition[]) {
  conditions.value = value
}

async function handleSubmit() {
  await loadList(1)
}

async function handleReset() {
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}

function renderCell(row: ListRow, attr: string) {
  const fieldName = attr.includes('.') ? attr.slice(attr.lastIndexOf('.') + 1) : attr
  return String(row[fieldName] ?? row[attr] ?? '—')
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

function sortRowActions(actions: ListRowActionItem[]) {
  return [...actions].sort((left, right) => left.sort - right.sort)
}

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
  }
}

function handleRowAction(payload: { actionCode: string; row: ListRow }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
  }
}

function closeDrawer() {
  drawerOpen.value = false
}

async function handleDrawerSaved() {
  await loadList(1)
}
</script>

<template>
  <section class="generated-list-page">
    <div v-if="loading" class="menu-workspace__empty">采购入库单加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="采购入库单" description="按采购订单或收料通知形成正式入库事实。">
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
        title="采购入库列表"
        description="按采购入库主档维度展示列表信息。"
        @row-action="handleRowAction"
      >
        <template #header-actions>
          <ListTableHeaderActions :buttons="topButtons" @action="handleHeaderAction" />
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

    <PurchaseInboundDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
