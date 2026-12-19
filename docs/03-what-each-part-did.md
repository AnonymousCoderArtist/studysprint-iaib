# What each part of the build did

StudySprint is one page plus one Android app, and the work split along the seams between them. This is what each part is responsible for, so a reader can find the code that owns a behaviour instead of hunting for it.

[Back to the README](../README.md) · [Problems](01-problems-we-hit.md) · [Challenges](02-challenges.md)

---

## The page: `index.html`, `css/`, `js/`

The whole web app is static files: no build step, no bundler, no framework. `index.html` holds the markup for the nine views; `js/` holds one file per area and they are loaded in order.

| File | What it owns |
|---|---|
| `js/state.js` | The session and settings objects, `localStorage` read/write, validation, export and import |
| `js/analytics.js` | `computeAnalytics()`: every total, percentage, streak, tier and alert in the app |
| `js/dashboard.js` | Dashboard rendering, charts, the weekly recap |
| `js/history.js` | The history list, search, subject filter and date range |
| `js/session-form.js` | The add/edit form and its field-by-field validation |
| `js/tiers.js` | The Priority Tiers folder field, the tilted card fans, and the tap behaviour |
| `js/notes.js` | Notes & Recall: the short-notes deck, the recall check, scratch-to-reveal |
| `js/timer.js` | The focus timer, presets, custom minutes, finish-and-log |
| `js/assistant.js` | The study assistant: offline answers, and the optional Gemini path |
| `js/backup.js` | Export, import, restore sample data, clear all |
| `js/nav.js` | View switching and the two transitions |
| `js/scroll-text.js` | The word-by-word reveal on long text |
| `css/*.css` | One file per area, plus `base.css` for the palette and type |

## The design system

The palette is a dark app window on a warm canvas: ink `#141415`, cream `#F3EFE3`, sage `#C4D0C8`, sky `#BBEBFB`, coral `#F76A56`, sand `#EFE9DA`, violet for the subject split. Type is Barlow Condensed for display, Plus Jakarta Sans for UI text and JetBrains Mono for figures. Rounded cards at 18-24px, heavy uppercase display headings, one accent colour per card so a screen reads as a grid of blocks rather than a list.

The mascot is drawn in the app itself: `mascotArt()` in `js/tiers.js` returns an SVG for each confidence band, so the same character appears in the tiers, the empty states and the mockups in this repo.

## The transitions

`js/nav.js` owns both. The arch is seven rings growing from the bottom centre with the incoming page clipped into the hole; the noodle is four wavy bands that draw across the screen, hand over while the screen is covered, and draw away. They alternate on a fixed counter so the order is predictable, and any navigation that is the same view, mid-transition, or under a reduced-motion preference switches instantly instead.

## The Android app: LockedIn

A single-activity WebView app around the same page, plus the part a browser cannot do: it locks the phone.

- It owns the focus session: start time and minutes in the app's own storage, so leaving the app does not kill the session.
- It draws the lock cover over everything else and keeps its clock in step with the session.
- It asks for two permissions, and neither is a device-admin or accessibility permission: **Usage access** (to know which app is in front) and **Display over other apps** (to draw the cover).
- It receives the hand-off from the web app through `lockedin://focus?minutes=…&subject=…&task=…` and hands the session back when the page returns.

## The assistant

Two layers in `js/assistant.js`. The default is rule-based keyword matching over your own saved numbers, entirely offline: weekly hours against the goal, weakest subject, any subject by name, today's total, the streak, the exam countdown, what to revise next. If you paste a Gemini API key into the card it will also ask Google for a fuller answer; the key stays in this browser's local storage, is never written into the repo or the export, and any failure falls back to the offline answer with a plain sentence saying what happened.

## The docs and mockups in this repository

`docs/screenshots/` holds real captures of every view at phone and laptop width, taken from this code with headless Chrome. `docs/mockups/` holds the composed images used at the top of the README: a phone grid, a laptop frame, an app card and the hero, all built from those captures and the app's own palette and mascot.
