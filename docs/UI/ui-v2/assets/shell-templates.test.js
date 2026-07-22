import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listAllPages } from './page-config.js';
import { renderSidebar, renderTopbar, renderIndexSections } from './shell-templates.js';

const sidebarPartial = readFileSync(new URL('../partials/sidebar.html', import.meta.url), 'utf8');
const sharedStyles = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

test('renderSidebar marks the active page', () => {
  const html = renderSidebar('home-dashboard');
  assert.match(html, /data-page-link="home-dashboard"/);
  assert.match(html, /is-active/);
});

test('renderTopbar resolves page title and global actions', () => {
  const html = renderTopbar('approval-list');
  assert.match(html, /审批列表页/);
  assert.match(html, /消息中心/);
  assert.match(html, /组织切换/);
});

test('renderIndexSections exposes both standard and demo sections', () => {
  const html = renderIndexSections();
  assert.match(html, /标准页面/);
  assert.match(html, /业务 Demo/);
  assert.match(html, /采购订单新建（选商品）/);
});

test('renderIndexSections includes every page href exactly once', () => {
  const html = renderIndexSections();

  for (const page of listAllPages()) {
    const escapedHref = page.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = html.match(new RegExp(escapedHref, 'g')) ?? [];
    assert.equal(matches.length, 1, `page href should appear exactly once: ${page.href}`);
  }
});

test('resolvePageHref keeps nested navigation alive', async () => {
  globalThis.document = { addEventListener() {} };
  const { resolvePageHref } = await import(`./app.js?case=${Date.now()}`);
  const nestedPageHref = new URL('../pages/standard/list-page.html', import.meta.url).href;
  const expectedHref = new URL('../pages/demo/stock-ledger.html', import.meta.url).href;

  assert.equal(typeof resolvePageHref, 'function');
  assert.equal(resolvePageHref('./pages/demo/stock-ledger.html', nestedPageHref), expectedHref);

  delete globalThis.document;
});

test('sidebar partial remains readable without sidebar shell', () => {
  assert.match(sidebarPartial, /class="surface-card"/);
  assert.match(sidebarPartial, /class="nav-link"/);
  assert.match(sharedStyles, /\.nav-link\s*\{[\s\S]*color:\s*var\(--text-main\);/);
  assert.match(sharedStyles, /\.sidebar-root\s+\.nav-link\s*\{[\s\S]*color:\s*rgba\(255, 255, 255, 0\.84\);/);
});
