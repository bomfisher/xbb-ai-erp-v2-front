import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import AdminShell from './layouts/AdminShell.vue'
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

export function createAdminRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      {
        path: '/',
        component: AdminShell,
        children: [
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
            path: 'masterData/customer',
            name: 'master-data-customer',
            component: CustomerListPage,
          },
          {
            path: 'masterData/supplier',
            name: 'master-data-supplier',
            component: SupplierListPage,
          },
          {
            path: 'masterData/warehouse',
            name: 'master-data-warehouse',
            component: WarehouseListPage,
          },
          {
            path: 'masterData/productSpu',
            name: 'master-data-product-spu',
            component: ProductSpuListPage,
          },
          {
            path: 'purchase/purchaseOrder',
            name: 'purchase-purchase-order-list',
            component: PurchaseOrderListPage,
          },
          {
            path: 'purchase/purchaseInbound',
            name: 'purchase-purchase-inbound-list',
            component: PurchaseInboundListPage,
          },
          {
            path: 'sales/salesOrder',
            name: 'sales-sales-order-list',
            component: SalesOrderListPage,
          },
          {
            path: 'sales/salesOutbound',
            name: 'sales-sales-outbound-list',
            component: SalesOutboundListPage,
          },
          { path: 'inventory/stockQuery', name: 'inventory-stock-query', component: StockQueryPage },
          {
            path: '',
            name: 'root',
            component: DemoListPage,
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
