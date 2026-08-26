import { post } from '@xbb-erp/api-sdk'
export const stockQueryContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export type StockQuery = {
  skuId?: number
  warehouseId?: number
  categoryName?: string
  specification?: string
  minQty?: number
  maxQty?: number
  minAvailableQty?: number
  maxAvailableQty?: number
  showZero?: number
  showDisabled?: number
  pageNum: number
  pageSize: number
}

export type StockRow = {
  id: number
  skuId: number
  skuCode: string
  skuName: string
  categoryName?: string
  specification?: string
  warehouseCode: string
  warehouseName: string
  qty: number
  lockedQty: number
  availableQty: number
  totalCost: number
  unitCost: number
}

export function queryStock(data: StockQuery) {
  return post<{
    list: StockRow[]
    pageHelper: {
      page: number
      count: number
      hasLeft: boolean
      hasRight: boolean
    }
  }>('/erp/v1/inventory/stockQuery/list', { ...stockQueryContext, ...data })
}

export function fetchInstantStock(skuId: string | number, warehouseId?: string | number | null) {
  return post<{ stockQty: number | string }>('/erp/v1/inventory/stockQuery/instantQty', {
    ...stockQueryContext,
    skuId,
    warehouseId: warehouseId ?? null,
  })
}
