<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { SaveItemFormData } from '../../../components/list/types'

type SourceDocument = {
  id: string | number
  documentNo: string
  customerId?: string | number
  supplierId?: string | number
}

type SourceLine = Record<string, unknown>

type SourceEntry = {
  sourceId: string | number
  sourceType: string
}

const props = defineProps<{
  formData: SaveItemFormData
  disabled: boolean
  listDocuments: (sourceType: string, counterpartyId?: string | number) => Promise<SourceDocument[]>
  previewDocument: (sourceType: string, sourceId: string | number) => Promise<{
    customerId?: string | number
    supplierId?: string | number
    lines: SourceLine[]
  }>
  sourceOptions?: Array<{ label: string; value: string }>
  counterparty: 'customer' | 'supplier'
}>()

const sourceType = ref(initialSourceType())
const documents = ref<SourceDocument[]>([])
const pendingSourceId = ref<string | number | undefined>()
const loadingDocuments = ref(false)
const applyingSource = ref(false)
const errorMessage = ref('')

const lines = computed<SourceLine[]>(() => {
  const value = props.formData.lines
  return Array.isArray(value) ? value as SourceLine[] : []
})

const selectedDocuments = computed<SourceEntry[]>(() => {
  const sourceMap = new Map<string, SourceEntry>()
  lines.value.forEach(line => {
    const sourceId = line.sourceId as string | number | undefined
    const lineSourceType = line.sourceType as string | undefined
    if (sourceId == null || !lineSourceType) return
    const entry = { sourceId, sourceType: lineSourceType }
    sourceMap.set(sourceKey(entry.sourceType, entry.sourceId), entry)
  })
  const selection = props.formData.sourceSelection as Record<string, unknown> | undefined
  if (selection?.sourceId != null && typeof selection.sourceType === 'string') {
    const entry = { sourceId: selection.sourceId as string | number, sourceType: selection.sourceType }
    sourceMap.set(sourceKey(entry.sourceType, entry.sourceId), entry)
  }
  return [...sourceMap.values()]
})

const availableDocuments = computed(() => documents.value.filter(document => {
  return !selectedDocuments.value.some(selected => sameId(selected.sourceId, document.id))
}))

const sourceTypeLocked = computed(() => selectedDocuments.value.length > 0)

function initialSourceType() {
  const selection = props.formData.sourceSelection as Record<string, unknown> | undefined
  if (typeof selection?.sourceType === 'string') return selection.sourceType
  const existingLines = props.formData.lines
  if (!Array.isArray(existingLines)) return props.sourceOptions?.[0]?.value ?? 'MANUAL'
  const sourcedLine = existingLines.find(line => {
    const source = line as SourceLine
    return source.sourceId != null && typeof source.sourceType === 'string'
  }) as SourceLine | undefined
  return typeof sourcedLine?.sourceType === 'string'
    ? sourcedLine.sourceType
    : (props.sourceOptions?.[0]?.value ?? 'MANUAL')
}

function sourceKey(type: string, id: string | number) {
  return `${type}:${String(id)}`
}

function sameId(left: string | number, right: string | number) {
  return String(left) === String(right)
}

function documentLabel(entry: SourceEntry) {
  return documents.value.find(document => sameId(document.id, entry.sourceId))?.documentNo
    ?? `来源单据 #${entry.sourceId}`
}

function sourceTypeLabel(type: string) {
  if (type === 'SALES_ORDER') return '销售订单'
  if (type === 'SALES_OUTBOUND') return '销售出库'
  if (type === 'PURCHASE_INBOUND') return '采购入库'
  if (type === 'PURCHASE_ORDER') return '采购订单'
  if (type === 'MANUAL') return '手工录入'
  return type
}

function updateSourceType(nextSourceType: string) {
  sourceType.value = nextSourceType
  if (nextSourceType === 'MANUAL') {
    props.formData.sourceSelection = { sourceType: 'MANUAL', manualReason: '' }
  }
}

async function loadDocuments() {
  if (sourceType.value === 'MANUAL') {
    documents.value = []
    return
  }
  loadingDocuments.value = true
  errorMessage.value = ''
  try {
    documents.value = await props.listDocuments(
      sourceType.value,
      props.formData.main[props.counterparty === 'supplier' ? 'supplierId' : 'customerId'] as string | number | undefined,
    )
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '来源单据加载失败，请重试。'
  } finally {
    loadingDocuments.value = false
  }
}

async function selectSource(sourceId: string | number | undefined) {
  pendingSourceId.value = undefined
  if (sourceId == null || applyingSource.value) return

  applyingSource.value = true
  errorMessage.value = ''
  try {
    const preview = await props.previewDocument(sourceType.value, sourceId)
    const currentCounterpartyId = props.formData.main[props.counterparty === 'supplier' ? 'supplierId' : 'customerId'] as string | number | undefined
    const sourceCounterpartyId = props.counterparty === 'supplier' ? preview.supplierId : preview.customerId
    if (currentCounterpartyId != null && sourceCounterpartyId != null && !sameId(currentCounterpartyId, sourceCounterpartyId)) {
      errorMessage.value = `来源单据${props.counterparty === 'supplier' ? '供应商' : '客户'}与当前发票不一致，请选择同一${props.counterparty === 'supplier' ? '供应商' : '客户'}的单据。`
      return
    }

    const sourceExists = selectedDocuments.value.some(selected => {
      return selected.sourceType === sourceType.value && sameId(selected.sourceId, sourceId)
    })
    if (sourceExists) return

    if (currentCounterpartyId == null) {
      props.formData.main[props.counterparty === 'supplier' ? 'supplierId' : 'customerId'] = sourceCounterpartyId
    }
    props.formData.lines = [...lines.value, ...preview.lines]
    props.formData.sourceSelection = {
      sourceType: sourceType.value,
      sourceId,
    }
    await loadDocuments()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '带入来源明细失败，请重试。'
  } finally {
    applyingSource.value = false
  }
}

async function removeSource(entry: SourceEntry) {
  errorMessage.value = ''
  props.formData.lines = lines.value.filter(line => {
    return !(
      line.sourceType === entry.sourceType
      && line.sourceId != null
      && sameId(line.sourceId as string | number, entry.sourceId)
    )
  })
  const selection = props.formData.sourceSelection as Record<string, unknown> | undefined
  if (selection?.sourceType === entry.sourceType && sameId(selection.sourceId as string | number, entry.sourceId)) {
    props.formData.sourceSelection = { sourceType: 'MANUAL', manualReason: '' }
  }
  await loadDocuments()
}

watch(sourceType, () => {
  void loadDocuments()
}, { immediate: true })
</script>

<template>
  <div class="invoice-source-field">
    <div class="invoice-source-field__picker-row">
      <div class="invoice-source-field__picker">
        <span class="invoice-source-field__picker-label">来源类型</span>
        <ElSelect
          :model-value="sourceType"
          :disabled="disabled || loadingDocuments || sourceTypeLocked"
          class="invoice-source-field__type-select"
          @update:model-value="updateSourceType"
        >
          <ElOption v-for="option in sourceOptions ?? []" :key="option.value" :label="option.label" :value="option.value" />
        </ElSelect>
      </div>

      <div class="invoice-source-field__picker">
        <label class="invoice-source-field__picker-label" for="invoice-source-document">选择单据</label>
        <ElSelect
          id="invoice-source-document"
          v-model="pendingSourceId"
          :disabled="disabled || loadingDocuments || applyingSource"
          :loading="loadingDocuments || applyingSource"
          class="invoice-source-field__document-select"
          clearable
          filterable
          placeholder="搜索并选择要开票的单据"
          @change="selectSource"
        >
          <ElOption
            v-for="document in availableDocuments"
            :key="document.id"
            :label="document.documentNo"
            :value="document.id"
          />
        </ElSelect>
      </div>
    </div>

    <p class="invoice-source-field__hint">
      选择单据后自动带入产品明细；同一张发票只能使用一种来源类型，仍可在明细中追加手工附加项。
    </p>
    <div v-if="sourceType === 'MANUAL'" class="invoice-source-field__manual-reason">
      <span class="invoice-source-field__picker-label">手工来源原因</span>
      <ElInput
        :model-value="String((formData.sourceSelection as Record<string, unknown> | undefined)?.manualReason ?? '')"
        :disabled="disabled"
        placeholder="请输入手工采购发票的来源原因"
        @update:model-value="value => formData.sourceSelection = { sourceType: 'MANUAL', manualReason: value }"
      />
    </div>
    <p v-if="sourceTypeLocked" class="invoice-source-field__hint">
      如需切换来源类型，请先移除下方全部已选单据。
    </p>

    <div class="invoice-source-field__selected" aria-live="polite">
      <div class="invoice-source-field__selected-header">
        <span>已选单据</span>
        <span class="invoice-source-field__count">{{ selectedDocuments.length }} 张</span>
      </div>

      <div v-if="selectedDocuments.length" class="invoice-source-field__selected-list">
        <div v-for="entry in selectedDocuments" :key="sourceKey(entry.sourceType, entry.sourceId)" class="invoice-source-field__selected-item">
          <div>
            <strong>{{ documentLabel(entry) }}</strong>
            <span>{{ sourceTypeLabel(entry.sourceType) }}</span>
          </div>
          <ElButton
            :disabled="disabled || applyingSource"
            link
            type="danger"
            @click="removeSource(entry)"
          >
            移除
          </ElButton>
        </div>
      </div>
      <p v-else class="invoice-source-field__empty">尚未选择来源单据。</p>
    </div>

    <p v-if="errorMessage" class="invoice-source-field__error" role="alert">{{ errorMessage }}</p>
  </div>
</template>

<style scoped>
.invoice-source-field {
  width: 100%;
  padding: 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}

.invoice-source-field__picker-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.invoice-source-field__picker {
  display: flex;
  align-items: center;
  gap: 8px;
}

.invoice-source-field__picker-label {
  color: var(--el-text-color-regular);
  font-weight: 500;
  white-space: nowrap;
}

.invoice-source-field__type-select {
  width: 148px;
}

.invoice-source-field__document-select {
  width: min(360px, 56vw);
}

.invoice-source-field__hint,
.invoice-source-field__empty {
  margin: 10px 0 0;
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.invoice-source-field__selected {
  margin-top: 14px;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-bg-color);
}

.invoice-source-field__selected-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-regular);
  font-size: 14px;
  font-weight: 600;
}

.invoice-source-field__count {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  font-weight: 400;
}

.invoice-source-field__selected-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.invoice-source-field__selected-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  padding: 8px 12px;
  border-right: 1px solid var(--el-border-color-lighter);
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.invoice-source-field__selected-item strong,
.invoice-source-field__selected-item span {
  display: block;
}

.invoice-source-field__selected-item strong {
  color: var(--el-text-color-primary);
  font-size: 14px;
}

.invoice-source-field__selected-item span {
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.invoice-source-field__empty {
  margin: 0;
  padding: 14px 12px;
}

.invoice-source-field__error {
  margin: 10px 0 0;
  color: var(--el-color-danger);
  font-size: 13px;
}

@media (max-width: 640px) {
  .invoice-source-field__picker {
    width: 100%;
  }

  .invoice-source-field__document-select {
    flex: 1;
    width: auto;
  }

  .invoice-source-field__selected-list {
    grid-template-columns: 1fr;
  }

  .invoice-source-field__selected-item {
    border-right: 0;
  }
}
</style>
