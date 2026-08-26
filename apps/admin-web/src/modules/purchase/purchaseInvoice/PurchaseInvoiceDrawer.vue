<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchPurchaseInvoiceForm, savePurchaseInvoice, fetchPurchaseInvoiceDraftList, loadPurchaseInvoiceDraft, savePurchaseInvoiceDraft, fetchPurchaseInvoiceSourceDocuments, previewPurchaseInvoiceSource, type PurchaseInvoiceFormData } from './purchaseInvoiceApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchPurchaseInvoiceForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => savePurchaseInvoice(formData as PurchaseInvoiceFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => savePurchaseInvoiceDraft(formData as PurchaseInvoiceFormData, draftMeta),
  listDrafts: fetchPurchaseInvoiceDraftList,
  loadDraft: loadPurchaseInvoiceDraft,
  invoiceSourceApi: {
    listDocuments: fetchPurchaseInvoiceSourceDocuments,
    previewDocument: previewPurchaseInvoiceSource,
    counterparty: 'supplier',
    sourceOptions: [
      { label: '采购入库', value: 'PURCHASE_INBOUND' },
      { label: '采购订单', value: 'PURCHASE_ORDER' },
      { label: '手工录入', value: 'MANUAL' },
    ],
  },
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建采购发票"
    update-title="编辑采购发票"
    description="表单分区与字段由后端 formSections + headList 驱动；采购发票支持采购入库、采购订单或手工录入来源。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
