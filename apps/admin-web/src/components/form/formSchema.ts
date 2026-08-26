import type { ApiEnvelope, FormSection, HeaderField, SaveItemFormData } from '../list/types'

export type FormSectionKey = string
export type FormSectionRow = Record<string, unknown>
export type FormFieldKind = 'text' | 'integer-number' | 'decimal-number' | 'date' | 'datetime' | 'select' | 'multi-select' | 'checkbox' | 'radio' | 'switch' | 'business-select' | 'invoice-source' | 'sub-table' | 'readonly'

export type FormSectionDescriptor = {
  key: FormSectionKey
  title: string
  columns?: number
  collapsed?: boolean
  fields: HeaderField[]
}

export function unwrapApiEnvelope<T>(payload: ApiEnvelope<T>): T {
  return payload.data
}

export function groupFieldsBySection(fields: HeaderField[], formSections?: FormSection[]): FormSectionDescriptor[] {
  if (formSections?.length) {
    return groupFieldsByFormSections(fields, formSections)
  }

  const grouped = new Map<string, HeaderField[]>()

  for (const field of fields) {
    if (resolveFieldKind(field.fieldType) === 'sub-table') {
      continue
    }
    const sectionKey = field.attr.split('.')[0]
    if (!sectionKey) continue

    const currentFields = grouped.get(sectionKey) ?? []
    currentFields.push(field)
    grouped.set(sectionKey, currentFields)
  }

  return [...grouped.entries()].map(([key, sectionFields]) => ({
    key,
    title: key === 'main' ? '基础信息' : key,
    fields: sectionFields,
  }))
}

function groupFieldsByFormSections(fields: HeaderField[], formSections: FormSection[]): FormSectionDescriptor[] {
  const fieldsByAttr = new Map(fields.map(field => [field.attr, field]))
  const assignedAttrs = new Set<string>()
  const sections: FormSectionDescriptor[] = formSections
    .map((section, index) => ({ section, index }))
    .sort((left, right) => left.section.order - right.section.order || left.index - right.index)
    .map(({ section }) => {
      const sectionFields = section.fields
        .map(attr => fieldsByAttr.get(attr))
        .filter((field): field is HeaderField => Boolean(field))
      sectionFields.forEach(field => assignedAttrs.add(field.attr))
      return {
        key: section.key,
        title: section.title,
        columns: section.columns,
        collapsed: section.collapsed,
        fields: sectionFields,
      }
    })
    .filter(section => section.fields.length > 0)

  const remainingFields = fields.filter(field => !assignedAttrs.has(field.attr))
  if (remainingFields.length) {
    sections.push({ key: 'other', title: '其他信息', fields: remainingFields })
  }
  return sections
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

export function createDefaultSectionState() {
  return {
    contacts: 0,
    addresses: 0,
    bankAccounts: 0,
    invoiceProfiles: 0,
  }
}

export function writeFieldValue(source: SaveItemFormData, attr: string, value: unknown, rowIndex = 0) {
  const [sectionKey, fieldKey] = attr.split('.')
  if (!fieldKey) {
    ;(source as Record<string, unknown>)[sectionKey] = value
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
  const normalized = Object.entries(source ?? {}).reduce<Record<string, unknown>>((result, [key, value]) => {
    result[key] = Array.isArray(value) ? value.map(item => ({ ...(item as Record<string, unknown>) })) : value
    return result
  }, {})
  return { ...normalized, main: { ...((source?.main as Record<string, unknown> | undefined) ?? {}) } } as SaveItemFormData
}

export function buildSubmitFormData(source: SaveItemFormData, headList: HeaderField[]): SaveItemFormData {
  const normalized = normalizeFormData(source)

  for (const field of headList) {
    if (resolveFieldKind(field.fieldType) === 'switch' && isEmptyValue(readFieldValue(normalized, field.attr))) {
      writeFieldValue(normalized, field.attr, '0')
    }

    if (resolveFieldKind(field.fieldType) !== 'sub-table') continue
    const rows = normalized[field.attr]
    if (!Array.isArray(rows)) continue
    normalized[field.attr] = rows.filter(row => !isEmptySubItemRow(row, field.subField ?? []))
    normalizeSubTableSwitchValues(normalized, field)
  }

  return normalized
}

function normalizeSubTableSwitchValues(source: SaveItemFormData, field: HeaderField) {
  const rows = source[field.attr]
  if (!Array.isArray(rows)) return

  const switchFields = (field.subField ?? []).filter(subField => resolveFieldKind(subField.fieldType) === 'switch')
  for (const row of rows) {
    for (const switchField of switchFields) {
      const fieldKey = switchField.attr.split('.').at(-1)
      if (fieldKey && isEmptyValue(row[fieldKey])) {
        row[fieldKey] = '0'
      }
    }
  }
}

function isEmptySubItemRow(row: Record<string, unknown>, subFields: HeaderField[]) {
  return subFields.every(field => !hasMeaningfulValue(row[field.attr]))
}

function hasMeaningfulValue(value: unknown): boolean {
  if (value === null || value === undefined) return false
  if (typeof value === 'string') return value.trim().length > 0
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'object') return Object.values(value as Record<string, unknown>).some(hasMeaningfulValue)
  return true
}

function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === ''
}

export function resolveFieldKind(fieldType: string): FormFieldKind {
  if (fieldType === '1' || fieldType === 'input' || fieldType === 'input-number' || fieldType === 'textarea') {
    return 'text'
  }

  if (fieldType === '2' || fieldType === 'NUM_INT') {
    return 'integer-number'
  }

  if (['3', '4', '5', 'NUM_DOUBLE', 'AMOUNT', 'STOCK'].includes(fieldType)) {
    return 'decimal-number'
  }

  if (fieldType === '6' || fieldType === 'date') {
    return 'date'
  }

  if (fieldType === '7' || fieldType === 'datetime' || fieldType === 'time') {
    return 'datetime'
  }

  if (fieldType === '12' || fieldType === '13' || fieldType === '14' || fieldType === '15' || fieldType === '16' || fieldType === '50' || fieldType === '51' || fieldType === 'business-select-user' || fieldType === 'business-select-department' || fieldType === 'business-select') {
    return 'business-select'
  }

  if (fieldType === '8' || fieldType === 'select') {
    return 'select'
  }

  if (fieldType === '9' || fieldType === 'multi-select') {
    return 'multi-select'
  }

  if (fieldType === '10' || fieldType === 'checkbox') {
    return 'checkbox'
  }

  if (fieldType === '11' || fieldType === 'radio') {
    return 'radio'
  }

  if (fieldType === '19' || fieldType === 'SWITCH' || fieldType === 'switch') {
    return 'switch'
  }

  if (fieldType === '52' || fieldType === 'INVOICE_SOURCE') {
    return 'invoice-source'
  }

  if (fieldType === '49' || fieldType === 'SUB_ITEM') {
    return 'sub-table'
  }

  return 'readonly'
}
