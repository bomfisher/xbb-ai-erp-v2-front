import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const fundAccountBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'FUND_ACCOUNT' } as const

export type FundAccountFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type FundAccountListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchFundAccountListPage(request: FundAccountListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/masterData/fundAccount/list', { ...fundAccountBusinessContext, ...request })
}

export function fetchFundAccountListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', fundAccountBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', fundAccountBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', fundAccountBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', fundAccountBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', fundAccountBusinessContext),
  ])
}

export function fetchFundAccountForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: FundAccountFormData }>(`/erp/v1/masterData/fundAccount/${action}`, { ...fundAccountBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveFundAccount(formData: FundAccountFormData, idempotentNo: string) {
  return post<number>('/erp/v1/masterData/fundAccount/saveAndSubmit', { ...fundAccountBusinessContext, ...formData, idempotentNo })
}

export function saveFundAccountDraft(formData: FundAccountFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/masterData/fundAccount/saveDraft', { ...fundAccountBusinessContext, ...formData, draftMeta })
}

export function fetchFundAccountDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/masterData/fundAccount/draftList', fundAccountBusinessContext)
}

export function loadFundAccountDraft(draftCode: string) {
  return post<FundAccountFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/masterData/fundAccount/loadDraft', { ...fundAccountBusinessContext, draftCode })
}
