export const MOBILE_PAGES = [
  { id: 'mobile-home', title: '移动端首页', href: './pages/mobile-home.html', tag: '移动端', section: 'primary' },
  { id: 'mobile-menu', title: '移动端菜单', href: './pages/mobile-menu.html', tag: '移动端', section: 'primary' },
  { id: 'mobile-messages', title: '移动端消息', href: './pages/mobile-messages.html', tag: '移动端', section: 'primary' },
  { id: 'mobile-approvals', title: '移动端审批', href: './pages/mobile-approvals.html', tag: '移动端', section: 'primary' },
  { id: 'mobile-list-filter', title: '移动端列表含筛选', href: './pages/mobile-list-filter.html', tag: '移动端', section: 'secondary', backHref: './mobile-menu.html' },
  { id: 'mobile-create', title: '移动端新建', href: './pages/mobile-create.html', tag: '移动端', section: 'secondary', backHref: './mobile-list-filter.html' },
  { id: 'mobile-edit', title: '移动端编辑', href: './pages/mobile-edit.html', tag: '移动端', section: 'secondary', backHref: './mobile-detail.html' },
  { id: 'mobile-detail', title: '移动端详情', href: './pages/mobile-detail.html', tag: '移动端', section: 'secondary', backHref: './mobile-list-filter.html' }
];

export const MOBILE_TAB_ITEMS = [
  { id: 'mobile-home', label: '首页' },
  { id: 'mobile-menu', label: '菜单' },
  { id: 'mobile-messages', label: '消息' },
  { id: 'mobile-approvals', label: '审批' },
  { id: 'mobile-profile', label: '我的' }
];

const pageMap = new Map(MOBILE_PAGES.map((page) => [page.id, page]));

export function findPage(pageId) {
  return pageMap.get(pageId);
}

export function listAllPages() {
  return [...MOBILE_PAGES];
}
