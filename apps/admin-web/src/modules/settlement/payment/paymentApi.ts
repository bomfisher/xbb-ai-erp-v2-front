import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const paymentBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PAYMENT' } as const
export const advancePaymentBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'ADVANCE_PAYMENT' } as const

export type PaymentFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type PaymentListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPaymentListPage(request: PaymentListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/payment/list', { ...paymentBusinessContext, ...request })
}
export function auditPayment(id: string | number) { return post('/erp/v1/settlement/payment/audit', { ...paymentBusinessContext, id }) }
export function unauditPayment(id: string | number) { return post('/erp/v1/settlement/payment/unaudit', { ...paymentBusinessContext, id }) }

export function fetchPaymentListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', paymentBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', paymentBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', paymentBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', paymentBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', paymentBusinessContext),
  ])
}

export function fetchPaymentForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: PaymentFormData }>(`/erp/v1/settlement/payment/${action}`, { ...paymentBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function savePayment(formData: PaymentFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/payment/saveAndSubmit', { ...paymentBusinessContext, ...formData, idempotentNo })
}

export function savePaymentDraft(formData: PaymentFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/settlement/payment/saveDraft', { ...paymentBusinessContext, ...formData, draftMeta })
}

export function fetchPaymentDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/settlement/payment/draftList', paymentBusinessContext)
}

export function loadPaymentDraft(draftCode: string) {
  return post<PaymentFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/settlement/payment/loadDraft', { ...paymentBusinessContext, draftCode })
}

export function fetchAdvancePaymentListPage(request: PaymentListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/advancePayment/list', { ...advancePaymentBusinessContext, ...request })
}
export function auditAdvancePayment(id: string | number) { return post('/erp/v1/settlement/advancePayment/audit', { ...advancePaymentBusinessContext, id }) }
export function unauditAdvancePayment(id: string | number) { return post('/erp/v1/settlement/advancePayment/unaudit', { ...advancePaymentBusinessContext, id }) }

export function fetchAdvancePaymentListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', advancePaymentBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', advancePaymentBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', advancePaymentBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', advancePaymentBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', advancePaymentBusinessContext),
  ])
}

export function fetchAdvancePaymentForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: PaymentFormData }>(`/erp/v1/settlement/advancePayment/${action}`, { ...advancePaymentBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveAdvancePayment(formData: PaymentFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/advancePayment/saveAndSubmit', { ...advancePaymentBusinessContext, ...formData, idempotentNo })
}

export function saveAdvancePaymentDraft(formData: PaymentFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/settlement/advancePayment/saveDraft', { ...advancePaymentBusinessContext, ...formData, draftMeta })
}

export function fetchAdvancePaymentDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/settlement/advancePayment/draftList', advancePaymentBusinessContext)
}

export function loadAdvancePaymentDraft(draftCode: string) {
  return post<PaymentFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/settlement/advancePayment/loadDraft', { ...advancePaymentBusinessContext, draftCode })
}
