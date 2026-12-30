// The names page, served at "/". It holds no data itself: it keeps the visitor's personal token
// in this browser only and talks to /api. All text from the service is set with textContent.
// Written with String.raw, so the page's own script must not contain backticks or dollar-brace.

export const NAMES_PAGE = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Artifact Links</title>
<style>
  :root { --ground:#F3F5F8; --surface:#fff; --ink:#12161C; --muted:#55606E; --line:#DCE1E8; --accent:#2F49D1; --tint:#E9EDFC; --bad:#A3261C; --good:#0F6B45; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: Inter, system-ui, sans-serif; background:var(--ground); color:var(--ink); }
  main { max-width: 980px; margin: 0 auto; padding: 28px 20px 60px; display:flex; flex-direction:column; gap:18px; }
  #app { display:flex; flex-direction:column; gap:18px; }
  header { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
  h1 { margin:0; font-size:24px; } h2 { margin:0 0 10px; font-size:16px; }
  .card { background:var(--surface); border:1px solid var(--line); border-radius:14px; padding:16px; }
  .label { font-size:12px; font-weight:600; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
  .row { display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap; }
  .row.mid { align-items:center; }
  .field { display:flex; flex-direction:column; gap:6px; flex:1 1 180px; min-width:0; }
  .field.wide { flex:2 1 300px; }
  label { font-size:13px; font-weight:600; }
  input { height:44px; border:1px solid #C5CCD6; border-radius:10px; padding:0 12px; font:inherit; font-size:15px; color:var(--ink); background:#fff; width:100%; }
  .mono { font-family: ui-monospace, Menlo, monospace; }
  button { height:44px; padding:0 16px; border-radius:10px; border:1px solid #C5CCD6; background:#fff; color:var(--ink); font:inherit; font-size:14px; font-weight:600; cursor:pointer; }
  a.button { display:inline-flex; align-items:center; height:44px; padding:0 16px; border-radius:10px; border:1px solid #C5CCD6; background:#fff; color:var(--ink); font-size:14px; font-weight:600; text-decoration:none; }
  button.primary { background:var(--accent); border-color:var(--accent); color:#fff; }
  button.danger { color:var(--bad); border-color:#E5B5B0; }
  button.tab[aria-pressed="true"] { background:var(--tint); border-color:var(--accent); color:#1E2F96; }
  .hint { font-size:13px; color:var(--muted); line-height:1.4; margin:8px 0 0; }
  .msg { font-size:14px; line-height:1.4; min-height:20px; margin-top:8px; overflow-wrap:anywhere; }
  .msg.bad { color:var(--bad); } .msg.good { color:var(--good); }
  .item { display:flex; align-items:center; gap:12px; padding:8px 8px 8px 16px; border-bottom:1px solid #EEF1F5; flex-wrap:wrap; }
  .item:last-child { border-bottom:none; }
  .item .short { flex:0 1 330px; min-width:0; font-weight:600; color:var(--accent); overflow-wrap:anywhere; text-decoration:none; }
  .item .title { flex:1 1 180px; min-width:0; font-size:14px; }
  .list { padding:0; overflow:hidden; }
  .empty { padding:24px 16px; color:var(--muted); }
  .secret { background:var(--tint); border-radius:10px; padding:12px; font-size:13px; overflow-wrap:anywhere; }
  .steps { margin:12px 0 0; padding:0; list-style:none; display:flex; flex-direction:column; gap:14px; }
  .steps > li { border-top:1px solid #EEF1F5; padding-top:14px; font-size:14px; line-height:1.5; }
  .steps summary + * { margin-top:8px; }
  .steps h3 { margin:0 0 4px; font-size:14px; }
  .steps ol { margin:6px 0 0; padding-left:20px; }
  .steps .secret { display:inline-block; padding:4px 8px; }
  .done { color:var(--good); font-weight:600; }
  details summary { cursor:pointer; font-weight:600; font-size:14px; }
  [hidden] { display:none !important; }
</style>
</head>
<body>
<main>
  <header>
    <h1>Artifact Links</h1>
    <div class="row mid" id="who" hidden>
      <span class="hint" id="who-text" style="margin:0"></span>
      <button id="signout">Sign out</button>
    </div>
  </header>

  <section class="card" id="join" hidden>
    <div class="label">Step 1 of 2</div>
    <h2>Create your account</h2>
    <p class="hint" style="margin:0 0 12px">Artifact Links gives your Claude artifacts short links that people can read and remember.</p>
    <div class="row">
      <div class="field"><label for="join-name">Your name</label><input id="join-name" placeholder="Sam Lee" autocomplete="off"></div>
      <div class="field"><label for="join-handle">Your handle</label><input id="join-handle" class="mono" placeholder="sam" autocomplete="off"></div>
      <button class="primary" id="join-go">Create my account</button>
    </div>
    <p class="hint">Your links will look like <b class="mono" id="join-preview"></b>. The handle cannot be changed later: use 2 to 40 lowercase letters, digits or hyphens.</p>
    <p class="hint">Already have an account, and invited to a team? <a href="#" id="join-signin">Sign in</a> and you will join it straight away.</p>
    <div class="msg bad" id="join-msg" role="alert"></div>
  </section>

  <section class="card" id="signin" hidden>
    <h2>Sign in</h2>
    <div class="row">
      <div class="field wide"><label for="token">Your personal token</label><input id="token" type="password" autocomplete="off"></div>
      <button class="primary" id="signin-go">Continue</button>
    </div>
    <div class="msg bad" id="signin-msg" role="alert"></div>
    <p class="hint">Each browser needs its own sign-in. After it, <b>Getting started</b> shows your first link and how to add the extension.</p>
    <p class="hint"><b>New here?</b> Accounts are by invitation. Ask someone who uses this service for an invitation link, then open it.</p>
    <details style="margin-top:14px">
      <summary>I run this service</summary>
      <p class="hint">Just deployed it? Enter the admin token to create the first account. The page does not keep the token.</p>
      <div class="row" style="margin-top:10px">
        <div class="field wide"><label for="setup-admin">Admin token</label><input id="setup-admin" type="password" autocomplete="off"></div>
        <button id="setup-go">Create an account</button>
      </div>
      <div class="msg bad" id="setup-msg" role="alert"></div>
    </details>
  </section>

  <section class="card" id="newtoken" hidden>
    <div class="label">Step 2 of 2</div>
    <h2>Save your personal token now</h2>
    <p class="hint" style="margin:0 0 12px">This is how you sign in: there is no password. Copy it into a password manager before you continue.</p>
    <div class="secret mono" id="newtoken-value"></div>
    <div class="row" style="margin-top:10px"><button id="newtoken-copy">Copy token</button><button class="primary" id="newtoken-done">I saved it</button></div>
    <p class="hint">It is shown only this once and cannot be recovered. You need it in other browsers, in the browser extension and in the Claude connector. Never send it to anyone.</p>
  </section>

  <div id="app" hidden>
    <section>
      <div class="label" style="margin-bottom:8px">Spaces</div>
      <div class="row mid" id="tabs"></div>
    </section>

    <section class="card" id="team-form" hidden>
      <h2>New team</h2>
      <div class="row">
        <div class="field"><label for="team-slug">Team address</label><input id="team-slug" class="mono" placeholder="acme" autocomplete="off"></div>
        <div class="field"><label for="team-name">Team name</label><input id="team-name" placeholder="Acme" autocomplete="off"></div>
        <button class="primary" id="team-go">Create team</button>
        <button id="team-cancel">Cancel</button>
      </div>
      <p class="hint">The address becomes part of the team's links, for example /acme/sprint-status. It cannot be changed later.</p>
      <div class="msg bad" id="team-msg" role="alert"></div>
    </section>

    <section class="card">
      <details id="guide">
        <summary>Getting started</summary>
        <ol class="steps">
          <li>
            <h3>1. Name your first artifact <span class="done" id="guide-named" hidden>&#10003; Done</span></h3>
            In Claude, open the artifact, use the artifact's own <b>Share</b> button, then <b>Copy link</b>. Paste it below, type a name and choose <b>Create link</b>.
            <p class="hint">The right link has <b>/artifact/</b> in it. A link with /chat/ is the conversation, which opens only for you.</p>
          </li>
          <li>
            <h3>2. Share it</h3>
            Send the short link like any other link. People need no account here to open it, but they do need access to the artifact, so share it with them in Claude first.
          </li>
          <li><details open>
            <summary>3. Add the extension to Chrome or Edge (recommended)</summary>
            <div>Open your links by typing a name in the address bar, and name the artifact you have open. Your links also work without it.</div>
            <ol>
              <li>If you set up this service yourself, use your <b>artifact-links</b> folder. If not, download the project from <a href="https://github.com/ramaraok/artifact-links" target="_blank" rel="noopener">GitHub</a> (Code, then Download ZIP) and unzip it somewhere you will keep it.</li>
              <li>Open <b class="mono">chrome://extensions</b>, or <b class="mono">edge://extensions</b> in Edge. Turn on <b>Developer mode</b>, choose <b>Load unpacked</b> and pick the <b>extension</b> folder.</li>
              <li>Choose <b>Copy setup code</b> and paste it into the settings page that opens.
                <div style="margin:8px 0"><button id="guide-code">Copy setup code</button></div>
                <span class="hint">The code contains your personal token. Paste it only into the extension, and never send it to anyone.</span></li>
              <li>In the address bar, type <b class="mono">al</b>, press Tab, then type part of a name.</li>
            </ol>
          </details></li>
          <li><details>
            <summary>4. Use it from a Claude chat (optional)</summary>
            <ol>
              <li>In Claude, open <b>Settings</b>, <b>Connectors</b>, then <b>Add custom connector</b>. Call it Artifact Links and use this address: <span class="secret mono" id="guide-mcp"></span></li>
              <li>For the sign-in method choose <b>API key</b>, then <b>Authorization: Bearer</b>, and paste your personal token.</li>
              <li>In a new chat, say: <b>Use Artifact Links to list my short names.</b></li>
            </ol>
          </details></li>
          <li><details>
            <summary>5. Share names with a team (optional)</summary>
            <div>A team has its own space, so its links look like <b class="mono">/acme/sprint-status</b>. Everyone in it can add, change and delete its names. Create the team, then send its invitation link: people without an account create one as they join.</div>
            <div style="margin-top:10px"><button id="guide-team">Create a team</button></div>
          </details></li>
        </ol>
      </details>
    </section>

    <section class="card">
      <div class="label" id="form-label">Name a link</div>
      <div class="row" style="margin-top:10px">
        <div class="field wide"><label for="url">Artifact link (Share, then Copy link)</label><input id="url" class="mono" placeholder="https://claude.ai/artifact/..." autocomplete="off"></div>
        <div class="field"><label for="alias">Name</label><input id="alias" class="mono" placeholder="sprint-status" autocomplete="off"></div>
        <div class="field"><label for="title">Title</label><input id="title" placeholder="Sprint Status" autocomplete="off"></div>
        <button class="primary" id="save">Create link</button>
        <button id="cancel" hidden>Cancel</button>
      </div>
      <div class="msg" id="msg" role="status"></div>
      <p class="hint">Only claude.ai links are accepted. A name does not change who can open the artifact: share it in Claude first. A short name is easier to guess than Claude's own link, so take care with artifacts shared as "anyone with the link".</p>
    </section>

    <section>
      <div class="label" id="count" style="margin-bottom:10px">Names</div>
      <div class="card list" id="list"></div>
    </section>

    <section class="card" id="team-panel" hidden>
      <h2 id="team-title">Team</h2>
      <p class="hint" id="team-hint" style="margin:0 0 8px"></p>
      <div id="members"></div>
      <div class="row" style="margin-top:12px">
        <button id="invite-team" hidden>Create invitation link</button>
        <button id="leave" class="danger" hidden>Leave team</button>
      </div>
      <div class="msg" id="team-panel-msg" role="status"></div>
    </section>

    <section class="card">
      <details>
        <summary>Account and service</summary>
        <div class="row" style="margin-top:12px"><button id="rotate">Replace my token</button></div>
        <p class="hint">Replacing your token signs out every other browser, extension and connector that uses the old one.</p>
        <div class="row" style="margin-top:16px">
          <div class="field wide"><label for="admin">Admin token (only the person who runs this service has it)</label><input id="admin" type="password" autocomplete="off"></div>
          <button id="invite-service">Invite a new person</button>
        </div>
        <p class="hint">Creates a single-use link, valid for 7 days, that lets one person create an account. The admin token is not kept by this page.</p>
        <div class="msg" id="admin-msg" role="status"></div>
      </details>
    </section>
  </div>
</main>
<script>
(function () {
  var KEY = 'artifact-links-token';
  var $ = function (id) { return document.getElementById(id); };
  var token = '';
  try { token = localStorage.getItem(KEY) || ''; } catch (e) {}
  var me = null, current = '', editing = null, pendingOverwrite = false;

  function inviteCode() { var m = /join=([0-9a-f]{20,80})/.exec(location.hash); return m ? m[1] : ''; }
  function clearHash() { history.replaceState(null, '', location.pathname); }
  function keep(t) { token = t; try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} }

  function api(method, path, body, bearer) {
    var headers = { 'Content-Type': 'application/json' };
    var b = bearer || token; if (b) headers['Authorization'] = 'Bearer ' + b;
    return fetch('/api' + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); });
  }
  function say(id, text, kind) { var m = $(id); m.textContent = text || ''; m.className = 'msg ' + (kind || ''); }
  function view(name) {
    ['join', 'signin', 'newtoken', 'app'].forEach(function (v) { $(v).hidden = v !== name; });
    $('who').hidden = name !== 'app';
  }
  function space() { return me.spaces.filter(function (s) { return s.slug === current; })[0] || me.spaces[0]; }
  // Opens a draft in the person's own mail app. The service sends nothing and never sees the address.
  function inviteEmail(link, team) {
    var lines = ['Hello,', '',
      team ? 'Please join ' + team + ' on Artifact Links, which gives Claude artifacts short, readable links.'
        : 'I would like to invite you to Artifact Links, which gives Claude artifacts short, readable links.', '',
      team ? 'Open this link to join:' : 'Open this link to create your account:', link, '',
      (team ? 'It expires in 7 days. Anyone who has it can join' : 'It works once and expires in 7 days') + ', so please do not forward it.', '',
      (team ? 'If you are new, you' : 'You') + ' will be shown a personal token only once. Save it straight away, for example in a password manager. It cannot be recovered, and nobody should ask you for it.', '',
      me.user.name];
    return 'mailto:?subject=' + encodeURIComponent(team ? 'Join ' + team + ' on Artifact Links' : 'Your invitation to Artifact Links') + '&body=' + encodeURIComponent(lines.join('\r\n'));
  }
  function linkBox(msgId, text, link, team) {
    var m = $(msgId); m.textContent = ''; m.className = 'msg good';
    var t = document.createElement('div'); t.textContent = text;
    var box = document.createElement('div'); box.className = 'secret mono'; box.style.margin = '8px 0'; box.textContent = link;
    var copy = document.createElement('button'); copy.textContent = 'Copy link';
    copy.onclick = function () { navigator.clipboard.writeText(link).then(function () { copy.textContent = 'Copied'; }); };
    var mail = document.createElement('a'); mail.className = 'button'; mail.textContent = 'Email this invitation'; mail.href = inviteEmail(link, team);
    var row = document.createElement('div'); row.className = 'row'; row.appendChild(copy); row.appendChild(mail);
    m.appendChild(t); m.appendChild(box); m.appendChild(row);
  }

  // The guide stays open until the person closes it, and stays closed after that.
  var GUIDE = 'artifact-links-guide';
  function showGuide() {
    var closed = false; try { closed = localStorage.getItem(GUIDE) === 'closed'; } catch (e) {}
    $('guide').open = !closed;
    $('guide-mcp').textContent = location.origin + '/mcp';
  }
  $('guide').addEventListener('toggle', function () { try { localStorage.setItem(GUIDE, $('guide').open ? 'open' : 'closed'); } catch (e) {} });
  $('guide-team').onclick = newTeam;
  // Read by the extension's settings page (readSetupCode in extension/shared.js).
  $('guide-code').onclick = function () {
    navigator.clipboard.writeText(['al-setup', location.origin, token].join('|')).then(function () {
      $('guide-code').textContent = 'Copied'; setTimeout(function () { $('guide-code').textContent = 'Copy setup code'; }, 1500);
    });
  };
  function newTeam() { $('team-form').hidden = false; $('team-form').scrollIntoView({ block: 'center' }); $('team-slug').focus(); }

  function resetForm() {
    editing = null; pendingOverwrite = false;
    $('url').value = ''; $('alias').value = ''; $('title').value = '';
    $('alias').disabled = false; $('cancel').hidden = true; $('save').textContent = 'Create link';
    $('form-label').textContent = 'Name a link in ' + space().name;
  }

  function renderTabs() {
    var tabs = $('tabs'); tabs.textContent = '';
    me.spaces.forEach(function (s) {
      var b = document.createElement('button'); b.className = 'tab';
      b.textContent = s.kind === 'personal' ? 'Mine (' + s.slug + ')' : s.name + ' (' + s.slug + ')';
      b.setAttribute('aria-pressed', String(s.slug === current));
      b.onclick = function () { current = s.slug; say('msg', ''); say('team-panel-msg', ''); renderAll(); };
      tabs.appendChild(b);
    });
    var add = document.createElement('button'); add.textContent = '+ New team';
    add.onclick = newTeam;
    tabs.appendChild(add);
  }

  function renderTeam() {
    var s = space(); $('team-panel').hidden = s.kind !== 'team';
    if (s.kind !== 'team') return;
    $('team-title').textContent = s.name + ' \u00b7 ' + s.members.length + ' member' + (s.members.length === 1 ? '' : 's');
    $('team-hint').textContent = s.role !== 'owner' ? 'Everyone here can add, change and delete the names in this team.'
      : s.members.length === 1 ? 'Next: create an invitation link and send it to the people you want in this team. Everyone who joins can add, change and delete its names.'
        : 'Everyone here can add, change and delete the names in this team. Only you can invite and remove people.';
    var box = $('members'); box.textContent = '';
    s.members.forEach(function (m) {
      var row = document.createElement('div'); row.className = 'item'; row.style.paddingLeft = '0';
      var t = document.createElement('div'); t.className = 'title'; t.textContent = m.name + ' (' + m.handle + ')' + (m.owner ? ' \u00b7 owner' : '');
      row.appendChild(t);
      if (s.role === 'owner' && !m.owner) {
        var rm = document.createElement('button'); rm.className = 'danger'; rm.textContent = 'Remove';
        rm.onclick = function () {
          if (!confirm('Remove ' + m.name + ' from ' + s.name + '?')) return;
          api('DELETE', '/teams/' + s.slug + '/members/' + m.handle).then(function (r) { if (r.status === 200) load(); else say('team-panel-msg', r.body.error, 'bad'); });
        };
        row.appendChild(rm);
      }
      box.appendChild(row);
    });
    $('invite-team').hidden = s.role !== 'owner';
    $('leave').hidden = s.role === 'owner';
  }

  function renderNames(names) {
    var list = $('list'); list.textContent = '';
    $('count').textContent = 'Names in ' + space().name + ' \u00b7 ' + names.length;
    if (names.length) $('guide-named').hidden = false;
    if (!names.length) { var e = document.createElement('div'); e.className = 'empty'; e.textContent = 'No names here yet. Paste an artifact link above to create the first one.'; list.appendChild(e); return; }
    names.forEach(function (n) {
      var row = document.createElement('div'); row.className = 'item';
      var a = document.createElement('a'); a.className = 'short mono'; a.href = n.shortLink; a.target = '_blank'; a.rel = 'noopener'; a.textContent = n.shortLink.replace(/^https?:\/\//, '');
      var t = document.createElement('div'); t.className = 'title'; t.textContent = n.title;
      var copy = document.createElement('button'); copy.textContent = 'Copy link';
      copy.onclick = function () { navigator.clipboard.writeText(n.shortLink).then(function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy link'; }, 1500); }); };
      var edit = document.createElement('button'); edit.textContent = 'Edit';
      edit.onclick = function () {
        editing = n.alias; pendingOverwrite = false;
        $('url').value = n.url; $('alias').value = n.alias; $('title').value = n.title;
        $('alias').disabled = true; $('cancel').hidden = false; $('save').textContent = 'Save changes';
        $('form-label').textContent = 'Edit ' + n.space + '/' + n.alias;
        say('msg', 'Change the link to point this name at another artifact. Was: ' + n.url, ''); $('url').focus();
      };
      var del = document.createElement('button'); del.className = 'danger'; del.textContent = 'Delete';
      del.onclick = function () {
        if (!confirm('Delete "' + n.alias + '"? Links already shared will stop working.')) return;
        api('DELETE', '/names/' + n.space + '/' + encodeURIComponent(n.alias)).then(function (r) { if (r.status === 200) { say('msg', 'Deleted ' + n.alias + '.', 'good'); loadNames(); } else say('msg', r.body.error, 'bad'); });
      };
      row.appendChild(a); row.appendChild(t); row.appendChild(copy); row.appendChild(edit); row.appendChild(del);
      list.appendChild(row);
    });
  }

  function loadNames() {
    return api('GET', '/names?space=' + encodeURIComponent(space().slug)).then(function (r) { if (r.status === 200) renderNames(r.body.names); else say('msg', r.body.error, 'bad'); });
  }
  function renderAll() { renderTabs(); renderTeam(); resetForm(); loadNames(); }

  function load() {
    return api('GET', '/me').then(function (r) {
      // Only a refused token is forgotten. It is shown once, so a busy or failing service must not erase it.
      if (r.status !== 200 && r.status !== 401) { view('signin'); $('signin-msg').textContent = (r.body.error || 'Something went wrong.') + ' You are still signed in: reload this page to continue.'; return; }
      if (r.status !== 200) { keep(''); view(inviteCode() ? 'join' : 'signin'); if (token === '' && r.status === 401) $('signin-msg').textContent = 'That token was not accepted.'; return; }
      me = r.body; if (!me.spaces.some(function (s) { return s.slug === current; })) current = me.spaces[0].slug;
      $('who-text').textContent = 'Signed in as ' + me.user.name + ' (' + me.user.handle + ')';
      view('app'); showGuide(); renderAll();
      var code = inviteCode();
      if (code) {
        clearHash();
        api('POST', '/join', { code: code }).then(function (j) {
          if (j.status === 201 && j.body.joined) { current = j.body.joined; load().then(function () { say('msg', 'You joined ' + space().name + '. Its names are below, and you can add your own.', 'good'); }); }
          else say('msg', j.body.error || 'That invitation could not be used.', 'bad');
        });
      }
    }).catch(function () { view('signin'); $('signin-msg').textContent = 'Could not reach the service.'; });
  }

  // --- sign in, join, token ---
  $('signin-go').onclick = function () { var t = $('token').value.trim(); if (!t) return; $('signin-msg').textContent = ''; keep(t); $('token').value = ''; load(); };
  $('token').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('signin-go').click(); });
  $('join-signin').onclick = function (e) { e.preventDefault(); view('signin'); };
  // First account on a new service: the admin token makes an invitation, used here at once.
  $('setup-go').onclick = function () {
    var admin = $('setup-admin').value.trim(); if (!admin) { say('setup-msg', 'Enter the admin token.', 'bad'); return; }
    api('POST', '/invites', {}, admin).then(function (r) {
      if (r.status !== 201) { say('setup-msg', r.body.error, 'bad'); return; }
      $('setup-admin').value = ''; say('setup-msg', ''); location.hash = 'join=' + r.body.code; preview(); view('join');
    }).catch(function () { say('setup-msg', 'Could not reach the service.', 'bad'); });
  };
  $('setup-admin').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('setup-go').click(); });
  // The handle follows the name until the person types a handle of their own.
  var ownHandle = false;
  function preview() { $('join-preview').textContent = location.host + '/' + ($('join-handle').value.trim().toLowerCase() || 'sam') + '/q4-budget'; }
  $('join-name').addEventListener('input', function () {
    if (!ownHandle) $('join-handle').value = $('join-name').value.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
    preview();
  });
  $('join-handle').addEventListener('input', function () { ownHandle = $('join-handle').value !== ''; preview(); });
  $('signout').onclick = function () { keep(''); me = null; view('signin'); };
  $('join-go').onclick = function () {
    api('POST', '/join', { code: inviteCode(), handle: $('join-handle').value, name: $('join-name').value }, 'none').then(function (r) {
      if (r.status !== 201) { say('join-msg', r.body.error || 'Could not create the account.', 'bad'); return; }
      clearHash(); keep(r.body.token); $('newtoken-value').textContent = r.body.token; view('newtoken');
    }).catch(function () { say('join-msg', 'Could not reach the service.', 'bad'); });
  };
  $('newtoken-copy').onclick = function () { navigator.clipboard.writeText($('newtoken-value').textContent).then(function () { $('newtoken-copy').textContent = 'Copied'; }); };
  $('newtoken-done').onclick = function () { $('newtoken-value').textContent = ''; $('newtoken-copy').textContent = 'Copy token'; load(); };
  $('rotate').onclick = function () {
    if (!confirm('Replace your token? The old one stops working everywhere.')) return;
    api('POST', '/me/token').then(function (r) { if (r.status === 201) { keep(r.body.token); $('newtoken-value').textContent = r.body.token; view('newtoken'); } });
  };

  // --- teams ---
  $('team-cancel').onclick = function () { $('team-form').hidden = true; say('team-msg', ''); };
  $('team-go').onclick = function () {
    api('POST', '/teams', { slug: $('team-slug').value, name: $('team-name').value }).then(function (r) {
      if (r.status !== 201) { say('team-msg', r.body.error, 'bad'); return; }
      $('team-form').hidden = true; $('team-slug').value = ''; $('team-name').value = ''; say('team-msg', ''); say('msg', ''); current = r.body.team.slug; load();
    });
  };
  $('invite-team').onclick = function () {
    api('POST', '/invites', { team: space().slug }).then(function (r) {
      if (r.status !== 201) { say('team-panel-msg', r.body.error, 'bad'); return; }
      linkBox('team-panel-msg', 'Send this link to the people you want in ' + space().name + '. It works for 7 days. Anyone who has it can join, so send it privately.', r.body.link, space().name);
    });
  };
  $('leave').onclick = function () {
    var s = space(); if (!confirm('Leave ' + s.name + '?')) return;
    api('DELETE', '/teams/' + s.slug + '/members/' + me.user.handle).then(function (r) { if (r.status === 200) { current = ''; load(); } else say('team-panel-msg', r.body.error, 'bad'); });
  };
  $('invite-service').onclick = function () {
    var admin = $('admin').value.trim(); if (!admin) { say('admin-msg', 'Enter the admin token.', 'bad'); return; }
    api('POST', '/invites', {}, admin).then(function (r) {
      $('admin').value = '';
      if (r.status !== 201) { say('admin-msg', r.body.error, 'bad'); return; }
      linkBox('admin-msg', 'Send this link to one person. It works once, for 7 days.', r.body.link);
    });
  };

  // --- names ---
  $('cancel').onclick = function () { resetForm(); say('msg', ''); };
  $('save').onclick = function () {
    var body = { space: space().slug, url: $('url').value, alias: $('alias').value, title: $('title').value, overwrite: editing !== null || pendingOverwrite };
    api('POST', '/names', body).then(function (r) {
      if (r.status === 200 || r.status === 201) {
        var was = r.body.replaced && r.body.replaced.url !== r.body.name.url ? ' It used to open ' + r.body.replaced.url + '.' : '';
        var text = (r.status === 201 ? 'Created ' : 'Updated ') + r.body.name.shortLink + '.' + was;
        resetForm(); say('msg', text, 'good'); loadNames();
      } else if (r.status === 409) { pendingOverwrite = true; $('save').textContent = 'Replace it'; $('cancel').hidden = false; say('msg', r.body.error, 'bad'); }
      else say('msg', r.body.error || 'Could not save.', 'bad');
    }).catch(function () { say('msg', 'Could not reach the service.', 'bad'); });
  };
  ['url', 'alias', 'title'].forEach(function (id) {
    $(id).addEventListener('input', function () { if (pendingOverwrite && editing === null) { pendingOverwrite = false; $('save').textContent = 'Create link'; $('cancel').hidden = true; } });
    $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') $('save').click(); });
  });

  preview();
  if (token) load(); else view(inviteCode() ? 'join' : 'signin');
})();
</script>
</body>
</html>`;
