<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import SalesOrderDrawer from './SalesOrderDrawer.vue'
import { fetchSalesOrderListPage, fetchSalesOrderListMeta } from './salesOrderApi'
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
      title="销售订单"
      description="按销售订单维度查看、筛选和维护订单。"
      table-title="销售订单"
      table-description="销售订单主档列表。"
      loading-message="销售订单加载中"
      error-message="销售订单加载失败"
      :fetch-meta="fetchSalesOrderListMeta"
      :fetch-list="fetchSalesOrderListPage"
      @top-action="handleHeaderAction"
      @row-action="handleRowAction"
    />
    <SalesOrderDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
