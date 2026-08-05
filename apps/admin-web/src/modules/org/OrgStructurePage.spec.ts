import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import OrgStructurePage from './OrgStructurePage.vue'

function ok(data: unknown) {
  return {
    ok: true,
    json: async () => ({ code: '1', message: '', success: true, data }),
  }
}

function fail(message: string) {
  return {
    ok: true,
    json: async () => ({ code: '0', message, success: false, data: null }),
  }
}

describe('OrgStructurePage', () => {
  it('searches employees on enter', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ treeList: [{ id: 10, departmentName: '总部', children: [] }], flatList: [] }))
      .mockResolvedValueOnce(ok({ list: [], pageNum: 1, pageSize: 20, total: 0 }))
      .mockResolvedValueOnce(ok({ list: [], pageNum: 1, pageSize: 20, total: 0 }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(OrgStructurePage)
    await flushPromises()

    const input = wrapper.get('input.org-search-input')
    await input.setValue('张三')
    await input.trigger('keyup.enter')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2]?.[0]).toBe('/erp/v1/org/employee/list')
  })

  it('shows role column and saves employee roles', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ treeList: [{ id: 10, departmentName: '总部', children: [] }], flatList: [] }))
      .mockResolvedValueOnce(ok({
        list: [
          {
            id: 'EMP-1001',
            userCode: 'E001',
            userName: '张三',
            email: 'zhangsan@example.com',
            jobNo: 'JOB-001',
            mainDepartmentId: 10,
            mainDepartmentName: '总部',
            employmentStatus: 'ACTIVE',
            userStatus: 1,
            roleIdList: [101],
            roleNameList: ['超级管理员'],
          },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))
      .mockResolvedValueOnce(ok({
        mainData: {
          id: 'EMP-1001',
          userCode: 'E001',
          userName: '张三',
          email: 'zhangsan@example.com',
          jobNo: 'JOB-001',
          mainDepartmentId: 10,
          mainDepartmentName: '总部',
          employmentStatus: 'ACTIVE',
          userStatus: 1,
          roleIdList: [101],
          roleNameList: ['超级管理员'],
        },
        departmentIdList: [10, 11],
        roleIdList: [101],
        roleList: [{ id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 }],
      }))
      .mockResolvedValueOnce(ok({
        list: [
          { id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 },
          { id: 102, roleName: '采购员', roleType: 'CUSTOM', roleStatus: 1 },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 2,
      }))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({
        list: [
          {
            id: 'EMP-1001',
            userCode: 'E001',
            userName: '张三',
            email: 'zhangsan@example.com',
            jobNo: 'JOB-001',
            mainDepartmentId: 10,
            mainDepartmentName: '总部',
            employmentStatus: 'ACTIVE',
            userStatus: 1,
            roleIdList: [101, 102],
            roleNameList: ['超级管理员', '采购员'],
          },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(OrgStructurePage)
    await flushPromises()

    expect(wrapper.text()).toContain('超级管理员')

    const editButton = wrapper.get('tbody .ghost-btn')
    await editButton.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('编辑员工角色')
    const checkboxes = wrapper.findAll('.role-option-item input[type="checkbox"]')
    await checkboxes[1]?.trigger('change')
    await flushPromises()

    const saveButton = wrapper.findAll('button.brand-btn').find(item => item.text().includes('保存角色'))
    await saveButton?.trigger('click')
    await flushPromises()

    const saveCall = fetchMock.mock.calls.find(call => call[0] === '/erp/v1/org/employee/save')
    expect(JSON.parse(String(saveCall?.[1]?.body))).toEqual({
      corpid: 'demo-corp',
      userId: 'EMP-1001',
      id: 'EMP-1001',
      userCode: 'E001',
      userName: '张三',
      email: 'zhangsan@example.com',
      jobNo: 'JOB-001',
      mainDepartmentId: 10,
      userStatus: 1,
      employmentStatus: 'ACTIVE',
      departmentIdList: [10, 11],
      roleIdList: [101, 102],
    })
  })

  it('filters disabled roles before saving employee roles', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ treeList: [{ id: 10, departmentName: '总部', children: [] }], flatList: [] }))
      .mockResolvedValueOnce(ok({
        list: [
          {
            id: 'EMP-1001',
            userCode: 'E001',
            userName: '张三',
            mainDepartmentId: 10,
            mainDepartmentName: '总部',
            employmentStatus: 'ACTIVE',
            userStatus: 1,
            roleIdList: [101, 199],
            roleNameList: ['超级管理员', '历史停用角色'],
          },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))
      .mockResolvedValueOnce(ok({
        mainData: {
          id: 'EMP-1001',
          userCode: 'E001',
          userName: '张三',
          mainDepartmentId: 10,
          mainDepartmentName: '总部',
          employmentStatus: 'ACTIVE',
          userStatus: 1,
        },
        departmentIdList: [10],
        roleIdList: [101, 199],
        roleList: [
          { id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 },
          { id: 199, roleName: '历史停用角色', roleType: 'CUSTOM', roleStatus: 0 },
        ],
      }))
      .mockResolvedValueOnce(ok({
        list: [{ id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 }],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))
      .mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok({
        list: [
          {
            id: 'EMP-1001',
            userCode: 'E001',
            userName: '张三',
            mainDepartmentId: 10,
            mainDepartmentName: '总部',
            employmentStatus: 'ACTIVE',
            userStatus: 1,
            roleIdList: [101],
            roleNameList: ['超级管理员'],
          },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(OrgStructurePage)
    await flushPromises()

    await wrapper.get('tbody .ghost-btn').trigger('click')
    await flushPromises()

    const saveButton = wrapper.findAll('button.brand-btn').find(item => item.text().includes('保存角色'))
    await saveButton?.trigger('click')
    await flushPromises()

    const saveCall = fetchMock.mock.calls.find(call => call[0] === '/erp/v1/org/employee/save')
    expect(JSON.parse(String(saveCall?.[1]?.body)).roleIdList).toEqual([101])
  })

  it('shows backend error when saving roles is rejected', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(ok({ treeList: [{ id: 10, departmentName: '总部', children: [] }], flatList: [] }))
      .mockResolvedValueOnce(ok({
        list: [
          {
            id: 'EMP-1001',
            userCode: 'E001',
            userName: '张三',
            mainDepartmentId: 10,
            mainDepartmentName: '总部',
            employmentStatus: 'ACTIVE',
            userStatus: 1,
            roleIdList: [101],
            roleNameList: ['超级管理员'],
          },
        ],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))
      .mockResolvedValueOnce(ok({
        mainData: {
          id: 'EMP-1001',
          userCode: 'E001',
          userName: '张三',
          mainDepartmentId: 10,
          mainDepartmentName: '总部',
          employmentStatus: 'ACTIVE',
          userStatus: 1,
        },
        departmentIdList: [10],
        roleIdList: [101],
        roleList: [{ id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 }],
      }))
      .mockResolvedValueOnce(ok({
        list: [{ id: 101, roleName: '超级管理员', roleType: 'SYSTEM', roleStatus: 1 }],
        pageNum: 1,
        pageSize: 20,
        total: 1,
      }))
      .mockResolvedValueOnce(fail('不能删除自己的超级管理员角色'))

    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mount(OrgStructurePage)
    await flushPromises()

    await wrapper.get('tbody .ghost-btn').trigger('click')
    await flushPromises()

    const checkbox = wrapper.get('.role-option-item input[type="checkbox"]')
    await checkbox.trigger('change')
    await flushPromises()

    const saveButton = wrapper.findAll('button.brand-btn').find(item => item.text().includes('保存角色'))
    await saveButton?.trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('不能删除自己的超级管理员角色')
  })
})
