<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PurchaseInboundDrawer from './PurchaseInboundDrawer.vue'
import { auditPurchaseInbound, fetchPurchaseInboundListPage, fetchPurchaseInboundListMeta, unauditPurchaseInbound } from './purchaseInboundApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selectedInbounds = ref<Array<{ id: string | number }>>([])

async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }

  const selectedInbound = requireSingleInbound()
  if (selectedInbound === undefined) {
    return
  }
  if (button.actionCode === 'AUDIT') {
    await executeAuditAction('audit', selectedInbound.id)
  }
  if (button.actionCode === 'UNAUDIT') {
    await executeAuditAction('unaudit', selectedInbound.id)
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selectedInbounds.value = rows
}

function requireSingleInbound() {
  if (selectedInbounds.value.length !== 1) {
    ElMessage.warning('请先且仅选择一条采购入库单。')
    return undefined
  }
  return selectedInbounds.value[0]
}

async function executeAuditAction(action: 'audit' | 'unaudit', id: string | number) {
  const label = action === 'audit' ? '审核并确认入库' : '反审核'
  await ElMessageBox.confirm(`确认${label}该采购入库单吗？`, `${label}确认`, { type: 'warning' })
  if (action === 'audit') {
    await auditPurchaseInbound(id)
  } else {
    await unauditPurchaseInbound(id)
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

async function handleDrawerSaved() {
  await listPage.value?.reload()
}
</script>

<template>
  <section class="generated-list-page">
    <DynamicMetaListPage
      ref="listPage"
      title="采购入库单"
      description="按公共列表规范管理采购入库单。"
      table-title="采购入库列表"
      table-description="按采购入库主档维度展示列表信息。"
      loading-message="采购入库单加载中"
      error-message="采购入库单加载失败"
      :fetch-meta="fetchPurchaseInboundListMeta"
      :fetch-list="fetchPurchaseInboundListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <PurchaseInboundDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
