<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchReceiptForm, saveReceipt, fetchReceiptDraftList, loadReceiptDraft, saveReceiptDraft, type ReceiptFormData } from './receiptApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchReceiptForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveReceipt(formData as ReceiptFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveReceiptDraft(formData as ReceiptFormData, draftMeta),
  listDrafts: fetchReceiptDraftList,
  loadDraft: loadReceiptDraft,
  getBusinessSelectContext: (fieldAttr, formData) => {
    if (fieldAttr !== 'receivableId') return {}
    return { customerId: formData.main.customerId ?? null }
  },
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建客户收款"
    update-title="编辑客户收款"
    description="普通收款需选择并分配应收款；预收款可暂不核销。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
