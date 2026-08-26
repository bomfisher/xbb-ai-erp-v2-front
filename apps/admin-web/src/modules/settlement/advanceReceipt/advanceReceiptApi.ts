import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, FormSection } from '../../../components/list/types'

export const advanceReceiptBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'ADVANCE_RECEIPT' } as const

export type AdvanceReceiptFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type AdvanceReceiptListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchAdvanceReceiptListPage(request: AdvanceReceiptListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/advanceReceipt/list', { ...advanceReceiptBusinessContext, ...request })
}
export function auditAdvanceReceipt(id: string | number) { return post('/erp/v1/settlement/advanceReceipt/audit', { ...advanceReceiptBusinessContext, id }) }
export function unauditAdvanceReceipt(id: string | number) { return post('/erp/v1/settlement/advanceReceipt/unaudit', { ...advanceReceiptBusinessContext, id }) }

export function fetchAdvanceReceiptListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', advanceReceiptBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', advanceReceiptBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', advanceReceiptBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', advanceReceiptBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', advanceReceiptBusinessContext),
  ])
}

export function fetchAdvanceReceiptForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; formSections?: FormSection[]; data: AdvanceReceiptFormData }>(`/erp/v1/settlement/advanceReceipt/${action}`, { ...advanceReceiptBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveAdvanceReceipt(formData: AdvanceReceiptFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/advanceReceipt/saveAndSubmit', { ...advanceReceiptBusinessContext, ...formData, idempotentNo })
}

export function saveAdvanceReceiptDraft(formData: AdvanceReceiptFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/settlement/advanceReceipt/saveDraft', { ...advanceReceiptBusinessContext, ...formData, draftMeta })
}

export function fetchAdvanceReceiptDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/settlement/advanceReceipt/draftList', advanceReceiptBusinessContext)
}

export function loadAdvanceReceiptDraft(draftCode: string) {
  return post<AdvanceReceiptFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/settlement/advanceReceipt/loadDraft', { ...advanceReceiptBusinessContext, draftCode })
}
