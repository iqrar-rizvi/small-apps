<a href="https://iqrar-rizvi.github.io/"><img src="docs/assets/banner.svg" alt="Small Apps: browser tools for training, enablement and testing work." width="100%"></a>

# Small Apps

Small tools that go with my training, enablement and testing work, built to feel like real apps: a side menu (a tab bar on a phone), a toolbar, workspaces with live results, work kept on your device and an install button for your phone or desktop. Each one runs in the browser with no account and no server, and each has tests for every rule it applies. Every example is invented, and nothing typed into an app leaves your device.

**[Technical guide →](TECHNICAL.md)** · **[Open the apps →](https://iqrar-rizvi.github.io/small-apps/)** · **[Portfolio →](https://iqrar-rizvi.github.io/)**

Built with Claude (an AI assistant) and reviewed by me.

## The Apps

| App | What it does |
|---|---|
| Release-to-KB Triage Checklist | Paste a release summary, pick who is affected, and get the release note, KB update, support macro and training note it needs, with one Copy Markdown button |

It opens with a worked example, with Clear and Try Another Example beside it. The first three apps (Rubric Calculator, Release-to-KB Issue Previewer, Bug Ticket Completeness Checker) are parked: their code, tests and pictures are kept in [archive/](archive/), and their old links show a calm "Parked for now" page.

## Run It

```bash
npm ci
npm run dev        # http://127.0.0.1:4173/small-apps/
```

## At a Glance

- React and Vite, built to plain static files and served by GitHub Pages
- Drafts and saved learners kept in the browser on your device, never sent anywhere
- Installable on a phone or desktop, and opens again with no network
- Light and Dark, following the device and remembered
- Keyboard and screen reader friendly; axe finds no serious problems in either theme
- Works at 390px wide with no sideways scroll
- Each page is tested to send no request off the device
- Rules, edge cases and a deliberate break for each app in [TECHNICAL.md](TECHNICAL.md)

## License

All rights reserved.
