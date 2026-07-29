<script setup lang="ts">
import { computed } from 'vue'
import ListRowActions from './ListRowActions.vue'
import type { HeaderField, ListRowActionItem } from './types'

type ListRow = {
  id: number | string
  [key: string]: unknown
}

const props = defineProps<{
  title: string
  description: string
  headers: HeaderField[]
  rows: ListRow[]
  renderCell: (row: ListRow, attr: string) => string
  rowActions?: ListRowActionItem[]
}>()

const emit = defineEmits<{
  'row-action': [{ actionCode: string; row: ListRow }]
}>()

const visibleHeaders = computed(() => props.headers)
const hasRowActions = computed(() => (props.rowActions ?? []).length > 0)

function handleRowAction(payload: { actionCode: string; row: ListRow }) {
  emit('row-action', payload)
}
</script>

<template>
  <section class="customer-list-page__table-card table-card">
    <div class="toolbar-row customer-list-page__toolbar">
      <div class="section-head customer-list-page__section-head">
        <h3>{{ title }}</h3>
        <p>{{ description }}</p>
      </div>
      <slot name="header-actions" />
    </div>

    <div class="customer-list-page__table-wrap">
      <table class="customer-list-page__table data-table">
        <thead>
          <tr>
            <th v-for="header in visibleHeaders" :key="header.attr">{{ header.attrName }}</th>
            <th v-if="hasRowActions" data-column="row-actions" class="data-table__cell--sticky-right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td :colspan="Math.max(visibleHeaders.length + (hasRowActions ? 1 : 0), 1)" class="customer-list-page__empty-cell">暂无数据</td>
          </tr>
          <tr v-for="row in rows" :key="row.id">
            <td v-for="header in visibleHeaders" :key="`${row.id}-${header.attr}`">{{ renderCell(row, header.attr) }}</td>
            <td v-if="hasRowActions" class="data-table__cell--sticky-right">
              <ListRowActions :row="row" :actions="rowActions ?? []" @action="handleRowAction" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.data-table__cell--sticky-right {
  position: sticky;
  right: 0;
  z-index: 1;
  background: #fff;
}
</style>
