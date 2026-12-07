// ==UserScript==
// @name         YouTube
// @namespace    local.youtube
// @version      2.0.14
// @description  YouTube logo menu, navigation chips, topbar cleanup, description expansion and comments on the right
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

  const NAV_ACTIVE = {
    '/feed/subscriptions': () => location.pathname === '/feed/subscriptions',
    '/feed/playlists': () => location.pathname.startsWith('/feed/playlists'),
    '/playlist?list=WL': () =>
      location.pathname === '/playlist' &&
      new URLSearchParams(location.search).get('list') === 'WL',
    '/feed/history': () => location.pathname === '/feed/history',
  };

  const NAV_CHIPS = MENU_LINKS.filter(item => item.href !== '/').map(item => ({
    ...item,
    active: NAV_ACTIVE[item.href],
  }));

  let logoMenu = null;

  const text = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();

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
    { key: 'later', label: 'Save to Watch later', path: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 5v5.2l4.3 2.5-1 1.7-5.3-3.1V7h2z' },
    { key: 'playlist', label: 'Save to playlist', path: 'M4 6h12v2H4V6zm0 5h12v2H4v-2zm0 5h8v2H4v-2zm12-5 5 3-5 3v-6z' },
    { key: 'share', label: 'Share', path: 'M18 16a3 3 0 00-2.4 1.2l-6.2-3.6a3 3 0 000-2.4l6.2-3.6A3 3 0 1015 5c0 .3 0 .5.1.7L8.8 9.4a3 3 0 100 5.2l6.3 3.7c-.1.2-.1.4-.1.7a3 3 0 103-3z' },
    { key: 'notinterested', label: 'Not interested', path: 'M3 4h18l-4 8 4 8H3V4zm2 2v12h12l-3-6 3-6H5z' },
    { key: 'dontrecommend', label: "Don't recommend channel", path: 'M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5zM18 4h5v2h-5V4z' },
  ];

  function createIcon(pathData) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathData);
    svg.appendChild(path);
    return svg;
  }

  const ACTION_LABELS = {
    later: ['save to watch later', 'сохранить в посмотреть позже', 'посмотреть позже'],
    playlist: ['save to playlist', 'сохранить в плейлист'],
    share: ['share', 'поделиться'],
    notinterested: ['not interested', 'не интересует'],
    dontrecommend: ["don't recommend channel", 'не рекомендовать канал'],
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
        button.appendChild(createIcon(action.path));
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

  const TAIL_HIDDEN = 'beautify-chip-native-hidden';

  function chipLabel(chip) {
    const label = chip.querySelector('.ytChipShapeText');
    return (label?.textContent || chip.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function clickChip(chip) {
    const target = chip.querySelector('button, .ytChipShapeChip, [role="button"]');
    (target || chip).click();
  }

  function chipSelected(chip) {
    return (
      chip.matches(
        '.iron-selected, [selected], [aria-selected="true"], [aria-checked="true"]'
      ) ||
      !!chip.querySelector(
        '[selected], .ytChipShapeActive, [aria-selected="true"], [aria-checked="true"]'
      )
    );
  }

  function addNavChips() {
    const bars = [...document.querySelectorAll('ytd-feed-filter-chip-bar-renderer')];
    const bar = bars.find(el => el.getClientRects().length) || bars[0];
    if (!bar) return;

    const allChips = [...bar.querySelectorAll('yt-chip-cloud-chip-renderer')];
    if (!allChips.length) return;

    const container = allChips[0].parentElement;
    if (!container) return;
    const chips = allChips.filter(chip => chip.parentElement === container);
    container.classList.add('beautify-chip-scroller');

    const tailChips = chips.slice(-3);
    for (const chip of chips) {
      chip.classList.toggle(TAIL_HIDDEN, tailChips.includes(chip));
    }

    let tail = [...bar.children].find(el =>
      el.classList.contains('beautify-chip-tail')
    );
    if (!tail) {
      tail = document.createElement('div');
      tail.className = 'beautify-chip-tail';
      tail.setAttribute('aria-label', 'YouTube sections');
    }
    if (tail.parentElement !== bar) bar.appendChild(tail);

    let clones = tail.querySelector('.beautify-chip-clones');
    if (!clones) {
      clones = document.createElement('div');
      clones.className = 'beautify-chip-clones';
      tail.appendChild(clones);
    }

    const signature = tailChips.map(chipLabel).join('|');
    if (clones.dataset.signature !== signature) {
      clones.dataset.signature = signature;
      clones.textContent = '';
      for (let index = 0; index < tailChips.length; index += 1) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'beautify-chip-link beautify-chip-clone';
        button.dataset.index = String(index);
        button.textContent = chipLabel(tailChips[index]);
        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          const currentChips = [
            ...bar.querySelectorAll('yt-chip-cloud-chip-renderer'),
          ];
          const currentParent = currentChips[0]?.parentElement;
          const current = currentChips
            .filter(chip => chip.parentElement === currentParent)
            .slice(-3)[Number(button.dataset.index)];
          if (current) clickChip(current);
        });
        clones.appendChild(button);
      }
    }

    [...clones.children].forEach((button, index) => {
      const chip = tailChips[index];
      if (!chip) return;
      const selected = chipSelected(chip);
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    let nav = tail.querySelector('.beautify-chip-nav');
    if (!nav) {
      nav = document.createElement('div');
      nav.className = 'beautify-chip-nav';
      for (const item of NAV_CHIPS) {
        const link = document.createElement('a');
        link.className = 'beautify-chip-link';
        link.href = item.href;
        link.textContent = item.label;
        nav.appendChild(link);
      }
    }
    if (nav.parentElement !== tail || clones.nextElementSibling !== nav) {
      tail.appendChild(nav);
    }

    const links = [...nav.children];
    for (let index = 0; index < NAV_CHIPS.length; index += 1) {
      const link = links[index];
      if (!link) continue;
      const active = NAV_CHIPS[index].active();
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    if (container.dataset.beautifyWheel !== '1') {
      container.dataset.beautifyWheel = '1';
      container.addEventListener(
        'wheel',
        event => {
          if (event.deltaY === 0) return;
          if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
          const max = container.scrollWidth - container.clientWidth;
          if (max <= 0) return;
          const next = Math.max(
            0,
            Math.min(max, container.scrollLeft + event.deltaY)
          );
          if (next === container.scrollLeft) return;
          container.scrollLeft = next;
          event.preventDefault();
        },
        { passive: false }
      );
    }
  }

  function run() {
    addNavChips();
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
  window.addEventListener('resize', schedule, true);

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

