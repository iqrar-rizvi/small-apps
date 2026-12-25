<a href="https://iqrar-rizvi.github.io/"><img src="docs/assets/banner.svg" alt="Workbench: browser tools for training, enablement and testing work." width="100%"></a>

# Workbench

Small tools that go with my training, enablement and testing work, built to feel like real apps: a slim top bar, split-pane workspaces with live results, work kept on your device and an install button for your phone or desktop. Each one runs in the browser with no account and no server, and each has tests for every rule it applies. Every example is invented, and nothing typed into an app leaves your device.

**[Technical guide →](TECHNICAL.md)** · **[Open the apps →](https://iqrar-rizvi.github.io/small-apps/)** · **[Portfolio →](https://iqrar-rizvi.github.io/)**

Built with Claude (an AI assistant) and reviewed by me.

## The Apps

| App | What it does |
|---|---|
| Release Triage | Paste a release summary, pick who is affected, and get a checklist of the release note, KB update, support macro and training note it needs, with Copy Markdown and a prompt to paste into Gemini |
| Release Gate | Enter smoke test, API contract and performance results and get a GO or NO-GO verdict, the reasons it is blocked, and a Markdown report; the limits for failed and flaky tests are a policy you can change |

Both are plain, deterministic tools, not AI: the same input always gives the same answer. The type of a change (fix, new feature, removal) is read from the opening verb of the summary; a second clause that removes something makes it a removal. With no opening verb, keywords decide, and a removal word wins over a fix or a new feature. Release Triage only builds a prompt to paste into Gemini; nothing is sent anywhere, and no AI is called. Every input is typed by hand: neither tool reads real test or CI results yet.

Each opens with a worked example, with Clear and Try Another Example beside it. The first three apps (Rubric Calculator, Release-to-KB Issue Previewer, Bug Ticket Completeness Checker) are parked: their code, tests and pictures are kept in [archive/](archive/), and their old links show a calm "Parked for now" page.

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
