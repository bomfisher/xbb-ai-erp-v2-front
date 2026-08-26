import { post } from '@xbb-erp/api-sdk'

export const bizNoBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export type BizNoBusinessTreeItem = {
  businessCode: string
  businessName: string
  overridden?: number
  children: BizNoBusinessTreeItem[]
}

export type BizNoRule = {
  businessCode: string
  prefix: string
  includeDate: number
  suffixLength: number
  serialMode: 'CONTINUOUS' | 'DAILY'
  ruleType: 'MASTER_DATA' | 'DOCUMENT'
  overridden: number
}

export type BizNoRuleSavePayload = Pick<
  BizNoRule,
  'businessCode' | 'prefix' | 'includeDate' | 'suffixLength' | 'serialMode'
>

export function fetchBizNoBusinessTree() {
  return post<BizNoBusinessTreeItem[]>('/erp/v1/system/bizNo/businessTree', bizNoBusinessContext)
}

export function fetchBizNoRule(businessCode: string) {
  return post<BizNoRule>('/erp/v1/system/bizNo/getRule', {
    ...bizNoBusinessContext,
    businessCode,
  })
}

export function saveBizNoRule(rule: BizNoRuleSavePayload) {
  return post<void>('/erp/v1/system/bizNo/saveRule', {
    ...bizNoBusinessContext,
    ...rule,
  })
}
