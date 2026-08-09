import type { ApiEnvelope, HeaderField, SaveItemFormData, SaveItemSectionState } from '../list/types'

export type FormSectionKey = 'main' | 'contacts' | 'addresses' | 'bankAccounts' | 'invoiceProfiles'
export type FormSectionRow = Record<string, unknown>
export type FormFieldKind = 'text' | 'date' | 'datetime' | 'select' | 'radio' | 'switch' | 'business-select' | 'product-select' | 'readonly'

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

export function createEmptySectionRow(fields: HeaderField[]): FormSectionRow {
  return fields.reduce<FormSectionRow>((current, field) => {
    const [, fieldKey] = field.attr.split('.')
    if (fieldKey) {
      current[fieldKey] = null
    }
    return current
  }, {})
}

export function createDefaultSectionState(): SaveItemSectionState {
  return {
    contacts: 0,
    addresses: 0,
    bankAccounts: 0,
    invoiceProfiles: 0,
  }
}

export function ensureSectionState(source: Partial<SaveItemFormData>): SaveItemSectionState {
  const defaults = createDefaultSectionState()
  return {
    contacts: source.sectionState?.contacts ?? ((source.contacts?.length ?? 0) > 0 ? 1 : defaults.contacts),
    addresses: source.sectionState?.addresses ?? ((source.addresses?.length ?? 0) > 0 ? 1 : defaults.addresses),
    bankAccounts: source.sectionState?.bankAccounts ?? ((source.bankAccounts?.length ?? 0) > 0 ? 1 : defaults.bankAccounts),
    invoiceProfiles: source.sectionState?.invoiceProfiles ?? ((source.invoiceProfiles?.length ?? 0) > 0 ? 1 : defaults.invoiceProfiles),
  }
}

export function getSectionRows(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>): FormSectionRow[] {
  return source[sectionKey]
}

export function isSectionOpen(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>): boolean {
  return source.sectionState[sectionKey] === 1
}

export function openSection(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>) {
  source.sectionState[sectionKey] = 1
}

export function closeSection(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>) {
  source.sectionState[sectionKey] = 0
}

export function appendSectionRow(source: SaveItemFormData, sectionKey: Exclude<FormSectionKey, 'main'>, fields: HeaderField[]) {
  source[sectionKey].push(createEmptySectionRow(fields))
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

export function normalizeFormData(source?: Partial<SaveItemFormData> | null): SaveItemFormData {
  return {
    main: { ...(source?.main ?? {}) },
    contacts: [...(source?.contacts ?? [])],
    addresses: [...(source?.addresses ?? [])],
    bankAccounts: [...(source?.bankAccounts ?? [])],
    invoiceProfiles: [...(source?.invoiceProfiles ?? [])],
    sectionState: ensureSectionState(source ?? {}),
  }
}

export function resolveFieldKind(fieldType: string): FormFieldKind {
  if (fieldType === '1' || fieldType === 'input' || fieldType === 'input-number' || fieldType === 'textarea') {
    return 'text'
  }

  if (fieldType === '6' || fieldType === 'date') {
    return 'date'
  }

  if (fieldType === '7' || fieldType === 'datetime' || fieldType === 'time') {
    return 'datetime'
  }

  if (fieldType === '12' || fieldType === '14' || fieldType === 'business-select-user' || fieldType === 'business-select-department') {
    return 'business-select'
  }

  if (fieldType === '8' || fieldType === 'select') {
    return 'select'
  }

  if (fieldType === '11' || fieldType === 'radio') {
    return 'radio'
  }

  if (fieldType === '19' || fieldType === 'switch') {
    return 'switch'
  }

  if (fieldType === '16' || fieldType === 'business-select') {
    return 'business-select'
  }

  return 'readonly'
}
