import { describe, expect, it } from 'vitest'

const routerSource = Object.values(import.meta.glob('../../../router.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string
const registrySource = Object.values(import.meta.glob('../../../pageRegistry.ts', { eager: true, query: '?raw', import: 'default' }))[0] as string

describe('PurchaseInbound route', () => {
  it('registers the root page without an item route', () => {
    expect(registrySource).toContain("'purchase/inbound/list': PurchaseInboundListPage")
    expect(routerSource).toContain("path: 'purchase/inbounds'")
    expect(routerSource).not.toContain("path: 'purchase/inbounds-items'")
  })
})
