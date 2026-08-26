import type { BusinessSelectConfig } from '../list/types'

export type BusinessSelectProvider = {
  quickSearchUrl: string
  dialogSearchUrl: string
  getByIdUrl: string
  placeholder: string
  dialogTitle: string
}

export const businessSelectRequestContext = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
} as const

const memberProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/memberSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/memberSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/memberSelect/getById',
  placeholder: '请选择员工',
  dialogTitle: '选择员工',
}

const departmentProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/org/departmentSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/org/departmentSelect/dialogSearch',
  getByIdUrl: '/erp/v1/org/departmentSelect/getById',
  placeholder: '请选择部门',
  dialogTitle: '选择部门',
}

const demoProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/demo/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/demo/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/demo/businessSelect/getById',
  placeholder: '请选择数据',
  dialogTitle: '选择数据',
}

const supplierProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/masterData/supplier/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/masterData/supplier/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/masterData/supplier/businessSelect/getById',
  placeholder: '请选择供应商',
  dialogTitle: '选择供应商',
}

const warehouseProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/masterData/warehouse/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/masterData/warehouse/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/masterData/warehouse/businessSelect/getById',
  placeholder: '请选择仓库',
  dialogTitle: '选择仓库',
}

const fundAccountProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/masterData/fundAccount/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/masterData/fundAccount/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/masterData/fundAccount/businessSelect/getById',
  placeholder: '请选择资金账户',
  dialogTitle: '选择资金账户',
}

const productSkuProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/product/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/product/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/product/businessSelect/getById',
  placeholder: '请选择商品',
  dialogTitle: '选择商品',
}

const purchaseOrderProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/purchase/purchaseOrder/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/purchase/purchaseOrder/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/purchase/purchaseOrder/businessSelect/getById',
  placeholder: '请选择采购订单',
  dialogTitle: '选择采购订单',
}

const customerProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/masterData/customer/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/masterData/customer/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/masterData/customer/businessSelect/getById',
  placeholder: '请选择客户',
  dialogTitle: '选择客户',
}

const salesOrderProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/sales/salesOrder/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/sales/salesOrder/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/sales/salesOrder/businessSelect/getById',
  placeholder: '请选择销售订单',
  dialogTitle: '选择销售订单',
}

const salesOutboundSourceProductProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/sales/salesOutbound/sourceProductSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/sales/salesOutbound/sourceProductSelect/dialogSearch',
  getByIdUrl: '/erp/v1/sales/salesOutbound/sourceProductSelect/getById',
  placeholder: '请选择源单产品',
  dialogTitle: '选择源单产品',
}

const salesInvoiceProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/sales/salesInvoice/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/sales/salesInvoice/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/sales/salesInvoice/businessSelect/getById',
  placeholder: '请选择销售发票',
  dialogTitle: '选择销售发票',
}

const purchaseInvoiceProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/purchase/purchaseInvoice/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/purchase/purchaseInvoice/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/purchase/purchaseInvoice/businessSelect/getById',
  placeholder: '请选择采购发票',
  dialogTitle: '选择采购发票',
}

const receivableProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/settlement/receivable/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/settlement/receivable/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/settlement/receivable/businessSelect/getById',
  placeholder: '请先选择客户，再选择应收款',
  dialogTitle: '选择应收款',
}

const payableProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/settlement/payable/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/settlement/payable/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/settlement/payable/businessSelect/getById',
  placeholder: '请先选择供应商，再选择应付款',
  dialogTitle: '选择应付款',
}

const receiptProvider: BusinessSelectProvider = {
  quickSearchUrl: '/erp/v1/settlement/advanceReceipt/businessSelect/quickSearch',
  dialogSearchUrl: '/erp/v1/settlement/advanceReceipt/businessSelect/dialogSearch',
  getByIdUrl: '/erp/v1/settlement/advanceReceipt/businessSelect/getById',
  placeholder: '请选择预收款',
  dialogTitle: '选择预收款',
}

const providers: Record<string, BusinessSelectProvider> = {
  member: memberProvider,
  'member:default': memberProvider,
  department: departmentProvider,
  'department:default': departmentProvider,
  DEMO: demoProvider,
  SUPPLIER: supplierProvider,
  WAREHOUSE: warehouseProvider,
  FUND_ACCOUNT: fundAccountProvider,
  PRODUCT_SKU: productSkuProvider,
  PURCHASE_ORDER: purchaseOrderProvider,
  CUSTOMER: customerProvider,
  SALES_ORDER: salesOrderProvider,
  SALES_OUTBOUND_SOURCE_PRODUCT: salesOutboundSourceProductProvider,
  SALES_INVOICE: salesInvoiceProvider,
  PURCHASE_INVOICE: purchaseInvoiceProvider,
  RECEIVABLE: receivableProvider,
  PAYABLE: payableProvider,
  RECEIPT: receiptProvider,
  ADVANCE_RECEIPT: receiptProvider,
  supplier: supplierProvider,
  'product-sku': productSkuProvider,
  ORG_MEMBER: memberProvider,
  ORG_DEPARTMENT: departmentProvider,
}

function buildProviderKey(config: BusinessSelectConfig) {
  if (config.providerCode?.trim()) {
    return `${config.businessType ?? ''}:${config.providerCode.trim()}`
  }
  return config.businessType ?? config.businessCode ?? ''
}

export function resolveBusinessSelectProvider(config: BusinessSelectConfig) {
  if (config.businessCode && providers[config.businessCode]) {
    return providers[config.businessCode]
  }
  const provider = providers[buildProviderKey(config)] ?? (config.businessType ? providers[config.businessType] : undefined)
  if (!provider) {
    throw new Error(`未注册业务选择提供者：${buildProviderKey(config)}`)
  }
  return provider
}
