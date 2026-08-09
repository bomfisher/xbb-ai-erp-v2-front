<script setup lang="ts">
import { computed } from 'vue'
import BusinessDataSelectField from './BusinessDataSelectField.vue'
import ProductDataSelectField from './ProductDataSelectField.vue'
import type { BusinessSelectOption, HeaderField, SaveItemFormData } from '../list/types'
import { readFieldValue, resolveFieldKind, writeFieldValue } from './formSchema'

const props = defineProps<{
  field: HeaderField
  formData: SaveItemFormData
  rowIndex?: number
  compact?: boolean
}>()

const emit = defineEmits<{
  'selected-multiple': [options: BusinessSelectOption[]]
}>()

const fieldKind = computed(() => resolveFieldKind(props.field.fieldType))
const value = computed(() => readFieldValue(props.formData, props.field.attr, props.rowIndex ?? 0))
const datePickerType = computed(() => fieldKind.value === 'date' ? 'date' : 'datetime')
const datePickerFormat = computed(() => fieldKind.value === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss')
const radioValue = computed(() => String(value.value ?? '0'))
const switchValue = computed(() => String(value.value ?? '0') === '1')

function updateValue(nextValue: string | number | null) {
  writeFieldValue(props.formData, props.field.attr, nextValue, props.rowIndex ?? 0)
}

function updateSwitchValue(nextChecked: boolean) {
  updateValue(nextChecked ? '1' : '0')
}

function handleBusinessSelect(option: BusinessSelectOption) {
  if (option.linePatch) {
    Object.entries(option.linePatch).forEach(([fieldKey, fieldValue]) => {
      const attr = fieldKey.includes('.') ? fieldKey : `${props.field.attr.startsWith('items.') ? 'items' : 'main'}.${fieldKey}`
      writeFieldValue(props.formData, attr, fieldValue, props.rowIndex ?? 0)
    })
    return
  }
  if (!props.field.attr.endsWith('Id')) {
    return
  }
  const labelAttr = props.field.attr.slice(0, -2) + 'Label'
  writeFieldValue(props.formData, labelAttr, option.label ?? option.name ?? option.code ?? '', props.rowIndex ?? 0)
}

function handleBusinessSelectMultiple(options: BusinessSelectOption[]) {
  emit('selected-multiple', options)
}
</script>

<template>
  <div :class="['label-block', 'dynamic-form__field', { 'dynamic-form__field--compact': compact }]">
    <label v-if="!compact">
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

    <ElDatePicker
      v-else-if="fieldKind === 'date' || fieldKind === 'datetime'"
      :model-value="value as string | number | null"
      :data-field="field.attr"
      :disabled="field.editable !== 1"
      :format="datePickerFormat"
      :placeholder="fieldKind === 'date' ? '请选择日期' : '请选择日期时间'"
      :type="datePickerType"
      value-format="x"
      @update:model-value="updateValue"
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

    <div v-else-if="fieldKind === 'switch'" class="dynamic-form__switch-row">
      <button
        :aria-checked="switchValue ? 'true' : 'false'"
        :class="['dynamic-form__switch', { 'dynamic-form__switch--on': switchValue }]"
        :data-field="field.attr"
        :disabled="field.editable !== 1"
        role="switch"
        type="button"
        @click="updateSwitchValue(!switchValue)"
      >
        <span class="dynamic-form__switch-handle" />
      </button>
      <span class="dynamic-form__switch-label">{{ switchValue ? '启用' : '关闭' }}</span>
    </div>

    <BusinessDataSelectField
      v-else-if="fieldKind === 'business-select' && field.businessSelectConfig"
      :model-value="value as string | number | null"
      :data-field="field.attr"
      :config="field.businessSelectConfig"
      :disabled="field.editable !== 1"
      @update:model-value="updateValue"
      @selected="handleBusinessSelect"
      @selected-multiple="handleBusinessSelectMultiple"
    />

    <div
      v-else-if="fieldKind === 'business-select'"
      class="dynamic-form__business-config-missing"
    >
      <input
        :aria-label="field.attrName"
        :data-field="field.attr"
        class="field"
        :disabled="true"
        :value="String(value ?? '')"
        placeholder="业务选择器待配置"
        type="text"
      />
      <p class="dynamic-form__field-hint" role="status">后端未返回业务选择配置，暂不能选择数据。</p>
    </div>

    <ProductDataSelectField
      v-else-if="fieldKind === 'product-select' && field.productSelectConfig"
      :model-value="value as string | number | null"
      :data-field="field.attr"
      :config="field.productSelectConfig"
      :disabled="field.editable !== 1"
      @update:model-value="updateValue"
      @selected="handleBusinessSelect"
      @selected-multiple="handleBusinessSelectMultiple"
    />

    <div v-else class="field dynamic-form__readonly">{{ String(value ?? '—') }}</div>
  </div>
</template>

<style scoped>
.dynamic-form__switch-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dynamic-form__switch {
  position: relative;
  width: 44px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #cbd5e1;
  transition: background-color 0.2s ease;
}

.dynamic-form__switch--on {
  background: #2563eb;
}

.dynamic-form__switch-handle {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #fff;
  transition: transform 0.2s ease;
}

.dynamic-form__switch--on .dynamic-form__switch-handle {
  transform: translateX(20px);
}

.dynamic-form__switch-label {
  color: #475569;
  font-size: 13px;
}

.dynamic-form__business-config-missing {
  display: grid;
  gap: 6px;
}

.dynamic-form__field-hint {
  margin: 0;
  color: #9a6700;
  font-size: 13px;
  line-height: 1.5;
}
</style>
