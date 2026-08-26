import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, SaveItemPayload } from '../../../components/list/types'
import { fetchInstantStock } from '../../inventory/stockQuery/stockQueryApi'

export const purchaseOrderBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PURCHASE_ORDER' } as const

export type PurchaseOrderFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type PurchaseOrderListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPurchaseOrderListPage(request: PurchaseOrderListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/purchase/purchaseOrder/list', { ...purchaseOrderBusinessContext, ...request })
}

export function fetchPurchaseOrderListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', purchaseOrderBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', purchaseOrderBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', purchaseOrderBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', purchaseOrderBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', purchaseOrderBusinessContext),
  ])
}

export function fetchPurchaseOrderForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<SaveItemPayload<PurchaseOrderFormData>>(`/erp/v1/purchase/purchaseOrder/${action}`, { ...purchaseOrderBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function auditPurchaseOrder(id: string | number) {
  return post('/erp/v1/purchase/purchaseOrder/audit', { ...purchaseOrderBusinessContext, id })
}

export function unauditPurchaseOrder(id: string | number) {
  return post('/erp/v1/purchase/purchaseOrder/unaudit', { ...purchaseOrderBusinessContext, id })
}

export function savePurchaseOrder(formData: PurchaseOrderFormData, idempotentNo: string) {
  return post<number>('/erp/v1/purchase/purchaseOrder/saveAndSubmit', { ...purchaseOrderBusinessContext, ...formData, idempotentNo })
}

export function savePurchaseOrderDraft(formData: PurchaseOrderFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/purchase/purchaseOrder/saveDraft', { ...purchaseOrderBusinessContext, ...formData, draftMeta })
}

export function fetchPurchaseOrderDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/purchase/purchaseOrder/draftList', purchaseOrderBusinessContext)
}

export function loadPurchaseOrderDraft(draftCode: string) {
  return post<PurchaseOrderFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/purchase/purchaseOrder/loadDraft', { ...purchaseOrderBusinessContext, draftCode })
}

export function fetchPurchaseOrderItemStock(skuId: string | number, warehouseId?: string | number | null) {
  return fetchInstantStock(skuId, warehouseId)
}
