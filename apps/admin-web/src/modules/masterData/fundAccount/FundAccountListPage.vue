<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import FundAccountDrawer from './FundAccountDrawer.vue'
import { fetchFundAccountListPage, fetchFundAccountListMeta } from './fundAccountApi'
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
      title="账户管理"
      description="按公共列表规范展示筛选、操作、数据与分页。"
      table-title="账户管理"
      table-description="管理现金、银行及其他资金账户。"
      loading-message="账户管理加载中"
      error-message="账户管理加载失败"
      :fetch-meta="fetchFundAccountListMeta"
      :fetch-list="fetchFundAccountListPage"
      @top-action="handleHeaderAction"
      @row-action="handleRowAction"
    />
    <FundAccountDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
