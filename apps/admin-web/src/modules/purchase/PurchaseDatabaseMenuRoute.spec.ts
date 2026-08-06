import { describe, expect, it } from 'vitest'

const routerSource = Object.values(import.meta.glob('../../router.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string
const registrySource = Object.values(import.meta.glob('../../pageRegistry.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string

describe('采购数据库菜单路由', () => {
  it('注册采购申请菜单给出的路由和组件路径', () => {
    expect(routerSource).toContain("path: 'purchase/receipts'")
    expect(registrySource).toContain("'purchase/receipt/create': PurchaseListPage")
  })

  it('注册采购入库菜单给出的组件路径', () => {
    expect(routerSource).toContain("path: 'purchase/inbounds'")
    expect(registrySource).toContain("'purchase/inbound/create': PurchaseInboundListPage")
  })
})
