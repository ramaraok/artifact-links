# Chrome Web Store submission

Everything to copy into the [developer dashboard](https://chrome.google.com/webstore/devconsole). Nothing here is submitted automatically.

## Before you start

- [ ] The repository, or at least `PRIVACY.md`, is public: Google must be able to open the privacy policy.
- [ ] You have a developer account. There is a one-time fee, shown when you register. The account's email **cannot be changed later**, so consider
      a separate one for this project. The contact email is shown on the listing.
- [ ] `npm test` passes in `worker/`, and the version in `extension/manifest.json` is higher than the last one uploaded.

Make the upload file, from the top folder of the project:

```bash
rm -f artifact-links-extension.zip && (cd extension && zip -qr -X ../artifact-links-extension.zip . -x '.*')
```

## Store listing

**Name:** Artifact Links

**Summary** (comes from the manifest): Readable short links for Claude artifacts: open one by name from the address bar, or name the one you have open.

**Description:**

```text
Give your Claude artifacts short links that people can read, remember and type.

Instead of a long random address, share something like links.example.com/sam/q4-budget.

- Open by name: type "al" in the address bar, press Tab, type part of a name and press Enter.
- Name what you have open: click the extension on an artifact's page, pick a name and copy the link.
- Work as a team: keep names in a shared space that everyone in the team can use.

BEFORE YOU INSTALL
This extension needs an Artifact Links service to connect to. Either someone has invited you to theirs, or you set up your own free copy on Cloudflare. It does nothing without one. The project is open source, and the instructions are at https://github.com/ramaraok/artifact-links

PRIVACY
The extension talks only to the service you connect it to. It has no analytics, ads or tracking. A short link does not change who can open an artifact: you still share it in Claude.

Artifact Links is an independent project. It is not made or endorsed by Anthropic.
```

**Category:** choose the closest productivity or workflow category. **Language:** English.

| Image | File |
| --- | --- |
| Store icon, 128 x 128 | `extension/icons/128.png` |
| Screenshots, 1280 x 800 | `store/images/1-name-it.png`, `2-connect.png`, `3-names-page.png` |
| Small promo tile, 440 x 280 | `store/images/promo-440x280.png` |

The screenshots show the real interface with made-up names. A fourth one, of `al` in the address bar, would help: it has to be taken by hand.

## Privacy tab

**Single purpose:** Create and open short, readable links for Claude artifacts, using the Artifact Links service the user connects to.

| Permission | Why it is needed |
| --- | --- |
| `storage` | Keeps the address of the user's service and their personal token in this browser, so they connect only once. |
| `activeTab` | When the user clicks the extension, reads the address and title of that tab, to check that it is an artifact and to suggest a name for its link. |

**Remote code:** No. All code is in the package.

**Data use.** The exact labels are in the dashboard. Tick the ones that match:

- *Authentication information*: the personal token, sent to the user's own service.
- *Web history* and *Website content*: the link and title of the one artifact the user chooses to name. Being cautious here is safer than leaving it out.

Then tick the three statements that data is not sold, not used for unrelated purposes, and not used for credit decisions. They are all true.

**Privacy policy:** `https://github.com/ramaraok/artifact-links/blob/main/PRIVACY.md`

## Distribution

Start with **Unlisted**: only people with the link can install it, and it goes through the same review. Change it to **Public** later.

## Test instructions

Reviewers need an account, because the extension does nothing without one. Create one **only for them**, with made-up names, and never give them your own token:

1. Create an invitation with **Account and service**, **Invite a new person**. Open it in a private window and use a handle such as `store-review`.
2. Save two or three artifacts that you do not mind strangers seeing, with names such as `demo-report`.
3. Choose **Copy setup code** and paste it into the test instructions in the dashboard, with this text. Never commit it here.

```text
1. Install the extension. Its settings page opens.
2. Paste this setup code into "Setup code": <paste it here>
3. In the address bar, type al, press Tab, type "demo", and press Enter. An artifact opens.
4. On that artifact's page, click the extension icon, enter a name and choose "Create link".
```

## After it is approved

Replace the "Load unpacked" steps in `docs/guide.md` and in the guide in `worker/src/page.js` with the store link.
