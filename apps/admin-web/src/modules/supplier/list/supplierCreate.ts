import type { ApiEnvelope, SaveItemExtData, SaveItemFormData, SaveItemPayload, SaveItemSectionState } from '../../../components/list/types'
import { normalizeFormData } from '../../../components/form/formSchema'

export const supplierBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

type SupplierDraftMeta = {
  draftCode?: string
  draftTitle?: string
  updatedTime?: number
}

type SupplierDraftListItem = {
  draftCode: string
  draftTitle?: string
  supplierName?: string
  supplierCode?: string
  updatedTime?: number
}

type SupplierDraftDetail = {
  main?: Record<string, unknown>
  ext?: SaveItemExtData
  sectionState?: Partial<SaveItemSectionState>
  draftMeta?: SupplierDraftMeta
}

type SupplierDraftSaveResult = {
  draftCode: string
}

export type SupplierDrawerMode = 'create' | 'edit'

export async function fetchSupplierCreatePayload(): Promise<SaveItemPayload> {
  return postSupplierJson<SaveItemPayload>('/erp/v1/supplier/addItem', supplierBusinessContext)
}

export async function fetchSupplierUpdatePayload(id: number | string): Promise<SaveItemPayload> {
  return postSupplierJson<SaveItemPayload>('/erp/v1/supplier/updateItem', {
    ...supplierBusinessContext,
    id,
  })
}

export async function saveSupplierDraft(formData: SaveItemFormData, draftMeta: SupplierDraftMeta) {
  return postSupplierJson<SupplierDraftSaveResult>('/erp/v1/supplier/saveDraft', toSupplierSubmitPayload(formData, draftMeta))
}

export async function saveSupplierAndSubmit(formData: SaveItemFormData, draftMeta: SupplierDraftMeta) {
  return postSupplierJson('/erp/v1/supplier/saveAndSubmit', toSupplierSubmitPayload(formData, draftMeta))
}

export async function fetchSupplierDraftList() {
  return postSupplierJson<SupplierDraftListItem[]>('/erp/v1/supplier/draftList', supplierBusinessContext)
}

export async function loadSupplierDraft(draftCode: string) {
  return postSupplierJson<SupplierDraftDetail>('/erp/v1/supplier/loadDraft', {
    ...supplierBusinessContext,
    draftCode,
  })
}

export function toSupplierSubmitPayload(formData: SaveItemFormData, draftMeta: SupplierDraftMeta) {
  return {
    ...supplierBusinessContext,
    main: { ...formData.main },
    ext: {
      contacts: formData.sectionState.contacts === 1 ? compactSectionRows(formData.contacts) : [],
      addresses: formData.sectionState.addresses === 1 ? compactSectionRows(formData.addresses) : [],
      bankAccounts: formData.sectionState.bankAccounts === 1 ? compactSectionRows(formData.bankAccounts) : [],
      invoiceProfiles: formData.sectionState.invoiceProfiles === 1 ? compactSectionRows(formData.invoiceProfiles) : [],
    },
    sectionState: {
      contacts: formData.sectionState.contacts,
      addresses: formData.sectionState.addresses,
      bankAccounts: formData.sectionState.bankAccounts,
      invoiceProfiles: formData.sectionState.invoiceProfiles,
    },
    draftMeta: {
      draftCode: draftMeta.draftCode,
      draftTitle: draftMeta.draftTitle,
      updatedTime: draftMeta.updatedTime,
    },
  }
}

export function fromSupplierDraftDetail(detail: SupplierDraftDetail): { formData: SaveItemFormData; draftMeta: SupplierDraftMeta } {
  return {
    formData: normalizeFormData({
      main: { ...(detail.main ?? {}) },
      contacts: detail.ext?.contacts ?? [],
      addresses: detail.ext?.addresses ?? [],
      bankAccounts: detail.ext?.bankAccounts ?? [],
      invoiceProfiles: detail.ext?.invoiceProfiles ?? [],
      sectionState: {
        contacts: detail.sectionState?.contacts,
        addresses: detail.sectionState?.addresses,
        bankAccounts: detail.sectionState?.bankAccounts,
        invoiceProfiles: detail.sectionState?.invoiceProfiles,
      },
    } as Partial<SaveItemFormData>),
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

async function postSupplierJson<T>(url: string, payload: unknown) {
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
