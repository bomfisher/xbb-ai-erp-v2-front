<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  disableRole,
  enableRole,
  fetchPermissionList,
  fetchRoleList,
  fetchRolePermissionDetail,
  saveRolePermission,
  type DataScopeType,
  type PermissionDetailItem,
  type PermissionListItem,
  type RoleListItem,
  type RolePermissionSaveItem,
} from './orgApi'

const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const roleKeyword = ref('')
const roles = ref<RoleListItem[]>([])
const roleStatusFilter = ref<number | undefined>(undefined)
const roleStatusUpdatingId = ref<number | undefined>(undefined)
const selectedRoleId = ref<number | undefined>(undefined)
const selectedRoleName = ref('')
const permissions = ref<PermissionDetailItem[]>([])
const topMenuCatalog = ref<PermissionListItem[]>([])
const activeTopMenuId = ref<number | undefined>(undefined)

const dataScopeOptions: Array<{ label: string; value: DataScopeType }> = [
  { label: '本人', value: 'SELF' },
  { label: '本部门', value: 'DEPT' },
  { label: '本部门及子部门', value: 'DEPT_AND_CHILD' },
  { label: '全部', value: 'ALL' },
]

const selectedCount = computed(() => countSelectedPermissions(permissions.value))
const topMenus = computed(() => buildTopMenus(permissions.value, topMenuCatalog.value))
const activeTopMenu = computed(() => topMenus.value.find((item) => item.id === activeTopMenuId.value) ?? topMenus.value[0])
const submenuPermissions = computed(() => (activeTopMenu.value?.children ?? []).filter(isMenu))

onMounted(async () => {
  await loadPage()
})

async function loadPage() {
  loading.value = true
  errorMessage.value = ''
  try {
    await loadTopMenuCatalog()
    await loadRoles(1)
    const firstRole = roles.value[0]
    if (firstRole?.id != null) {
      await handleSelectRole(firstRole)
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '角色权限加载失败'
  } finally {
    loading.value = false
  }
}

async function loadTopMenuCatalog() {
  const payload = await fetchPermissionList('MENU', 1)
  topMenuCatalog.value = (payload.list ?? []).filter((item) => isRootMenu(item))
}

async function loadRoles(pageNum = 1) {
  const payload = await fetchRoleList(pageNum, roleKeyword.value, roleStatusFilter.value)
  roles.value = payload.list ?? []
}

async function handleSearchRole() {
  await loadRoles(1)
}

async function handleToggleRoleStatus(role: RoleListItem) {
  if (role.id == null) {
    return
  }
  roleStatusUpdatingId.value = role.id
  errorMessage.value = ''
  try {
    if (role.roleStatus === 1) {
      await disableRole(role.id)
    } else {
      await enableRole(role.id)
    }
    await loadRoles(1)
    const currentRole = roles.value.find((item) => item.id === selectedRoleId.value)
    if (currentRole) {
      await handleSelectRole(currentRole)
    }
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '角色状态更新失败'
  } finally {
    roleStatusUpdatingId.value = undefined
  }
}

async function handleSelectRole(role: RoleListItem) {
  selectedRoleId.value = role.id
  selectedRoleName.value = role.roleName || '未命名角色'
  const payload = await fetchRolePermissionDetail(role.id)
  permissions.value = normalizePermissions(payload.permissionList ?? [])
  resetActiveTopMenu()
}

function roleStatusText(value?: number) {
  return value === 1 ? '启用' : value === 0 ? '停用' : '—'
}

function roleStatusActionText(value?: number) {
  return value === 1 ? '停用' : '启用'
}

function normalizePermissions(list: PermissionDetailItem[]): PermissionDetailItem[] {
  return list.map((item) => ({
    ...item,
    selected: item.selected === 1 ? 1 : 0,
    dataScopeType: item.selected === 1 ? item.dataScopeType ?? defaultDataScope(item) : null,
    children: normalizePermissions(item.children ?? []),
  }))
}

function resetActiveTopMenu() {
  activeTopMenuId.value = topMenus.value[0]?.id
}

function buildTopMenus(permissionTree: PermissionDetailItem[], catalog: PermissionListItem[]) {
  const rootMenus = permissionTree.filter(isMenu)
  if (!catalog.length) {
    return rootMenus
  }
  const rootMenuMap = new Map(rootMenus.map((item) => [item.id, item]))
  const catalogIdSet = new Set(catalog.map((item) => item.id))
  const orderedMenus = catalog.map((item) => rootMenuMap.get(item.id)).filter((item): item is PermissionDetailItem => Boolean(item))
  const extraMenus = rootMenus.filter((item) => !catalogIdSet.has(item.id))
  return [...orderedMenus, ...extraMenus]
}

function countSelectedPermissions(list: PermissionDetailItem[]): number {
  return list.reduce((count, item) => {
    const current = item.selected === 1 ? 1 : 0
    return count + current + countSelectedPermissions(item.children ?? [])
  }, 0)
}

function isRootMenu(permission: PermissionListItem) {
  return permission.permissionType === 'MENU' && (permission.parentId == null || permission.parentId <= 0)
}

function isMenu(permission: PermissionDetailItem) {
  return permission.permissionType === 'MENU'
}

function isAction(permission: PermissionDetailItem) {
  return permission.permissionType === 'ACTION'
}

function defaultDataScope(permission: PermissionDetailItem): DataScopeType | null {
  return permission.dataScopeFlag === 1 ? 'ALL' : null
}

function selectTopMenu(menuId?: number) {
  if (menuId == null) {
    return
  }
  activeTopMenuId.value = menuId
}

function toggleTopMenu(menu: PermissionDetailItem) {
  const checked = menu.selected !== 1
  menu.selected = checked ? 1 : 0
  applyMenuSelection(menu, checked)
}

function toggleSubMenu(menu: PermissionDetailItem) {
  const checked = menu.selected !== 1
  menu.selected = checked ? 1 : 0
  applyMenuSelection(menu, checked)
  if (checked) {
    markAncestorsSelected(permissions.value, menu.id)
  }
}

function toggleActionPermission(action: PermissionDetailItem) {
  const checked = action.selected !== 1
  action.selected = checked ? 1 : 0
  if (checked) {
    markAncestorsSelected(permissions.value, action.id)
  }
}

function applyMenuSelection(menu: PermissionDetailItem, checked: boolean) {
  if (menu.dataScopeFlag === 1) {
    menu.dataScopeType = checked ? menu.dataScopeType ?? 'ALL' : null
  }
  for (const child of menu.children ?? []) {
    child.selected = checked ? 1 : 0
    if (isMenu(child)) {
      applyMenuSelection(child, checked)
    }
  }
}

function markAncestorsSelected(list: PermissionDetailItem[], targetId?: number) {
  if (targetId == null) {
    return false
  }
  for (const item of list) {
    const directChildMatched = (item.children ?? []).some((child) => child.id === targetId)
    const nestedMatched = markAncestorsSelected(item.children ?? [], targetId)
    if (directChildMatched || nestedMatched) {
      item.selected = 1
      if (item.dataScopeFlag === 1) {
        item.dataScopeType = item.dataScopeType ?? 'ALL'
      }
      return true
    }
  }
  return false
}

function updateMenuDataScope(permission: PermissionDetailItem, value: string) {
  permission.dataScopeType = value as DataScopeType
}

function actionPermissions(menu: PermissionDetailItem) {
  return (menu.children ?? []).filter(isAction)
}

function buildSavePayload() {
  const payload: RolePermissionSaveItem[] = []
  walkMenus(permissions.value, payload)
  return payload
}

function walkMenus(list: PermissionDetailItem[], payload: RolePermissionSaveItem[]) {
  for (const item of list) {
    if (isMenu(item)) {
      payload.push({
        menuPermissionId: item.id,
        selected: item.selected === 1 ? 1 : 0,
        dataScopeType: item.selected === 1 && item.dataScopeFlag === 1 ? item.dataScopeType ?? 'ALL' : null,
        actionPermissionIdList: actionPermissions(item).filter((child) => child.selected === 1).map((child) => child.id),
      })
    }
    walkMenus(item.children ?? [], payload)
  }
}

async function handleSave() {
  if (selectedRoleId.value == null) {
    return
  }
  saving.value = true
  errorMessage.value = ''
  try {
    await saveRolePermission(selectedRoleId.value, buildSavePayload())
    await handleSelectRole({ id: selectedRoleId.value, roleName: selectedRoleName.value })
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '角色权限保存失败'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="role-permission-page">
    <div v-if="loading" class="menu-workspace__empty">角色权限加载中</div>
    <div v-else-if="errorMessage && !roles.length" class="menu-workspace__empty">{{ errorMessage }}</div>
    <template v-else>
      <section class="page-hero">
        <div class="section-head">
          <h2>角色权限</h2>
          <p>左边角色，右边权限。</p>
        </div>
      </section>

      <section class="org-two-column">
        <article class="surface-card role-list-panel">
          <div class="section-head">
            <h3>角色列表</h3>
            <p>选择角色后加载右侧权限。</p>
          </div>
          <div class="role-search-row">
            <input v-model="roleKeyword" class="field role-search-input" type="text" placeholder="搜索角色名称" @keyup.enter="handleSearchRole" />
            <select v-model="roleStatusFilter" class="field role-status-select" @change="handleSearchRole">
              <option :value="undefined">全部状态</option>
              <option :value="1">仅启用</option>
              <option :value="0">仅停用</option>
            </select>
            <button type="button" class="brand-btn role-search-button" @click="handleSearchRole">查询</button>
          </div>
          <ul class="role-list">
            <li v-for="role in roles" :key="role.id">
              <button
                type="button"
                class="role-item-button"
                :class="{ 'is-active': role.id === selectedRoleId }"
                @click="handleSelectRole(role)"
              >
                <div class="role-item-main">
                  <strong>{{ role.roleName || '未命名角色' }}</strong>
                </div>
                <div class="role-item-actions">
                  <span v-if="role.roleCode" class="role-code-text">{{ role.roleCode }}</span>
                  <span class="role-status-chip" :class="{ 'is-disabled': role.roleStatus === 0 }">{{ roleStatusText(role.roleStatus) }}</span>
                  <span
                    role="button"
                    tabindex="0"
                    class="role-inline-action"
                    :class="{ 'is-loading': roleStatusUpdatingId === role.id }"
                    @click.stop="handleToggleRoleStatus(role)"
                    @keydown.enter.stop="handleToggleRoleStatus(role)"
                  >
                    {{ roleStatusUpdatingId === role.id ? '处理中' : roleStatusActionText(role.roleStatus) }}
                  </span>
                </div>
              </button>
            </li>
          </ul>
        </article>

        <article class="surface-card permission-panel">
          <div class="toolbar-row permission-toolbar-row">
            <div class="section-head">
              <h3>权限明细</h3>
              <p>当前角色：{{ selectedRoleName || '未选择角色' }}，已选 {{ selectedCount }} 项。</p>
            </div>
            <div class="action-row permission-save-row">
              <button type="button" class="brand-btn" :disabled="saving || selectedRoleId == null" @click="handleSave">
                {{ saving ? '保存中' : '保存权限' }}
              </button>
            </div>
          </div>

          <div v-if="errorMessage" class="menu-workspace__card">{{ errorMessage }}</div>
          <div v-if="!topMenus.length" class="menu-workspace__empty org-empty">暂无权限数据</div>
          <div v-else class="permission-detail-layout">
            <section class="top-menu-section surface-card-plain">
              <div class="section-head compact-head">
                <h4>顶级菜单</h4>
                <p>点击菜单查看详情。</p>
              </div>
              <div class="top-menu-list">
                <button
                  v-for="menu in topMenus"
                  :key="menu.id"
                  type="button"
                  class="top-menu-button"
                  :class="{ 'is-active': menu.id === activeTopMenu?.id }"
                  @click="selectTopMenu(menu.id)"
                >
                  <input type="checkbox" :checked="menu.selected === 1" @change.stop="toggleTopMenu(menu)" />
                  <span>{{ menu.permissionName || '—' }}</span>
                </button>
              </div>
            </section>

            <section class="menu-detail-section surface-card-plain">
              <div class="section-head compact-head">
                <h4>{{ activeTopMenu?.permissionName || '菜单详情' }}</h4>
                <p>展示子菜单、操作权限和数据权限。</p>
              </div>
              <div v-if="!activeTopMenu" class="menu-workspace__empty org-empty">请选择顶级菜单</div>
              <div v-else-if="!submenuPermissions.length" class="menu-workspace__empty org-empty">当前顶级菜单暂无子菜单权限</div>
              <div v-else class="org-table-wrap">
                <table class="org-table permission-detail-table">
                  <thead>
                    <tr>
                      <th>子菜单权限</th>
                      <th>操作权限</th>
                      <th>数据权限</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="menu in submenuPermissions" :key="menu.id">
                      <td>
                        <label class="menu-cell">
                          <input type="checkbox" :checked="menu.selected === 1" @change="toggleSubMenu(menu)" />
                          <span>{{ menu.permissionName || '—' }}</span>
                        </label>
                      </td>
                      <td>
                        <div v-if="actionPermissions(menu).length" class="action-cell">
                          <label v-for="action in actionPermissions(menu)" :key="action.id" class="action-item">
                            <input type="checkbox" :checked="action.selected === 1" @change="toggleActionPermission(action)" />
                            <span>{{ action.permissionName || '—' }}</span>
                          </label>
                        </div>
                        <span v-else>—</span>
                      </td>
                      <td>
                        <select
                          v-if="menu.dataScopeFlag === 1"
                          class="field permission-scope-select"
                          :value="menu.dataScopeType ?? 'ALL'"
                          :disabled="menu.selected !== 1"
                          @change="updateMenuDataScope(menu, ($event.target as HTMLSelectElement).value)"
                        >
                          <option v-for="option in dataScopeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
                        </select>
                        <span v-else>—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </article>
      </section>
    </template>
  </section>
</template>

<style scoped>
.role-permission-page {
  display: grid;
  gap: 20px;
}

.org-two-column {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
}

.role-list-panel,
.permission-panel {
  display: grid;
  gap: 16px;
  align-content: start;
}

.role-search-row {
  display: grid;
  gap: 10px;
}

.role-search-input,
.role-status-select {
  width: 100%;
}

.role-search-button {
  justify-self: start;
}

.permission-save-row,
.permission-toolbar-row {
  justify-content: space-between;
  gap: 16px;
}

.permission-scope-select {
  width: 220px;
}

.role-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}

.role-list li {
  display: block;
}

.role-item-button {
  width: 100%;
  display: grid;
  gap: 14px;
  text-align: left;
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  background: #ffffff;
  color: var(--text-main);
  padding: 16px;
  cursor: pointer;
}

.role-item-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.role-item-main strong {
  font-size: 16px;
}

.role-item-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.role-code-text,
.role-status-text {
  color: var(--text-sub);
  font-size: 12px;
}

.role-status-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 52px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(62, 108, 255, 0.08);
  color: var(--brand);
  font-size: 12px;
  font-weight: 600;
}

.role-status-chip.is-disabled {
  background: rgba(111, 126, 155, 0.12);
  color: var(--text-sub);
}

.role-inline-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--line-strong);
  background: #fff;
  color: var(--text-main);
  font-size: 12px;
  font-weight: 600;
}

.role-inline-action.is-loading {
  color: var(--text-sub);
}

.role-item-button.is-active {
  border-color: var(--brand);
  background: rgba(62, 108, 255, 0.08);
  color: var(--brand);
}

.permission-detail-layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 20px;
}

.surface-card-plain {
  display: grid;
  gap: 16px;
  align-content: start;
}

.compact-head h4 {
  margin: 0;
  font-size: 18px;
}

.top-menu-list {
  display: grid;
  gap: 10px;
}

.top-menu-button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px;
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  background: #fff;
  color: var(--text-main);
  cursor: pointer;
  text-align: left;
}

.top-menu-button.is-active {
  border-color: var(--brand);
  background: rgba(62, 108, 255, 0.08);
}

.menu-cell,
.action-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.action-cell {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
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
  vertical-align: top;
}

.org-table th {
  color: var(--text-sub);
  font-weight: 600;
}
</style>
