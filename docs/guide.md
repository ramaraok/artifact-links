# User guide

The names page shows most of this under **Getting started**. This page is for reading ahead, or looking something up.

- [Invited by someone](#invited-by-someone)
- [Teams and invitations](#teams-and-invitations)
- [Browser extension](#browser-extension)
- [Claude connector](#claude-connector)
- [Updating your copy](#updating-your-copy)
- [What setup installs](#what-setup-installs)
- [Other ways to set up](#other-ways-to-set-up)
- [Removing everything](#removing-everything)

## Invited by someone

1. **Open the invitation link.** Enter your name and choose a handle. The handle is part of your links and cannot be changed.
2. **Save your personal token** when it appears. There is no password, and the token cannot be recovered.
3. **Name your first artifact.** In Claude, open the artifact, use its own **Share** button, then **Copy link**. Paste the link on
   the names page, type a name and choose **Create link**.

That is all you need. The extension and the connector are optional.

If you already have an account and were invited to a team, open the link in a browser where you are signed in. You join at once.

## Teams and invitations

1. On the names page, choose **+ New team**. Pick a short address, such as `acme`. It cannot be changed.
2. Choose **Create invitation link**, then **Copy link** or **Email this invitation**.
3. Send it privately. It works for 7 days and up to 25 people, and anyone who has it can join.

People without an account create one as they join. Every member can add, change and delete the team's names. Only the owner
can invite and remove people.

To invite one person to the service without adding them to a team, use **Account and service**, then **Invite a new person**.
That needs the admin token, and the link works once.

## Browser extension

It works in Chrome and Edge.

1. If you set up the service, you have the files already, in the folder that setup printed at the end
   (`artifact-links/extension`). If not, download this repository
   (**Code**, then **Download ZIP**) and unzip it somewhere you will keep it.
2. Open `chrome://extensions`, or `edge://extensions` in Edge. Turn on **Developer mode**, choose **Load unpacked** and pick the `extension` folder.
3. The settings page opens. On your names page, open **Getting started**, choose **Copy setup code** in the extension step, and paste it.
   When the page says you are connected, close it.

The setup code contains your personal token, so never send it to anyone.

**Open an artifact:** type `al` in the address bar, press Tab, type part of a name and press Enter.
**Name an artifact:** open it on its own page, click the extension, type a name and choose **Create link**.

## Claude connector

1. In Claude, open **Settings**, **Connectors**, then **Add custom connector**. The labels may differ slightly.
2. Name it `Artifact Links` and enter `https://<your service address>/mcp`.
3. For the sign-in method choose **API key**, then **Authorization: Bearer**, and paste your personal token.
4. In a new chat, say: "Use Artifact Links to list my short names."

Say "Artifact Links" in your request. Otherwise Claude may show its own list of your recent artifacts.

On Claude Team and Enterprise plans, a token entered by an Owner is shared by everyone who uses the connector, so they would
all act as that one person. Separate access for each person there needs OAuth, which this project does not have yet.

## Updating your copy

Run the setup command again from the same place. Your names, accounts and tokens are kept. If you cloned the project with Git
instead, run `git pull`, then `npm run setup` in `worker/`.

A change can take a minute to appear on your service.

## What setup installs

It runs on macOS 13.5 or newer, Windows 10 and 11, and Linux. It needs about 600 MB of free space and an internet connection.

Everything goes into the `artifact-links` folder, in the place where you ran the command:

| What | Where from | When |
| --- | --- | --- |
| This project | GitHub | Always |
| [Node.js](https://nodejs.org) 24, which includes npm (about 200 MB) | nodejs.org, checked against its published checksum | Only if you do not have Node.js 22.19 or newer. It goes in `artifact-links/.tools`. |
| [Wrangler](https://developers.cloudflare.com/workers/wrangler/), Cloudflare's own tool, and the packages it needs | npm | Always. It goes in `artifact-links/worker/node_modules`. |

Setup does not use Homebrew or Git, so you do not need either. Setup asks for no administrator rights and does not change your PATH or a Node.js you already have. Outside
the folder, npm keeps its usual download cache, and Wrangler keeps your Cloudflare sign-in and its logs in your user folder.

A **Cloudflare account** is the one thing setup cannot create for you. It opens the sign-up page and waits while you
sign up and confirm your email.

You can read the scripts before you run them: [install.sh](../install.sh) for macOS and Linux, [install.ps1](../install.ps1) for Windows.

**On a work computer,** check your company's rules first. Setup downloads and runs software, and your links are stored in
your own Cloudflare account. If the computer blocks it, ask your IT team, or run setup on a personal computer. The names page then
works in any browser, with nothing to install.

## Other ways to set up

- **With Node.js 22.19 or newer and Git:** `npx github:ramaraok/artifact-links` does the same.
- **From a ZIP file, with Node.js:** on [GitHub](https://github.com/ramaraok/artifact-links) choose **Code**, then **Download ZIP**.
  Unzip it and run `npm run setup` in its `worker` folder.

## Removing everything

Delete the `artifact-links` folder to remove the project and its copy of Node.js. Your service keeps running until you delete it
in Cloudflare, under **Workers & Pages**. Deleting it there breaks every link you have shared.
