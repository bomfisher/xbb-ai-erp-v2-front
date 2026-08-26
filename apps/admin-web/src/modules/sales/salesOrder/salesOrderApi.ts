import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const salesOrderBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'SALES_ORDER' } as const

export type SalesOrderFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type SalesOrderListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchSalesOrderListPage(request: SalesOrderListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/sales/salesOrder/list', { ...salesOrderBusinessContext, ...request })
}

export function fetchSalesOrderListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', salesOrderBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', salesOrderBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', salesOrderBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', salesOrderBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', salesOrderBusinessContext),
  ])
}

export function fetchSalesOrderForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: SalesOrderFormData }>(`/erp/v1/sales/salesOrder/${action}`, { ...salesOrderBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveSalesOrder(formData: SalesOrderFormData, idempotentNo: string) {
  return post<number>('/erp/v1/sales/salesOrder/saveAndSubmit', { ...salesOrderBusinessContext, ...formData, idempotentNo })
}

export function auditSalesOrder(id: string | number) {
  return post('/erp/v1/sales/salesOrder/audit', { ...salesOrderBusinessContext, id })
}

export function unauditSalesOrder(id: string | number) {
  return post('/erp/v1/sales/salesOrder/unaudit', { ...salesOrderBusinessContext, id })
}

export function resolveSalesOrderSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ referenceId: string | number; patch: Record<string, unknown> }>('/erp/v1/sales/salesOrder/selectionFill', {
    ...salesOrderBusinessContext,
    fieldAttr,
    referenceId,
  })
}

export function fetchSalesOrderItemStock(skuId: string | number, warehouseId?: string | number | null) {
  return post<{ stockQty: number | string }>('/erp/v1/sales/salesOrder/itemStock', {
    ...salesOrderBusinessContext,
    skuId,
    warehouseId: warehouseId ?? null,
  })
}

export function saveSalesOrderDraft(formData: SalesOrderFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/sales/salesOrder/saveDraft', { ...salesOrderBusinessContext, ...formData, draftMeta })
}

export function fetchSalesOrderDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/sales/salesOrder/draftList', salesOrderBusinessContext)
}

export function loadSalesOrderDraft(draftCode: string) {
  return post<SalesOrderFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/sales/salesOrder/loadDraft', { ...salesOrderBusinessContext, draftCode })
}
