import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, SaveItemPayload } from '../../../components/list/types'

export const purchaseInboundBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PURCHASE_INBOUND' } as const

export type PurchaseInboundFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type PurchaseInboundListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPurchaseInboundListPage(request: PurchaseInboundListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/purchase/purchaseInbound/list', { ...purchaseInboundBusinessContext, ...request })
}

export function fetchPurchaseInboundListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', purchaseInboundBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', purchaseInboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', purchaseInboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', purchaseInboundBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', purchaseInboundBusinessContext),
  ])
}

export function fetchPurchaseInboundForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<SaveItemPayload<PurchaseInboundFormData>>(`/erp/v1/purchase/purchaseInbound/${action}`, { ...purchaseInboundBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function auditPurchaseInbound(id: string | number) {
  return post('/erp/v1/purchase/purchaseInbound/audit', { ...purchaseInboundBusinessContext, id })
}

export function unauditPurchaseInbound(id: string | number) {
  return post('/erp/v1/purchase/purchaseInbound/unaudit', { ...purchaseInboundBusinessContext, id })
}

export function resolvePurchaseInboundSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ patch: Record<string, unknown> }>('/erp/v1/purchase/purchaseInbound/selectionFill', { ...purchaseInboundBusinessContext, fieldAttr, referenceId })
}

export function savePurchaseInbound(formData: PurchaseInboundFormData, idempotentNo: string) {
  return post<number>('/erp/v1/purchase/purchaseInbound/saveAndSubmit', { ...purchaseInboundBusinessContext, ...formData, idempotentNo })
}

export function savePurchaseInboundDraft(formData: PurchaseInboundFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/purchase/purchaseInbound/saveDraft', { ...purchaseInboundBusinessContext, ...formData, draftMeta })
}

export function fetchPurchaseInboundDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/purchase/purchaseInbound/draftList', purchaseInboundBusinessContext)
}

export function loadPurchaseInboundDraft(draftCode: string) {
  return post<PurchaseInboundFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/purchase/purchaseInbound/loadDraft', { ...purchaseInboundBusinessContext, draftCode })
}
