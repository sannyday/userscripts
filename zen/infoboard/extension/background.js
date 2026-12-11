browser.browserAction.onClicked.addListener(async () => {
  try { await browser.sidebarAction.open(); } catch (e) { console.error(e); }
});
