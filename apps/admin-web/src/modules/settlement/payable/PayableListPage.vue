<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PayableDrawer from './PayableDrawer.vue'
import { fetchPayableListPage, fetchPayableListMeta, redFlushPayable, voidPayable } from './payableApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    editingId.value = undefined
    drawerOpen.value = true
  }
}

async function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
    return
  }
  if (payload.actionCode === 'VOID' || payload.actionCode === 'RED_FLUSH') {
    const actionName = payload.actionCode === 'VOID' ? '作废' : '红冲'
    await ElMessageBox.confirm(`${actionName}后不可恢复，是否继续？`, `确认${actionName}`)
    await (payload.actionCode === 'VOID' ? voidPayable : redFlushPayable)(payload.row.id)
    ElMessage.success(`${actionName}成功`)
    await listPage.value?.reload()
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
      title="应付款"
      description="按公共列表规范展示筛选、操作、数据与分页。"
      table-title="应付款"
      table-description="展示采购发票过账确认的供应商应付开放项。"
      loading-message="应付款加载中"
      error-message="应付款加载失败"
      :fetch-meta="fetchPayableListMeta"
      :fetch-list="fetchPayableListPage"
      @top-action="handleHeaderAction"
      @row-action="handleRowAction"
    />
    <PayableDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
