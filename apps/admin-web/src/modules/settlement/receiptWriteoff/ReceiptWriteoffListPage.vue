<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import ReceiptWriteoffDrawer from './ReceiptWriteoffDrawer.vue'
import { fetchReceiptWriteoffListPage, fetchReceiptWriteoffListMeta, reverseReceiptWriteoff } from './receiptWriteoffApi'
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
  if (payload.actionCode === 'REVERSE') {
    await ElMessageBox.confirm('冲销核销只恢复单据余额，不会自动生成退款或收款资金单。是否继续？', '确认冲销核销')
    await reverseReceiptWriteoff(payload.row.id)
    ElMessage.success('核销已冲销')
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
      title="客户收款核销"
      description="预收款与应收开放项的核销明细。"
      table-title="客户收款核销"
      table-description="展示预收款核销明细。"
      loading-message="客户收款核销加载中"
      error-message="客户收款核销加载失败"
      :fetch-meta="fetchReceiptWriteoffListMeta"
      :fetch-list="fetchReceiptWriteoffListPage"
      @top-action="handleHeaderAction"
      @row-action="handleRowAction"
    />
    <ReceiptWriteoffDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
