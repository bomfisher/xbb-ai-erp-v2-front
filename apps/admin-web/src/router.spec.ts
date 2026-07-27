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
})
