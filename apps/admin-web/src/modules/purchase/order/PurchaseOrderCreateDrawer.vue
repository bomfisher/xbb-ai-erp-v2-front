<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import DynamicFormField from '../../../components/form/DynamicFormField.vue'
import DynamicSubTableField from '../../../components/form/DynamicSubTableField.vue'
import FormDrawerShell from '../../../components/form/FormDrawerShell.vue'
import type { SaveItemFormData } from '../../../components/list/types'
import {
  createDefaultPurchaseOrderFormData,
  fetchPurchaseOrderCreatePayload,
  fetchPurchaseOrderDraftList,
  fetchPurchaseOrderUpdatePayload,
  fromPurchaseOrderDraftDetail,
  loadPurchaseOrderDraft,
  normalizePurchaseOrderFormData,
  savePurchaseOrderAndSubmit,
  savePurchaseOrderDraft,
} from './orderCreate'
import type { PurchaseOrderDrawerMode, PurchaseOrderFormData, PurchaseOrderSaveItemPayload } from './orderCreate'

const props = withDefaults(defineProps<{
  open: boolean
  mode?: PurchaseOrderDrawerMode
  orderId?: number | string
}>(), {
  mode: 'create',
  orderId: undefined,
})

const emit = defineEmits<{
  close: []
  saved: []
}>()

const loading = ref(false)
const loadErrorMessage = ref('')
const actionErrorMessage = ref('')
const payload = ref<PurchaseOrderSaveItemPayload | null>(null)
const actionLoading = ref(false)
const draftListVisible = ref(false)
const draftListLoading = ref(false)
const draftItems = ref<Array<{ draftCode: string; draftTitle?: string; orderNo?: string; vendorId?: number | string; updatedTime?: number }>>([])
const draftMeta = ref<{ draftCode?: string; draftTitle?: string; updatedTime?: number }>({})
const formData = ref<PurchaseOrderFormData>(createDefaultPurchaseOrderFormData())
const toastTimer = ref<number | null>(null)

const footerDisabled = computed(() => loading.value || actionLoading.value)
const drawerTitle = computed(() => props.mode === 'edit' ? '采购订单编辑' : '采购订单新建')
const drawerDescription = computed(() => props.mode === 'edit' ? '全屏弹窗承载采购订单编辑表单。' : '全屏弹窗承载采购订单新建表单。')
const mainFields = computed(() => (payload.value?.headList ?? []).filter(field => field.attr.startsWith('main.')))
const itemContainers = computed(() => (payload.value?.headList ?? []).filter(field => field.fieldType === '50' && (field.subField?.length ?? 0) > 0))
const dynamicFormData = computed(() => formData.value as unknown as SaveItemFormData)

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

function ensureItemSectionVisible() {
  formData.value.sectionState.items = 1
}

function closeItemSection() {
  formData.value.sectionState.items = 0
}

async function loadPayload() {
  loading.value = true
  loadErrorMessage.value = ''
  hideActionToast()
  payload.value = null
  draftMeta.value = {}

  try {
    payload.value = props.mode === 'edit'
      ? await fetchPurchaseOrderUpdatePayload(String(props.orderId ?? ''))
      : await fetchPurchaseOrderCreatePayload()
    formData.value = normalizePurchaseOrderFormData(payload.value.data)
  } catch (error) {
    loadErrorMessage.value = error instanceof Error ? error.message : (props.mode === 'edit' ? '采购订单编辑页加载失败' : '采购订单新建页加载失败')
  } finally {
    loading.value = false
  }
}

async function handleSaveDraft() {
  actionLoading.value = true
  hideActionToast()
  try {
    const result = await savePurchaseOrderDraft(formData.value, draftMeta.value)
    draftMeta.value = { ...draftMeta.value, draftCode: result.draftCode }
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
    await savePurchaseOrderAndSubmit(formData.value, draftMeta.value)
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
    draftItems.value = await fetchPurchaseOrderDraftList()
  } catch (error) {
    showActionToast(error instanceof Error ? error.message : '草稿列表加载失败')
  } finally {
    draftListLoading.value = false
  }
}

async function handleLoadDraft(draftCode: string) {
  actionLoading.value = true
  hideActionToast()
  try {
    const detail = await loadPurchaseOrderDraft(draftCode)
    const loaded = fromPurchaseOrderDraftDetail(detail)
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
    <div v-if="payload" class="purchase-order-create-drawer">
      <section class="surface-card purchase-order-create-drawer__section">
        <div class="section-head">
          <h3>基础信息</h3>
        </div>
        <div class="form-grid">
          <DynamicFormField
            v-for="field in mainFields"
            :key="field.attr"
            :field="field"
            :form-data="dynamicFormData"
          />
        </div>
      </section>

      <section class="surface-card purchase-order-create-drawer__section">
        <div class="section-head">
          <h3>订单明细</h3>
        </div>

        <div v-if="formData.sectionState.items !== 1" class="purchase-order-create-drawer__items-empty">
          <button class="ghost-btn" type="button" data-action="open-items" :disabled="footerDisabled" @click="ensureItemSectionVisible">添加订单明细</button>
        </div>

        <template v-else>
          <div class="purchase-order-create-drawer__items-toolbar action-row">
            <button class="ghost-btn" type="button" data-action="close-items" :disabled="footerDisabled" @click="closeItemSection">关闭明细</button>
          </div>

          <DynamicSubTableField
            v-for="field in itemContainers"
            :key="field.attr"
            :disabled="footerDisabled"
            :field="field"
            :form-data="dynamicFormData"
          />
        </template>
      </section>
    </div>

    <template #header-actions>
      <div class="purchase-order-create-drawer__actions">
        <button class="ghost-btn" data-action="view-drafts" :disabled="footerDisabled" type="button" @click="handleViewDrafts">查看草稿</button>
        <button class="ghost-btn" data-action="save-draft" :disabled="footerDisabled" type="button" @click="handleSaveDraft">保存草稿</button>
        <button class="brand-btn" data-action="save-submit" :disabled="footerDisabled" type="button" @click="handleSaveAndSubmit">正式保存</button>

        <div v-if="actionErrorMessage" class="purchase-order-create-drawer__toast" role="alert">
          <span class="purchase-order-create-drawer__toast-message">{{ actionErrorMessage }}</span>
          <button class="purchase-order-create-drawer__toast-close" data-toast-close type="button" @click="hideActionToast">关闭</button>
        </div>
        <div v-if="draftListVisible" class="purchase-order-draft-list">
          <div v-if="draftListLoading" class="purchase-order-draft-list__state">草稿加载中</div>
          <div v-else-if="draftItems.length === 0" class="purchase-order-draft-list__state">暂无草稿</div>
          <ul v-else class="purchase-order-draft-list__items">
            <li v-for="item in draftItems" :key="item.draftCode">
              <button class="purchase-order-draft-list__item" :data-draft-code="item.draftCode" type="button" @click="handleLoadDraft(item.draftCode)">
                <span class="purchase-order-draft-list__title">{{ item.draftTitle ?? item.orderNo ?? String(item.vendorId ?? '') ?? '未命名草稿' }}</span>
                <span class="purchase-order-draft-list__meta">{{ item.orderNo ?? '未填写订单号' }}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </FormDrawerShell>
</template>
