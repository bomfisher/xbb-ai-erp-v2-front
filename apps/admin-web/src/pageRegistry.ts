import OrgStructurePage from './modules/org/OrgStructurePage.vue'
import RolePermissionPage from './modules/org/RolePermissionPage.vue'
import DemoSubListPage from './modules/demo/demoSub/DemoSubListPage.vue'
import DemoListPage from './modules/demo/DemoListPage.vue'
import CustomerListPage from './modules/masterData/customer/CustomerListPage.vue'
import SupplierListPage from './modules/masterData/supplier/SupplierListPage.vue'
import WarehouseListPage from './modules/masterData/warehouse/WarehouseListPage.vue'
import ProductSpuListPage from './modules/masterData/productSpu/ProductSpuListPage.vue'
import PurchaseOrderListPage from './modules/purchase/purchaseOrder/PurchaseOrderListPage.vue'
import PurchaseInboundListPage from './modules/purchase/purchaseInbound/PurchaseInboundListPage.vue'
import SalesOrderListPage from './modules/sales/salesOrder/SalesOrderListPage.vue'
import SalesOutboundListPage from './modules/sales/salesOutbound/SalesOutboundListPage.vue'
import StockQueryPage from './modules/inventory/stockQuery/StockQueryPage.vue'
export const pageRegistry = {
  'management/org/structure/list': OrgStructurePage,
  'management/org/role-permission/list': RolePermissionPage,
  'demo/demoSub/list': DemoSubListPage,
  'demo/demo/list': DemoListPage,
  'masterData/customer/list': CustomerListPage,
  'masterData/supplier/list': SupplierListPage,
  'masterData/warehouse/list': WarehouseListPage,
  'masterData/productSpu/list': ProductSpuListPage,
  'purchase/purchaseOrder/list': PurchaseOrderListPage,
  'purchase/purchaseInbound/list': PurchaseInboundListPage,
  'sales/salesOrder/list': SalesOrderListPage,
  'sales/salesOutbound/list': SalesOutboundListPage,
  'inventory/stockQuery/list': StockQueryPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
