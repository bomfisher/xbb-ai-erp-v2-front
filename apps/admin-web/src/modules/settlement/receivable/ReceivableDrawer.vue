<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchReceivableForm, saveReceivable, fetchReceivableDraftList, loadReceivableDraft, resolveReceivableSelectionFill, saveReceivableDraft, type ReceivableFormData } from './receivableApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchReceivableForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveReceivable(formData as ReceivableFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveReceivableDraft(formData as ReceivableFormData, draftMeta),
  listDrafts: fetchReceivableDraftList,
  loadDraft: loadReceivableDraft,
  resolveSelectionFill: resolveReceivableSelectionFill,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建应收开放项"
    update-title="编辑应收开放项"
    description="表单分区与字段由后端 formSections + headList 驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
