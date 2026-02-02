importScripts('config.js');

const STORAGE_KEYS = {
  cacheIndex: "cacheIndex",
  lastSync: "lastSync",
  settings: "settings"
};

function normalizeUrl(input) {
  try {
    const u = new URL(input);
    u.hash = "";
    const drop = ["fbclid","gclid","yclid","mc_cid","mc_eid","ref","source"];
    for (const [k] of [...u.searchParams.entries()]) {
      if (k.startsWith("utm_") || drop.includes(k)) u.searchParams.delete(k);
    }
    u.hostname = u.hostname.toLowerCase();
    let out = u.toString();
    if (out.endsWith("/")) out = out.slice(0, -1);
    return out;
  } catch {
    return input;
  }
}

function domainKey(url) {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ""; }
}

async function getSettings() {
  const { settings } = await chrome.storage.local.get(STORAGE_KEYS.settings);
  return {
    syncHours: CONFIG.DEFAULT_SYNC_HOURS,
    alertMode: CONFIG.DEFAULT_ALERT_MODE,
    matchMode: CONFIG.DEFAULT_MATCH_MODE,
    ...(settings || {})
  };
}

async function setBadge(tabId, text) {
  try { await chrome.action.setBadgeText({ tabId, text }); } catch {}
}

async function fetchAllItemsFromSheet() {
  const url = `${CONFIG.SHEETS_WEBAPP_URL}?key=${encodeURIComponent(CONFIG.API_KEY)}`;
  const res = await fetch(url, { method: "GET" });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.error || "Sync failed");
  return data.items || [];
}

async function rebuildCacheIndex(items, matchMode) {
  const index = {};
  for (const it of items) {
    const rawUrl = it.url || "";
    if (!rawUrl) continue;

    if (matchMode === "domain") {
      const d = domainKey(rawUrl);
      if (d) index[`domain:${d}`] = it;
      continue;
    }

    const key = (matchMode === "exact") ? rawUrl : normalizeUrl(rawUrl);
    index[key] = it;
  }
  return index;
}

async function syncCache(force = false) {
  const settings = await getSettings();
  const now = Date.now();
  const { lastSync } = await chrome.storage.local.get(STORAGE_KEYS.lastSync);
  const ageMs = lastSync ? (now - lastSync) : Number.POSITIVE_INFINITY;
  const maxAgeMs = settings.syncHours * 60 * 60 * 1000;

  if (!force && ageMs < maxAgeMs) return;

  const items = await fetchAllItemsFromSheet();
  const index = await rebuildCacheIndex(items, settings.matchMode);

  await chrome.storage.local.set({
    [STORAGE_KEYS.cacheIndex]: index,
    [STORAGE_KEYS.lastSync]: now
  });
}

async function cacheAdd(payload) {
  const settings = await getSettings();
  const { cacheIndex } = await chrome.storage.local.get(STORAGE_KEYS.cacheIndex);
  const idx = cacheIndex || {};

  if (settings.matchMode === "domain") {
    const d = domainKey(payload.url);
    if (d) idx[`domain:${d}`] = payload;
  } else if (settings.matchMode === "exact") {
    idx[payload.url] = payload;
  } else {
    idx[normalizeUrl(payload.url)] = payload;
  }

  await chrome.storage.local.set({ [STORAGE_KEYS.cacheIndex]: idx });
}

async function lookup(url) {
  const settings = await getSettings();
  const { cacheIndex } = await chrome.storage.local.get(STORAGE_KEYS.cacheIndex);
  const idx = cacheIndex || {};

  if (settings.matchMode === "domain") {
    const d = domainKey(url);
    return d ? idx[`domain:${d}`] : null;
  }
  if (settings.matchMode === "exact") return idx[url] || null;
  return idx[normalizeUrl(url)] || null;
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings();
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: settings });
  await syncCache(true);
  chrome.alarms.create("periodicSync", { periodInMinutes: settings.syncHours * 60 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "periodicSync") {
    try { await syncCache(false); } catch {}
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type === "SYNC_NOW") {
      await syncCache(true);
      sendResponse({ ok: true });
      return;
    }
    if (msg?.type === "CACHE_ADD") {
      await cacheAdd(msg.payload);
      sendResponse({ ok: true });
      return;
    }
    if (msg?.type === "CHECK_URL") {
      syncCache(false).catch(() => {});
      const hit = await lookup(msg.url);
      if (sender?.tab?.id) await setBadge(sender.tab.id, hit ? "✅" : "");
      sendResponse({ ok: true, hit, settings: await getSettings() });
      return;
    }
    sendResponse({ ok: false, error: "Unknown message" });
  })();
  return true;
});
