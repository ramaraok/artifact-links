// One-command setup:  npm run setup
// Installs what it needs, signs in to Cloudflare, deploys (which creates the storage), sets a random admin token, waits for
// the new address to work, then opens the page where you create the first account.
// Safe to run again: it never replaces an admin token that is already set.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { Resolver } from 'node:dns/promises';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { pathToFileURL } from 'node:url';

// Cloudflare's error codes
const EMAIL_NOT_CONFIRMED = 10034;
const STORAGE_EXISTS = 10014;
const SIGN_UP = 'https://dash.cloudflare.com/sign-up';

export function serviceAddress(targets) {
  const list = (targets || []).map((t) => String(t).split(' ')[0]).filter(Boolean);
  const found = list.find((t) => t.includes('.workers.dev')) || list[0];
  if (!found) return null;
  return new URL(/^https?:\/\//.test(found) ? found : 'https://' + found).origin.replace(/^http:/, 'https:');
}

export async function setup({ extension, install, wrangler, isPublic, request, openPage, pause, say, newToken, ask, useStorage }) {
  if (!(await install())) throw new Error('Could not install the Cloudflare tools. The message above says why. Usual causes: no internet connection, a full disk, or a company network that blocks registry.npmjs.org. Fix it, then run this again.');
  const sayExtension = () => say(`\n   To add the extension to Chrome or Edge (recommended): open chrome://extensions or edge://extensions,\n   turn on Developer mode, choose Load unpacked, and pick this folder:\n   ${extension}\n   Then follow step 3 of Getting started on your names page.`);
  const who = await wrangler(['whoami'], { capture: true });
  if (who.code !== 0 || /not authenticated/i.test(who.output)) {
    // Signing up first: the sign-in below waits only a short time, and Cloudflare emails new accounts an address to confirm.
    const answer = await ask('\n1. Your links run on your own Cloudflare account. The free plan is enough.\n   Press Enter if you have an account, or type n and Enter to create one: ');
    if (/^no?$/i.test(answer.trim())) {
      const opened = await openPage(SIGN_UP);
      say(`\n   ${opened ? 'Sign up on the page that opened' : 'Sign up at ' + SIGN_UP}, then open the email from Cloudflare and confirm your address.`);
      await ask('   Press Enter when both are done. ');
    }
    say('\n   Now approve the sign-in in the browser window that opens.');
    if ((await wrangler(['login'])).code !== 0) throw new Error('Cloudflare sign-in did not finish. It waits about two minutes for you to approve in the browser. Run this again to retry.');
  } else say('\n1. Already signed in to Cloudflare.');

  say('\n2. Deploying. If you are asked for a workers.dev subdomain, pick something short: it is part of every link.');
  let deployed = await wrangler(['deploy']);
  let reconnected = false;
  for (let tries = 0; deployed.code !== 0 && tries < 6; tries++) {
    if (deployed.error === EMAIL_NOT_CONFIRMED) {
      say('\n   Almost there. Cloudflare needs you to confirm your email address first.\n   Open the email from Cloudflare and choose the link in it. No email? Check spam, or send it again from https://dash.cloudflare.com/profile');
      await ask('   Press Enter when it is confirmed, and setup carries on. ');
    } else if (deployed.error === STORAGE_EXISTS && !reconnected) {
      // An earlier try created the storage and then stopped.
      reconnected = await useStorage();
      if (!reconnected) break;
      say('\n   The storage from an earlier try is already there. Using it.');
    } else break;
    deployed = await wrangler(['deploy']);
  }
  if (deployed.error === EMAIL_NOT_CONFIRMED && deployed.code !== 0) throw new Error('Cloudflare still says your email address is not confirmed. Confirm it, then run the same command again. It carries on from here.');
  if (deployed.code !== 0) throw new Error('The deploy did not finish. The message above says why. Fix it, then run the same command again.');
  const address = serviceAddress(deployed.targets);
  if (!address) throw new Error('Deployed, but Cloudflare gave no address. Check workers_dev in wrangler.jsonc.');

  const secrets = await wrangler(['secret', 'list'], { capture: true });
  if (secrets.code !== 0) throw new Error('Could not read the secrets of the service:\n' + secrets.output);
  if (/"ADMIN_TOKEN"/.test(secrets.output)) {
    say(`\nAlready set up, and now up to date: ${address}\nThe admin token was left as it is.\nNo account there yet? Open that address, choose "I run this service", and enter the admin token.`);
    sayExtension();
    return { address, created: false };
  }

  const admin = newToken();
  // Sent on standard input, so it never appears in the list of running programs.
  const put = await wrangler(['secret', 'put', 'ADMIN_TOKEN'], { capture: true, input: admin });
  if (put.code !== 0) throw new Error('Could not set the admin token:\n' + put.output);
  say(`\n3. SAVE THIS ADMIN TOKEN NOW, in a password manager. It is not shown again.\n   You need it only to invite people to the service.\n\n   ${admin}\n`);
  // The browser opens next and would cover the token.
  await ask('   Press Enter when you have saved it. ');

  say('\n4. Waiting for the new address to work. This can take a few minutes...');
  const byHand = `Open ${address} in a few minutes, choose "I run this service", and enter the admin token.`;
  const host = new URL(address).hostname;
  // Ask public DNS first. Asking this computer's own DNS too early can make a home router
  // remember "not found" for up to half an hour.
  let ready = false;
  for (let i = 0; i < 20 && !ready; i++) {
    await pause(i === 0 ? 5000 : 15000);
    ready = await isPublic(host, i);
  }
  let link = null;
  for (let i = 0; ready && i < 20 && !link; i++) {
    const r = await request(address + '/api/invites', admin);
    if (r?.status === 201) link = r.body.link;
    else await pause(6000);
  }
  if (!link) {
    say(`\nThe service is deployed, but its address is not ready yet.\n${byHand}`);
    sayExtension();
    return { address, created: true, link: null };
  }
  say(`\n5. Ready: ${address}\n   Opening the page where you create your account.`);
  if (!(await openPage(link))) say(`   No browser opened. ${byHand}`);
  sayExtension();
  return { address, created: true, link };
}

// The first deploy rewrites wrangler.jsonc to add the storage id. Later deploys find the storage without it,
// so put the file back: otherwise the next `git pull` could stop on a changed file.
// After a failed deploy the id is kept, because then it is the only record of the storage.
export function keepConfig(command, file) {
  let before; // from the first try: a later one may start with the id already in the file
  return async (args, options) => {
    if (args[0] !== 'deploy') return command(args, options);
    before ??= await readFile(file, 'utf8');
    const result = await command(args, options);
    if (result.code === 0 && (await readFile(file, 'utf8')) !== before) await writeFile(file, before);
    return result;
  };
}

// Finds the storage that an earlier deploy created for this service and writes its id into the config.
export async function connectStorage(command, file) {
  const config = await readFile(file, 'utf8');
  const title = /"name":\s*"([^"]+)"/.exec(config)[1] + '-names'; // the name Wrangler gives it
  const list = await command(['kv', 'namespace', 'list'], { capture: true });
  let found;
  try { found = JSON.parse(list.output.slice(list.output.indexOf('['), list.output.lastIndexOf(']') + 1)).find((n) => n.title === title); } catch { return false; }
  if (!/^[0-9a-f]{32}$/.test(found?.id)) return false;
  const connected = config.replace(/\{ "binding": "NAMES" \}/, `{ "binding": "NAMES", "id": "${found.id}" }`);
  if (connected === config) return false;
  await writeFile(file, connected);
  return true;
}

// ---------- the real thing ----------

// Quick when everything is already there, and it picks up new versions after an update.
function install() {
  console.log('Checking the Cloudflare tools...');
  return new Promise((resolve) => {
    const child = spawn('npm', ['install', '--no-fund', '--no-audit', '--no-update-notifier', '--loglevel=error'], { cwd: import.meta.dirname, shell: process.platform === 'win32', stdio: 'inherit' });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

const errorCode = (message) => Number(/\[code: (\d+)\]/.exec(message)?.[1]) || (/KV Namespace .* already exists/.test(message) ? STORAGE_EXISTS : undefined);

async function ask(question) {
  if (!process.stdin.isTTY) return '';
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question(question);
  terminal.close();
  return answer;
}

async function wrangler(args, { capture = false, input } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'artifact-links-'));
  const report = join(dir, 'report.ndjson');
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn('npx', ['--no-install', 'wrangler', ...args], {
        cwd: import.meta.dirname,
        shell: process.platform === 'win32',
        stdio: capture ? ['pipe', 'pipe', 'pipe'] : 'inherit',
        env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_OUTPUT_FILE_PATH: report },
      });
      let output = '';
      if (capture) {
        child.stdout.on('data', (d) => { output += d; });
        child.stderr.on('data', (d) => { output += d; });
        child.stdin.end(input ?? '');
      }
      child.on('error', reject);
      child.on('close', async (code) => {
        const lines = await readFile(report, 'utf8').catch(() => '');
        const entries = lines.split('\n').filter(Boolean).map((l) => JSON.parse(l));
        const failed = entries.find((e) => e.type === 'command-failed');
        resolve({ code, output, targets: entries.find((e) => e.type === 'deploy')?.targets, error: Number(failed?.code) || errorCode(failed?.message) });
      });
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

const PUBLIC_DNS = ['1.1.1.1', '8.8.8.8', '9.9.9.9', '208.67.222.222'];
async function isPublic(host, attempt) {
  const resolver = new Resolver({ timeout: 4000, tries: 1 });
  resolver.setServers([PUBLIC_DNS[attempt % PUBLIC_DNS.length]]); // take turns: each may remember "not found"
  return resolver.resolve4(host).then((a) => a.length > 0, () => false);
}

async function request(url, admin) {
  try {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + admin, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(10000) });
    return { status: r.status, body: await r.json() };
  } catch {
    return null; // the certificate or DNS is not ready yet
  }
}

function openPage(url) {
  const [command, args] = process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]];
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: 'ignore' });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 19)) {
    console.error(`This needs Node.js 22.19 or newer. You have ${process.versions.node}. The setup command in README.md brings its own copy. Or update Node.js from https://nodejs.org, then run this again.`);
    process.exit(1);
  }
  const CONFIG = join(import.meta.dirname, 'wrangler.jsonc');
  setup({
    extension: join(import.meta.dirname, '..', 'extension'), install, ask, wrangler: keepConfig(wrangler, CONFIG), useStorage: () => connectStorage(wrangler, CONFIG), isPublic, request, openPage,
    pause: (ms) => new Promise((done) => setTimeout(done, ms)),
    say: (text) => console.log(text),
    newToken: () => randomBytes(24).toString('hex'),
  }).catch((err) => {
    console.error('\n' + (err.name === 'AbortError' ? 'Stopped. Run the same command again to continue.' : err.message));
    process.exitCode = 1;
  });
}
