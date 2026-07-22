import { MOBILE_PAGES, MOBILE_TAB_ITEMS, findPage, listAllPages } from './page-config.js';

function renderPageCard(page) {
  return `
    <a class="mobile-index-card" href="${page.href}" data-page-link="${page.id}">
      <span class="state-chip">${page.tag}</span>
      <strong>${page.title}</strong>
      <p>${page.id}</p>
    </a>
  `;
}

export function renderBottomTabs(currentPageId) {
  return `
    <div class="mobile-tabbar-inner">
      ${MOBILE_TAB_ITEMS.map((item) => {
        const page = findPage(item.id);
        const href = page ? page.href : './index.html';
        const activeClass = currentPageId === item.id ? 'is-active' : '';
        return `
          <a class="mobile-tab-item ${activeClass}" data-page-link="${item.id}" href="${href}">
            <strong>${item.label}</strong>
          </a>
        `;
      }).join('')}
    </div>
  `;
}

export function renderMobileTopbar(pageId) {
  const page = findPage(pageId);
  const title = page ? page.title : '移动端页面库';

  if (page?.section === 'secondary') {
    return `
      <div class="mobile-topbar-main is-secondary">
        <a class="mobile-back-link" data-mobile-link href="${page.backHref}">返回上一级</a>
        <div>
          <strong>${title}</strong>
          <span>二级业务页通过顶部导航返回上一级，不保留底部大规模功能切换</span>
        </div>
      </div>
    `;
  }

  return `
    <div class="mobile-topbar-main">
      <div>
        <strong>${title}</strong>
        <span>延续 UI V2 配色、状态色、按钮语言与卡片风格</span>
      </div>
    </div>
  `;
}

export function renderIndexSections() {
  const primaryPages = listAllPages().filter((page) => page.section === 'primary');
  const secondaryPages = listAllPages().filter((page) => page.section === 'secondary');

  return `
    <section class="mobile-index-section">
      <div class="section-head">
        <h2>一级页面</h2>
        <p>固定承接首页、菜单、消息、审批 4 个主入口，底部 Tab 保留“我的”占位入口。</p>
      </div>
      <div class="mobile-index-grid">
        ${primaryPages.map(renderPageCard).join('')}
        <article class="mobile-index-card is-static">
          <span class="state-chip">移动端</span>
          <strong>移动端我的</strong>
          <p>底部 Tab 占位入口，当前不展开独立内容页。</p>
        </article>
      </div>
    </section>
    <section class="mobile-index-section">
      <div class="section-head">
        <h2>二级页面</h2>
        <p>覆盖列表、新建、编辑、详情 4 类业务原型，并保留后端驱动字段与配置口径。</p>
      </div>
      <div class="mobile-index-grid">
        ${secondaryPages.map(renderPageCard).join('')}
      </div>
    </section>
  `;
}
