<script setup lang="ts">
import { computed } from 'vue'
import type { HeaderField } from './types'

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
}>()

const visibleHeaders = computed(() => props.headers)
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
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td :colspan="Math.max(visibleHeaders.length, 1)" class="customer-list-page__empty-cell">暂无数据</td>
          </tr>
          <tr v-for="row in rows" :key="row.id">
            <td v-for="header in visibleHeaders" :key="`${row.id}-${header.attr}`">{{ renderCell(row, header.attr) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
