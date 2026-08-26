import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, FormSection } from '../../../components/list/types'

export const receiptBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'RECEIPT' } as const

export type ReceiptFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type ReceiptListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchReceiptListPage(request: ReceiptListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/receipt/list', { ...receiptBusinessContext, ...request })
}
export function auditReceipt(id: string | number) { return post('/erp/v1/settlement/receipt/audit', { ...receiptBusinessContext, id }) }
export function unauditReceipt(id: string | number) { return post('/erp/v1/settlement/receipt/unaudit', { ...receiptBusinessContext, id }) }

export function fetchReceiptListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', receiptBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', receiptBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', receiptBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', receiptBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', receiptBusinessContext),
  ])
}

export function fetchReceiptForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; formSections?: FormSection[]; data: ReceiptFormData }>(`/erp/v1/settlement/receipt/${action}`, { ...receiptBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveReceipt(formData: ReceiptFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/receipt/saveAndSubmit', { ...receiptBusinessContext, ...formData, idempotentNo })
}

export function saveReceiptDraft(formData: ReceiptFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/settlement/receipt/saveDraft', { ...receiptBusinessContext, ...formData, draftMeta })
}

export function fetchReceiptDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/settlement/receipt/draftList', receiptBusinessContext)
}

export function loadReceiptDraft(draftCode: string) {
  return post<ReceiptFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/settlement/receipt/loadDraft', { ...receiptBusinessContext, draftCode })
}
