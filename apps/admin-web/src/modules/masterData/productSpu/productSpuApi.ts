import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const productSpuBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'PRODUCT_SPU' } as const

export type ProductSpuFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type ProductSpuListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchProductSpuListPage(request: ProductSpuListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/masterData/productSpu/list', { ...productSpuBusinessContext, ...request })
}

export function fetchProductSpuListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', productSpuBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', productSpuBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', productSpuBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', productSpuBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', productSpuBusinessContext),
  ])
}

export function fetchProductSpuForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: ProductSpuFormData }>(`/erp/v1/masterData/productSpu/${action}`, { ...productSpuBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveProductSpu(formData: ProductSpuFormData, idempotentNo: string) {
  return post<number>('/erp/v1/masterData/productSpu/saveAndSubmit', { ...productSpuBusinessContext, ...formData, idempotentNo })
}

export function saveProductSpuDraft(formData: ProductSpuFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/masterData/productSpu/saveDraft', { ...productSpuBusinessContext, ...formData, draftMeta })
}

export function fetchProductSpuDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/masterData/productSpu/draftList', productSpuBusinessContext)
}

export function loadProductSpuDraft(draftCode: string) {
  return post<ProductSpuFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/masterData/productSpu/loadDraft', { ...productSpuBusinessContext, draftCode })
}
