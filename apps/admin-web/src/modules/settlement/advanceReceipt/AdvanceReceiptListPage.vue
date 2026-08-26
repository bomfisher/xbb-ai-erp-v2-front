<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import AdvanceReceiptDrawer from './AdvanceReceiptDrawer.vue'
import { auditAdvanceReceipt, fetchAdvanceReceiptListPage, fetchAdvanceReceiptListMeta, unauditAdvanceReceipt } from './advanceReceiptApi'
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
  if (selected.value.length === 1 && (button.actionCode === 'AUDIT' || button.actionCode === 'UNAUDIT')) { await (button.actionCode === 'AUDIT' ? auditAdvanceReceipt : unauditAdvanceReceipt)(selected.value[0].id); auditMenuOpen.value = false; await listPage.value?.reload() }
}
function handleSelectionChange(rows: Array<{ id: string | number }>) { selected.value = rows }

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
      title="预收款"
      description="按公共列表规范展示筛选、操作、数据与分页。"
      table-title="预收款"
      table-description="展示客户预收款。"
      loading-message="预收款加载中"
      error-message="预收款加载失败"
      :fetch-meta="fetchAdvanceReceiptListMeta"
      :fetch-list="fetchAdvanceReceiptListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <AdvanceReceiptDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
