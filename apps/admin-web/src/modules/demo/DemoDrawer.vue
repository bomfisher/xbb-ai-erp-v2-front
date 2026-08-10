<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../components/form/DynamicMetaFormDrawer.vue'
import type { SaveItemFormData } from '../../components/list/types'
import { fetchDemoDraftList, fetchDemoForm, loadDemoDraft, saveDemo, saveDemoDraft, type DemoFormData } from './demoApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchDemoForm(recordId),
  saveAndSubmit: (formData, idempotentNo) => saveDemo(formData as DemoFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveDemoDraft(formData as DemoFormData, draftMeta),
  listDrafts: fetchDemoDraftList,
  loadDraft: async draftCode => loadDemoDraft(draftCode) as Promise<Partial<SaveItemFormData> & { draftMeta?: Record<string, unknown> }>,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建DEMO"
    update-title="编辑DEMO"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
