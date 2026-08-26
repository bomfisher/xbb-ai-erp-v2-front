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
import StockTransactionQueryPage from './modules/inventory/stockTransactionQuery/StockTransactionQueryPage.vue'

import ReceiptListPage from './modules/settlement/receipt/ReceiptListPage.vue'

import AdvanceReceiptListPage from './modules/settlement/advanceReceipt/AdvanceReceiptListPage.vue'

import FundAccountListPage from './modules/masterData/fundAccount/FundAccountListPage.vue'

import ReceivableListPage from './modules/settlement/receivable/ReceivableListPage.vue'

import SalesInvoiceListPage from './modules/sales/salesInvoice/SalesInvoiceListPage.vue'

import BizNoListPage from './modules/system/bizNo/BizNoListPage.vue'
import BusinessConfigPage from './modules/system/businessConfig/BusinessConfigPage.vue'
import DataDictionaryPage from './modules/system/dataDictionary/DataDictionaryPage.vue'
import ApprovalFlowPage from './modules/system/approvalFlow/ApprovalFlowPage.vue'

import ReceiptWriteoffListPage from './modules/settlement/receiptWriteoff/ReceiptWriteoffListPage.vue'

import PaymentListPage from './modules/settlement/payment/PaymentListPage.vue'
import AdvancePaymentListPage from './modules/settlement/advancePayment/AdvancePaymentListPage.vue'
import PayableListPage from './modules/settlement/payable/PayableListPage.vue'
import PurchaseInvoiceListPage from './modules/purchase/purchaseInvoice/PurchaseInvoiceListPage.vue'
import PaymentWriteoffPlaceholderPage from './modules/settlement/paymentWriteoff/PaymentWriteoffPlaceholderPage.vue'
import ApprovalInstanceListPage from './modules/approval/instance/ApprovalInstanceListPage.vue'

export function createAdminRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      {
        path: '/',
        component: AdminShell,
        children: [
          {
            path: 'management/approval/list',
            name: 'approval-instance-list-page',
            component: ApprovalInstanceListPage,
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
          { path: 'inventory/stockTransactionQuery', name: 'inventory-stock-transaction-query', component: StockTransactionQueryPage },
          {
            path: 'settlement/receipt',
            name: 'settlement-receipt',
            component: ReceiptListPage,
          },
          {
            path: 'settlement/advanceReceipt',
            name: 'settlement-advance-receipt',
            component: AdvanceReceiptListPage,
          },
          {
            path: 'management/master/fund-accounts',
            name: 'fund-account-list',
            component: FundAccountListPage,
          },
          {
            path: 'settlement/receivable',
            name: 'settlement-receivable',
            component: ReceivableListPage,
          },
          {
            path: 'sales/salesInvoice',
            name: 'sales-sales-invoice-list',
            component: SalesInvoiceListPage,
          },
          {
            path: 'management/system/biz-no/list',
            name: 'system-biz-no-list',
            component: BizNoListPage,
          },
          {
            path: 'management/system/data-dictionary',
            name: 'system-data-dictionary',
            component: DataDictionaryPage,
          },
          {
            path: 'management/system/business-config',
            name: 'system-business-config',
            component: BusinessConfigPage,
          },
          {
            path: 'management/system/approval-flow',
            name: 'system-approval-flow',
            component: ApprovalFlowPage,
          },
          {
            path: 'settlement/receiptWriteoff',
            name: 'settlement-receipt-writeoff',
            component: ReceiptWriteoffListPage,
          },
          {
            path: 'settlement/payment',
            name: 'settlement-payment',
            component: PaymentListPage,
          },
          {
            path: 'settlement/advancePayment',
            name: 'settlement-advance-payment',
            component: AdvancePaymentListPage,
          },
          {
            path: 'settlement/paymentWriteoff',
            name: 'settlement-payment-writeoff',
            component: PaymentWriteoffPlaceholderPage,
          },
          {
            path: 'settlement/payable',
            name: 'settlement-payable',
            component: PayableListPage,
          },
          {
            path: 'purchase/purchaseInvoice',
            name: 'purchase-purchase-invoice',
            component: PurchaseInvoiceListPage,
          },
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
