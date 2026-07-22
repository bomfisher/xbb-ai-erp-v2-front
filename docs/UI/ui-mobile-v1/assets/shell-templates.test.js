import test from 'node:test';
import assert from 'node:assert/strict';
import { listAllPages } from './page-config.js';
import { renderBottomTabs, renderMobileTopbar, renderIndexSections } from './shell-templates.js';

test('renderBottomTabs marks the active mobile tab', () => {
  const html = renderBottomTabs('mobile-home');
  assert.match(html, /首页/);
  assert.match(html, /is-active/);
});

test('renderIndexSections lists every mobile page exactly once', () => {
  const html = renderIndexSections();
  assert.match(html, /一级页面/);
  assert.match(html, /一级页面/);
  assert.match(html, /二级页面/);
  assert.match(html, /移动端首页/);
  assert.match(html, /移动端新建/);

  for (const page of listAllPages()) {
    const escapedHref = page.href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = html.match(new RegExp(escapedHref, 'g')) ?? [];
    assert.equal(matches.length, 1, `page href should appear exactly once: ${page.href}`);
  }
});

test('renderMobileTopbar resolves the page title', () => {
  const html = renderMobileTopbar('mobile-approvals');
  assert.match(html, /移动端审批/);
});

test('renderMobileTopbar uses back navigation for secondary pages', () => {
  const html = renderMobileTopbar('mobile-list-filter');
  assert.match(html, /返回上一级/);
  assert.match(html, /href="\.\/mobile-menu\.html"/);
  assert.match(html, /二级业务页通过顶部导航返回上一级/);
});

test('renderMobileTopbar does not hardcode header actions', () => {
  const html = renderMobileTopbar('mobile-list-filter');
  assert.doesNotMatch(html, /新建入口/);
  assert.doesNotMatch(html, /<button[\s>]/);
});

test('resolvePageHref keeps nested mobile navigation alive', async () => {
  globalThis.document = { addEventListener() {} };
  const { resolvePageHref } = await import(`./app.js?case=${Date.now()}`);
  const nestedPageHref = new URL('../pages/mobile-list-filter.html', import.meta.url).href;
  const expectedHref = new URL('../pages/mobile-detail.html', import.meta.url).href;

  assert.equal(typeof resolvePageHref, 'function');
  assert.equal(resolvePageHref('./pages/mobile-detail.html', nestedPageHref), expectedHref);

  delete globalThis.document;
});

test('hydrateShell injects topbar tabbar and index content for mobile index', async () => {
  const topbarRoot = { innerHTML: '' };
  const tabbarRoot = { innerHTML: '' };
  const indexRoot = { innerHTML: '' };

  globalThis.document = {
    title: '移动端页面库 - ERP Mobile UI',
    body: { dataset: { pageId: 'mobile-index' } },
    addEventListener() {},
    getElementById(id) {
      if (id === 'mobile-topbar-root') return topbarRoot;
      if (id === 'mobile-tabbar-root') return tabbarRoot;
      if (id === 'mobile-index-root') return indexRoot;
      return null;
    },
    querySelectorAll() {
      return [];
    }
  };

  const { hydrateShell } = await import(`./app.js?hydrate=${Date.now()}`);
  hydrateShell();

  assert.match(topbarRoot.innerHTML, /移动端页面库/);
  assert.match(tabbarRoot.innerHTML, /首页/);
  assert.match(indexRoot.innerHTML, /一级页面/);
  assert.equal(globalThis.document.body.dataset.hasTabbar, 'true');
  assert.equal(globalThis.document.title, '移动端页面库 - ERP Mobile UI');

  delete globalThis.document;
});

test('hydrateShell hides bottom tabs for secondary pages', async () => {
  const topbarRoot = { innerHTML: '' };
  const tabbarRoot = { innerHTML: 'stale' };

  globalThis.document = {
    title: 'before',
    body: { dataset: { pageId: 'mobile-list-filter' } },
    addEventListener() {},
    getElementById(id) {
      if (id === 'mobile-topbar-root') return topbarRoot;
      if (id === 'mobile-tabbar-root') return tabbarRoot;
      return null;
    },
    querySelectorAll() {
      return [];
    }
  };

  const { hydrateShell } = await import(`./app.js?secondary=${Date.now()}`);
  hydrateShell();

  assert.match(topbarRoot.innerHTML, /返回上一级/);
  assert.equal(tabbarRoot.innerHTML, '');
  assert.equal(globalThis.document.body.dataset.hasTabbar, 'false');
  assert.equal(globalThis.document.title, '移动端列表含筛选 - ERP Mobile UI');

  delete globalThis.document;
});

test('hydrateShell rewrites root and nested mobile links to real targets', async () => {
  const rootLink = {
    attrs: { href: './pages/mobile-home.html' },
    getAttribute(name) {
      return this.attrs[name];
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    }
  };
  const profileTabLink = {
    attrs: { href: './index.html' },
    getAttribute(name) {
      return this.attrs[name];
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    }
  };
  const nestedLink = {
    attrs: { href: './pages/mobile-detail.html' },
    getAttribute(name) {
      return this.attrs[name];
    },
    setAttribute(name, value) {
      this.attrs[name] = value;
    }
  };

  globalThis.document = {
    title: 'before',
    body: { dataset: { pageId: 'mobile-list-filter' } },
    addEventListener() {},
    getElementById() {
      return null;
    },
    querySelectorAll(selector) {
      if (selector === '[data-page-link]') return [rootLink, profileTabLink];
      if (selector === '[data-mobile-link]') return [nestedLink];
      return [];
    }
  };

  const { hydrateShell } = await import(`./app.js?links=${Date.now()}`);
  hydrateShell();

  assert.equal(rootLink.attrs.href, new URL('../pages/mobile-home.html', import.meta.url).href);
  assert.equal(profileTabLink.attrs.href, new URL('../index.html', import.meta.url).href);
  assert.equal(nestedLink.attrs.href, new URL('../pages/mobile-detail.html', import.meta.url).href);

  delete globalThis.document;
});
