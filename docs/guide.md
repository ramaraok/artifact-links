# User guide

The names page shows most of this under **Getting started**. This page is for reading ahead, or looking something up.

- [Invited by someone](#invited-by-someone)
- [Teams and invitations](#teams-and-invitations)
- [Chrome extension](#chrome-extension)
- [Claude connector](#claude-connector)
- [Updating your copy](#updating-your-copy)
- [Setting up without Git](#setting-up-without-git)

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

## Chrome extension

1. If you set up the service, you have the files already, in the folder that setup printed at the end
   (`artifact-links/extension`). If not, download this repository
   (**Code**, then **Download ZIP**) and unzip it somewhere you will keep it.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick the `extension` folder.
3. The settings page opens. On your names page, open **Getting started**, choose **Copy setup code** in the Chrome step, and paste it.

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

## Setting up without Git

On [GitHub](https://github.com/ramaraok/artifact-links) choose **Code**, then **Download ZIP**. Unzip it and run `npm run setup` in its `worker` folder.
