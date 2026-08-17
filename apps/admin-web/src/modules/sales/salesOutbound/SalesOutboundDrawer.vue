<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchSalesOutboundForm, saveSalesOutbound, fetchSalesOutboundDraftList, loadSalesOutboundDraft, saveSalesOutboundDraft, type SalesOutboundFormData } from './salesOutboundApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchSalesOutboundForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveSalesOutbound(formData as SalesOutboundFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveSalesOutboundDraft(formData as SalesOutboundFormData, draftMeta),
  listDrafts: fetchSalesOutboundDraftList,
  loadDraft: loadSalesOutboundDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建销售出库单"
    update-title="编辑销售出库单"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
