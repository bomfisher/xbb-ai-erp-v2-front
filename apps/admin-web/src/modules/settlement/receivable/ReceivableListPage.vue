<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DynamicMetaListPage from '../../../components/list/DynamicMetaListPage.vue'
import ReceivableDrawer from './ReceivableDrawer.vue'
import {
  auditReceivable,
  fetchReceivableListPage,
  fetchReceivableListMeta,
  redFlushReceivable,
  unauditReceivable,
  voidReceivable,
} from './receivableApi'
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
  if (selected.value.length === 1 && (button.actionCode === 'AUDIT' || button.actionCode === 'UNAUDIT')) { await (button.actionCode === 'AUDIT' ? auditReceivable : unauditReceivable)(selected.value[0].id); auditMenuOpen.value = false; await listPage.value?.reload() }
}
function handleSelectionChange(rows: Array<{ id: string | number }>) { selected.value = rows }

async function handleRowAction(payload: { actionCode: string; row: { id: string | number } }) {
  if (payload.actionCode === 'EDIT') {
    editingId.value = payload.row.id
    drawerOpen.value = true
    return
  }
  if (payload.actionCode === 'VOID' || payload.actionCode === 'RED_FLUSH') {
    const actionName = payload.actionCode === 'VOID' ? '作废' : '红冲'
    await ElMessageBox.confirm(`${actionName}后不可恢复，是否继续？`, `确认${actionName}`)
    await (payload.actionCode === 'VOID' ? voidReceivable : redFlushReceivable)(payload.row.id)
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
      title="应收开放项"
      description="按公共列表规范展示筛选、操作、数据与分页。"
      table-title="应收开放项"
      table-description="展示客户待核销应收开放项。"
      loading-message="应收开放项加载中"
      error-message="应收开放项加载失败"
      :fetch-meta="fetchReceivableListMeta"
      :fetch-list="fetchReceivableListPage"
      @top-action="handleHeaderAction"
      @selection-change="handleSelectionChange"
      @row-action="handleRowAction"
    />
    <ReceivableDrawer :open="drawerOpen" :record-id="editingId" @close="closeDrawer" @saved="handleDrawerSaved" />
  </section>
</template>
