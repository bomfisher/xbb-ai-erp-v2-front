<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ListFilterConditionRow from './ListFilterConditionRow.vue'
import type { FilterField, ListFilterCondition } from './types'

const props = defineProps<{
  filters: FilterField[]
  keyword: string
  conditions: ListFilterCondition[]
}>()

const emit = defineEmits<{
  submit: []
  reset: []
  'update:keyword': [value: string]
  'update:conditions': [value: ListFilterCondition[]]
}>()

const localKeyword = ref(props.keyword)
const localConditions = ref<ListFilterCondition[]>(buildDisplayConditions(props.filters, props.conditions))

const displayConditions = computed(() => localConditions.value)

watch(() => props.keyword, (value) => {
  localKeyword.value = value
})

watch(() => [props.filters, props.conditions] as const, ([filters, conditions]) => {
  localConditions.value = buildDisplayConditions(filters, conditions, localConditions.value)
}, { deep: true })

function handleKeywordInput(event: Event) {
  const target = event.target as HTMLInputElement
  localKeyword.value = target.value
  emit('update:keyword', localKeyword.value)
}

function handleConditionUpdate(attr: string, value: ListFilterCondition) {
  const nextConditions = localConditions.value.map((item) => item.attr === attr ? value : item)
  localConditions.value = nextConditions
  emit('update:conditions', serializeConditions(nextConditions))
}

function handleReset() {
  localKeyword.value = ''
  localConditions.value = buildDisplayConditions(props.filters, [])
  emit('update:keyword', '')
  emit('update:conditions', [])
  emit('reset')
}

function buildDisplayConditions(
  filters: FilterField[],
  conditions: ListFilterCondition[],
  currentConditions: ListFilterCondition[] = [],
) {
  return filters.map((filter) => {
    const existing = conditions.find((item) => item.attr === filter.attr)
    if (existing) {
      return {
        ...existing,
        value: [...existing.value],
      }
    }

    const current = currentConditions.find((item) => item.attr === filter.attr)
    if (current && current.fieldType === filter.fieldType && filter.supportedSymbols.includes(current.symbol)) {
      return {
        ...current,
        value: [...current.value],
      }
    }

    const symbol = filter.supportedSymbols[0] ?? 'EQ'
    return {
      attr: filter.attr,
      fieldType: filter.fieldType,
      symbol,
      value: defaultValue(symbol),
    }
  })
}

function serializeConditions(conditions: ListFilterCondition[]) {
  return conditions.filter((item) => shouldKeepCondition(item)).map((item) => ({
    ...item,
    value: [...item.value],
  }))
}

function shouldKeepCondition(condition: ListFilterCondition) {
  if (condition.symbol === 'IS_EMPTY' || condition.symbol === 'IS_NOT_EMPTY') {
    return true
  }
  if (condition.symbol === 'BETWEEN') {
    return !isBlank(condition.value[0]) && !isBlank(condition.value[1])
  }
  if (condition.symbol === 'IN') {
    return condition.value.some((item) => !isBlank(item))
  }
  return !isBlank(condition.value[0])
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

function isBlank(value: string | undefined) {
  return value == null || value.trim() === ''
}
</script>

<template>
  <section class="customer-list-page__filters filter-card compact-filter">
    <div class="section-head customer-list-page__section-head">
      <h3>筛选条件</h3>
      <p>筛选项由后端通用元数据接口统一下发。</p>
    </div>

    <form class="customer-list-page__filter-form" @submit.prevent="emit('submit')">
      <label class="label-block customer-list-page__filter-keyword">
        <span>关键字</span>
        <input
          data-testid="filter-keyword"
          class="field"
          type="text"
          :value="localKeyword"
          @input="handleKeywordInput"
        />
      </label>

      <div class="customer-list-page__filter-condition-list">
        <ListFilterConditionRow
          v-for="condition in displayConditions"
          :key="condition.attr"
          :filter="filters.find((item) => item.attr === condition.attr) ?? filters[0]"
          :condition="condition"
          @update="handleConditionUpdate(condition.attr, $event)"
        />
      </div>

      <div class="customer-list-page__filter-actions action-row">
        <button class="brand-btn" type="submit">查询</button>
        <button data-testid="filter-reset" class="ghost-btn" type="button" @click="handleReset">重置</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.customer-list-page__filter-form {
  display: grid;
  gap: 16px;
}

.customer-list-page__filter-keyword {
  max-width: 420px;
}

.customer-list-page__filter-condition-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 44px;
}

.customer-list-page__filter-actions {
  justify-content: flex-start;
}

@media (max-width: 1200px) {
  .customer-list-page__filter-condition-list {
    grid-template-columns: 1fr;
    gap: 14px;
  }
}
</style>
