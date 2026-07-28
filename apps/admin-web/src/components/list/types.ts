export type FilterField = {
  attr: string
  attrName: string
  fieldType: number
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
}

export type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}

export type ApiEnvelope<T> = {
  code: string
  message: string
  success: boolean
  data: T
}

export type SaveItemFormData = {
  main: Record<string, unknown>
  contacts: Record<string, unknown>[]
  addresses: Record<string, unknown>[]
  bankAccounts: Record<string, unknown>[]
  invoiceProfiles: Record<string, unknown>[]
}

export type SaveItemPayload<T = SaveItemFormData> = {
  headList: HeaderField[]
  data: T
}
