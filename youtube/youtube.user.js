// ==UserScript==
// @name         YouTube
// @namespace    local.youtube
// @version      2.0.4
// @description  YouTube logo menu, topbar cleanup, description expansion and comments on the right
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/sannyday/userscripts/main/youtube/youtube.user.js
// @downloadURL  https://raw.githubusercontent.com/sannyday/userscripts/main/youtube/youtube.user.js
// ==/UserScript==

(() => {
  'use strict';

  const MENU_LINKS = [
    { label: 'Home', href: '/' },
    { label: 'Subscriptions', href: '/feed/subscriptions' },
    { label: 'Playlists', href: '/feed/playlists' },
    { label: 'Watch Later', href: '/playlist?list=WL' },
    { label: 'History', href: '/feed/history' },
  ];

  let logoMenu = null;

  const text = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();

  function removeLegacyChips() {
    for (const el of document.querySelectorAll('.beautify-chip, [data-beautify-chip]')) {
      el.remove();
    }
  }

  function moveLogo() {
    const masthead = document.querySelector('ytd-masthead');
    const end = masthead?.querySelector('#end');
    const logo = masthead?.querySelector('ytd-topbar-logo-renderer');
    if (!masthead || !end || !logo) return;

    const avatarButton = end.querySelector('#avatar-btn');
    const avatar =
      avatarButton?.closest('ytd-topbar-menu-button-renderer') || avatarButton;

    if (logo.parentElement !== end) {
      end.insertBefore(logo, avatar || null);
    }
  }

  function cleanTopbar() {
    const masthead = document.querySelector('ytd-masthead');
    if (!masthead) return;

    for (const el of masthead.querySelectorAll('*')) {
      if (el.children.length > 0) continue;
      if (!/^\s*(create|создать)\s*$/i.test(text(el))) continue;
      (el.closest('ytd-topbar-menu-button-renderer, ytd-button-renderer, a, button') || el).remove();
    }

    for (const el of masthead.querySelectorAll('ytd-topbar-menu-button-renderer')) {
      const label = [el.getAttribute('aria-label') || '', el.getAttribute('title') || ''].join(' ').trim();
      if (/^\s*(create|создать)\s*$/i.test(label)) el.remove();
    }
  }

  function ensureMenu() {
    if (logoMenu?.isConnected) return logoMenu;

    logoMenu = document.createElement('div');
    logoMenu.id = 'beautify-logo-menu';
    logoMenu.hidden = true;
    logoMenu.setAttribute('role', 'menu');

    for (const { label, href } of MENU_LINKS) {
      const link = document.createElement('a');
      link.href = href;
      link.textContent = label;
      link.setAttribute('role', 'menuitem');
      link.addEventListener('click', () => {
        logoMenu.hidden = true;
      });
      logoMenu.appendChild(link);
    }

    document.body.appendChild(logoMenu);
    return logoMenu;
  }

  function toggleLogoMenu(logo) {
    const menu = ensureMenu();
    if (!menu) return;

    if (!menu.hidden) {
      menu.hidden = true;
      logo.setAttribute('aria-expanded', 'false');
      return;
    }

    const rect = logo.getBoundingClientRect();
    menu.hidden = false;
    menu.style.top = `${Math.round(rect.bottom + 8)}px`;
    menu.style.right = `${Math.max(8, Math.round(innerWidth - rect.right))}px`;
    logo.setAttribute('aria-expanded', 'true');
  }

  function bindLogoMenu() {
    const logo = document.querySelector(
      'ytd-masthead ytd-topbar-logo-renderer'
    );
    if (!logo) return;

    logo.style.cursor = 'pointer';
    logo.setAttribute('aria-haspopup', 'menu');
    if (!logo.hasAttribute('aria-expanded')) {
      logo.setAttribute('aria-expanded', 'false');
    }

    if (logo.dataset.beautifyMenuBound === '1') return;
    logo.dataset.beautifyMenuBound = '1';
    logo.addEventListener(
      'click',
      event => {
        event.preventDefault();
        event.stopPropagation();
        toggleLogoMenu(logo);
      },
      true
    );
  }

  function moveMenuIntoMetadataRow() {
    for (const card of document.querySelectorAll('ytd-rich-item-renderer')) {
      const menu = card.querySelector('.ytLockupMetadataViewModelMenuButton');
      const row = card.querySelector('.ytContentMetadataViewModelMetadataRow');
      if (menu && row && menu.parentElement !== row) {
        row.appendChild(menu);
      }
    }
  }

  function removeAutoDubbed() {
    for (const row of document.querySelectorAll(
      'ytd-rich-item-renderer .ytContentMetadataViewModelMetadataRow'
    )) {
      for (const el of row.querySelectorAll('span, div, a')) {
        if (el.children.length) continue;
        const value = (el.textContent || '').trim().toLowerCase();
        if (/auto[- ]?dubb|автодубл|автоматическ(ая|ий|ое).*(дубляж|озвуч)/i.test(value)) {
          (el.closest('.ytAttributedStringHost') || el).remove();
        }
      }
    }
  }

  function expandDescription() {
    const metadata = document.querySelector('ytd-watch-metadata');
    if (!metadata) return;

    const expander = metadata.querySelector('ytd-text-inline-expander');
    if (!expander) return;

    expander.setAttribute('expanded', '');

    const expand = expander.querySelector('#expand');
    if (expand && !expand.dataset.beautifyExpanded) {
      expand.dataset.beautifyExpanded = '1';
      expand.click();
    }
  }

  function ensureNavPanel() {
    if (document.getElementById('beautify-nav-panel')) return;

    const icons = {
      Home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3L12 3z"/></svg>',
      Subscriptions: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h10v2H4v-2zm13 0 4 2.5-4 2.5v-5z"/></svg>',
      Playlists: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12v2H4V6zm0 5h12v2H4v-2zm0 5h8v2H4v-2zm12-5 5 3-5 3v-6z"/></svg>',
      'Watch Later': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.2l4.3 2.5-1 1.7-5.3-3.1V7h2z"/></svg>',
      History: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 108 8h2A10 10 0 1112 2c2.4 0 4.6.8 6.3 2.2L21 1v6h-6l2-2A8 8 0 0012 4zm-1 3h2v5.2l4 2.3-1 1.7-5-2.9V7z"/></svg>',
    };

    const nav = document.createElement('nav');
    nav.id = 'beautify-nav-panel';
    nav.setAttribute('aria-label', 'YouTube shortcuts');
    for (const { label, href } of MENU_LINKS) {
      const link = document.createElement('a');
      link.href = href;
      link.dataset.label = label;
      link.setAttribute('aria-label', label);
      link.innerHTML = icons[label] || '';
      nav.appendChild(link);
    }
    document.body.appendChild(nav);
  }

  function run() {
    removeLegacyChips();
    ensureNavPanel();
    removeAutoDubbed();
    moveLogo();
    cleanTopbar();
    bindLogoMenu();
    expandDescription();
  }

  document.addEventListener(
    'pointerdown',
    event => {
      if (!logoMenu || logoMenu.hidden) return;
      const logo = document.querySelector(
        'ytd-masthead ytd-topbar-logo-renderer'
      );
      if (!logoMenu.contains(event.target) && !logo?.contains(event.target)) {
        logoMenu.hidden = true;
        logo?.setAttribute('aria-expanded', 'false');
      }
    },
    true
  );

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && logoMenu && !logoMenu.hidden) {
      logoMenu.hidden = true;
      document
        .querySelector('ytd-masthead ytd-topbar-logo-renderer')
        ?.setAttribute('aria-expanded', 'false');
    }
  });

  window.addEventListener(
    'yt-navigate-finish',
    () => {
      if (logoMenu) logoMenu.hidden = true;
    },
    true
  );

  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  }

  window.addEventListener('yt-navigate-finish', schedule, true);
  window.addEventListener('yt-page-data-updated', schedule, true);
  document.addEventListener('yt-page-data-updated', schedule, true);

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  }
  schedule();
})();


/* ── Comments on the right ────────────────────────────────────────── */
(() => {
  'use strict';

  /* The Stylus style hides #secondary and makes #primary full-width. These
     rules restore the two-column layout once comments live in #secondary. */
  const style = document.createElement('style');
  style.textContent = `
    ytd-watch-flexy #secondary ytd-comments,
    ytd-watch-flexy #secondary #comments {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
    }

    ytd-watch-flexy #secondary #related,
    ytd-watch-flexy #secondary ytd-watch-next-secondary-results-renderer,
    ytd-watch-flexy #secondary-inner > :not(ytd-comments):not(#comments) {
      display: none !important;
    }

    ytd-watch-flexy #secondary {
      overflow: visible !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  const getWatch = () => document.querySelector('ytd-watch-flexy');

  function moveComments() {
    const watch = getWatch();
    if (!watch) return;

    const primary = watch.querySelector('#primary');
    const secondary = watch.querySelector('#secondary');
    const target = watch.querySelector('#secondary-inner') || secondary;
    if (!primary || !secondary || !target) return;

    const comments =
      watch.querySelector('#primary ytd-comments#comments') ||
      watch.querySelector('ytd-comments#comments') ||
      watch.querySelector('#primary #comments');
    if (!comments) return;

    // Beat the Stylus rule that hides #secondary / stretches #primary.
    secondary.style.setProperty('display', 'block', 'important');
    secondary.style.setProperty('visibility', 'visible', 'important');
    watch.style.setProperty('--ytd-watch-flexy-sidebar-width', '402px', 'important');
    primary.style.setProperty('width', 'auto', 'important');
    primary.style.setProperty('max-width', 'none', 'important');

    if (comments.parentElement !== target) {
      target.insertBefore(comments, target.firstElementChild);
    }
  }

  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(moveComments, 150);
  }

  window.addEventListener('yt-navigate-finish', schedule, true);
  window.addEventListener('yt-page-data-updated', schedule, true);
  document.addEventListener('yt-page-data-updated', schedule, true);

  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  }
  schedule();
})();

