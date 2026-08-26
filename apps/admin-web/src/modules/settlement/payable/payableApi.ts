import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const payableBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PAYABLE' } as const

export type PayableFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type PayableListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPayableListPage(request: PayableListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/payable/list', { ...payableBusinessContext, ...request })
}
export function auditPayable(id: string | number) { return post('/erp/v1/settlement/payable/audit', { ...payableBusinessContext, id }) }
export function unauditPayable(id: string | number) { return post('/erp/v1/settlement/payable/unaudit', { ...payableBusinessContext, id }) }
export function voidPayable(id: string | number) {
  return post('/erp/v1/settlement/payable/void', { ...payableBusinessContext, id })
}

export function redFlushPayable(id: string | number) {
  return post('/erp/v1/settlement/payable/redFlush', { ...payableBusinessContext, id })
}

export function fetchPayableListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', payableBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', payableBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', payableBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', payableBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', payableBusinessContext),
  ])
}

export function fetchPayableForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: PayableFormData }>(`/erp/v1/settlement/payable/${action}`, { ...payableBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function savePayable(formData: PayableFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/payable/saveAndSubmit', { ...payableBusinessContext, ...formData, idempotentNo })
}

export function resolvePayableSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ patch: Record<string, unknown> }>('/erp/v1/settlement/payable/selectionFill', {
    ...payableBusinessContext,
    fieldAttr,
    referenceId,
  })
}
