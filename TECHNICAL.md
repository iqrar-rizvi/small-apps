# Technical Guide

[← Back to overview](README.md)

- [Layout](#layout)
- [How Release Triage Decides](#how-release-triage-decides)
- [Parked Apps](#parked-apps)
- [Checks](#checks)
- [Adding an app](#adding-an-app)
- [Hosting and install](#hosting-and-install)

## Layout

```
index.html                         Vite entry
src/main.jsx                       starts React and registers the service worker
src/App.jsx                        the shell: a left panel (Workbench, Portfolio, About, the tools), a centred workspace, a quiet footer line, the launcher (preview cards), the About slide-over drawer and a small hash router with a parked card and a not-found card
src/ui.jsx                         shared pieces: saved state, theme, copy, the workspace header (breadcrumb with the page title, then the quick actions), score ring
src/apps/<slug>/                   where a live app goes: logic.mjs (the rules, plain functions) and App.jsx (the screen)
src/styles.css                     one stylesheet, Light and Dark, the same tokens as the portfolio (Roboto, #0e1013 page, #15181d cards, #232832 hairlines, a coral accent, emerald for pass and go, red for fail)
src/img/                           the card pictures of live apps
public/                            manifest, service worker, icons
tests/triage.spec.js               the checklist rules, the screen, accessibility, phone width, no outgoing requests
tests/shell.spec.js                the left panel and footer, the launcher cards, the portfolio look, parked and unknown routes, theme, the About drawer (Esc, backdrop, Close, focus back), install, accessibility, phone width, no outgoing requests
archive/                           the three parked apps: apps/, img/ and tests/apps.spec.js (not built, not run)
```

Apps are addressed by hash (`#/rubric-calculator`), so GitHub Pages needs no server rules. The site is built with the base `/small-apps/`.

## How Release Triage Decides

Four pieces of writing, each needed by certain readers: the release note (customers), the KB article update (customers or support), the support macro (support) and the training note (support or operations). The type of change is found from the summary's words, first match wins: removal, then fix, then new feature, then plain change, so a removal is never read as a fix. A piece that is not needed is listed under Skip with the reason. An empty summary or no one picked gives no checklist. The rules are plain functions in `logic.mjs`, so the same input always gives the same answer.

The checklist also builds a plain text prompt (`prompt` in `logic.mjs`) that lists the release summary, who is affected and only the pieces that are needed, and tells the reader of the prompt to use only those facts. The Copy Gemini Prompt button copies it to the clipboard. The app makes no network request: you paste the prompt into Gemini yourself. The decision of what to write stays rule based.

## Parked Apps

The Rubric Calculator, Release-to-KB Issue Previewer and Bug Ticket Completeness Checker are parked in `archive/`. The shell keeps a `PARKED` list of their slugs, so an old link such as `#/rubric-calculator` shows "Parked for now" with a link back to Small Apps, while a slug that never existed still shows "App not found". The hub shows one calm card until new apps are listed,.

To bring one back: move its folder to `src/apps/`, its picture to `src/img/`, fix the `../../../src/ui.jsx` import to `../../ui.jsx`, add it to `APPS`, remove its slug from `PARKED`, and move its tests back to `tests/` (fixing the import path).

## Checks

```bash
npm run check:pins    # every dependency has an exact version
npm run check:names   # no employer names in any file
npm test              # builds the site, serves it, and runs the tests in Chromium and Firefox
```

The tests cover the hub with no parked app or broken link, each parked route and an unknown one, theme memory, the About drawer, the portfolio look (font, page and card colours, no blue), the install manifest, axe in both themes, 390px width, and that the page sends no request off the device. Each was shown to fail once with its rule broken.

## Adding an app

1. Add `src/apps/<slug>/logic.mjs` and its tests first, then `App.jsx`.
2. Add it to `APPS` in `src/App.jsx` with a picture in `src/img/`.
3. Add its card and detail page to the portfolio, with a picture, and link both ways.

## Hosting and install

GitHub Pages serves the built `dist` folder at `https://iqrar-rizvi.github.io/small-apps/`. The deploy job in CI runs only on main and only after the checks pass. A web manifest and a small service worker (`public/sw.js`) let a phone or desktop install it, and open it again with no network. Drafts and saved learners live in the browser's local storage on that device.
