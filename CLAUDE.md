# artifact-links

Readable short links for Claude artifacts: `https://<service>/<space>/<name>` redirects to
`https://claude.ai/artifact/<random id>`.

## Layout

- `worker/` — Cloudflare Worker (plain JavaScript modules, no build step, no runtime dependencies).
  - `src/index.js` — router, accounts, spaces (personal and team), invitations, names API, MCP endpoint, redirect.
  - `src/page.js` — the names page served at `/`, one HTML string.
  - `test/test.mjs` — 36 tests: the fetch handler against an in-memory KV, the page and extension scripts, and setup.
  - `setup.mjs` — one-command setup for a new copy (`npm run setup`).
  - `wrangler.jsonc` — KV binding `NAMES`, rate limits `VISITOR_LIMIT` (300/min per address) and `PERSON_LIMIT` (120/min per account). Secret: `ADMIN_TOKEN`.
- `extension/` — extension for Chrome and Edge (Manifest V3, tried in both). Omnibox keyword `al` (not `art`: it begins the service address, so Chrome completes that instead), popup to name the open artifact, options page.
- `install.sh` (macOS, Linux; POSIX sh) and `install.ps1` (Windows; must run in PowerShell 5.1, plain ASCII) — the one command. Need no Node.js or Git:
  they download the project, put Node.js in `artifact-links/.tools` if none is recent enough, and run `install.mjs`. No admin rights, no PATH changes.
  `ARTIFACT_LINKS_ARCHIVE` (another project archive) and `ARTIFACT_LINKS_FILES_ONLY=1` (stop before setup) are for testing them.
- `install.mjs` + root `package.json` — copies the project into `./artifact-links` and runs setup; again to update. Also `npx github:ramaraok/artifact-links`.
- `store/` — Chrome Web Store listing, images and submission notes. `PRIVACY.md` is the policy it links to.
- `README.md` — one screen: what it is and the setup command. Details go in `docs/` (guide, troubleshooting, security, develop).

## Commands

```bash
cd worker
npm install
npm test            # node test/test.mjs, no network
npx wrangler dev    # local run on http://localhost:8787 (needs worker/.dev.vars with ADMIN_TOKEN)
npx wrangler deploy
```

## Model

- Every person has an account (handle + personal token `al_<64 hex>`; only its SHA-256 is stored) and a personal space named after the handle.
- A team is a space with an owner and members. Handles and team addresses share one keyspace and are immutable.
- Sign-up is by invitation only: the admin token creates single-use service invitations; a team owner creates team invitations (7 days, 25 uses).
- KV keys: `u:<id>`, `tok:<sha256>`, `s:<slug>`, `n:<space>:<alias>` (title/url/updatedAt in metadata), `inv:<sha256>`.

## Rules that must keep holding

- **Redirect targets are `https://claude.ai/...` only.** `checkUrl` runs when a name is saved and again in `handleRedirect`. Never loosen it; the service must not become an open redirector. New names for `/chat/` links are refused; names saved earlier still open.
- **Only the redirect is unauthenticated.** Every list or write needs a personal token and membership of the space. The 404 page must not list or suggest names.
- **HTTPS only.** `requireHttps` runs before every route: pages redirect to https, `/api` and `/mcp` are refused over HTTP. Only localhost is exempt.
- **Rate limits fail open.** `VISITOR_LIMIT` runs before any KV read. A 429 or 5xx must never make a client forget its token (it is shown only once).
- **Never store or log tokens or invitation codes in clear text**, and never commit `.dev.vars` or any secret.
- `src/page.js` is a `String.raw` template: the page's own script must not contain backticks or `${`. All service text is inserted with `textContent`, never `innerHTML`. The page is served with a strict CSP; keep it.
- Names and titles are user-written data. The MCP tool results and omnibox suggestions treat them as data (titles are stripped of control characters and capped at 120).
- Keep `npm test` green; add a test with every behaviour change.

## Deploying

- A new copy: `npm run setup` in `worker/`. It never replaces an admin token that is already set.
- An existing copy: `npm run deploy`. Extension changes need only a reload in `chrome://extensions`.
- The `NAMES` binding has no id on purpose. Wrangler creates the storage on the first deploy and reuses the bound one after that.
  If a deploy ever writes an id into `wrangler.jsonc`, do not commit it here.
- A new address must be looked up through public DNS first. Asking the local resolver too early caches "not found" for up to 30 minutes.

## Known limits (see docs/security.md)

Tokens only (no passwords, no recovery); any team member can change any team name; rate limits are approximate (a flood over many connections gets past; see docs/security.md);
Workers KV has no transactions, so two simultaneous claims of one handle could collide; a connector added
by an Owner on a Team or Enterprise Claude plan would share one token, so per-person access there needs OAuth.
