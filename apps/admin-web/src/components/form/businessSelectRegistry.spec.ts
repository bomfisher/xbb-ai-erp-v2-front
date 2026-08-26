import { describe, expect, it } from 'vitest'
import { resolveBusinessSelectProvider } from './businessSelectRegistry'

describe('businessSelectRegistry', () => {
  it('resolves the fund-account provider by business code', () => {
    expect(resolveBusinessSelectProvider({ businessCode: 'FUND_ACCOUNT' })).toEqual({
      quickSearchUrl: '/erp/v1/masterData/fundAccount/businessSelect/quickSearch',
      dialogSearchUrl: '/erp/v1/masterData/fundAccount/businessSelect/dialogSearch',
      getByIdUrl: '/erp/v1/masterData/fundAccount/businessSelect/getById',
      placeholder: '请选择资金账户',
      dialogTitle: '选择资金账户',
    })
  })

  it('resolves the sales-invoice provider by business code', () => {
    expect(resolveBusinessSelectProvider({ businessCode: 'SALES_INVOICE' })).toEqual({
      quickSearchUrl: '/erp/v1/sales/salesInvoice/businessSelect/quickSearch',
      dialogSearchUrl: '/erp/v1/sales/salesInvoice/businessSelect/dialogSearch',
      getByIdUrl: '/erp/v1/sales/salesInvoice/businessSelect/getById',
      placeholder: '请选择销售发票',
      dialogTitle: '选择销售发票',
    })
  })
})
