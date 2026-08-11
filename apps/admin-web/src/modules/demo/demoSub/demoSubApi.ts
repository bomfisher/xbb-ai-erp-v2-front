import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem, SaveItemFormData } from '../../../components/list/types'

export const demoSubBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'DEMO_SUB' } as const

export type DemoSubFormData = SaveItemFormData
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type DemoSubListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchDemoSubListPage(request: DemoSubListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/demo-sub/list', { ...demoSubBusinessContext, ...request })
}

export function fetchDemoSubListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', demoSubBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', demoSubBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', demoSubBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', demoSubBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', demoSubBusinessContext),
  ])
}

export function fetchDemoSubForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: HeaderField[]; data: Partial<DemoSubFormData> }>(`/erp/v1/demo-sub/${action}`, { ...demoSubBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function resolveDemoSubSelectionFill(fieldAttr: string, referenceId: string | number) {
  return post<{ referenceId: string | number; patch: Record<string, unknown> }>('/erp/v1/demo-sub/selectionFill', {
    ...demoSubBusinessContext,
    fieldAttr,
    referenceId,
  })
}

export function saveDemoSub(formData: DemoSubFormData, idempotentNo: string) {
  return post<number>('/erp/v1/demo-sub/saveAndSubmit', { ...demoSubBusinessContext, ...formData, idempotentNo })
}

export function saveDemoSubDraft(formData: DemoSubFormData, draftMeta: Record<string, unknown>) {
  return post<{ draftCode: string }>('/erp/v1/demo-sub/saveDraft', { ...demoSubBusinessContext, ...formData, draftMeta })
}

export function fetchDemoSubDraftList() {
  return post<Array<{ draftCode: string; draftTitle?: string }>>('/erp/v1/demo-sub/draftList', demoSubBusinessContext)
}

export function loadDemoSubDraft(draftCode: string) {
  return post<Partial<DemoSubFormData> & { draftMeta?: Record<string, unknown> }>('/erp/v1/demo-sub/loadDraft', { ...demoSubBusinessContext, draftCode })
}
