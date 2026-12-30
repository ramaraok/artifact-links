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

Create links on a web page, from Chrome, or by asking Claude. You run your own copy on Cloudflare's free plan.

## Set up

**What you need:** macOS 13.5 or newer, Windows 10 or 11, or Linux, plus about 600 MB of free space, and an internet connection. You do not
need Homebrew, Node.js or Git.

On **macOS or Linux**, run this in a terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.sh | sh
```

On **Windows**, run this in PowerShell:

```powershell
irm https://raw.githubusercontent.com/ramaraok/artifact-links/main/install.ps1 | iex
```

Everything goes into one new folder, `artifact-links`, without administrator rights. If you have no recent Node.js, a private
copy goes in there too. See [what it installs](docs/guide.md#what-setup-installs).

It does the rest, except for three things only you can do:

1. **Sign in to Cloudflare** in your browser and approve. No account? Setup opens the sign-up page. The free plan is enough.
2. **Pick a `workers.dev` subdomain** if you have none. It is part of every link, so keep it short.
   Changing it later breaks links you have shared.
3. **Save two tokens** in a password manager: the admin token, for inviting people, and your personal token, for signing in.
   Each is shown only once.

Your names page then opens and guides you through your first link, the Chrome extension, Claude and teams.
To update later, run the same command again from the same place.

**Were you invited by someone?** Just open your invitation link. There is nothing to install.

## More

- [User guide](docs/guide.md): teams and invitations, the Chrome extension, the Claude connector, updating
- [If something does not work](docs/troubleshooting.md)
- [Security and known limits](docs/security.md)
- [Develop](docs/develop.md)

Links lead only to `claude.ai`, and a short link never changes who can open an artifact. The service reports nothing about how
you use it, so please [send feedback](https://github.com/ramaraok/artifact-links/issues/new/choose), especially where you got stuck.

[MIT license](LICENSE). An independent project, not made or endorsed by Anthropic.
