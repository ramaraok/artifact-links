// Address bar: type "al", press Tab or Space, then part of a name.
// The keyword must not begin the service address ("artifact-links..."): Chrome would complete the address instead.
importScripts('shared.js');

const CACHE_MS = 60 * 1000;
let cache = { at: 0, names: [] };

async function loadNames(force) {
  if (!force && Date.now() - cache.at < CACHE_MS) return cache.names;
  const settings = await getSettings();
  if (!isConfigured(settings)) return [];
  try {
    const r = await api(settings, 'GET', '/names'); // every space the person belongs to
    if (r.status === 200 && Array.isArray(r.body.names)) cache = { at: Date.now(), names: r.body.names };
  } catch (e) { /* offline: keep the last list */ }
  return cache.names;
}

function rank(names, text) {
  const q = text.trim().toLowerCase();
  if (!q) return names.slice(0, 8);
  const score = (n) => {
    const a = n.alias, t = (n.title || '').toLowerCase(), full = n.space + '/' + n.alias;
    if (a === q || full === q) return 0;
    if (a.startsWith(q) || full.startsWith(q)) return 1;
    if (a.includes(q)) return 2;
    if (t.includes(q)) return 3;
    return 9;
  };
  return names.map((n) => [score(n), n]).filter(([s]) => s < 9).sort((x, y) => x[0] - y[0]).map(([, n]) => n).slice(0, 8);
}

// Omnibox descriptions are XML: escape everything that comes from the service.
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

chrome.omnibox.onInputStarted.addListener(() => { loadNames(true); });

chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
  const settings = await getSettings();
  if (!isConfigured(settings)) {
    chrome.omnibox.setDefaultSuggestion({ description: 'Artifact Links is not set up yet. Press Enter to open its settings.' });
    return;
  }
  const matches = rank(await loadNames(false), text);
  chrome.omnibox.setDefaultSuggestion({
    description: matches.length ? `Open <match>${xml(matches[0].space + '/' + matches[0].alias)}</match> <dim>${xml(matches[0].title)}</dim>` : 'No name matches. Press Enter to open the names page.',
  });
  suggest(matches.slice(1).map((n) => ({ content: n.space + '/' + n.alias, description: `<match>${xml(n.space + '/' + n.alias)}</match> <dim>${xml(n.title)}</dim>` })));
});

chrome.omnibox.onInputEntered.addListener(async (text, disposition) => {
  const settings = await getSettings();
  if (!isConfigured(settings)) { chrome.runtime.openOptionsPage(); return; }
  const names = await loadNames(false);
  const typed = text.trim().toLowerCase();
  const hit = names.find((n) => n.space + '/' + n.alias === typed) || rank(names, text)[0];
  // Always go through the service's redirect, so only it decides where a name leads.
  const url = hit ? `${settings.serviceUrl}/${encodeURIComponent(hit.space)}/${encodeURIComponent(hit.alias)}` : `${settings.serviceUrl}/`;
  if (disposition === 'currentTab') chrome.tabs.update({ url });
  else chrome.tabs.create({ url, active: disposition === 'newForegroundTab' });
});

chrome.storage.onChanged.addListener(() => { cache = { at: 0, names: [] }; });

// First install: go straight to the settings, since nothing works without them.
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.runtime.openOptionsPage(); });
