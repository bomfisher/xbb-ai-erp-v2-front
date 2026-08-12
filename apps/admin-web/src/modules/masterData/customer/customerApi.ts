import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const customerBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'CUSTOMER' } as const

export type CustomerFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type CustomerListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchCustomerListPage(request: CustomerListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/masterData/customer/list', { ...customerBusinessContext, ...request })
}

export function fetchCustomerListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', customerBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', customerBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', customerBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', customerBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', customerBusinessContext),
  ])
}

export function fetchCustomerForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: CustomerFormData }>(`/erp/v1/masterData/customer/${action}`, { ...customerBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveCustomer(formData: CustomerFormData, idempotentNo: string) {
  return post<number>('/erp/v1/masterData/customer/saveAndSubmit', { ...customerBusinessContext, ...formData, idempotentNo })
}

export function saveCustomerDraft(formData: CustomerFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/masterData/customer/saveDraft', { ...customerBusinessContext, ...formData, draftMeta })
}

export function fetchCustomerDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/masterData/customer/draftList', customerBusinessContext)
}

export function loadCustomerDraft(draftCode: string) {
  return post<CustomerFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/masterData/customer/loadDraft', { ...customerBusinessContext, draftCode })
}
