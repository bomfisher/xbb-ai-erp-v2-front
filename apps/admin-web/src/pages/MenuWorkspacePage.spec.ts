import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it } from 'vitest'
import MenuWorkspacePage from './MenuWorkspacePage.vue'

describe('MenuWorkspacePage', () => {
  it('shows empty placeholder when no leaf is selected', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: { selectedMenu: null },
    })

    expect(wrapper.text()).toContain('暂无页面内容')
  })

  it('shows selected menu details when route page is not registered', () => {
    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'PURCHASE_REQUISITION',
          menuName: '采购申请',
          routePath: '/purchase/requisitions',
          componentPath: 'unregistered/purchase/requisition/create',
        },
      },
    })

    expect(wrapper.text()).toContain('采购申请')
    expect(wrapper.text()).toContain('/purchase/requisitions')
    expect(wrapper.text()).toContain('unregistered/purchase/requisition/create')
    expect(wrapper.text()).toContain('页面内容待后续接入')
  })

  it('renders route content when selected customer menu route is registered', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/management/master/customers',
          name: 'customer-list',
          component: { template: '<div>客户列表页</div>' },
        },
      ],
    })
    await router.push('/management/master/customers')
    await router.isReady()

    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'CUSTOMER',
          menuName: '客户列表',
          routePath: '/management/master/customers',
          componentPath: 'management/master/customer/list',
        },
      },
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('客户列表页')
  })

  it('renders route content when the registered component path has a leading slash', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/management/master/customers',
          name: 'customer-list-leading-slash',
          component: { template: '<div>客户列表页</div>' },
        },
      ],
    })
    await router.push('/management/master/customers')
    await router.isReady()

    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'CUSTOMER',
          menuName: '客户列表',
          routePath: '/management/master/customers',
          componentPath: '/management/master/customer/list',
        },
      },
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('客户列表页')
    expect(wrapper.text()).not.toContain('页面内容待后续接入')
  })

  it('renders route content when selected supplier menu route is registered', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/management/master/suppliers',
          name: 'supplier-list',
          component: { template: '<div>供应商列表页</div>' },
        },
      ],
    })
    await router.push('/management/master/suppliers')
    await router.isReady()

    const wrapper = mount(MenuWorkspacePage, {
      props: {
        selectedMenu: {
          menuCode: 'SUPPLIER',
          menuName: '供应商列表',
          routePath: '/management/master/suppliers',
          componentPath: 'management/master/supplier/list',
        },
      },
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('供应商列表页')
  })
})
