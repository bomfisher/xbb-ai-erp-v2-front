<script setup lang="ts">
import { computed } from 'vue'
import BusinessDataSelectField from './BusinessDataSelectField.vue'
import InvoiceSourceField from '../../modules/sales/salesInvoice/InvoiceSourceField.vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import { readFieldValue, resolveFieldKind, writeFieldValue } from './formSchema'

const props = defineProps<{
  field: HeaderField
  formData: SaveItemFormData
  rowIndex?: number
  rowData?: Record<string, unknown>
  compact?: boolean
  businessSelectContext?: Record<string, unknown>
  invoiceSourceApi?: {
    listDocuments: (sourceType: string, counterpartyId?: string | number) => Promise<Array<{ id: string | number; documentNo: string; customerId?: string | number; supplierId?: string | number }>>
    previewDocument: (sourceType: string, sourceId: string | number) => Promise<{ customerId?: string | number; supplierId?: string | number; lines: Record<string, unknown>[] }>
    sourceOptions?: Array<{ label: string; value: string }>
    counterparty: 'customer' | 'supplier'
  }
}>()

const emit = defineEmits<{
  'selected-multiple': [options: BusinessSelectOption[]]
  selected: [option: BusinessSelectOption, field: HeaderField, rowIndex: number]
  cleared: [field: HeaderField, rowIndex: number]
  changed: [field: HeaderField, value: unknown, previousValue: unknown, rowIndex: number]
}>()

const fieldKind = computed(() => resolveFieldKind(props.field.fieldType))
const selectConfig = computed(() => props.field.productSelectConfig
  ? { ...props.field.businessSelectConfig, businessCode: props.field.productSelectConfig.businessCode }
  : props.field.businessSelectConfig)
const value = computed(() => props.rowData?.[props.field.attr] ?? readFieldValue(props.formData, props.field.attr, props.rowIndex ?? 0))
const isSourceProductLine = computed(() => Boolean(
  props.field.productSelectConfig
  && props.rowData?.sourceType
  && props.rowData.sourceId != null
  && props.rowData.sourceLineId != null,
))
const sourceProductDisplay = computed(() => {
  const productName = props.rowData?.productName
  return productName == null ? String(value.value ?? '') : String(productName)
})
const radioValue = computed(() => String(value.value ?? '0'))
const switchValue = computed(() => String(value.value ?? '0') === '1')
const selectedValues = computed(() => Array.isArray(value.value) ? value.value.map(String) : String(value.value ?? '').split(',').filter(Boolean))
const isIntegerNumber = computed(() => fieldKind.value === 'integer-number')
const nativeInputType = computed(() => fieldKind.value === 'date' ? 'date' : fieldKind.value === 'datetime' ? 'datetime-local' : 'number')
const nativeInputStep = computed(() => fieldKind.value === 'datetime' ? '1' : isIntegerNumber.value ? '1' : 'any')
const temporalValue = computed(() => formatTemporalValue(value.value, fieldKind.value))

function updateValue(nextValue: string | number | null) {
  const previousValue = value.value
  if (props.rowData) {
    props.rowData[props.field.attr] = nextValue
    emit('changed', props.field, nextValue, previousValue, props.rowIndex ?? 0)
    return
  }
  writeFieldValue(props.formData, props.field.attr, nextValue, props.rowIndex ?? 0)
  emit('changed', props.field, nextValue, previousValue, props.rowIndex ?? 0)
}

function updateSwitchValue(nextChecked: boolean) {
  updateValue(nextChecked ? '1' : '0')
}

function updateNumberValue(nextValue: string) {
  if (nextValue === '') {
    updateValue(null)
    return
  }
  const parsed = Number(nextValue)
  if (!Number.isFinite(parsed)) return
  updateValue(isIntegerNumber.value ? Math.trunc(parsed) : parsed)
}

function updateTemporalValue(nextValue: string) {
  if (!nextValue) {
    updateValue(null)
    return
  }
  const normalized = fieldKind.value === 'date' ? `${nextValue}T00:00:00` : nextValue
  const timestamp = new Date(normalized).getTime()
  if (Number.isFinite(timestamp)) {
    updateValue(timestamp)
  }
}

function formatTemporalValue(rawValue: unknown, kind: string) {
  if (rawValue == null || rawValue === '') return ''
  const timestamp = Number(rawValue)
  if (!Number.isFinite(timestamp)) return String(rawValue)
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  if (kind === 'date') return `${year}-${month}-${day}`
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day}T${hour}:${minute}:${second}`
}

function optionValue(item: HeaderField['itemList'][number]) {
  return String(item.itemCode ?? item.value ?? '')
}

function optionText(item: HeaderField['itemList'][number]) {
  return item.itemName ?? item.label ?? item.text ?? optionValue(item)
}

function updateMultiValue(nextValues: Array<string | number>) {
  updateValue(nextValues.map(String).join(','))
}

function toggleCheckbox(option: string, checked: boolean) {
  const nextValues = checked ? [...new Set([...selectedValues.value, option])] : selectedValues.value.filter(value => value !== option)
  updateValue(nextValues.join(','))
}

function handleBusinessSelect(option: BusinessSelectOption) {
  if (option.linePatch) {
    if (props.rowData) {
      Object.assign(props.rowData, option.linePatch)
    } else {
      Object.entries(option.linePatch).forEach(([fieldKey, fieldValue]) => {
        const attr = fieldKey.includes('.') ? fieldKey : `${props.field.attr.startsWith('items.') ? 'items' : 'main'}.${fieldKey}`
        writeFieldValue(props.formData, attr, fieldValue, props.rowIndex ?? 0)
      })
    }
  } else if (props.field.attr.endsWith('Id')) {
    const labelAttr = props.field.attr.slice(0, -2) + 'Label'
    writeFieldValue(props.formData, labelAttr, option.label ?? option.name ?? option.code ?? '', props.rowIndex ?? 0)
  }
  emit('selected', option, props.field, props.rowIndex ?? 0)
}

function handleBusinessSelectMultiple(options: BusinessSelectOption[]) {
  emit('selected-multiple', options)
}

function handleBusinessSelectCleared() {
  emit('cleared', props.field, props.rowIndex ?? 0)
}
</script>

<template>
  <div :class="['label-block', 'dynamic-form__field', { 'dynamic-form__field--compact': compact, 'dynamic-form__field--readonly': field.editable !== 1 }]" :title="field.editable !== 1 ? '系统带出字段，不允许编辑' : undefined">
    <label v-if="!compact">
      {{ field.attrName }}
      <span v-if="field.required === 1" class="dynamic-form__required">*</span>
      <span v-if="field.editable !== 1" class="dynamic-form__readonly-badge">系统带出</span>
    </label>

    <input
      v-if="fieldKind === 'text'"
      :data-field="field.attr"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      type="text"
      @input="updateValue(($event.target as HTMLInputElement).value)"
    />

    <input
      v-else-if="fieldKind === 'date' || fieldKind === 'datetime'"
      :data-field="field.attr"
      class="field"
      :disabled="field.editable !== 1"
      :step="nativeInputStep"
      :type="nativeInputType"
      :value="temporalValue"
      @input="updateTemporalValue(($event.target as HTMLInputElement).value)"
    />

    <input
      v-else-if="fieldKind === 'integer-number' || fieldKind === 'decimal-number'"
      :data-field="field.attr"
      class="field dynamic-form__number-input"
      :disabled="field.editable !== 1"
      :inputmode="isIntegerNumber ? 'numeric' : 'decimal'"
      :step="nativeInputStep"
      type="number"
      :value="String(value ?? '')"
      @input="updateNumberValue(($event.target as HTMLInputElement).value)"
    />

    <select
      v-else-if="fieldKind === 'select'"
      :data-field="field.attr"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      @change="updateValue(($event.target as HTMLSelectElement).value)"
    >
      <option value="">请选择</option>
      <option
        v-for="item in field.itemList"
        :key="item.itemCode ?? item.value ?? item.itemName ?? item.label ?? item.text"
        :value="item.itemCode ?? item.value ?? ''"
      >
        {{ item.itemName ?? item.label ?? item.text ?? '' }}
      </option>
    </select>

    <ElSelect
      v-else-if="fieldKind === 'multi-select'"
      :model-value="selectedValues"
      :data-field="field.attr"
      class="dynamic-form__multi-select"
      clearable
      collapse-tags
      collapse-tags-tooltip
      :disabled="field.editable !== 1"
      filterable
      multiple
      placeholder="请选择"
      @update:model-value="updateMultiValue"
    >
      <ElOption v-for="item in field.itemList" :key="optionValue(item)" :label="optionText(item)" :value="optionValue(item)" />
    </ElSelect>

    <div v-else-if="fieldKind === 'checkbox'" class="dynamic-form__checkbox-group">
      <label v-for="item in field.itemList" :key="optionValue(item)" class="dynamic-form__radio-option">
        <input :checked="selectedValues.includes(optionValue(item))" :data-field="field.attr" :disabled="field.editable !== 1" type="checkbox" @change="toggleCheckbox(optionValue(item), ($event.target as HTMLInputElement).checked)" />
        {{ optionText(item) }}
      </label>
    </div>

    <div v-else-if="fieldKind === 'radio'" class="dynamic-form__radio-group">
      <label v-for="item in field.itemList" :key="optionValue(item)" class="dynamic-form__radio-option">
        <input
          :checked="radioValue === optionValue(item)"
          :data-field="field.attr"
          :disabled="field.editable !== 1"
          type="radio"
          :value="optionValue(item)"
          @change="updateValue(optionValue(item))"
        />
        {{ optionText(item) }}
      </label>
    </div>

    <div v-else-if="fieldKind === 'switch'" class="dynamic-form__switch-row">
      <button
        :aria-checked="switchValue ? 'true' : 'false'"
        :class="['dynamic-form__switch', { 'dynamic-form__switch--on': switchValue }]"
        :data-field="field.attr"
        :disabled="field.editable !== 1"
        role="switch"
        type="button"
        @click="updateSwitchValue(!switchValue)"
      >
        <span class="dynamic-form__switch-handle" />
      </button>
      <span class="dynamic-form__switch-label">{{ switchValue ? '启用' : '关闭' }}</span>
    </div>

    <input
      v-else-if="fieldKind === 'business-select' && isSourceProductLine"
      :aria-label="field.attrName"
      :data-field="field.attr"
      class="field"
      :title="'由来源单据带入，不允许替换为基础产品'"
      :value="sourceProductDisplay"
      disabled
      type="text"
    />

    <BusinessDataSelectField
      v-else-if="fieldKind === 'business-select' && selectConfig"
      :model-value="value as string | number | null"
      :data-field="field.attr"
      :config="selectConfig"
      :request-context="businessSelectContext"
      :disabled="field.editable !== 1"
      @update:model-value="updateValue"
      @selected="handleBusinessSelect"
      @resolved="handleBusinessSelect"
      @selected-multiple="handleBusinessSelectMultiple"
      @cleared="handleBusinessSelectCleared"
    />

    <InvoiceSourceField
      v-else-if="fieldKind === 'invoice-source' && invoiceSourceApi"
      :disabled="field.editable !== 1"
      :form-data="formData"
      :list-documents="invoiceSourceApi.listDocuments"
      :preview-document="invoiceSourceApi.previewDocument"
      :source-options="invoiceSourceApi.sourceOptions"
      :counterparty="invoiceSourceApi.counterparty"
    />

    <p v-else-if="fieldKind === 'invoice-source'" class="dynamic-form__field-hint">当前业务尚未配置开票来源能力。</p>

    <div
      v-else-if="fieldKind === 'business-select'"
      class="dynamic-form__business-config-missing"
    >
      <input
        :aria-label="field.attrName"
        :data-field="field.attr"
        class="field"
        :disabled="true"
        :value="String(value ?? '')"
        placeholder="业务选择器待配置"
        type="text"
      />
      <p class="dynamic-form__field-hint" role="status">后端未返回业务选择配置，暂不能选择数据。</p>
    </div>

    <div v-else class="field dynamic-form__readonly">{{ String(value ?? '—') }}</div>
  </div>
</template>

<style scoped>
.dynamic-form__field--readonly :deep(.field),
.dynamic-form__field--readonly :deep(.business-select-field__input) {
  border-color: #cbd5e1;
  background: #f1f5f9;
  color: #475569;
  cursor: not-allowed;
}

.dynamic-form__readonly-badge {
  display: inline-flex;
  align-items: center;
  min-height: 18px;
  padding: 1px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
  background: #e2e8f0;
  color: #64748b !important;
  font-size: 11px !important;
  font-weight: 500 !important;
}

.dynamic-form__switch-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dynamic-form__number-input,
.dynamic-form__multi-select {
  width: 100%;
}

.dynamic-form__switch {
  position: relative;
  width: 44px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #cbd5e1;
  transition: background-color 0.2s ease;
}

.dynamic-form__switch--on {
  background: #2563eb;
}

.dynamic-form__switch-handle {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #fff;
  transition: transform 0.2s ease;
}

.dynamic-form__switch--on .dynamic-form__switch-handle {
  transform: translateX(20px);
}

.dynamic-form__switch-label {
  color: #475569;
  font-size: 13px;
}

.dynamic-form__business-config-missing {
  display: grid;
  gap: 6px;
}

.dynamic-form__field-hint {
  margin: 0;
  color: #9a6700;
  font-size: 13px;
  line-height: 1.5;
}
</style>
