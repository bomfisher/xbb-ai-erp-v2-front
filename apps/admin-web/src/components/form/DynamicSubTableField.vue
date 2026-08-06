<script setup lang="ts">
import { computed } from 'vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import DynamicFormField from './DynamicFormField.vue'

const props = withDefaults(defineProps<{
  field: HeaderField
  formData: SaveItemFormData
  disabled?: boolean
}>(), {
  disabled: false,
})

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

function removeRow(rowIndex: number) {
  ensureRows().splice(rowIndex, 1)
}

function nestedField(subField: HeaderField): HeaderField {
  return {
    ...subField,
    attr: `${props.field.attr}.${subField.attr}`,
  }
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
</script>

<template>
  <div class="dynamic-sub-table-field">
    <div class="dynamic-sub-table-field__toolbar action-row">
      <button
        class="ghost-btn"
        :data-action="`add-sub-row-${field.attr}`"
        :disabled="disabled || field.editable !== 1"
        type="button"
        @click="addRow"
      >
        新增{{ field.attrName }}
      </button>
    </div>

    <div v-if="rows.length === 0" class="dynamic-sub-table-field__empty">暂无{{ field.attrName }}</div>
    <div v-else class="dynamic-sub-table-field__table-wrap">
      <table class="data-table dynamic-sub-table-field__table">
        <thead>
          <tr>
            <th>行号</th>
            <th v-for="subField in subFields" :key="subField.attr">{{ subField.attrName }}</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(_, rowIndex) in rows" :key="`${field.attr}-${rowIndex}`">
            <td>{{ rowIndex + 1 }}</td>
            <td v-for="subField in subFields" :key="`${subField.attr}-${rowIndex}`">
              <DynamicFormField
                :field="nestedField(subField)"
                :form-data="formData"
                :row-index="rowIndex"
                compact
                @selected-multiple="handleSelectedMultiple($event, subField, rowIndex)"
              />
            </td>
            <td>
              <button
                class="ghost-btn"
                :disabled="disabled || field.editable !== 1"
                type="button"
                @click="removeRow(rowIndex)"
              >
                删除
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.dynamic-sub-table-field__toolbar { margin-bottom: 12px; }
.dynamic-sub-table-field__empty { padding: 18px; color: #64748b; text-align: center; }
.dynamic-sub-table-field__table-wrap { overflow: auto; }
.dynamic-sub-table-field__table { min-width: 720px; }
</style>
