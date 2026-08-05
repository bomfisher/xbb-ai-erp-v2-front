<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import BusinessDataSelectField from '../../../components/form/BusinessDataSelectField.vue'
import { saveSkuSupplierRelation, type SkuSupplierRelationDraft } from './skuSupplierRelation'

const props = withDefaults(defineProps<{
  open: boolean
  mode?: 'create' | 'edit'
  payload: SkuSupplierRelationDraft | null
  loading?: boolean
  errorMessage?: string
}>(), {
  mode: 'create',
  loading: false,
  errorMessage: '',
})

const emit = defineEmits<{
  close: []
  saved: []
}>()

const actionLoading = ref(false)
const actionErrorMessage = ref('')
const form = ref<SkuSupplierRelationDraft['data']>({
  id: undefined,
  skuId: undefined,
  supplierId: undefined,
  purchasePrice: '',
  deliveryCycleDay: '',
  minOrderQty: '',
  supplierSkuCode: '',
  defaultFlag: '0',
  enableStatus: '1',
  remark: '',
})

const drawerTitle = computed(() => props.mode === 'edit' ? '关系编辑' : '关系新建')
const drawerDescription = computed(() => props.mode === 'edit' ? '侧开抽屉承载 SKU 与供应商关系编辑表单。' : '侧开抽屉承载 SKU 与供应商关系新建表单。')
const footerDisabled = computed(() => props.loading || actionLoading.value)
const defaultEnabled = computed(() => String(form.value.defaultFlag ?? '0') === '1')
const relationEnabled = computed(() => String(form.value.enableStatus ?? '1') === '1')
const skuField = computed(() => props.payload?.headList.find(field => field.attr === 'main.skuId'))
const supplierField = computed(() => props.payload?.headList.find(field => field.attr === 'main.supplierId'))
const skuOptions = computed(() => (skuField.value?.itemList ?? []).map(item => ({
  value: item.value,
  text: item.text ?? String(item.value ?? ''),
})))

watch(
  () => [props.open, props.payload] as const,
  ([open, payload]) => {
    if (!open || !payload) {
      return
    }
    actionErrorMessage.value = ''
    form.value = {
      id: payload.data.id ?? undefined,
      skuId: payload.data.skuId ?? skuField.value?.itemList[0]?.value,
      supplierId: payload.data.supplierId ?? undefined,
      purchasePrice: payload.data.purchasePrice ?? '',
      deliveryCycleDay: payload.data.deliveryCycleDay ?? '',
      minOrderQty: payload.data.minOrderQty ?? '',
      supplierSkuCode: payload.data.supplierSkuCode ?? '',
      defaultFlag: String(payload.data.defaultFlag ?? '0'),
      enableStatus: String(payload.data.enableStatus ?? '1'),
      remark: payload.data.remark ?? '',
    }
  },
  { immediate: true },
)

function updateSwitchField(field: 'defaultFlag' | 'enableStatus', checked: boolean) {
  form.value[field] = checked ? '1' : '0'
}

async function handleSave() {
  actionLoading.value = true
  actionErrorMessage.value = ''
  try {
    await saveSkuSupplierRelation(form.value)
    emit('saved')
    emit('close')
  } catch (error) {
    actionErrorMessage.value = error instanceof Error ? error.message : '关系保存失败'
  } finally {
    actionLoading.value = false
  }
}
</script>

<template>
  <FormDrawerShell
    :open="open"
    :title="drawerTitle"
    :description="drawerDescription"
    :loading="loading"
    :error-message="errorMessage"
    @close="emit('close')"
  >
    <div v-if="payload" class="sku-supplier-relation-drawer">
      <section class="surface-card dynamic-form__section">
        <div class="section-head">
          <h3>关系信息</h3>
        </div>
        <div class="form-grid sku-supplier-relation-drawer__grid">
          <div class="label-block dynamic-form__field">
            <label>SKU</label>
            <select v-model="form.skuId" data-field="main.skuId" class="field" :disabled="footerDisabled">
              <option value="">请选择</option>
              <option v-for="item in skuOptions" :key="String(item.value)" :value="item.value">
                {{ item.text }}
              </option>
            </select>
          </div>

          <div class="label-block dynamic-form__field">
            <label>供应商</label>
            <BusinessDataSelectField
              v-if="supplierField?.businessSelectConfig"
              :model-value="form.supplierId"
              data-field="main.supplierId"
              :config="supplierField.businessSelectConfig"
              :disabled="footerDisabled"
              @update:model-value="value => form.supplierId = value"
            />
          </div>

          <div class="label-block dynamic-form__field">
            <label>采购价</label>
            <input v-model="form.purchasePrice" data-field="main.purchasePrice" class="field" :disabled="footerDisabled" type="text" />
          </div>

          <div class="label-block dynamic-form__field">
            <label>交期天数</label>
            <input v-model="form.deliveryCycleDay" data-field="main.deliveryCycleDay" class="field" :disabled="footerDisabled" type="text" />
          </div>

          <div class="label-block dynamic-form__field">
            <label>起订量</label>
            <input v-model="form.minOrderQty" data-field="main.minOrderQty" class="field" :disabled="footerDisabled" type="text" />
          </div>

          <div class="label-block dynamic-form__field">
            <label>供应商货号</label>
            <input v-model="form.supplierSkuCode" data-field="main.supplierSkuCode" class="field" :disabled="footerDisabled" type="text" />
          </div>
        </div>
      </section>

      <section class="surface-card dynamic-form__section">
        <div class="section-head">
          <h3>状态信息</h3>
        </div>
        <div class="form-grid sku-supplier-relation-drawer__grid">
          <div class="label-block dynamic-form__field">
            <label>是否默认</label>
            <div class="sku-supplier-relation-drawer__switch-row">
              <button
                :aria-checked="defaultEnabled ? 'true' : 'false'"
                :class="['sku-supplier-relation-drawer__switch', { 'sku-supplier-relation-drawer__switch--on': defaultEnabled }]"
                data-field="main.defaultFlag"
                :disabled="footerDisabled"
                role="switch"
                type="button"
                @click="updateSwitchField('defaultFlag', !defaultEnabled)"
              >
                <span class="sku-supplier-relation-drawer__switch-handle" />
              </button>
              <span>{{ defaultEnabled ? '是' : '否' }}</span>
            </div>
          </div>

          <div class="label-block dynamic-form__field">
            <label>关系状态</label>
            <div class="sku-supplier-relation-drawer__switch-row">
              <button
                :aria-checked="relationEnabled ? 'true' : 'false'"
                :class="['sku-supplier-relation-drawer__switch', { 'sku-supplier-relation-drawer__switch--on': relationEnabled }]"
                data-field="main.enableStatus"
                :disabled="footerDisabled"
                role="switch"
                type="button"
                @click="updateSwitchField('enableStatus', !relationEnabled)"
              >
                <span class="sku-supplier-relation-drawer__switch-handle" />
              </button>
              <span>{{ relationEnabled ? '启用' : '停用' }}</span>
            </div>
          </div>

          <div class="label-block dynamic-form__field sku-supplier-relation-drawer__remark">
            <label>备注</label>
            <textarea v-model="form.remark" data-field="main.remark" class="field sku-supplier-relation-drawer__textarea" :disabled="footerDisabled" rows="4" />
          </div>
        </div>
      </section>
    </div>

    <template #header-actions>
      <div class="sku-supplier-relation-drawer__actions">
        <button class="brand-btn" data-action="save-submit" :disabled="footerDisabled" type="button" @click="handleSave">保存</button>
        <div v-if="actionErrorMessage" class="sku-supplier-relation-drawer__toast" role="alert">
          <span>{{ actionErrorMessage }}</span>
        </div>
      </div>
    </template>
  </FormDrawerShell>
</template>

<style scoped>
.sku-supplier-relation-drawer {
  display: grid;
  gap: 16px;
}

.sku-supplier-relation-drawer__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.sku-supplier-relation-drawer__remark {
  grid-column: 1 / -1;
}

.sku-supplier-relation-drawer__textarea {
  min-height: 88px;
  resize: vertical;
}

.sku-supplier-relation-drawer__actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.sku-supplier-relation-drawer__toast {
  display: inline-flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 10px;
  background: #fff1f2;
  color: #be123c;
}

.sku-supplier-relation-drawer__switch-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sku-supplier-relation-drawer__switch {
  position: relative;
  width: 44px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #cbd5e1;
  transition: background-color 0.2s ease;
}

.sku-supplier-relation-drawer__switch--on {
  background: #2563eb;
}

.sku-supplier-relation-drawer__switch-handle {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 999px;
  background: #fff;
  transition: transform 0.2s ease;
}

.sku-supplier-relation-drawer__switch--on .sku-supplier-relation-drawer__switch-handle {
  transform: translateX(20px);
}
</style>
