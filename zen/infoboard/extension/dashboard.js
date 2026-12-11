"use strict";

const ZONES = [
  ["New York", "America/New_York"],
  ["Madrid", "Europe/Madrid"],
  ["Berlin", "Europe/Berlin"],
  ["Tbilisi", "Asia/Tbilisi"],
  ["Bangkok", "Asia/Bangkok"],
];
const COINS = [
  ["BTC", "bitcoin"],
  ["ETH", "ethereum"],
  ["SOL", "solana"],
  ["NEAR", "near"],
  ["GRAM", "the-open-network"],
];
const WEATHER = [
  ["Moscow", 55.7558, 37.6173],
  ["Tver", 56.8587, 35.9176],
];
const CACHE_KEY = "infoboard-cache-v2";
const REFRESH_MS = 5 * 60 * 1000;
const $ = id => document.getElementById(id);

let cache = { ts: 0, crypto: null, fx: null, weather: null };

function timeIn(zone, date = new Date(), withSeconds = false) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", second: withSeconds ? "2-digit" : undefined,
    hour12: false, timeZone: zone,
  }).format(date);
}

function renderClocks(now = new Date()) {
  $("time").textContent = timeIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now);
  $("seconds").textContent = String(now.getSeconds()).padStart(2, "0");
  $("date").textContent = new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long",
  }).format(now);
  $("clocks").innerHTML = ZONES.map(([city, zone]) =>
    `<div class="clock"><span class="city">${city}</span><span class="t">${timeIn(zone, now)}</span></div>`
  ).join("");
}

function money(n, digits = 2) {
  if (n == null || !isFinite(n)) return "—";
  return n.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: digits, minimumFractionDigits: digits });
}

function renderCrypto(data) {
  $("crypto").innerHTML = COINS.map(([sym, id]) => {
    const v = data && data[id] && data[id].usd;
    return `<li><span>${sym}</span><span>$${money(v, 2)}</span></li>`;
  }).join("");
}

function renderFx(data) {
  const r = data && data.rates;
  if (!r) { $("fx").innerHTML = "<li><span>—</span></li>"; return; }
  const rows = [
    ["USD", r.RUB],
    ["EUR", r.RUB / r.EUR],
    ["CNY", r.RUB / r.CNY],
  ];
  $("fx").innerHTML = rows.map(([sym, v]) =>
    `<li><span>${sym}</span><span>${money(v, 2)}₽</span></li>`
  ).join("");
}

const WMO = {
  0: ["☀", "clear"],
  1: ["🌤", "mostly clear"],
  2: ["⛅", "partly cloudy"],
  3: ["☁", "overcast"],
  45: ["🌫", "fog"],
  48: ["🌫", "rime fog"],
  51: ["☔", "light drizzle"],
  53: ["☔", "drizzle"],
  55: ["☔", "heavy drizzle"],
  61: ["☔", "light rain"],
  63: ["☔", "rain"],
  65: ["☔", "heavy rain"],
  66: ["☔", "freezing rain"],
  67: ["☔", "freezing rain"],
  71: ["❄️", "light snow"],
  73: ["❄️", "snow"],
  75: ["❄️", "heavy snow"],
  77: ["❄️", "snow grains"],
  80: ["☔", "light showers"],
  81: ["☔", "showers"],
  82: ["☔", "heavy showers"],
  85: ["❄️", "snow showers"],
  86: ["❄️", "heavy snow showers"],
  95: ["⛈", "thunderstorm"],
  96: ["⛈", "thunderstorm"],
  99: ["⛈", "thunderstorm"],
};

function renderWeather(list) {
  $("weather").innerHTML = WEATHER.map(([name], i) => {
    const w = list && list[i];
    const temp = w && w.current && w.current.temperature_2m;
    const code = w && w.current && w.current.weather_code;
    const [icon, label] = WMO[code] || [];
    return `<span class="w"><span>${name}</span><span class="wval"><b>${temp == null ? "—" : Math.round(temp) + "°"}</b><span class="cond" data-tip="${label || ""}" aria-label="${label || ""}">${icon || ""}</span></span></span>`;
  }).join("");
}

function renderStatus() {
  if (!cache.ts) return;
  const mins = Math.floor((Date.now() - cache.ts) / 60000);
  const age = mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h`;
  $("status").textContent = `updated ${age} ago`;
}

function render() {
  renderClocks();
  renderCrypto(cache.crypto);
  renderFx(cache.fx);
  renderWeather(cache.weather);
  renderStatus();
}

async function getJSON(url) {
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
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
    cache = { ts: Date.now(), crypto, fx, weather: [w1, w2] };
    await browser.storage.local.set({ [CACHE_KEY]: cache });
    render();
  } catch (e) {
    console.warn("infoboard refresh failed", e);
    $("status").textContent = cache.ts ? "stale — refresh failed" : "offline";
  }
}

async function init() {
  try {
    const saved = await browser.storage.local.get(CACHE_KEY);
    if (saved[CACHE_KEY]) cache = saved[CACHE_KEY];
  } catch (e) { /* storage may be unavailable outside extension */ }
  render();
  const tick = () => {
    renderClocks();
    renderStatus();
    setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
  if (!cache.ts || Date.now() - cache.ts > REFRESH_MS) refresh();
  setInterval(refresh, REFRESH_MS);
}

init();
