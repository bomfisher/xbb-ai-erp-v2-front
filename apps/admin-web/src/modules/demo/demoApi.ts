import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../components/list/types'

export const demoBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'DEMO' } as const

export type DemoItemFormData = {
  id?: string | number
  name?: string
}

export type DemoFormData = {
  main?: Record<string, unknown>
  items?: DemoItemFormData[]
  items2?: DemoItemFormData[]
  [key: string]: unknown
}
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type DemoListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchDemoListPage(request: DemoListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/demo/list', { ...demoBusinessContext, ...request })
}

export function fetchDemoListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', demoBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', demoBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', demoBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', demoBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', demoBusinessContext),
  ])
}

export function fetchDemoForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: HeaderField[]; data: DemoFormData }>(`/erp/v1/demo/${action}`, { ...demoBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveDemo(formData: DemoFormData, idempotentNo: string) {
  return post<number>('/erp/v1/demo/saveAndSubmit', { ...demoBusinessContext, ...formData, idempotentNo })
}

export function saveDemoDraft(formData: DemoFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/demo/saveDraft', { ...demoBusinessContext, ...formData, draftMeta })
}

export function fetchDemoDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/demo/draftList', demoBusinessContext)
}

export function loadDemoDraft(draftCode: string) {
  return post<DemoFormData & { draftMeta?: Record<string, unknown> }>('/erp/v1/demo/loadDraft', { ...demoBusinessContext, draftCode })
}
