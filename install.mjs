#!/usr/bin/env node
// Started by install.sh and install.ps1, which bring Node.js when it is missing, or directly by
//   npx github:ramaraok/artifact-links
// Copies the project into ./artifact-links and runs the whole setup there. Run it again from the
// same place to update: names, accounts, tokens and the service's own name are kept.
import { spawn } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PARTS = ['worker', 'extension', 'install.mjs', 'install.sh', 'install.ps1', 'package.json', 'docs', 'README.md', 'PRIVACY.md', 'LICENSE'];
const NAME = /("name":\s*")([^"]+)(")/; // the first "name" in wrangler.jsonc is the service's

export async function copyProject(from, to) {
  const config = join(to, 'worker', 'wrangler.jsonc');
  const update = existsSync(config);
  if (existsSync(join(to, '.git'))) throw new Error(`${to} is a Git copy. Update it with: git pull, then npm run setup in its worker folder.`);
  // Only .tools: install.sh or install.ps1 has just put Node.js there.
  if (existsSync(to) && !update && (await readdir(to)).join() !== '.tools') throw new Error(`${to} already exists and is not a copy of this project. Run this from another folder.`);
  const before = update ? await readFile(config, 'utf8') : null;

  // The config goes first: it marks the folder as a copy, so a run that was cut off can simply be run again.
  await mkdir(join(to, 'worker'), { recursive: true });
  if (!update) await cp(join(from, 'worker', 'wrangler.jsonc'), config);
  for (const part of PARTS) {
    await cp(join(from, part), join(to, part), { recursive: true, filter: (path) => !/[\\/](node_modules|\.wrangler|\.dev\.vars)$/.test(path.slice(from.length)) });
  }
  if (update) {
    // Another name would create a second, empty service.
    const fresh = await readFile(config, 'utf8');
    const kept = fresh.replace(NAME, (all, a, name, c) => a + (NAME.exec(before)?.[2] || name) + c);
    await writeFile(config, kept);
    if (kept !== before) await writeFile(join(to, 'worker', 'wrangler.previous.jsonc'), before);
  }
  return { update };
}

export function plainError(err) {
  if (err.code === 'ENOSPC') return 'The disk is full. Make some room, then run this again.';
  if (['EACCES', 'EPERM', 'EBUSY', 'EROFS'].includes(err.code)) return `Could not write ${err.dest || err.path}. Close programs that use this folder and check that you may change it, then run this again.`;
  return err.message;
}

async function main() {
  const to = resolve('artifact-links');
  const { update } = await copyProject(fileURLToPath(new URL('.', import.meta.url)), to);
  console.log(update ? `\nUpdated the files in ${to}` : `\nArtifact Links is now in ${to}`);
  if (process.env.ARTIFACT_LINKS_FILES_ONLY) return; // for trying the installers without a Cloudflare account
  const child = spawn(process.execPath, [join(to, 'worker', 'setup.mjs')], { stdio: 'inherit' });
  child.on('close', (code) => { process.exitCode = code ?? 1; });
}

// npx starts this through a link, so compare real paths.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error('\n' + plainError(err)); process.exitCode = 1; });
}
