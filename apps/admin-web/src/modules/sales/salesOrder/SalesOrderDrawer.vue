<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchSalesOrderForm, saveSalesOrder, fetchSalesOrderDraftList, loadSalesOrderDraft, saveSalesOrderDraft, resolveSalesOrderSelectionFill, fetchSalesOrderItemStock, type SalesOrderFormData } from './salesOrderApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchSalesOrderForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveSalesOrder(formData as SalesOrderFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveSalesOrderDraft(formData as SalesOrderFormData, draftMeta),
  listDrafts: fetchSalesOrderDraftList,
  loadDraft: loadSalesOrderDraft,
  resolveSelectionFill: resolveSalesOrderSelectionFill,
  resolveItemStock: async (skuId, warehouseId) => (await fetchSalesOrderItemStock(skuId, warehouseId)).stockQty,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建销售订单"
    update-title="编辑销售订单"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
