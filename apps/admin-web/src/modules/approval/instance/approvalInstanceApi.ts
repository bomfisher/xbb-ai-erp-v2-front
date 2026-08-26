import { post } from '@xbb-erp/api-sdk'

const context = { corpid: 'demo-corp', userId: '115014265324309213' } as const

export type ApprovalInstanceStatus = 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN'
export type ApprovalListView = 'TODO' | 'SUBMITTED' | 'COMPLETED'

export type ApprovalInstanceListItem = {
  instanceId: string
  businessCode: string
  businessName?: string
  subjectSummary: string
  submitterName?: string
  status: ApprovalInstanceStatus
  currentNodeName?: string
  submittedAt?: string
}

export type ApprovalInstanceDetail = ApprovalInstanceListItem & {
  flowName?: string
  flowVersion?: number
  completedAt?: string
  subjectSnapshotJson?: string
  timeline?: Array<{
    nodeName: string
    action: string
    operatorName?: string
    comment?: string
    operatedAt?: string
  }>
  flowNodes?: Array<{
    nodeNo: number
    nodeName: string
    approverSummary?: string
    status: 'PENDING' | 'PROCESSING' | 'APPROVED' | 'CANCELLED'
  }>
}

export function fetchApprovalInstances(query: {
  view: ApprovalListView
  status?: ApprovalInstanceStatus
  businessCode?: string
  keyword?: string
}) {
  return post<ApprovalInstanceListItem[]>('/erp/v1/approval/instance/list', { ...context, ...query })
}

export function fetchApprovalInstanceDetail(instanceId: string) {
  return post<ApprovalInstanceDetail>('/erp/v1/approval/instance/detail', { ...context, instanceId })
}

export function approveApprovalInstance(instanceId: string, comment?: string) {
  return post('/erp/v1/approval/instance/approve', { ...context, instanceId, comment })
}

export function rejectApprovalInstance(instanceId: string, comment: string) {
  return post('/erp/v1/approval/instance/reject', { ...context, instanceId, comment })
}

export function withdrawApprovalInstance(instanceId: string, comment?: string) {
  return post('/erp/v1/approval/instance/withdraw', { ...context, instanceId, comment })
}
