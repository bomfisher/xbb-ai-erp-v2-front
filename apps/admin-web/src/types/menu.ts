export type MenuTreeNode = {
  menuCode: string
  menuName: string
  routePath?: string
  componentPath?: string
  children: MenuTreeNode[]
}

export type MenuApiResponse = {
  corpid: string
  userId: string
  data: {
    list: MenuTreeNode[]
  }
}

export type SelectedMenuLeaf = {
  menuCode: string
  menuName: string
  routePath?: string
  componentPath?: string
}

export const MENU_REQUEST_BODY = {
  corpid: 'demo-corp',
  userId: '115014265324309213',
  surface: 'PC_ADMIN',
} as const
