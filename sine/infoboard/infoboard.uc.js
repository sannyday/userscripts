// Infoboard — Sine widget for LibreWolf and Zen.
(() => {
  "use strict";
  if (window.__infoboardMounted) return;

  const DOC = window.document;
  const ZONES = [
    ["New York", "America/New_York"],
    ["Madrid", "Europe/Madrid"],
    ["Berlin", "Europe/Berlin"],
    ["Tbilisi", "Asia/Tbilisi"],
    ["Bangkok", "Asia/Bangkok"],
  ];
  const COINS = [
    ["BTC", "bitcoin"], ["ETH", "ethereum"], ["SOL", "solana"],
    ["NEAR", "near"], ["GRAM", "the-open-network"],
  ];
  const WEATHER = [
    ["Moscow", 55.7558, 37.6173],
    ["Tver", 56.8587, 35.9176],
  ];
  const WMO = {
    0: ["☀", "clear"], 1: ["🌤", "mostly clear"], 2: ["⛅", "partly cloudy"],
    3: ["☁", "overcast"], 45: ["🌫", "fog"], 48: ["🌫", "rime fog"],
    51: ["☔", "light drizzle"], 53: ["☔", "drizzle"], 55: ["☔", "heavy drizzle"],
    61: ["☔", "light rain"], 63: ["☔", "rain"], 65: ["☔", "heavy rain"],
    66: ["☔", "freezing rain"], 67: ["☔", "freezing rain"],
    71: ["❄️", "light snow"], 73: ["❄️", "snow"], 75: ["❄️", "heavy snow"],
    77: ["❄️", "snow grains"], 80: ["☔", "light showers"], 81: ["☔", "showers"],
    82: ["☔", "heavy showers"], 85: ["❄️", "snow showers"],
    86: ["❄️", "heavy snow showers"], 95: ["⛈", "thunderstorm"],
    96: ["⛈", "thunderstorm"], 99: ["⛈", "thunderstorm"],
  };
  const REFRESH_MS = 5 * 60 * 1000;
  const state = { ts: 0, crypto: null, fx: null, weather: null, host: null, pad: "", observer: null };

  const $ = id => DOC.getElementById(id);
  const pad = n => String(n).padStart(2, "0");
  const timeIn = (zone, d = new Date()) => new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: zone,
  }).format(d);
  const money = (n, digits = 2) => n == null || !isFinite(n) ? "—" :
    n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: digits, minimumFractionDigits: digits });

  function build() {
    const root = DOC.createElement("div");
    root.id = "infoboard-root";
    root.innerHTML = `
      <div class="ib-hero"><div class="ib-hero-main"><span id="ib-time">--:--</span><span id="ib-seconds">--</span></div><div id="ib-date"></div></div>
      <div class="ib-clocks" id="ib-clocks"></div>
      <div class="ib-split">
        <div class="ib-card"><ul id="ib-crypto"></ul></div>
        <div class="ib-card"><ul id="ib-fx"></ul></div>
      </div>
      <div class="ib-weather" id="ib-weather"></div>
      <div class="ib-status" id="ib-status">loading…</div>`;
    DOC.documentElement.appendChild(root);
    return root;
  }

  function visibleSidebar() {
    for (const id of ["zen-tabs-wrapper", "vertical-tabs", "sidebar-box"]) {
      const e = DOC.getElementById(id);
      if (!e) continue;
      const r = e.getBoundingClientRect();
      if (r.width > 100 && r.height > 100 && getComputedStyle(e).display !== "none") return e;
    }
    return null;
  }

  function observeHost(host) {
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    if (!host) return;
    state.observer = new ResizeObserver(() => place());
    state.observer.observe(host);
  }

  function place() {
    const host = visibleSidebar();
    const root = $("infoboard-root");
    if (!root) return;
    const h = Math.min(Math.max(250, innerHeight * 0.3), 280);
    if (!host) {
      observeHost(null);
      root.style.left = `${Math.max(0, innerWidth - 300)}px`;
      root.style.width = "300px";
      root.style.top = `${Math.max(0, innerHeight - h - 40)}px`;
      root.style.height = `${h}px`;
      return;
    }
    if (state.host !== host) {
      if (state.host) state.host.style.paddingBottom = state.pad;
      state.host = host;
      state.pad = host.style.paddingBottom;
      observeHost(host);
    }
    const r = host.getBoundingClientRect();
    root.style.left = `${r.left}px`;
    root.style.width = `${r.width}px`;
    root.style.top = `${Math.max(0, r.bottom - h)}px`;
    root.style.height = `${h}px`;
    host.style.paddingBottom = `${h}px`;
  }

  function renderClocks(now = new Date()) {
    $("ib-time").textContent = timeIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now);
    $("ib-seconds").textContent = pad(now.getSeconds());
    $("ib-date").textContent = new Intl.DateTimeFormat("en-GB", {
      weekday: "long", day: "numeric", month: "long",
    }).format(now);
    $("ib-clocks").innerHTML = ZONES.map(([city, zone]) =>
      `<div class="ib-clock"><span class="ib-city">${city}</span><span class="ib-t">${timeIn(zone, now)}</span></div>`
    ).join("");
  }

  function renderStatus() {
    if (!state.ts) return;
    const m = Math.floor((Date.now() - state.ts) / 60000);
    $("ib-status").textContent = `updated ${m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`} ago`;
  }

  function renderData() {
    $("ib-crypto").innerHTML = COINS.map(([sym, id]) => {
      const v = state.crypto && state.crypto[id] && state.crypto[id].usd;
      return `<li><span>${sym}</span><span>$${money(v)}</span></li>`;
    }).join("");
    const r = state.fx && state.fx.rates;
    $("ib-fx").innerHTML = [["USD", r && r.RUB], ["EUR", r && r.RUB / r.EUR], ["CNY", r && r.RUB / r.CNY]]
      .map(([sym, v]) => `<li><span>${sym}</span><span>${money(v)}₽</span></li>`).join("");
    $("ib-weather").innerHTML = WEATHER.map(([name], i) => {
      const w = state.weather && state.weather[i] && state.weather[i].current;
      const [icon, label] = (w && WMO[w.weather_code]) || ["", ""];
      return `<span class="ib-w"><span>${name}</span><span class="ib-wval"><b>${w ? Math.round(w.temperature_2m) + "°" : "—"}</b><span class="ib-cond" data-tip="${label}" aria-label="${label}">${icon}</span></span></span>`;
    }).join("");
    renderStatus();
  }

  async function getJSON(url) {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  async function refresh() {
    try {
      const [crypto, fx, w1, w2] = await Promise.all([
        getJSON("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,near,the-open-network&vs_currencies=usd"),
        getJSON("https://open.er-api.com/v6/latest/USD"),
        getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${WEATHER[0][1]}&longitude=${WEATHER[0][2]}&current=temperature_2m,weather_code&timezone=auto`),
        getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${WEATHER[1][1]}&longitude=${WEATHER[1][2]}&current=temperature_2m,weather_code&timezone=auto`),
      ]);
      state.ts = Date.now();
      state.crypto = crypto;
      state.fx = fx;
      state.weather = [w1, w2];
      renderData();
    } catch (e) {
      console.warn("[Infoboard]", e);
      $("ib-status").textContent = state.ts ? "stale — refresh failed" : "offline";
    }
  }

  function syncFullscreen() {
    const root = $("infoboard-root");
    if (!root) return;
    const hidden = DOC.documentElement.hasAttribute("inFullscreen") ||
      DOC.documentElement.matches(":fullscreen") ||
      Boolean(DOC.fullscreenElement);
    root.style.display = hidden ? "none" : "flex";
    if (!hidden) place();
  }

  function observeFullscreen() {
    for (const ev of ["fullscreenchange", "mozfullscreenchange", "sizemodechange"]) {
      window.addEventListener(ev, syncFullscreen);
    }
    new MutationObserver(syncFullscreen).observe(DOC.documentElement, {
      attributes: true,
      attributeFilter: ["inFullscreen"],
    });
  }

  function start() {
    if (window.__infoboardMounted) return;
    window.__infoboardMounted = true;
    build();
    place();
    renderClocks();
    renderData();
    const tick = () => {
      renderClocks();
      renderStatus();
      setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
    refresh();
    setInterval(refresh, REFRESH_MS);
    window.addEventListener("resize", place, { passive: true });
    observeFullscreen();
    syncFullscreen();
    setTimeout(place, 500);
  }

  if (DOC.readyState === "complete") setTimeout(start, 500);
  else window.addEventListener("load", () => setTimeout(start, 500), { once: true });
})();
