# Privacy policy: Artifact Links extension

Last updated: 29 December 2026

Artifact Links is a Chrome extension that gives Claude artifacts short, readable links. It works with an Artifact Links
service that **you choose**: your own copy, or one someone invited you to. The author of the extension runs no central
service and receives none of your data.

## What the extension keeps in your browser

- The address of your service and your personal token. They are stored in this Chrome profile, on this device, and are not
  synced. Removing the extension deletes them.
- A copy of your list of names, held in memory for about a minute so that suggestions appear quickly.

## What it sends, and when

It sends data only to the service address you entered.

| When | What is sent |
| --- | --- |
| Every request | Your personal token, so the service knows who you are |
| You use `al` in the address bar | A request for your list of names. The text you type is matched on your device. |
| You open a name | The name, so the service can redirect you to the artifact |
| You choose **Create link** | The artifact's link, and the name, title and space you chose |

## What it reads

When you click the extension's icon, it reads the address and title of the tab you are on, to see whether it is an artifact
and to suggest a name. If you then choose **Create link**, the artifact's link and title are sent as described above. It does not
read the content of pages, your other tabs or your browsing history.

## What it does not do

- No analytics, advertising or tracking.
- Your data is not sold, and is not used or transferred for anything other than the short links described here.
- It runs no code downloaded from the internet.

The use of information received from Chrome APIs follows the
[Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the
Limited Use requirements.

## The service you connect to

The service stores handles, display names, team membership, and each name's title, link, dates and who changed it. It does not
store the content of artifacts. The person who runs the service controls that data and can see it, and the service runs on their
Cloudflare account. Ask them to have your data removed. Members of a team can see that team's names.

## Questions

Open an issue at <https://github.com/ramaraok/artifact-links/issues>. Please do not include personal details or tokens there.
If this policy changes, the new version will appear on this page with a new date.
