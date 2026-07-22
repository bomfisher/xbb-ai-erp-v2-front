import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('mobile index keeps entry hero and index mount point', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /data-page-id="mobile-index"/);
  assert.match(html, /移动端页面库/);
  assert.match(html, /覆盖首页、菜单、消息、审批、列表、新建、编辑、详情 8 类页面。/);
  assert.match(html, /id="mobile-index-root"/);
});

const allPages = [
  ['../pages/mobile-home.html', 'mobile-home'],
  ['../pages/mobile-menu.html', 'mobile-menu'],
  ['../pages/mobile-messages.html', 'mobile-messages'],
  ['../pages/mobile-approvals.html', 'mobile-approvals'],
  ['../pages/mobile-list-filter.html', 'mobile-list-filter'],
  ['../pages/mobile-create.html', 'mobile-create'],
  ['../pages/mobile-edit.html', 'mobile-edit'],
  ['../pages/mobile-detail.html', 'mobile-detail']
];

test('all mobile pages exist and declare matching data-page-id', async () => {
  for (const [relativePath, pageId] of allPages) {
    const html = await readFile(new URL(relativePath, import.meta.url), 'utf8');
    assert.match(html, new RegExp(`data-page-id="${pageId}"`));
    assert.match(html, /mobile-topbar-root/);
    assert.match(html, /mobile-tabbar-root/);
  }
});

test('mobile home keeps workbench cards and quick actions', async () => {
  const html = await readFile(new URL('../pages/mobile-home.html', import.meta.url), 'utf8');
  assert.match(html, /待我处理/);
  assert.match(html, /快捷操作/);
  assert.match(html, /经营摘要/);
});

test('mobile menu keeps grouped business entries and live links', async () => {
  const html = await readFile(new URL('../pages/mobile-menu.html', import.meta.url), 'utf8');
  assert.match(html, /移动端菜单/);
  assert.match(html, /顶部搜索/);
  assert.match(html, /最近使用/);
  assert.match(html, /商品中心/);
  assert.match(html, /采购管理/);
  assert.match(html, /销售管理/);
  assert.match(html, /消息中心/);
  assert.match(html, /审批中心/);
  assert.match(html, /href="\.\/mobile-create\.html"/);
  assert.match(html, /href="\.\/mobile-list-filter\.html"/);
  assert.match(html, /href="\.\/mobile-approvals\.html"/);
  assert.match(html, /href="\.\/mobile-messages\.html"/);
});

test('mobile menu keeps planning placeholders only for deferred domains', async () => {
  const html = await readFile(new URL('../pages/mobile-menu.html', import.meta.url), 'utf8');
  assert.match(html, /销售列表（规划中）/);
  assert.match(html, /消息设置（规划中）/);
  assert.doesNotMatch(html, /商品新建（规划中）/);
  assert.doesNotMatch(html, /商品列表（规划中）/);
});

test('mobile messages keeps segments and message cards', async () => {
  const html = await readFile(new URL('../pages/mobile-messages.html', import.meta.url), 'utf8');
  assert.match(html, /全部/);
  assert.match(html, /系统/);
  assert.match(html, /库存预警：工业级轴承低库存/);
});

test('mobile approvals keeps segments and approval actions', async () => {
  const html = await readFile(new URL('../pages/mobile-approvals.html', import.meta.url), 'utf8');
  assert.match(html, /待审批/);
  assert.match(html, /已处理/);
  assert.match(html, /同意/);
  assert.match(html, /驳回/);
});

test('mobile list page keeps light filters and backend-driven drawer copy', async () => {
  const html = await readFile(new URL('../pages/mobile-list-filter.html', import.meta.url), 'utf8');
  assert.match(html, /顶部轻筛/);
  assert.match(html, /筛选抽屉/);
  assert.match(html, /头部按钮位由后端返回/);
  assert.match(html, /列表页表头由后端返回/);
  assert.match(html, /列表字段由后端返回/);
  assert.match(html, /底部批量按钮由后端返回/);
  assert.match(html, /筛选项由后端返回，字段名称、控件类型、展示顺序与默认值均以后端元数据为准/);
});

test('mobile list page exposes stable secondary navigation targets', async () => {
  const html = await readFile(new URL('../pages/mobile-list-filter.html', import.meta.url), 'utf8');
  assert.match(html, /href="\.\/mobile-create\.html"/);
  assert.match(html, /href="\.\/mobile-detail\.html"/);
});

test('mobile form pages keep backend-driven field copy', async () => {
  const createHtml = await readFile(new URL('../pages/mobile-create.html', import.meta.url), 'utf8');
  const editHtml = await readFile(new URL('../pages/mobile-edit.html', import.meta.url), 'utf8');
  assert.match(createHtml, /基础信息/);
  assert.match(createHtml, /字段、必填状态、默认值与校验规则均由后端元数据驱动/);
  assert.match(createHtml, /商品名称/);
  assert.match(createHtml, /对象编码/);
  assert.match(createHtml, /保存草稿/);
  assert.match(editHtml, /商品名称/);
  assert.match(editHtml, /对象编码/);
  assert.doesNotMatch(editHtml, /对象名称/);
  assert.match(editHtml, /只读字段/);
  assert.match(editHtml, /是否允许编辑由后端返回/);
});

test('mobile detail page keeps summary header backend-driven tabs and actions', async () => {
  const html = await readFile(new URL('../pages/mobile-detail.html', import.meta.url), 'utf8');
  assert.match(html, /状态摘要/);
  assert.match(html, /基础信息/);
  assert.match(html, /操作记录/);
  assert.match(html, /Tab 与字段内容由后端返回/);
  assert.match(html, /详情操作按钮由后端返回/);
});
