import { createRouter, createWebHistory, type RouterHistory } from 'vue-router'
import AdminShell from './layouts/AdminShell.vue'
import CustomerListPage from './modules/customer/list/CustomerListPage.vue'

export function createAdminRouter(history: RouterHistory = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      {
        path: '/',
        component: AdminShell,
        children: [
          {
            path: 'management/master/customers',
            name: 'customer-list',
            component: CustomerListPage,
          },
          {
            path: '',
            name: 'root',
            component: CustomerListPage,
          },
        ],
      },
      {
        path: '/:pathMatch(.*)*',
        redirect: '/',
      },
    ],
  })
}
