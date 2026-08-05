import type { ApiEnvelope, HeaderField } from '../../../components/list/types'

export type PurchaseDrawerMode = 'create' | 'edit'

export type PurchaseRequestSectionState = {
  items: number
}

export type PurchaseRequestFormData = {
  main: Record<string, unknown>
  items: Record<string, unknown>[]
  sectionState: PurchaseRequestSectionState
}

export type PurchaseRequestSaveItemPayload = {
  headList: HeaderField[]
  data: PurchaseRequestFormData
}

type PurchaseDraftMeta = {
  draftCode?: string
  draftTitle?: string
  updatedTime?: number
}

type PurchaseDraftListItem = {
  draftCode: string
  draftTitle?: string
  requestNo?: string
  applicantId?: string
  updatedTime?: number
}

type PurchaseDraftDetail = {
  main?: Record<string, unknown>
  items?: Record<string, unknown>[]
  sectionState?: Partial<PurchaseRequestSectionState>
  draftMeta?: PurchaseDraftMeta
}

type PurchaseDraftSaveResult = {
  draftCode: string
}

export const purchaseBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PURCHASE_REQUEST',
} as const

export function createDefaultPurchaseFormData(): PurchaseRequestFormData {
  return {
    main: {},
    items: [],
    sectionState: {
      items: 0,
    },
  }
}

export function normalizePurchaseFormData(source?: Partial<PurchaseRequestFormData> | null): PurchaseRequestFormData {
  return {
    main: { ...(source?.main ?? {}) },
    items: [...(source?.items ?? [])],
    sectionState: {
      items: source?.sectionState?.items ?? ((source?.items?.length ?? 0) > 0 ? 1 : 0),
    },
  }
}

export function createEmptyItemRow(fields: HeaderField[]) {
  return fields.reduce<Record<string, unknown>>((current, field) => {
    const [, fieldKey] = field.attr.split('.')
    if (fieldKey) {
      current[fieldKey] = null
    }
    return current
  }, {})
}

export async function fetchPurchaseCreatePayload(): Promise<PurchaseRequestSaveItemPayload> {
  return postPurchaseJson<PurchaseRequestSaveItemPayload>('/erp/v1/purchase/request/addItem', purchaseBusinessContext)
}

export async function fetchPurchaseUpdatePayload(id: number | string): Promise<PurchaseRequestSaveItemPayload> {
  return postPurchaseJson<PurchaseRequestSaveItemPayload>('/erp/v1/purchase/request/updateItem', {
    ...purchaseBusinessContext,
    id,
  })
}

export async function savePurchaseDraft(formData: PurchaseRequestFormData, draftMeta: PurchaseDraftMeta) {
  return postPurchaseJson<PurchaseDraftSaveResult>('/erp/v1/purchase/request/saveDraft', toPurchaseSubmitPayload(formData, draftMeta))
}

export async function savePurchaseAndSubmit(formData: PurchaseRequestFormData, draftMeta: PurchaseDraftMeta) {
  return postPurchaseJson('/erp/v1/purchase/request/saveAndSubmit', toPurchaseSubmitPayload(formData, draftMeta))
}

export async function fetchPurchaseDraftList() {
  return postPurchaseJson<PurchaseDraftListItem[]>('/erp/v1/purchase/request/draftList', purchaseBusinessContext)
}

export async function loadPurchaseDraft(draftCode: string) {
  return postPurchaseJson<PurchaseDraftDetail>('/erp/v1/purchase/request/loadDraft', {
    ...purchaseBusinessContext,
    draftCode,
  })
}

export function toPurchaseSubmitPayload(formData: PurchaseRequestFormData, draftMeta: PurchaseDraftMeta) {
  return {
    ...purchaseBusinessContext,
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

export function fromDraftDetail(detail: PurchaseDraftDetail): { formData: PurchaseRequestFormData; draftMeta: PurchaseDraftMeta } {
  return {
    formData: normalizePurchaseFormData({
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

async function postPurchaseJson<T>(url: string, payload: unknown) {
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
