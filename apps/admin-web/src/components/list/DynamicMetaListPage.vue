<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from './ListDataTable.vue'
import ListFilterPanel from './ListFilterPanel.vue'
import ListPageFooterActions from './ListPageFooterActions.vue'
import ListPageLayout from './ListPageLayout.vue'
import ListPagination from './ListPagination.vue'
import ListTableHeaderActions from './ListTableHeaderActions.vue'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from './types'

type ListRow = { id: string | number; [key: string]: unknown }
type PageHelper = { page: number; count: number; hasLeft: boolean; hasRight: boolean }
type MetaPayload = { list: unknown[] | null | undefined }

const props = defineProps<{
  title: string
  description: string
  tableTitle: string
  tableDescription: string
  loadingMessage: string
  errorMessage: string
  useSourceFieldType?: boolean
  fetchMeta: () => Promise<[MetaPayload, MetaPayload, MetaPayload, MetaPayload, MetaPayload]>
  fetchList: (request: { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }) => Promise<{ list?: Record<string, unknown>[]; pageHelper?: PageHelper }>
  renderCell?: (row: ListRow, attr: string) => string
}>()

const emit = defineEmits<{
  'top-action': [button: ListButtonItem]
  'row-action': [payload: { actionCode: string; row: ListRow }]
  'selection-change': [rows: ListRow[]]
}>()

const loading = ref(true)
const loadError = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rowActions = ref<ListRowActionItem[]>([])
const rows = ref<ListRow[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<PageHelper>({ page: 1, count: 0, hasLeft: false, hasRight: false })

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload, rowActionPayload] = await props.fetchMeta()
    filters.value = (filterPayload.list ?? []) as FilterField[]
    headers.value = (headerPayload.list ?? []) as HeaderField[]
    topButtons.value = sortByOrder((topButtonPayload.list ?? []) as ListButtonItem[])
    bottomButtons.value = sortByOrder((bottomButtonPayload.list ?? []) as ListButtonItem[])
    rowActions.value = sortByOrder((rowActionPayload.list ?? []) as ListRowActionItem[])
    await loadList()
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : props.errorMessage
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await props.fetchList({ pageNum: page, pageSize: 20, keyword: keyword.value, conditions: conditions.value })
  rows.value = (payload.list ?? []).map((row, index) => ({ id: String(row.id ?? index), ...row }))
  pageHelper.value = payload.pageHelper ?? { page, count: 0, hasLeft: false, hasRight: false }
}

async function reload() {
  await loadList(1)
}

async function submit() {
  await loadList(1)
}

async function reset() {
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}

function defaultRenderCell(row: ListRow, attr: string) {
  const fieldName = attr.includes('.') ? attr.slice(attr.lastIndexOf('.') + 1) : attr
  return String(row[fieldName] ?? row[attr] ?? '—')
}

function sortByOrder<T extends { sort: number }>(items: T[]) {
  return [...items].sort((left, right) => left.sort - right.sort)
}

defineExpose({ reload })
</script>

<template>
  <section class="generated-list-page">
    <div v-if="loading" class="menu-workspace__empty">{{ loadingMessage }}</div>
    <div v-else-if="loadError" class="menu-workspace__empty">{{ loadError }}</div>
    <ListPageLayout v-else :title="title" :description="description">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel v-model:keyword="keyword" v-model:conditions="conditions" :filters="filters" :use-source-field-type="useSourceFieldType" @submit="submit" @reset="reset" />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell ?? defaultRenderCell"
        :row-actions="rowActions"
        :title="tableTitle"
        :description="tableDescription"
        @row-action="emit('row-action', $event)"
        @selection-change="emit('selection-change', $event)"
      >
        <template #header-actions>
          <slot name="header-actions" :buttons="topButtons">
            <ListTableHeaderActions :buttons="topButtons" @action="emit('top-action', $event)" />
          </slot>
        </template>
      </ListDataTable>

      <ListPagination
        :page="pageHelper.page"
        :count="pageHelper.count"
        :has-left="pageHelper.hasLeft"
        :has-right="pageHelper.hasRight"
        @previous="loadList(pageHelper.page - 1)"
        @next="loadList(pageHelper.page + 1)"
      />
    </ListPageLayout>
  </section>
</template>
