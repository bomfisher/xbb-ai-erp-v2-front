<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import PurchaseInboundDrawer from './PurchaseInboundDrawer.vue'
import { fetchPurchaseInboundListPage, fetchPurchaseInboundListMeta } from './purchaseInboundApi'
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
      @row-action="handleRowAction"
    />
    <PurchaseInboundDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
