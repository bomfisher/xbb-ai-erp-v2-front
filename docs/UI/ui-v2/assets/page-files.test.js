import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const requiredPages = [
  ['../pages/standard/menu-overview.html', 'menu-overview'],
  ['../pages/standard/list-page.html', 'list-page'],
  ['../pages/standard/create-drawer.html', 'create-drawer'],
  ['../pages/standard/create-modal.html', 'create-modal'],
  ['../pages/standard/create-standalone.html', 'create-standalone'],
  ['../pages/standard/edit-drawer.html', 'edit-drawer'],
  ['../pages/standard/edit-modal.html', 'edit-modal'],
  ['../pages/standard/edit-standalone.html', 'edit-standalone'],
  ['../pages/standard/detail-drawer.html', 'detail-drawer'],
  ['../pages/standard/detail-standalone.html', 'detail-standalone'],
  ['../pages/standard/organization-structure.html', 'organization-structure'],
  ['../pages/standard/analytics-dashboard.html', 'analytics-dashboard'],
  ['../pages/standard/analytics-drilldown.html', 'analytics-drilldown'],
  ['../pages/standard/home-dashboard.html', 'home-dashboard'],
  ['../pages/standard/messages-center.html', 'messages-center'],
  ['../pages/standard/approval-list.html', 'approval-list'],
  ['../pages/demo/product-form-multi-spec.html', 'product-form-multi-spec'],
  ['../pages/demo/product-spu-list.html', 'product-spu-list'],
  ['../pages/demo/product-sku-list.html', 'product-sku-list'],
  ['../pages/demo/product-mixed-list.html', 'product-mixed-list'],
  ['../pages/demo/purchase-order-form.html', 'purchase-order-form'],
  ['../pages/demo/inventory-list.html', 'inventory-list'],
  ['../pages/demo/warehouse-stock.html', 'warehouse-stock'],
  ['../pages/demo/stock-ledger.html', 'stock-ledger']
];

const allDemoPages = [
  'product-form-multi-spec',
  'purchase-order-form',
  'product-spu-list',
  'product-sku-list',
  'product-mixed-list',
  'inventory-list',
  'warehouse-stock',
  'stock-ledger'
];

test('core standard page files exist and declare matching data-page-id', async () => {
  for (const [relativePath, pageId] of requiredPages) {
    const html = await readFile(new URL(relativePath, import.meta.url), 'utf8');
    assert.match(html, new RegExp(`data-page-id="${pageId}"`));
    assert.match(html, /<main class="content-root">/);
  }
});

test('list page keeps the pagination section in the five-part skeleton', async () => {
  const html = await readFile(new URL('../pages/standard/list-page.html', import.meta.url), 'utf8');

  assert.match(html, /<section class="pagination-card"[^>]*>/);
  assert.match(html, /分页区|分页占位/);
});

test('list pages keep compact backend-driven filter fields', async () => {
  const listHtml = await readFile(new URL('../pages/standard/list-page.html', import.meta.url), 'utf8');
  const inventoryHtml = await readFile(new URL('../pages/demo/inventory-list.html', import.meta.url), 'utf8');
  const spuHtml = await readFile(new URL('../pages/demo/product-spu-list.html', import.meta.url), 'utf8');
  const skuHtml = await readFile(new URL('../pages/demo/product-sku-list.html', import.meta.url), 'utf8');
  const mixedHtml = await readFile(new URL('../pages/demo/product-mixed-list.html', import.meta.url), 'utf8');
  const warehouseHtml = await readFile(new URL('../pages/demo/warehouse-stock.html', import.meta.url), 'utf8');
  const ledgerHtml = await readFile(new URL('../pages/demo/stock-ledger.html', import.meta.url), 'utf8');

  assert.match(listHtml, /filter-card compact-filter/);
  assert.match(listHtml, /筛选项由后端返回/);
  assert.match(listHtml, /form-grid form-grid-4 form-grid-dense/);
  assert.match(inventoryHtml, /filter-card compact-filter/);
  assert.match(inventoryHtml, /更多数据展示空间/);
  assert.match(spuHtml, /筛选项由后端返回/);
  assert.match(skuHtml, /避免挤压 SKU 明细表格/);
  assert.match(mixedHtml, /紧凑筛选区同时支持 SPU 与 SKU/);
  assert.match(warehouseHtml, /优先保证仓位视图与仓内数据展示空间/);
  assert.match(ledgerHtml, /减少对流水时间轴与台账明细的挤压/);
});

test('list-entry carriers keep compact filter context before overlay flows', async () => {
  const createDrawerHtml = await readFile(new URL('../pages/standard/create-drawer.html', import.meta.url), 'utf8');
  const createModalHtml = await readFile(new URL('../pages/standard/create-modal.html', import.meta.url), 'utf8');
  const detailDrawerHtml = await readFile(new URL('../pages/standard/detail-drawer.html', import.meta.url), 'utf8');
  const editModalHtml = await readFile(new URL('../pages/standard/edit-modal.html', import.meta.url), 'utf8');

  assert.match(createDrawerHtml, /filter-card compact-filter/);
  assert.match(createDrawerHtml, /筛选项由后端返回/);
  assert.match(createModalHtml, /列表上下文/);
  assert.match(detailDrawerHtml, /连续浏览详情/);
  assert.match(editModalHtml, /更多列表结果/);
});

test('edit and detail standalone carriers keep dense sections and dividers', async () => {
  const editDrawerHtml = await readFile(new URL('../pages/standard/edit-drawer.html', import.meta.url), 'utf8');
  const editStandaloneHtml = await readFile(new URL('../pages/standard/edit-standalone.html', import.meta.url), 'utf8');
  const detailStandaloneHtml = await readFile(new URL('../pages/standard/detail-standalone.html', import.meta.url), 'utf8');

  assert.match(editDrawerHtml, /form-grid form-grid-3 form-grid-dense/);
  assert.match(editDrawerHtml, /section-divider/);
  assert.match(editStandaloneHtml, /section-divider/);
  assert.match(editStandaloneHtml, /关联明细/);
  assert.match(detailStandaloneHtml, /form-grid form-grid-3 form-grid-dense/);
  assert.match(detailStandaloneHtml, /section-divider/);
});

test('inventory list documents backend-driven header actions', async () => {
  const html = await readFile(new URL('../pages/demo/inventory-list.html', import.meta.url), 'utf8');

  assert.match(html, /头部按钮由后端返回/);
});

test('product create page shows three-column basics and spec combinations', async () => {
  const html = await readFile(new URL('../pages/demo/product-form-multi-spec.html', import.meta.url), 'utf8');

  assert.match(html, /form-grid form-grid-3 form-grid-dense/);
  assert.match(html, /已开启多规格/);
  assert.match(html, /系统已维护：曜石黑/);
  assert.match(html, /临时新增：冰川蓝/);
  assert.match(html, /已禁用/);
});

test('purchase form keeps product picker on its own row', async () => {
  const html = await readFile(new URL('../pages/demo/purchase-order-form.html', import.meta.url), 'utf8');

  assert.match(html, /选择商品属于单据特殊字段/);
  assert.match(html, /form-grid form-grid-3 form-grid-dense/);
  assert.match(html, /继续选商品/);
});

test('all demo pages are covered by the file existence list', () => {
  const covered = requiredPages.map(([, pageId]) => pageId);

  for (const pageId of allDemoPages) {
    assert.ok(covered.includes(pageId), `missing demo page coverage: ${pageId}`);
  }
});
