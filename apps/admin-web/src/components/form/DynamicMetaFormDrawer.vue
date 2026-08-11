<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import { buildSubmitFormData, normalizeFormData, writeFieldValue } from './formSchema'
import DynamicFormSection from './DynamicFormSection.vue'
import FormDrawerShell from './FormDrawerShell.vue'

export type DynamicFormAdapter = {
  loadForm: (recordId?: string | number) => Promise<{ headList: HeaderField[]; data: Partial<SaveItemFormData> }>
  saveAndSubmit: (formData: SaveItemFormData, idempotentNo: string) => Promise<unknown>
  saveDraft?: (formData: SaveItemFormData, draftMeta: Record<string, unknown>) => Promise<unknown>
  listDrafts?: () => Promise<Array<{ draftCode: string; draftTitle?: string }>>
  loadDraft?: (draftCode: string) => Promise<Partial<SaveItemFormData> & { draftMeta?: Record<string, unknown> }>
  resolveSelectionFill?: (fieldAttr: string, referenceId: string | number) => Promise<{ patch: Record<string, unknown> }>
}

async function handleSelection(option: BusinessSelectOption, field: HeaderField, _rowIndex: number) {
  if (!field.selectionFillConfig?.enabled || !props.adapter.resolveSelectionFill) return
  try {
    const result = await props.adapter.resolveSelectionFill(field.attr, option.id)
    Object.entries(result.patch ?? {}).forEach(([attr, value]) => writeFieldValue(formData.value, attr, value))
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '选择数据回填失败'
  }
}

const props = defineProps<{
  open: boolean
  recordId?: string | number
  createTitle: string
  updateTitle: string
  description: string
  adapter: DynamicFormAdapter
}>()

const emit = defineEmits<{ close: []; saved: [] }>()
const loading = ref(false)
const errorMessage = ref('')
const headList = ref<HeaderField[]>([])
const formData = ref<SaveItemFormData>(normalizeFormData())
const draftItems = ref<Array<{ draftCode: string; draftTitle?: string }>>([])
const draftListVisible = ref(false)
const draftMeta = ref<Record<string, unknown>>({})
const isCreate = computed(() => props.recordId === undefined)
const supportsDraft = computed(() => Boolean(props.adapter.saveDraft && props.adapter.listDrafts && props.adapter.loadDraft))

async function loadForm() {
  loading.value = true
  errorMessage.value = ''
  draftListVisible.value = false
  draftMeta.value = {}
  try {
    const payload = await props.adapter.loadForm(props.recordId)
    headList.value = payload.headList ?? []
    formData.value = normalizeFormData(payload.data)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '表单加载失败'
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  try {
    await props.adapter.saveAndSubmit({ ...buildSubmitFormData(formData.value, headList.value), draftMeta: draftMeta.value }, crypto.randomUUID())
    emit('saved')
    emit('close')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '正式保存失败'
  }
}

async function handleSaveDraft() {
  if (!props.adapter.saveDraft) return
  try {
    await props.adapter.saveDraft(formData.value, draftMeta.value)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '草稿保存失败'
  }
}

async function handleViewDrafts() {
  if (!props.adapter.listDrafts) return
  try {
    draftItems.value = await props.adapter.listDrafts()
    draftListVisible.value = true
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '草稿列表加载失败'
  }
}

async function handleLoadDraft(draftCode: string) {
  if (!props.adapter.loadDraft) return
  try {
    const draft = await props.adapter.loadDraft(draftCode)
    formData.value = normalizeFormData(draft)
    draftMeta.value = draft.draftMeta ?? {}
    draftListVisible.value = false
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '草稿加载失败'
  }
}

watch(() => props.open, open => { if (open) void loadForm() }, { immediate: true })
</script>

<template>
  <FormDrawerShell :open="open" :title="isCreate ? createTitle : updateTitle" :description="description" :loading="loading" :error-message="errorMessage" @close="emit('close')">
    <div v-if="headList.length" class="dynamic-meta-form-drawer__content">
      <DynamicFormSection :head-list="headList" :form-data="formData" @selected="handleSelection" />
    </div>
    <template #header-actions>
      <template v-if="isCreate && supportsDraft">
        <button class="ghost-btn" data-action="view-drafts" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" type="button" @click="handleSaveDraft">保存草稿</button>
      </template>
      <button class="brand-btn" data-action="save-submit" type="button" @click="handleSave">正式保存</button>
      <div v-if="isCreate && draftListVisible" class="generated-form-draft-list">
        <button v-for="item in draftItems" :key="item.draftCode" :data-draft-code="item.draftCode" type="button" @click="handleLoadDraft(item.draftCode)">{{ item.draftTitle ?? item.draftCode }}</button>
      </div>
    </template>
  </FormDrawerShell>
</template>

<style scoped>
.dynamic-meta-form-drawer__content { width: min(100%, 960px); margin: 0 auto; }
.dynamic-meta-form-drawer__content :deep(.form-grid) { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
.dynamic-meta-form-drawer__content :deep(.dynamic-form__section) { padding: 20px; }
@media (max-width: 720px) { .dynamic-meta-form-drawer__content :deep(.dynamic-form__section) { padding: 16px; } }
</style>
