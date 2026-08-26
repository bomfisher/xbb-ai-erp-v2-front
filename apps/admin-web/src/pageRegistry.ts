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
export const pageRegistry = {
  'management/approval/list': ApprovalInstanceListPage,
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
  'inventory/stockTransactionQuery/list': StockTransactionQueryPage,
  'settlement/receipt/list': ReceiptListPage,
  'settlement/advanceReceipt/list': AdvanceReceiptListPage,
  'management/master/fund-account/list': FundAccountListPage,
  'settlement/receivable/list': ReceivableListPage,
  'sales/salesInvoice/list': SalesInvoiceListPage,
  'management/system/biz-no/list': BizNoListPage,
  'management/system/data-dictionary': DataDictionaryPage,
  'management/system/business-config': BusinessConfigPage,
  'management/system/approval-flow': ApprovalFlowPage,
  'settlement/receiptWriteoff/list': ReceiptWriteoffListPage,
  'settlement/payment/list': PaymentListPage,
  'settlement/payment': PaymentListPage,
  'settlement/advancePayment/list': AdvancePaymentListPage,
  'settlement/advancePayment': AdvancePaymentListPage,
  'settlement/paymentWriteoff': PaymentWriteoffPlaceholderPage,
  'settlement/payable/list': PayableListPage,
  'settlement/payable': PayableListPage,
  'purchase/purchaseInvoice/list': PurchaseInvoiceListPage,
  'purchase/purchaseInvoice': PurchaseInvoiceListPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
