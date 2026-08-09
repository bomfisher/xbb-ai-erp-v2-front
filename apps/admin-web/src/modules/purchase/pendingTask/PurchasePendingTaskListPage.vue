<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

const businessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PURCHASE_PENDING_TASK',
} as const

type PendingTaskListItem = {
  id: number | string
  purchaseOrgId?: string | number
  taskNo?: string
  sourceType?: string
  skuCodeSnapshot?: string
  skuNameSnapshot?: string
  needQty?: string | number
  occupiedQty?: string | number
  generatedRequestQty?: string | number
  generatedOrderQty?: string | number
  closedQty?: string | number
  priorityLevel?: string | number
  taskStatus?: string
  addTime?: string | number
  updateTime?: string | number
}

type PendingTaskListResponse = {
  headList: null
  list: PendingTaskListItem[]
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

type ListPayload<T> = { list: T[] }

const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<PendingTaskListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<PendingTaskListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await Promise.all([
      postJson<ListPayload<FilterField>>('/erp/v1/common/list/filter', businessContext),
      postJson<ListPayload<HeaderField>>('/erp/v1/common/list/header', businessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', businessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', businessContext),
      postJson<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', businessContext),
    ])

    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '待采购任务列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson<PendingTaskListResponse>('/erp/v1/purchase/pending-task/list', {
    corpid: businessContext.corpid,
    userId: businessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  }) as PendingTaskListResponse
  rows.value = payload.list ?? []
  pageHelper.value = payload.pageHelper
}

async function handleSubmit() { await loadList(1) }
async function handleReset() { keyword.value = ''; conditions.value = []; await loadList(1) }
function handleKeywordUpdate(value: string) { keyword.value = value }
function handleConditionsUpdate(value: ListFilterCondition[]) { conditions.value = value }
function handleHeaderAction() {}
function handleRowAction() {}
function sortButtons(buttons: ListButtonItem[]) { return [...buttons].sort((left, right) => left.sort - right.sort) }
function sortRowActions(actions: ListRowActionItem[]) { return [...actions].sort((left, right) => left.sort - right.sort) }
function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const attrMap: Record<string, keyof PendingTaskListItem> = {
    'main.taskNo': 'taskNo',
    'main.purchaseOrgId': 'purchaseOrgId',
    'main.sourceType': 'sourceType',
    'main.skuCodeSnapshot': 'skuCodeSnapshot',
    'main.skuNameSnapshot': 'skuNameSnapshot',
    'main.needQty': 'needQty',
    'main.occupiedQty': 'occupiedQty',
    'main.generatedRequestQty': 'generatedRequestQty',
    'main.generatedOrderQty': 'generatedOrderQty',
    'main.closedQty': 'closedQty',
    'main.priorityLevel': 'priorityLevel',
    'main.taskStatus': 'taskStatus',
    'main.addTime': 'addTime',
    'main.updateTime': 'updateTime',
  }
  const key = attrMap[attr]
  return key ? String((row as PendingTaskListItem)[key] ?? '—') : '—'
}
async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
  if (!response.ok) throw new Error(`请求失败：${response.status}`)
  const result = await response.json() as ApiEnvelope<T>
  if (result.success === false) throw new Error(result.message)
  return result.data
}
</script>

<template>
  <section class="purchase-pending-task-list-page">
    <div v-if="loading" class="menu-workspace__empty">待采购任务列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="待采购任务列表" description="按统一列表页规范展示待采购任务列表。">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>
      <ListFilterPanel :filters="filters" :keyword="keyword" :conditions="conditions" @submit="handleSubmit" @reset="handleReset" @update:keyword="handleKeywordUpdate" @update:conditions="handleConditionsUpdate" />
      <ListDataTable :headers="headers" :rows="rows" :render-cell="renderCell" :row-actions="rowActions" title="待采购任务数据" description="当前按待采购任务主档维度展示列表信息。" @row-action="handleRowAction">
        <template #header-actions>
          <ListTableHeaderActions :buttons="topButtons" @action="handleHeaderAction" />
        </template>
      </ListDataTable>
      <ListPagination :page="pageHelper.page" :count="pageHelper.count" :has-left="pageHelper.hasLeft" :has-right="pageHelper.hasRight" @previous="loadList(pageHelper.page - 1)" @next="loadList(pageHelper.page + 1)" />
    </ListPageLayout>
  </section>
</template>
