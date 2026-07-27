import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchMenuTree, findFirstLeaf, findLeafByRoutePath, MENU_REQUEST_BODY } from './menu'

const successPayload = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  data: {
    list: [
      {
        menuCode: 'PURCHASE_CENTER',
        menuName: '采购业务',
        children: [
          {
            menuCode: 'PURCHASE_REQUISITION',
            menuName: '采购申请',
            routePath: '/purchase/requisitions',
            componentPath: 'purchase/requisition/create',
            children: [],
          },
        ],
      },
    ],
  },
}

describe('menu service', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('posts fixed request body and returns menu tree', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => successPayload,
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchMenuTree()

    expect(fetchMock).toHaveBeenCalledWith(
      '/erp/v1/menu/list',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(MENU_REQUEST_BODY),
      },
    )
    expect(result[0].menuCode).toBe('PURCHASE_CENTER')
    expect(result[0].children[0].componentPath).toBe('purchase/requisition/create')
  })

  it('returns empty array when backend returns no menus', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ corpid: 'demo-corp', userId: '115014265324309213', data: { list: [] } }),
    }))

    await expect(fetchMenuTree()).resolves.toEqual([])
  })

  it('throws readable error when request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }))

    await expect(fetchMenuTree()).rejects.toThrow('菜单加载失败：500')
  })

  it('finds menu leaf by route path', () => {
    const leaf = findLeafByRoutePath(successPayload.data.list, '/purchase/requisitions')

    expect(leaf).toEqual({
      menuCode: 'PURCHASE_REQUISITION',
      menuName: '采购申请',
      routePath: '/purchase/requisitions',
      componentPath: 'purchase/requisition/create',
    })
  })

  it('returns null when route path is not found', () => {
    expect(findLeafByRoutePath(successPayload.data.list, '/missing')).toBeNull()
  })
})
