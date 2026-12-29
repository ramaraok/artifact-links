# If something does not work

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

Still stuck? [Tell us what happened](https://github.com/ramaraok/artifact-links/issues/new/choose).
