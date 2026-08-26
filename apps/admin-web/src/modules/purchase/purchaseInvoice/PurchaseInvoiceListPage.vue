<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PurchaseInvoiceDrawer from './PurchaseInvoiceDrawer.vue'
import {
  auditPurchaseInvoice,
  fetchPurchaseInvoiceListPage,
  fetchPurchaseInvoiceListMeta,
  postPurchaseInvoice,
  redFlushPurchaseInvoice,
  unauditPurchaseInvoice,
  voidPurchaseInvoice,
} from './purchaseInvoiceApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selected = ref<Array<{ id: string | number }>>([])

async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }
  if (selected.value.length !== 1) {
    return
  }
  if (button.actionCode === 'AUDIT' || button.actionCode === 'UNAUDIT') {
    const action = button.actionCode === 'AUDIT' ? auditPurchaseInvoice : unauditPurchaseInvoice
    await action(selected.value[0].id)
    await listPage.value?.reload()
  }
}

function handleSelectionChange(rows: Array<{ id: string | number }>) {
  selected.value = rows
}

async function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
    return
  }

  const action = {
    POST: { label: '过账', execute: postPurchaseInvoice },
    RED_FLUSH: { label: '红冲', execute: redFlushPurchaseInvoice },
    VOID: { label: '作废', execute: voidPurchaseInvoice },
  }[payload.actionCode]
  if (!action) {
    return
  }

  try {
    await ElMessageBox.confirm(`确认${action.label}该采购发票吗？`, `${action.label}确认`, { type: 'warning' })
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
      title="采购发票"
      description="按公共列表规范展示筛选、操作、数据与分页。"
      table-title="采购发票"
      table-description="展示采购发票及其应付款确认状态。"
      loading-message="采购发票加载中"
      error-message="采购发票加载失败"
      :fetch-meta="fetchPurchaseInvoiceListMeta"
      :fetch-list="fetchPurchaseInvoiceListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <PurchaseInvoiceDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
