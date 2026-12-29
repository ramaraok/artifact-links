// Shared by the background worker, the popup and the options page.
// Settings live in chrome.storage.local (this browser profile only, not synced).

const DEFAULTS = { serviceUrl: '', token: '' };

async function getSettings() {
  const s = await chrome.storage.local.get(DEFAULTS);
  return { serviceUrl: String(s.serviceUrl || '').replace(/\/+$/, ''), token: String(s.token || '') };
}

function isConfigured(s) {
  // https everywhere; plain http only for a local test run (wrangler dev)
  return /^(https:\/\/[^/]+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(s.serviceUrl) && s.token.length > 0;
}

// What a tab is showing: 'artifact' (an artifact's own page), 'chat' or 'other'.
// A chat that happens to show an artifact is not enough: a chat link opens for nobody else.
function pageKind(url) {
  let u;
  try { u = new URL(url); } catch (e) { return 'other'; }
  if (u.protocol !== 'https:' || u.hostname !== 'claude.ai') return 'other';
  if (/^\/chat(\/|$)/.test(u.pathname)) return 'chat';
  return /\/artifacts?\//.test(u.pathname) ? 'artifact' : 'other';
}

// The artifact itself, without the "#page-..." the address bar adds while you move around in it.
function artifactLink(url) {
  const u = new URL(url);
  u.hash = '';
  return u.href;
}

// The names page puts the service address and the personal token into one code to paste here:
//   al-setup|https://<service>|al_<64 hex>
function readSetupCode(text) {
  const parts = String(text).trim().split('|');
  if (parts.length !== 3 || parts[0] !== 'al-setup' || !/^al_[0-9a-f]{64}$/.test(parts[2])) return null;
  const settings = { serviceUrl: parts[1].replace(/\/+$/, ''), token: parts[2] };
  return isConfigured(settings) ? settings : null;
}

// path is everything after /api, for example "/names" or "/me"
async function api(settings, method, path, body) {
  const res = await fetch(settings.serviceUrl + '/api' + path, {
    method,
    headers: { Authorization: 'Bearer ' + settings.token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  return { status: res.status, body: data };
}
