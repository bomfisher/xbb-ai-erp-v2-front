<script setup lang="ts">
import { computed } from 'vue'
import type { BusinessSelectOption, FormSection, HeaderField, SaveItemFormData } from '../list/types'
import { createEmptySectionRow, groupFieldsBySection, resolveFieldKind } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'
import DynamicSubTableField from './DynamicSubTableField.vue'

const props = defineProps<{
  headList: HeaderField[]
  formSections?: FormSection[]
  formData: SaveItemFormData
  getBusinessSelectContext?: (fieldAttr: string, formData: SaveItemFormData) => Record<string, unknown>
  invoiceSourceApi?: {
    listDocuments: (sourceType: string, counterpartyId?: string | number) => Promise<Array<{ id: string | number; documentNo: string; customerId?: string | number; supplierId?: string | number }>>
    previewDocument: (sourceType: string, sourceId: string | number) => Promise<{ customerId?: string | number; supplierId?: string | number; lines: Record<string, unknown>[] }>
    sourceOptions?: Array<{ label: string; value: string }>
    counterparty: 'customer' | 'supplier'
  }
}>()

const emit = defineEmits<{
  selected: [option: BusinessSelectOption, field: HeaderField, rowIndex: number]
  cleared: [field: HeaderField, rowIndex: number]
  changed: [field: HeaderField, value: unknown, previousValue: unknown, rowIndex: number]
}>()

function forwardSelected(option: BusinessSelectOption, field: HeaderField, rowIndex: number) {
  emit('selected', option, field, rowIndex)
}

function forwardCleared(field: HeaderField, rowIndex: number) {
  emit('cleared', field, rowIndex)
}

function forwardChanged(field: HeaderField, value: unknown, previousValue: unknown, rowIndex: number) {
  emit('changed', field, value, previousValue, rowIndex)
}

const hasFormSections = computed(() => Boolean(props.formSections?.length))
const sections = computed(() => groupFieldsBySection(props.headList, props.formSections))
const subTableFields = computed(() => props.headList.filter(field => resolveFieldKind(field.fieldType) === 'sub-table'))
const legacySections = computed(() => groupFieldsBySection(props.headList))

function formGridStyle(columns?: number) {
  return columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined
}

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
    <template v-if="hasFormSections">
      <section v-for="section in sections" :key="section.key" class="surface-card dynamic-form__section">
        <div class="section-head"><h3>{{ section.title }}</h3></div>
        <div v-if="section.fields.some(field => resolveFieldKind(field.fieldType) !== 'sub-table')" class="form-grid" :style="formGridStyle(section.columns)">
          <DynamicFormField
            v-for="field in section.fields.filter(field => resolveFieldKind(field.fieldType) !== 'sub-table')"
            :key="field.attr"
              :field="field"
              :business-select-context="getBusinessSelectContext?.(field.attr, formData)"
              :invoice-source-api="invoiceSourceApi"
              :form-data="formData"
            @selected="forwardSelected"
            @cleared="forwardCleared"
            @changed="forwardChanged"
          />
        </div>
        <DynamicSubTableField
          v-for="field in section.fields.filter(field => resolveFieldKind(field.fieldType) === 'sub-table')"
          :key="field.attr"
          :field="field"
          :form-data="formData"
          :get-business-select-context="getBusinessSelectContext"
          @selected="forwardSelected"
          @cleared="forwardCleared"
          @changed="forwardChanged"
        />
      </section>
    </template>

    <template v-else>
      <section v-for="section in legacySections" :key="section.key" class="surface-card dynamic-form__section">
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
              :business-select-context="getBusinessSelectContext?.(field.attr, formData)"
              @selected="forwardSelected"
              @cleared="forwardCleared"
              @changed="forwardChanged"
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
            <DynamicFormField v-for="field in section.fields" :key="field.attr + '-' + rowIndex" :field="field" :form-data="formData" :row-index="rowIndex" :business-select-context="getBusinessSelectContext?.(field.attr, formData)" @selected="forwardSelected" @cleared="forwardCleared" @changed="forwardChanged" />
          </div>
        </template>
      </section>

      <section v-for="field in subTableFields" :key="field.attr" class="surface-card dynamic-form__section">
        <div class="section-head"><h3>{{ field.attrName }}</h3></div>
        <DynamicSubTableField :field="field" :form-data="formData" :get-business-select-context="getBusinessSelectContext" @selected="forwardSelected" @cleared="forwardCleared" @changed="forwardChanged" />
      </section>
    </template>
  </div>
</template>

<style scoped>
.dynamic-form__section > .form-grid,
.dynamic-form__section > .dynamic-sub-table-field {
  margin-top: 12px;
}
@media (max-width: 720px) {
  .dynamic-form__section > .form-grid {
    grid-template-columns: 1fr !important;
  }
}
</style>
