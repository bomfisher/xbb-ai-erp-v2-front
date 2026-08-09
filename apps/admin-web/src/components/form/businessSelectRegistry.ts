import type { BusinessSelectConfig } from '../list/types'

export type BusinessSelectProvider = {
  quickSearchUrl: string
  dialogSearchUrl: string
  getByIdUrl: string
}

const supplierProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/supplier/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/supplier/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/supplier/businessSelect/getById',
}

const productProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/product/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/product/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/product/businessSelect/getById',
}

const memberProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/memberSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/memberSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/memberSelect/getById',
}

const departmentProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/departmentSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/departmentSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/departmentSelect/getById',
}

const providers: Record<string, BusinessSelectProvider> = {
  supplier: supplierProvider,
  'supplier:default': supplierProvider,
  'product-sku': productProvider,
  'product-sku:default': productProvider,
  member: memberProvider,
  'member:default': memberProvider,
  department: departmentProvider,
  'department:default': departmentProvider,
}

function buildProviderKey(config: BusinessSelectConfig) {
  if (config.providerCode?.trim()) {
    return `${config.businessType}:${config.providerCode.trim()}`
  }
  return config.businessType
}

export function resolveBusinessSelectProvider(config: BusinessSelectConfig) {
  if (config.quickSearchUrl && config.dialogSearchUrl && config.getByIdUrl) {
    return {
      quickSearchUrl: config.quickSearchUrl,
      dialogSearchUrl: config.dialogSearchUrl,
      getByIdUrl: config.getByIdUrl,
    }
  }
  const provider = providers[buildProviderKey(config)] ?? providers[config.businessType]
  if (!provider) {
    throw new Error(`未注册业务选择提供者：${buildProviderKey(config)}`)
  }
  return provider
}
