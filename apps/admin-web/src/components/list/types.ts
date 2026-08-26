export type FilterField = {
  attr: string
  attrName: string
  fieldType: string
  filterFieldType?: string
  supportedSymbols: string[]
  itemList: FieldOptionItem[] | null
  businessSelectConfig?: BusinessSelectConfig
}

export type ListFilterCondition = {
  attr: string
  fieldType: string
  symbol: string
  value: string[]
}

export type BusinessSelectOption = {
  id: string | number
  code?: string
  name?: string
  label?: string
  linePatch?: Record<string, unknown>
}

export type ProductSelectConfig = {
  productType: string
  businessCode?: string
  sourceMode?: 'MASTER_ONLY' | 'UPSTREAM_ONLY' | 'MIXED'
  defaultSource?: 'MASTER_DATA' | 'UPSTREAM_DOCUMENT'
}

export type BusinessSelectDialogResult = {
  headList?: HeaderField[]
  list: BusinessSelectOption[]
  pageHelper?: {
    page: number
    count: number
    hasLeft: boolean
    hasRight: boolean
  }
}

export type BusinessSelectConfig = {
  businessType?: string | null
  businessCode?: string
  providerCode?: string
  quickSearchUrl?: string
  dialogSearchUrl?: string
  getByIdUrl?: string
  requestPayload?: Record<string, unknown>
  placeholder?: string
  dialogTitle?: string
  multiple?: boolean
}

export type SelectionFillConfig = {
  enabled: boolean
}

export type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
  subField?: HeaderField[]
  businessSelectConfig?: BusinessSelectConfig
  productSelectConfig?: ProductSelectConfig
  selectionFillConfig?: SelectionFillConfig
}

export type FormSection = {
  key: string
  title: string
  order: number
  columns?: number
  collapsed?: boolean
  fields: string[]
}

export type FieldOptionItem = {
  itemCode?: string
  itemName?: string
  label?: string
  value?: string
  text?: string
}

export type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}

export type ListRowActionShowMode = 'PRIMARY' | 'MORE'

export type ListRowActionItem = {
  actionCode: string
  actionName: string
  sort: number
  showMode: ListRowActionShowMode
  confirmType?: string
}

export type ApiEnvelope<T> = {
  code: string | number
  message: string
  success?: boolean
  data: T
}

export type SaveItemSectionState = {
  contacts: number
  addresses: number
  bankAccounts: number
  invoiceProfiles: number
}

export type SaveItemExtData = {
  contacts: Record<string, unknown>[]
  addresses: Record<string, unknown>[]
  bankAccounts: Record<string, unknown>[]
  invoiceProfiles: Record<string, unknown>[]
}

export type SaveItemFormData = SaveItemExtData & {
  main: Record<string, unknown>
  sectionState: SaveItemSectionState
  [key: string]: unknown
}

export type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  formSections?: FormSection[]
  linkageConfig?: FormLinkageConfig
  data: T
}

export type FormLinkageConfig = {
  rowAmount?: { tableAttr: string; quantityAttr: string; unitPriceAttr: string; amountAttr: string }
  aggregateAmount?: { tableAttr: string; amountAttr: string; targetAttr: string }
  invoiceAmount?: {
    tableAttr: string
    quantityAttr: string
    unitPriceAttr: string
    taxRateAttr: string
    untaxedAmountAttr: string
    taxAmountAttr: string
    amountAttr: string
    untaxedTargetAttr: string
    taxTargetAttr: string
    amountTargetAttr: string
  }
  warehouseSync?: { headerAttr: string; tableAttr: string; itemAttr: string; message: string }
  itemStock?: { tableAttr: string; skuAttr: string; warehouseAttr: string; stockAttr: string }
  selectionQueryContexts?: Array<{ fieldAttr: string; contextAttr: string; paramName: string }>
  clearRules?: Array<{ fieldAttr: string; patch: Record<string, unknown> }>
}
