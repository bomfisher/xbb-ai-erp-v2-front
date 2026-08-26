import { post } from '@xbb-erp/api-sdk'

const businessConfigContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export type BusinessConfigCategory = {
  code: string
  name: string
}

export type BusinessConfigOption = {
  value: string
  label: string
  helpText?: string
}

export type BusinessConfigItem = {
  code: string
  title: string
  helpText?: string
  controlType: string
  value: string
  defaultValue: string
  options: BusinessConfigOption[]
}

export type BusinessConfigDocument = {
  categoryCode: string
  categoryName: string
  businessCode: string
  businessName: string
  items: BusinessConfigItem[]
}

export type BusinessConfigDetail = {
  categoryCode: string
  categoryName: string
  documents: BusinessConfigDocument[]
}

export function fetchBusinessConfigCatalog() {
  return post<BusinessConfigCategory[]>('/erp/v1/system/businessConfig/catalog', businessConfigContext)
}

export function fetchBusinessConfigDetail(categoryCode: string) {
  return post<BusinessConfigDetail>('/erp/v1/system/businessConfig/detail', {
    ...businessConfigContext,
    categoryCode,
  })
}

export function saveGlobalBusinessConfig(autoApprovalBusinessCodes: string[]) {
  return post<BusinessConfigDetail>('/erp/v1/system/businessConfig/saveGlobal', {
    ...businessConfigContext,
    autoApprovalBusinessCodes,
  })
}

export function saveBusinessConfig(businessCode: string, values: Record<string, string>) {
  return post<BusinessConfigDocument>('/erp/v1/system/businessConfig/save', {
    ...businessConfigContext,
    businessCode,
    values,
  })
}
