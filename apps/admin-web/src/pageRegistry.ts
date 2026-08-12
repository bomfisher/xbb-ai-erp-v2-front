import OrgStructurePage from './modules/org/OrgStructurePage.vue'
import RolePermissionPage from './modules/org/RolePermissionPage.vue'
import DemoSubListPage from './modules/demo/demoSub/DemoSubListPage.vue'
import DemoListPage from './modules/demo/DemoListPage.vue'
import CustomerListPage from './modules/masterData/customer/CustomerListPage.vue'
import SupplierListPage from './modules/masterData/supplier/SupplierListPage.vue'
import WarehouseListPage from './modules/masterData/warehouse/WarehouseListPage.vue'
export const pageRegistry = {
  'management/org/structure/list': OrgStructurePage,
  'management/org/role-permission/list': RolePermissionPage,
  'demo/demoSub/list': DemoSubListPage,
  'demo/demo/list': DemoListPage,
  'masterData/customer/list': CustomerListPage,
  'masterData/supplier/list': SupplierListPage,
  'masterData/warehouse/list': WarehouseListPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
