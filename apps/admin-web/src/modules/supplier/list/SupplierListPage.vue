<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import SupplierCreateDrawer from './SupplierCreateDrawer.vue'
import type { SupplierDrawerMode } from './supplierCreate'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

type SupplierListItem = {
  id: number | string
  supplierCode?: string
  supplierName?: string
  supplierShortName?: string
  supplierCategory?: string
  mainBusinessCategory?: string
  ownerPurchaserNameSnapshot?: string
  bizStatus?: string
  refStatus?: string
  addTime?: number | string
  updateTime?: number | string
}

type SupplierListResponse = {
  headList: null
  list: SupplierListItem[]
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
const router = useRouter()
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<SupplierListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<SupplierListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const createDrawerOpen = ref(false)
const drawerMode = ref<SupplierDrawerMode>('create')
const editingSupplierId = ref<number | string | undefined>(undefined)

const businessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'SUPPLIER',
}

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
    errorMessage.value = error instanceof Error ? error.message : '供应商列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson<SupplierListResponse>('/erp/v1/supplier/list', {
    corpid: businessContext.corpid,
    userId: businessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  }) as SupplierListResponse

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
  const attrMap: Record<string, keyof SupplierListItem> = {
    'main.supplierCode': 'supplierCode',
    'main.supplierName': 'supplierName',
    'main.supplierShortName': 'supplierShortName',
    'main.supplierCategory': 'supplierCategory',
    'main.mainBusinessCategory': 'mainBusinessCategory',
    'main.ownerPurchaserId': 'ownerPurchaserNameSnapshot',
    'main.bizStatus': 'bizStatus',
    'main.refStatus': 'refStatus',
    'main.addTime': 'addTime',
    'main.updateTime': 'updateTime',
  }
  const key = attrMap[attr]
  const rawValue = key ? (row as SupplierListItem)[key] : undefined
  if (attr === 'main.ownerPurchaserId') {
    return String(rawValue ?? '—')
  }
  const header = headers.value.find(item => item.attr === attr)
  const matchedOption = header?.itemList?.find(item => {
    const value = item.value ?? item.itemCode ?? item.text ?? item.label
    return String(value ?? '') === String(rawValue ?? '')
  })
  if (matchedOption) {
    return String(matchedOption.text ?? matchedOption.itemName ?? matchedOption.label ?? rawValue ?? '—')
  }
  return rawValue == null || rawValue === '' ? '—' : String(rawValue)
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

function sortRowActions(actions: ListRowActionItem[]) {
  const sorted = [...actions].sort((left, right) => left.sort - right.sort)
  return [...sorted, { actionCode: 'SUPPLY_PRODUCT', actionName: '供货商品', sort: 999, showMode: 'MORE' }]
}

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    drawerMode.value = 'create'
    editingSupplierId.value = undefined
    createDrawerOpen.value = true
  }
}

function handleRowAction(payload: { actionCode: string; row: SupplierListItem }) {
  if (payload.actionCode === 'EDIT') {
    drawerMode.value = 'edit'
    editingSupplierId.value = payload.row.id
    createDrawerOpen.value = true
  }
  if (payload.actionCode === 'SUPPLY_PRODUCT') {
    void router.push({
      name: 'sku-supplier-relation-list',
      query: {
        view: 'supplier',
        supplierId: String(payload.row.id),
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
  <section class="supplier-list-page">
    <div v-if="loading" class="menu-workspace__empty">供应商列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="供应商列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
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
        title="供应商数据"
        description="当前按供应商主档维度展示列表信息。"
        @row-action="handleRowAction"
      >
        <template #header-actions>
          <div class="supplier-list-page__toolbar">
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

    <SupplierCreateDrawer
      :open="createDrawerOpen"
      :mode="drawerMode"
      :supplier-id="editingSupplierId"
      @close="closeCreateDrawer"
      @saved="handleDrawerSaved"
    />
  </section>
</template>
