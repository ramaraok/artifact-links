# If something does not work

| What you see | What to do |
| --- | --- |
| "That is a link to a chat" | You copied the conversation's address. Use the artifact's own **Share** button. The right link has `/artifact/` in it. |
| A new service address cannot be found | New addresses take a few minutes. If you opened it too early, your router may remember "not found" for up to half an hour. |
| "That token was not accepted" | Use the personal token (starts with `al_`), not the admin token. |
| Someone opens a short link and sees Claude's sign-in or no-access page | Share the artifact with them in Claude. A short link never grants access. |
| `al` does nothing in the address bar | Press Tab after `al`. Check that the extension is on in `chrome://extensions` or `edge://extensions`. |
| You cannot find **Getting started** or **Copy setup code** | Sign in to your names page in that browser with your personal token. If **Getting started** is folded, click it. |
| Claude does not let you add a custom connector | Your company may have turned them off. The names page and the extension work without it. |
| A new name is missing | Wait a minute. Changes can take that long to appear everywhere. |
| You lost your personal token | If you are still signed in somewhere, use **Account and service**, then **Replace my token**. Otherwise you need a new invitation and a new handle. |
| You lost the admin token | In Cloudflare, open **Workers & Pages**, your service, **Settings**, then **Variables and Secrets**. Give `ADMIN_TOKEN` a new long random value and choose **Deploy**. |
| Setup cannot download, or reports a certificate or `403` error | A company network or security tool may be blocking it. Setup needs `github.com`, `githubusercontent.com`, `nodejs.org`, `registry.npmjs.org` and `cloudflare.com`. Ask your IT team, or use another computer. |
| Setup stopped half way | Run the same command again from the same place. It picks up where it stopped and never replaces your admin token. |
| Setup says to confirm your email address | Open the email from Cloudflare and choose the link in it, then press Enter in setup. If setup has already stopped, run the same command again. |

Still stuck? [Tell us what happened](https://github.com/ramaraok/artifact-links/issues/new/choose).
