<script setup lang="ts">
import { onMounted, ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import SalesOrderDrawer from './SalesOrderDrawer.vue'
import SalesOutboundDrawer from '../salesOutbound/SalesOutboundDrawer.vue'
import { auditSalesOrder, fetchSalesOrderListPage, fetchSalesOrderListMeta, unauditSalesOrder } from './salesOrderApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selectedOrders = ref<Array<{ id: string | number }>>([])
const outboundDrawerOpen = ref(false)
const sourceOrderId = ref<string | number | undefined>()
const actionMessage = ref('')

onMounted(() => console.info('[DEBUG-sales-order-actions] 实际销售订单页面已挂载'))

async function handleHeaderAction(button: ListButtonItem) {
  console.info('[DEBUG-sales-order-actions] 收到头部动作', button, selectedOrders.value)
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }

  const selectedOrder = requireSingleOrder()
  if (!selectedOrder) return

  if (button.actionCode === 'SALES_OUTBOUND') {
    console.info('[DEBUG-sales-order-actions] 打开销售出库新建页', selectedOrder.id)
    sourceOrderId.value = selectedOrder.id
    outboundDrawerOpen.value = true
    return
  }

  if (button.actionCode === 'AUDIT') {
    await executeAuditAction('audit', selectedOrder.id)
    return
  }

  if (button.actionCode === 'UNAUDIT') {
    await executeAuditAction('unaudit', selectedOrder.id)
    return
  }

  if (button.actionCode === 'GENERATE_INVOICE') {
    actionMessage.value = '生成发票功能尚未接入对应后端接口。'
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selectedOrders.value = rows
  actionMessage.value = ''
  console.info('[DEBUG-sales-order-actions] 订单选择变化', rows)
}

function requireSingleOrder() {
  if (selectedOrders.value.length !== 1) {
    actionMessage.value = '请先且仅选择一条销售订单。'
    console.warn('[DEBUG-sales-order-actions] 未满足单选条件', selectedOrders.value)
    return undefined
  }
  return selectedOrders.value[0]
}

async function executeAuditAction(action: 'audit' | 'unaudit', orderId: string | number) {
  try {
    console.info('[DEBUG-sales-order-actions] 开始执行审核动作', { action, orderId })
    if (action === 'audit') {
      await auditSalesOrder(orderId)
    } else {
      await unauditSalesOrder(orderId)
    }
    actionMessage.value = action === 'audit' ? '审核成功。' : '反审核成功。'
    await listPage.value?.reload()
    console.info('[DEBUG-sales-order-actions] 审核动作完成', { action, orderId })
  } catch (error) {
    actionMessage.value = error instanceof Error ? error.message : '操作失败，请稍后重试。'
    console.error('[DEBUG-sales-order-actions] 审核动作失败', { action, orderId, error })
  }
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

async function handleDrawerSaved() {
  await listPage.value?.reload()
}

function closeOutboundDrawer() {
  outboundDrawerOpen.value = false
  sourceOrderId.value = undefined
}
</script>

<template>
  <section class="generated-list-page">
    <DynamicMetaListPage
      ref="listPage"
      title="销售订单"
      description="按销售订单维度查看、筛选和维护订单。"
      table-title="销售订单"
      table-description="销售订单主档列表。"
      loading-message="销售订单加载中"
      error-message="销售订单加载失败"
      :fetch-meta="fetchSalesOrderListMeta"
      :fetch-list="fetchSalesOrderListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <p v-if="actionMessage" class="sales-order-actions__message" role="status">{{ actionMessage }}</p>
    <SalesOrderDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
    <SalesOutboundDrawer :open="outboundDrawerOpen" :source-order-id="sourceOrderId" @close="closeOutboundDrawer" @saved="handleDrawerSaved" />
  </section>
</template>

<style scoped>
.sales-order-actions__message {
  margin: 8px 0 0;
  color: #475569;
}
</style>
