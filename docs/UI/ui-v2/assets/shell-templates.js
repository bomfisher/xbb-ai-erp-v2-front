import { NAV_GROUPS, findPage, listAllPages } from './page-config.js';

export function renderSidebar(currentPageId) {
  return `
    <div class="brand-block">
      <strong>XBB AI ERP</strong>
      <span>UI V2 页面库</span>
    </div>
    ${NAV_GROUPS.map((group) => `
      <section class="nav-section">
        <h3>${group.section}</h3>
        <div class="nav-links">
          ${group.children.map((pageId) => {
            const page = findPage(pageId);
            const activeClass = currentPageId === pageId ? 'is-active' : '';
            return `<a class="nav-link ${activeClass}" data-page-link="${page.id}" href="${page.href}">${page.title}</a>`;
          }).join('')}
        </div>
      </section>
    `).join('')}
    <section class="nav-section">
      <h3>回到总入口</h3>
      <div class="nav-links">
        <a class="nav-link" href="../../index.html">UI V2 导航中心</a>
      </div>
    </section>
  `;
}

export function renderTopbar(pageId) {
  const page = findPage(pageId);
  const title = page ? page.title : 'UI V2 导航中心';
  return `
    <div class="topbar-main">
      <div>
        <strong>${title}</strong>
        <span>组织切换 / 消息中心 / 审批入口 / 用户区</span>
      </div>
      <div class="topbar-actions">
        <button class="ghost-btn" type="button">组织切换</button>
        <button class="ghost-btn" type="button">消息中心</button>
        <button class="brand-btn" type="button">新建入口</button>
      </div>
    </div>
  `;
}

export function renderIndexSections() {
  const standardPages = listAllPages().filter((page) => page.tag === '标准页');
  const demoPages = listAllPages().filter((page) => page.tag === '业务 Demo');
  return `
    <section class="index-section">
      <div class="section-head">
        <h2>标准页面</h2>
        <p>统一展示列表、表单、详情、组织、图表、首页、消息、审批等骨架。</p>
      </div>
      <div class="index-grid">
        ${standardPages.map((page) => `
          <a class="index-card" href="${page.href}">
            <span class="state-chip">${page.tag}</span>
            <strong>${page.title}</strong>
            <p>${page.id}</p>
          </a>
        `).join('')}
      </div>
    </section>
    <section class="index-section">
      <div class="section-head">
        <h2>业务 Demo</h2>
        <p>聚焦商品、采购订单、库存、仓库库存、流水台账等真实业务结构。</p>
      </div>
      <div class="index-grid">
        ${demoPages.map((page) => `
          <a class="index-card" href="${page.href}">
            <span class="state-chip is-warm">${page.tag}</span>
            <strong>${page.title}</strong>
            <p>${page.id}</p>
          </a>
        `).join('')}
      </div>
    </section>
  `;
}
