import type { BusinessSelectConfig } from '../list/types'

export type BusinessSelectProvider = {
  quickSearchUrl: string
  dialogSearchUrl: string
  getByIdUrl: string
  placeholder: string
  dialogTitle: string
}

export const businessSelectRequestContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

const memberProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/memberSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/memberSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/memberSelect/getById',
  placeholder: '请选择员工',
  dialogTitle: '选择员工',
}

const departmentProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/departmentSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/departmentSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/departmentSelect/getById',
  placeholder: '请选择部门',
  dialogTitle: '选择部门',
}

const demoProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/demo/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/demo/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/demo/businessSelect/getById',
  placeholder: '请选择数据',
  dialogTitle: '选择数据',
}

const providers: Record<string, BusinessSelectProvider> = {
  member: memberProvider,
  'member:default': memberProvider,
  department: departmentProvider,
  'department:default': departmentProvider,
  DEMO: demoProvider,
  ORG_MEMBER: memberProvider,
  ORG_DEPARTMENT: departmentProvider,
}

function buildProviderKey(config: BusinessSelectConfig) {
  if (config.providerCode?.trim()) {
    return `${config.businessType}:${config.providerCode.trim()}`
  }
  return config.businessType
}

export function resolveBusinessSelectProvider(config: BusinessSelectConfig) {
  if (config.businessCode && providers[config.businessCode]) {
    return providers[config.businessCode]
  }
  const provider = providers[buildProviderKey(config)] ?? providers[config.businessType]
  if (!provider) {
    throw new Error(`未注册业务选择提供者：${buildProviderKey(config)}`)
  }
  return provider
}
