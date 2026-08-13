<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ListFilterConditionRow from './ListFilterConditionRow.vue'
import type { FilterField, ListFilterCondition } from './types'

const props = withDefaults(defineProps<{
  filters: FilterField[]
  keyword: string
  conditions: ListFilterCondition[]
  useSourceFieldType?: boolean
}>(), {
  useSourceFieldType: false,
})

const emit = defineEmits<{
  submit: []
  reset: []
  'update:keyword': [value: string]
  'update:conditions': [value: ListFilterCondition[]]
}>()

const localKeyword = ref(props.keyword)
const localConditions = ref<ListFilterCondition[]>(buildDisplayConditions(props.filters, props.conditions, [], props.useSourceFieldType))
const expanded = ref(false)

const displayConditions = computed(() => localConditions.value)

watch(() => props.keyword, (value) => {
  localKeyword.value = value
})

watch(() => [props.filters, props.conditions] as const, ([filters, conditions]) => {
  localConditions.value = buildDisplayConditions(filters, conditions, localConditions.value, props.useSourceFieldType)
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
  localConditions.value = buildDisplayConditions(props.filters, [], [], props.useSourceFieldType)
  emit('update:keyword', '')
  emit('update:conditions', [])
  emit('reset')
}

function toggleExpanded() {
  expanded.value = !expanded.value
}

function buildDisplayConditions(
  filters: FilterField[],
  conditions: ListFilterCondition[],
  currentConditions: ListFilterCondition[] = [],
  useSourceFieldType = false,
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
    const filterProtocolType = useSourceFieldType
      ? (filter.filterFieldType ?? resolveFilterProtocolType(filter.fieldType))
      : filter.fieldType
    if (current && current.fieldType === filterProtocolType && filter.supportedSymbols.includes(current.symbol)) {
      return {
        ...current,
        value: [...current.value],
      }
    }

    const symbol = useSourceFieldType && ['9', '10', 'COMB_MULTI', 'CHECKBOX'].includes(filter.fieldType)
      ? (filter.supportedSymbols.find(item => ['CONTAINS_ALL', 'NOT_CONTAINS_ALL'].includes(item)) ?? filter.supportedSymbols[0] ?? 'EQ')
      : (filter.supportedSymbols[0] ?? 'EQ')
    return {
      attr: filter.attr,
      fieldType: filterProtocolType,
      symbol,
      value: defaultValue(symbol),
    }
  })
}

function resolveFilterProtocolType(fieldType: string) {
  if (['8', '11', '19', 'COMB', 'RADIO_BTN', 'SWITCH'].includes(fieldType)) return 'ENUM'
  if (['9', '10', 'COMB_MULTI', 'CHECKBOX'].includes(fieldType)) return 'ENUM_MULTI'
  if (['12', '13', '14', '15', 'USER', 'USER_MULTI', 'DEPT', 'DEPT_MULTI'].includes(fieldType)) return 'ID'
  if (['16', 'BUSINESS', 'BUSINESS_MULTI'].includes(fieldType)) return 'BUSINESS'
  return fieldType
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
  if (['IN', 'CONTAINS_ALL', 'NOT_CONTAINS_ALL'].includes(condition.symbol)) {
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
  if (['IN', 'CONTAINS_ALL', 'NOT_CONTAINS_ALL'].includes(symbol)) {
    return []
  }
  return ['']
}

function isBlank(value: string | undefined) {
  return value == null || value.trim() === ''
}
</script>

<template>
  <section class="list-page__filters filter-card compact-filter">
    <form class="list-page__filter-form" @submit.prevent="emit('submit')">
      <div class="list-page__filter-toolbar">
        <label class="list-page__filter-keyword">
          <span class="sr-only">关键字</span>
          <input
            data-testid="filter-keyword"
            class="field"
            placeholder="搜索关键字"
            type="text"
            :value="localKeyword"
            @input="handleKeywordInput"
          />
        </label>
        <button
          data-testid="filter-toggle"
          class="ghost-btn list-page__filter-toggle"
          type="button"
          :aria-expanded="expanded"
          @click="toggleExpanded"
        >
          {{ expanded ? '收起筛选' : '展开筛选' }}
        </button>
        <div class="list-page__filter-actions action-row">
          <button class="brand-btn" type="submit">查询</button>
          <button data-testid="filter-reset" class="ghost-btn" type="button" @click="handleReset">重置</button>
        </div>
      </div>

      <div v-if="expanded" class="list-page__filter-condition-list" data-testid="filter-condition-list">
        <ListFilterConditionRow
          v-for="condition in displayConditions"
          :key="condition.attr"
          :filter="filters.find((item) => item.attr === condition.attr) ?? filters[0]"
          :condition="condition"
          :use-source-field-type="useSourceFieldType"
          @update="handleConditionUpdate(condition.attr, $event)"
        />
      </div>
    </form>
  </section>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.list-page__filter-form {
  display: grid;
  gap: 10px;
}

.list-page__filter-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.list-page__filter-keyword {
  width: min(220px, 28vw);
}

.list-page__filter-toggle {
  white-space: nowrap;
}

.list-page__filter-condition-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px 10px;
}

.list-page__filter-actions {
  margin-left: auto;
  gap: 8px;
}

@media (max-width: 720px) {
  .list-page__filter-toolbar {
    flex-wrap: wrap;
  }

  .list-page__filter-keyword {
    width: 100%;
  }

  .list-page__filter-actions {
    margin-left: 0;
  }
}
</style>
