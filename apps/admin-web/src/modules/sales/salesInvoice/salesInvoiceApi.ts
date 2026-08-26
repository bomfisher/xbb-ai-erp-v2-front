import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, FormSection } from '../../../components/list/types'

export const salesInvoiceBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'SALES_INVOICE' } as const

export type SalesInvoiceFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type SalesInvoiceListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchSalesInvoiceListPage(request: SalesInvoiceListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/sales/salesInvoice/list', { ...salesInvoiceBusinessContext, ...request })
}

export function fetchSalesInvoiceListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', salesInvoiceBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', salesInvoiceBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', salesInvoiceBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', salesInvoiceBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', salesInvoiceBusinessContext),
  ])
}

export function fetchSalesInvoiceForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; formSections?: FormSection[]; data: SalesInvoiceFormData }>(`/erp/v1/sales/salesInvoice/${action}`, { ...salesInvoiceBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveSalesInvoice(formData: SalesInvoiceFormData, idempotentNo: string) {
  return post<number>('/erp/v1/sales/salesInvoice/saveAndSubmit', { ...salesInvoiceBusinessContext, ...formData, idempotentNo })
}

export function saveSalesInvoiceDraft(formData: SalesInvoiceFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/sales/salesInvoice/saveDraft', { ...salesInvoiceBusinessContext, ...formData, draftMeta })
}

export function fetchSalesInvoiceDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/sales/salesInvoice/draftList', salesInvoiceBusinessContext)
}

export function loadSalesInvoiceDraft(draftCode: string) {
  return post<SalesInvoiceFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/sales/salesInvoice/loadDraft', { ...salesInvoiceBusinessContext, draftCode })
}

export function postSalesInvoice(id: string | number) {
  return post<void>('/erp/v1/sales/salesInvoice/post', { ...salesInvoiceBusinessContext, id })
}

export function auditSalesInvoice(id: string | number) {
  return post('/erp/v1/sales/salesInvoice/audit', { ...salesInvoiceBusinessContext, id })
}

export function unauditSalesInvoice(id: string | number) {
  return post('/erp/v1/sales/salesInvoice/unaudit', { ...salesInvoiceBusinessContext, id })
}

export function redFlushSalesInvoice(id: string | number) {
  return post<void>('/erp/v1/sales/salesInvoice/redFlush', { ...salesInvoiceBusinessContext, id })
}

export function voidSalesInvoice(id: string | number) {
  return post<void>('/erp/v1/sales/salesInvoice/void', { ...salesInvoiceBusinessContext, id })
}

export function fetchSalesInvoiceSourceDocuments(sourceType: string, customerId?: string | number) {
  return post<Array<{ id: string | number; documentNo: string; customerId: string | number }>>('/erp/v1/sales/salesInvoice/source/documents', { ...salesInvoiceBusinessContext, sourceType, customerId })
}

export function previewSalesInvoiceSource(sourceType: string, sourceId: string | number) {
  return post<{ customerId: string | number; lines: Record<string, unknown>[] }>('/erp/v1/sales/salesInvoice/source/preview', { ...salesInvoiceBusinessContext, sourceType, sourceId })
}
