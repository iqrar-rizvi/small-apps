# Technical Guide

[← Back to overview](README.md)

- [Layout](#layout)
- [How each app works](#how-each-app-works)
- [Checks](#checks)
- [Adding an app](#adding-an-app)
- [Hosting](#hosting)

## Layout

```
index.html                    the hub, one card per app
apps/<slug>/index.html        page shell: title, note, a #root element, the source link
apps/<slug>/logic.mjs         the rules: pure functions, no DOM, imported by the tests too
apps/<slug>/view.mjs          builds the form into #root and wires events
shared/apps.css               one stylesheet, Light and Dark, same colours as the portfolio
shared/theme.js               theme toggle; uses the same "theme" key as the portfolio
tests/apps.spec.js            rules, behaviour, accessibility, phone width, no outgoing requests
```

All links between files are relative, so the site works at the repository's own address (`/small-apps/`) and at the root of the local server.

## How each app works

| App | Rule |
|---|---|
| Rubric Calculator | Five criteria scored 1 to 4. Total bands: 17 to 20 Strong, 13 to 16 Proficient, 9 to 12 Developing, 5 to 8 Beginning. Lowest criteria are named; the Day 8 note appears only when "A real check" is among them. "Did not attempt" gives no score. |
| Issue Previewer | Title and number build the issue title. Each of the three sections is trimmed; an empty one becomes `_Missing in the pull request. Ask the author._`. The number keeps digits only. The checklist is fixed. |
| Ticket Checker | Splits the ticket into labelled sections from a list of accepted labels per part. A part is found when its label has text. Steps also count as numbered lines (two or more), the summary as a first line of two words or more, evidence as a mention of a screenshot, video, attachment or log. Severity needs a level word (critical, blocker, high, medium, low, minor, major, trivial, S1 to S4, P1 to P4). |

The Ticket Checker checks that each part is written down, not that it is any good. The page says so.

## Checks

```bash
npm run check:pins    # every dependency has an exact version
npm run check:names   # no employer names in any file
npm test              # 40 tests in Chromium and Firefox
```

The tests cover each rule at its edges, the page behaviour, axe in both themes with the page empty and filled in, 390px width, and that no request leaves the page. A deliberate break (removing the severity level check) makes the edge-case test fail.

## Adding an app

1. Copy a folder under `apps/`, write `logic.mjs` first and its tests next.
2. Add the card to `index.html` and the page to the tests list.
3. Add its detail page to the portfolio, with a picture, and link both ways.

## Hosting

The site is served by GitHub Pages from the main branch at `https://iqrar-rizvi.github.io/small-apps/`.
