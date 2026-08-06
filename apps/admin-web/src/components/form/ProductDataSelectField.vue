<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ApiEnvelope, BusinessSelectDialogResult, BusinessSelectOption, HeaderField, ProductSelectConfig } from '../list/types'
import { productSelectApi } from './productSelectApi'

const props = withDefaults(defineProps<{
  modelValue: string | number | null | undefined
  dataField: string
  config: ProductSelectConfig
  disabled?: boolean
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number | null]
  selected: [option: BusinessSelectOption]
  'selected-multiple': [options: BusinessSelectOption[]]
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

const inputPlaceholder = computed(() => props.config.placeholder ?? '请选择产品')
const dialogTitle = computed(() => props.config.dialogTitle ?? '选择产品')
const multiple = computed(() => props.config.multiple === true)
const hasValue = computed(() => props.modelValue !== null && props.modelValue !== undefined && props.modelValue !== '')

watch(
  () => props.modelValue,
  async value => {
    if (value === null || value === undefined || value === '') {
      displayText.value = ''
      return
    }
    const option = await postJson<BusinessSelectOption | null>(productSelectApi.getById, {
      ...(props.config.requestPayload ?? {}),
      id: value,
    })
    displayText.value = option?.label ?? option?.name ?? option?.code ?? ''
  },
  { immediate: true },
)

async function handleQuickSearch() {
  if (!keyword.value.trim()) {
    quickOptions.value = []
    return
  }
  quickOptions.value = await postJson<BusinessSelectOption[]>(productSelectApi.quickSearch, {
    ...(props.config.requestPayload ?? {}),
    keyword: keyword.value.trim(),
  })
}

function handleSelect(option: BusinessSelectOption) {
  if (multiple.value && dialogOpen.value) {
    toggleDialogSelection(option.id)
    return
  }
  if (multiple.value) {
    quickOptions.value = []
    keyword.value = ''
    emit('selected-multiple', [option])
    return
  }
  displayText.value = option.label ?? option.name ?? option.code ?? ''
  keyword.value = displayText.value
  quickOptions.value = []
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
  const options = dialogOptions.value.filter(item => selectedDialogIds.value.includes(item.id))
  if (options.length === 0) {
    return
  }
  if (multiple.value) {
    closeDialog()
    emit('selected-multiple', options)
    return
  }
  handleSelect(options[0])
}

async function searchDialogOptions() {
  dialogLoading.value = true
  try {
    const result = await postJson<BusinessSelectDialogResult>(productSelectApi.dialogSearch, {
      ...(props.config.requestPayload ?? {}),
      keyword: dialogKeyword.value.trim(),
      pageNum: 1,
      pageSize: 20,
    })
    dialogHeaders.value = result.headList ?? []
    dialogOptions.value = result.list ?? []
  } finally {
    dialogLoading.value = false
  }
}

async function openDialog() {
  dialogKeyword.value = ''
  dialogOptions.value = []
  dialogHeaders.value = []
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
  emit('update:modelValue', null)
}

function readOptionCell(option: BusinessSelectOption, attr: string) {
  const directValue = option[attr as keyof BusinessSelectOption]
  if (directValue !== undefined && directValue !== null && directValue !== '') {
    return String(directValue)
  }
  const patchValue = option.linePatch?.[attr]
  return patchValue === undefined || patchValue === null || patchValue === '' ? '—' : String(patchValue)
}

async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }
  const result = await response.json() as ApiEnvelope<T>
  if (result.success === false) {
    throw new Error(result.message)
  }
  return result.data
}
</script>

<template>
  <div class="product-select-field">
    <div class="product-select-field__input-wrap">
      <input
        :value="keyword || displayText"
        :data-field="dataField"
        class="field product-select-field__input"
        :disabled="disabled"
        :placeholder="inputPlaceholder"
        type="text"
        @input="keyword = ($event.target as HTMLInputElement).value"
        @change="handleQuickSearch"
      />
      <div class="product-select-field__actions">
        <button v-if="hasValue" class="product-select-field__clear" :disabled="disabled" type="button" @click="clearSelection">×</button>
        <button class="ghost-btn" data-action="open-product-select" :disabled="disabled" type="button" @click="openDialog">选择</button>
      </div>
    </div>

    <div v-if="quickOptions.length" class="product-select-field__quick-list">
      <button v-for="option in quickOptions" :key="String(option.id)" type="button" @click="handleSelect(option)">
        {{ option.label ?? option.name ?? option.code ?? option.id }}
      </button>
    </div>

    <div v-if="dialogOpen" class="product-select-field__mask" @click.self="closeDialog">
      <section class="product-select-field__dialog">
        <header class="product-select-field__dialog-head">
          <h3>{{ dialogTitle }}</h3>
          <button class="ghost-btn" type="button" @click="closeDialog">关闭</button>
        </header>
        <div class="product-select-field__toolbar">
          <input :value="dialogKeyword" class="field" placeholder="编码、名称、助记码或条码" type="text" @input="dialogKeyword = ($event.target as HTMLInputElement).value" />
          <button class="ghost-btn" type="button" @click="searchDialogOptions">查询</button>
        </div>
        <div v-if="dialogLoading" class="product-select-field__state">加载中</div>
        <div v-else class="product-select-field__table-wrap">
          <table class="data-table product-select-field__table">
            <thead>
              <tr>
                <th v-if="multiple">选择</th>
                <th v-for="header in dialogHeaders" :key="header.attr">{{ header.attrName }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="dialogOptions.length === 0"><td :colspan="dialogHeaders.length + (multiple ? 1 : 0)" class="product-select-field__state">暂无数据</td></tr>
              <tr v-for="option in dialogOptions" :key="String(option.id)" :class="{ 'product-select-field__row--selected': isDialogSelected(option.id) }" :data-dialog-option-id="String(option.id)" @click="handleSelect(option)">
                <td v-if="multiple"><input :checked="isDialogSelected(option.id)" type="checkbox" tabindex="-1" /></td>
                <td v-for="header in dialogHeaders" :key="`${String(option.id)}-${header.attr}`">{{ readOptionCell(option, header.attr) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <footer v-if="multiple" class="product-select-field__footer">
          <span>已选 {{ selectedDialogIds.length }} 项</span>
          <button class="brand-btn" data-action="confirm-product-select" :disabled="selectedDialogIds.length === 0" type="button" @click="confirmDialogSelection">确定</button>
        </footer>
      </section>
    </div>
  </div>
</template>

<style scoped>
.product-select-field { position: relative; }
.product-select-field__input-wrap { position: relative; }
.product-select-field__input { padding-right: 112px; }
.product-select-field__actions { position: absolute; top: 50%; right: 6px; display: flex; align-items: center; gap: 4px; transform: translateY(-50%); }
.product-select-field__clear { border: 0; background: transparent; color: #94a3b8; font-size: 18px; }
.product-select-field__quick-list { position: absolute; z-index: 3; width: 100%; border: 1px solid #dbe3f0; background: #fff; }
.product-select-field__quick-list button { width: 100%; padding: 6px 10px; border: 0; background: #fff; text-align: left; }
.product-select-field__mask { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; background: rgba(15, 23, 42, .35); }
.product-select-field__dialog { width: min(1180px, calc(100vw - 32px)); max-height: calc(100vh - 32px); padding: 16px; overflow: auto; background: #fff; border-radius: 8px; }
.product-select-field__dialog-head, .product-select-field__footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.product-select-field__dialog-head h3 { margin: 0; }
.product-select-field__toolbar { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; margin: 12px 0; }
.product-select-field__table-wrap { overflow: auto; }
.product-select-field__table { min-width: 720px; }
.product-select-field__table tbody tr { cursor: pointer; }
.product-select-field__row--selected { background: #eff6ff; }
.product-select-field__state { padding: 18px; color: #64748b; text-align: center; }
.product-select-field__footer { margin-top: 12px; }
</style>
