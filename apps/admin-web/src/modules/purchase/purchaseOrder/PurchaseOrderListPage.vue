<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PurchaseInboundDrawer from '../purchaseInbound/PurchaseInboundDrawer.vue'
import PurchaseOrderDrawer from './PurchaseOrderDrawer.vue'
import { auditPurchaseOrder, fetchPurchaseOrderListPage, fetchPurchaseOrderListMeta, unauditPurchaseOrder } from './purchaseOrderApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selectedOrders = ref<Array<{ id: string | number }>>([])
const inboundDrawerOpen = ref(false)
const sourceOrderId = ref<string | number | undefined>()

async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }

  const selectedOrder = requireSingleOrder()
  if (selectedOrder === undefined) {
    return
  }
  if (button.actionCode === 'PURCHASE_INBOUND') {
    sourceOrderId.value = selectedOrder.id
    inboundDrawerOpen.value = true
    return
  }
  if (button.actionCode === 'AUDIT') {
    await executeAuditAction('audit', selectedOrder.id)
  }
  if (button.actionCode === 'UNAUDIT') {
    await executeAuditAction('unaudit', selectedOrder.id)
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selectedOrders.value = rows
}

function requireSingleOrder() {
  if (selectedOrders.value.length !== 1) {
    ElMessage.warning('请先且仅选择一条采购订单。')
    return undefined
  }
  return selectedOrders.value[0]
}

async function executeAuditAction(action: 'audit' | 'unaudit', id: string | number) {
  const label = action === 'audit' ? '审核' : '反审核'
  await ElMessageBox.confirm(`确认${label}该采购订单吗？`, `${label}确认`, { type: 'warning' })
  if (action === 'audit') {
    await auditPurchaseOrder(id)
  } else {
    await unauditPurchaseOrder(id)
  }
  ElMessage.success(`${label}成功。`)
  await listPage.value?.reload()
}

function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
  }
}

function closeDrawer() {
  drawerOpen.value = false
}

function closeInboundDrawer() {
  inboundDrawerOpen.value = false
  sourceOrderId.value = undefined
}

async function handleDrawerSaved() {
  await listPage.value?.reload()
}
</script>

<template>
  <section class="generated-list-page">
    <DynamicMetaListPage
      ref="listPage"
      title="采购订单"
      description="按公共列表规范管理采购订单。"
      table-title="采购订单列表"
      table-description="按采购订单主档维度展示列表信息。"
      loading-message="采购订单加载中"
      error-message="采购订单加载失败"
      :fetch-meta="fetchPurchaseOrderListMeta"
      :fetch-list="fetchPurchaseOrderListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <PurchaseOrderDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
    <PurchaseInboundDrawer :open="inboundDrawerOpen" :source-order-id="sourceOrderId" @close="closeInboundDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
