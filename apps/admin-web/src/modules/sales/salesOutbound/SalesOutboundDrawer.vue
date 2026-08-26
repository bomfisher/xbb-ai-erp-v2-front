<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchSalesOutboundForm, saveSalesOutbound, fetchSalesOutboundDraftList, loadSalesOutboundDraft, saveSalesOutboundDraft, resolveSalesOutboundSelectionFill, fetchSalesOutboundItemStock, type SalesOutboundFormData } from './salesOutboundApi'

const props = defineProps<{
  open: boolean
  recordId?: string | number
  sourceOrderId?: string | number
}>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchSalesOutboundForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveSalesOutbound(formData as SalesOutboundFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveSalesOutboundDraft(formData as SalesOutboundFormData, draftMeta),
  listDrafts: fetchSalesOutboundDraftList,
  loadDraft: loadSalesOutboundDraft,
  resolveSelectionFill: resolveSalesOutboundSelectionFill,
  resolveItemStock: async (skuId, warehouseId) => (await fetchSalesOutboundItemStock(skuId, warehouseId)).stockQty,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    :initial-selection="props.sourceOrderId === undefined ? undefined : { fieldAttr: 'main.salesOrderId', referenceId: props.sourceOrderId }"
    :readonly-field-attrs="props.sourceOrderId === undefined ? [] : ['main.salesOrderId', 'main.customerId']"
    create-title="新建销售出库单"
    update-title="编辑销售出库单"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
