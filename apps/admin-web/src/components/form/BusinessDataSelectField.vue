<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CircleClose, MoreFilled } from '@element-plus/icons-vue'
import { post } from '@xbb-erp/api-sdk'
import type { BusinessSelectConfig, BusinessSelectDialogResult, BusinessSelectOption, HeaderField } from '../list/types'
import { businessSelectRequestContext, resolveBusinessSelectProvider } from './businessSelectRegistry'

const props = withDefaults(defineProps<{
  modelValue: string | number | null | undefined
  dataField: string
  config: BusinessSelectConfig
  requestContext?: Record<string, unknown>
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number | null]
  selected: [option: BusinessSelectOption]
  'selected-multiple': [options: BusinessSelectOption[]]
  resolved: [option: BusinessSelectOption]
  cleared: []
}>()

const keyword = ref('')
const displayText = ref('')
const quickOptions = ref<BusinessSelectOption[]>([])
const dialogOpen = ref(false)
const dialogLoading = ref(false)
const dialogKeyword = ref('')
const dialogOptions = ref<BusinessSelectOption[]>([])
const dialogHeaders = ref<HeaderField[]>([])
const selectedDialogIds = ref<Array<string | number>>([])
const quickSearchRequestId = ref(0)
const lastQuickSearchKeyword = ref<string | null>(null)
const selectorRoot = ref<HTMLElement | null>(null)

const provider = computed(() => resolveBusinessSelectProvider(props.config))
const inputPlaceholder = computed(() => provider.value.placeholder)
const dialogTitle = computed(() => provider.value.dialogTitle)
const hasValue = computed(() => props.modelValue !== null && props.modelValue !== undefined && props.modelValue !== '')
const multiple = computed(() => props.config.multiple === true)

watch(
  () => props.modelValue,
  async value => {
    if (value === null || value === undefined || value === '') {
      displayText.value = ''
      keyword.value = ''
      quickOptions.value = []
      lastQuickSearchKeyword.value = null
      return
    }
    const option = await postJson<BusinessSelectOption | null>(provider.value.getByIdUrl, {
      ...businessSelectRequestContext,
      ...props.requestContext,
      id: value,
    })
    displayText.value = option?.label ?? option?.name ?? option?.code ?? ''
    if (option) emit('resolved', option)
  },
  { immediate: true },
)

async function handleQuickSearch() {
  await searchQuickOptions(keyword.value.trim())
}

async function handleDefaultQuickSearch() {
  await searchQuickOptions('')
}

async function searchQuickOptions(searchKeyword: string) {
  if (props.disabled) {
    return
  }
  if (searchKeyword === lastQuickSearchKeyword.value) {
    return
  }
  lastQuickSearchKeyword.value = searchKeyword
  const requestId = ++quickSearchRequestId.value
  const options = await postJson<BusinessSelectOption[]>(provider.value.quickSearchUrl, {
    ...businessSelectRequestContext,
    ...props.requestContext,
    keyword: searchKeyword,
    pageSize: 5,
  })
  if (requestId === quickSearchRequestId.value) {
    quickOptions.value = options.slice(0, 5)
  }
}

function handleKeywordInput(event: Event) {
  const nextKeyword = (event.target as HTMLInputElement).value
  if (nextKeyword === '' && hasValue.value) {
    clearSelection()
    return
  }
  keyword.value = nextKeyword
  void handleQuickSearch()
}

function handleSelect(option: BusinessSelectOption) {
  if (multiple.value && dialogOpen.value) {
    toggleDialogSelection(option.id)
    return
  }
  if (multiple.value) {
    keyword.value = ''
    quickOptions.value = []
    emit('selected-multiple', [option])
    return
  }
  displayText.value = option.label ?? option.name ?? option.code ?? ''
  keyword.value = displayText.value
  quickOptions.value = []
  lastQuickSearchKeyword.value = null
  closeDialog()
  emit('update:modelValue', option.id)
  emit('selected', option)
}

function toggleDialogSelection(id: string | number) {
  selectedDialogIds.value = selectedDialogIds.value.includes(id)
    ? selectedDialogIds.value.filter(item => item !== id)
    : [...selectedDialogIds.value, id]
}

function isDialogSelected(id: string | number) {
  return selectedDialogIds.value.includes(id)
}

function confirmDialogSelection() {
  const selectedOptions = dialogOptions.value.filter(item => selectedDialogIds.value.includes(item.id))
  if (selectedOptions.length === 0) {
    return
  }
  if (multiple.value) {
    displayText.value = selectedOptions.map(item => item.label ?? item.name ?? item.code ?? item.id).join('，')
    keyword.value = displayText.value
    quickOptions.value = []
    closeDialog()
    emit('selected-multiple', selectedOptions)
    return
  }
  handleSelect(selectedOptions[0])
}

async function searchDialogOptions() {
  dialogLoading.value = true
  try {
    const result = await postJson<BusinessSelectDialogResult>(provider.value.dialogSearchUrl, {
      ...businessSelectRequestContext,
      ...props.requestContext,
      keyword: dialogKeyword.value.trim(),
      pageNum: 1,
      pageSize: 20,
    })
    dialogHeaders.value = result.headList?.length ? result.headList : defaultDialogHeaders()
    dialogOptions.value = result.list ?? []
  } finally {
    dialogLoading.value = false
  }
}

async function openDialog() {
  dialogKeyword.value = ''
  dialogHeaders.value = defaultDialogHeaders()
  dialogOptions.value = []
  selectedDialogIds.value = []
  dialogOpen.value = true
  await searchDialogOptions()
}

function closeDialog() {
  dialogOpen.value = false
  dialogLoading.value = false
  dialogKeyword.value = ''
  dialogOptions.value = []
  dialogHeaders.value = []
  selectedDialogIds.value = []
}

function clearSelection() {
  displayText.value = ''
  keyword.value = ''
  quickOptions.value = []
  lastQuickSearchKeyword.value = null
  emit('update:modelValue', null)
  emit('cleared')
}

function handleFocusOut(event: FocusEvent) {
  window.setTimeout(() => {
    const nextFocusedElement = event.relatedTarget
    if (nextFocusedElement instanceof Node && selectorRoot.value?.contains(nextFocusedElement)) {
      return
    }
    quickOptions.value = []
    lastQuickSearchKeyword.value = null
  }, 0)
}

function defaultDialogHeaders(): HeaderField[] {
  return [
    { attr: 'code', attrName: '编码', fieldType: '1', required: 0, editable: 1, itemList: [] },
    { attr: 'name', attrName: '名称', fieldType: '1', required: 0, editable: 1, itemList: [] },
  ]
}

function renderDialogCell(item: BusinessSelectOption, attr: string) {
  if (attr === 'code') {
    return item.code ?? '—'
  }
  if (attr === 'name') {
    return item.name ?? item.label ?? '—'
  }
  return item.label ?? item.name ?? item.code ?? item.id
}

async function postJson<T>(url: string, payload: unknown) {
  return post<T>(url, payload as Record<string, unknown>)
}
</script>

<template>
  <div ref="selectorRoot" class="business-select-field" @focusout="handleFocusOut">
    <div class="business-select-field__input-wrap">
      <input
        :value="keyword || displayText"
        :data-field="dataField"
        class="field business-select-field__input"
        :disabled="disabled"
        :placeholder="inputPlaceholder"
        type="text"
        @blur="handleFocusOut"
        @click="handleDefaultQuickSearch"
        @focus="handleDefaultQuickSearch"
        @input="handleKeywordInput"
      />
      <div class="business-select-field__actions">
        <el-tooltip v-if="hasValue" content="清空已选内容" placement="top">
          <el-button
            :icon="CircleClose"
            aria-label="清空已选内容"
            circle
            class="business-select-field__action-button business-select-field__action-button--clear"
            data-action="clear-business-select"
            :disabled="disabled"
            text
            native-type="button"
            @click="clearSelection"
          />
        </el-tooltip>
        <el-tooltip content="从列表选择" placement="top">
          <el-button
            :icon="MoreFilled"
            aria-label="从列表选择"
            circle
            class="business-select-field__action-button"
            data-action="open-business-select"
            :disabled="disabled"
            text
            native-type="button"
            @click="openDialog"
          />
        </el-tooltip>
      </div>
    </div>

    <div v-if="quickOptions.length > 0" class="business-select-field__dropdown">
      <button
        v-for="item in quickOptions"
        :key="String(item.id)"
        class="business-select-field__option"
        :data-option-id="String(item.id)"
        type="button"
        @click="handleSelect(item)"
      >
        {{ item.label ?? item.name ?? item.code ?? item.id }}
      </button>
    </div>

    <div v-if="dialogOpen" class="business-select-field__dialog-mask" @click.self="closeDialog">
      <div class="business-select-field__dialog">
        <div class="section-head business-select-field__dialog-head">
          <h3>{{ dialogTitle }}</h3>
          <button class="ghost-btn" data-action="close-business-select" type="button" @click="closeDialog">关闭</button>
        </div>
        <div class="business-select-field__dialog-toolbar">
          <input
            :value="dialogKeyword"
            data-field="dialog-keyword"
            class="field"
            placeholder="请输入关键字"
            type="text"
            @input="dialogKeyword = ($event.target as HTMLInputElement).value"
          />
          <button class="ghost-btn" data-action="search-business-select" type="button" @click="searchDialogOptions">查询</button>
        </div>
        <div v-if="dialogLoading" class="business-select-field__dialog-state">加载中</div>
        <template v-else>
          <div class="business-select-field__dialog-table-head">
            <span v-for="header in dialogHeaders" :key="header.attr">{{ header.attrName }}</span>
          </div>
          <div v-if="dialogOptions.length === 0" class="business-select-field__dialog-state">暂无数据</div>
          <div v-else class="business-select-field__dialog-list">
            <button
              v-for="item in dialogOptions"
              :key="String(item.id)"
              :class="['business-select-field__dialog-option', { 'business-select-field__dialog-option--selected': isDialogSelected(item.id) }]"
              :data-dialog-option-id="String(item.id)"
              type="button"
              @click="handleSelect(item)"
            >
              <span v-if="multiple" class="business-select-field__dialog-check">{{ isDialogSelected(item.id) ? '✓' : '□' }}</span>
              <span v-for="header in dialogHeaders" :key="`${String(item.id)}-${header.attr}`">{{ renderDialogCell(item, header.attr) }}</span>
            </button>
          </div>
          <div v-if="multiple" class="business-select-field__dialog-footer">
            <span class="business-select-field__dialog-selection">已选 {{ selectedDialogIds.length }} 项</span>
            <button class="brand-btn" data-action="confirm-business-select" type="button" :disabled="selectedDialogIds.length === 0" @click="confirmDialogSelection">确定</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.business-select-field {
  position: relative;
  display: grid;
  gap: 8px;
}

.business-select-field__input-wrap {
  position: relative;
}

.business-select-field__input {
  min-width: 0;
  padding-right: 76px;
}

.business-select-field__actions {
  position: absolute;
  top: 50%;
  right: 6px;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  transform: translateY(-50%);
}

.business-select-field__action-button {
  width: 28px;
  height: 28px;
  color: #64748b;
}

.business-select-field__action-button:hover,
.business-select-field__action-button:focus-visible {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.business-select-field__action-button--clear:hover,
.business-select-field__action-button--clear:focus-visible {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-9);
}

.business-select-field__dialog-list {
  display: grid;
  gap: 6px;
}

.business-select-field__dropdown {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  left: 0;
  z-index: 20;
  display: grid;
  max-height: 240px;
  gap: 6px;
  padding: 6px;
  overflow: auto;
  border: 1px solid #dbe3f0;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 12px 24px rgb(15 23 42 / 14%);
}

.business-select-field__option,
.business-select-field__dialog-option {
  padding: 8px 12px;
  border: 1px solid #dbe3f0;
  border-radius: 10px;
  background: #fff;
  text-align: left;
}

.business-select-field__dialog-option--selected {
  border-color: #2563eb;
  background: #eff6ff;
}

.business-select-field__dialog-check {
  color: #2563eb;
  font-weight: 700;
}

.business-select-field__dialog-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
}

.business-select-field__dialog-selection {
  color: #64748b;
  font-size: 13px;
}

.business-select-field__dialog-mask {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.35);
}

.business-select-field__dialog {
  width: min(720px, calc(100vw - 48px));
  max-height: calc(100vh - 80px);
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  overflow: auto;
}

.business-select-field__dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.business-select-field__dialog-toolbar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  margin: 12px 0;
}

.business-select-field__dialog-table-head,
.business-select-field__dialog-option {
  display: grid;
  grid-template-columns: minmax(140px, 1fr) minmax(180px, 1fr);
  gap: 12px;
}

.business-select-field__dialog-table-head {
  padding: 8px 12px;
  color: #475569;
  font-weight: 600;
}

.business-select-field__dialog-state {
  color: #64748b;
}
</style>
