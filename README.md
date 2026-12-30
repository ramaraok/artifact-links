# Artifact Links

**Short, readable links for your Claude artifacts.** Give an artifact a name, then share or open it by that name.

| Before | After |
| --- | --- |
| `https://claude.ai/artifact/Xk29fQmB7LrT4cVw8sNpZe` | `https://artifact-links.you.workers.dev/sam/q4-budget` |
| `https://claude.ai/artifact/Rb6hWm3KxPz9TfNd2vGqYs` | `https://artifact-links.you.workers.dev/acme/sprint-status` |
| `https://claude.ai/artifact/Fy4pSd9MbKr6WjTx3nCvEh` | `https://artifact-links.you.workers.dev/sales/pricing-calculator` |

`sam` is one person's space. `acme` and `sales` are team spaces, where every member can add links.

Name artifacts on a web page, from Chrome or Edge, or by asking Claude. Share names with a team, and point a
name at a different artifact later without changing the link. You run your own copy on Cloudflare's free plan.

<details>
<summary>See the names page</summary>

![The names page, with a form to name an artifact and a list of short links](https://raw.githubusercontent.com/ramaraok/artifact-links/main/store/images/3-names-page.png)

</details>

## Set up

**macOS or Linux**, in a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.sh | sh
```

**Windows**, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.ps1 | iex
```

Setup installs what it needs and stops only for you to:

1. **Sign in to Cloudflare.** No account? Setup opens the sign-up page.
2. **Pick a `workers.dev` subdomain**, if you have none. It is the `you` in the links above, and changing it later breaks them.
3. **Save two tokens** in a password manager: one for inviting people, one for signing in. Each is shown only once.

Your names page then opens, and you can create your first link.

**Add the extension to Chrome or Edge (recommended)** to open links by typing `al` in the address bar. Your links also work without it.
Setup downloads it, but only you can add it to your browser:

1. Open `chrome://extensions`, or `edge://extensions` in Edge, and turn on **Developer mode**.
2. Choose **Load unpacked** and pick the `extension` folder inside `artifact-links`.
3. On your names page, open **Getting started**, choose **Copy setup code** in step 3, and paste it into the settings page that opened.

**Add the connector to Claude (optional)** to create and find links by asking in a chat:

1. In Claude, open **Settings**, **Connectors**, then **Add custom connector**.
2. Name it `Artifact Links` and enter `https://<your service address>/mcp`.
3. For the sign-in method choose **API key**, then **Authorization: Bearer**, and paste your personal token (it starts with `al_`).
4. In a new chat, say: "Use Artifact Links to list my short names."

On a Claude Team or Enterprise plan, [read this first](docs/guide.md#claude-connector). If your company has turned off custom connectors,
everything else still works.

To update, run the setup command again from the same place.

<details>
<summary>What setup installs</summary>

Setup creates one folder, `artifact-links`, in the place where you run the command. That is usually your home folder.
It puts three things in it:

- **This project**
- **Wrangler**, Cloudflare's tool that puts your service online
- **Node.js**, which runs the setup. Only if you do not have it, or yours is older than version 22.19.

You need about 600 MB of free space. You do not need to be an administrator.
It works on macOS 13.5 or newer, Windows 10 and 11, and Linux.

[Full list, and how to remove it](docs/guide.md#what-setup-installs)

</details>

## Invite people

**Were you invited?** Just open the link and choose a handle. There is nothing to install.

**To share links with someone,** create a team and send its link:

1. On your names page, choose **+ New team** and pick a short address, such as `acme`. It cannot be changed later.
2. Open the team and choose **Create invitation link**.
3. Choose **Copy link** or **Email this invitation**, and send it privately. It works for 7 days and up to 25 people.

Every member can add, change and delete the team's links. They cannot see or change the links in your own space.

**To give someone only their own space,** open **Account and service**, enter your admin token and choose **Invite a new person**.
That link works once. Send only the link, never the token.

## Good to know

- A short link never changes who can open an artifact, and leads only to `claude.ai`.
- Short names are easy to guess, so take care with artifacts shared as "anyone with the link".
- Your data stays in your Cloudflare account. Nothing is reported to the author.

## More

- [User guide](docs/guide.md): teams, the browser extension, the Claude connector, updating
- [If something does not work](docs/troubleshooting.md)
- [Security and known limits](docs/security.md)
- [Develop](docs/develop.md)
- [Send feedback](https://github.com/ramaraok/artifact-links/issues/new/choose), especially about where you got stuck

[MIT license](LICENSE). An independent project, not made or endorsed by Anthropic.
