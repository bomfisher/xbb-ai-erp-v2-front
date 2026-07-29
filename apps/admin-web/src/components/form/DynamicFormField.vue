<script setup lang="ts">
import { computed } from 'vue'
import type { HeaderField, SaveItemFormData } from '../list/types'
import { readFieldValue, resolveFieldKind, writeFieldValue } from './formSchema'

const props = defineProps<{
  field: HeaderField
  formData: SaveItemFormData
  rowIndex?: number
}>()

const fieldKind = computed(() => resolveFieldKind(props.field.fieldType))
const value = computed(() => readFieldValue(props.formData, props.field.attr, props.rowIndex ?? 0))
const radioValue = computed(() => String(value.value ?? '0'))

function updateValue(nextValue: string) {
  writeFieldValue(props.formData, props.field.attr, nextValue, props.rowIndex ?? 0)
}
</script>

<template>
  <div class="label-block dynamic-form__field">
    <label>
      {{ field.attrName }}
      <span v-if="field.required === 1" class="dynamic-form__required">*</span>
    </label>

    <input
      v-if="fieldKind === 'text'"
      :data-field="field.attr"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      type="text"
      @input="updateValue(($event.target as HTMLInputElement).value)"
    />

    <select
      v-else-if="fieldKind === 'select'"
      :data-field="field.attr"
      class="field"
      :value="String(value ?? '')"
      :disabled="field.editable !== 1"
      @change="updateValue(($event.target as HTMLSelectElement).value)"
    >
      <option value="">请选择</option>
      <option
        v-for="item in field.itemList"
        :key="item.itemCode ?? item.value ?? item.itemName ?? item.label ?? item.text"
        :value="item.itemCode ?? item.value ?? ''"
      >
        {{ item.itemName ?? item.label ?? item.text ?? '' }}
      </option>
    </select>

    <div v-else-if="fieldKind === 'radio'" class="dynamic-form__radio-group">
      <label class="dynamic-form__radio-option">
        <input
          :checked="radioValue === '1'"
          :data-field="field.attr"
          :disabled="field.editable !== 1"
          type="radio"
          value="1"
          @change="updateValue('1')"
        />
        是
      </label>
      <label class="dynamic-form__radio-option">
        <input
          :checked="radioValue !== '1'"
          :data-field="field.attr"
          :disabled="field.editable !== 1"
          type="radio"
          value="0"
          @change="updateValue('0')"
        />
        否
      </label>
    </div>

    <div v-else class="field dynamic-form__readonly">{{ String(value ?? '—') }}</div>
  </div>
</template>
