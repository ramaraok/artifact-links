# Security and known limits

## Privacy and security

The extension has its own [privacy policy](../PRIVACY.md).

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
