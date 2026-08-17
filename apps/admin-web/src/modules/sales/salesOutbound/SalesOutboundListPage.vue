<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import SalesOutboundDrawer from './SalesOutboundDrawer.vue'
import { fetchSalesOutboundListPage, fetchSalesOutboundListMeta } from './salesOutboundApi'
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
      title="销售出库单"
      description="按销售出库单维度查看、筛选和维护出库记录。"
      table-title="销售出库单"
      table-description="销售出库主档列表。"
      loading-message="销售出库单加载中"
      error-message="销售出库单加载失败"
      :fetch-meta="fetchSalesOutboundListMeta"
      :fetch-list="fetchSalesOutboundListPage"
      @top-action="handleHeaderAction"
      @row-action="handleRowAction"
    />
    <SalesOutboundDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
