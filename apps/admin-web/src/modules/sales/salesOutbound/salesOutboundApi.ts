import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const salesOutboundBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'SALES_OUTBOUND' } as const

export type SalesOutboundFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type SalesOutboundListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchSalesOutboundListPage(request: SalesOutboundListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/sales/salesOutbound/list', { ...salesOutboundBusinessContext, ...request })
}

export function fetchSalesOutboundListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', salesOutboundBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', salesOutboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', salesOutboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', salesOutboundBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', salesOutboundBusinessContext),
  ])
}

export function fetchSalesOutboundForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: SalesOutboundFormData }>(`/erp/v1/sales/salesOutbound/${action}`, { ...salesOutboundBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function auditSalesOutbound(id: string | number) {
  return post('/erp/v1/sales/salesOutbound/audit', { ...salesOutboundBusinessContext, id })
}

export function unauditSalesOutbound(id: string | number) {
  return post('/erp/v1/sales/salesOutbound/unaudit', { ...salesOutboundBusinessContext, id })
}

export function resolveSalesOutboundSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ referenceId: string | number; patch: Record<string, unknown> }>('/erp/v1/sales/salesOutbound/selectionFill', {
    ...salesOutboundBusinessContext,
    fieldAttr,
    referenceId,
  })
}

export function fetchSalesOutboundItemStock(skuId: string | number, warehouseId?: string | number | null) {
  return post<{ stockQty: number | string }>('/erp/v1/sales/salesOrder/itemStock', {
    ...salesOutboundBusinessContext,
    skuId,
    warehouseId: warehouseId ?? null,
  })
}

export function saveSalesOutbound(formData: SalesOutboundFormData, idempotentNo: string) {
  return post<number>('/erp/v1/sales/salesOutbound/saveAndSubmit', { ...salesOutboundBusinessContext, ...formData, idempotentNo })
}

export function saveSalesOutboundDraft(formData: SalesOutboundFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/sales/salesOutbound/saveDraft', { ...salesOutboundBusinessContext, ...formData, draftMeta })
}

export function fetchSalesOutboundDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/sales/salesOutbound/draftList', salesOutboundBusinessContext)
}

export function loadSalesOutboundDraft(draftCode: string) {
  return post<SalesOutboundFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/sales/salesOutbound/loadDraft', { ...salesOutboundBusinessContext, draftCode })
}
