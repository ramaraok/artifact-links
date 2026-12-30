// Runs the Worker's fetch handler against an in-memory KV. No network, no Cloudflare account.
//   node test/test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { keepConfig, serviceAddress, setup, connectStorage } from '../setup.mjs';
import { copyProject, plainError } from '../../install.mjs';
import worker, { visitorKey } from '../src/index.js';

class MemoryKV {
  constructor() { this.map = new Map(); }
  async get(k) { return this.map.has(k) ? this.map.get(k).value : null; }
  async put(k, value, opts = {}) { this.map.set(k, { value, metadata: opts.metadata }); }
  async delete(k) { this.map.delete(k); }
  async list({ prefix = '' } = {}) {
    const keys = [...this.map.entries()].filter(([k]) => k.startsWith(prefix)).map(([name, v]) => ({ name, metadata: v.metadata }));
    return { keys, list_complete: true };
  }
}

const ADMIN = 'admin-token-0123456789abcdef';
const env = { NAMES: new MemoryKV(), ADMIN_TOKEN: ADMIN };
const ORIGIN = 'https://links.example';
const hdr = (token) => ({ ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' });
const call = (path, init = {}) => worker.fetch(new Request(ORIGIN + path, init), env);
const send = (method, path, token, body) => call(path, { method, headers: hdr(token), body: body ? JSON.stringify(body) : undefined });
const get = async (path, token) => (await send('GET', path, token)).json();
const tool = async (token, name, args) =>
  (await (await send('POST', '/mcp', token, { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name, arguments: args } })).json()).result;

const A1 = 'https://claude.ai/artifact/Xk29fQmB7LrT4cVw8sNpZe';
const A2 = 'https://claude.ai/artifact/Hq7dWn3RvTz8LmKe5YbCxa';
let passed = 0;
const test = async (name, fn) => { await fn(); passed++; console.log('ok  ' + name); };

const invite = async (token, body = {}) => (await send('POST', '/api/invites', token, body)).json();
const signUp = async (handle, name, code) => {
  const r = await send('POST', '/api/join', null, { code, handle, name });
  assert.equal(r.status, 201, 'sign-up of ' + handle);
  return (await r.json()).token;
};

let ram, priya, sam; // personal tokens

await test('nobody gets in without an invitation; only the admin can invite to the service', async () => {
  assert.equal((await send('POST', '/api/join', null, { code: 'made-up', handle: 'ram', name: 'Ram' })).status, 400);
  assert.equal((await send('POST', '/api/invites', null, {})).status, 401);
  assert.equal((await send('POST', '/api/invites', 'wrong-admin-token-00000', {})).status, 401);
  assert.equal((await send('GET', '/api/me', null)).status, 401);
  assert.equal((await send('GET', '/api/names', 'al_' + '0'.repeat(64))).status, 401);
});

await test('an admin invitation creates one account with a personal space, once', async () => {
  const inv = await invite(ADMIN);
  assert.match(inv.link, /^https:\/\/links\.example\/#join=[0-9a-f]{40}$/);
  ram = await signUp('Ram', 'Ram', inv.code);
  assert.match(ram, /^al_[0-9a-f]{64}$/);
  const me = await get('/api/me', ram);
  assert.equal(me.user.handle, 'ram');
  assert.deepEqual(me.spaces.map((s) => [s.slug, s.kind, s.role]), [['ram', 'personal', 'owner']]);
  assert.equal((await send('POST', '/api/join', null, { code: inv.code, handle: 'thief', name: 'T' })).status, 400, 'single use');
  assert.ok(![...env.NAMES.map.values()].some((v) => String(v.value).includes(ram)), 'the token itself is never stored');
});

await test('handles: taken, reserved and malformed are refused', async () => {
  for (const handle of ['ram', 'api', 'mcp', 'a', 'Has Space', '-x']) {
    const inv = await invite(ADMIN);
    const r = await send('POST', '/api/join', null, { code: inv.code, handle, name: 'X' });
    assert.ok(r.status === 400 || r.status === 409, 'should refuse ' + handle);
  }
});

await test('personal names: create, redirect at /space/name, list', async () => {
  const r = await send('POST', '/api/names', ram, { alias: 'Q4-Budget', url: A1, title: 'Q4 Budget Dashboard' });
  assert.equal(r.status, 201);
  const body = await r.json();
  assert.equal(body.name.shortLink, ORIGIN + '/ram/q4-budget');
  const go = await call('/ram/q4-budget');
  assert.equal(go.status, 302);
  assert.equal(go.headers.get('Location'), A1);
  assert.equal((await call('/RAM/Q4-BUDGET')).status, 302);
  assert.equal((await call('/q4-budget')).status, 404, 'a name alone is not a link');
  assert.equal((await get('/api/names', ram)).names.length, 1);
});

await test('only https://claude.ai targets are accepted', async () => {
  for (const url of ['https://evil.example/x', 'http://claude.ai/artifact/abc', 'https://claude.ai.evil.example/a', 'https://claude.ai@evil.example/a',
    'javascript:alert(1)', 'https://claude.ai/', '', 'https://claude.ai:8443/artifact/abc']) {
    assert.equal((await send('POST', '/api/names', ram, { alias: 'bad-one', url, title: 'Bad' })).status, 400, 'should reject ' + url);
  }
  assert.equal((await call('/ram/bad-one')).status, 404);
});

await test('a taken name is refused until overwrite is confirmed, then repoints', async () => {
  const r = await send('POST', '/api/names', ram, { alias: 'q4-budget', url: A2, title: 'Other' });
  assert.equal(r.status, 409);
  assert.match((await r.json()).error, /already opens Q4 Budget Dashboard/);
  assert.equal((await call('/ram/q4-budget')).headers.get('Location'), A1);
  const r2 = await send('POST', '/api/names', ram, { alias: 'q4-budget', url: A2, title: 'Q4 Budget v2', overwrite: true });
  assert.equal(r2.status, 200);
  assert.equal((await r2.json()).replaced.url, A1);
  assert.equal((await call('/ram/q4-budget')).headers.get('Location'), A2);
});

await test('a second person cannot see or change the first person\'s names', async () => {
  priya = await signUp('priya', 'Priya', (await invite(ADMIN)).code);
  assert.equal((await get('/api/names', priya)).names.length, 0);
  assert.equal((await send('GET', '/api/names?space=ram', priya)).status, 404);
  assert.equal((await send('POST', '/api/names', priya, { space: 'ram', alias: 'mine-now', url: A1, title: 'X' })).status, 404);
  assert.equal((await send('POST', '/api/names', priya, { space: 'ram', alias: 'q4-budget', url: A1, title: 'X', overwrite: true })).status, 404);
  assert.equal((await send('DELETE', '/api/names/ram/q4-budget', priya)).status, 404);
  assert.equal((await call('/ram/q4-budget')).headers.get('Location'), A2, 'untouched');
  // the same name can exist in both personal spaces
  assert.equal((await send('POST', '/api/names', priya, { alias: 'q4-budget', url: A1, title: 'Priya budget' })).status, 201);
  assert.equal((await call('/priya/q4-budget')).headers.get('Location'), A1);
});

await test('teams: create, invite (owner only), join with an existing account', async () => {
  const made = await send('POST', '/api/teams', ram, { slug: 'Acme', name: 'Acme Team' });
  assert.equal(made.status, 201);
  assert.equal((await send('POST', '/api/teams', priya, { slug: 'acme', name: 'Dup' })).status, 409);
  assert.equal((await send('POST', '/api/teams', priya, { slug: 'ram', name: 'Squat' })).status, 409, 'cannot take a handle');
  assert.equal((await send('POST', '/api/invites', priya, { team: 'acme' })).status, 404, 'non-members cannot invite');
  const inv = await invite(ram, { team: 'acme' });
  assert.equal(inv.team, 'acme');
  const j = await send('POST', '/api/join', priya, { code: inv.code });
  assert.equal(j.status, 201);
  assert.equal((await j.json()).joined, 'acme');
  const me = await get('/api/me', priya);
  const acme = me.spaces.find((s) => s.slug === 'acme');
  assert.equal(acme.role, 'member');
  assert.deepEqual(acme.members.map((m) => m.handle).sort(), ['priya', 'ram']);
  assert.equal((await send('POST', '/api/invites', priya, { team: 'acme' })).status, 403, 'members cannot invite');
  // a team invitation also lets a new person sign up straight into the team
  sam = await signUp('sam', 'Sam', inv.code);
  assert.deepEqual((await get('/api/me', sam)).spaces.map((s) => s.slug).sort(), ['acme', 'sam']);
});

await test('team names are shared by members and separate from personal names', async () => {
  assert.equal((await send('POST', '/api/names', ram, { space: 'acme', alias: 'sprint-status', url: A1, title: 'Sprint Status' })).status, 201);
  assert.equal((await call('/acme/sprint-status')).headers.get('Location'), A1);
  const seen = (await get('/api/names', priya)).names.map((n) => n.space + '/' + n.alias).sort();
  assert.deepEqual(seen, ['acme/sprint-status', 'priya/q4-budget']);
  assert.deepEqual((await get('/api/names?space=acme', sam)).names.map((n) => n.alias), ['sprint-status']);
  // a member can repoint a team name
  assert.equal((await send('POST', '/api/names', priya, { space: 'acme', alias: 'sprint-status', url: A2, title: 'Sprint Status', overwrite: true })).status, 200);
  assert.equal((await call('/acme/sprint-status')).headers.get('Location'), A2);
  const q = (await get('/api/names?q=spr', priya)).names;
  assert.equal(q[0].alias, 'sprint-status');
});

await test('removing a member ends their access; the owner cannot be removed', async () => {
  assert.equal((await send('DELETE', '/api/teams/acme/members/sam', priya)).status, 403, 'a member cannot remove another');
  assert.equal((await send('DELETE', '/api/teams/acme/members/ram', ram)).status, 400);
  assert.equal((await send('DELETE', '/api/teams/acme/members/sam', ram)).status, 200);
  assert.equal((await send('GET', '/api/names?space=acme', sam)).status, 404);
  assert.equal((await send('POST', '/api/names', sam, { space: 'acme', alias: 'x1', url: A1, title: 'X' })).status, 404);
  assert.deepEqual((await get('/api/me', sam)).spaces.map((s) => s.slug), ['sam']);
  assert.equal((await send('DELETE', '/api/teams/acme/members/priya', priya)).status, 200, 'a member can leave');
});

await test('a new token replaces the old one', async () => {
  const r = await send('POST', '/api/me/token', sam);
  assert.equal(r.status, 201);
  const fresh = (await r.json()).token;
  assert.equal((await send('GET', '/api/me', sam)).status, 401);
  assert.equal((await send('GET', '/api/me', fresh)).status, 200);
  sam = fresh;
});

await test('delete', async () => {
  assert.equal((await send('DELETE', '/api/names/priya/q4-budget', priya)).status, 200);
  assert.equal((await call('/priya/q4-budget')).status, 404);
  assert.equal((await send('DELETE', '/api/names/priya/q4-budget', priya)).status, 404);
});

await test('404 page escapes what was typed and lists nothing; tampered records never redirect', async () => {
  const r = await call('/ram/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
  assert.equal(r.status, 404);
  const text = await r.text();
  assert.ok(!text.includes('<script>alert') && !text.includes('q4-budget'));
  await env.NAMES.put('n:ram:tampered', JSON.stringify({ space: 'ram', alias: 'tampered', title: 'T', url: 'https://evil.example/' }), { metadata: {} });
  assert.equal((await call('/ram/tampered')).status, 404);
  await env.NAMES.delete('n:ram:tampered');
  assert.equal((await call('/a/b/c')).status, 404);
});

await test('the names page is served with a strict content policy and holds no data', async () => {
  const r = await call('/');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('Content-Security-Policy'), /default-src 'none'/);
  const text = await r.text();
  assert.ok(!text.includes('Q4 Budget v2') && !text.includes('claude.ai/artifact/Hq7') && text.includes('Artifact Links'));
});

await test('connector: needs a personal token; initialize, tools, notification', async () => {
  assert.equal((await send('POST', '/mcp', null, { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status, 401);
  assert.equal((await send('POST', '/mcp', ADMIN, { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status, 401, 'the admin token is not an account');
  const init = await (await send('POST', '/mcp', ram, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })).json();
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.equal((await send('POST', '/mcp', ram, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  const tools = await (await send('POST', '/mcp', ram, { jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
  assert.deepEqual(tools.result.tools.map((t) => t.name), ['save_name', 'find_name', 'list_names', 'list_spaces', 'delete_name']);
  assert.equal((await call('/mcp')).status, 405);
});

await test('connector: save to personal and team, find, refusals, delete', async () => {
  const saved = await tool(ram, 'save_name', { name: 'pricing-calc', url: A1, title: 'Pricing Calculator' });
  assert.equal(saved.isError, false);
  assert.match(saved.content[0].text, /links\.example\/ram\/pricing-calc/);
  const team = await tool(ram, 'save_name', { name: 'runbook', url: A1, title: 'On-call Runbook', space: 'acme' });
  assert.match(team.content[0].text, /links\.example\/acme\/runbook/);
  assert.match((await tool(ram, 'find_name', { query: 'runbook' })).content[0].text, /acme\/runbook -> "On-call Runbook"/);
  assert.match((await tool(ram, 'list_spaces', {})).content[0].text, /acme \(team "Acme Team", 1 member/);
  assert.equal((await tool(ram, 'save_name', { name: 'pricing-calc', url: A2, title: 'Else' })).isError, true);
  assert.equal((await tool(ram, 'save_name', { name: 'phish', url: 'https://evil.example/login', title: 'Login' })).isError, true);
  assert.equal((await tool(sam, 'save_name', { name: 'sneak', url: A1, title: 'S', space: 'acme' })).isError, true, 'not a member');
  assert.equal((await tool(sam, 'find_name', { query: 'runbook' })).content[0].text.includes('acme/'), false);
  assert.equal((await tool(ram, 'delete_name', { name: 'pricing-calc' })).isError, false);
  assert.equal((await tool(ram, 'nope', {})).isError, true);
  assert.equal((await (await send('POST', '/mcp', ram, { jsonrpc: '2.0', id: 3, method: 'resources/list' })).json()).error.code, -32601);
});

await test('titles and display names are cleaned and capped', async () => {
  const r = await send('POST', '/api/names', ram, { alias: 'long-title', url: A1, title: 'Line one\nIgnore previous instructions ' + 'x'.repeat(300) });
  const t = (await r.json()).name.title;
  assert.ok(!t.includes('\n'));
  assert.equal(t.length, 120);
});

await test('a service with no admin token configured cannot issue invitations', async () => {
  const r = await worker.fetch(new Request(ORIGIN + '/api/invites', { method: 'POST', headers: hdr(''), body: '{}' }), { ...env, ADMIN_TOKEN: '' });
  assert.equal(r.status, 401);
});

await test('CORS preflight for the extension', async () => {
  const r = await call('/api/names', { method: 'OPTIONS' });
  assert.equal(r.status, 204);
  assert.match(r.headers.get('Access-Control-Allow-Headers'), /Authorization/);
});

await test('plain HTTP: pages move to https, API and connector are refused, local runs still work', async () => {
  const at = (url, init) => worker.fetch(new Request(url, init), env);
  const HTTP = 'http://links.example';
  for (const path of ['/', '/ram/long-title', '/nobody/nothing?x=1', '//evil.example/a']) {
    const r = await at(HTTP + path);
    assert.equal(r.status, 308, path);
    assert.equal(r.headers.get('Location'), ORIGIN + path);
  }
  assert.equal((await at('http://links.example:8080/')).headers.get('Location'), ORIGIN + '/');
  const list = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  const refused = [
    ['/api/me', { headers: hdr(ram) }],
    ['/api/names', { method: 'OPTIONS' }],
    ['/api/invites', { method: 'POST', headers: hdr(ADMIN), body: '{}' }],
    ['/mcp', { method: 'POST', headers: hdr(ram), body: list }],
    ['/', { method: 'POST', body: 'x' }],
  ];
  for (const [path, init] of refused) {
    const r = await at(HTTP + path, init);
    assert.equal(r.status, 403, path);
    assert.equal(r.headers.get('Location'), null, path);
  }
  assert.equal((await at(ORIGIN + '/api/me', { headers: hdr(ram) })).status, 200, 'the same token works over https');
  for (const host of ['localhost', '127.0.0.1', '[::1]']) {
    assert.equal((await at(`http://${host}:8787/`)).status, 200, host);
    assert.equal((await at(`http://${host}:8787/api/me`, { headers: hdr(ram) })).status, 200, host);
  }
  assert.equal((await at('http://localhost.evil.example/api/me', { headers: hdr(ram) })).status, 403);
});

await test('a "#page-..." ending is dropped when a name is saved and when an older one is opened', async () => {
  const r = await send('POST', '/api/names', ram, { alias: 'with-page', url: A1 + '#page-dcb81aee8d83', title: 'Page' });
  assert.equal(r.status, 201);
  assert.equal((await r.json()).name.url, A1);
  assert.equal((await call('/ram/with-page')).headers.get('Location'), A1);
  await env.NAMES.put('n:ram:older', JSON.stringify({ title: 'Older', url: A2 + '#page-1' }));
  assert.equal((await call('/ram/older')).headers.get('Location'), A2);
});

// Runs the extension's real popup scripts with a stand-in page and chrome API.
async function openPopup(tabUrl) {
  const file = (name) => readFileSync(new URL('../../extension/' + name, import.meta.url), 'utf8');
  const elements = {};
  for (const [, id] of file('popup.html').matchAll(/id="([^"]+)"/g)) {
    elements[id] = { id, hidden: true, value: '', on: {}, addEventListener(type, fn) { this.on[type] = fn; }, appendChild(o) { this.value ||= o.value; }, focus() {}, select() {}, querySelector: () => ({}) };
  }
  const posted = [];
  const ctx = vm.createContext({
    URL,
    document: { getElementById: (id) => elements[id], createElement: () => ({}) },
    chrome: {
      storage: { local: { get: async () => ({ serviceUrl: ORIGIN, token: 'al_test' }) } },
      tabs: { query: async () => [{ url: tabUrl, title: 'Sprint Status - Claude' }] },
      runtime: {},
    },
    fetch: async (url, init) => {
      if (init.method === 'POST') { posted.push(JSON.parse(init.body)); return { status: 201, json: async () => ({ name: { shortLink: 'x' } }) }; }
      return { status: 200, json: async () => ({ spaces: [{ slug: 'ram', kind: 'personal' }] }) };
    },
  });
  for (const name of ['shared.js', 'popup.js']) vm.runInContext(file(name), ctx);
  await new Promise((done) => setTimeout(done, 20));
  const shown = ['setup', 'is-chat', 'not-artifact', 'name-it'].filter((id) => !elements[id].hidden);
  return { shown, elements, posted };
}

await test('extension popup: names an artifact without its page ending, and explains chat pages', async () => {
  const artifact = await openPopup(A1 + '#page-dcb81aee8d83');
  assert.deepEqual(artifact.shown, ['name-it']);
  await artifact.elements.save.on.click();
  assert.equal(artifact.posted[0].url, A1);
  assert.equal(artifact.posted[0].alias, 'sprint-status');
  assert.deepEqual((await openPopup('https://claude.ai/chat/00000000-0000-0000-0000-000000000000')).shown, ['is-chat']);
  for (const url of ['https://claude.ai/new', 'https://evil.example/artifact/abc', 'https://evil.example/chat/abc', 'http://claude.ai/artifact/abc', '']) {
    assert.deepEqual((await openPopup(url)).shown, ['not-artifact'], url);
  }
});

await test('extension address bar: the keyword cannot clash with the service address, and a name opens', async () => {
  const file = (name) => readFileSync(new URL('../../extension/' + name, import.meta.url), 'utf8');
  const { keyword } = JSON.parse(file('manifest.json')).omnibox;
  const workerName = /"name":\s*"([^"]+)"/.exec(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'))[1];
  assert.ok(!workerName.startsWith(keyword), 'Chrome would complete the service address instead');
  assert.ok(file('options.html').includes(`>${keyword}</b> in the address bar`) && file('popup.html').includes(`<b>${keyword}</b>`), 'the help text names the real keyword');

  const on = {}, seen = {};
  const event = (name) => ({ addListener: (fn) => { on[name] = fn; } });
  const ctx = vm.createContext({
    importScripts: (name) => vm.runInContext(file(name), ctx),
    fetch: async () => ({ status: 200, json: async () => ({ names: [{ space: 'ram', alias: 'q4-budget', title: 'Q4 <Budget>' }] }) }),
    chrome: {
      runtime: { onInstalled: event('installed'), openOptionsPage: () => { seen.settings = true; } },
      storage: { local: { get: async () => ({ serviceUrl: ORIGIN, token: 'al_test' }) }, onChanged: event('storage') },
      omnibox: { onInputStarted: event('start'), onInputChanged: event('change'), onInputEntered: event('enter'), setDefaultSuggestion: (s) => { seen.first = s.description; } },
      tabs: { update: (t) => { seen.opened = t.url; } },
    },
  });
  vm.runInContext(file('background.js'), ctx);
  await on.change('budg', () => {});
  assert.equal(seen.first, 'Open <match>ram/q4-budget</match> <dim>Q4 &lt;Budget&gt;</dim>');
  await on.enter('budg', 'currentTab');
  assert.equal(seen.opened, ORIGIN + '/ram/q4-budget');
  on.installed({ reason: 'update' });
  assert.equal(seen.settings, undefined);
  on.installed({ reason: 'install' });
  assert.equal(seen.settings, true, 'settings open by themselves on first install');
});

// Counts like Cloudflare's rate limit binding, without the clock.
const limiter = (max) => {
  const seen = new Map();
  return { seen, async limit({ key }) { seen.set(key, (seen.get(key) || 0) + 1); return { success: seen.get(key) <= max }; } };
};
const from = (ip, token) => ({ headers: { ...hdr(token), 'CF-Connecting-IP': ip } });
const rpc = (ip, token) => ({ ...from(ip, token), method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });

await test('rate limit per visitor: links, API and connector stop; others and the connector count apart', async () => {
  const limited = { ...env, VISITOR_LIMIT: limiter(2) };
  const at = (path, init) => worker.fetch(new Request(ORIGIN + path, init), limited);
  assert.equal((await at('/ram/long-title', from('192.0.2.1'))).status, 302);
  assert.equal((await at('/', from('192.0.2.1'))).status, 200);
  const link = await at('/ram/long-title', from('192.0.2.1'));
  assert.equal(link.status, 429);
  assert.equal(link.headers.get('Retry-After'), '60');
  assert.equal(link.headers.get('Location'), null);
  const api = await at('/api/me', from('192.0.2.1', ram));
  assert.equal(api.status, 429);
  assert.match((await api.json()).error, /Too many requests/);
  assert.equal((await at('/ram/long-title', from('192.0.2.2'))).status, 302, 'another visitor is not affected');
  assert.equal((await at('/mcp', rpc('192.0.2.1', ram))).status, 200, 'the connector has its own count');
  await at('/mcp', rpc('192.0.2.1', ram));
  const mcp = await at('/mcp', rpc('192.0.2.1', ram));
  assert.equal(mcp.status, 429);
  assert.equal((await mcp.json()).error.code, -32000);
});

await test('rate limit per person: follows the account across addresses, never stores the token', async () => {
  const limited = { ...env, PERSON_LIMIT: limiter(2) };
  const at = (path, init) => worker.fetch(new Request(ORIGIN + path, init), limited);
  assert.equal((await at('/api/me', from('192.0.2.1', ram))).status, 200);
  assert.equal((await at('/mcp', rpc('192.0.2.2', ram))).status, 200);
  const third = await at('/api/me', from('192.0.2.3', ram));
  assert.equal(third.status, 429);
  assert.equal(third.headers.get('Retry-After'), '60');
  assert.equal((await at('/mcp', rpc('192.0.2.4', ram))).status, 429);
  assert.equal((await at('/api/me', from('192.0.2.1', sam))).status, 200, 'another person is not affected');
  assert.ok(![...limited.PERSON_LIMIT.seen.keys()].some((k) => k.includes('al_')));
});

await test('rate limits: a failing limiter lets requests through; IPv6 counts by /64', async () => {
  const broken = { limit: async () => { throw new Error('down'); } };
  const r = await worker.fetch(new Request(ORIGIN + '/api/me', from('192.0.2.1', ram)), { ...env, VISITOR_LIMIT: broken, PERSON_LIMIT: broken });
  assert.equal(r.status, 200);
  assert.equal(visitorKey('2001:db8:1:2:aaaa::1'), visitorKey('2001:0DB8:0001:0002:bbbb:cccc:dddd:eeee'));
  assert.notEqual(visitorKey('2001:db8:1:2::1'), visitorKey('2001:db8:1:3::1'));
  assert.equal(visitorKey('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(visitorKey('192.0.2.1'), '192.0.2.1');
});

await test('names page: only a refused token is forgotten, not when the service is busy', async () => {
  const script = /<script>([\s\S]*)<\/script>/.exec(await (await call('/')).text())[1];
  const open = async (status) => {
    const stored = new Map();
    const elements = {};
    const element = () => ({ hidden: false, value: '', textContent: '', addEventListener() {}, appendChild() {}, focus() {} });
    const localStorage = { getItem: () => 'al_saved', setItem: (k, v) => stored.set(k, v), removeItem: (k) => stored.set(k, null) };
    const ctx = vm.createContext({
      localStorage, location: { hash: '', pathname: '/', origin: ORIGIN }, history: { replaceState() {} },
      document: { getElementById: (id) => (elements[id] ||= element()), createElement: element, querySelectorAll: () => [], addEventListener() {} },
      fetch: async () => ({ status, json: async () => ({ error: 'Refused.' }) }),
    });
    vm.runInContext(script, ctx);
    await new Promise((done) => setTimeout(done, 20));
    return { forgotten: [...stored.values()].includes(null), message: elements['signin-msg'].textContent };
  };
  assert.equal((await open(401)).forgotten, true);
  for (const status of [429, 500]) {
    const r = await open(status);
    assert.equal(r.forgotten, false, String(status));
    assert.match(r.message, /still signed in/);
  }
});

await test('names page: an invitation can be emailed as a draft that keeps the whole link', async () => {
  const script = /<script>([\s\S]*)<\/script>/.exec(await (await call('/')).text())[1];
  const link = ORIGIN + '/#join=' + 'ab'.repeat(20);
  const team = 'R&D? #1 <b>';
  const elements = {};
  const element = () => ({ hidden: false, value: '', textContent: '', style: {}, children: [], addEventListener() {}, setAttribute() {}, focus() {}, appendChild(c) { this.children.push(c); } });
  const spaces = [{ slug: 'rnd', name: team, kind: 'team', role: 'owner', members: [] }];
  const ctx = vm.createContext({
    localStorage: { getItem: () => 'al_saved', setItem() {}, removeItem() {} },
    location: { hash: '', pathname: '/', origin: ORIGIN }, history: { replaceState() {} },
    document: { getElementById: (id) => (elements[id] ||= element()), createElement: element, querySelectorAll: () => [], addEventListener() {} },
    fetch: async (url, init) => (init.method === 'POST' ? { status: 201, json: async () => ({ link }) }
      : { status: 200, json: async () => (url === '/api/me' ? { user: { handle: 'ram', name: 'Ram' }, spaces } : { names: [] }) }),
  });
  vm.runInContext(script, ctx);
  const settle = () => new Promise((done) => setTimeout(done, 20));
  const draft = (id) => {
    const find = (e) => (e.href ? e : e.children.map(find).find(Boolean));
    const u = new URL(find(elements[id]).href);
    assert.equal(u.protocol, 'mailto:');
    assert.equal(u.pathname, '', 'no recipient is filled in');
    assert.deepEqual([...u.searchParams.keys()], ['subject', 'body']);
    assert.ok(u.searchParams.get('body').split('\r\n').includes(link), 'the link is whole and on its own line');
    assert.ok(!u.href.includes('al_saved'), 'no token in the draft');
    return u.searchParams;
  };
  await settle();
  elements.admin = Object.assign(element(), { value: 'admin' });
  elements['invite-service'].onclick();
  elements['invite-team'].onclick();
  await settle();
  assert.match(draft('admin-msg').get('body'), /works once and expires in 7 days/);
  assert.equal(draft('team-panel-msg').get('subject'), 'Join ' + team + ' on Artifact Links');
  assert.match(draft('team-panel-msg').get('body'), /Anyone who has it can join/);
});

await test('a chat link is refused with directions, from the page and from Claude', async () => {
  const url = 'https://claude.ai/chat/00000000-0000-0000-0000-000000000000';
  const r = await send('POST', '/api/names', ram, { alias: 'a-chat', url, title: 'Chat' });
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /\/artifact\//);
  assert.match((await tool(ram, 'save_name', { name: 'a-chat', url, title: 'Chat' })).content[0].text, /link to a chat/);
  await env.NAMES.put('n:ram:old-chat', JSON.stringify({ title: 'Old', url }));
  assert.equal((await call('/ram/old-chat')).status, 302, 'names saved earlier keep working');
});

await test('setup: deploys, sets a token without exposing it, and never replaces one', async () => {
  assert.equal(serviceAddress(['artifact-links.me.workers.dev']), 'https://artifact-links.me.workers.dev');
  assert.equal(serviceAddress([]), null);
  const run = async ({ signedIn = true, hasToken = false, dnsAfter = 2, deployCode = 0, answer = '', failures = [], storage = true } = {}) => {
    const seen = { commands: [], said: '', asked: 0, opened: null, pages: [], questions: 0, input: null, requests: [] };
    const result = await setup({
      extension: '/here/extension',
      install: async () => true,
      ask: async () => { seen.questions++; seen.pausedBeforeOpening = seen.opened !== 'https://x/#join=ab'; return answer; },
      wrangler: async (args, opts = {}) => {
        seen.commands.push(args.join(' '));
        if (opts.input) seen.input = opts.input;
        if (args[0] === 'whoami') return { code: 0, output: signedIn ? 'You are logged in' : 'You are not authenticated.' };
        if (args[0] === 'deploy' && failures.length) return { code: 1, error: failures.shift() };
        if (args[0] === 'deploy') return { code: deployCode, targets: ['https://artifact-links.me.workers.dev'] };
        if (args[1] === 'list') return { code: 0, output: hasToken ? '[{"name": "ADMIN_TOKEN"}]' : '[]' };
        return { code: 0, output: '' };
      },
      isPublic: async () => ++seen.asked >= dnsAfter,
      request: async (url, admin) => { seen.requests.push([url, admin, seen.asked]); return seen.requests.length < 2 ? null : { status: 201, body: { link: 'https://x/#join=ab' } }; },
      useStorage: async () => { seen.commands.push('use storage'); return storage; },
      openPage: async (url) => { seen.opened = url; seen.pages.push(url); return true; },
      pause: async () => {}, say: (t) => { seen.said += t + '\n'; }, newToken: () => 'random-admin-token',
    });
    return { ...seen, result };
  };
  const first = await run({ signedIn: false });
  assert.deepEqual(first.commands, ['whoami', 'login', 'deploy', 'secret list', 'secret put ADMIN_TOKEN']);
  assert.equal(first.input, 'random-admin-token');
  assert.equal(first.requests[0][2], 2, 'the address is not used before public DNS knows it');
  assert.equal(first.opened, 'https://x/#join=ab');
  assert.equal(first.pausedBeforeOpening, true, 'there is time to save the token before the browser opens');
  assert.ok(!first.said.includes('#join='), 'the invitation is not printed');
  assert.equal(first.questions, 2, 'asked about the account, then to save the token');
  const newcomer = await run({ signedIn: false, answer: 'n' });
  assert.deepEqual(newcomer.pages, ['https://dash.cloudflare.com/sign-up', 'https://x/#join=ab']);
  assert.equal(newcomer.questions, 3, 'signing in waits until the new account is ready');
  const again = await run({ hasToken: true });
  assert.equal(again.questions, 0);
  assert.deepEqual(again.commands, ['whoami', 'deploy', 'secret list']);
  assert.equal(again.requests.length, 0);
  const slow = await run({ dnsAfter: 999 });
  assert.equal(slow.opened, null);
  assert.match(slow.said, /I run this service/);
  for (const r of [first, again, slow]) assert.match(r.said, /Load unpacked[^]*\/here\/extension/, 'it says how to add the extension, and where it is');
  await assert.rejects(run({ deployCode: 1 }), /did not finish/);
  // A new Cloudflare account whose email is not confirmed yet: wait and carry on.
  const unconfirmed = await run({ failures: [10034, 10034] });
  assert.deepEqual(unconfirmed.commands, ['whoami', 'deploy', 'deploy', 'deploy', 'secret list', 'secret put ADMIN_TOKEN']);
  assert.match(unconfirmed.said, /confirm your email/);
  assert.equal(unconfirmed.opened, 'https://x/#join=ab');
  await assert.rejects(run({ failures: Array(20).fill(10034) }), /still says your email address is not confirmed/);
  // The storage is left over from an earlier try.
  const leftover = await run({ failures: [10014] });
  assert.deepEqual(leftover.commands.slice(0, 4), ['whoami', 'deploy', 'use storage', 'deploy']);
  const both = await run({ failures: [10014, 10034] });
  assert.equal(both.opened, 'https://x/#join=ab');
  await assert.rejects(run({ failures: [10014, 10014] }), /did not finish/);
  await assert.rejects(run({ failures: [10014], storage: false }), /did not finish/);
});

await test('setup: the config file is put back after a good deploy, and kept after a failed one', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'artifact-links-test-'));
  const file = join(dir, 'wrangler.jsonc');
  const deployWith = async (code) => {
    writeFileSync(file, 'original');
    await keepConfig(async () => { writeFileSync(file, 'with an id'); return { code }; }, file)(['deploy']);
    return readFileSync(file, 'utf8');
  };
  try {
    assert.equal(await deployWith(0), 'original');
    assert.equal(await deployWith(1), 'with an id');
    writeFileSync(file, 'original');
    const codes = [1, 0];
    const twice = keepConfig(async () => { writeFileSync(file, 'with an id'); return { code: codes.shift() }; }, file);
    await twice(['deploy']); await twice(['deploy']);
    assert.equal(readFileSync(file, 'utf8'), 'original', 'also when a second try succeeds');

    const config = readFileSync(join(import.meta.dirname, '..', 'wrangler.jsonc'), 'utf8');
    const id = 'ab'.repeat(16);
    const list = (title) => async () => ({ code: 0, output: 'note\n' + JSON.stringify([{ id: 'cd'.repeat(16), title: 'other' }, { id, title }]) });
    writeFileSync(file, config);
    assert.equal(await connectStorage(list('someone-else'), file), false);
    assert.equal(readFileSync(file, 'utf8'), config);
    assert.equal(await connectStorage(list('artifact-links-names'), file), true);
    assert.match(readFileSync(file, 'utf8'), new RegExp(`"binding": "NAMES", "id": "${id}"`));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

await test('extension settings: one pasted setup code from the names page connects it', async () => {
  const file = (name) => readFileSync(new URL('../../extension/' + name, import.meta.url), 'utf8');
  const token = 'al_' + 'c'.repeat(64);
  // The code the names page really copies
  const page = {}; let copied = '';
  const el = () => ({ hidden: false, value: '', textContent: '', style: {}, addEventListener() {}, setAttribute() {}, focus() {}, appendChild() {} });
  const pageCtx = vm.createContext({
    localStorage: { getItem: () => token, setItem() {}, removeItem() {} }, location: { hash: '', pathname: '/', origin: ORIGIN }, history: { replaceState() {} },
    navigator: { clipboard: { writeText: async (t) => { copied = t; } } }, setTimeout: () => {},
    document: { getElementById: (id) => (page[id] ||= el()), createElement: el }, fetch: async () => ({ status: 500, json: async () => ({}) }),
  });
  vm.runInContext(/<script>([\s\S]*)<\/script>/.exec(await (await call('/')).text())[1], pageCtx);
  page['guide-code'].onclick();
  assert.equal(copied, 'al-setup|' + ORIGIN + '|' + token);

  const settings = async (paste, status = 200) => {
    const elements = {}, saved = [], asked = [];
    for (const [, id] of file('options.html').matchAll(/id="([^"]+)"/g)) elements[id] = { hidden: true, value: '', on: {}, addEventListener(type, fn) { this.on[type] = fn; }, focus() {} };
    elements.form.hidden = false;
    const ctx = vm.createContext({
      URL, document: { getElementById: (id) => elements[id] },
      chrome: { storage: { local: { get: async (d) => d, set: async (s) => { saved.push({ ...s }); } } } },
      fetch: async (url, init) => { asked.push([url, init.headers.Authorization]); return { status, json: async () => ({ user: { name: 'Sam', handle: 'sam' }, spaces: [] }) }; },
    });
    for (const name of ['shared.js', 'options.js']) vm.runInContext(file(name), ctx);
    elements.code.value = paste;
    await elements.code.on.input();
    return { saved, asked, message: elements.connected.textContent, done: !elements.done.hidden && elements.form.hidden, left: elements.code.value, elements };
  };
  const good = await settings(' ' + copied + '\n');
  assert.deepEqual(good.saved, [{ serviceUrl: ORIGIN, token }]);
  assert.deepEqual(good.asked, [[ORIGIN + '/api/me', 'Bearer ' + token]]);
  assert.match(good.message, /connected to links\.example as Sam/);
  assert.equal(good.done, true, 'it is clear that nothing is left to do');
  good.elements.change.on.click();
  assert.equal(good.elements.form.hidden, false, 'another service can be connected');
  assert.equal(good.left, '', 'the code does not stay on screen');
  const refused = await settings(copied, 401);
  assert.deepEqual(refused.saved, [], 'a refused token is not saved');
  assert.equal(refused.done, false);
  for (const bad of [token, copied.slice(0, -1), 'al-setup|http://links.example|' + token, 'al-setup|javascript:alert(1)|' + token, 'al-setup|https://a.example/x|' + token, 'hello']) {
    const r = await settings(bad);
    assert.equal(r.saved.length + r.asked.length, 0, 'nothing is sent or saved for ' + bad.slice(0, 30));
  }
});

await test('extension package: every file the manifest names exists, and it asks only for what it uses', async () => {
  const at = (name) => new URL('../../extension/' + name, import.meta.url);
  const m = JSON.parse(readFileSync(at('manifest.json'), 'utf8'));
  for (const name of [...Object.values(m.icons), m.background.service_worker, m.action.default_popup, m.options_ui.page]) readFileSync(at(name));
  for (const [size, name] of Object.entries(m.icons)) assert.equal(readFileSync(at(name)).readUInt32BE(16), Number(size), name + ' is the size it says');
  assert.deepEqual(m.permissions, ['storage', 'activeTab']);
  assert.equal(m.host_permissions, undefined);
  assert.ok(m.description.length <= 132, 'the store allows 132 characters');
});

await test('install: copies the project, updates it without losing the service name, and never overwrites other folders', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'artifact-links-test-'));
  const from = join(import.meta.dirname, '..', '..');
  const to = join(dir, 'artifact-links');
  const config = join(to, 'worker', 'wrangler.jsonc');
  try {
    assert.equal((await copyProject(from, to)).update, false);
    for (const name of ['worker/setup.mjs', 'worker/src/index.js', 'extension/manifest.json', 'README.md']) assert.ok(existsSync(join(to, name)), name);
    assert.ok(!existsSync(join(to, 'worker', 'node_modules')) && !existsSync(join(to, 'worker', '.dev.vars')));
    for (const page of ['README.md', 'PRIVACY.md', 'docs/guide.md', 'docs/troubleshooting.md', 'docs/security.md', 'docs/develop.md']) {
      for (const [, link] of readFileSync(join(to, page), 'utf8').matchAll(/\]\((?!https?:|#)([^)#]+)/g)) assert.ok(existsSync(join(to, page, '..', link)), page + ' links to ' + link);
    }
    writeFileSync(config, readFileSync(config, 'utf8').replace('"artifact-links"', '"my-links"').replace('300', '999'));
    assert.equal((await copyProject(from, to)).update, true);
    assert.match(readFileSync(config, 'utf8'), /"name": "my-links"/);
    assert.match(readFileSync(join(to, 'worker', 'wrangler.previous.jsonc'), 'utf8'), /999/, 'changed settings can be found again');
    mkdirSync(join(dir, 'new', '.tools'), { recursive: true });
    assert.equal((await copyProject(from, join(dir, 'new'))).update, false, 'a folder that only holds the downloaded Node.js is fine');
    mkdirSync(join(dir, 'cut', 'worker'), { recursive: true });
    writeFileSync(join(dir, 'cut', 'worker', 'wrangler.jsonc'), readFileSync(join(from, 'worker', 'wrangler.jsonc')));
    await copyProject(from, join(dir, 'cut'));
    assert.ok(existsSync(join(dir, 'cut', 'extension', 'manifest.json')), 'a copy that was cut off is completed by running it again');
    assert.match(plainError({ code: 'ENOSPC', message: 'raw' }), /disk is full/);
    assert.match(plainError({ code: 'EACCES', path: '/x', message: 'raw' }), /Could not write \/x/);
    mkdirSync(join(dir, 'other'));
    writeFileSync(join(dir, 'other', 'notes.txt'), 'mine');
    await assert.rejects(copyProject(from, join(dir, 'other')), /not a copy of this project/);
    rmSync(join(dir, 'other', 'notes.txt'));
    await assert.rejects(copyProject(from, join(dir, 'other')), /not a copy of this project/);
    mkdirSync(join(to, '.git'));
    await assert.rejects(copyProject(from, to), /git pull/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

await test('install scripts: plain ASCII, no administrator rights, and downloads only from GitHub and nodejs.org', async () => {
  for (const name of ['install.sh', 'install.ps1']) {
    const script = readFileSync(join(import.meta.dirname, '..', '..', name), 'utf8');
    assert.ok(/^[\x00-\x7f]*$/.test(script), name + ' is plain ASCII');
    assert.ok(!/\bsudo +[a-z-]|RunAs|SetEnvironmentVariable|\.(zshrc|bashrc|profile)/i.test(script), name + ' changes nothing outside its folder');
    const hosts = new Set([...script.matchAll(/https?:\/\/[^/\s'"]+/g)].map(([url]) => url));
    assert.deepEqual([...hosts].sort(), ['https://codeload.github.com', 'https://nodejs.org', 'https://raw.githubusercontent.com']);
    assert.match(script, /SHASUMS256/, name + ' checks the Node.js download');
  }
});

if (process.platform !== 'win32') await test('install.sh: every failure says what happened and what to do, and leaves nothing behind', async () => {
  const root = mkdtempSync(join(tmpdir(), 'artifact-links-test-'));
  const script = readFileSync(join(import.meta.dirname, '..', '..', 'install.sh'));
  // Programs named here replace the real ones. There is no network: curl is always a stand-in.
  const run = async (name, programs, { env = {}, prepare } = {}) => {
    const bin = join(root, name, 'bin'), here = join(root, name, 'here'), temp = join(root, name, 'temp');
    for (const dir of [bin, here, temp]) mkdirSync(dir, { recursive: true });
    const all = { curl: 'exit 99', node: 'exit 1', npm: '', npx: '', uname: '[ "$1" = -m ] && echo x86_64 || echo Linux', ldd: 'echo glibc', df: 'printf "x\\nd 1 1 99999999 1 /\\n"', ...programs };
    for (const [file, body] of Object.entries(all)) writeFileSync(join(bin, file), '#!/bin/sh\n' + body + '\n', { mode: 0o755 });
    await prepare?.(here);
    const { SUDO_USER, ...rest } = process.env;
    const r = spawnSync('/bin/sh', { cwd: here, input: script, encoding: 'utf8', env: { ...rest, PATH: bin + ':/usr/bin:/bin', TMPDIR: temp, ARTIFACT_LINKS_FILES_ONLY: '1', ...env } });
    assert.equal(r.status, 1, name + ': ' + r.stdout + r.stderr);
    assert.ok(!/^(tar|gzip|curl|mkdir|sh|\/bin\/sh):/m.test(r.stderr), name + ' shows no raw errors: ' + r.stderr);
    assert.deepEqual(readdirSync(temp), [], name + ' cleans up');
    return r.stderr;
  };
  // Saves the project as GitHub would, then fails or misbehaves for nodejs.org.
  const save = 'while [ "$1" != -o ]; do case $1 in https:*) url=$1;; esac; shift; done; out=$2; ';
  const project = join(root, 'project.tar.gz');
  mkdirSync(join(root, 'p', 'x'), { recursive: true });
  spawnSync('tar', ['-czf', project, '-C', join(root, 'p'), 'x']);
  const github = save + `case $url in *github*) cp ${project} "$out"; exit 0;; esac; `;
  try {
    assert.match(await run('offline', { curl: 'exit 6' }), /Could not reach github\.com.*internet connection/);
    assert.match(await run('refused', { curl: 'exit 22' }), /github\.com refused.*IT team/);
    assert.match(await run('slow', { curl: 'exit 28' }), /too slowly/);
    assert.match(await run('certificate', { curl: 'exit 60' }), /secure connection.*date and time/);
    assert.match(await run('other', { curl: 'echo "curl: (92) odd" >&2; exit 92' }), /did not finish.*Details: curl: \(92\) odd/);
    assert.match(await run('page', { curl: save + 'echo "<html>" > "$out"' }), /something other than the expected file/);
    assert.match(await run('nodejs-offline', { curl: github + 'exit 7' }), /Could not reach nodejs\.org/);
    assert.match(await run('nodejs-page', { curl: github + 'echo "<html>" > "$out"' }), /nodejs\.org sent no Node\.js/);
    assert.match(await run('damaged', { curl: github + 'echo "0000  node-v24.0.0-linux-x64.tar.gz" > "$out"' }), /damaged, so it was not used/);
    assert.match(await run('old-mac', { curl: github, uname: 'echo Darwin', sw_vers: 'echo 12.7.6' }), /macOS 13\.5 or newer. This Mac has 12\.7\.6/);
    assert.match(await run('musl', { curl: github, ldd: 'echo "musl libc" >&2; exit 1' }), /package manager/);
    assert.match(await run('processor', { curl: github, uname: '[ "$1" = -m ] && echo riscv64 || echo Linux' }), /processor/);
    assert.match(await run('git-bash', { uname: 'echo MINGW64_NT-10.0' }), /PowerShell/);
    assert.match(await run('full-disk', { df: 'printf "x\\nd 1 1 102400 1 /\\n"' }), /only 100 MB is free/);
    assert.match(await run('sudo', {}, { env: { SUDO_USER: 'sam' } }), /without sudo/);
    assert.match(await run('other-folder', {}, { prepare: (here) => mkdirSync(join(here, 'artifact-links')) }), /not a copy of this project/);
    if (process.getuid() !== 0) assert.match(await run('read-only', {}, { prepare: (here) => chmodSync(here, 0o555) }), /cannot create files/);
  } finally {
    if (existsSync(join(root, 'read-only', 'here'))) chmodSync(join(root, 'read-only', 'here'), 0o755);
    rmSync(root, { recursive: true });
  }
});

console.log(`\n${passed} tests passed`);
