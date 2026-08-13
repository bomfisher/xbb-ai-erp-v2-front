<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchProductSpuForm, saveProductSpu, fetchProductSpuDraftList, loadProductSpuDraft, saveProductSpuDraft, type ProductSpuFormData } from './productSpuApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchProductSpuForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveProductSpu(formData as ProductSpuFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveProductSpuDraft(formData as ProductSpuFormData, draftMeta),
  listDrafts: fetchProductSpuDraftList,
  loadDraft: loadProductSpuDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建产品SPU"
    update-title="编辑产品SPU"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
