import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, FormSection } from '../../../components/list/types'

export const purchaseInvoiceBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PURCHASE_INVOICE' } as const

export type PurchaseInvoiceFormData = { main?: Record<string, unknown>; sourceSelection?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type PurchaseInvoiceListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPurchaseInvoiceListPage(request: PurchaseInvoiceListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/purchase/purchaseInvoice/list', { ...purchaseInvoiceBusinessContext, ...request })
}

export function auditPurchaseInvoice(id: string | number) {
  return post('/erp/v1/purchase/purchaseInvoice/audit', { ...purchaseInvoiceBusinessContext, id })
}

export function unauditPurchaseInvoice(id: string | number) {
  return post('/erp/v1/purchase/purchaseInvoice/unaudit', { ...purchaseInvoiceBusinessContext, id })
}

export function postPurchaseInvoice(id: string | number) {
  return post<void>('/erp/v1/purchase/purchaseInvoice/post', { ...purchaseInvoiceBusinessContext, id })
}

export function voidPurchaseInvoice(id: string | number) {
  return post<void>('/erp/v1/purchase/purchaseInvoice/void', { ...purchaseInvoiceBusinessContext, id })
}

export function redFlushPurchaseInvoice(id: string | number) {
  return post<void>('/erp/v1/purchase/purchaseInvoice/redFlush', { ...purchaseInvoiceBusinessContext, id })
}

export function fetchPurchaseInvoiceListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', purchaseInvoiceBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', purchaseInvoiceBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', purchaseInvoiceBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', purchaseInvoiceBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', purchaseInvoiceBusinessContext),
  ])
}

export function fetchPurchaseInvoiceForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; formSections?: FormSection[]; data: PurchaseInvoiceFormData }>(`/erp/v1/purchase/purchaseInvoice/${action}`, { ...purchaseInvoiceBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function fetchPurchaseInvoiceSourceDocuments(sourceType: string, supplierId?: string | number) {
  return post<Array<{ id: string | number; documentNo: string; supplierId: string | number }>>('/erp/v1/purchase/purchaseInvoice/source/documents', {
    ...purchaseInvoiceBusinessContext,
    sourceType,
    supplierId,
  })
}

export function previewPurchaseInvoiceSource(sourceType: string, sourceId: string | number) {
  return post<{ supplierId: string | number; sourceType: string; sourceId: string | number; lines: Record<string, unknown>[] }>('/erp/v1/purchase/purchaseInvoice/source/preview', {
    ...purchaseInvoiceBusinessContext,
    sourceType,
    sourceId,
  })
}

export function savePurchaseInvoice(formData: PurchaseInvoiceFormData, idempotentNo: string) {
  return post<number>('/erp/v1/purchase/purchaseInvoice/saveAndSubmit', { ...purchaseInvoiceBusinessContext, ...formData, idempotentNo })
}

export function savePurchaseInvoiceDraft(formData: PurchaseInvoiceFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/purchase/purchaseInvoice/saveDraft', { ...purchaseInvoiceBusinessContext, ...formData, draftMeta })
}

export function fetchPurchaseInvoiceDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/purchase/purchaseInvoice/draftList', purchaseInvoiceBusinessContext)
}

export function loadPurchaseInvoiceDraft(draftCode: string) {
  return post<PurchaseInvoiceFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/purchase/purchaseInvoice/loadDraft', { ...purchaseInvoiceBusinessContext, draftCode })
}
