<script setup lang="ts">
import { computed } from 'vue'
import type { SaveItemFormData } from '../list/types'
import { ensureSectionRows, groupFieldsBySection } from './formSchema'
import DynamicFormField from './DynamicFormField.vue'

const props = defineProps<{
  headList: Parameters<typeof groupFieldsBySection>[0]
  formData: SaveItemFormData
}>()

const sections = computed(() => groupFieldsBySection(props.headList))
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
          v-for="(_, rowIndex) in ensureSectionRows(formData, section.key, section.fields)"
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
    </section>
  </div>
</template>
