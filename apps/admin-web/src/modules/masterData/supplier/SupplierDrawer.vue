<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchSupplierForm, saveSupplier, fetchSupplierDraftList, loadSupplierDraft, saveSupplierDraft, type SupplierFormData } from './supplierApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchSupplierForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveSupplier(formData as SupplierFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveSupplierDraft(formData as SupplierFormData, draftMeta),
  listDrafts: fetchSupplierDraftList,
  loadDraft: loadSupplierDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建供应商"
    update-title="编辑供应商"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
