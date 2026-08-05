<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import type { HeaderField } from '../../../components/list/types'
import SkuSupplierRelationDrawer from './SkuSupplierRelationDrawer.vue'
import SkuSupplierRelationHistoryDrawer from './SkuSupplierRelationHistoryDrawer.vue'
import {
  executeSkuSupplierRelationAction,
  fetchSkuOptionsBySpu,
  fetchSkuSupplierRelationAddItem,
  fetchSkuSupplierRelationHistory,
  fetchSkuSupplierRelationList,
  fetchSkuSupplierRelationUpdateItem,
  formatDefaultFlag,
  formatEnableStatus,
  parseRouteContext,
  skuSupplierRelationRowActions,
  type SkuSupplierRelationActionCode,
  type SkuSupplierRelationDraft,
  type SkuSupplierRelationHistoryItem,
  type SkuSupplierRelationListItem,
  type SkuSupplierRelationListResponse,
  type SkuSupplierRelationView,
} from './skuSupplierRelation'

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const loadErrorMessage = ref('')
const actionErrorMessage = ref('')
const rows = ref<SkuSupplierRelationListItem[]>([])
const pageHelper = ref<SkuSupplierRelationListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })
const skuOptions = ref<Array<{ skuId: number | string; skuCode?: string; skuName?: string }>>([])
const drawerOpen = ref(false)
const drawerMode = ref<'create' | 'edit'>('create')
const drawerLoading = ref(false)
const drawerErrorMessage = ref('')
const historyOpen = ref(false)
const drawerPayload = ref<SkuSupplierRelationDraft | null>(null)
const historyRows = ref<SkuSupplierRelationHistoryItem[]>([])

const context = computed(() => parseRouteContext(route.query as Record<string, unknown>))

const headers = computed<HeaderField[]>(() => context.value.view === 'supplier'
  ? [
      { attr: 'main.supplierCode', attrName: '供应商编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.supplierName', attrName: '供应商名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.skuCode', attrName: 'SKU编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.skuName', attrName: 'SKU名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.specSnapshot', attrName: '规格摘要', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.purchasePrice', attrName: '采购价', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.deliveryCycleDay', attrName: '交期天数', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.minOrderQty', attrName: '起订量', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.supplierSkuCode', attrName: '供应商货号', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.defaultFlag', attrName: '是否默认', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.enableStatus', attrName: '关系状态', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.updateTime', attrName: '更新时间', fieldType: '1', required: 0, editable: 1, itemList: [] },
    ]
  : [
      { attr: 'main.skuCode', attrName: 'SKU编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.skuName', attrName: 'SKU名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.specSnapshot', attrName: '规格摘要', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.supplierCode', attrName: '供应商编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.supplierName', attrName: '供应商名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.purchasePrice', attrName: '采购价', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.deliveryCycleDay', attrName: '交期天数', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.minOrderQty', attrName: '起订量', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.supplierSkuCode', attrName: '供应商货号', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.defaultFlag', attrName: '是否默认', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.enableStatus', attrName: '关系状态', fieldType: '1', required: 0, editable: 1, itemList: [] },
      { attr: 'main.updateTime', attrName: '更新时间', fieldType: '1', required: 0, editable: 1, itemList: [] },
    ])

const contextText = computed(() => {
  if (context.value.spuId !== undefined) {
    return `当前商品范围：SPU ${context.value.spuId}`
  }
  if (context.value.supplierId !== undefined) {
    return `当前供应商范围：Supplier ${context.value.supplierId}`
  }
  return '当前为全量关系视图'
})

const backActionLabel = computed(() => {
  if (context.value.spuId !== undefined) {
    return '返回商品列表'
  }
  if (context.value.supplierId !== undefined) {
    return '返回供应商列表'
  }
  return ''
})

onMounted(async () => {
  await initializePage()
})

watch(
  () => route.fullPath,
  async (next, previous) => {
    if (next === previous) {
      return
    }
    await initializePage()
  },
)

async function initializePage() {
  loading.value = true
  loadErrorMessage.value = ''
  actionErrorMessage.value = ''
  try {
    skuOptions.value = []
    if (context.value.spuId !== undefined) {
      skuOptions.value = await fetchSkuOptionsBySpu(context.value.spuId)
    }
    await loadList()
  } catch (error) {
    loadErrorMessage.value = error instanceof Error ? error.message : '关系页加载失败'
  } finally {
    loading.value = false
  }
}

async function loadList(page = 1) {
  const payload = await fetchSkuSupplierRelationList(page, context.value)
  rows.value = payload.list ?? []
  pageHelper.value = payload.pageHelper
}

function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const relationRow = row as SkuSupplierRelationListItem
  const attrMap: Record<string, string> = {
    'main.skuCode': relationRow.skuCode ?? '—',
    'main.skuName': relationRow.skuName ?? '—',
    'main.specSnapshot': relationRow.specSnapshot ?? '—',
    'main.supplierCode': relationRow.supplierCode ?? '—',
    'main.supplierName': relationRow.supplierName ?? '—',
    'main.purchasePrice': String(relationRow.purchasePrice ?? '—'),
    'main.deliveryCycleDay': String(relationRow.deliveryCycleDay ?? '—'),
    'main.minOrderQty': String(relationRow.minOrderQty ?? '—'),
    'main.supplierSkuCode': relationRow.supplierSkuCode ?? '—',
    'main.defaultFlag': formatDefaultFlag(relationRow.defaultFlag),
    'main.enableStatus': formatEnableStatus(relationRow.enableStatus),
    'main.updateTime': String(relationRow.updateTime ?? '—'),
  }
  return attrMap[attr] ?? '—'
}

async function handleHeaderAction() {
  drawerMode.value = 'create'
  await openDrawer(async () => fetchSkuSupplierRelationAddItem(context.value), 'create')
}

async function handleRowAction(payload: { actionCode: string; row: SkuSupplierRelationListItem }) {
  const actionCode = payload.actionCode as SkuSupplierRelationActionCode
  if (actionCode === 'EDIT') {
    await openDrawer(async () => fetchSkuSupplierRelationUpdateItem(payload.row.id), 'edit')
    return
  }
  if (actionCode === 'HISTORY') {
    await openHistory(payload.row.id)
    return
  }
  await executeAction(actionCode, payload.row.id)
}

async function openDrawer(loader: () => Promise<SkuSupplierRelationDraft>, mode: 'create' | 'edit') {
  drawerMode.value = mode
  drawerOpen.value = true
  drawerLoading.value = true
  drawerErrorMessage.value = ''
  drawerPayload.value = null
  try {
    drawerPayload.value = await loader()
  } catch (error) {
    drawerErrorMessage.value = error instanceof Error ? error.message : '关系表单加载失败'
  } finally {
    drawerLoading.value = false
  }
}

async function openHistory(id: number | string) {
  actionErrorMessage.value = ''
  try {
    historyRows.value = await fetchSkuSupplierRelationHistory(id)
    historyOpen.value = true
  } catch (error) {
    actionErrorMessage.value = error instanceof Error ? error.message : '历史记录加载失败'
  }
}

async function executeAction(actionCode: Exclude<SkuSupplierRelationActionCode, 'EDIT' | 'HISTORY'>, id: number | string) {
  if (actionCode === 'DELETE' && typeof window !== 'undefined' && !window.confirm('确认删除当前关系吗？')) {
    return
  }
  actionErrorMessage.value = ''
  try {
    await executeSkuSupplierRelationAction(actionCode, id)
    await loadList(pageHelper.value.page)
  } catch (error) {
    actionErrorMessage.value = error instanceof Error ? error.message : '关系操作失败'
  }
}

async function handleDrawerSaved() {
  await loadList(pageHelper.value.page)
}

function handleBackToContext() {
  if (context.value.spuId !== undefined) {
    void router.push({ name: 'product-list' })
    return
  }
  if (context.value.supplierId !== undefined) {
    void router.push({ name: 'supplier-list' })
  }
}

async function handleSwitchView(view: SkuSupplierRelationView) {
  if (view === context.value.view) {
    return
  }
  await router.replace({
    query: {
      ...route.query,
      view,
    },
  })
}
</script>

<template>
  <section class="sku-supplier-relation-list-page">
    <div v-if="loading" class="menu-workspace__empty">SKU-Supplier关系页加载中</div>
    <div v-else-if="loadErrorMessage" class="menu-workspace__empty">{{ loadErrorMessage }}</div>
    <ListPageLayout v-else title="SKU-Supplier关系管理" description="统一维护 SKU 与供应商关系、默认状态与采购条款。">
      <div class="sku-supplier-relation-list-page__toolbar">
        <div class="sku-supplier-relation-list-page__toolbar-left">
          <button
            v-if="backActionLabel"
            class="ghost-btn"
            data-action="back-to-context"
            type="button"
            @click="handleBackToContext"
          >
            {{ backActionLabel }}
          </button>
          <div class="sku-supplier-relation-list-page__view-switch">
            <button class="ghost-btn" :class="{ 'sku-supplier-relation-list-page__view-switch--active': context.view === 'sku' }" data-view-switch="sku" type="button" @click="handleSwitchView('sku')">按SKU看</button>
            <button class="ghost-btn" :class="{ 'sku-supplier-relation-list-page__view-switch--active': context.view === 'supplier' }" data-view-switch="supplier" type="button" @click="handleSwitchView('supplier')">按供应商看</button>
          </div>
        </div>
        <div class="sku-supplier-relation-list-page__context">{{ contextText }}</div>
      </div>

      <div v-if="actionErrorMessage" class="sku-supplier-relation-list-page__action-error">{{ actionErrorMessage }}</div>

      <div v-if="skuOptions.length > 0" class="sku-supplier-relation-list-page__options">
        <span v-for="item in skuOptions" :key="item.skuId" class="sku-supplier-relation-list-page__option-chip">{{ item.skuCode }} {{ item.skuName }}</span>
      </div>

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        :row-actions="skuSupplierRelationRowActions"
        title="关系数据"
        description="当前展示统一的 SKU-Supplier 关系数据。"
        @row-action="handleRowAction"
      >
        <template #header-actions>
          <button class="brand-btn" data-action="create-relation" type="button" @click="handleHeaderAction">新增关系</button>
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

    <SkuSupplierRelationDrawer
      :open="drawerOpen"
      :mode="drawerMode"
      :payload="drawerPayload"
      :loading="drawerLoading"
      :error-message="drawerErrorMessage"
      @close="drawerOpen = false"
      @saved="handleDrawerSaved"
    />
    <SkuSupplierRelationHistoryDrawer :open="historyOpen" :rows="historyRows" @close="historyOpen = false" />
  </section>
</template>

<style scoped>
.sku-supplier-relation-list-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.sku-supplier-relation-list-page__toolbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sku-supplier-relation-list-page__view-switch {
  display: inline-flex;
  gap: 8px;
}

.sku-supplier-relation-list-page__view-switch--active {
  color: #1677ff;
  border-color: #91caff;
}

.sku-supplier-relation-list-page__context {
  color: #475569;
}

.sku-supplier-relation-list-page__action-error {
  margin-bottom: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff1f2;
  color: #be123c;
}

.sku-supplier-relation-list-page__options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.sku-supplier-relation-list-page__option-chip {
  padding: 6px 10px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
}
</style>
