<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchAdvanceReceiptForm, saveAdvanceReceipt, fetchAdvanceReceiptDraftList, loadAdvanceReceiptDraft, saveAdvanceReceiptDraft, type AdvanceReceiptFormData } from './advanceReceiptApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchAdvanceReceiptForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveAdvanceReceipt(formData as AdvanceReceiptFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveAdvanceReceiptDraft(formData as AdvanceReceiptFormData, draftMeta),
  listDrafts: fetchAdvanceReceiptDraftList,
  loadDraft: loadAdvanceReceiptDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建预收款"
    update-title="编辑预收款"
    description="表单分区与字段由后端 formSections + headList 驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
