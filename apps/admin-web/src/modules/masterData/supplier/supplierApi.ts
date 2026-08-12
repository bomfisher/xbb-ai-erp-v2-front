import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const supplierBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'SUPPLIER' } as const

export type SupplierFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type SupplierListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchSupplierListPage(request: SupplierListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/masterData/supplier/list', { ...supplierBusinessContext, ...request })
}

export function fetchSupplierListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', supplierBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', supplierBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', supplierBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', supplierBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', supplierBusinessContext),
  ])
}

export function fetchSupplierForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: SupplierFormData }>(`/erp/v1/masterData/supplier/${action}`, { ...supplierBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveSupplier(formData: SupplierFormData, idempotentNo: string) {
  return post<number>('/erp/v1/masterData/supplier/saveAndSubmit', { ...supplierBusinessContext, ...formData, idempotentNo })
}

export function saveSupplierDraft(formData: SupplierFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/masterData/supplier/saveDraft', { ...supplierBusinessContext, ...formData, draftMeta })
}

export function fetchSupplierDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/masterData/supplier/draftList', supplierBusinessContext)
}

export function loadSupplierDraft(draftCode: string) {
  return post<SupplierFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/masterData/supplier/loadDraft', { ...supplierBusinessContext, draftCode })
}
