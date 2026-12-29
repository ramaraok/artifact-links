const $ = (id) => document.getElementById(id);
let settings, tabUrl = '', shortLink = '', overwrite = false;

const say = (text, kind) => { $('msg').textContent = text || ''; $('msg').className = 'msg ' + (kind || ''); };

// "Sprint Status - Claude" -> "sprint-status"
function suggestAlias(title) {
  return title.replace(/\s*[-|–]\s*Claude\s*$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}

async function init() {
  settings = await getSettings();
  if (!isConfigured(settings)) { $('setup').hidden = false; return; }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabUrl = (tab && tab.url) || '';
  const kind = pageKind(tabUrl);
  if (kind === 'chat') { $('is-chat').hidden = false; return; }
  if (kind !== 'artifact') { $('not-artifact').hidden = false; return; }
  tabUrl = artifactLink(tabUrl);
  const cleanTitle = (tab.title || '').replace(/\s*[-|–]\s*Claude\s*$/i, '').trim();
  let me;
  try { me = await api(settings, 'GET', '/me'); } catch (e) { me = { status: 0, body: {} }; }
  if (me.status !== 200) { $('setup').hidden = false; $('setup').querySelector('p').textContent = me.status === 401 ? 'Your token was not accepted. Check the settings.' : 'Could not reach the service. Check the settings.'; return; }
  for (const s of me.body.spaces) {
    const o = document.createElement('option');
    o.value = s.slug; o.textContent = s.kind === 'personal' ? 'Mine (' + s.slug + ')' : s.name + ' (' + s.slug + ')';
    $('space').appendChild(o);
  }
  $('name-it').hidden = false;
  $('tab-title').textContent = cleanTitle || tabUrl;
  $('title').value = cleanTitle;
  $('alias').value = suggestAlias(tab.title || '');
  $('alias').focus(); $('alias').select();
}

async function save() {
  say('Saving…');
  let r;
  try { r = await api(settings, 'POST', '/names', { space: $('space').value, alias: $('alias').value, title: $('title').value, url: tabUrl, overwrite }); }
  catch (e) { say('Could not reach the service.', 'bad'); return; }
  if (r.status === 200 || r.status === 201) {
    shortLink = r.body.name.shortLink; overwrite = false;
    $('save').textContent = 'Create link'; $('copy').hidden = false;
    say((r.status === 201 ? 'Created ' : 'Updated ') + shortLink + '. Share the artifact in Claude before you send it.', 'good');
  } else if (r.status === 409) {
    overwrite = true; $('save').textContent = 'Replace it'; say(r.body.error, 'bad');
  } else if (r.status === 401) {
    say('Your token was not accepted. Check the settings.', 'bad');
  } else { say(r.body.error || 'Could not save.', 'bad'); }
}

$('save').addEventListener('click', save);
$('space').addEventListener('change', () => { if (overwrite) { overwrite = false; $('save').textContent = 'Create link'; say(''); } });
$('alias').addEventListener('input', () => { if (overwrite) { overwrite = false; $('save').textContent = 'Create link'; say(''); } });
$('alias').addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
$('copy').addEventListener('click', async () => { await navigator.clipboard.writeText(shortLink); $('copy').textContent = 'Copied'; });
$('open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
$('open-names').addEventListener('click', () => chrome.tabs.create({ url: settings.serviceUrl + '/' }));
init();
