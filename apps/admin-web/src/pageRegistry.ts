import CustomerListPage from './modules/customer/list/CustomerListPage.vue'
import OrgStructurePage from './modules/org/OrgStructurePage.vue'
import RolePermissionPage from './modules/org/RolePermissionPage.vue'
import ProductListPage from './modules/product/list/ProductListPage.vue'
import SkuSupplierRelationListPage from './modules/product/skuSupplierRelation/SkuSupplierRelationListPage.vue'
import PurchaseOrderListPage from './modules/purchase/order/PurchaseOrderListPage.vue'
import PurchaseOrderItemListPage from './modules/purchase/orderItem/PurchaseOrderItemListPage.vue'
import PurchasePendingTaskListPage from './modules/purchase/pendingTask/PurchasePendingTaskListPage.vue'
import PurchaseRequestItemListPage from './modules/purchase/requestItem/PurchaseRequestItemListPage.vue'
import PurchaseListPage from './modules/purchase/list/PurchaseListPage.vue'
import PurchaseSourceRelationListPage from './modules/purchase/sourceRelation/PurchaseSourceRelationListPage.vue'
import SupplierListPage from './modules/supplier/list/SupplierListPage.vue'
import PurchaseInboundListPage from './modules/purchase/inbound/PurchaseInboundListPage.vue'

import DemoSubListPage from './modules/demo/demoSub/DemoSubListPage.vue'
import DemoListPage from './modules/demo/DemoListPage.vue'
export const pageRegistry = {
  'management/master/customer/list': CustomerListPage,
  'management/master/product/list': ProductListPage,
  'management/master/product-supplier-relation/list': SkuSupplierRelationListPage,
  'management/master/supplier/list': SupplierListPage,
  'purchase/requisition/create': PurchaseListPage,
  'purchase/receipt/create': PurchaseListPage,
  'purchase/order/create': PurchaseOrderListPage,
  'purchase/pending-task/list': PurchasePendingTaskListPage,
  'purchase/source-relation/list': PurchaseSourceRelationListPage,
  'purchase/request-item/list': PurchaseRequestItemListPage,
  'purchase/order-item/list': PurchaseOrderItemListPage,
  'management/org/structure/list': OrgStructurePage,
  'purchase/inbound/list': PurchaseInboundListPage,
  'purchase/inbound/create': PurchaseInboundListPage,
  'management/org/role-permission/list': RolePermissionPage,
  'demo/demoSub/list': DemoSubListPage,
  'demo/demo/list': DemoListPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
