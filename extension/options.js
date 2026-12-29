const $ = (id) => document.getElementById(id);
const say = (text, kind) => { $('msg').textContent = text || ''; $('msg').className = 'msg ' + (kind || ''); };

(async () => {
  const s = await getSettings();
  $('serviceUrl').value = s.serviceUrl; $('token').value = s.token;
  if (isConfigured(s)) { $('connected').textContent = 'Connected to ' + new URL(s.serviceUrl).host + '. Paste a new code to change it.'; $('connected').hidden = false; }
})();

// Nothing is saved until the service has accepted the token.
async function connect(candidate) {
  const host = new URL(candidate.serviceUrl).host;
  say('Connecting to ' + host + '...');
  try {
    const r = await api(candidate, 'GET', '/me');
    if (r.status === 401) { say('The service answered, but the token was not accepted. Nothing was saved.', 'bad'); return; }
    if (r.status === 429) { say(r.body.error || 'Too many requests. Wait a minute and try again.', 'bad'); return; }
    if (r.status !== 200 || !r.body.user) { say('That address did not answer like an Artifact Links service. Nothing was saved.', 'bad'); return; }
    await chrome.storage.local.set(candidate);
    $('code').value = ''; $('serviceUrl').value = candidate.serviceUrl; $('token').value = candidate.token; $('connected').hidden = true;
    say(`Connected to ${host} as ${r.body.user.name} (${r.body.user.handle}). Type "al" in the address bar, press Tab, then part of a name.`, 'good');
  } catch (e) { say('Could not reach ' + host + '. Nothing was saved.', 'bad'); }
}

// Pasting the code is enough: there is nothing else to press.
$('code').addEventListener('input', async () => {
  const text = $('code').value.trim();
  if (!text) { say(''); return; }
  const candidate = readSetupCode(text);
  if (!candidate) { say(/^al_/.test(text) ? 'That is your personal token. Copy the setup code instead, or enter the token below.' : 'That is not a complete setup code. Copy it again from your names page.', 'bad'); return; }
  await connect(candidate);
});

$('save').addEventListener('click', async () => {
  const candidate = { serviceUrl: $('serviceUrl').value.trim().replace(/\/+$/, ''), token: $('token').value.trim() };
  if (!isConfigured(candidate)) { say('Enter an https:// address with no path, and your personal token.', 'bad'); return; }
  await connect(candidate);
});
