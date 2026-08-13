<script setup lang="ts">
import { computed } from 'vue'
import BusinessDataSelectField from '../form/BusinessDataSelectField.vue'
import type { FieldOptionItem, FilterField, ListFilterCondition } from './types'

const props = withDefaults(defineProps<{
  filter: FilterField
  condition: ListFilterCondition
  useSourceFieldType?: boolean
}>(), {
  useSourceFieldType: false,
})

const emit = defineEmits<{
  update: [value: ListFilterCondition]
}>()

const normalizedOptions = computed(() => {
  return (props.filter.itemList ?? []).map((item) => normalizeOption(item))
})

const filterType = computed(() => props.useSourceFieldType
  ? props.filter.fieldType
  : (props.filter.filterFieldType ?? props.filter.fieldType))

const shouldHideValue = computed(() => {
  return props.condition.symbol === 'IS_EMPTY' || props.condition.symbol === 'IS_NOT_EMPTY'
})

const isBetween = computed(() => props.condition.symbol === 'BETWEEN')
const isMulti = computed(() => ['IN', 'CONTAINS_ALL', 'NOT_CONTAINS_ALL'].includes(props.condition.symbol))
const usesSelect = computed(() => {
  return (['8', '9', '10', '11', '19', 'COMB', 'COMB_MULTI', 'CHECKBOX', 'RADIO_BTN', 'SWITCH', 'ENUM', 'ENUM_MULTI', 'ID'].includes(filterType.value))
    && normalizedOptions.value.length > 0
})
const usesBusinessSelect = computed(() => {
  return (['12', '13', '14', '15', '16', 'USER', 'USER_MULTI', 'DEPT', 'DEPT_MULTI', 'BUSINESS', 'BUSINESS_MULTI', 'ID'].includes(filterType.value))
    && !!props.filter.businessSelectConfig
})
const inputType = computed(() => {
  if (['6', 'DATE'].includes(filterType.value)) return 'date'
  if (['7', 'TIME'].includes(filterType.value)) return 'datetime-local'
  if (isNumberField.value) return 'number'
  return 'text'
})
const isNumberField = computed(() => ['2', '3', '4', '5', 'NUM_INT', 'NUM_DOUBLE', 'AMOUNT', 'STOCK'].includes(filterType.value))
const isIntegerNumber = computed(() => ['2', 'NUM_INT'].includes(filterType.value))
const inputStep = computed(() => {
  if (['7', 'TIME'].includes(filterType.value)) return '1'
  return isNumberField.value ? (isIntegerNumber.value ? '1' : 'any') : undefined
})
const inputMode = computed(() => isNumberField.value ? (isIntegerNumber.value ? 'numeric' : 'decimal') : undefined)

function handleSymbolChange(event: Event) {
  const target = event.target as HTMLSelectElement
  emit('update', {
    ...props.condition,
    symbol: target.value,
    value: defaultValue(target.value),
  })
}

function handleSingleValueChange(position: number, event: Event) {
  const target = event.target as HTMLInputElement | HTMLSelectElement
  const values = [...props.condition.value]
  values[position] = normalizeInputValue(target.value)
  emit('update', {
    ...props.condition,
    value: values,
  })
}

function handleMultiValueChange(values: Array<string | number>) {
  emit('update', {
    ...props.condition,
    value: values.map(String),
  })
}

function handleBusinessValueChange(value: string | number | null) {
  emit('update', {
    ...props.condition,
    value: value == null || value === '' ? [''] : [String(value)],
  })
}

function defaultValue(symbol: string) {
  if (symbol === 'IS_EMPTY' || symbol === 'IS_NOT_EMPTY') {
    return []
  }
  if (symbol === 'BETWEEN') {
    return ['', '']
  }
  if (['IN', 'CONTAINS_ALL', 'NOT_CONTAINS_ALL'].includes(symbol)) {
    return []
  }
  return ['']
}

function normalizeInputValue(value: string) {
  if (['6', 'DATE', '7', 'TIME'].includes(filterType.value)) {
    return toMillisecondsTimestamp(value)
  }
  if (!isNumberField.value) {
    return value
  }
  if (isIntegerNumber.value) {
    return value.replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '')
  }
  return value
}

function displayInputValue(value: string | undefined) {
  if (!value || !['6', 'DATE', '7', 'TIME'].includes(filterType.value)) {
    return value ?? ''
  }
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp)) {
    return value
  }
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  if (['6', 'DATE'].includes(filterType.value)) {
    return `${year}-${month}-${day}`
  }
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  const second = String(date.getSeconds()).padStart(2, '0')
  return `${year}-${month}-${day}T${hour}:${minute}:${second}`
}

function toMillisecondsTimestamp(value: string) {
  if (!value) return ''
  const normalized = ['6', 'DATE'].includes(filterType.value) ? `${value}T00:00:00` : value
  const timestamp = new Date(normalized).getTime()
  return Number.isFinite(timestamp) ? String(timestamp) : ''
}

function normalizeOption(item: FieldOptionItem) {
  return {
    label: item.label ?? item.text ?? item.itemName ?? item.value ?? item.itemCode ?? '',
    value: item.value ?? item.itemCode ?? item.text ?? item.label ?? '',
  }
}

function symbolLabel(symbol: string) {
  switch (symbol) {
    case 'EQ':
      return '='
    case 'NE':
      return '≠'
    case 'CONTAINS':
      return '包含'
    case 'NOT_CONTAINS':
      return '不包含'
    case 'CONTAINS_ALL':
      return '同时包含'
    case 'NOT_CONTAINS_ALL':
      return '同时不包含'
    case 'IN':
      return '在内'
    case 'GE':
      return '≥'
    case 'LE':
      return '≤'
    case 'BETWEEN':
      return '区间'
    case 'IS_EMPTY':
      return '为空'
    case 'IS_NOT_EMPTY':
      return '非空'
    default:
      return symbol
  }
}
</script>

<template>
  <div class="list-page__persistent-filter-row" data-testid="persistent-filter-row">
    <div class="list-page__persistent-filter-label">{{ filter.attrName }}</div>

    <div class="list-page__persistent-filter-control">
      <select
        :data-testid="`condition-symbol-${filter.attr}`"
        class="field list-page__filter-symbol"
        :value="condition.symbol"
        @change="handleSymbolChange"
      >
        <option v-for="symbol in filter.supportedSymbols" :key="symbol" :value="symbol">{{ symbolLabel(symbol) }}</option>
      </select>

      <div class="list-page__filter-value-wrap" :class="{ 'is-hidden': shouldHideValue, 'is-between': isBetween }">
        <template v-if="!shouldHideValue">
          <ElSelect
            v-if="usesSelect && isMulti"
            :model-value="condition.value"
            :data-testid="`condition-value-${filter.attr}-0`"
            class="list-page__filter-value list-page__filter-value--multi"
            clearable
            collapse-tags
            collapse-tags-tooltip
            filterable
            multiple
            placeholder="请选择"
            @update:model-value="handleMultiValueChange"
          >
            <ElOption
              v-for="option in normalizedOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>

          <select
            v-else-if="usesSelect"
            :data-testid="`condition-value-${filter.attr}-0`"
            class="field list-page__filter-value"
            :value="condition.value[0] ?? ''"
            @change="handleSingleValueChange(0, $event)"
          >
            <option value="">请选择或输入搜索</option>
            <option v-for="option in normalizedOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>

          <BusinessDataSelectField
            v-else-if="usesBusinessSelect"
            :model-value="condition.value[0] ?? null"
            :data-field="`condition-${filter.attr}`"
            :config="filter.businessSelectConfig!"
            @update:model-value="handleBusinessValueChange"
          />

          <template v-else-if="isBetween">
            <input
              :data-testid="`condition-value-${filter.attr}-0`"
              :type="inputType"
              :step="inputStep"
              :inputmode="inputMode"
              class="field list-page__filter-value"
              :value="displayInputValue(condition.value[0])"
              @input="handleSingleValueChange(0, $event)"
            />
            <input
              :data-testid="`condition-value-${filter.attr}-1`"
              :type="inputType"
              class="field list-page__filter-value"
              :value="displayInputValue(condition.value[1])"
              @input="handleSingleValueChange(1, $event)"
            />
          </template>

          <input
            v-else
            :data-testid="`condition-value-${filter.attr}-0`"
            :type="inputType"
            :step="inputStep"
            :inputmode="inputMode"
            class="field list-page__filter-value"
            :placeholder="'请选择或输入搜索'"
            :value="displayInputValue(condition.value[0])"
            @input="handleSingleValueChange(0, $event)"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.list-page__persistent-filter-row {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.list-page__persistent-filter-label {
  color: var(--color-text-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}

.list-page__persistent-filter-control {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr);
  gap: 6px;
  min-width: 0;
  align-items: center;
}

.list-page__filter-symbol {
  width: 58px;
}

.list-page__persistent-filter-control .field,
.list-page__persistent-filter-control :deep(.el-select__wrapper),
.list-page__persistent-filter-control :deep(.business-data-select__input) {
  height: 30px;
  padding-right: 4px;
  padding-left: 2px;
  border: 0;
  border-bottom: 1px solid var(--line-strong);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.list-page__persistent-filter-control .field:focus,
.list-page__persistent-filter-control :deep(.el-select__wrapper.is-focused) {
  border-bottom-color: var(--brand);
  outline: none;
  box-shadow: none;
}

.list-page__filter-value-wrap {
  min-width: 0;
}

.list-page__filter-value-wrap.is-between {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.list-page__filter-value-wrap.is-hidden {
  display: none;
}

.list-page__filter-value {
  width: 100%;
}

.list-page__filter-value--multi {
  min-height: 32px;
}
</style>
