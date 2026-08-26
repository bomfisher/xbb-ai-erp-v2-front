import { post } from '@xbb-erp/api-sdk'
import type { FilterField, HeaderField, ListButtonItem, ListFilterCondition, ListRowActionItem } from '../../../components/list/types'

const paymentWriteoffBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  businessCode: 'PAYMENT_WRITEOFF',
} as const

type ListPayload<T> = { list: T[] }
type ListBaseVO<T> = {
  list: T[]
  pageHelper?: { page: number; count: number; hasLeft: boolean; hasRight: boolean }
}

export function fetchPaymentWriteoffListPage(request: {
  pageNum: number
  pageSize: number
  keyword: string
  conditions: ListFilterCondition[]
}) {
  return post<ListBaseVO<Record<string, unknown>>>('/erp/v1/settlement/paymentWriteoff/list', {
    ...paymentWriteoffBusinessContext,
    ...request,
  })
}

export function fetchPaymentWriteoffListMeta() {
  return Promise.all([
    post<ListPayload<FilterField>>('/erp/v1/common/list/filter', paymentWriteoffBusinessContext),
    post<ListPayload<HeaderField>>('/erp/v1/common/list/header', paymentWriteoffBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/topButton', paymentWriteoffBusinessContext),
    post<ListPayload<ListButtonItem>>('/erp/v1/common/list/bottomButton', paymentWriteoffBusinessContext),
    post<ListPayload<ListRowActionItem>>('/erp/v1/common/list/rowAction', paymentWriteoffBusinessContext),
  ])
}

export function reversePaymentWriteoff(id: string | number) {
  return post('/erp/v1/settlement/paymentWriteoff/reverse', { ...paymentWriteoffBusinessContext, id })
}

export type PaymentWriteoffSource = {
  id: string | number
  code: string
  amount: number
  writtenOffAmount: number
  remainingAmount: number
}

export function fetchPaymentWriteoffAdvanceSources(supplierId: string | number) {
  return post<PaymentWriteoffSource[]>('/erp/v1/settlement/paymentWriteoff/advanceSources', {
    ...paymentWriteoffBusinessContext,
    supplierId,
  })
}

export function fetchPaymentWriteoffPayableSources(supplierId: string | number) {
  return post<PaymentWriteoffSource[]>('/erp/v1/settlement/paymentWriteoff/payableSources', {
    ...paymentWriteoffBusinessContext,
    supplierId,
  })
}

export function savePaymentWriteoff(payload: Record<string, unknown>, idempotentNo: string) {
  return post('/erp/v1/settlement/paymentWriteoff/saveAndSubmit', {
    ...paymentWriteoffBusinessContext,
    ...payload,
    idempotentNo,
  })
}
