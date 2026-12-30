# Develop

```bash
git clone https://github.com/ramaraok/artifact-links.git
cd artifact-links/worker
npm install
npm test                         # no network needed
cp .dev.vars.example .dev.vars   # then set ADMIN_TOKEN in it
npm run dev                      # http://localhost:8787
```

| Folder | What it is |
| --- | --- |
| `worker/` | The Cloudflare Worker: redirect, API, names page and connector. Plain JavaScript with no runtime dependencies. |
| `extension/` | The extension for Chrome and Edge (Manifest V3) |

Changing your own copy? Run `npm test`, and keep the rules in [CLAUDE.md](https://github.com/ramaraok/artifact-links/blob/main/CLAUDE.md).

Ideas and bug reports are very welcome. Code contributions are not being accepted yet.
