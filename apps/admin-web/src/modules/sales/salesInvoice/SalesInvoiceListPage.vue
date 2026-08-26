<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import SalesInvoiceDrawer from './SalesInvoiceDrawer.vue'
import {
  fetchSalesInvoiceListPage,
  fetchSalesInvoiceListMeta,
  auditSalesInvoice,
  postSalesInvoice,
  redFlushSalesInvoice,
  unauditSalesInvoice,
  voidSalesInvoice,
} from './salesInvoiceApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selectedInvoices = ref<Array<{ id: string | number }>>([])
const actionMessage = ref('')

async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }

  const selectedInvoice = requireSingleInvoice()
  if (!selectedInvoice) {
    return
  }
  if (button.actionCode === 'AUDIT') {
    await executeAuditAction('audit', selectedInvoice.id)
  }
  if (button.actionCode === 'UNAUDIT') {
    await executeAuditAction('unaudit', selectedInvoice.id)
  }
  if (button.actionCode === 'POST') {
    await executeInvoiceAction('过账', postSalesInvoice, selectedInvoice.id)
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selectedInvoices.value = rows
  actionMessage.value = ''
}

function requireSingleInvoice() {
  if (selectedInvoices.value.length !== 1) {
    actionMessage.value = '请先且仅选择一条销售发票。'
    return undefined
  }
  return selectedInvoices.value[0]
}

async function executeAuditAction(action: 'audit' | 'unaudit', id: string | number) {
  const label = action === 'audit' ? '审核' : '反审核'
  try {
    await ElMessageBox.confirm(`确认${label}该销售发票吗？`, `${label}确认`, { type: 'warning' })
    if (action === 'audit') {
      await auditSalesInvoice(id)
    } else {
      await unauditSalesInvoice(id)
    }
    actionMessage.value = `${label}成功。`
    await listPage.value?.reload()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    actionMessage.value = error instanceof Error ? error.message : `${label}失败，请稍后重试。`
  }
}

async function executeInvoiceAction(label: string, execute: (id: string | number) => Promise<unknown>, id: string | number) {
  try {
    await ElMessageBox.confirm(`确认${label}该销售发票吗？`, `${label}确认`, { type: 'warning' })
    await execute(id)
    actionMessage.value = `${label}成功。`
    await listPage.value?.reload()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    actionMessage.value = error instanceof Error ? error.message : `${label}失败，请稍后重试。`
  }
}

async function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
    return
  }

  const action = {
    POST: { label: '过账', execute: postSalesInvoice },
    RED_FLUSH: { label: '红冲', execute: redFlushSalesInvoice },
    VOID: { label: '作废', execute: voidSalesInvoice },
  }[payload.actionCode]
  if (!action) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认${action.label}该销售发票吗？`, `${action.label}确认`, { type: 'warning' })
    await action.execute(payload.row.id)
    ElMessage.success(`${action.label}成功。`)
    await listPage.value?.reload()
  } catch (error) {
    if (error === 'cancel' || error === 'close') {
      return
    }
    ElMessage.error(error instanceof Error ? error.message : `${action.label}失败，请稍后重试。`)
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
      title="销售发票"
      description="按销售发票维度查看、筛选和维护应收确认单据。"
      table-title="销售发票"
      table-description="销售发票主档列表。"
      loading-message="销售发票加载中"
      error-message="销售发票加载失败"
      :fetch-meta="fetchSalesInvoiceListMeta"
      :fetch-list="fetchSalesInvoiceListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <p v-if="actionMessage" class="sales-invoice-actions__message" role="status">{{ actionMessage }}</p>
    <SalesInvoiceDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>

<style scoped>
.sales-invoice-actions__message {
  margin: 8px 0 0;
  color: #475569;
}
</style>
