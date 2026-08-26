<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchPurchaseOrderForm, savePurchaseOrder, fetchPurchaseOrderDraftList, loadPurchaseOrderDraft, savePurchaseOrderDraft, fetchPurchaseOrderItemStock, type PurchaseOrderFormData } from './purchaseOrderApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchPurchaseOrderForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => savePurchaseOrder(formData as PurchaseOrderFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => savePurchaseOrderDraft(formData as PurchaseOrderFormData, draftMeta),
  listDrafts: fetchPurchaseOrderDraftList,
  loadDraft: loadPurchaseOrderDraft,
  resolveItemStock: async (skuId, warehouseId) => (await fetchPurchaseOrderItemStock(skuId, warehouseId)).stockQty,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建采购订单"
    update-title="编辑采购订单"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
