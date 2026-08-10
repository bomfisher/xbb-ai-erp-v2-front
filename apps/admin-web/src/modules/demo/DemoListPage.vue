<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../components/list/DynamicMetaListPage.vue'
import type { ListButtonItem } from '../../components/list/types'
import DemoDrawer from './DemoDrawer.vue'
import { fetchDemoListPage, fetchDemoListMeta } from './demoApi'

const drawerOpen = ref(false)
const editingId = ref<string | number | undefined>()
const listPage = ref<InstanceType<typeof DynamicMetaListPage> | null>(null)

function handleTopAction(button: ListButtonItem) {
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

function refreshAfterSaved() {
  listPage.value?.reload()
}
</script>

<template>
  <DynamicMetaListPage
    ref="listPage"
    title="DEMO"
    description="按后端字段元数据管理 DEMO 主档。"
    table-title="DEMO 列表"
    table-description="按 DEMO 主档展示列表数据。"
    loading-message="DEMO加载中"
    error-message="DEMO加载失败"
    use-source-field-type
    :fetch-meta="fetchDemoListMeta"
    :fetch-list="fetchDemoListPage"
    @top-action="handleTopAction"
    @row-action="handleRowAction"
  />
  <DemoDrawer :open="drawerOpen" :record-id="editingId" @close="drawerOpen = false" @saved="refreshAfterSaved" />
</template>
