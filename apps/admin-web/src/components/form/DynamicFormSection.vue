<script setup lang="ts">
import { computed } from 'vue'
import type { HeaderField, SaveItemFormData } from '../list/types'
import { appendSectionRow, closeSection, getSectionRows, groupFieldsBySection, isSectionOpen, openSection } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'

const props = defineProps<{
  headList: HeaderField[]
  formData: SaveItemFormData
}>()

const sections = computed(() => groupFieldsBySection(props.headList))

function handleAddSectionRow(sectionKey: 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles', fields: HeaderField[]) {
  openSection(props.formData, sectionKey)
  if (getSectionRows(props.formData, sectionKey).length === 0) {
    appendSectionRow(props.formData, sectionKey, fields)
  }
}

function handleCloseSection(sectionKey: 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles') {
  closeSection(props.formData, sectionKey)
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
          />
        </div>
      </template>

      <template v-else>
        <div
          v-if="!isSectionOpen(formData, section.key)"
          class="dynamic-form__section-empty"
        >
          <button
            class="ghost-btn"
            data-action="add-section-row"
            :data-section-key="section.key"
            type="button"
            @click="handleAddSectionRow(section.key, section.fields)"
          >
            添加{{ section.title }}
          </button>
        </div>

        <template v-else>
          <div class="dynamic-form__section-toolbar">
            <button
              class="ghost-btn"
              data-action="close-section"
              :data-section-key="section.key"
              type="button"
              @click="handleCloseSection(section.key)"
            >
              关闭{{ section.title }}
            </button>
          </div>

          <div
            v-for="(_, rowIndex) in getSectionRows(formData, section.key)"
            :key="`${section.key}-${rowIndex}`"
            class="form-grid dynamic-form__row"
          >
            <DynamicFormField
              v-for="field in section.fields"
              :key="`${field.attr}-${rowIndex}`"
              :field="field"
              :form-data="formData"
              :row-index="rowIndex"
            />
          </div>
        </template>
      </template>
    </section>
  </div>
</template>
