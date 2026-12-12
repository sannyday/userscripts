// ==UserScript==
// @name         YouTube
// @namespace    local.youtube
// @version      2.0.46
// @description  YouTube logo menu, navigation chips, watch wheel volume/speed, watch header and comment cleanup
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @updateURL    https://raw.githubusercontent.com/sannyday/userscripts/main/youtube/youtube.user.js
// @downloadURL  https://raw.githubusercontent.com/sannyday/userscripts/main/youtube/youtube.user.js
// ==/UserScript==

(() => {
  'use strict';

  const WHEEL_SETTINGS_KEY = 'youtube.wheel.settings';
  const WHEEL_DEFAULTS = {
    minSpeed: 0.25,
    maxSpeed: 4,
    speedStep: 0.1,
    bottomArea: 10,
  };

  function clampNumber(value, fallback, min, max) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  function normalizeWheelSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    let minSpeed = clampNumber(
      source.minSpeed,
      WHEEL_DEFAULTS.minSpeed,
      0.1,
      16
    );
    let maxSpeed = clampNumber(
      source.maxSpeed,
      WHEEL_DEFAULTS.maxSpeed,
      0.1,
      16
    );
    if (maxSpeed <= minSpeed) {
      maxSpeed = Math.min(16, Number((minSpeed + 0.1).toFixed(2)));
    }
    const speedStep = clampNumber(
      source.speedStep,
      WHEEL_DEFAULTS.speedStep,
      0.01,
      2
    );
    const bottomArea = clampNumber(
      source.bottomArea,
      WHEEL_DEFAULTS.bottomArea,
      0,
      100
    );
    return { minSpeed, maxSpeed, speedStep, bottomArea };
  }

  function loadWheelSettings() {
    let stored = {};
    try {
      if (typeof GM_getValue === 'function') {
        stored = GM_getValue(WHEEL_SETTINGS_KEY, {});
      } else {
        stored = JSON.parse(localStorage.getItem(WHEEL_SETTINGS_KEY) || '{}');
      }
    } catch {
      stored = {};
    }
    if (typeof stored === 'string') {
      try {
        stored = JSON.parse(stored);
      } catch {
        stored = {};
      }
    }
    if (!stored || typeof stored !== 'object') stored = {};
    return normalizeWheelSettings({ ...WHEEL_DEFAULTS, ...stored });
  }

  let wheelSettings = loadWheelSettings();

  function saveWheelSettings(patch) {
    wheelSettings = normalizeWheelSettings({ ...wheelSettings, ...patch });
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(WHEEL_SETTINGS_KEY, wheelSettings);
      } else {
        localStorage.setItem(
          WHEEL_SETTINGS_KEY,
          JSON.stringify(wheelSettings)
        );
      }
    } catch {
      /* ignore storage failures */
    }
    return wheelSettings;
  }

  function ensureWheelSettingsStyle() {
    if (document.getElementById('beautify-wheel-settings-style')) return;
    const style = document.createElement('style');
    style.id = 'beautify-wheel-settings-style';
    style.textContent = `
      #beautify-wheel-settings {
        position: fixed !important;
        top: 50% !important;
        left: 50% !important;
        transform: translate(-50%, -50%) !important;
        z-index: 2147483647 !important;
        width: 340px !important;
        padding: 16px !important;
        background: #191724 !important;
        color: #e0def4 !important;
        border: 1px solid #26233a !important;
        box-shadow: 0 10px 30px rgba(0, 0, 0, .6) !important;
        font: 13px/1.4 "Roboto", "Arial", sans-serif !important;
        text-align: left !important;
      }
      #beautify-wheel-settings h2 {
        margin: 0 0 12px !important;
        color: #EA9A97 !important;
        font-size: 15px !important;
        font-weight: 600 !important;
      }
      #beautify-wheel-settings label {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
        margin: 8px 0 !important;
      }
      #beautify-wheel-settings input {
        width: 110px !important;
        padding: 5px 6px !important;
        background: #26233a !important;
        color: #e0def4 !important;
        border: 1px solid #403d52 !important;
        border-radius: 0 !important;
        font: inherit !important;
        color-scheme: dark !important;
      }
      #beautify-wheel-settings .beautify-settings-error {
        min-height: 16px !important;
        margin-top: 4px !important;
        color: #EB6F92 !important;
        font-size: 12px !important;
      }
      #beautify-wheel-settings .beautify-settings-actions {
        display: flex !important;
        justify-content: flex-end !important;
        gap: 6px !important;
        margin-top: 12px !important;
      }
      #beautify-wheel-settings button {
        padding: 7px 12px !important;
        border: 0 !important;
        border-radius: 0 !important;
        background: #26233a !important;
        color: #e0def4 !important;
        font: 500 12px "Roboto", "Arial", sans-serif !important;
        cursor: pointer !important;
      }
      #beautify-wheel-settings button.primary {
        background: #EA9A97 !important;
        color: #191724 !important;
      }
      #beautify-wheel-settings button:hover {
        background: #9ccfd8 !important;
        color: #191724 !important;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function openWheelSettings() {
    if (!document.body) return;
    ensureWheelSettingsStyle();
    document.getElementById('beautify-wheel-settings')?.remove();

    const panel = document.createElement('div');
    panel.id = 'beautify-wheel-settings';

    const title = document.createElement('h2');
    title.textContent = 'Wheel settings';
    panel.appendChild(title);

    const rows = [
      ['minSpeed', 'Minimum speed (×)', 0.1, 16, 0.05],
      ['maxSpeed', 'Maximum speed (×)', 0.1, 16, 0.05],
      ['speedStep', 'Speed step (×)', 0.01, 2, 0.01],
      ['bottomArea', 'Speed area from bottom (%)', 0, 100, 1],
    ];
    const inputs = {};

    for (const [key, label, min, max, step] of rows) {
      const row = document.createElement('label');
      const caption = document.createElement('span');
      caption.textContent = label;
      const input = document.createElement('input');
      input.type = 'number';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(wheelSettings[key]);
      input.dataset.key = key;
      row.append(caption, input);
      panel.appendChild(row);
      inputs[key] = input;
    }

    const error = document.createElement('div');
    error.className = 'beautify-settings-error';
    panel.appendChild(error);

    const actions = document.createElement('div');
    actions.className = 'beautify-settings-actions';

    const reset = document.createElement('button');
    reset.type = 'button';
    reset.textContent = 'Reset';
    reset.addEventListener('click', () => {
      for (const key of Object.keys(inputs)) {
        inputs[key].value = String(WHEEL_DEFAULTS[key]);
      }
      error.textContent = '';
    });

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Cancel';
    cancel.addEventListener('click', () => panel.remove());

    const save = document.createElement('button');
    save.type = 'button';
    save.className = 'primary';
    save.textContent = 'Save';
    save.addEventListener('click', () => {
      const next = {};
      for (const key of Object.keys(inputs)) {
        next[key] = Number(inputs[key].value);
      }
      if (Object.values(next).some(value => !Number.isFinite(value))) {
        error.textContent = 'All values must be numbers.';
        return;
      }
      if (next.minSpeed < 0.1 || next.minSpeed >= next.maxSpeed) {
        error.textContent = 'Minimum speed must be below maximum speed.';
        return;
      }
      if (next.maxSpeed > 16) {
        error.textContent = 'Maximum speed cannot exceed 16×.';
        return;
      }
      if (next.speedStep < 0.01 || next.speedStep > 2) {
        error.textContent = 'Speed step must be between 0.01 and 2.';
        return;
      }
      if (next.bottomArea < 0 || next.bottomArea > 100) {
        error.textContent = 'Area must be between 0 and 100%.';
        return;
      }
      saveWheelSettings(next);
      panel.remove();
    });

    actions.append(reset, cancel, save);
    panel.appendChild(actions);
    panel.addEventListener('keydown', event => {
      if (event.key === 'Escape') panel.remove();
    });

    document.body.appendChild(panel);
    inputs.minSpeed.focus();
    inputs.minSpeed.select();
  }

  if (typeof GM_registerMenuCommand === 'function') {
    try {
      GM_registerMenuCommand('YouTube wheel settings', openWheelSettings);
    } catch {
      /* menu unavailable */
    }
  }

  try {
    window.__beautifyWheelSettings = {
      get: () => ({ ...wheelSettings }),
      set: patch => ({ ...saveWheelSettings(patch) }),
      open: openWheelSettings,
    };
  } catch {
    /* page window unavailable */
  }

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

    const settings = document.createElement('a');
    settings.href = '#';
    settings.textContent = 'Wheel settings';
    settings.setAttribute('role', 'menuitem');
    settings.style.borderTop = '1px solid rgba(224, 222, 244, .12)';
    settings.style.marginTop = '4px';
    settings.addEventListener('click', event => {
      event.preventDefault();
      logoMenu.hidden = true;
      openWheelSettings();
    });
    logoMenu.appendChild(settings);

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

  window.__beautifyToggleLogoMenu = toggleLogoMenu;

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

  const WHEEL_VOLUME_STEP = 5;
  let wheelToastTimer = 0;

  function showWheelToast(player, text) {
    let toast = document.getElementById('beautify-wheel-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'beautify-wheel-toast';
      toast.hidden = true;
      if (!document.getElementById('beautify-wheel-toast-style')) {
        const style = document.createElement('style');
        style.id = 'beautify-wheel-toast-style';
        style.textContent = `
          #beautify-wheel-toast {
            position: absolute !important;
            left: 50% !important;
            bottom: 72px !important;
            transform: translateX(-50%) !important;
            z-index: 2147483647 !important;
            padding: 8px 14px !important;
            background: rgba(25, 23, 36, .92) !important;
            color: #e0def4 !important;
            border: 1px solid rgba(224, 222, 244, .18) !important;
            border-radius: 0 !important;
            font: 500 15px/1.2 "Roboto", "Arial", sans-serif !important;
            pointer-events: none !important;
            white-space: nowrap !important;
          }
          #beautify-wheel-toast[hidden] {
            display: none !important;
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      }
    }

    if (player && toast.parentElement !== player) player.appendChild(toast);
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(wheelToastTimer);
    wheelToastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 900);
  }

  function bindVideoWheel() {
    const root = document.documentElement;
    if (!root || root.dataset.beautifyWheel === '1') return;
    root.dataset.beautifyWheel = '1';

    document.addEventListener(
      'wheel',
      event => {
        if (!event.deltaY) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

        const target = event.target;
        const path =
          typeof event.composedPath === 'function' ? event.composedPath() : [];
        const players = [...document.querySelectorAll('#movie_player')];
        const player =
          players.find(
            host => path.includes(host) || host.contains(target)
          ) || null;
        if (!player) return;

        const onMenu = path.some(
          node =>
            node?.matches?.(
              '.ytp-settings-menu, .ytp-panel, .ytp-popup, .ytp-contextmenu, .ytp-volume-panel, .ytp-volume-slider'
            )
        );
        if (onMenu) return;

        const video =
          player.querySelector('video') ||
          document.querySelector('video.html5-main-video');
        const rect = player.getBoundingClientRect();
        const bottomArea = wheelSettings.bottomArea / 100;
        const inBottom =
          bottomArea > 0 &&
          rect.height > 0 &&
          event.clientY >= rect.bottom - rect.height * bottomArea;
        const speedWheel = event.ctrlKey || event.metaKey || inBottom;
        const direction = event.deltaY < 0 ? 1 : -1;
        event.preventDefault();
        event.stopPropagation();

        if (speedWheel) {
          const current = video?.playbackRate ??
            (typeof player.getPlaybackRate === 'function'
              ? Number(player.getPlaybackRate())
              : 1);
          const step = wheelSettings.speedStep;
          const decimals = Math.max(
            2,
            (String(step).split('.')[1] || '').length
          );
          const next = Number(
            Math.min(
              wheelSettings.maxSpeed,
              Math.max(
                wheelSettings.minSpeed,
                current + direction * step
              )
            ).toFixed(decimals)
          );
          if (video) video.playbackRate = next;
          if (
            (!video || next <= 2) &&
            typeof player.setPlaybackRate === 'function'
          ) {
            player.setPlaybackRate(next);
          }
          showWheelToast(player, `Speed ${String(Number(next.toFixed(3)))}×`);
          return;
        }

        const current =
          typeof player.getVolume === 'function'
            ? Number(player.getVolume())
            : Math.round((video?.volume ?? 1) * 100);
        const next = Math.min(
          100,
          Math.max(0, Math.round(current + direction * WHEEL_VOLUME_STEP))
        );
        if (typeof player.setVolume === 'function') {
          player.setVolume(next);
        } else if (video) {
          video.volume = next / 100;
        }
        showWheelToast(player, `Volume ${next}%`);
      },
      { capture: true, passive: false }
    );
  }

  function expandDescription() {
    const metadata = document.querySelector('ytd-watch-metadata');
    if (!metadata) return;

    const expander = metadata.querySelector(
      'ytd-text-inline-expander, #description ytd-expander, #description-inner ytd-expander'
    );
    if (!expander) return;

    expander.setAttribute('expanded', '');
    expander.removeAttribute('collapsed');

    const expand = expander.querySelector('#expand, #more');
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

  function addNavChips() {
    const bars = [...document.querySelectorAll('ytd-feed-filter-chip-bar-renderer')];
    const bar = bars.find(el => el.getClientRects().length) || bars[0];
    if (!bar) return;

    const allChips = [...bar.querySelectorAll('yt-chip-cloud-chip-renderer')];
    if (!allChips.length) return;

    const container = allChips[0].parentElement;
    if (!container) return;
    const chips = allChips.filter(chip => chip.parentElement === container);

    let nav = [...container.children].find(el =>
      el.classList.contains('beautify-chip-nav')
    );
    if (!nav) {
      nav = document.createElement('div');
      nav.className = 'beautify-chip-nav';
      nav.setAttribute('aria-label', 'YouTube sections');
      for (const item of NAV_CHIPS) {
        const link = document.createElement('a');
        link.className = 'beautify-chip-link';
        link.href = item.href;
        link.textContent = item.label;
        nav.appendChild(link);
      }
    }
    if (nav.parentElement !== container) container.appendChild(nav);

    for (const chip of chips) chip.classList.remove('beautify-chip-right-start');
    const tailStart = chips.at(-3);
    tailStart?.classList.add('beautify-chip-right-start');

    let breakEl = [...container.children].find(el =>
      el.classList.contains('beautify-chip-break')
    );
    const mainChips = chips.slice(0, -3);
    let wrapped = false;
    if (mainChips.length) {
      const firstTop = mainChips[0].getBoundingClientRect().top;
      wrapped = mainChips.some(
        chip => chip.getBoundingClientRect().top > firstTop + 1
      );
    }

    if (tailStart && !wrapped) {
      if (!breakEl) {
        breakEl = document.createElement('div');
        breakEl.className = 'beautify-chip-break';
        breakEl.setAttribute('aria-hidden', 'true');
      }
      if (breakEl.nextElementSibling !== tailStart) {
        tailStart.before(breakEl);
      }
    } else {
      breakEl?.remove();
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
  }

  function run() {
    addNavChips();
    addCardActions();
    removeAutoDubbed();
    moveLogo();
    cleanTopbar();
    bindLogoMenu();
    bindVideoWheel();
    expandDescription();
  }

  document.addEventListener(
    'pointerdown',
    event => {
      if (!logoMenu || logoMenu.hidden) return;
      const logo = document.querySelector(
        'ytd-masthead ytd-topbar-logo-renderer'
      );
      if (event.target.closest?.('#beautify-watch-logo')) return;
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

  document.addEventListener(
    'keydown',
    event => {
      if (
        event.altKey &&
        event.shiftKey &&
        (event.key === 'w' || event.key === 'W')
      ) {
        event.preventDefault();
        event.stopPropagation();
        openWheelSettings();
      }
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
    ytd-watch-flexy #secondary-inner > :not(ytd-comments):not(#comments):not(#beautify-watch-header) {
      display: none !important;
    }

    ytd-watch-flexy #secondary {
      position: relative !important;
      z-index: 2 !important;
      overflow: visible !important;
      background: #191724 !important;
    }

    ytd-watch-flexy #primary {
      min-width: 0 !important;
    }

    ytd-watch-flexy #primary #player,
    ytd-watch-flexy #primary ytd-player,
    ytd-watch-flexy #primary #player-container {
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
    }

    ytd-watch-flexy #primary #movie_player:not(.ytp-fullscreen):not(:fullscreen) {
      width: calc(100% - 16px) !important;
      min-width: 0 !important;
      max-width: calc(100% - 16px) !important;
    }

    ytd-watch-flexy #movie_player.ytp-fullscreen,
    ytd-watch-flexy #movie_player:fullscreen,
    ytd-watch-flexy:has(#movie_player.ytp-fullscreen) #movie_player,
    ytd-watch-flexy:has(#movie_player:fullscreen) #movie_player {
      width: 100% !important;
      max-width: 100% !important;
    }

    #beautify-watch-header {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 12px !important;
      margin: 0 0 12px !important;
      padding: 0 0 12px !important;
      border-bottom: 1px solid #26233a !important;
    }

    #beautify-watch-logo {
      display: flex !important;
      align-items: center !important;
      min-height: 32px !important;
      cursor: pointer !important;
    }

    #beautify-watch-logo .beautify-watch-logo-mark {
      position: relative !important;
      width: 30px !important;
      height: 21px !important;
      margin-right: 7px !important;
      background: #FF0033 !important;
      border-radius: 4px !important;
    }

    #beautify-watch-logo .beautify-watch-logo-mark::after {
      content: "";
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      border-left: 9px solid #ffffff;
      border-top: 5px solid transparent;
      border-bottom: 5px solid transparent;
    }

    #beautify-watch-logo .beautify-watch-logo-word {
      color: #e0def4 !important;
      font-family: "Roboto", "Arial", sans-serif !important;
      font-size: 18px !important;
      font-weight: 700 !important;
      letter-spacing: -0.5px !important;
      line-height: 1 !important;
    }

    #beautify-watch-avatar {
      display: block !important;
      flex: 0 0 auto !important;
      width: 32px !important;
      height: 32px !important;
      background: transparent !important;
    }

    #beautify-watch-avatar > ytd-topbar-menu-button-renderer,
    #beautify-watch-avatar > #avatar-btn {
      position: static !important;
      display: block !important;
      width: 32px !important;
      min-width: 32px !important;
      height: 32px !important;
      min-height: 32px !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    #beautify-watch-avatar ytd-topbar-menu-button-renderer #button,
    #beautify-watch-avatar #avatar-btn button {
      position: static !important;
      display: block !important;
      width: 32px !important;
      min-width: 32px !important;
      height: 32px !important;
      min-height: 32px !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    #beautify-watch-avatar img,
    #beautify-watch-avatar yt-img-shadow,
    #beautify-watch-avatar yt-img-shadow img {
      display: block !important;
      background: transparent !important;
      width: 32px !important;
      height: 32px !important;
      border-radius: 0 !important;
      object-fit: cover !important;
      overflow: hidden !important;
    }

    #beautify-comment-sort {
      display: flex !important;
      align-items: center !important;
      gap: 2px !important;
      margin-left: auto !important;
    }

    #beautify-comment-sort button {
      height: 28px !important;
      margin: 0 !important;
      padding: 0 10px !important;
      border: 0 !important;
      border-radius: 0 !important;
      background: #191724 !important;
      color: #e0def4 !important;
      font-family: "Roboto", "Arial", sans-serif !important;
      font-size: 12px !important;
      font-weight: 500 !important;
      line-height: 28px !important;
      cursor: pointer !important;
    }

    #beautify-comment-sort button:hover {
      background: #9ccfd8 !important;
      color: #191724 !important;
    }

    #beautify-comment-sort button.is-active {
      background: #EA9A97 !important;
      color: #191724 !important;
    }

    ytd-comments-header-renderer {
      position: relative !important;
    }

    .beautify-native-sort {
      position: absolute !important;
      top: 0 !important;
      right: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }

    ytd-comment-simplebox-renderer,
    ytd-comments#comments #simple-box,
    ytd-comments#comments #comment-simplebox,
    ytd-comments#comments ytd-commentbox,
    ytd-comments-header-renderer #simplebox-placeholder {
      display: none !important;
    }

    ytd-comment-renderer #menu,
    ytd-comment-renderer #menu-button,
    ytd-comment-renderer #action-menu,
    ytd-comment-renderer [aria-label="Action menu"],
    ytd-comment-renderer [aria-label="Меню действий"],
    ytd-comment-renderer ytd-menu-renderer,
    ytd-comment-view-model #menu,
    ytd-comment-view-model #action-menu,
    ytd-comment-view-model ytd-menu-renderer,
    ytd-comment-thread-renderer #menu,
    ytd-comment-action-buttons-renderer #menu,
    ytd-comment-action-buttons-renderer ytd-menu-renderer {
      display: none !important;
    }

    ytd-comment-renderer #main,
    ytd-comment-view-model #main,
    ytd-comment-thread-renderer #main {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      max-width: 100% !important;
      margin-right: 0 !important;
      padding-right: 0 !important;
    }

    ytd-comment-renderer #header,
    ytd-comment-view-model #header {
      padding-right: 0 !important;
    }

    ytd-comment-renderer #action-buttons,
    ytd-comment-view-model #action-buttons,
    ytd-comment-action-buttons-renderer #action-buttons {
      justify-content: flex-start !important;
      margin-right: 0 !important;
      padding-right: 0 !important;
    }

    ytd-comment-renderer #content,
    ytd-comment-view-model #content {
      max-width: 100% !important;
      margin-right: 0 !important;
      padding-right: 0 !important;
    }

    ytd-comment-renderer ytd-comment-actions-renderer,
    ytd-comment-view-model ytd-comment-actions-renderer,
    ytd-comment-action-buttons-renderer,
    ytd-comment-renderer #action-buttons,
    ytd-comment-view-model #action-buttons,
    ytd-comment-renderer #reply-button-end,
    ytd-comment-view-model #reply-button-end {
      display: none !important;
    }

    .beautify-sort-popup {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    .beautify-comment-likes {
      display: inline-block !important;
      vertical-align: baseline !important;
      margin-left: 6px !important;
      color: #908caa !important;
      font-size: 12px !important;
      white-space: nowrap !important;
    }

    ytd-comment-thread-renderer #line,
    ytd-comment-thread-renderer .thread-line,
    ytd-comment-thread-renderer #comment-replies #line,
    ytd-comment-thread-renderer #replies #line,
    ytd-comment-thread-renderer #replies,
    ytd-comment-replies-renderer,
    ytd-comment-replies-renderer #line,
    ytd-comment-renderer #line {
      border-radius: 0 !important;
      border-top: 0 !important;
      background-image: none !important;
    }

    ytd-comment-thread-renderer #replies::before,
    ytd-comment-thread-renderer #replies::after,
    ytd-comment-replies-renderer::before,
    ytd-comment-replies-renderer::after {
      border-radius: 0 !important;
      border-top: 0 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  const getWatch = () => document.querySelector('ytd-watch-flexy');
  const isVisible = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

  let sortMode = 'top';
  let cachedAvatarSrc = '';
  let cachedAvatarSrcset = '';
  let movedAvatar = null;

  function fillWatchLogo(logo) {
    if (logo.dataset.filled === '1') return;
    logo.dataset.filled = '1';
    const mark = document.createElement('span');
    mark.className = 'beautify-watch-logo-mark';
    const word = document.createElement('span');
    word.className = 'beautify-watch-logo-word';
    word.textContent = 'YouTube';
    logo.append(mark, word);
  }

  function moveAvatarTo(el, link) {
    if (!el || !link) return;
    if (!movedAvatar || movedAvatar.el !== el) {
      if (el.parentElement !== link) {
        movedAvatar = {
          el,
          parent: el.parentElement,
          next: el.nextSibling,
        };
      } else {
        movedAvatar = { el, parent: null, next: null };
      }
    }
    if (link.firstElementChild !== el) link.replaceChildren(el);
  }

  function restoreMovedAvatar() {
    if (!movedAvatar) return;
    const { el, parent, next } = movedAvatar;
    movedAvatar = null;
    if (!parent?.isConnected) {
      el.remove();
      return;
    }
    const other =
      parent.querySelector('#avatar-btn') ||
      parent.querySelector('yt-img-shadow');
    if (other && other !== el) {
      el.remove();
      return;
    }
    parent.insertBefore(el, next?.parentElement === parent ? next : null);
  }

  function ensureWatchHeader(target) {
    let header = document.getElementById('beautify-watch-header');
    if (!header) {
      header = document.createElement('div');
      header.id = 'beautify-watch-header';

      const logo = document.createElement('div');
      logo.id = 'beautify-watch-logo';
      logo.className = 'beautify-logo-trigger';
      logo.setAttribute('role', 'button');
      logo.setAttribute('tabindex', '0');
      logo.setAttribute('aria-label', 'YouTube menu');
      fillWatchLogo(logo);

      const activate = event => {
        event.preventDefault();
        event.stopPropagation();
        window.__beautifyToggleLogoMenu?.(logo);
      };
      logo.addEventListener('click', activate, true);
      logo.addEventListener(
        'keydown',
        event => {
          if (event.key === 'Enter' || event.key === ' ') activate(event);
        },
        true
      );
      header.appendChild(logo);
    }

    const logo = header.querySelector('#beautify-watch-logo');
    if (logo) fillWatchLogo(logo);

    const avatarBtn = document.querySelector('ytd-masthead #avatar-btn');
    const avatarImg =
      avatarBtn?.querySelector('img') ||
      avatarBtn?.querySelector('yt-img-shadow img');
    const avatarShadow = avatarBtn?.querySelector('yt-img-shadow');
    const avatarBg = avatarShadow
      ? getComputedStyle(avatarShadow).backgroundImage
      : avatarBtn
        ? getComputedStyle(avatarBtn).backgroundImage
        : '';
    const avatarBgUrl = avatarBg.match(/url\("?([^")]+)"?\)/);
    const avatarShadowImg = avatarShadow?.shadowRoot?.querySelector('img');
    const avatarSrc =
      avatarImg?.src ||
      avatarShadowImg?.src ||
      avatarShadow?.getAttribute('src') ||
      avatarBgUrl?.[1] ||
      '';
    const avatarSrcset =
      avatarImg?.srcset || avatarShadow?.getAttribute('srcset') || '';
    if (avatarSrc) {
      cachedAvatarSrc = avatarSrc;
      cachedAvatarSrcset = avatarSrcset;
    }
    const finalAvatarSrc = avatarSrc || cachedAvatarSrc;
    const finalAvatarSrcset = avatarSrcset || cachedAvatarSrcset;

    const shadowSource = avatarBtn?.querySelector('yt-img-shadow');
    const avatarControl =
      avatarBtn?.closest('ytd-topbar-menu-button-renderer') || avatarBtn;
    const movableAvatar =
      avatarControl || shadowSource || avatarImg || movedAvatar?.el || null;
    let avatar = header.querySelector('#beautify-watch-avatar');
    if (!avatar && (movableAvatar || finalAvatarSrc)) {
      avatar = document.createElement('div');
      avatar.id = 'beautify-watch-avatar';
      header.appendChild(avatar);
    }

    if (avatar) {
      if (movableAvatar) {
        moveAvatarTo(movableAvatar, avatar);
      } else if (!avatar.firstElementChild && finalAvatarSrc) {
        const image = document.createElement('img');
        image.alt = '';
        image.src = finalAvatarSrc;
        if (finalAvatarSrcset) image.srcset = finalAvatarSrcset;
        avatar.appendChild(image);
      }
    }

    if (header.parentElement !== target || target.firstElementChild !== header) {
      target.insertBefore(header, target.firstElementChild);
    }
  }

  function findCommentsHeader(watch) {
    return watch.querySelector('ytd-comments-header-renderer');
  }

  function findSortRoot(header) {
    const direct =
      header?.querySelector(
        '[aria-label="Sort comments"], [aria-label="Сортировать комментарии"]'
      ) ||
      header?.querySelector('#sort-menu, yt-sort-menu, .yt-dropdown-menu, yt-dropdown-menu');
    if (direct) return direct;
    const buttons = [...(header?.querySelectorAll('button, [role="button"]') || [])];
    const button = buttons.find(el =>
      /sort|сортир/i.test(
        `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`
      )
    );
    if (button) return button;

    const label = [...(header?.querySelectorAll('*') || [])].find(
      el =>
        el.children.length === 0 &&
        /sort by|сортир/i.test(el.textContent || '')
    );
    return (
      label?.closest(
        'button, yt-dropdown-menu, yt-sort-menu, [role="button"]'
      ) || null
    );
  }

  function setSortActive(group) {
    for (const button of group.querySelectorAll('button')) {
      button.classList.toggle('is-active', button.dataset.sort === sortMode);
    }
  }

  function ensureCommentSort(watch) {
    const commentsHeader = findCommentsHeader(watch);
    if (!commentsHeader) return;

    let group = document.getElementById('beautify-comment-sort');
    if (!group) {
      group = document.createElement('div');
      group.id = 'beautify-comment-sort';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Sort comments');
      for (const [key, label] of [['top', 'Top'], ['newest', 'Newest']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.sort = key;
        button.textContent = label;
        button.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          applySort(watch, key);
        });
        group.appendChild(button);
      }
    }

    const sortRoot = findSortRoot(commentsHeader);
    if (sortRoot) sortRoot.classList.add('beautify-native-sort');
    if (group.parentElement !== commentsHeader) {
      commentsHeader.appendChild(group);
    }

    if (!group.dataset.initialized) {
      const selected = sortRoot?.querySelector(
        '[aria-checked="true"], [selected]'
      );
      const label = (selected?.textContent || '').toLowerCase();
      if (/newest|сначала новые|новые/i.test(label)) sortMode = 'newest';
      group.dataset.initialized = '1';
    }

    setSortActive(group);
  }

  function pointerClick(el) {
    if (!el) return;
    const options = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
    };
    el.dispatchEvent(new PointerEvent('pointerdown', options));
    el.dispatchEvent(new MouseEvent('mousedown', options));
    el.dispatchEvent(new PointerEvent('pointerup', options));
    el.dispatchEvent(new MouseEvent('mouseup', options));
    el.dispatchEvent(new MouseEvent('click', options));
  }

  function sortItem(mode) {
    const labels =
      mode === 'top'
        ? ['top comments', 'top', 'популярные', 'топ']
        : ['newest first', 'newest', 'сначала новые', 'новые'];
    const selector =
      'yt-sort-menu-item-renderer, tp-yt-paper-item, ytd-menu-service-item-renderer, ytd-menu-navigation-item-renderer, [role="menuitem"], [role="option"]';
    const roots = [document];
    const sortRoot = findSortRoot(document.querySelector('ytd-comments-header-renderer'));
    if (sortRoot) {
      roots.push(sortRoot);
      if (sortRoot.shadowRoot) roots.push(sortRoot.shadowRoot);
    }
    for (const root of roots) {
      const items = [...root.querySelectorAll(selector)];
      const item = items.find(el => {
        const value = (el.textContent || '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
        return value && labels.some(label => value.includes(label));
      });
      if (item) return item;

      const leaves = [
        ...root.querySelectorAll(
          'div, span, yt-formatted-string, a, button'
        ),
      ].filter(el => el.children.length === 0);
      const matches = leaves.filter(el => {
        const value = (el.textContent || '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();
        return value && labels.some(label => value === label || value.includes(label));
      });
      const leaf = matches.find(el => isVisible(el)) || matches[0];
      if (leaf) return leaf;
    }
    return null;
  }

  function hideSortPopup() {
    const items = [
      ...document.querySelectorAll(
        'yt-sort-menu-item-renderer, tp-yt-paper-item, ytd-menu-service-item-renderer, [role="option"]'
      ),
    ];
    for (const item of items) {
      const text = (item.textContent || '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      if (!/^(top|newest)\b/.test(text)) continue;
      const popup =
        item.closest('iron-dropdown, ytd-menu-popup-renderer') ||
        item.closest('tp-yt-paper-listbox');
      if (!popup || popup.classList.contains('beautify-sort-popup')) continue;
      popup.classList.add('beautify-sort-popup');
      setTimeout(() => popup.classList.remove('beautify-sort-popup'), 1200);
    }
  }

  function applySort(watch, mode) {
    sortMode = mode;
    const group = document.getElementById('beautify-comment-sort');
    if (group) setSortActive(group);

    const direct = sortItem(mode);
    if (direct && isVisible(direct)) {
      pointerClick(direct);
      return;
    }

    const commentsHeader = findCommentsHeader(watch);
    const sortRoot = findSortRoot(commentsHeader);
    if (!sortRoot) return;

    const triggers = [
      ...new Set(
        [
          sortRoot.querySelector('button'),
          sortRoot.querySelector('#button'),
          sortRoot.querySelector('yt-button-shape button'),
          sortRoot.querySelector('tp-yt-paper-button'),
          sortRoot.querySelector('yt-icon-button'),
          sortRoot.querySelector('[role="button"]'),
          sortRoot.querySelector('yt-dropdown-menu'),
          sortRoot,
        ].filter(Boolean)
      ),
    ];

    const tryTrigger = index => {
      if (index >= triggers.length) return;
      triggers[index].click();
      hideSortPopup();
      setTimeout(hideSortPopup, 80);
      setTimeout(hideSortPopup, 180);
      setTimeout(() => {
        const item = sortItem(mode);
        if (item) pointerClick(item);
        else tryTrigger(index + 1);
      }, 350);
    };

    tryTrigger(0);
  }

  function alignOwner(watch) {
    const owner = watch.querySelector('#owner ytd-video-owner-renderer');
    const info = owner?.querySelector('#upload-info');
    const sub = owner?.querySelector('#owner-sub-count');
    if (info && sub && sub.parentElement !== info) info.appendChild(sub);
  }

  function decorateComments(watch) {
    for (const comment of watch.querySelectorAll(
      'ytd-comment-renderer, ytd-comment-view-model'
    )) {
      const time = comment.querySelector('#published-time');
      const header = comment.querySelector('#header, #header-author');
      const author = comment.querySelector(
        '#author-text, a#author-text, a[href^="/@"]'
      );
      const anchor = time || header || author?.parentElement;
      if (!anchor) continue;

      let badge = comment.querySelector('.beautify-comment-likes');
      const likeButton = comment.querySelector(
        '#like-button, #like-button button, [aria-label*="like" i]'
      );
      const countEl =
        likeButton?.querySelector('#like-count, #vote-count-middle, #count') ||
        comment.querySelector('#like-count, #vote-count-middle');
      const actionRow = comment.querySelector(
        'ytd-comment-actions-renderer, ytd-comment-action-buttons-renderer, yt-comment-actions-view-model, #action-buttons'
      );
      const raw = (
        countEl?.textContent ||
        likeButton?.textContent ||
        likeButton?.getAttribute('aria-label') ||
        likeButton?.getAttribute('title') ||
        actionRow?.textContent ||
        actionRow?.shadowRoot?.textContent ||
        likeButton?.shadowRoot?.textContent ||
        ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      const match = raw.match(/(\d[\d.,]*\s*[KMB]?)/i);
      const value = match ? match[1].trim() : '';

      if (!value) {
        badge?.remove();
        continue;
      }

      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'beautify-comment-likes';
        if (time) time.insertAdjacentElement('afterend', badge);
        else if (header) header.appendChild(badge);
        else anchor.insertAdjacentElement('afterend', badge);
      }
      badge.textContent = `· ${value}`;
    }
  }

  function moveComments() {
    const watch = getWatch();
    const watchVisible =
      watch &&
      !watch.hasAttribute('hidden') &&
      watch.getClientRects().length > 0;
    if (!watchVisible) {
      restoreMovedAvatar();
      if (!watch) return;
      return;
    }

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

    ensureWatchHeader(target);
    ensureCommentSort(watch);
    alignOwner(watch);
    decorateComments(watch);
  }

  let timer = 0;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(moveComments, 150);
  }

  window.addEventListener('yt-navigate-finish', schedule, true);
  window.addEventListener('yt-page-data-updated', schedule, true);
  document.addEventListener('yt-page-data-updated', schedule, true);

  window.addEventListener(
    'yt-navigate-finish',
    () => {
      if (location.pathname !== '/watch') restoreMovedAvatar();
      sortMode = 'top';
    },
    true
  );

  const observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  }
  schedule();
})();
