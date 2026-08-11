<script setup lang="ts">
import { computed } from 'vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import { createEmptySectionRow, groupFieldsBySection, resolveFieldKind } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'
import DynamicSubTableField from './DynamicSubTableField.vue'

const props = defineProps<{
  headList: HeaderField[]
  formData: SaveItemFormData
}>()

const emit = defineEmits<{
  selected: [option: BusinessSelectOption, field: HeaderField, rowIndex: number]
}>()

function forwardSelected(option: BusinessSelectOption, field: HeaderField, rowIndex: number) {
  emit('selected', option, field, rowIndex)
}

const sections = computed(() => groupFieldsBySection(props.headList))
const subTableFields = computed(() => props.headList.filter(field => resolveFieldKind(field.fieldType) === 'sub-table'))

function sectionRows(sectionKey: string): Record<string, unknown>[] {
  const rows = (props.formData as Record<string, unknown>)[sectionKey]
  return Array.isArray(rows) ? rows as Record<string, unknown>[] : []
}

function addSectionRow(sectionKey: string, fields: HeaderField[]) {
  const source = props.formData as Record<string, unknown>
  const rows = sectionRows(sectionKey)
  if (!Array.isArray(source[sectionKey])) source[sectionKey] = rows
  rows.push(createEmptySectionRow(fields))
}
</script>

<template>
  <div class="dynamic-form">
    <section v-for="section in sections" :key="section.key" class="surface-card dynamic-form__section">
      <div class="section-head">
        <h3>{{ section.title }}</h3>
      </div>

      <template v-if="section.key === 'main'">
        <div class="form-grid">
          <DynamicFormField
            v-for="field in section.fields"
            :key="field.attr"
            :field="field"
            :form-data="formData"
            @selected="forwardSelected"
          />
        </div>
      </template>

      <template v-else>
        <div class="dynamic-form__section-toolbar">
          <button class="ghost-btn" data-action="add-section-row" :data-section-key="section.key" type="button" @click="addSectionRow(section.key, section.fields)">
            新增{{ section.title }}
          </button>
        </div>
        <div v-if="sectionRows(section.key).length === 0" class="dynamic-form__section-empty">暂无{{ section.title }}</div>
        <div v-for="(_, rowIndex) in sectionRows(section.key)" :key="section.key + '-' + rowIndex" class="form-grid dynamic-form__row">
            <DynamicFormField v-for="field in section.fields" :key="field.attr + '-' + rowIndex" :field="field" :form-data="formData" :row-index="rowIndex" @selected="forwardSelected" />
        </div>
      </template>
    </section>

    <section v-for="field in subTableFields" :key="field.attr" class="surface-card dynamic-form__section">
      <div class="section-head"><h3>{{ field.attrName }}</h3></div>
      <DynamicSubTableField :field="field" :form-data="formData" />
    </section>
  </div>
</template>
