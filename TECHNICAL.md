# Technical Guide

[← Back to overview](README.md)

- [Layout](#layout)
- [How each app works](#how-each-app-works)
- [Checks](#checks)
- [Adding an app](#adding-an-app)
- [Hosting and install](#hosting-and-install)

## Layout

```
index.html                         Vite entry
src/main.jsx                       starts React and registers the service worker
src/App.jsx                        the shell: side menu (tab bar on a phone), toolbar, About box, hub and a small hash router with a not-found card
src/ui.jsx                         shared pieces: saved state, theme, copy, the top bar, score ring
src/apps/<slug>/logic.mjs          the rules: plain functions, no React, imported by the tests too
src/apps/<slug>/App.jsx            the screen for that app
src/styles.css                     one stylesheet, Light and Dark, same colours as the portfolio
src/img/                           the card pictures, the same ones the portfolio uses
public/                            manifest, service worker, icons
tests/apps.spec.js                 rules, behaviour, accessibility, phone width, no outgoing requests
```

Apps are addressed by hash (`#/rubric-calculator`), so GitHub Pages needs no server rules. The site is built with the base `/small-apps/`.

## How each app works

| App | Rule |
|---|---|
| Rubric Calculator | Five criteria scored 1 to 4. Total bands: 17 to 20 Strong, 13 to 16 Proficient, 9 to 12 Developing, 5 to 8 Beginning. Lowest criteria are named; the Day 8 note appears only when "A real check" is among them. "Not attempted" gives no score and locks the rows. The keys 1 to 4 score the marked row and move to the next. Saved learners are counted per lowest criterion, which gives the group note the guide asks for. "Where to focus next" quotes the rubric wording of the level above each lowest criterion, and Copy Trainer Summary builds a Markdown note from the scores and optional notes. |
| Issue Previewer | Title and number build the issue title. Each of the three sections is trimmed; an empty one becomes `_Missing in the pull request. Ask the author._`. The number keeps digits only. The checklist is fixed. The same data feeds the Preview and the Markdown tabs. "No customer change needed" fills the customer section with that sentence, stops it being flagged and drops the "Customer team told" checklist line. |
| Ticket Checker | Splits the ticket into labelled sections from a list of accepted labels per part. A part is found when its label has text. Steps also count as numbered lines (two or more), the summary as a first line of two words or more, evidence as a mention of a screenshot, video, attachment or log. Severity needs a level word. The Add button appends the label for a missing part. |

The Ticket Checker checks that each part is written down, not that it is any good. The page says so.

## Checks

Key results carry a `data-testid` (for example `rubric-total`, `rubric-level`, `part-expected`, `issue-status`), so the tests read exact values.

```bash
npm run check:pins    # every dependency has an exact version
npm run check:names   # no employer names in any file
npm test              # builds the site, serves it, and runs the tests in Chromium and Firefox
```

The tests cover each rule at its edges, the screens end to end (steps, keyboard, saved work after a reload, the Add button, copy), axe in both themes at the start and after use, 390px width, and that no request leaves the page. Deliberate breaks, each shown to fail and then put back: removing the severity level check, moving the Proficient band edge, removing the whitespace trimming, and counting every criterion as lowest in the group view.

One Firefox quirk: closing a page that has several history entries can crash the browser context, so the hub test ends on a blank page.

## Adding an app

1. Add `src/apps/<slug>/logic.mjs` and its tests first, then `App.jsx`.
2. Add it to the list in `src/App.jsx` with a picture in `src/img/`.
3. Add its detail page to the portfolio, with a picture, and link both ways.

## Hosting and install

GitHub Pages serves the built `dist` folder at `https://iqrar-rizvi.github.io/small-apps/`. The deploy job in CI runs only on main and only after the checks pass. A web manifest and a small service worker (`public/sw.js`) let a phone or desktop install it, and open it again with no network. Drafts and saved learners live in the browser's local storage on that device.
