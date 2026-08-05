import type { ApiEnvelope, HeaderField } from '../../../components/list/types'

export type PurchaseOrderDrawerMode = 'create' | 'edit'

export type PurchaseOrderSectionState = {
  items: number
}

export type PurchaseOrderFormData = {
  main: Record<string, unknown>
  items: Record<string, unknown>[]
  sectionState: PurchaseOrderSectionState
}

export type PurchaseOrderSaveItemPayload = {
  headList: HeaderField[]
  data: PurchaseOrderFormData
}

type PurchaseOrderDraftMeta = {
  draftCode?: string
  draftTitle?: string
  updatedTime?: number
}

type PurchaseOrderDraftListItem = {
  draftCode: string
  draftTitle?: string
  orderNo?: string
  vendorId?: number | string
  updatedTime?: number
}

type PurchaseOrderDraftDetail = {
  main?: Record<string, unknown>
  items?: Record<string, unknown>[]
  sectionState?: Partial<PurchaseOrderSectionState>
  draftMeta?: PurchaseOrderDraftMeta
}

type PurchaseOrderDraftSaveResult = {
  draftCode: string
}

export const purchaseOrderBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PURCHASE_ORDER',
} as const

export function createDefaultPurchaseOrderFormData(): PurchaseOrderFormData {
  return {
    main: {},
    items: [],
    sectionState: {
      items: 0,
    },
  }
}

export function normalizePurchaseOrderFormData(source?: Partial<PurchaseOrderFormData> | null): PurchaseOrderFormData {
  return {
    main: { ...(source?.main ?? {}) },
    items: [...(source?.items ?? [])],
    sectionState: {
      items: source?.sectionState?.items ?? ((source?.items?.length ?? 0) > 0 ? 1 : 0),
    },
  }
}

export function createEmptyOrderItemRow(fields: HeaderField[]) {
  return fields.reduce<Record<string, unknown>>((current, field) => {
    const [, fieldKey] = field.attr.split('.')
    if (fieldKey) {
      current[fieldKey] = null
    }
    return current
  }, {})
}

export async function fetchPurchaseOrderCreatePayload(): Promise<PurchaseOrderSaveItemPayload> {
  return postPurchaseOrderJson<PurchaseOrderSaveItemPayload>('/erp/v1/purchase/order/addItem', purchaseOrderBusinessContext)
}

export async function fetchPurchaseOrderUpdatePayload(id: number | string): Promise<PurchaseOrderSaveItemPayload> {
  return postPurchaseOrderJson<PurchaseOrderSaveItemPayload>('/erp/v1/purchase/order/updateItem', {
    ...purchaseOrderBusinessContext,
    id,
  })
}

export async function savePurchaseOrderDraft(formData: PurchaseOrderFormData, draftMeta: PurchaseOrderDraftMeta) {
  return postPurchaseOrderJson<PurchaseOrderDraftSaveResult>('/erp/v1/purchase/order/saveDraft', toPurchaseOrderSubmitPayload(formData, draftMeta))
}

export async function savePurchaseOrderAndSubmit(formData: PurchaseOrderFormData, draftMeta: PurchaseOrderDraftMeta) {
  return postPurchaseOrderJson('/erp/v1/purchase/order/saveAndSubmit', toPurchaseOrderSubmitPayload(formData, draftMeta))
}

export async function fetchPurchaseOrderDraftList() {
  return postPurchaseOrderJson<PurchaseOrderDraftListItem[]>('/erp/v1/purchase/order/draftList', purchaseOrderBusinessContext)
}

export async function loadPurchaseOrderDraft(draftCode: string) {
  return postPurchaseOrderJson<PurchaseOrderDraftDetail>('/erp/v1/purchase/order/loadDraft', {
    ...purchaseOrderBusinessContext,
    draftCode,
  })
}

export function toPurchaseOrderSubmitPayload(formData: PurchaseOrderFormData, draftMeta: PurchaseOrderDraftMeta) {
  return {
    ...purchaseOrderBusinessContext,
    main: { ...formData.main },
    items: formData.sectionState.items === 1 ? compactSectionRows(formData.items) : [],
    sectionState: {
      items: formData.sectionState.items,
    },
    draftMeta: {
      draftCode: draftMeta.draftCode,
      draftTitle: draftMeta.draftTitle,
      updatedTime: draftMeta.updatedTime,
    },
  }
}

export function fromPurchaseOrderDraftDetail(detail: PurchaseOrderDraftDetail): { formData: PurchaseOrderFormData; draftMeta: PurchaseOrderDraftMeta } {
  return {
    formData: normalizePurchaseOrderFormData({
      main: { ...(detail.main ?? {}) },
      items: detail.items ?? [],
      sectionState: {
        items: detail.sectionState?.items ?? 0,
      },
    }),
    draftMeta: {
      draftCode: detail.draftMeta?.draftCode,
      draftTitle: detail.draftMeta?.draftTitle,
      updatedTime: detail.draftMeta?.updatedTime,
    },
  }
}

export function compactSectionRows(rows: Record<string, unknown>[]) {
  return rows.filter(row => Object.values(row).some(value => value !== null && value !== undefined && value !== ''))
}

async function postPurchaseOrderJson<T>(url: string, payload: unknown) {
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
