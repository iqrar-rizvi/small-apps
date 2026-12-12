<a href="https://iqrar-rizvi.github.io/#apps"><img src="docs/assets/banner.svg" alt="Small Apps: browser tools for training, enablement and testing work." width="100%"></a>

# Small Apps

Small browser tools that go with my training, enablement and testing work. Each one runs on the page with no server, no account and no build step, and each has tests for every rule it applies. Every example is invented, and nothing typed into a page leaves it.

**[Technical guide →](TECHNICAL.md)** · **[Portfolio →](https://iqrar-rizvi.github.io/#apps)**

Built with Claude (an AI assistant) and reviewed by me.

<a href="docs/assets/rubric.png"><img src="docs/assets/rubric.png" alt="The Day 10 Rubric Calculator showing 18 out of 20, Strong, with a note about the lowest criterion." width="720"></a>

*The Day 10 Rubric Calculator after five criteria are scored.*

## The Apps

| App | What it does | Based on |
|---|---|---|
| Day 10 Rubric Calculator | Scores five criteria from 1 to 4 and gives the total out of 20, the level, the next step and the lowest criterion | [Day 10 Scoring Guide](https://iqrar-rizvi.github.io/training/qa-automation-onboarding/scoring-guide/) |
| Release-to-KB Issue Previewer | Turns the three answers a pull request asks for into the review issue the workflow opens, and says so when an answer is missing | [Release-to-Knowledge-Base Workflow](https://iqrar-rizvi.github.io/enablement/release-to-kb/) |
| Bug Ticket Completeness Checker | Checks a draft ticket for the six parts: summary, steps, expected, actual, severity and evidence | [Jira for New Testers](https://iqrar-rizvi.github.io/training/jira-workflow-guide/) |

<a href="docs/assets/bug-ticket.png"><img src="docs/assets/bug-ticket.png" alt="The Bug Ticket Completeness Checker showing 1 of 6 parts found for a poor example." width="720"></a>

*A poor ticket: only the summary is there.*

## Run It

```bash
npm ci
node scripts/serve.mjs   # then open http://127.0.0.1:4173/
```

## At a Glance

- Plain HTML, CSS and JavaScript; the rules live in one small module per app
- Light and Dark, following the device, remembered between visits
- Keyboard, screen reader and 44px controls; axe finds no serious problems in either theme
- Works at 390px wide with no sideways scroll
- Each page is checked to send no request off the page
- Rules, edge cases and a deliberate break for each app in [TECHNICAL.md](TECHNICAL.md)

## License

All rights reserved.
