<script setup lang="ts">
import { ref } from 'vue'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import type { ListButtonItem } from '../../../components/list/types'
import DemoSubDrawer from './DemoSubDrawer.vue'
import { fetchDemoSubListPage, fetchDemoSubListMeta } from './demoSubApi'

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
    title="DEMO 下游业务"
    description="按后端字段元数据展示 DEMO 下游业务。"
    table-title="DEMO 下游业务列表"
    table-description="按下游业务主档展示列表信息。"
    loading-message="DEMO 下游业务加载中"
    error-message="DEMO 下游业务加载失败"
    use-source-field-type
    :fetch-meta="fetchDemoSubListMeta"
    :fetch-list="fetchDemoSubListPage"
    @top-action="handleTopAction"
    @row-action="handleRowAction"
  />
  <DemoSubDrawer :open="drawerOpen" :record-id="editingId" @close="drawerOpen = false" @saved="refreshAfterSaved" />
</template>
