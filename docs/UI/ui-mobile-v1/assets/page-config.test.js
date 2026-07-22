import test from 'node:test';
import assert from 'node:assert/strict';
import { MOBILE_PAGES, MOBILE_TAB_ITEMS, findPage, listAllPages } from './page-config.js';

test('mobile registry contains the eight required views exactly once', () => {
  const expectedIds = [
    'mobile-home',
    'mobile-menu',
    'mobile-messages',
    'mobile-approvals',
    'mobile-list-filter',
    'mobile-create',
    'mobile-edit',
    'mobile-detail'
  ];

  assert.deepEqual(MOBILE_PAGES.map((page) => page.id), expectedIds);
  assert.deepEqual(listAllPages().map((page) => page.id), expectedIds);
});

test('mobile bottom tabs keep the agreed five primary entries', () => {
  assert.deepEqual(MOBILE_TAB_ITEMS.map((item) => item.id), [
    'mobile-home',
    'mobile-menu',
    'mobile-messages',
    'mobile-approvals',
    'mobile-profile'
  ]);
  assert.equal(findPage('mobile-create')?.href, './pages/mobile-create.html');
});

test('secondary mobile pages keep explicit back navigation targets', () => {
  assert.equal(findPage('mobile-list-filter')?.backHref, './mobile-menu.html');
  assert.equal(findPage('mobile-create')?.backHref, './mobile-list-filter.html');
  assert.equal(findPage('mobile-edit')?.backHref, './mobile-detail.html');
  assert.equal(findPage('mobile-detail')?.backHref, './mobile-list-filter.html');
});
