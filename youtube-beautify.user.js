// ==UserScript==
// @name         YouTube — Beautify: main page
// @namespace    local.youtube.beautify
// @version      1.0.0
// @description  Reorder and clean up the YouTube guide; auto-expand subscriptions
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @updateURL    https://raw.githubusercontent.com/sannyday/userscripts/main/youtube-beautify.user.js
// @downloadURL  https://raw.githubusercontent.com/sannyday/userscripts/main/youtube-beautify.user.js
// ==/UserScript==

(() => {
  'use strict';

  const SECTION_TITLES = [
    'explore',
    'more from youtube',
    'обзор',
    'ещё от youtube',
    'больше от youtube',
  ];

  const HIDE_LABELS = new Set([
    'liked',
    'liked videos',
    'your channel',
    'your videos',
    'downloads',
    'clips',
    'your clips',
    'show more',
    'show less',
    'понравившиеся',
    'понравившиеся видео',
    'ваш канал',
    'ваши видео',
    'скачанные',
    'клипы',
    'ваши клипы',
    'ещё',
    'показать больше',
    'свернуть',
    'показать меньше',
  ]);

  const hidden = new WeakSet();
  const expanded = new WeakSet();

  const text = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const lower = s => s.toLowerCase();
  const label = el => text(el.querySelector('#label, #title, a#endpoint') || el);

  function hide(el) {
    if (!el || hidden.has(el)) return;
    el.style.setProperty('display', 'none', 'important');
    hidden.add(el);
  }

  function guide() {
    return document.querySelector('ytd-guide-renderer');
  }

  function hideSections(root) {
    for (const section of root.querySelectorAll('ytd-guide-section-renderer')) {
      const title = lower(text(section.querySelector('#title, #title-text') || section));
      if (SECTION_TITLES.some(t => title.includes(t))) hide(section);
    }
  }

  function hideEntries(root) {
    const entries = root.querySelectorAll(
      'ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer'
    );

    for (const entry of entries) {
      const entryLabel = lower(label(entry));
      if (HIDE_LABELS.has(entryLabel)) {
        hide(entry);
        continue;
      }

      const href = entry.querySelector('a[href]')?.getAttribute('href') || '';
      if (
        href === '/' ||
        href === '/feed/explore' ||
        href.startsWith('/shorts') ||
        href.includes('/reporthistory')
      ) {
        hide(entry);
      }
    }
  }

  function getBlock(href) {
    const root = guide();
    if (!root) return null;

    const entry = root
      .querySelector(`a[href="${href}"]`)
      ?.closest('ytd-guide-entry-renderer');
    if (!entry) return null;

    return (
      entry.closest(
        'ytd-guide-collapsible-section-entry-renderer, ytd-guide-collapsible-entry-renderer'
      ) || entry
    );
  }

  function swapSubscriptionsAndYou() {
    const subscriptions = getBlock('/feed/subscriptions');
    const you = getBlock('/feed/you');
    if (!subscriptions || !you || subscriptions === you) return;

    // Only swap when Subscriptions still comes before You.
    if (subscriptions.compareDocumentPosition(you) & Node.DOCUMENT_POSITION_FOLLOWING) {
      const marker = document.createComment('beautify-swap');
      subscriptions.parentNode.insertBefore(marker, subscriptions);
      you.parentNode.insertBefore(subscriptions, you);
      marker.parentNode.insertBefore(you, marker);
      marker.remove();
    }
  }

  function expandSubscriptions() {
    const subscriptions = getBlock('/feed/subscriptions');
    if (!subscriptions) return;

    const expander = subscriptions.querySelector(
      '#expander, #expand, tp-yt-paper-button#expander'
    );

    if (expander && !expanded.has(expander)) {
      expanded.add(expander);
      if (expander.getAttribute('aria-expanded') !== 'true') {
        expander.click();
      }
      hide(expander);
    }
  }

  function hideShowMoreLess(root) {
    for (const el of root.querySelectorAll(
      'ytd-guide-collapsible-section-entry-renderer #expander, ' +
      'ytd-guide-collapsible-entry-renderer #expander, ' +
      'ytd-guide-renderer tp-yt-paper-button, ' +
      'ytd-guide-renderer #more'
    )) {
      const t = lower(text(el));
      if (
        t === 'show more' ||
        t === 'show less' ||
        t === 'ещё' ||
        t === 'показать больше' ||
        t === 'свернуть' ||
        t === 'показать меньше'
      ) {
        hide(el);
      }
    }
  }

  function hideFooter(root) {
    for (const footer of root.querySelectorAll('#footer, #footer.ytd-guide-renderer')) {
      hide(footer);
    }
  }

  function run() {
    const root = guide();
    if (!root) return;

    hideSections(root);
    hideEntries(root);
    swapSubscriptionsAndYou();
    expandSubscriptions();
    hideShowMoreLess(root);
    hideFooter(root);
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
