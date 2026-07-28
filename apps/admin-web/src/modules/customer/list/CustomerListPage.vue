<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import CustomerCreateDrawer from './CustomerCreateDrawer.vue'
import type { ApiEnvelope, FilterField, HeaderField, ListButtonItem } from '../../../components/list/types'

type CustomerListItem = {
  id: number
  customerCode?: string
  customerName?: string
  customerCategory?: string
  ownerSalesId?: string
  defaultContactName?: string
  defaultContactMobile?: string
  defaultAddressSummary?: string
  defaultInvoiceTitle?: string
  bizStatus?: string
}

type CustomerListResponse = {
  headList: null
  list: CustomerListItem[]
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
const rows = ref<CustomerListItem[]>([])
const queryForm = ref<Record<string, string>>({})
const pageHelper = ref<CustomerListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const createDrawerOpen = ref(false)

const businessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'CUSTOMER',
}

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload] = await Promise.all([
      postJson<ListPayload<FilterField>>('/erp/v1/common/list/filter', businessContext),
      postJson<ListPayload<HeaderField>>('/erp/v1/common/list/header', businessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', businessContext),
      postJson<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', businessContext),
    ])

    filters.value = filterPayload.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '客户列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson<CustomerListResponse>('/erp/v1/customer/list', {
    corpid: businessContext.corpid,
    userId: businessContext.userId,
    pageNum: page,
    pageSize: 20,
    customerCode: queryForm.value['main.customerCode'] || '',
    customerName: queryForm.value['main.customerName'] || '',
    customerCategory: queryForm.value['main.customerCategory'] || '',
    regionCode: queryForm.value['main.regionCode'] || '',
    ownerSalesId: queryForm.value['main.ownerSalesId'] || '',
    bizStatus: queryForm.value['main.bizStatus'] || '',
  }) as CustomerListResponse

  rows.value = payload.list ?? []
  pageHelper.value = payload.pageHelper
}

async function handleSubmit() {
  await loadList(1)
}

async function handleReset() {
  queryForm.value = {}
  await loadList(1)
}

function handleQueryFormUpdate(value: Record<string, string>) {
  queryForm.value = value
}

function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const attrMap: Record<string, keyof CustomerListItem> = {
    'main.customerCode': 'customerCode',
    'main.customerName': 'customerName',
    'main.customerCategory': 'customerCategory',
    'main.ownerSalesId': 'ownerSalesId',
    'contacts.contactName': 'defaultContactName',
    'contacts.mobile': 'defaultContactMobile',
    'addresses.detailAddress': 'defaultAddressSummary',
    'invoiceProfiles.invoiceTitle': 'defaultInvoiceTitle',
    'main.bizStatus': 'bizStatus',
  }
  const key = attrMap[attr]
  return key ? String((row as CustomerListItem)[key] ?? '—') : '—'
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    createDrawerOpen.value = true
  }
}

function closeCreateDrawer() {
  createDrawerOpen.value = false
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
  return result.data
}
</script>

<template>
  <section class="customer-list-page">
    <div v-if="loading" class="menu-workspace__empty">客户列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="客户列表" description="按统一列表页规范展示筛选区、操作区、数据区与分页区。">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel
        :filters="filters"
        :query-form="queryForm"
        @submit="handleSubmit"
        @reset="handleReset"
        @update:query-form="handleQueryFormUpdate"
      />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        title="客户数据"
        description="当前按客户主档维度展示列表信息。"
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

    <CustomerCreateDrawer :open="createDrawerOpen" @close="closeCreateDrawer" />
  </section>
</template>
