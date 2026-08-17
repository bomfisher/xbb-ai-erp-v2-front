<script setup lang="ts">
import { computed, watch } from 'vue'
import { Delete, Plus } from '@element-plus/icons-vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import DynamicFormField from './DynamicFormField.vue'

const props = withDefaults(defineProps<{
  field: HeaderField
  formData: SaveItemFormData
  disabled?: boolean
  getBusinessSelectContext?: (fieldAttr: string, formData: SaveItemFormData) => Record<string, unknown>
}>(), {
  disabled: false,
})

const emit = defineEmits<{
  cleared: [field: HeaderField, rowIndex: number]
  changed: [field: HeaderField, value: unknown, previousValue: unknown, rowIndex: number]
}>()

const subFields = computed(() => props.field.subField ?? [])
const rows = computed(() => {
  const collection = (props.formData as Record<string, unknown>)[props.field.attr]
  return Array.isArray(collection) ? collection as Record<string, unknown>[] : []
})

function ensureRows() {
  const source = props.formData as Record<string, unknown>
  if (!Array.isArray(source[props.field.attr])) {
    source[props.field.attr] = []
  }
  return source[props.field.attr] as Record<string, unknown>[]
}

function createRow() {
  return subFields.value.reduce<Record<string, unknown>>((row, subField) => {
    row[subField.attr] = null
    return row
  }, {})
}

function addRow() {
  ensureRows().push(createRow())
}

watch(() => rows.value.length, rowCount => {
  if (rowCount === 0 && subFields.value.some(field => field.fieldType === '50')) addRow()
}, { immediate: true })

function removeRow(rowIndex: number) {
  ensureRows().splice(rowIndex, 1)
}

function isEmptyRow(row: Record<string, unknown>) {
  return Object.values(row).every(value => value === null || value === undefined || value === '')
}

function applySelection(row: Record<string, unknown>, subField: HeaderField, option: BusinessSelectOption) {
  if (option.linePatch) {
    Object.assign(row, option.linePatch)
  }
  if (row[subField.attr] === null || row[subField.attr] === undefined || row[subField.attr] === '') {
    row[subField.attr] = option.id
  }
}

function handleSelectedMultiple(options: BusinessSelectOption[], subField: HeaderField, rowIndex: number) {
  if (options.length === 0) {
    return
  }
  const collection = ensureRows()
  const currentRow = collection[rowIndex]
  if (currentRow && isEmptyRow(currentRow)) {
    applySelection(currentRow, subField, options[0])
    options.slice(1).forEach(option => {
      const row = createRow()
      applySelection(row, subField, option)
      collection.push(row)
    })
    return
  }
  options.forEach(option => {
    const row = createRow()
    applySelection(row, subField, option)
    collection.push(row)
  })
}

function handleCleared(field: HeaderField, rowIndex: number) {
  emit('cleared', field, rowIndex)
}

function handleChanged(field: HeaderField, value: unknown, previousValue: unknown, rowIndex: number) {
  emit('changed', field, value, previousValue, rowIndex)
}
</script>

<template>
  <div class="dynamic-sub-table-field">
    <div v-if="rows.length === 0" class="dynamic-sub-table-field__empty">
      <span>暂无{{ field.attrName }}</span>
      <el-button
        :icon="Plus"
        aria-label="新增子档"
        class="dynamic-sub-table-field__empty-add-button"
        :data-action="`add-sub-row-${field.attr}`"
        :disabled="disabled || field.editable !== 1"
        native-type="button"
        type="primary"
        @click="addRow"
      >新增{{ field.attrName }}</el-button>
    </div>
    <div v-else class="dynamic-sub-table-field__table-wrap">
      <table class="data-table dynamic-sub-table-field__table">
        <thead>
          <tr>
            <th>行号</th>
            <th v-for="subField in subFields" :key="subField.attr">{{ subField.attrName }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in rows" :key="`${field.attr}-${rowIndex}`">
            <td class="dynamic-sub-table-field__sequence-cell">
              <span>{{ rowIndex + 1 }}</span>
              <el-tooltip content="新增子档" placement="top">
                <el-button
                :icon="Plus"
                aria-label="新增子档"
                circle
                class="dynamic-sub-table-field__action-button"
                :data-action="`add-sub-row-${field.attr}`"
                :disabled="disabled || field.editable !== 1"
                native-type="button"
                text
                @click="addRow"
                />
              </el-tooltip>
              <el-tooltip content="删除子档" placement="top">
                <el-button
                :icon="Delete"
                aria-label="删除子档"
                circle
                class="dynamic-sub-table-field__action-button dynamic-sub-table-field__action-button--danger"
                :data-action="`remove-sub-row-${field.attr}-${rowIndex}`"
                :disabled="disabled || field.editable !== 1"
                native-type="button"
                text
                @click="removeRow(rowIndex)"
                />
              </el-tooltip>
            </td>
            <td v-for="subField in subFields" :key="`${subField.attr}-${rowIndex}`">
              <DynamicFormField
                :field="subField"
                :business-select-context="getBusinessSelectContext?.(subField.attr, formData)"
                :form-data="formData"
                :row-index="rowIndex"
                :row-data="row"
                compact
                @selected-multiple="handleSelectedMultiple($event, subField, rowIndex)"
                @cleared="handleCleared(subField, rowIndex)"
                @changed="handleChanged"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.dynamic-sub-table-field__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 76px;
  padding: 18px;
  color: #64748b;
  text-align: center;
}
.dynamic-sub-table-field__table-wrap {
  max-height: calc(48px + (6 * 76px));
  overflow-y: auto;
  overflow-x: auto;
}
.dynamic-sub-table-field__table thead th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #f8fafc;
}
.dynamic-sub-table-field__sequence-cell {
  white-space: nowrap;
}
.dynamic-sub-table-field__empty-add-button {
  margin-left: 2px;
}
.dynamic-sub-table-field__action-button {
  width: 28px;
  height: 28px;
  margin-left: 2px;
  color: #64748b;
}
.dynamic-sub-table-field__action-button:hover,
.dynamic-sub-table-field__action-button:focus-visible {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.dynamic-sub-table-field__action-button--danger:hover,
.dynamic-sub-table-field__action-button--danger:focus-visible {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-9);
}
.dynamic-sub-table-field__table { min-width: 720px; }
</style>
