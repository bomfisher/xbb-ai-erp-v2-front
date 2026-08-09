<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'
import PurchaseCreateDrawer from './PurchaseCreateDrawer.vue'
import type { PurchaseDrawerMode } from './purchaseCreate'
import { purchaseBusinessContext } from './purchaseCreate'

type PurchaseListItem = {
  id: number | string
  requestNo?: string
  purchaseOrgId?: string | number
  sourceType?: string
  bizStatus?: string
  approvalStatus?: string
  grossAmount?: string | number
  netAmount?: string | number
  taxAmount?: string | number
  addTime?: string | number
  updateTime?: string | number
}

type PurchaseListResponse = {
  headList: null
  list: PurchaseListItem[]
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

type ListPayload<T> = {
  list: T[]
}

const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<PurchaseListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<PurchaseListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const createDrawerOpen = ref(false)
const drawerMode = ref<PurchaseDrawerMode>('create')
const editingPurchaseId = ref<number | string | undefined>(undefined)

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await Promise.all([
      postJson<ListPayload<FilterField>>('/erp/v1/common/list/filter', purchaseBusinessContext),
      postJson<ListPayload<HeaderField>>('/erp/v1/common/list/header', purchaseBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', purchaseBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', purchaseBusinessContext),
      postJson<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', purchaseBusinessContext),
    ])

    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '采购申请列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson<PurchaseListResponse>('/erp/v1/purchase/request/list', {
    corpid: purchaseBusinessContext.corpid,
    userId: purchaseBusinessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  }) as PurchaseListResponse

  rows.value = payload.list ?? []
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
  const attrMap: Record<string, keyof PurchaseListItem> = {
    'main.requestNo': 'requestNo',
    'main.purchaseOrgId': 'purchaseOrgId',
    'main.sourceType': 'sourceType',
    'main.bizStatus': 'bizStatus',
    'main.approvalStatus': 'approvalStatus',
    'main.grossAmount': 'grossAmount',
    'main.netAmount': 'netAmount',
    'main.taxAmount': 'taxAmount',
    'main.addTime': 'addTime',
    'main.updateTime': 'updateTime',
  }
  const key = attrMap[attr]
  return key ? String((row as PurchaseListItem)[key] ?? '—') : '—'
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

function sortRowActions(actions: ListRowActionItem[]) {
  return [...actions].sort((left, right) => left.sort - right.sort)
}

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    drawerMode.value = 'create'
    editingPurchaseId.value = undefined
    createDrawerOpen.value = true
  }
}

function handleRowAction(payload: { actionCode: string; row: PurchaseListItem }) {
  if (payload.actionCode === 'EDIT') {
    drawerMode.value = 'edit'
    editingPurchaseId.value = payload.row.id
    createDrawerOpen.value = true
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
  <section class="purchase-list-page">
    <div v-if="loading" class="menu-workspace__empty">采购申请列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="采购申请列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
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
        title="采购申请数据"
        description="当前按采购申请主档维度展示列表信息。"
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

    <PurchaseCreateDrawer
      :open="createDrawerOpen"
      :mode="drawerMode"
      :purchase-id="editingPurchaseId"
      @close="closeCreateDrawer"
      @saved="handleDrawerSaved"
    />
  </section>
</template>
