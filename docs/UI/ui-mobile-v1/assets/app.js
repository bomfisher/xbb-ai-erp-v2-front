import { findPage } from './page-config.js';
import { renderBottomTabs, renderIndexSections, renderMobileTopbar } from './shell-templates.js';

const APP_ROOT_HREF = new URL('../', import.meta.url).href;

export function resolvePageHref(href, baseHref = APP_ROOT_HREF) {
  const normalizedBase = href.startsWith('./pages/') ? APP_ROOT_HREF : baseHref;
  return new URL(href, normalizedBase).href;
}

function syncPageLinks() {
  document.querySelectorAll('[data-page-link]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    link.setAttribute('href', resolvePageHref(href));
  });

  const currentPageHref = typeof document.baseURI === 'string' ? document.baseURI : new URL('../pages/mobile-list-filter.html', import.meta.url).href;
  document.querySelectorAll('[data-mobile-link]').forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;
    link.setAttribute('href', resolvePageHref(href, currentPageHref));
  });
}

export function bindPageToggles() {
  document.querySelectorAll('[data-toggle-target]').forEach((button) => {
    if (button.dataset.toggleBound === 'true') return;
    button.dataset.toggleBound = 'true';
    button.addEventListener('click', () => {
      const targetId = button.dataset.toggleTarget;
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (!target) return;
      target.classList.toggle('is-open');
    });
  });
}

export function hydrateShell() {
  const pageId = document.body.dataset.pageId;
  const topbarRoot = document.getElementById('mobile-topbar-root');
  const tabbarRoot = document.getElementById('mobile-tabbar-root');
  const indexRoot = document.getElementById('mobile-index-root');
  const page = pageId ? findPage(pageId) : undefined;
  const showTabbar = page?.section === 'primary' || pageId === 'mobile-index';

  if (topbarRoot && pageId) {
    topbarRoot.innerHTML = renderMobileTopbar(pageId);
  }

  if (tabbarRoot && pageId) {
    tabbarRoot.innerHTML = showTabbar ? renderBottomTabs(pageId) : '';
  }

  document.body.dataset.hasTabbar = showTabbar ? 'true' : 'false';

  if (indexRoot && pageId === 'mobile-index') {
    indexRoot.innerHTML = renderIndexSections();
  }

  if (page) {
    document.title = `${page.title} - ERP Mobile UI`;
  }

  if (typeof document.querySelectorAll === 'function') {
    syncPageLinks();
    bindPageToggles();
  }
}

document.addEventListener('DOMContentLoaded', hydrateShell);
