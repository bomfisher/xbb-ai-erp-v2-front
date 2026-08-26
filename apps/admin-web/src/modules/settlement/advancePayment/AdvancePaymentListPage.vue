<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PaymentDrawer from '../payment/PaymentDrawer.vue'
import { auditAdvancePayment, fetchAdvancePaymentListPage, fetchAdvancePaymentListMeta, unauditAdvancePayment } from '../payment/paymentApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const selected = ref<Array<{ id: string | number }>>([])
const auditMenuOpen = ref(false)
async function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
    return
  }
  if (selected.value.length === 1 && (button.actionCode === 'AUDIT' || button.actionCode === 'UNAUDIT')) { await (button.actionCode === 'AUDIT' ? auditAdvancePayment : unauditAdvancePayment)(selected.value[0].id); auditMenuOpen.value = false; await listPage.value?.reload() }
}
function handleSelectionChange(rows: Array<{ id: string | number }>) { selected.value = rows }

function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
  }
}
async function handleDrawerSaved() { await listPage.value?.reload() }
</script>

<template>
  <section class="generated-list-page">
    <DynamicMetaListPage
      ref="listPage"
      title="预付款"
      description="展示供应商预付款。"
      table-title="预付款"
      table-description="展示供应商预付款及未核销余额。"
      loading-message="预付款加载中"
      error-message="预付款加载失败"
      :fetch-meta="fetchAdvancePaymentListMeta"
      :fetch-list="fetchAdvancePaymentListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <PaymentDrawer :open="drawerOpen" :record-id="editingId" :advance="true" @close="drawerOpen = false" @saved="handleDrawerSaved" />
  </section>
</template>
