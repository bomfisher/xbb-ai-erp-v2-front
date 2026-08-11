import OrgStructurePage from './modules/org/OrgStructurePage.vue'
import RolePermissionPage from './modules/org/RolePermissionPage.vue'
import DemoSubListPage from './modules/demo/demoSub/DemoSubListPage.vue'
import DemoListPage from './modules/demo/DemoListPage.vue'
export const pageRegistry = {
  'management/org/structure/list': OrgStructurePage,
  'management/org/role-permission/list': RolePermissionPage,
  'demo/demoSub/list': DemoSubListPage,
  'demo/demo/list': DemoListPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
