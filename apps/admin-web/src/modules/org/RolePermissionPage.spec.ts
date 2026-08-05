import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import RolePermissionPage from './RolePermissionPage.vue'

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => ({ code: '1', message: '', success: true, data }),
  }
}

describe('RolePermissionPage', () => {
  it('searches roles on enter', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({
        list: [
          { id: 100, parentId: 0, permissionName: '销售业务', permissionType: 'MENU' },
        ],
      }))
      .mockResolvedValueOnce(ok({ list: [{ id: 9, roleName: '管理员' }], pageNum: 1, pageSize: 20, total: 1 }))
      .mockResolvedValueOnce(ok({ roleId: 9, permissionList: [] }))
      .mockResolvedValueOnce(ok({ list: [{ id: 9, roleName: '管理员' }], pageNum: 1, pageSize: 20, total: 1 }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(RolePermissionPage)
    await flushPromises()

    const input = wrapper.get('input.role-search-input')
    await input.setValue('管理')
    await input.trigger('keyup.enter')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(fetchMock.mock.calls[3]?.[0]).toBe('/erp/v1/org/role/list')
  })

  it('shows top menu detail and saves chinese-name layout payload', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({
        list: [
          { id: 100, parentId: 0, permissionName: '销售业务', permissionType: 'MENU' },
          { id: 300, parentId: 0, permissionName: '采购业务', permissionType: 'MENU' },
        ],
      }))
      .mockResolvedValueOnce(ok({ list: [{ id: 9, roleName: '管理员' }], pageNum: 1, pageSize: 20, total: 1 }))
      .mockResolvedValueOnce(ok({
        roleId: 9,
        permissionList: [
          {
            id: 100,
            permissionName: '销售业务',
            permissionType: 'MENU',
            selected: 1,
            children: [
              {
                id: 101,
                parentId: 100,
                permissionName: '销售报价',
                permissionType: 'MENU',
                dataScopeFlag: 1,
                selected: 1,
                dataScopeType: 'ALL',
                children: [
                  {
                    id: 201,
                    parentId: 101,
                    permissionName: '新建',
                    permissionType: 'ACTION',
                    selected: 0,
                  },
                  {
                    id: 202,
                    parentId: 101,
                    permissionName: '提交',
                    permissionType: 'ACTION',
                    selected: 1,
                  },
                ],
              },
              {
                id: 102,
                parentId: 100,
                permissionName: '销售订单',
                permissionType: 'MENU',
                dataScopeFlag: 0,
                selected: 0,
                children: [
                  {
                    id: 203,
                    parentId: 102,
                    permissionName: '审核',
                    permissionType: 'ACTION',
                    selected: 0,
                  },
                ],
              },
            ],
          },
          {
            id: 300,
            permissionName: '采购业务',
            permissionType: 'MENU',
            selected: 0,
            children: [
              {
                id: 301,
                parentId: 300,
                permissionName: '采购申请',
                permissionType: 'MENU',
                selected: 0,
                children: [],
              },
            ],
          },
        ],
      }))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({
        roleId: 9,
        permissionList: [
          {
            id: 100,
            permissionName: '销售业务',
            permissionType: 'MENU',
            selected: 1,
            children: [
              {
                id: 101,
                parentId: 100,
                permissionName: '销售报价',
                permissionType: 'MENU',
                dataScopeFlag: 1,
                selected: 1,
                dataScopeType: 'ALL',
                children: [
                  {
                    id: 201,
                    parentId: 101,
                    permissionName: '新建',
                    permissionType: 'ACTION',
                    selected: 1,
                  },
                  {
                    id: 202,
                    parentId: 101,
                    permissionName: '提交',
                    permissionType: 'ACTION',
                    selected: 1,
                  },
                ],
              },
              {
                id: 102,
                parentId: 100,
                permissionName: '销售订单',
                permissionType: 'MENU',
                dataScopeFlag: 0,
                selected: 0,
                children: [
                  {
                    id: 203,
                    parentId: 102,
                    permissionName: '审核',
                    permissionType: 'ACTION',
                    selected: 0,
                  },
                ],
              },
            ],
          },
          {
            id: 300,
            permissionName: '采购业务',
            permissionType: 'MENU',
            selected: 0,
            children: [
              {
                id: 301,
                parentId: 300,
                permissionName: '采购申请',
                permissionType: 'MENU',
                selected: 0,
                children: [],
              },
            ],
          },
        ],
      }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(RolePermissionPage)
    await flushPromises()

    expect(wrapper.text()).toContain('销售业务')
    expect(wrapper.text()).toContain('销售报价')
    expect(wrapper.text()).toContain('销售订单')
    expect(wrapper.text()).toContain('新建')
    expect(wrapper.text()).not.toContain('CUSTOMER_CREATE')

    const actionCheckboxes = wrapper.findAll('.action-cell input[type="checkbox"]')
    ;(actionCheckboxes[0]?.element as HTMLInputElement).checked = true
    await actionCheckboxes[0]?.trigger('change')
    await flushPromises()

    const buttons = wrapper.findAll('button.brand-btn')
    await buttons[1]?.trigger('click')
    await flushPromises()

    const saveCall = fetchMock.mock.calls.find((call) => call[0] === '/erp/v1/org/role/savePermission')
    expect(saveCall?.[0]).toBe('/erp/v1/org/role/savePermission')
    expect(JSON.parse(String(saveCall?.[1]?.body))).toEqual({
      corpid: 'demo-corp',
      userId: '115014265324309213',
      roleId: 9,
      permissionList: [
        {
          menuPermissionId: 100,
          selected: 1,
          dataScopeType: null,
          actionPermissionIdList: [],
        },
        {
          menuPermissionId: 101,
          selected: 1,
          dataScopeType: 'ALL',
          actionPermissionIdList: [201, 202],
        },
        {
          menuPermissionId: 102,
          selected: 0,
          dataScopeType: null,
          actionPermissionIdList: [],
        },
        {
          menuPermissionId: 300,
          selected: 0,
          dataScopeType: null,
          actionPermissionIdList: [],
        },
        {
          menuPermissionId: 301,
          selected: 0,
          dataScopeType: null,
          actionPermissionIdList: [],
        },
      ],
    })
  })

  it('toggles role status in role permission page', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({
        list: [
          { id: 100, parentId: 0, permissionName: '销售业务', permissionType: 'MENU' },
        ],
      }))
      .mockResolvedValueOnce(ok({ list: [{ id: 9, roleName: '管理员', roleStatus: 1 }], pageNum: 1, pageSize: 20, total: 1 }))
      .mockResolvedValueOnce(ok({ roleId: 9, permissionList: [] }))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({ list: [{ id: 9, roleName: '管理员', roleStatus: 0 }], pageNum: 1, pageSize: 20, total: 1 }))
      .mockResolvedValueOnce(ok({ roleId: 9, permissionList: [] }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(RolePermissionPage)
    await flushPromises()

    expect(wrapper.text()).toContain('管理员')
    expect(wrapper.text()).toContain('启用')

    const statusButton = wrapper.findAll('.role-inline-action').find((item) => item.text().includes('停用'))
    await statusButton?.trigger('click')
    await flushPromises()

    const disableCall = fetchMock.mock.calls.find((call) => call[0] === '/erp/v1/org/role/disable')
    expect(JSON.parse(String(disableCall?.[1]?.body))).toEqual({
      corpid: 'demo-corp',
      userId: '115014265324309213',
      id: 9,
    })
    expect(wrapper.text()).toContain('停用')
  })
})
