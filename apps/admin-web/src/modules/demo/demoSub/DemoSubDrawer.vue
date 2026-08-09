<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import DynamicFormSection from '../../../components/form/DynamicFormSection.vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import { normalizeFormData } from '../../../components/form/formSchema'
import type { HeaderField, SaveItemFormData } from '../../../components/list/types'
import { fetchDemoSubForm, saveDemoSub, fetchDemoSubDraftList, loadDemoSubDraft, saveDemoSubDraft } from './demoSubApi'

const props = defineProps<{ open: boolean; recordId?: string | number }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const loading = ref(false)
const errorMessage = ref('')
const headList = ref<HeaderField[]>([])
const formData = ref<SaveItemFormData>(normalizeFormData())
const draftItems = ref<Array<{ draftCode: string; draftTitle?: string }>>([])
const draftListVisible = ref(false)
const draftMeta = ref<{ draftCode?: string; draftTitle?: string }>({})
const isCreate = computed(() => props.recordId === undefined)

async function loadForm() {
  loading.value = true
  errorMessage.value = ''
  try {
    const payload = await fetchDemoSubForm(props.recordId)
    headList.value = payload.headList ?? []
    formData.value = normalizeFormData(payload.data)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'DEMO 下游业务表单加载失败'
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  try {
    await saveDemoSub({ ...formData.value, draftMeta: draftMeta.value }, crypto.randomUUID())
    emit('saved')
    emit('close')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '正式保存失败'
  }
}

async function handleSaveDraft() { await saveDemoSubDraft(formData.value, draftMeta.value); }
async function handleViewDrafts() { draftItems.value = await fetchDemoSubDraftList(); draftListVisible.value = true; }
async function handleLoadDraft(draftCode: string) { const draft = await loadDemoSubDraft(draftCode); formData.value = normalizeFormData(draft); draftMeta.value = draft.draftMeta ?? {}; draftListVisible.value = false; }

watch(() => props.open, open => {
  if (open) {
    void loadForm()
  }
})
</script>

<template>
  <FormDrawerShell
    :open="open"
    :title="isCreate ? '新建DEMO 下游业务' : '编辑DEMO 下游业务'"
    description="请填写基础信息后正式保存；字段规则由后端配置。"
    :loading="loading"
    :error-message="errorMessage"
    @close="emit('close')"
  >
    <div v-if="headList.length" class="demo-sub-drawer__form">
      <DynamicFormSection :head-list="headList" :form-data="formData" />
    </div>
    <template #header-actions>
      <template v-if="isCreate">
        <button class="ghost-btn" data-action="view-drafts" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" type="button" @click="handleSaveDraft">保存草稿</button>
      </template>
      <button class="brand-btn" data-action="save-submit" type="button" @click="handleSave">正式保存</button>
      <div v-if="isCreate && draftListVisible" class="generated-form-draft-list">
        <button
          v-for="item in draftItems"
          :key="item.draftCode"
          :data-draft-code="item.draftCode"
          type="button"
          @click="handleLoadDraft(item.draftCode)"
        >
          {{ item.draftTitle ?? item.draftCode }}
        </button>
      </div>
    </template>
  </FormDrawerShell>
</template>

<style scoped>
.demo-sub-drawer__form {
  width: min(100%, 960px);
  margin: 0 auto;
}

.demo-sub-drawer__form :deep(.form-grid) {
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}

.demo-sub-drawer__form :deep(.dynamic-form__section) {
  padding: 20px;
}

@media (max-width: 720px) {
  .demo-sub-drawer__form :deep(.dynamic-form__section) {
    padding: 16px;
  }
}
</style>
