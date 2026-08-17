<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message-box/style/css'
import type { BusinessSelectOption, FormLinkageConfig, FormSection, HeaderField, SaveItemFormData } from '../list/types'
import { buildSubmitFormData, normalizeFormData, writeFieldValue } from './formSchema'
import DynamicFormSection from './DynamicFormSection.vue'
import FormDrawerShell from './FormDrawerShell.vue'

export type DynamicFormAdapter = {
  loadForm: (recordId?: string | number) => Promise<{ headList: HeaderField[]; formSections?: FormSection[]; linkageConfig?: FormLinkageConfig; data: Partial<SaveItemFormData> }>
  saveAndSubmit: (formData: SaveItemFormData, idempotentNo: string) => Promise<unknown>
  saveDraft?: (formData: SaveItemFormData, draftMeta: Record<string, unknown>) => Promise<unknown>
  listDrafts?: () => Promise<Array<{ draftCode: string; draftTitle?: string }>>
  loadDraft?: (draftCode: string) => Promise<Partial<SaveItemFormData> & { draftMeta?: Record<string, unknown> }>
  resolveSelectionFill?: (fieldAttr: string, referenceId: string | number) => Promise<{ patch: Record<string, unknown> }>
  resolveFieldClear?: (fieldAttr: string) => Record<string, unknown> | undefined
  getBusinessSelectContext?: (fieldAttr: string, formData: SaveItemFormData) => Record<string, unknown>
  linkageConfig?: FormLinkageConfig
}

async function handleSelection(option: BusinessSelectOption, field: HeaderField, _rowIndex: number) {
  if (!field.selectionFillConfig?.enabled || !props.adapter.resolveSelectionFill) return
  try {
    const result = await props.adapter.resolveSelectionFill(field.attr, option.id)
    Object.entries(result.patch ?? {}).forEach(([attr, value]) => writeFieldValue(formData.value, attr, value))
    applyEmptyWarehouseDefaults()
  } catch {
    return
  }
}

function handleFieldCleared(field: HeaderField) {
  const patch = linkageConfig.value?.clearRules?.find(rule => rule.fieldAttr === field.attr)?.patch
    ?? props.adapter.resolveFieldClear?.(field.attr)
  Object.entries(patch ?? {}).forEach(([attr, value]) => writeFieldValue(formData.value, attr, value))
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
const loadErrorMessage = ref('')
const headList = ref<HeaderField[]>([])
const formSections = ref<FormSection[]>([])
const linkageConfig = ref<FormLinkageConfig | undefined>(undefined)
const formData = ref<SaveItemFormData>(normalizeFormData())
const draftItems = ref<Array<{ draftCode: string; draftTitle?: string }>>([])
const draftListVisible = ref(false)
const draftMeta = ref<Record<string, unknown>>({})
let applyingLinkage = false
const isCreate = computed(() => props.recordId === undefined)
const supportsDraft = computed(() => Boolean(props.adapter.saveDraft && props.adapter.listDrafts && props.adapter.loadDraft))

async function loadForm() {
  loading.value = true
  loadErrorMessage.value = ''
  draftListVisible.value = false
  draftMeta.value = {}
  try {
    const payload = await props.adapter.loadForm(props.recordId)
    headList.value = payload.headList ?? []
    formSections.value = payload.formSections ?? []
    linkageConfig.value = payload.linkageConfig ?? props.adapter.linkageConfig
    formData.value = normalizeFormData(payload.data)
  } catch (error) {
    loadErrorMessage.value = error instanceof Error ? error.message : '表单加载失败'
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  try {
    await props.adapter.saveAndSubmit({ ...buildSubmitFormData(formData.value, headList.value), draftMeta: draftMeta.value }, crypto.randomUUID())
    emit('saved')
    emit('close')
  } catch {
    return
  }
}

async function handleSaveDraft() {
  if (!props.adapter.saveDraft) return
  try {
    await props.adapter.saveDraft(formData.value, draftMeta.value)
  } catch {
    return
  }
}

async function handleViewDrafts() {
  if (!props.adapter.listDrafts) return
  try {
    draftItems.value = await props.adapter.listDrafts()
    draftListVisible.value = true
  } catch {
    return
  }
}

async function handleLoadDraft(draftCode: string) {
  if (!props.adapter.loadDraft) return
  try {
    const draft = await props.adapter.loadDraft(draftCode)
    formData.value = normalizeFormData(draft)
    draftMeta.value = draft.draftMeta ?? {}
    draftListVisible.value = false
  } catch {
    return
  }
}

watch(() => props.open, open => { if (open) void loadForm() }, { immediate: true })

watch(formData, () => {
  if (!applyingLinkage) applyAmountLinkage()
}, { deep: true })

async function handleFieldChanged(field: HeaderField, warehouseId: unknown, previousWarehouseId: unknown) {
  const config = linkageConfig.value?.warehouseSync
  if (!config || field.attr !== config.headerAttr || warehouseId === previousWarehouseId) return
  const items = formData.value[config.tableAttr]
  if (!Array.isArray(items) || items.length === 0) return
  try {
    await ElMessageBox.confirm(config.message, '确认同步', { confirmButtonText: '同步修改', cancelButtonText: '仅修改表头', type: 'warning' })
    items.forEach(item => {
      if (item && typeof item === 'object') (item as Record<string, unknown>)[config.itemAttr] = warehouseId
    })
  } catch {
    return
  }
}

function applyAmountLinkage() {
  const config = linkageConfig.value
  if (!config) return
  applyingLinkage = true
  try {
    const rowConfig = config.rowAmount
    if (rowConfig && Array.isArray(formData.value[rowConfig.tableAttr])) {
      ;(formData.value[rowConfig.tableAttr] as Record<string, unknown>[]).forEach(row => {
        const quantity = Number(row[rowConfig.quantityAttr] ?? 0)
        const unitPrice = Number(row[rowConfig.unitPriceAttr] ?? 0)
        row[rowConfig.amountAttr] = Number.isFinite(quantity * unitPrice) ? Number((quantity * unitPrice).toFixed(2)) : 0
      })
    }
    const aggregate = config.aggregateAmount
    if (aggregate) {
      const rows = formData.value[aggregate.tableAttr]
      const total = Array.isArray(rows) ? rows.reduce((sum, row) => sum + Number((row as Record<string, unknown>)[aggregate.amountAttr] ?? 0), 0) : 0
      writeFieldValue(formData.value, aggregate.targetAttr, Number(total.toFixed(2)))
    }
  } finally {
    applyingLinkage = false
  }
}

function applyEmptyWarehouseDefaults() {
  const config = linkageConfig.value?.warehouseSync
  if (!config || !Array.isArray(formData.value[config.tableAttr])) return
  const headerKey = config.headerAttr.split('.').at(-1) ?? config.headerAttr
  const warehouseId = formData.value.main[headerKey]
  if (warehouseId === null || warehouseId === undefined || warehouseId === '') return
  ;(formData.value[config.tableAttr] as Record<string, unknown>[]).forEach(row => {
    if (row[config.itemAttr] === null || row[config.itemAttr] === undefined || row[config.itemAttr] === '') row[config.itemAttr] = warehouseId
  })
}

function getBusinessSelectContext(fieldAttr: string, currentFormData: SaveItemFormData) {
  const context = linkageConfig.value?.selectionQueryContexts?.find(item => item.fieldAttr === fieldAttr)
  if (!context) return props.adapter.getBusinessSelectContext?.(fieldAttr, currentFormData) ?? {}
  const [section, field] = context.contextAttr.split('.')
  const source = section === 'main' ? currentFormData.main : currentFormData[section]
  return { [context.paramName]: field && source && typeof source === 'object' ? (source as Record<string, unknown>)[field] ?? null : null }
}
</script>

<template>
  <FormDrawerShell :open="open" :title="isCreate ? createTitle : updateTitle" :description="description" :loading="loading" :error-message="loadErrorMessage" @close="emit('close')">
    <div v-if="headList.length" class="dynamic-meta-form-drawer__content">
      <DynamicFormSection :form-sections="formSections" :head-list="headList" :form-data="formData" :get-business-select-context="getBusinessSelectContext" @selected="handleSelection" @cleared="handleFieldCleared" @changed="handleFieldChanged" />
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
.dynamic-meta-form-drawer__content { width: 100%; }
.dynamic-meta-form-drawer__content :deep(.form-grid) { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px 16px; }
.dynamic-meta-form-drawer__content :deep(.dynamic-form__section) { padding: 12px 16px; }
@media (max-width: 720px) { .dynamic-meta-form-drawer__content :deep(.dynamic-form__section) { padding: 12px; } }
</style>
