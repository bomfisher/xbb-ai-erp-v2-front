<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import DynamicFormField from '../../../components/form/DynamicFormField.vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import type { SaveItemFormData } from '../../../components/list/types'
import {
  createEmptyProductSku,
  fetchProductCreatePayload,
  fetchProductDraftList,
  fetchProductUpdatePayload,
  fromProductDraftDetail,
  loadProductDraft,
  normalizeProductFormData,
  saveProductAndSubmit,
  saveProductDraft,
  splitProductFields,
  toDynamicFormData,
  type ProductDraftListItem,
  type ProductDraftMeta,
  type ProductDrawerMode,
  type ProductSaveFormData,
  type ProductSaveItemPayload,
} from './productCreate'

const props = withDefaults(defineProps<{
  open: boolean
  mode?: ProductDrawerMode
  productId?: number | string
}>(), {
  mode: 'create',
  productId: undefined,
})

const emit = defineEmits<{
  close: []
  saved: []
}>()

const loading = ref(false)
const loadErrorMessage = ref('')
const actionErrorMessage = ref('')
const actionLoading = ref(false)
const payload = ref<ProductSaveItemPayload | null>(null)
const formData = ref<ProductSaveFormData>(normalizeProductFormData())
const draftMeta = ref<ProductDraftMeta>({})
const draftListVisible = ref(false)
const draftListLoading = ref(false)
const draftItems = ref<ProductDraftListItem[]>([])
const toastTimer = ref<number | null>(null)

const footerDisabled = computed(() => loading.value || actionLoading.value)
const drawerTitle = computed(() => props.mode === 'edit' ? '商品编辑' : '商品新建')
const drawerDescription = computed(() => props.mode === 'edit' ? '侧开抽屉承载商品编辑表单。' : '侧开抽屉承载商品新建表单。')
const mainFields = computed(() => splitProductFields(payload.value?.headList ?? []).mainFields)
const skuFields = computed(() => splitProductFields(payload.value?.headList ?? []).skuFields)
const dynamicFormData = computed(() => toDynamicFormData(formData.value))
const enableSpecEnabled = computed(() => String(formData.value.main.enableSpec ?? '0') === '1')
const canAddSku = computed(() => enableSpecEnabled.value)
const canRemoveSku = computed(() => enableSpecEnabled.value && formData.value.skus.length > 1)

function clearToastTimer() {
  if (toastTimer.value !== null) {
    window.clearTimeout(toastTimer.value)
    toastTimer.value = null
  }
}

function hideActionToast() {
  clearToastTimer()
  actionErrorMessage.value = ''
}

function showActionToast(message: string) {
  clearToastTimer()
  actionErrorMessage.value = message
  toastTimer.value = window.setTimeout(() => {
    actionErrorMessage.value = ''
    toastTimer.value = null
  }, 3000)
}

async function loadPayload() {
  loading.value = true
  loadErrorMessage.value = ''
  hideActionToast()
  payload.value = null
  draftMeta.value = {}

  try {
    payload.value = props.mode === 'edit'
      ? await fetchProductUpdatePayload(props.productId ?? '')
      : await fetchProductCreatePayload()
    formData.value = normalizeProductFormData(payload.value.data)
  } catch (error) {
    loadErrorMessage.value = error instanceof Error ? error.message : (props.mode === 'edit' ? '商品编辑页加载失败' : '商品新建页加载失败')
  } finally {
    loading.value = false
  }
}

function handleAddSku() {
  if (!canAddSku.value) {
    showActionToast('未启用规格时仅允许一条SKU')
    return
  }
  formData.value.skus.push(createEmptyProductSku())
}

function handleRemoveSku(index: number) {
  formData.value.skus.splice(index, 1)
  if (formData.value.skus.length === 0) {
    formData.value.skus.push(createEmptyProductSku())
  }
}

async function handleSaveDraft() {
  actionLoading.value = true
  hideActionToast()
  try {
    const result = await saveProductDraft(formData.value, draftMeta.value)
    draftMeta.value = { ...draftMeta.value, draftId: result.draftId }
  } catch (error) {
    showActionToast(error instanceof Error ? error.message : '保存草稿失败')
  } finally {
    actionLoading.value = false
  }
}

async function handleSaveAndSubmit() {
  actionLoading.value = true
  hideActionToast()
  try {
    await saveProductAndSubmit(formData.value, draftMeta.value)
    emit('saved')
    emit('close')
  } catch (error) {
    showActionToast(error instanceof Error ? error.message : '正式保存失败')
  } finally {
    actionLoading.value = false
  }
}

async function handleViewDrafts() {
  draftListLoading.value = true
  draftListVisible.value = true
  hideActionToast()
  try {
    draftItems.value = await fetchProductDraftList()
  } catch (error) {
    showActionToast(error instanceof Error ? error.message : '草稿列表加载失败')
  } finally {
    draftListLoading.value = false
  }
}

async function handleLoadDraft(draftId: number) {
  actionLoading.value = true
  hideActionToast()
  try {
    const detail = await loadProductDraft(draftId)
    const loaded = fromProductDraftDetail(detail)
    formData.value = loaded.formData
    draftMeta.value = loaded.draftMeta
    draftListVisible.value = false
  } catch (error) {
    showActionToast(error instanceof Error ? error.message : '载入草稿失败')
  } finally {
    actionLoading.value = false
  }
}

watch(
  () => formData.value.main.enableSpec,
  value => {
    if (String(value ?? '0') === '1') {
      if (formData.value.skus.length === 0) {
        formData.value.skus.push(createEmptyProductSku())
      }
      return
    }
    if (formData.value.skus.length === 0) {
      formData.value.skus.push(createEmptyProductSku())
      return
    }
    if (formData.value.skus.length > 1) {
      formData.value.skus = [formData.value.skus[0]]
    }
  },
)

watch(
  () => props.open,
  open => {
    if (open) {
      void loadPayload()
    } else {
      hideActionToast()
      draftListVisible.value = false
    }
  },
)

onMounted(() => {
  if (props.open) {
    void loadPayload()
  }
})

onBeforeUnmount(() => {
  clearToastTimer()
})
</script>

<template>
  <FormDrawerShell
    :open="open"
    :title="drawerTitle"
    :description="drawerDescription"
    :loading="loading"
    :error-message="loadErrorMessage"
    @close="emit('close')"
  >
    <div v-if="payload" class="product-create-drawer">
      <section class="surface-card dynamic-form__section">
        <div class="section-head">
          <h3>基础信息</h3>
        </div>
        <div class="form-grid">
          <DynamicFormField
            v-for="field in mainFields"
            :key="field.attr"
            :field="field"
            :form-data="dynamicFormData as SaveItemFormData"
          />
        </div>
      </section>

      <section class="surface-card dynamic-form__section">
        <div class="toolbar-row product-create-drawer__sku-head">
          <div class="section-head">
            <h3>SKU信息</h3>
            <p>{{ enableSpecEnabled ? '已启用多规格，可维护多条SKU。' : '默认单规格模式，仅保留一条SKU。' }}</p>
          </div>
          <button class="ghost-btn" data-action="add-sku-row" :disabled="!canAddSku" type="button" @click="handleAddSku">添加SKU</button>
        </div>

        <div
          v-for="(sku, rowIndex) in formData.skus"
          :key="`sku-${rowIndex}-${sku.skuId ?? 'new'}`"
          class="product-create-drawer__sku-row"
        >
          <div class="product-create-drawer__sku-row-head">
            <span>SKU {{ rowIndex + 1 }}</span>
            <button class="ghost-btn" :data-action="`remove-sku-row-${rowIndex}`" :disabled="!canRemoveSku" type="button" @click="handleRemoveSku(rowIndex)">删除SKU</button>
          </div>
          <div class="form-grid">
            <DynamicFormField
              v-for="field in skuFields"
              :key="`${field.attr}-${rowIndex}`"
              :field="field"
              :form-data="dynamicFormData as SaveItemFormData"
              :row-index="rowIndex"
            />
          </div>
        </div>
      </section>
    </div>

    <template #header-actions>
      <div class="product-create-drawer__actions">
        <button class="ghost-btn" data-action="view-drafts" :disabled="footerDisabled" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" :disabled="footerDisabled" type="button" @click="handleSaveDraft">保存草稿</button>
        <button class="brand-btn" data-action="save-submit" :disabled="footerDisabled" type="button" @click="handleSaveAndSubmit">正式保存</button>

        <div v-if="actionErrorMessage" class="product-create-drawer__toast" role="alert">
          <span class="product-create-drawer__toast-message">{{ actionErrorMessage }}</span>
          <button class="product-create-drawer__toast-close" data-toast-close type="button" @click="hideActionToast">关闭</button>
        </div>
        <div v-if="draftListVisible" class="product-draft-list">
          <div v-if="draftListLoading" class="product-draft-list__state">草稿加载中</div>
          <div v-else-if="draftItems.length === 0" class="product-draft-list__state">暂无草稿</div>
          <ul v-else class="product-draft-list__items">
            <li v-for="item in draftItems" :key="String(item.draftId)">
              <button class="product-draft-list__item" :data-draft-id="String(item.draftId)" type="button" @click="handleLoadDraft(item.draftId)">
                <span class="product-draft-list__title">{{ item.draftName ?? item.draftCode ?? '未命名草稿' }}</span>
                <span class="product-draft-list__meta">{{ item.draftCode ?? '未生成草稿编码' }}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </FormDrawerShell>
</template>

<style scoped>
.product-create-drawer {
  display: grid;
  gap: 16px;
}

.product-create-drawer__sku-head {
  align-items: center;
}

.product-create-drawer__sku-row {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fafafa;
}

.product-create-drawer__sku-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.product-create-drawer__toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #fff1f2;
  color: #be123c;
}

.product-draft-list {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 280px;
  max-height: 320px;
  overflow: auto;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.12);
}

.product-draft-list__items {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.product-draft-list__item {
  display: grid;
  width: 100%;
  gap: 4px;
  padding: 10px 12px;
  text-align: left;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
}

.product-draft-list__title {
  font-weight: 600;
}

.product-draft-list__meta {
  color: #64748b;
  font-size: 12px;
}
</style>
