# Artifact Links

Short links for Claude artifacts that people can read, remember and type.

| Before | After |
| --- | --- |
| `https://claude.ai/artifact/Xk29fQmB7LrT4cVw8sNpZe` | `https://artifact-links.you.workers.dev/sam/q4-budget` |
| `https://claude.ai/artifact/Rb6hWm3KxPz9TfNd2vGqYs` | `https://artifact-links.you.workers.dev/acme/sprint-status` |
| `https://claude.ai/artifact/Jt8cLq5VnXw2RgHk7mBzDa` | `https://artifact-links.you.workers.dev/acme/new-hire-guide` |
| `https://claude.ai/artifact/Fy4pSd9MbKr6WjTx3nCvEh` | `https://artifact-links.you.workers.dev/sales/pricing-calculator` |
| `https://claude.ai/artifact/Uw7zGk2QhNf5LxPc8tRmJb` | `https://artifact-links.you.workers.dev/sam/kitchen-remodel` |

`sam` is a person's own space. `acme` and `sales` are team spaces that every member can add to.

You run your own copy on Cloudflare's free plan. Nobody else can see your list of names.

- **Names page:** create, change and delete short links in any browser.
- **Chrome extension:** type `al`, press Tab, type part of a name, and the artifact opens.
- **Claude connector:** say "name this artifact q4-budget" or "what's my link for the budget?" in a chat.
- **Teams:** a shared space such as `/acme/sprint-status` that every member can add to.

This is an independent project. It is not made or endorsed by Anthropic.

## Which part do I need?

| You are | Start here |
| --- | --- |
| Setting this up for yourself or your team | [Set up your own copy](#set-up-your-own-copy) |
| Invited by someone | [You were invited](#you-were-invited) |
| Setting up a team on a copy that already runs | [Start a team](#start-a-team) |

## Set up your own copy

You need [Node.js](https://nodejs.org) 22.19 or newer, [Git](https://git-scm.com/downloads) and a free [Cloudflare account](https://dash.cloudflare.com/sign-up).

```bash
npx github:ramaraok/artifact-links
```

No Git? On GitHub choose **Code**, then **Download ZIP**. Unzip it and run `npm run setup` in its `worker` folder.

That one command puts the project in a new `artifact-links` folder, signs you in to Cloudflare, creates the storage, deploys the service, sets a random admin token, waits for
the new address to work, and opens the page where you create your account.

You do three things yourself:

1. **Approve the Cloudflare sign-in** in the browser window that opens.
2. **Pick a `workers.dev` subdomain** if your Cloudflare account has none yet. It is part of every link, so keep it short.
   Changing it later breaks links you have already shared.
3. **Save two tokens** in a password manager. Each is shown only once.

| Token | What it is for |
| --- | --- |
| Admin token (shown in the terminal) | Inviting people to the service |
| Personal token (starts with `al_`, shown on the page) | Signing in as you: names page, extension and connector |

Then follow **Getting started** on the names page. It covers your first link, the extension, the connector and teams.

To update later, run the same command again from the same place. Your names, accounts and tokens are kept. If you cloned the
project with Git instead, run `git pull`, then `npm run setup` in `worker/`.

## You were invited

1. **Open the invitation link.** Enter your name and choose a handle. The handle is part of your links and cannot be changed.
2. **Save your personal token** when it appears. There is no password, and the token cannot be recovered.
3. **Name your first artifact.** In Claude, open the artifact, use its own **Share** button, then **Copy link**. Paste the link on
   the names page, type a name and choose **Create link**.

That is all you need. The extension and the connector are optional.

If you already have an account and were invited to a team, open the link in a browser where you are signed in. You join at once.

## Start a team

1. On the names page, choose **+ New team**. Pick a short address, such as `acme`. It cannot be changed.
2. Choose **Create invitation link**, then **Copy link** or **Email this invitation**.
3. Send it privately. It works for 7 days and up to 25 people, and anyone who has it can join.

People without an account create one as they join. Every member can add, change and delete the team's names. Only the owner
can invite and remove people.

To invite one person to the service without adding them to a team, use **Account and service**, then **Invite a new person**.
That needs the admin token, and the link works once.

## Add the Chrome extension

1. If you set up the service, you have the files already, in your `artifact-links` folder. If not, download this repository
   (**Code**, then **Download ZIP**) and unzip it somewhere you will keep it.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the `extension` folder.
3. The settings page opens. On your names page, open **Getting started**, choose **Copy setup code** in the Chrome step, and paste it.

The setup code contains your personal token, so never send it to anyone.

**Open an artifact:** type `al` in the address bar, press Tab, type part of a name and press Enter.
**Name an artifact:** open it on its own page, click the extension, type a name and choose **Create link**.

## Add the Claude connector

1. In Claude, open **Settings**, **Connectors**, then **Add custom connector**. The labels may differ slightly.
2. Name it `Artifact Links` and enter `https://<your service address>/mcp`.
3. For the sign-in method choose **API key**, then **Authorization: Bearer**, and paste your personal token.
4. In a new chat, say: "Use Artifact Links to list my short names."

Say "Artifact Links" in your request. Otherwise Claude may show its own list of your recent artifacts.

On Claude Team and Enterprise plans, a token entered by an Owner is shared by everyone who uses the connector, so they would
all act as that one person. Separate access for each person there needs OAuth, which this project does not have yet.

## If something does not work

| What you see | What to do |
| --- | --- |
| "That is a link to a chat" | You copied the conversation's address. Use the artifact's own **Share** button. The right link has `/artifact/` in it. |
| A new service address cannot be found | New addresses take a few minutes. If you opened it too early, your router may remember "not found" for up to half an hour. |
| "That token was not accepted" | Use the personal token (starts with `al_`), not the admin token. |
| Someone opens a short link and sees Claude's sign-in or no-access page | Share the artifact with them in Claude. A short link never grants access. |
| `al` does nothing in the address bar | Press Tab after `al`. Check that the extension is on in `chrome://extensions`. |
| A new name is missing | Wait a minute. Changes can take that long to appear everywhere. |
| You lost your personal token | If you are still signed in somewhere, use **Account and service**, then **Replace my token**. Otherwise you need a new invitation and a new handle. |
| You lost the admin token | Run `npx wrangler secret put ADMIN_TOKEN` in `worker/` and enter a new long random value. |

## Privacy and security

The extension has its own [privacy policy](PRIVACY.md).

- **It redirects only to `https://claude.ai`.** Links are checked when saved and again when opened.
- **It stores** handles, display names, team membership, and each name's title, link, dates and who changed it. It stores no
  artifact content and keeps no record of who opened a link.
- **Tokens are stored only as hashes.** Everything except opening a link needs a token.
- **Short names are easy to guess.** Take care with an artifact shared as "anyone with the link": a name like `/acme/q4-budget`
  removes the protection of its unguessable address.
- **It works over HTTPS only**, except on `localhost`.

Found a security problem? Please do not describe it in a public issue. Use **Report a vulnerability** on the repository's
**Security** tab.

## Known limits

- There are no passwords and no company sign-in, and a lost token cannot be recovered.
- Any team member can change or delete any name in that team.
- **Rate limits are approximate.** They are 300 requests a minute per visitor address and 120 per person. In a live test, one
  connection was blocked after 301 requests, but about 1,000 requests a minute over separate connections were not. This stops a
  runaway script, not a deliberate flood, and blocked requests still count towards your Cloudflare plan.
- Storage is Workers KV, which has no transactions. Two people claiming the same handle at the same instant could collide.
- Handles and team addresses cannot be renamed, because they are part of every link.

## Develop

```bash
cd worker
npm install
npm test                         # no network needed
cp .dev.vars.example .dev.vars   # then set ADMIN_TOKEN in it
npm run dev                      # http://localhost:8787
```

| Folder | What it is |
| --- | --- |
| `worker/` | The Cloudflare Worker: redirect, API, names page and connector. Plain JavaScript with no runtime dependencies. |
| `extension/` | The Chrome extension (Manifest V3) |

Changing your own copy? Run `npm test`, and keep the rules in [CLAUDE.md](CLAUDE.md).

## Feedback

This is an early version, and knowing where you got stuck helps most.
[Send feedback or report a problem](https://github.com/ramaraok/artifact-links/issues/new/choose). The service reports nothing
about how you use it, so this is the only way to tell us.

Ideas and bug reports are very welcome. Code contributions are not being accepted yet.

## License

[MIT](LICENSE). Free to use, change and share, including at work.
