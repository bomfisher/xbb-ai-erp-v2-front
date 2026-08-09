<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'
import PurchaseOrderCreateDrawer from './PurchaseOrderCreateDrawer.vue'
import type { PurchaseOrderDrawerMode } from './orderCreate'
import { purchaseOrderBusinessContext } from './orderCreate'

type PurchaseOrderListItem = {
  id: number | string
  orderNo?: string
  purchaseOrgId?: string | number
  vendorNameSnapshot?: string
  purchaserNameSnapshot?: string
  warehouseNameSnapshot?: string
  currencyCode?: string
  deliveryDate?: string | number
  bizStatus?: string
  approvalStatus?: string
  executionStatus?: string
  grossAmount?: string | number
  updateTime?: string | number
}

type PurchaseOrderListResponse = {
  headList: null
  list: PurchaseOrderListItem[]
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
const rows = ref<PurchaseOrderListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<PurchaseOrderListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const createDrawerOpen = ref(false)
const drawerMode = ref<PurchaseOrderDrawerMode>('create')
const editingOrderId = ref<number | string | undefined>(undefined)

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await Promise.all([
      postJson<ListPayload<FilterField>>('/erp/v1/common/list/filter', purchaseOrderBusinessContext),
      postJson<ListPayload<HeaderField>>('/erp/v1/common/list/header', purchaseOrderBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', purchaseOrderBusinessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', purchaseOrderBusinessContext),
      postJson<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', purchaseOrderBusinessContext),
    ])

    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])
    rowActions.value = sortRowActions(rowActionPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '采购订单列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson<PurchaseOrderListResponse>('/erp/v1/purchase/order/list', {
    corpid: purchaseOrderBusinessContext.corpid,
    userId: purchaseOrderBusinessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  }) as PurchaseOrderListResponse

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
  const attrMap: Record<string, keyof PurchaseOrderListItem> = {
    'main.orderNo': 'orderNo',
    'main.purchaseOrgId': 'purchaseOrgId',
    'main.vendorNameSnapshot': 'vendorNameSnapshot',
    'main.purchaserNameSnapshot': 'purchaserNameSnapshot',
    'main.warehouseNameSnapshot': 'warehouseNameSnapshot',
    'main.currencyCode': 'currencyCode',
    'main.deliveryDate': 'deliveryDate',
    'main.bizStatus': 'bizStatus',
    'main.approvalStatus': 'approvalStatus',
    'main.executionStatus': 'executionStatus',
    'main.grossAmount': 'grossAmount',
    'main.updateTime': 'updateTime',
  }
  const key = attrMap[attr]
  return key ? String((row as PurchaseOrderListItem)[key] ?? '—') : '—'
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
    editingOrderId.value = undefined
    createDrawerOpen.value = true
  }
}

function handleRowAction(payload: { actionCode: string; row: PurchaseOrderListItem }) {
  if (payload.actionCode === 'EDIT') {
    drawerMode.value = 'edit'
    editingOrderId.value = payload.row.id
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
  <section class="purchase-order-list-page">
    <div v-if="loading" class="menu-workspace__empty">采购订单列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="采购订单列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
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
        title="采购订单数据"
        description="当前按采购订单主档维度展示列表信息。"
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

    <PurchaseOrderCreateDrawer
      :open="createDrawerOpen"
      :mode="drawerMode"
      :order-id="editingOrderId"
      @close="closeCreateDrawer"
      @saved="handleDrawerSaved"
    />
  </section>
</template>
