import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STANDARD_PAGES,
  DEMO_PAGES,
  NAV_GROUPS,
  findPage,
  listAllPages
} from './page-config.js';

const standardIds = [
  'menu-overview',
  'list-page',
  'create-drawer',
  'create-modal',
  'create-standalone',
  'edit-drawer',
  'edit-modal',
  'edit-standalone',
  'detail-drawer',
  'detail-standalone',
  'organization-structure',
  'analytics-dashboard',
  'analytics-drilldown',
  'home-dashboard',
  'messages-center',
  'approval-list'
];

const demoIds = [
  'product-form-multi-spec',
  'purchase-order-form',
  'product-spu-list',
  'product-sku-list',
  'product-mixed-list',
  'inventory-list',
  'warehouse-stock',
  'stock-ledger'
];

test('registry contains every required standard and demo page exactly once', () => {
  assert.deepEqual(
    STANDARD_PAGES.map((page) => page.id),
    standardIds
  );
  assert.deepEqual(
    DEMO_PAGES.map((page) => page.id),
    demoIds
  );
  assert.equal(listAllPages().length, 24);
});

test('each page can be found and has a stable href', () => {
  for (const id of [...standardIds, ...demoIds]) {
    const page = findPage(id);
    assert.ok(page, `missing page: ${id}`);
    assert.match(page.href, /\.html$/);
  }
});

test('representative registry entries keep exact titles tags hrefs and related links', () => {
  assert.deepEqual(findPage('menu-overview'), {
    id: 'menu-overview',
    title: '菜单总览',
    href: './pages/standard/menu-overview.html',
    tag: '标准页',
    related: ['list-page', 'home-dashboard']
  });
  assert.deepEqual(findPage('create-standalone'), {
    id: 'create-standalone',
    title: '独立新建页',
    href: './pages/standard/create-standalone.html',
    tag: '标准页',
    related: ['purchase-order-form', 'product-form-multi-spec']
  });
  assert.deepEqual(findPage('analytics-drilldown'), {
    id: 'analytics-drilldown',
    title: '统计穿透页',
    href: './pages/standard/analytics-drilldown.html',
    tag: '标准页',
    related: ['analytics-dashboard', 'inventory-list']
  });
  assert.deepEqual(findPage('product-form-multi-spec'), {
    id: 'product-form-multi-spec',
    title: '产品新建（多规格）',
    href: './pages/demo/product-form-multi-spec.html',
    tag: '业务 Demo',
    related: ['create-standalone', 'product-spu-list']
  });
  assert.deepEqual(findPage('purchase-order-form'), {
    id: 'purchase-order-form',
    title: '采购订单新建（选商品）',
    href: './pages/demo/purchase-order-form.html',
    tag: '业务 Demo',
    related: ['create-standalone', 'detail-standalone']
  });
  assert.deepEqual(findPage('stock-ledger'), {
    id: 'stock-ledger',
    title: '流水台账页',
    href: './pages/demo/stock-ledger.html',
    tag: '业务 Demo',
    related: ['warehouse-stock', 'detail-standalone']
  });
});

test('navigation groups cover the full first-level ERP menu skeleton', () => {
  assert.deepEqual(NAV_GROUPS, [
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
  ]);
});

test('every related page id resolves to a registered page', () => {
  for (const page of listAllPages()) {
    for (const relatedId of page.related) {
      assert.ok(findPage(relatedId), `invalid related page: ${page.id} -> ${relatedId}`);
    }
  }
});
