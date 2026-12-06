// ==UserScript==
// @name         YouTube — Beautify: main page
// @namespace    local.youtube.beautify
// @version      1.3.0
// @description  Move the logo, add guide shortcut chips, remove Create, expand descriptions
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

  function deepAll(root, selector) {
    const found = [];
    const visit = node => {
      if (!node?.querySelectorAll) return;
      found.push(...node.querySelectorAll(selector));
      for (const el of node.querySelectorAll('*')) {
        if (el.shadowRoot) visit(el.shadowRoot);
      }
    };
    visit(root);
    return found;
  }

  function removeCreate() {
    const buttons = document.querySelectorAll(
      'ytd-masthead ytd-topbar-menu-button-renderer, ytd-masthead #create-button'
    );
    for (const button of buttons) {
      const label = [
        button.getAttribute('aria-label') || '',
        button.querySelector('#button')?.getAttribute('aria-label') || '',
        text(button),
      ].join(' ');

      if (
        button.id === 'create-button' ||
        button.querySelector('#create-icon, #create-icon-button') ||
        /\bcreate\b|создать/i.test(label)
      ) {
        button.remove();
      }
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

    // The topbar end is row-reversed: put the logo immediately after the
    // avatar in DOM order so it renders to the avatar's left.
    if (logo.parentElement !== end || logo.previousElementSibling !== avatar) {
      if (avatar) {
        end.insertBefore(logo, avatar.nextSibling);
      } else {
        end.appendChild(logo);
      }
    }
  }

  function addChips() {
    if (location.pathname !== '/') {
      for (const chip of deepAll(document, '[data-beautify-chip], .beautify-chip')) {
        chip.remove();
      }
      return;
    }

    // Remove chips created by older versions of this script.
    for (const old of deepAll(document, '.beautify-chip')) old.remove();

    const bar =
      document.querySelector(
        'ytd-feed-filter-chip-bar-renderer, #chips-wrapper'
      ) || document;
    const existing = deepAll(bar, '[data-beautify-chip]');
    if (existing.length === CHIPS.length) return;
    for (const chip of existing) chip.remove();

    let chips = deepAll(bar, 'yt-chip-cloud-chip-renderer');
    if (!chips.length && bar !== document) {
      chips = deepAll(document, 'yt-chip-cloud-chip-renderer');
    }
    if (!chips.length) return;

    const all =
      chips.find(chip => text(chip).toLowerCase() === 'all') || chips[0];
    let anchor = all;

    for (const { label, href } of CHIPS) {
      const chip = all.cloneNode(true);
      const labelNode =
        chip.querySelector('#text') || chip.querySelector('yt-formatted-string');

      if (labelNode) {
        labelNode.textContent = label;
      } else {
        const textNode = [...chip.childNodes].find(
          node => node.nodeType === Node.TEXT_NODE
        );
        if (textNode) textNode.textContent = label;
        else chip.appendChild(document.createTextNode(label));
      }

      chip.dataset.beautifyChip = '1';
      chip.removeAttribute('id');
      chip.removeAttribute('selected');
      chip.removeAttribute('aria-selected');
      chip.setAttribute('role', 'link');
      chip.setAttribute('tabindex', '0');
      chip.setAttribute('aria-label', label);

      for (const node of chip.querySelectorAll('[id]')) node.removeAttribute('id');
      for (const node of chip.querySelectorAll('[selected], [aria-selected]')) {
        node.removeAttribute('selected');
        node.removeAttribute('aria-selected');
      }

      const open = event => {
        event.preventDefault();
        event.stopPropagation();
        location.href = href;
      };
      chip.addEventListener('click', open, true);
      chip.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') open(event);
      });

      anchor.after(chip);
      anchor = chip;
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

  function run() {
    removeCreate();
    moveLogo();
    addChips();
    expandDescription();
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
