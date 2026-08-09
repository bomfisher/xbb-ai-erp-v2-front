import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import AdminShell from './layouts/AdminShell.vue'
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

export function createAdminRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      {
        path: '/',
        component: AdminShell,
        children: [
          {
            path: 'management/master/customers',
            name: 'customer-list',
            component: CustomerListPage,
          },
          {
            path: 'management/master/products',
            name: 'product-list',
            component: ProductListPage,
          },
          {
            path: 'management/master/suppliers',
            name: 'supplier-list',
            component: SupplierListPage,
          },
          {
            path: 'management/master/product-supplier-relations',
            name: 'sku-supplier-relation-list',
            component: SkuSupplierRelationListPage,
          },
          {
            path: 'purchase/requisitions',
            name: 'purchase-requisition-list',
            component: PurchaseListPage,
          },
          {
            path: 'purchase/receipts',
            name: 'purchase-receipt-create',
            component: PurchaseListPage,
          },
          {
            path: 'purchase/orders',
            name: 'purchase-order-list',
            component: PurchaseOrderListPage,
          },
          {
            path: 'purchase/pending-tasks',
            name: 'purchase-pending-task-list',
            component: PurchasePendingTaskListPage,
          },
          {
            path: 'purchase/source-relations',
            name: 'purchase-source-relation-list',
            component: PurchaseSourceRelationListPage,
          },
          {
            path: 'purchase/request-items',
            name: 'purchase-request-item-list',
            component: PurchaseRequestItemListPage,
          },
          {
            path: 'purchase/order-items',
            name: 'purchase-order-item-list',
            component: PurchaseOrderItemListPage,
          },
          {
            path: 'purchase/inbounds',
            name: 'purchase-inbound-list',
            component: PurchaseInboundListPage,
          },
          {
            path: 'management/org/structures',
            name: 'org-structure-page',
            component: OrgStructurePage,
          },
          {
            path: 'management/org/structure/list',
            name: 'org-structure-list-page',
            component: OrgStructurePage,
          },
          {
            path: 'management/org/role-permissions',
            name: 'role-permission-page',
            component: RolePermissionPage,
          },
          {
            path: 'management/org/role-permission/list',
            name: 'role-permission-list-page',
            component: RolePermissionPage,
          },
          {
            path: 'demo/demoSub',
            name: 'demo-sub-list',
            component: DemoSubListPage,
          },
          {
            path: 'demo/demo',
            name: 'demo-list',
            component: DemoListPage,
          },
          {
            path: '',
            name: 'root',
            component: CustomerListPage,
          },
        ],
      },
      {
        path: '/:pathMatch(.*)*',
        redirect: '/',
      },
    ],
  })
}
