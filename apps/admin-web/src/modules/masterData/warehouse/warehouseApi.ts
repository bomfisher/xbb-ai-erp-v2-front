import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const warehouseBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'WAREHOUSE' } as const

export type WarehouseFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type WarehouseListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchWarehouseListPage(request: WarehouseListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/masterData/warehouse/list', { ...warehouseBusinessContext, ...request })
}

export function fetchWarehouseListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', warehouseBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', warehouseBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', warehouseBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', warehouseBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', warehouseBusinessContext),
  ])
}

export function fetchWarehouseForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: WarehouseFormData }>(`/erp/v1/masterData/warehouse/${action}`, { ...warehouseBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveWarehouse(formData: WarehouseFormData, idempotentNo: string) {
  return post<number>('/erp/v1/masterData/warehouse/saveAndSubmit', { ...warehouseBusinessContext, ...formData, idempotentNo })
}

export function saveWarehouseDraft(formData: WarehouseFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/masterData/warehouse/saveDraft', { ...warehouseBusinessContext, ...formData, draftMeta })
}

export function fetchWarehouseDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/masterData/warehouse/draftList', warehouseBusinessContext)
}

export function loadWarehouseDraft(draftCode: string) {
  return post<WarehouseFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/masterData/warehouse/loadDraft', { ...warehouseBusinessContext, draftCode })
}
