import type { ApiEnvelope } from '../../components/list/types'

export const orgBusinessContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

export type DepartmentTreeItem = {
  id: number
  departmentCode?: string
  departmentName?: string
  parentId?: number
  departmentLevel?: number
  departmentStatus?: number
  children: DepartmentTreeItem[]
}

export type DepartmentTreeResponse = {
  treeList: DepartmentTreeItem[]
  flatList: DepartmentTreeItem[]
}

export type EmployeeListItem = {
  id: string
  userCode?: string
  userName?: string
  email?: string
  jobNo?: string
  mainDepartmentId?: number
  mainDepartmentName?: string
  employmentStatus?: string
  userStatus?: number
  roleIdList?: number[]
  roleNameList?: string[]
}

export type RoleListItem = {
  id: number
  roleCode?: string
  roleName?: string
  roleType?: string
  roleStatus?: number
}

export type RoleListResponse = {
  total?: number
  pageNum?: number
  pageSize?: number
  list: RoleListItem[]
}

export type EmployeeListResponse = {
  total?: number
  pageNum?: number
  pageSize?: number
  list: EmployeeListItem[]
}

export type EmployeeDetailResponse = {
  mainData: EmployeeListItem
  roleIdList: number[]
  roleList: RoleListItem[]
  departmentIdList?: number[]
}

export type EmployeeSavePayload = {
  id: string
  userId: string
  userCode?: string
  userName?: string
  email?: string
  jobNo?: string
  mainDepartmentId?: number
  userStatus?: number
  employmentStatus?: string
  entryTime?: number
  resignedTime?: number
  remark?: string
  departmentIdList?: number[]
  roleIdList: number[]
}

export type PermissionType = 'MENU' | 'ACTION'
export type DataScopeType = 'SELF' | 'DEPT' | 'DEPT_AND_CHILD' | 'ALL'

export type PermissionDetailItem = {
  id: number
  parentId?: number
  permissionCode?: string
  permissionName?: string
  permissionType?: PermissionType
  menuAlias?: string
  actionCode?: string
  dataScopeFlag?: number
  permissionStatus?: number
  selected?: number
  dataScopeType?: DataScopeType | null
  children?: PermissionDetailItem[]
}

export type RolePermissionDetailResponse = {
  roleId: number
  roleName?: string
  permissionList: PermissionDetailItem[]
}

export type RolePermissionSaveItem = {
  menuPermissionId: number
  selected: number
  dataScopeType?: DataScopeType | null
  actionPermissionIdList: number[]
}

export type PermissionListItem = {
  id: number
  parentId?: number
  permissionName?: string
  permissionType?: PermissionType
  dataScopeFlag?: number
  permissionStatus?: number
}

export type PermissionListResponse = {
  list: PermissionListItem[]
}

export async function fetchDepartmentTree(departmentStatus?: number) {
  return postJson<DepartmentTreeResponse>('/erp/v1/org/department/tree', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    departmentStatus,
  })
}

export async function fetchEmployeeList(pageNum = 1, keyword = '', departmentId?: number) {
  return postJson<EmployeeListResponse>('/erp/v1/org/employee/list', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    pageNum,
    pageSize: 20,
    keyword,
    departmentId,
  })
}

export async function fetchEmployeeDetail(id: string) {
  return postJson<EmployeeDetailResponse>('/erp/v1/org/employee/detail', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    id,
  })
}

export async function saveEmployee(payload: EmployeeSavePayload) {
  return postJson('/erp/v1/org/employee/save', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    ...payload,
  })
}

export async function fetchRoleList(pageNum = 1, keyword = '', roleStatus?: number) {
  return postJson<RoleListResponse>('/erp/v1/org/role/list', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    pageNum,
    pageSize: 20,
    keyword,
    roleStatus,
  })
}

export async function enableRole(id: number) {
  return postJson('/erp/v1/org/role/enable', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    id,
  })
}

export async function disableRole(id: number) {
  return postJson('/erp/v1/org/role/disable', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    id,
  })
}

export async function fetchPermissionList(permissionType = 'MENU', permissionStatus = 1) {
  return postJson<PermissionListResponse>('/erp/v1/org/permission/list', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    permissionType,
    permissionStatus,
  })
}

export async function fetchRolePermissionDetail(roleId: number) {
  return postJson<RolePermissionDetailResponse>('/erp/v1/org/role/permissionDetail', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    id: roleId,
  })
}

export async function saveRolePermission(roleId: number, permissionList: RolePermissionSaveItem[]) {
  return postJson('/erp/v1/org/role/savePermission', {
    corpid: orgBusinessContext.corpid,
    userId: orgBusinessContext.userId,
    roleId,
    permissionList,
  })
}

async function postJson<T>(url: string, payload: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`请求失败：${response.status}`)
  }

  const result = (await response.json()) as ApiEnvelope<T>
  if (result.success === false) {
    throw new Error(result.message)
  }
  return result.data
}
