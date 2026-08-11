<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { fetchDemoSubDraftList, fetchDemoSubForm, loadDemoSubDraft, resolveDemoSubSelectionFill, saveDemoSub, saveDemoSubDraft } from './demoSubApi'

defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: fetchDemoSubForm,
  saveAndSubmit: saveDemoSub,
  saveDraft: saveDemoSubDraft,
  listDrafts: fetchDemoSubDraftList,
  loadDraft: loadDemoSubDraft,
  resolveSelectionFill: resolveDemoSubSelectionFill,
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    create-title="新建DEMO 下游业务"
    update-title="编辑DEMO 下游业务"
    description="表单字段由后端字段元数据驱动。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
