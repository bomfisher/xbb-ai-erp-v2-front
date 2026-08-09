<script setup lang="ts">
import { computed } from 'vue'
import BusinessDataSelectField from '../form/BusinessDataSelectField.vue'
import type { FieldOptionItem, FilterField, ListFilterCondition } from './types'

const props = defineProps<{
  filter: FilterField
  condition: ListFilterCondition
}>()

const emit = defineEmits<{
  update: [value: ListFilterCondition]
}>()

const normalizedOptions = computed(() => {
  return (props.filter.itemList ?? []).map((item) => normalizeOption(item))
})

const shouldHideValue = computed(() => {
  return props.condition.symbol === 'IS_EMPTY' || props.condition.symbol === 'IS_NOT_EMPTY'
})

const isBetween = computed(() => props.condition.symbol === 'BETWEEN')
const isMulti = computed(() => props.condition.symbol === 'IN')
const usesSelect = computed(() => {
  return (props.filter.fieldType === 'ENUM' || props.filter.fieldType === 'ID') && normalizedOptions.value.length > 0
})
const usesBusinessSelect = computed(() => {
  return (props.filter.fieldType === 'USER' || props.filter.fieldType === 'DEPT' || props.filter.fieldType === 'BUSINESS' || props.filter.fieldType === 'ID')
    && !!props.filter.businessSelectConfig
})
const inputType = computed(() => props.filter.fieldType === 'DATE' ? 'date' : 'text')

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
  values[position] = target.value
  emit('update', {
    ...props.condition,
    value: values,
  })
}

function handleMultiValueChange(event: Event) {
  const target = event.target as HTMLSelectElement
  const values = Array.from(target.selectedOptions).map((item) => item.value)
  emit('update', {
    ...props.condition,
    value: values,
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
  return ['']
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
      return '不含'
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
  <div class="customer-list-page__persistent-filter-row" data-testid="persistent-filter-row">
    <div class="customer-list-page__persistent-filter-label">{{ filter.attrName }}：</div>

    <div class="customer-list-page__persistent-filter-control">
      <select
        :data-testid="`condition-symbol-${filter.attr}`"
        class="field customer-list-page__filter-symbol"
        :value="condition.symbol"
        @change="handleSymbolChange"
      >
        <option v-for="symbol in filter.supportedSymbols" :key="symbol" :value="symbol">{{ symbolLabel(symbol) }}</option>
      </select>

      <div class="customer-list-page__filter-value-wrap" :class="{ 'is-hidden': shouldHideValue, 'is-between': isBetween }">
        <template v-if="!shouldHideValue">
          <select
            v-if="usesSelect && isMulti"
            :data-testid="`condition-value-${filter.attr}-0`"
            class="field customer-list-page__filter-value customer-list-page__filter-value--multi"
            multiple
            @change="handleMultiValueChange"
          >
            <option
              v-for="option in normalizedOptions"
              :key="option.value"
              :selected="condition.value.includes(option.value)"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>

          <select
            v-else-if="usesSelect"
            :data-testid="`condition-value-${filter.attr}-0`"
            class="field customer-list-page__filter-value"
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
              class="field customer-list-page__filter-value"
              :value="condition.value[0] ?? ''"
              @input="handleSingleValueChange(0, $event)"
            />
            <input
              :data-testid="`condition-value-${filter.attr}-1`"
              :type="inputType"
              class="field customer-list-page__filter-value"
              :value="condition.value[1] ?? ''"
              @input="handleSingleValueChange(1, $event)"
            />
          </template>

          <input
            v-else
            :data-testid="`condition-value-${filter.attr}-0`"
            :type="inputType"
            class="field customer-list-page__filter-value"
            :placeholder="'请选择或输入搜索'"
            :value="condition.value[0] ?? ''"
            @input="handleSingleValueChange(0, $event)"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.customer-list-page__persistent-filter-row {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.customer-list-page__persistent-filter-label {
  color: var(--color-text-secondary);
  font-size: 14px;
  text-align: right;
  white-space: nowrap;
}

.customer-list-page__persistent-filter-control {
  display: grid;
  grid-template-columns: 108px minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  align-items: center;
}

.customer-list-page__filter-symbol {
  width: 108px;
}

.customer-list-page__filter-value-wrap {
  min-width: 0;
}

.customer-list-page__filter-value-wrap.is-between {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.customer-list-page__filter-value-wrap.is-hidden {
  display: none;
}

.customer-list-page__filter-value {
  width: 100%;
}

.customer-list-page__filter-value--multi {
  min-height: 34px;
}
</style>
