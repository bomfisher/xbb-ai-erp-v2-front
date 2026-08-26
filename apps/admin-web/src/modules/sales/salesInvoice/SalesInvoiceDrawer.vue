<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchSalesInvoiceForm, saveSalesInvoice, fetchSalesInvoiceDraftList, loadSalesInvoiceDraft, saveSalesInvoiceDraft, fetchSalesInvoiceSourceDocuments, previewSalesInvoiceSource, type SalesInvoiceFormData } from './salesInvoiceApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchSalesInvoiceForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveSalesInvoice(formData as SalesInvoiceFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveSalesInvoiceDraft(formData as SalesInvoiceFormData, draftMeta),
  listDrafts: fetchSalesInvoiceDraftList,
  loadDraft: loadSalesInvoiceDraft,
  invoiceSourceApi: {
    listDocuments: fetchSalesInvoiceSourceDocuments,
    previewDocument: previewSalesInvoiceSource,
    counterparty: 'customer',
    sourceOptions: [
      { label: '销售出库', value: 'SALES_OUTBOUND' },
      { label: '销售订单', value: 'SALES_ORDER' },
    ],
  },
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建销售发票"
    update-title="编辑销售发票"
    description="表单分区与字段由后端 formSections + headList 驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
