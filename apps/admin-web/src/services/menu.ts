import { MENU_REQUEST_BODY } from '../types/menu'
import type { MenuApiResponse, MenuTreeNode, SelectedMenuLeaf } from '../types/menu'

const MENU_API_URL = '/erp/v1/menu/list'

export async function fetchMenuTree(): Promise<MenuTreeNode[]> {
  const response = await fetch(MENU_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(MENU_REQUEST_BODY),
  })

  if (!response.ok) {
    throw new Error(`菜单加载失败：${response.status}`)
  }

  const payload = (await response.json()) as MenuApiResponse
  return payload.data.list ?? []
}

export function findFirstLeaf(nodes: MenuTreeNode[]): SelectedMenuLeaf | null {
  for (const node of nodes) {
    if (!node.children.length) {
      return toSelectedLeaf(node)
    }

    const leaf = findFirstLeaf(node.children)
    if (leaf) {
      return leaf
    }
  }

  return null
}

export function findLeafByRoutePath(nodes: MenuTreeNode[], routePath: string): SelectedMenuLeaf | null {
  for (const node of nodes) {
    if (!node.children.length && node.routePath === routePath) {
      return toSelectedLeaf(node)
    }

    const leaf = findLeafByRoutePath(node.children, routePath)
    if (leaf) {
      return leaf
    }
  }

  return null
}

function toSelectedLeaf(node: MenuTreeNode): SelectedMenuLeaf {
  return {
    menuCode: node.menuCode,
    menuName: node.menuName,
    routePath: node.routePath,
    componentPath: node.componentPath,
  }
}

export { MENU_REQUEST_BODY }
