<script setup lang="ts">
import DynamicMetaFormDrawer, { type DynamicFormAdapter } from '../../../components/form/DynamicMetaFormDrawer.vue'
import { ElMessageBox } from 'element-plus'
import { fetchPaymentForm, savePayment, fetchPaymentDraftList, loadPaymentDraft, savePaymentDraft, fetchAdvancePaymentForm, saveAdvancePayment, fetchAdvancePaymentDraftList, loadAdvancePaymentDraft, saveAdvancePaymentDraft, type PaymentFormData } from './paymentApi'

const props = defineProps<{ open: boolean; recordId?: string | number; advance?: boolean }>()
const emit = defineEmits<{ close: []; saved: [] }>()

const adapter: DynamicFormAdapter = {
  loadForm: async recordId => (props.advance ? fetchAdvancePaymentForm(recordId) : fetchPaymentForm(recordId)) as any,
  saveAndSubmit: async (formData, idempotentNo) => {
    try {
      return props.advance ? await saveAdvancePayment(formData as PaymentFormData, idempotentNo) : await savePayment(formData as PaymentFormData, idempotentNo)
    } catch (error) {
      if (props.advance || !isAdvancePaymentConfirmation(error)) {
        throw error
      }
      await ElMessageBox.confirm('付款金额大于核销金额。审核完成后，系统会自动创建预付款，是否继续？', '确认生成预付款', {
        confirmButtonText: '确认提交', cancelButtonText: '取消', type: 'warning',
      })
      formData.confirmAdvancePayment = true
      return savePayment(formData as PaymentFormData, idempotentNo)
    }
  },
  saveDraft: (formData, draftMeta) => props.advance ? saveAdvancePaymentDraft(formData as PaymentFormData, draftMeta) : savePaymentDraft(formData as PaymentFormData, draftMeta),
  listDrafts: () => props.advance ? fetchAdvancePaymentDraftList() : fetchPaymentDraftList(),
  loadDraft: draftCode => props.advance ? loadAdvancePaymentDraft(draftCode) : loadPaymentDraft(draftCode),
  getBusinessSelectContext: (fieldAttr, formData) => fieldAttr === 'payableId'
    ? { supplierId: formData.main.supplierId ?? null }
    : {},
}

function isAdvancePaymentConfirmation(error: unknown) {
  return error instanceof Error && error.message.includes('自动创建预付款，请确认后提交')
}
</script>

<template>
  <DynamicMetaFormDrawer
    :open="open"
    :record-id="recordId"
    :create-title="props.advance ? '新建预付款' : '新建供应商付款'"
    :update-title="props.advance ? '编辑预付款' : '编辑供应商付款'"
    description="付款单包含基本信息和付款信息；付款方式、付款账户及对接流水号均在付款信息中维护。"
    :adapter="adapter"
    @close="emit('close')"
    @saved="emit('saved')"
  />
</template>
