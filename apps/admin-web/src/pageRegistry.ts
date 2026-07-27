import CustomerListPage from './modules/customer/list/CustomerListPage.vue'

export const pageRegistry = {
  'management/master/customer/list': CustomerListPage,
} as const

export type RegisteredPagePath = keyof typeof pageRegistry
