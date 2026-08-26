<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchPayableForm, resolvePayableSelectionFill, savePayable, type PayableFormData } from './payableApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchPayableForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => savePayable(formData as PayableFormData, idempotentNo),
  resolveSelectionFill: resolvePayableSelectionFill,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建应付款"
    update-title="编辑应付款"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
