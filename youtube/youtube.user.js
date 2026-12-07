// ==UserScript==
// @name         YouTube
// @namespace    local.youtube
// @version      2.0.6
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

  const CARD_ACTIONS = [
    { key: 'queue', label: 'Add to queue', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10v2H4V6zm0 5h10v2H4v-2zm0 5h7v2H4v-2zm12-5h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3z"/></svg>' },
    { key: 'later', label: 'Save to Watch later', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.2l4.3 2.5-1 1.7-5.3-3.1V7h2z"/></svg>' },
    { key: 'playlist', label: 'Save to playlist', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h12v2H4V6zm0 5h12v2H4v-2zm0 5h8v2H4v-2zm12-5 5 3-5 3v-6z"/></svg>' },
    { key: 'share', label: 'Share', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16a3 3 0 00-2.4 1.2l-6.2-3.6a3 3 0 000-2.4l6.2-3.6A3 3 0 1015 5c0 .3 0 .5.1.7L8.8 9.4a3 3 0 100 5.2l6.3 3.7c-.1.2-.1.4-.1.7a3 3 0 103-3z"/></svg>' },
    { key: 'notinterested', label: 'Not interested', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18l-4 8 4 8H3V4zm2 2v12h12l-3-6 3-6H5z"/></svg>' },
    { key: 'dontrecommend', label: "Don't recommend channel", icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5zM18 4h5v2h-5V4z"/></svg>' },
    { key: 'report', label: 'Report', icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3v18h2v-7h4l1 2h5V6h-5l-1-2H5z"/></svg>' },
  ];

  const ACTION_LABELS = {
    queue: ['add to queue', 'добавить в очередь'],
    later: ['save to watch later', 'сохранить в посмотреть позже', 'посмотреть позже'],
    playlist: ['save to playlist', 'сохранить в плейлист'],
    share: ['share', 'поделиться'],
    notinterested: ['not interested', 'не интересует'],
    dontrecommend: ["don't recommend channel", 'не рекомендовать канал'],
    report: ['report', 'пожаловаться'],
  };

  const isVisible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  async function runCardAction(card, key) {
    const menuButton = card.querySelector('.ytLockupMetadataViewModelMenuButton button');
    if (!menuButton) return;
    const labels = ACTION_LABELS[key] || [];
    menuButton.click();
    await new Promise(resolve => setTimeout(resolve, 180));

    const items = [...document.querySelectorAll(
      'tp-yt-paper-item, ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, [role="menuitem"]'
    )].filter(isVisible);

    const target = items.find(item => {
      const value = (item.innerText || '').trim().toLowerCase();
      return value && labels.some(label => value.includes(label));
    });

    if (target) target.click();
    else menuButton.click();
  }

  function addCardActions() {
    for (const card of document.querySelectorAll('ytd-rich-item-renderer')) {
      const row = card.querySelector('.ytContentMetadataViewModelMetadataRow') ||
        card.querySelector('.ytLockupMetadataViewModelTextContainer') ||
        card.querySelector('.ytLockupMetadataViewModelHost');
      if (!row || row.querySelector('.beautify-card-actions')) continue;

      const wrapper = document.createElement('div');
      wrapper.className = 'beautify-card-actions';
      for (const action of CARD_ACTIONS) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.label = action.label;
        button.setAttribute('aria-label', action.label);
        button.innerHTML = action.icon;
        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          runCardAction(card, action.key);
        });
        wrapper.appendChild(button);
      }
      row.appendChild(wrapper);
    }
  }

  function run() {
    removeLegacyChips();
    document.getElementById('beautify-nav-panel')?.remove();
    addCardActions();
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
  let scheduled = false;

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      scheduled = false;
      run();
    }, 150);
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

