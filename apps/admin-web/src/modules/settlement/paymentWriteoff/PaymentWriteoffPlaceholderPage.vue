<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PaymentWriteoffDrawer from './PaymentWriteoffDrawer.vue'
import {
  fetchPaymentWriteoffListMeta,
  fetchPaymentWriteoffListPage,
  reversePaymentWriteoff,
} from './paymentWriteoffApi'
import type { ListButtonItem } from '../../../components/list/types'

const listPage = ref<InstanceType<typeof DynamicMetaListPage>>()
const drawerOpen = ref(false)

function handleHeaderAction(button: ListButtonItem) {
  if (button.buttonCode === 'ADD' || button.actionCode === 'ADD') {
    drawerOpen.value = true
  }
}

async function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode !== 'REVERSE') {
    return
  }
  await ElMessageBox.confirm('冲销核销只恢复单据余额，不会自动生成退款或付款资金单。是否继续？', '确认冲销核销')
  await reversePaymentWriteoff(payload.row.id)
  ElMessage.success('核销已冲销')
  await listPage.value?.reload()
}
</script>

<template>
  <DynamicMetaListPage
    ref="listPage"
    title="供应商付款核销"
    description="预付款与应付款开放项的核销明细。"
    table-title="供应商付款核销"
    table-description="展示预付款核销明细。"
    loading-message="供应商付款核销加载中"
    error-message="供应商付款核销加载失败"
    :fetch-meta="fetchPaymentWriteoffListMeta"
    :fetch-list="fetchPaymentWriteoffListPage"
    @top-action="handleHeaderAction"
    @row-action="handleRowAction"
  />
  <PaymentWriteoffDrawer :open="drawerOpen" @close="drawerOpen = false" @saved="listPage?.reload()" />
</template>
