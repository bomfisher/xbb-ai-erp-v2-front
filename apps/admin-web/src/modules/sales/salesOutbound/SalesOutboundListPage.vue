<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import SalesOutboundDrawer from './SalesOutboundDrawer.vue'
import { auditSalesOutbound, fetchSalesOutboundListPage, fetchSalesOutboundListMeta, unauditSalesOutbound } from './salesOutboundApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selectedOutbounds = ref<Array<{ id: string | number }>>([])

async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }

  const selectedOutbound = requireSingleOutbound()
  if (selectedOutbound === undefined) {
    return
  }

  if (button.actionCode === 'AUDIT') {
    await executeAuditAction('audit', selectedOutbound.id)
  }
  if (button.actionCode === 'UNAUDIT') {
    await executeAuditAction('unaudit', selectedOutbound.id)
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selectedOutbounds.value = rows
}

function requireSingleOutbound() {
  if (selectedOutbounds.value.length !== 1) {
    ElMessage.warning('请先且仅选择一条销售出库单。')
    return undefined
  }
  return selectedOutbounds.value[0]
}

async function executeAuditAction(action: 'audit' | 'unaudit', id: string | number) {
  const label = action === 'audit' ? '审核' : '反审核'
  await ElMessageBox.confirm(`确认${label}该销售出库单吗？`, `${label}确认`, { type: 'warning' })
  if (action === 'audit') {
    await auditSalesOutbound(id)
  } else {
    await unauditSalesOutbound(id)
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
      title="销售出库单"
      description="按销售出库单维度查看、筛选和维护出库记录。"
      table-title="销售出库单"
      table-description="销售出库主档列表。"
      loading-message="销售出库单加载中"
      error-message="销售出库单加载失败"
      :fetch-meta="fetchSalesOutboundListMeta"
      :fetch-list="fetchSalesOutboundListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <SalesOutboundDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
