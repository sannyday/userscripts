// ==UserScript==
// @name         YouTube — Beautify: main page
// @namespace    local.youtube.beautify
// @version      1.1.1
// @description  Move the logo beside the avatar and add guide shortcut chips
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/sannyday/userscripts/main/youtube-beautify.user.js
// @downloadURL  https://raw.githubusercontent.com/sannyday/userscripts/main/youtube-beautify.user.js
// ==/UserScript==

(() => {
  'use strict';

  const CHIPS = [
    { label: 'Subscriptions', href: '/feed/subscriptions' },
    { label: 'Playlists', href: '/feed/playlists' },
    { label: 'Watch Later', href: '/playlist?list=WL' },
    { label: 'History', href: '/feed/history' },
  ];

  const text = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();

  function moveLogo() {
    const masthead = document.querySelector('ytd-masthead');
    const end = masthead?.querySelector('#end');
    const logo = masthead?.querySelector('ytd-topbar-logo-renderer');
    if (!masthead || !end || !logo) return;

    const avatarButton = end.querySelector('#avatar-btn');
    const avatar =
      avatarButton?.closest('ytd-topbar-menu-button-renderer') || avatarButton;

    if (logo.parentElement !== end || logo.nextElementSibling !== avatar) {
      end.insertBefore(logo, avatar || null);
    }
  }

  function addChips() {
    if (location.pathname !== '/') {
      for (const chip of document.querySelectorAll('.beautify-chip')) chip.remove();
      return;
    }

    const bar = document.querySelector('ytd-feed-filter-chip-bar-renderer');
    if (!bar || bar.querySelector('.beautify-chip')) return;

    const chips = [...bar.querySelectorAll('yt-chip-cloud-chip-renderer')];
    const all =
      chips.find(chip => text(chip).toLowerCase() === 'all') || chips[0];
    if (!all) return;

    const fragment = document.createDocumentFragment();
    for (const { label, href } of CHIPS) {
      const link = document.createElement('a');
      link.className = 'beautify-chip';
      link.href = href;
      link.textContent = label;
      fragment.appendChild(link);
    }
    all.after(fragment);
  }

  function run() {
    moveLogo();
    addChips();
  }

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
