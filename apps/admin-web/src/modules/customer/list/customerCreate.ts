import type { ApiEnvelope, SaveItemPayload } from '../../../components/list/types'

export const customerBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export async function fetchCustomerCreatePayload(): Promise<SaveItemPayload> {
  const response = await fetch('/erp/v1/customer/addItem', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(customerBusinessContext),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const payload = await response.json() as ApiEnvelope<SaveItemPayload>
  return payload.data
}
