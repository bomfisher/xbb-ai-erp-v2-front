import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

export const receiptWriteoffBusinessContext = { corpid: 'demo-corp', userId: '115014265324309213', businessCode: 'RECEIPT_WRITEOFF' } as const

export type ReceiptWriteoffFormData = { main?: Record<string, unknown>; [key: string]: unknown }
export type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}
type ListPayload<T> = { list: T[] }
type ReceiptWriteoffListRequest = { pageNum: number; pageSize: number; keyword: string; conditions: ListFilterCondition[] }

export function fetchReceiptWriteoffListPage(request: ReceiptWriteoffListRequest) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/receiptWriteoff/list', { ...receiptWriteoffBusinessContext, ...request })
}

export function fetchReceiptWriteoffListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', receiptWriteoffBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', receiptWriteoffBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', receiptWriteoffBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', receiptWriteoffBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', receiptWriteoffBusinessContext),
  ])
}

export function fetchReceiptWriteoffForm(id?: string | number) {
  const action = id === undefined ? 'addItem' : 'updateItem'
  return post<{ headList: Array<Record<string, unknown>>; data: ReceiptWriteoffFormData }>(`/erp/v1/settlement/receiptWriteoff/${action}`, { ...receiptWriteoffBusinessContext, ...(id === undefined ? {} : { id }) })
}

export function saveReceiptWriteoff(formData: ReceiptWriteoffFormData, idempotentNo: string) {
  return post<number>('/erp/v1/settlement/receiptWriteoff/saveAndSubmit', { ...receiptWriteoffBusinessContext, ...formData, idempotentNo })
}

export function reverseReceiptWriteoff(id: string | number) {
  return post('/erp/v1/settlement/receiptWriteoff/reverse', { ...receiptWriteoffBusinessContext, id })
}

export type WriteOffSourceResponse = {
  id: string | number
  code: string
  amount: number
  writtenOffAmount: number
  remainingAmount: number
}

export function fetchWriteOffAdvanceSources(customerId: string | number) {
  return post<WriteOffSourceResponse[]>('/erp/v1/settlement/receiptWriteoff/advanceSources', {
    ...receiptWriteoffBusinessContext,
    customerId,
  })
}

export function fetchWriteOffReceivableSources(customerId: string | number) {
  return post<WriteOffSourceResponse[]>('/erp/v1/settlement/receiptWriteoff/receivableSources', {
    ...receiptWriteoffBusinessContext,
    customerId,
  })
}
