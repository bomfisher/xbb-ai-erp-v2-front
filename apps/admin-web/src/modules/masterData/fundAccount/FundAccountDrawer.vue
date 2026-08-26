<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchFundAccountForm, saveFundAccount, fetchFundAccountDraftList, loadFundAccountDraft, saveFundAccountDraft, type FundAccountFormData } from './fundAccountApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => fetchFundAccountForm(recordId) as any,
  saveAndSubmit: (formData, idempotentNo) => saveFundAccount(formData as FundAccountFormData, idempotentNo),
  saveDraft: (formData, draftMeta) => saveFundAccountDraft(formData as FundAccountFormData, draftMeta),
  listDrafts: fetchFundAccountDraftList,
  loadDraft: loadFundAccountDraft,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建账户管理"
    update-title="编辑账户管理"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
