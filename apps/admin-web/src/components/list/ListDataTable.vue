<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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
  'selection-change': [rows: ListRow[]]
}>()

const visibleHeaders = computed(() => props.headers)
const hasRowActions = computed(() => (props.rowActions ?? []).length > 0)
const selectedIds = ref<Array<string | number>>([])
const allRowsSelected = computed(() => props.rows.length > 0 && props.rows.every(row => selectedIds.value.includes(row.id)))

watch(() => props.rows, () => {
  const availableIds = new Set(props.rows.map(row => row.id))
  selectedIds.value = selectedIds.value.filter(id => availableIds.has(id))
  emitSelection()
}, { deep: true })

function handleRowAction(payload: { actionCode: string; row: ListRow }) {
  emit('row-action', payload)
}

function toggleAllRows(event: Event) {
  const target = event.target as HTMLInputElement
  selectedIds.value = target.checked ? props.rows.map(row => row.id) : []
  emitSelection()
}

function toggleRow(row: ListRow, event: Event) {
  const target = event.target as HTMLInputElement
  selectedIds.value = target.checked
    ? [...selectedIds.value, row.id]
    : selectedIds.value.filter(id => id !== row.id)
  emitSelection()
}

function emitSelection() {
  emit('selection-change', props.rows.filter(row => selectedIds.value.includes(row.id)))
}
</script>

<template>
  <section class="list-page__table-card table-card">
    <div class="toolbar-row list-page__toolbar">
      <slot name="header-actions" />
    </div>

    <div class="list-page__table-wrap">
      <table class="list-page__table data-table">
        <thead>
          <tr>
            <th class="data-table__selection-cell">
              <input
                aria-label="全选当前页"
                data-testid="table-select-all"
                type="checkbox"
                :checked="allRowsSelected"
                @change="toggleAllRows"
              />
            </th>
            <th v-if="hasRowActions" data-column="row-actions" class="data-table__cell--sticky-left">操作</th>
            <th v-for="header in visibleHeaders" :key="header.attr">{{ header.attrName }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td :colspan="Math.max(visibleHeaders.length + (hasRowActions ? 1 : 0) + 1, 1)" class="list-page__empty-cell">暂无数据</td>
          </tr>
          <tr v-for="row in rows" :key="row.id">
            <td class="data-table__selection-cell">
              <input
                :aria-label="`选择第 ${row.id} 行`"
                :data-testid="`table-select-${row.id}`"
                type="checkbox"
                :checked="selectedIds.includes(row.id)"
                @change="toggleRow(row, $event)"
              />
            </td>
            <td v-if="hasRowActions" class="data-table__cell--sticky-left">
              <ListRowActions :row="row" :actions="rowActions ?? []" @action="handleRowAction" />
            </td>
            <td v-for="header in visibleHeaders" :key="`${row.id}-${header.attr}`">{{ renderCell(row, header.attr) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.data-table__cell--sticky-left {
  position: sticky;
  left: 0;
  z-index: 2;
  background: #fff;
}

.data-table__selection-cell {
  width: 40px;
  padding-right: 6px;
  padding-left: 10px;
  text-align: center;
}
</style>
