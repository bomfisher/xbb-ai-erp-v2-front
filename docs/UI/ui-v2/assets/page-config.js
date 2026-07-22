export const STANDARD_PAGES = [
  { id: 'menu-overview', title: '菜单总览', href: './pages/standard/menu-overview.html', tag: '标准页', related: ['list-page', 'home-dashboard'] },
  { id: 'list-page', title: '列表页模板', href: './pages/standard/list-page.html', tag: '标准页', related: ['detail-drawer', 'detail-standalone'] },
  { id: 'create-drawer', title: '侧开新建页', href: './pages/standard/create-drawer.html', tag: '标准页', related: ['create-modal', 'create-standalone'] },
  { id: 'create-modal', title: '中间弹窗新建页', href: './pages/standard/create-modal.html', tag: '标准页', related: ['create-drawer', 'edit-modal'] },
  { id: 'create-standalone', title: '独立新建页', href: './pages/standard/create-standalone.html', tag: '标准页', related: ['purchase-order-form', 'product-form-multi-spec'] },
  { id: 'edit-drawer', title: '侧开编辑页', href: './pages/standard/edit-drawer.html', tag: '标准页', related: ['create-drawer', 'detail-drawer'] },
  { id: 'edit-modal', title: '中间弹窗编辑页', href: './pages/standard/edit-modal.html', tag: '标准页', related: ['create-modal', 'detail-drawer'] },
  { id: 'edit-standalone', title: '独立编辑页', href: './pages/standard/edit-standalone.html', tag: '标准页', related: ['create-standalone', 'detail-standalone'] },
  { id: 'detail-drawer', title: '侧开详情页', href: './pages/standard/detail-drawer.html', tag: '标准页', related: ['list-page', 'edit-drawer'] },
  { id: 'detail-standalone', title: '独立详情页', href: './pages/standard/detail-standalone.html', tag: '标准页', related: ['list-page', 'edit-standalone'] },
  { id: 'organization-structure', title: '组织架构页', href: './pages/standard/organization-structure.html', tag: '标准页', related: ['messages-center', 'approval-list'] },
  { id: 'analytics-dashboard', title: '统计图表页', href: './pages/standard/analytics-dashboard.html', tag: '标准页', related: ['analytics-drilldown', 'home-dashboard'] },
  { id: 'analytics-drilldown', title: '统计穿透页', href: './pages/standard/analytics-drilldown.html', tag: '标准页', related: ['analytics-dashboard', 'inventory-list'] },
  { id: 'home-dashboard', title: '首页工作台', href: './pages/standard/home-dashboard.html', tag: '标准页', related: ['messages-center', 'approval-list'] },
  { id: 'messages-center', title: '消息通知页', href: './pages/standard/messages-center.html', tag: '标准页', related: ['approval-list', 'detail-standalone'] },
  { id: 'approval-list', title: '审批列表页', href: './pages/standard/approval-list.html', tag: '标准页', related: ['messages-center', 'detail-standalone'] }
];

export const DEMO_PAGES = [
  { id: 'product-form-multi-spec', title: '产品新建（多规格）', href: './pages/demo/product-form-multi-spec.html', tag: '业务 Demo', related: ['create-standalone', 'product-spu-list'] },
  { id: 'purchase-order-form', title: '采购订单新建（选商品）', href: './pages/demo/purchase-order-form.html', tag: '业务 Demo', related: ['create-standalone', 'detail-standalone'] },
  { id: 'product-spu-list', title: '产品 SPU 列表', href: './pages/demo/product-spu-list.html', tag: '业务 Demo', related: ['list-page', 'product-sku-list'] },
  { id: 'product-sku-list', title: '产品 SKU 列表', href: './pages/demo/product-sku-list.html', tag: '业务 Demo', related: ['list-page', 'product-mixed-list'] },
  { id: 'product-mixed-list', title: '产品 SPU+SKU 混合列表', href: './pages/demo/product-mixed-list.html', tag: '业务 Demo', related: ['list-page', 'detail-drawer'] },
  { id: 'inventory-list', title: '库存列表页', href: './pages/demo/inventory-list.html', tag: '业务 Demo', related: ['analytics-drilldown', 'warehouse-stock'] },
  { id: 'warehouse-stock', title: '仓库库存页', href: './pages/demo/warehouse-stock.html', tag: '业务 Demo', related: ['inventory-list', 'stock-ledger'] },
  { id: 'stock-ledger', title: '流水台账页', href: './pages/demo/stock-ledger.html', tag: '业务 Demo', related: ['warehouse-stock', 'detail-standalone'] }
];

export const NAV_GROUPS = [
  { section: '首页', children: ['home-dashboard'] },
  { section: '商品中心', children: ['product-form-multi-spec', 'product-spu-list', 'product-sku-list', 'product-mixed-list'] },
  { section: '采购管理', children: ['purchase-order-form', 'create-standalone', 'edit-standalone', 'detail-standalone'] },
  { section: '销售管理', children: [] },
  { section: '库存管理', children: ['inventory-list', 'warehouse-stock', 'stock-ledger'] },
  { section: '客商管理', children: [] },
  { section: '财务管理', children: [] },
  { section: '组织与权限', children: ['organization-structure'] },
  { section: '统计分析', children: ['analytics-dashboard', 'analytics-drilldown'] },
  { section: '消息中心', children: ['messages-center'] },
  { section: '审批中心', children: ['approval-list'] },
  { section: '系统设置', children: [] }
];

const pageMap = new Map([...STANDARD_PAGES, ...DEMO_PAGES].map((page) => [page.id, page]));

export function findPage(pageId) {
  return pageMap.get(pageId);
}

export function listAllPages() {
  return [...STANDARD_PAGES, ...DEMO_PAGES];
}
