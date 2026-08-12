<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchCustomerForm, saveCustomer, fetchCustomerDraftList, loadCustomerDraft, saveCustomerDraft, type CustomerFormData } from './customerApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchCustomerForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveCustomer(formData as CustomerFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveCustomerDraft(formData as CustomerFormData, draftMeta),
  listDrafts: fetchCustomerDraftList,
  loadDraft: loadCustomerDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建客户"
    update-title="编辑客户"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
