import { describe, expect, it } from 'vitest'
import { pageRegistry } from '../../pageRegistry'
import { createAdminRouter } from '../../router'

const routes = createAdminRouter().getRoutes()

describe('purchase route registry', () => {
  it('registers purchase requisition page in page registry', () => {
    expect(pageRegistry['purchase/requisition/create']).toBeDefined()
  })

  it('registers purchase requisition route', () => {
    expect(routes.some(route => route.path === '/purchase/requisitions')).toBe(true)
  })

  it('registers database menu aliases for purchase requisition', () => {
    expect(pageRegistry['purchase/receipt/create']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/receipts')).toBe(true)
  })

  it('registers purchase order page in page registry', () => {
    expect(pageRegistry['purchase/order/create']).toBeDefined()
  })

  it('registers purchase order route', () => {
    expect(routes.some(route => route.path === '/purchase/orders')).toBe(true)
  })

  it('registers purchase pending-task page and route', () => {
    expect(pageRegistry['purchase/pending-task/list']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/pending-tasks')).toBe(true)
  })

  it('registers purchase source-relation page and route', () => {
    expect(pageRegistry['purchase/source-relation/list']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/source-relations')).toBe(true)
  })

  it('registers purchase request-item page and route', () => {
    expect(pageRegistry['purchase/request-item/list']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/request-items')).toBe(true)
  })

  it('registers purchase order-item page and route', () => {
    expect(pageRegistry['purchase/order-item/list']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/order-items')).toBe(true)
  })

  it('registers database menu component path for purchase inbound', () => {
    expect(pageRegistry['purchase/inbound/create']).toBeDefined()
    expect(routes.some(route => route.path === '/purchase/inbounds')).toBe(true)
  })
})
