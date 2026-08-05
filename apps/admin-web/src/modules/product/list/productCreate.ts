import type { ApiEnvelope, HeaderField, SaveItemFormData } from '../../../components/list/types'

export const productBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PRODUCT',
} as const

export type ProductDrawerMode = 'create' | 'edit'

export type ProductDraftMeta = {
  draftId?: number
  draftCode?: string
  draftName?: string
}

export type ProductMainFormData = {
  spuId?: number | null
  spuCode?: string | null
  spuName?: string | null
  categoryId?: number | string | null
  brandId?: number | string | null
  productType?: string | null
  enableSpec?: number | string | null
  description?: string | null
  imageUrl?: string | null
  spuEnableStatus?: number | string | null
}

export type ProductSkuFormData = {
  skuId?: number | null
  skuCode?: string | null
  skuName?: string | null
  specSignature?: string | null
  specSnapshot?: string | null
  mnemonicCode?: string | null
  mainBarcode?: string | null
  canPurchase?: number | string | null
  canSale?: number | string | null
  canInventory?: number | string | null
  canProduce?: number | string | null
  skuEnableStatus?: number | string | null
  listingStatus?: number | string | null
}

export type ProductSaveFormData = {
  main: ProductMainFormData
  skus: ProductSkuFormData[]
}

export type ProductSaveItemPayload = {
  headList: HeaderField[]
  data: ProductSaveFormData
}

export type ProductDraftListItem = {
  draftId: number
  draftCode?: string
  draftName?: string
}

export type ProductDraftDetail = {
  draftMeta?: ProductDraftMeta
  detail?: {
    mainData?: ProductSaveFormData
  }
}

export type ProductListItem = {
  id: number | string
  spuId?: number
  spuCode?: string
  spuName?: string
  productType?: string
  spuEnableStatus?: number | string
}

export type ProductListResponse = {
  headList: null
  list: Array<{
    spuId?: number
    spuCode?: string
    spuName?: string
    productType?: string
    spuEnableStatus?: number | string
  }>
  pageHelper: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

export function createEmptyProductMain(): ProductMainFormData {
  return {
    spuId: null,
    spuCode: null,
    spuName: null,
    categoryId: null,
    brandId: null,
    productType: null,
    enableSpec: '0',
    description: null,
    imageUrl: null,
    spuEnableStatus: '1',
  }
}

export function createEmptyProductSku(): ProductSkuFormData {
  return {
    skuId: null,
    skuCode: null,
    skuName: null,
    specSignature: null,
    specSnapshot: null,
    mnemonicCode: null,
    mainBarcode: null,
    canPurchase: '1',
    canSale: '1',
    canInventory: '1',
    canProduce: '0',
    skuEnableStatus: '1',
    listingStatus: '1',
  }
}

export function normalizeProductFormData(source?: Partial<ProductSaveFormData> | null): ProductSaveFormData {
  const skus = (source?.skus ?? []).map(item => ({ ...createEmptyProductSku(), ...item }))
  return {
    main: { ...createEmptyProductMain(), ...(source?.main ?? {}) },
    skus: skus.length > 0 ? skus : [createEmptyProductSku()],
  }
}

export function toDynamicFormData(formData: ProductSaveFormData): SaveItemFormData {
  return formData as unknown as SaveItemFormData
}

export async function fetchProductCreatePayload(): Promise<ProductSaveItemPayload> {
  const payload = await postProductJson<ProductSaveItemPayload>('/erp/v1/product/addItem', productBusinessContext)
  return {
    ...payload,
    data: normalizeProductFormData(payload.data),
  }
}

export async function fetchProductUpdatePayload(id: number | string): Promise<ProductSaveItemPayload> {
  const payload = await postProductJson<ProductSaveItemPayload>('/erp/v1/product/updateItem', {
    ...productBusinessContext,
    id,
  })
  return {
    ...payload,
    data: normalizeProductFormData(payload.data),
  }
}

export async function saveProductDraft(formData: ProductSaveFormData, draftMeta: ProductDraftMeta) {
  return postProductJson<{ draftId?: number }>('/erp/v1/product/saveDraft', toProductSubmitPayload(formData, draftMeta))
}

export async function saveProductAndSubmit(formData: ProductSaveFormData, draftMeta: ProductDraftMeta) {
  return postProductJson('/erp/v1/product/saveAndSubmit', toProductSubmitPayload(formData, draftMeta))
}

export async function fetchProductDraftList() {
  return postProductJson<ProductDraftListItem[]>('/erp/v1/product/draftList', productBusinessContext)
}

export async function loadProductDraft(draftId: number) {
  return postProductJson<ProductDraftDetail>('/erp/v1/product/loadDraft', {
    ...productBusinessContext,
    draftId,
  })
}

export async function fetchProductList(page: number, keyword: string) {
  const payload = await postProductJson<ProductListResponse>('/erp/v1/product/list', {
    corpid: productBusinessContext.corpid,
    userId: productBusinessContext.userId,
    page,
    pageSize: 20,
    keyword,
  })
  return {
    ...payload,
    list: (payload.list ?? []).map(item => ({
      id: item.spuId ?? '',
      ...item,
    })),
  }
}

export function toProductSubmitPayload(formData: ProductSaveFormData, draftMeta: ProductDraftMeta) {
  return {
    corpid: productBusinessContext.corpid,
    userId: productBusinessContext.userId,
    main: { ...formData.main },
    skus: compactSkuRows(formData.skus),
    draftMeta: {
      draftId: draftMeta.draftId,
      draftCode: draftMeta.draftCode,
      draftName: draftMeta.draftName,
    },
  }
}

export function fromProductDraftDetail(detail: ProductDraftDetail): { formData: ProductSaveFormData; draftMeta: ProductDraftMeta } {
  return {
    formData: normalizeProductFormData(detail.detail?.mainData),
    draftMeta: {
      draftId: detail.draftMeta?.draftId,
      draftCode: detail.draftMeta?.draftCode,
      draftName: detail.draftMeta?.draftName,
    },
  }
}

export function compactSkuRows(rows: ProductSkuFormData[]) {
  return rows.filter(row => Object.values(row).some(value => value !== null && value !== undefined && value !== ''))
}

export function splitProductFields(headList: HeaderField[]) {
  return {
    mainFields: headList.filter(field => field.attr.startsWith('main.')),
    skuFields: headList.filter(field => field.attr.startsWith('skus.')),
  }
}

async function postProductJson<T>(url: string, payload: unknown) {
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
