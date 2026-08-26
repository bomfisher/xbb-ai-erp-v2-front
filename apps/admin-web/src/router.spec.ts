import { describe, expect, it } from 'vitest'
import { createMemoryHistory } from 'vue-router'
import { createAdminRouter } from './router'

describe('admin router', () => {
  it('registers customer list route', async () => {
    const router = createAdminRouter(createMemoryHistory())

    await router.push('/management/master/customers')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('customer-list')
    expect(router.resolve('/management/master/customers').matched.at(-1)?.name).toBe('customer-list')
  })

  it('registers supplier list route', async () => {
    const router = createAdminRouter(createMemoryHistory())

    await router.push('/management/master/suppliers')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('supplier-list')
    expect(router.resolve('/management/master/suppliers').matched.at(-1)?.name).toBe('supplier-list')
  })

  it('registers sku supplier relation route', async () => {
    const router = createAdminRouter(createMemoryHistory())

    await router.push('/management/master/product-supplier-relations')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('sku-supplier-relation-list')
    expect(router.resolve('/management/master/product-supplier-relations').matched.at(-1)?.name).toBe('sku-supplier-relation-list')
  })

  it('registers org structure alias route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/management/org/structures').matched.at(-1)?.name).toBe('org-structure-page')
    expect(router.resolve('/management/org/structure/list').matched.at(-1)?.name).toBe('org-structure-list-page')
  })

  it('registers role permission alias route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/management/org/role-permissions').matched.at(-1)?.name).toBe('role-permission-page')
    expect(router.resolve('/management/org/role-permission/list').matched.at(-1)?.name).toBe('role-permission-list-page')
  })

  it('registers purchase order list route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/purchase/purchaseOrder').matched.at(-1)?.name).toBe('purchase-purchase-order-list')
  })

  it('registers purchase inbound list route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/purchase/purchaseInbound').matched.at(-1)?.name).toBe('purchase-purchase-inbound-list')
  })

  it('registers data dictionary route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/management/system/data-dictionary').matched.at(-1)?.name).toBe('system-data-dictionary')
  })

  it('registers approval flow route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/management/system/approval-flow').matched.at(-1)?.name).toBe('system-approval-flow')
  })

  it('registers approval center route', () => {
    const router = createAdminRouter(createMemoryHistory())

    expect(router.resolve('/management/approval/list').matched.at(-1)?.name).toBe('approval-instance-list-page')
  })
})
