<script setup lang="ts">
import { onMounted, ref } from 'vue'
import ListDataTable from '../../../components/list/ListDataTable.vue'
import ListFilterPanel from '../../../components/list/ListFilterPanel.vue'
import ListPageFooterActions from '../../../components/list/ListPageFooterActions.vue'
import ListPageLayout from '../../../components/list/ListPageLayout.vue'
import ListPagination from '../../../components/list/ListPagination.vue'
import ListTableHeaderActions from '../../../components/list/ListTableHeaderActions.vue'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition } from '../../../components/list/types'

type TemplateListItem = {
  id: number | string
  code?: string
  name?: string
  status?: string
}

type TemplateListResponse = {
  list: TemplateListItem[]
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

const loading = ref(true)
const errorMessage = ref('')
const filters = ref<FilterField[]>([])
const headers = ref<HeaderField[]>([])
const topButtons = ref<ListButtonItem[]>([])
const bottomButtons = ref<ListButtonItem[]>([])
const rows = ref<TemplateListItem[]>([])
const keyword = ref('')
const conditions = ref<ListFilterCondition[]>([])
const pageHelper = ref<TemplateListResponse['pageHelper']>({ page: 1, count: 1, hasLeft: false, hasRight: false })

const businessContext = {
  corpid: 'demo-corp',
  userId: 'demo-user',
  businessCode: 'REPLACE_ME',
}

onMounted(async () => {
  try {
    const [filterPayload, headerPayload, topButtonPayload, bottomButtonPayload] = await Promise.all([
      postJson('/erp/v1/common/list/filter', businessContext),
      postJson('/erp/v1/common/list/header', businessContext),
      postJson('/erp/v1/common/list/topButton', businessContext),
      postJson('/erp/v1/common/list/bottomButton', businessContext),
    ])

    filters.value = filterPayload?.list ?? []
    headers.value = headerPayload.list ?? []
    topButtons.value = sortButtons(topButtonPayload.list ?? [])
    bottomButtons.value = sortButtons(bottomButtonPayload.list ?? [])

    await loadList()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '列表加载失败'
  } finally {
    loading.value = false
  }
})

async function loadList(page = 1) {
  const payload = await postJson('/erp/v1/replace/list', {
    corpid: businessContext.corpid,
    userId: businessContext.userId,
    pageNum: page,
    pageSize: 20,
    keyword: keyword.value,
    conditions: conditions.value,
  }) as TemplateListResponse

  rows.value = payload.list ?? []
  pageHelper.value = payload.pageHelper
}

async function handleSubmit() {
  await loadList(1)
}

async function handleReset() {
  keyword.value = ''
  conditions.value = []
  await loadList(1)
}

function handleKeywordUpdate(value: string) {
  keyword.value = value
}

function handleConditionsUpdate(value: ListFilterCondition[]) {
  conditions.value = value
}

function renderCell(row: { id: number | string; [key: string]: unknown }, attr: string) {
  const attrMap: Record<string, keyof TemplateListItem> = {
    'main.code': 'code',
    'main.name': 'name',
    'main.status': 'status',
  }
  const key = attrMap[attr]
  return key ? String((row as TemplateListItem)[key] ?? '—') : '—'
}

function sortButtons(buttons: ListButtonItem[]) {
  return [...buttons].sort((left, right) => left.sort - right.sort)
}

async function postJson(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  return response.json()
}
</script>

<template>
  <section class="customer-list-page">
    <div v-if="loading" class="menu-workspace__empty">列表加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <ListPageLayout v-else title="模板列表页" description="复制此页面后，替换业务编码、接口地址、字段映射和文案。">
      <template #footer-actions>
        <ListPageFooterActions :buttons="bottomButtons" />
      </template>

      <ListFilterPanel
        :filters="filters"
        :keyword="keyword"
        :conditions="conditions"
        @submit="handleSubmit"
        @reset="handleReset"
        @update:keyword="handleKeywordUpdate"
        @update:conditions="handleConditionsUpdate"
      />

      <ListDataTable
        :headers="headers"
        :rows="rows"
        :render-cell="renderCell"
        title="模板数据"
        description="复制后替换为当前业务列表描述。"
      >
        <template #header-actions>
          <ListTableHeaderActions :buttons="topButtons" />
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
