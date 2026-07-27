<script setup lang="ts">
import type { FilterField } from './types'

const props = defineProps<{
  filters: FilterField[]
  queryForm: Record<string, string>
}>()

const emit = defineEmits<{
  submit: []
  reset: []
  'update:queryForm': [value: Record<string, string>]
}>()

function updateField(attr: string, event: Event) {
  const target = event.target as HTMLInputElement | null
  emit('update:queryForm', {
    ...props.queryForm,
    [attr]: target?.value ?? '',
  })
}
</script>

<template>
  <section class="customer-list-page__filters filter-card compact-filter">
    <div class="section-head customer-list-page__section-head">
      <h3>筛选条件</h3>
      <p>筛选项由后端通用元数据接口统一下发。</p>
    </div>
    <form class="form-grid form-grid-4 form-grid-dense" @submit.prevent="emit('submit')">
      <label v-for="filter in filters" :key="filter.attr" class="label-block customer-list-page__filter-item">
        <span>{{ filter.attrName }}</span>
        <input :value="props.queryForm[filter.attr] || ''" class="field" type="text" @input="updateField(filter.attr, $event)" />
      </label>
      <div class="customer-list-page__filter-actions action-row full-span">
        <button class="brand-btn" type="submit">查询</button>
        <button class="ghost-btn" type="button" @click="emit('reset')">重置</button>
      </div>
    </form>
  </section>
</template>
