import type { ApiEnvelope, HeaderField, SaveItemFormData } from '../list/types'

export type FormSectionKey = 'main' | 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles'
export type FormSectionRow = Record<string, unknown>
export type FormFieldKind = 'text' | 'select' | 'radio' | 'readonly'

export type FormSectionDescriptor = {
  key: FormSectionKey
  title: string
  fields: HeaderField[]
}

const SECTION_TITLES: Record<FormSectionKey, string> = {
  main: '基础信息',
  contacts: '联系人',
  addresses: '地址',
  bankAccounts: '银行账户',
  invoiceProfiles: '开票信息',
}

const SECTION_ORDER: FormSectionKey[] = [
  'main',
  'contacts',
  'addresses',
  'bankAccounts',
  'invoiceProfiles',
]

export function unwrapApiEnvelope<T>(payload: ApiEnvelope<T>): T {
  return payload.data
}

export function groupFieldsBySection(fields: HeaderField[]): FormSectionDescriptor[] {
  const grouped = new Map<FormSectionKey, HeaderField[]>()

  for (const field of fields) {
    const sectionKey = field.attr.split('.')[0] as FormSectionKey
    if (!SECTION_ORDER.includes(sectionKey)) {
      continue
    }

    const currentFields = grouped.get(sectionKey) ?? []
    currentFields.push(field)
    grouped.set(sectionKey, currentFields)
  }

  return SECTION_ORDER
    .filter(sectionKey => (grouped.get(sectionKey) ?? []).length > 0)
    .map(sectionKey => ({
      key: sectionKey,
      title: SECTION_TITLES[sectionKey],
      fields: grouped.get(sectionKey) ?? [],
    }))
}

export function readFieldValue(source: SaveItemFormData, attr: string, rowIndex = 0): unknown {
  const [sectionKey, fieldKey] = attr.split('.')
  if (!fieldKey) {
    return undefined
  }

  if (sectionKey === 'main') {
    return source.main?.[fieldKey]
  }

  const collection = source[sectionKey as keyof SaveItemFormData]
  if (!Array.isArray(collection)) {
    return undefined
  }

  return collection[rowIndex]?.[fieldKey]
}

export function writeFieldValue(source: SaveItemFormData, attr: string, value: unknown, rowIndex = 0) {
  const [sectionKey, fieldKey] = attr.split('.')
  if (!fieldKey) {
    return
  }

  if (sectionKey === 'main') {
    source.main[fieldKey] = value
    return
  }

  const collection = source[sectionKey as keyof SaveItemFormData]
  if (!Array.isArray(collection)) {
    return
  }

  const row = collection[rowIndex]
  if (!row) {
    return
  }

  row[fieldKey] = value
}

export function ensureSectionRows(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>, fields: HeaderField[]): FormSectionRow[] {
  const collection = source[sectionKey]
  if (collection.length > 0) {
    return collection
  }

  const emptyRow = fields.reduce<FormSectionRow>((current, field) => {
    const [, fieldKey] = field.attr.split('.')
    if (fieldKey) {
      current[fieldKey] = null
    }
    return current
  }, {})

  collection.push(emptyRow)
  return collection
}

export function resolveFieldKind(fieldType: string): FormFieldKind {
  if (fieldType === '1' || fieldType === '12') {
    return 'text'
  }

  if (fieldType === '8') {
    return 'select'
  }

  if (fieldType === '11') {
    return 'radio'
  }

  return 'readonly'
}
