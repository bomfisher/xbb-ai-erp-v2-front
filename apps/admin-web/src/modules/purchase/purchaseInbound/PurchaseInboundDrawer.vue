<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchPurchaseInboundForm, savePurchaseInbound, fetchPurchaseInboundDraftList, loadPurchaseInboundDraft, resolvePurchaseInboundSelectionFill, savePurchaseInboundDraft, type PurchaseInboundFormData } from './purchaseInboundApi'

const props = defineProps<{
  open: boolean
  recordId?: string | number
  sourceOrderId?: string | number
}>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchPurchaseInboundForm(recordId) as any,
  resolveSelectionFill: resolvePurchaseInboundSelectionFill,
  saveAndSubmit: (formData, idempotentNo) => savePurchaseInbound(formData as PurchaseInboundFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => savePurchaseInboundDraft(formData as PurchaseInboundFormData, draftMeta),
  listDrafts: fetchPurchaseInboundDraftList,
  loadDraft: loadPurchaseInboundDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    :initial-selection="props.sourceOrderId === undefined ? undefined : { fieldAttr: 'main.purchaseOrderId', referenceId: props.sourceOrderId }"
    :readonly-field-attrs="props.sourceOrderId === undefined ? [] : ['main.purchaseOrderId', 'main.supplierId']"
    create-title="新建采购入库单"
    update-title="编辑采购入库单"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
