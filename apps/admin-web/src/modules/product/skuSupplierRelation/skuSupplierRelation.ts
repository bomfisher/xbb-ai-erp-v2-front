import type { ApiEnvelope, HeaderField, ListRowActionItem, SaveItemPayload } from '../../../components/list/types'

export const skuSupplierRelationBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PRODUCT_SKU_SUPPLIER_RELATION',
} as const

export type SkuSupplierRelationView = 'sku' | 'supplier'
export type SkuSupplierRelationActionCode = 'EDIT' | 'SET_DEFAULT' | 'ENABLE' | 'DISABLE' | 'DELETE' | 'HISTORY'

export type SkuOptionItem = {
  skuId: number | string
  skuCode?: string
  skuName?: string
}

export type SupplierOptionItem = {
  supplierId: number | string
  supplierCode?: string
  supplierName?: string
}

export type SkuSupplierRelationListItem = {
  id: number | string
  skuId?: number | string
  skuCode?: string
  skuName?: string
  specSnapshot?: string
  supplierId?: number | string
  supplierCode?: string
  supplierName?: string
  purchasePrice?: number | string
  deliveryCycleDay?: number | string
  minOrderQty?: number | string
  supplierSkuCode?: string
  defaultFlag?: number | string
  enableStatus?: number | string
  remark?: string
  updateTime?: number | string
}

export type SkuSupplierRelationListResponse = {
  headList: null
  list: SkuSupplierRelationListItem[]
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

export type SkuSupplierRelationDraft = SaveItemPayload<{
  id?: number | string | null
  skuId?: number | string | null
  supplierId?: number | string | null
  supplierLabel?: string | null
  purchasePrice?: number | string | null
  deliveryCycleDay?: number | string | null
  minOrderQty?: number | string | null
  supplierSkuCode?: string | null
  defaultFlag?: number | string | null
  enableStatus?: number | string | null
  remark?: string | null
}>

export type SkuSupplierRelationHistoryItem = {
  id: number | string
  operateType?: string
  operatorId?: string
  operateTime?: number | string
  remark?: string
}

export type SkuSupplierRelationRouteContext = {
  view: SkuSupplierRelationView
  spuId?: number
  supplierId?: number
}

export const skuSupplierRelationRowActions: ListRowActionItem[] = [
  { actionCode: 'EDIT', actionName: '编辑', sort: 10, showMode: 'PRIMARY' },
  { actionCode: 'SET_DEFAULT', actionName: '设为默认', sort: 20, showMode: 'MORE' },
  { actionCode: 'ENABLE', actionName: '启用', sort: 30, showMode: 'MORE' },
  { actionCode: 'DISABLE', actionName: '停用', sort: 40, showMode: 'MORE' },
  { actionCode: 'DELETE', actionName: '删除', sort: 50, showMode: 'MORE' },
  { actionCode: 'HISTORY', actionName: '查看历史', sort: 60, showMode: 'MORE' },
]

export function parseRouteContext(query: Record<string, unknown>): SkuSupplierRelationRouteContext {
  return {
    view: query.view === 'supplier' ? 'supplier' : 'sku',
    spuId: toOptionalNumber(query.spuId),
    supplierId: toOptionalNumber(query.supplierId),
  }
}

export async function fetchSkuOptionsBySpu(spuId: number) {
  return postJson<SkuOptionItem[]>('/erp/v1/product/sku-supplier-relation/skuOptionsBySpu', {
    ...skuSupplierRelationBusinessContext,
    spuId,
  })
}

export async function fetchSkuSupplierRelationList(page: number, context: SkuSupplierRelationRouteContext) {
  return postJson<SkuSupplierRelationListResponse>('/erp/v1/product/sku-supplier-relation/list', {
    ...skuSupplierRelationBusinessContext,
    pageNum: page,
    pageSize: 20,
    view: context.view,
    spuId: context.spuId,
    supplierId: context.supplierId,
  })
}

export async function fetchSkuSupplierRelationAddItem(context: SkuSupplierRelationRouteContext) {
  return postJson<SkuSupplierRelationDraft>('/erp/v1/product/sku-supplier-relation/addItem', {
    ...skuSupplierRelationBusinessContext,
    spuId: context.spuId,
    supplierId: context.supplierId,
  })
}

export async function fetchSkuSupplierRelationUpdateItem(id: number | string) {
  return postJson<SkuSupplierRelationDraft>('/erp/v1/product/sku-supplier-relation/updateItem', {
    ...skuSupplierRelationBusinessContext,
    id,
  })
}

export async function saveSkuSupplierRelation(main: SkuSupplierRelationDraft['data']) {
  return postJson('/erp/v1/product/sku-supplier-relation/save', {
    ...skuSupplierRelationBusinessContext,
    ...main,
  })
}

export async function executeSkuSupplierRelationAction(actionCode: Exclude<SkuSupplierRelationActionCode, 'EDIT' | 'HISTORY'>, id: number | string) {
  const endpointMap: Record<Exclude<SkuSupplierRelationActionCode, 'EDIT' | 'HISTORY'>, string> = {
    SET_DEFAULT: '/erp/v1/product/sku-supplier-relation/setDefault',
    ENABLE: '/erp/v1/product/sku-supplier-relation/enable',
    DISABLE: '/erp/v1/product/sku-supplier-relation/disable',
    DELETE: '/erp/v1/product/sku-supplier-relation/delete',
  }
  return postJson(endpointMap[actionCode], {
    ...skuSupplierRelationBusinessContext,
    id,
  })
}

export async function fetchSkuSupplierRelationHistory(id: number | string) {
  return postJson<SkuSupplierRelationHistoryItem[]>('/erp/v1/product/sku-supplier-relation/history', {
    ...skuSupplierRelationBusinessContext,
    id,
  })
}

export function formatDefaultFlag(value: number | string | undefined) {
  return String(value) === '1' ? '是' : '否'
}

export function formatEnableStatus(value: number | string | undefined) {
  return String(value) === '1' ? '启用' : '停用'
}

function toOptionalNumber(value: unknown) {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const result = await response.json() as ApiEnvelope<T>
  if (result.success === false) {
    throw new Error(result.message)
  }
  return result.data
}
