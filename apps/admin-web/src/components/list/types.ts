export type FilterField = {
  attr: string
  attrName: string
  fieldType: string
  supportedSymbols: string[]
  itemList: FieldOptionItem[]
}

export type ListFilterCondition = {
  attr: string
  fieldType: string
  symbol: string
  value: string[]
}

export type HeaderField = {
  attr: string
  attrName: string
  fieldType: string
  required: number
  editable: number
  itemList: FieldOptionItem[]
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
}

export type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  data: T
}
