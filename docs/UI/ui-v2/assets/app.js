import { findPage } from './page-config.js';
import { renderIndexSections, renderSidebar, renderTopbar } from './shell-templates.js';

const APP_ROOT_HREF = new URL('../', import.meta.url).href;

export function resolvePageHref(href, baseHref = APP_ROOT_HREF) {
  const normalizedBase = href.startsWith('./pages/') ? APP_ROOT_HREF : baseHref;
  return new URL(href, normalizedBase).href;
}

function syncSidebarLinks() {
  document.querySelectorAll('[data-page-link]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    link.setAttribute('href', resolvePageHref(href));
  });
}

function setActiveTab(groupName, tabName) {
  if (!groupName || !tabName) return;

  document.querySelectorAll(`[data-tab-group="${groupName}"]`).forEach((item) => {
    item.classList.toggle('is-active', item.dataset.tabName === tabName);
  });
  document.querySelectorAll(`[data-tab-panel="${groupName}"]`).forEach((panel) => {
    panel.hidden = panel.dataset.tabName !== tabName;
  });
}

export function bootstrapActiveTabs() {
  const groupNames = new Set(
    [...document.querySelectorAll('[data-tab-group][data-tab-name]')]
      .map((button) => button.dataset.tabGroup)
      .filter(Boolean)
  );

  groupNames.forEach((groupName) => {
    const buttons = [...document.querySelectorAll(`[data-tab-group="${groupName}"][data-tab-name]`)];
    if (!buttons.length) return;
    const activeButton = buttons.find((button) => button.classList.contains('is-active')) ?? buttons[0];
    setActiveTab(groupName, activeButton.dataset.tabName);
  });
}

function appendRelatedLinks() {
  const pageId = document.body.dataset.pageId;
  const page = pageId ? findPage(pageId) : undefined;
  const contentRoot = document.querySelector('.content-root');
  if (!page || !contentRoot || !page.related.length) return;

  const links = page.related
    .map((relatedId) => findPage(relatedId))
    .filter(Boolean)
    .map((relatedPage) => `<a class="ghost-btn" data-related-link="${relatedPage.id}" href="${resolvePageHref(relatedPage.href)}">${relatedPage.title}</a>`)
    .join('');

  if (!links) return;

  const relatedSection = document.createElement('section');
  relatedSection.className = 'surface-card';
  relatedSection.innerHTML = `
    <div class="section-head">
      <h2>相关页面</h2>
      <p>用于横向比较不同承载方式或上下游业务页面。</p>
    </div>
    <div class="action-row">${links}</div>
  `;
  contentRoot.appendChild(relatedSection);
}

export function hydrateShell() {
  const pageId = document.body.dataset.pageId;
  const sidebarRoot = document.getElementById('sidebar-root');
  const topbarRoot = document.getElementById('topbar-root');
  const indexRoot = document.getElementById('page-index-root');

  if (sidebarRoot && pageId) {
    sidebarRoot.innerHTML = renderSidebar(pageId);
  }

  if (topbarRoot && pageId) {
    topbarRoot.innerHTML = renderTopbar(pageId);
  }

  if (indexRoot) {
    indexRoot.innerHTML = renderIndexSections();
  }

  const page = pageId ? findPage(pageId) : undefined;
  if (page) {
    document.title = `${page.title} - ERP UI V2`;
  }

  syncSidebarLinks();
}

export function bindPageToggles() {
  document.querySelectorAll('[data-toggle-target]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.toggleTarget);
      if (!target) return;
      target.classList.toggle('is-open');
    });
  });

  document.querySelectorAll('[data-tab-group][data-tab-name]').forEach((button) => {
    button.addEventListener('click', () => {
      setActiveTab(button.dataset.tabGroup, button.dataset.tabName);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  hydrateShell();
  bindPageToggles();
  bootstrapActiveTabs();
  appendRelatedLinks();
});
