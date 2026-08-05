<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import FormDrawerShell from '../../components/form/FormDrawerShell.vue'
import {
  fetchDepartmentTree,
  fetchEmployeeDetail,
  fetchEmployeeList,
  fetchRoleList,
  saveEmployee,
  type DepartmentTreeItem,
  type EmployeeDetailResponse,
  type EmployeeListItem,
  type RoleListItem,
} from './orgApi'

const loading = ref(true)
const errorMessage = ref('')
const keyword = ref('')
const treeList = ref<DepartmentTreeItem[]>([])
const employees = ref<EmployeeListItem[]>([])
const selectedDepartmentId = ref<number | undefined>(undefined)
const selectedDepartmentName = ref('全部部门')

const drawerOpen = ref(false)
const drawerLoading = ref(false)
const drawerSaving = ref(false)
const drawerErrorMessage = ref('')
const editingEmployeeId = ref('')
const editingEmployeeName = ref('')
const editingEmployeeDetail = ref<EmployeeDetailResponse | null>(null)
const roleOptions = ref<RoleListItem[]>([])
const selectedRoleIds = ref<number[]>([])

const employeeCount = computed(() => employees.value.length)
const drawerDescription = computed(() => `当前员工：${editingEmployeeName.value || '—'}。勾选角色后保存。`)

onMounted(async () => {
  await loadPage()
})

async function loadPage() {
  loading.value = true
  errorMessage.value = ''
  try {
    const departmentPayload = await fetchDepartmentTree(1)
    treeList.value = departmentPayload.treeList ?? []
    const firstDepartment = findFirstDepartment(treeList.value)
    selectedDepartmentId.value = firstDepartment?.id
    selectedDepartmentName.value = firstDepartment?.departmentName || '全部部门'
    await loadEmployees(1)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '组织架构加载失败'
  } finally {
    loading.value = false
  }
}

async function loadEmployees(pageNum = 1) {
  const payload = await fetchEmployeeList(pageNum, keyword.value, selectedDepartmentId.value)
  employees.value = payload.list ?? []
}

async function handleSearch() {
  await loadEmployees(1)
}

async function handleReset() {
  keyword.value = ''
  await loadEmployees(1)
}

async function handleSelectDepartment(item: DepartmentTreeItem) {
  selectedDepartmentId.value = item.id
  selectedDepartmentName.value = item.departmentName || '未命名部门'
  await loadEmployees(1)
}

async function openRoleDrawer(employee: EmployeeListItem) {
  drawerOpen.value = true
  drawerLoading.value = true
  drawerErrorMessage.value = ''
  editingEmployeeId.value = employee.id
  editingEmployeeName.value = employee.userName || employee.userCode || employee.id
  selectedRoleIds.value = []
  try {
    const [detail, rolePayload] = await Promise.all([
      fetchEmployeeDetail(employee.id),
      fetchRoleList(1, '', 1),
    ])
    editingEmployeeDetail.value = detail
    roleOptions.value = rolePayload.list ?? []
    const activeRoleIdSet = new Set(roleOptions.value.map(item => item.id))
    selectedRoleIds.value = (detail.roleIdList ?? []).filter(roleId => activeRoleIdSet.has(roleId))
  } catch (error) {
    drawerErrorMessage.value = error instanceof Error ? error.message : '员工角色加载失败'
  } finally {
    drawerLoading.value = false
  }
}

function closeRoleDrawer() {
  drawerOpen.value = false
  drawerLoading.value = false
  drawerSaving.value = false
  drawerErrorMessage.value = ''
  editingEmployeeId.value = ''
  editingEmployeeName.value = ''
  editingEmployeeDetail.value = null
  roleOptions.value = []
  selectedRoleIds.value = []
}

function toggleRole(roleId: number) {
  if (selectedRoleIds.value.includes(roleId)) {
    selectedRoleIds.value = selectedRoleIds.value.filter(item => item !== roleId)
    return
  }
  selectedRoleIds.value = [...selectedRoleIds.value, roleId]
}

async function handleSaveRoles() {
  if (!editingEmployeeDetail.value?.mainData?.id) {
    return
  }
  drawerSaving.value = true
  drawerErrorMessage.value = ''
  const mainData = editingEmployeeDetail.value.mainData
  try {
    await saveEmployee({
      id: mainData.id,
      userId: mainData.id,
      userCode: mainData.userCode,
      userName: mainData.userName,
      email: mainData.email,
      jobNo: mainData.jobNo,
      mainDepartmentId: mainData.mainDepartmentId,
      userStatus: mainData.userStatus,
      employmentStatus: mainData.employmentStatus,
      departmentIdList: editingEmployeeDetail.value.departmentIdList ?? (mainData.mainDepartmentId != null ? [mainData.mainDepartmentId] : []),
      roleIdList: selectedRoleIds.value,
    })
    await loadEmployees(1)
    closeRoleDrawer()
  } catch (error) {
    drawerErrorMessage.value = error instanceof Error ? error.message : '员工角色保存失败'
  } finally {
    drawerSaving.value = false
  }
}

function findFirstDepartment(list: DepartmentTreeItem[]): DepartmentTreeItem | null {
  for (const item of list) {
    if (item.id != null) {
      return item
    }
    const child = findFirstDepartment(item.children ?? [])
    if (child) {
      return child
    }
  }
  return null
}

function employmentStatusText(value?: string) {
  return value === 'ACTIVE' ? '在职' : value === 'RESIGNED' ? '离职' : '—'
}

function userStatusText(value?: number) {
  return value === 1 ? '启用' : value === 0 ? '停用' : '—'
}

function roleText(employee: EmployeeListItem) {
  return employee.roleNameList?.length ? employee.roleNameList.join('、') : '—'
}
</script>

<template>
  <section class="org-structure-page">
    <div v-if="loading" class="menu-workspace__empty">组织架构加载中</div>
    <div v-else-if="errorMessage" class="menu-workspace__empty">{{ errorMessage }}</div>
    <template v-else>
      <section class="page-hero">
        <div class="section-head">
          <h2>组织架构</h2>
          <p>左边部门树，右边员工列表。</p>
        </div>
      </section>

      <section class="org-two-column">
        <article class="surface-card org-tree-panel">
          <div class="section-head">
            <h3>部门树</h3>
            <p>点击部门后刷新右侧员工列表。</p>
          </div>
          <ul class="org-tree-list">
            <li v-for="department in treeList" :key="department.id" class="org-tree-item">
              <button
                type="button"
                class="org-tree-button"
                :class="{ 'is-active': department.id === selectedDepartmentId }"
                @click="handleSelectDepartment(department)"
              >
                {{ department.departmentName || '未命名部门' }}
              </button>
              <ul v-if="department.children?.length" class="org-tree-children">
                <li v-for="child in department.children" :key="child.id" class="org-tree-item">
                  <button
                    type="button"
                    class="org-tree-button is-child"
                    :class="{ 'is-active': child.id === selectedDepartmentId }"
                    @click="handleSelectDepartment(child)"
                  >
                    {{ child.departmentName || '未命名部门' }}
                  </button>
                </li>
              </ul>
            </li>
          </ul>
        </article>

        <article class="surface-card org-table-panel">
          <div class="toolbar-row org-toolbar-row">
            <div class="section-head">
              <h3>员工列表</h3>
              <p>当前部门：{{ selectedDepartmentName }}，共 {{ employeeCount }} 人。</p>
            </div>
            <div class="action-row org-search-row">
              <input v-model="keyword" class="field org-search-input" type="text" placeholder="搜索员工姓名/编码" @keyup.enter="handleSearch" />
              <button type="button" class="ghost-btn" @click="handleReset">重置</button>
              <button type="button" class="brand-btn" @click="handleSearch">查询</button>
            </div>
          </div>

          <div v-if="!employees.length" class="menu-workspace__empty org-empty">暂无员工数据</div>
          <div v-else class="org-table-wrap">
            <table class="org-table">
              <thead>
                <tr>
                  <th>员工编码</th>
                  <th>员工姓名</th>
                  <th>邮箱</th>
                  <th>工号</th>
                  <th>主部门</th>
                  <th>角色</th>
                  <th>任职状态</th>
                  <th>启停状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="employee in employees" :key="employee.id">
                  <td>{{ employee.userCode || '—' }}</td>
                  <td>{{ employee.userName || '—' }}</td>
                  <td>{{ employee.email || '—' }}</td>
                  <td>{{ employee.jobNo || '—' }}</td>
                  <td>{{ employee.mainDepartmentName || '—' }}</td>
                  <td class="role-name-cell">{{ roleText(employee) }}</td>
                  <td>{{ employmentStatusText(employee.employmentStatus) }}</td>
                  <td>{{ userStatusText(employee.userStatus) }}</td>
                  <td>
                    <button type="button" class="ghost-btn" @click="openRoleDrawer(employee)">编辑角色</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <FormDrawerShell
        :open="drawerOpen"
        title="编辑员工角色"
        :description="drawerDescription"
        :loading="drawerLoading"
        :error-message="drawerErrorMessage"
        @close="closeRoleDrawer"
      >
        <template #header-actions>
          <button type="button" class="brand-btn" :disabled="drawerSaving" @click="handleSaveRoles">
            {{ drawerSaving ? '保存中' : '保存角色' }}
          </button>
        </template>
        <div class="role-drawer-body">
          <label v-for="role in roleOptions" :key="role.id" class="role-option-item">
            <input type="checkbox" :checked="selectedRoleIds.includes(role.id)" @change="toggleRole(role.id)" />
            <span>{{ role.roleName || '未命名角色' }}</span>
          </label>
        </div>
      </FormDrawerShell>
    </template>
  </section>
</template>

<style scoped>
.org-structure-page {
  display: grid;
  gap: 20px;
}

.org-two-column {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
}

.org-tree-panel,
.org-table-panel {
  display: grid;
  gap: 16px;
  align-content: start;
}

.org-tree-list,
.org-tree-children {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.org-tree-children {
  padding-left: 16px;
}

.org-tree-button {
  width: 100%;
  text-align: left;
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  background: #ffffff;
  color: var(--text-main);
  padding: 10px 12px;
  cursor: pointer;
}

.org-tree-button.is-child {
  background: #fafbff;
}

.org-tree-button.is-active {
  border-color: var(--brand);
  background: rgba(62, 108, 255, 0.08);
  color: var(--brand);
}

.org-toolbar-row {
  justify-content: space-between;
  gap: 16px;
}

.org-search-row {
  justify-content: flex-end;
}

.org-search-input {
  width: 220px;
}

.org-empty {
  min-height: 160px;
}

.org-table-wrap {
  overflow: auto;
}

.org-table {
  width: 100%;
  border-collapse: collapse;
}

.org-table th,
.org-table td {
  padding: 12px;
  border-bottom: 1px solid var(--line);
  text-align: left;
  color: var(--text-main);
  white-space: nowrap;
}

.org-table th {
  color: var(--text-sub);
  font-weight: 600;
}

.role-name-cell {
  max-width: 240px;
  white-space: normal;
}

.role-drawer-body {
  display: grid;
  gap: 12px;
}

.role-option-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>
