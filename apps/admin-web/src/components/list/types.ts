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
  itemList: unknown[]
}

export type ListButtonItem = {
  buttonCode: string
  buttonName: string
  sort: number
  actionCode: string
}
