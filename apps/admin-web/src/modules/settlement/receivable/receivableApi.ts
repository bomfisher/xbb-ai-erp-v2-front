import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, FormSection } from '../../../components/list/types'

export const receivableBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'RECEIVABLE' } as const

export type ReceivableFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type ReceivableListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchReceivableListPage(request: ReceivableListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/receivable/list', { ...receivableBusinessContext, ...request })
}
export function auditReceivable(id: string | number) { return post('/erp/v1/settlement/receivable/audit', { ...receivableBusinessContext, id }) }
export function unauditReceivable(id: string | number) { return post('/erp/v1/settlement/receivable/unaudit', { ...receivableBusinessContext, id }) }
export function voidReceivable(id: string | number) {
  return post('/erp/v1/settlement/receivable/void', { ...receivableBusinessContext, id })
}

export function redFlushReceivable(id: string | number) {
  return post('/erp/v1/settlement/receivable/redFlush', { ...receivableBusinessContext, id })
}

export function fetchReceivableListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', receivableBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', receivableBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', receivableBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', receivableBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', receivableBusinessContext),
  ])
}

export function fetchReceivableForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; formSections?: FormSection[]; data: ReceivableFormData }>(`/erp/v1/settlement/receivable/${action}`, { ...receivableBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveReceivable(formData: ReceivableFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/receivable/saveAndSubmit', { ...receivableBusinessContext, ...formData, idempotentNo })
}

export function saveReceivableDraft(formData: ReceivableFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/settlement/receivable/saveDraft', { ...receivableBusinessContext, ...formData, draftMeta })
}

export function fetchReceivableDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/settlement/receivable/draftList', receivableBusinessContext)
}

export function loadReceivableDraft(draftCode: string) {
  return post<ReceivableFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/settlement/receivable/loadDraft', { ...receivableBusinessContext, draftCode })
}

export function resolveReceivableSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ patch: Record<string, unknown> }>('/erp/v1/settlement/receivable/selectionFill', {
    ...receivableBusinessContext,
    fieldAttr,
    referenceId,
  })
}
