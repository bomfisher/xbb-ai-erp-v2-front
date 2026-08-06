import { post } from '@xbb-erp/api-sdk'

export const inboundBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PURCHASE_INBOUND' } as const
export type PurchaseInboundFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type PurchaseInboundListResponse = { list: Array<Record<string, unknown>>; pageHelper: { page: number; count: number; hasLeft: boolean; hasRight: boolean } }

export function fetchPurchaseInboundList(pageNum: number, pageSize: number) {
  return post<PurchaseInboundListResponse>('/erp/v1/purchase/inbound/list', { ...inboundBusinessContext, pageNum, pageSize })
}

export function fetchPurchaseInboundForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: PurchaseInboundFormData }>(`/erp/v1/purchase/inbound/${action}`, { ...inboundBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function savePurchaseInbound(formData: PurchaseInboundFormData, idempotentNo: string) {
  return post<number>('/erp/v1/purchase/inbound/save', { ...inboundBusinessContext, ...formData, idempotentNo })
}

import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

type ListPayload<T> = { list: T[] }
type PurchaseInboundListPageRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchPurchaseInboundListPage(request: PurchaseInboundListPageRequest) {
  return post<{ list: Array<Record<string, unknown>>; pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean } }>('/erp/v1/purchase/inbound/list', { ...inboundBusinessContext, ...request })
}

export function fetchPurchaseInboundListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', inboundBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', inboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', inboundBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', inboundBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', inboundBusinessContext),
  ])
}
