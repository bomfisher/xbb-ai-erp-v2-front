<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchWarehouseForm, saveWarehouse, fetchWarehouseDraftList, loadWarehouseDraft, saveWarehouseDraft, type WarehouseFormData } from './warehouseApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchWarehouseForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveWarehouse(formData as WarehouseFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveWarehouseDraft(formData as WarehouseFormData, draftMeta),
  listDrafts: fetchWarehouseDraftList,
  loadDraft: loadWarehouseDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建仓库"
    update-title="编辑仓库"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
