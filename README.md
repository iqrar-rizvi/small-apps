<a href="https://iqrar-rizvi.github.io/#apps"><img src="docs/assets/banner.svg" alt="Small Apps: browser tools for training, enablement and testing work." width="100%"></a>

# Small Apps

Small tools that go with my training, enablement and testing work, built to feel like real apps: a side menu (a tab bar on a phone), a toolbar, workspaces with live results, work kept on your device and an install button for your phone or desktop. Each one runs in the browser with no account and no server, and each has tests for every rule it applies. Every example is invented, and nothing typed into an app leaves your device.

**[Technical guide →](TECHNICAL.md)** · **[Open the apps →](https://iqrar-rizvi.github.io/small-apps/)** · **[Portfolio →](https://iqrar-rizvi.github.io/#apps)**

Built with Claude (an AI assistant) and reviewed by me.

<a href="docs/assets/hub.png"><img src="docs/assets/hub.png" alt="The Small Apps home page with three cards, each showing a picture of its app." width="720"></a>

*The home page: one card for each app.*

## The Apps

| App | What it does | Based on |
|---|---|---|
| Day 10 Rubric Calculator | Shows all five criteria on one screen, four choices in each row, with a live score and slim progress bar, then the level, the next step, where to focus next and a copyable trainer summary. Saved learners add up to a group view | [Day 10 Scoring Guide](https://iqrar-rizvi.github.io/training/qa-automation-onboarding/scoring-guide/) |
| Release-to-KB Issue Previewer | Shows the review issue the workflow would open as you type, as a preview or as Markdown, and says so when an answer is missing | [Release-to-Knowledge-Base Workflow](https://iqrar-rizvi.github.io/enablement/release-to-kb/) |
| Bug Ticket Completeness Checker | Scores a draft ticket on six parts and adds the label for a missing part with one press | [Jira for New Testers](https://iqrar-rizvi.github.io/training/jira-workflow-guide/) |

<a href="docs/assets/rubric.png"><img src="docs/assets/rubric.png" alt="The Rubric Calculator with all five criteria on one screen, four choices in each row, and the score, level, next step and trainer notes on the right." width="720"></a>

*All five criteria on one screen, with the score, level and next step beside them.*

<a href="docs/assets/ticket.png"><img src="docs/assets/ticket.png" alt="The Bug Ticket Checker showing the six parts with an Add button beside each missing part." width="720"></a>

*The six parts show before anything is typed, and each missing part has an Add button.*

## Run It

```bash
npm ci
npm run dev        # http://127.0.0.1:4173/small-apps/
```

## At a Glance

- React and Vite, built to plain static files and served by GitHub Pages
- One-screen scoring, a live score, live previews and one-press fixes
- Drafts and saved learners kept in the browser on your device, never sent anywhere
- Installable on a phone or desktop, and opens again with no network
- Light and Dark, following the device and remembered
- Keyboard and screen reader friendly; axe finds no serious problems in either theme
- Works at 390px wide with no sideways scroll
- Each page is tested to send no request off the device
- Rules, edge cases and a deliberate break for each app in [TECHNICAL.md](TECHNICAL.md)

## License

All rights reserved.
