# StudySprint

A study planner for students. You log each study session, and StudySprint shows where your week actually went: hours studied in the last 7 days against your own weekly goal, time per subject, your weakest subject, your streak, and alerts that react to your own data.

**Repo:** https://github.com/AnonymousCoderArtist/studysprint-iaib

Made for **IAIB 2026** (Ignite AI Buildathon, upGrad), problem statement **StudySprint - Smart Study Planner**.

No account, no login, no server, no database. Every session you enter stays in your own browser.

## Screens

The app is one page with nine views, reached from the sidebar on a laptop or the bottom bar on a phone.

- **Dashboard.** Study hours in the last 7 days against your goal, with a progress bar and a day-by-day bar chart. Smart alerts and coach. Subject split with a weekly wave chart. Today card with today's minutes against the daily plan, today's own session list, and the revise-today list. Focus timing clock. Study assistant chat.
- **Daily Pace.** The 7-day chart with a daily target line, a pace banner that says whether you are ahead or slowing down, and a weekly recap table.
- **Add Session.** The entry form. The same screen becomes Edit Session when you edit an existing entry.
- **History.** Every saved session, newest first, with search, subject filter and a from/to date range. Each row has Edit and Delete.
- **Subjects.** Total time logged and average confidence, then one row per subject with its time, session count, last studied date and a Sprint button.
- **Priority Tiers.** Subjects grouped by average confidence into Strong, Moderate and Needs Revision, with counts, a detail list per tier and the exam readiness line.
- **Syllabus Map.** Up to five subject pins placed on a map with their confidence, plus a revision priority list ordered from lowest confidence to highest.
- **Focus Timing.** Countdown clock, presets, custom minutes, pause and reset, and the list of sessions already logged today.
- **Backup and Tools.** Export, settings and sample data cards, plus the settings panel with name, weekly goal, exam name and date, export and import, restore sample data and clear all sessions.

## The six required features

| # | Feature | Where it lives |
|---|---|---|
| 1 | Add a study session with validation | `#view-add` in `index.html`, `validateSessionObject()` in `js/state.js` |
| 2 | Saved history that survives a refresh, browser storage only | `loadInitialSessions()` / `saveSessions()` on `localStorage`, key `studysprint_sessions_v1` |
| 3 | Edit and delete, with everything recalculating | `startEditSession()`, the form submit handler, `renderHistory()` and `renderAll()` |
| 4 | Filter or search | `renderHistory()`, filter bar in `#view-history` |
| 5 | Weekly goal plus a dashboard with a chart and a progress bar | `computeAnalytics()`, `renderAll()`, `#week-bar-chart`, `#goal-progress-fill` |
| 6 | At least two smart alerts that react to the data | `computeAnalytics()`, rendered into `#smart-alerts-list` |

**Study assistant, optionally Gemini.** The assistant answers from your own saved numbers with no network at all. If you want fuller answers you can paste a Gemini API key into the assistant card: the key is kept in this browser's local storage only, it is never written into the repo or the export, and it is sent nowhere except Google when you ask a question. With no key, or if the key is rejected, rate-limited or offline, the assistant says what happened and falls back to the saved-session answer, so it is never a dead end.

**1. Add with validation.** The form asks for date, subject, optional topic, minutes and a confidence rating from 1 to 5. It refuses a missing or unreal date, a date before 2000, a future date, a blank subject, a subject over 40 characters, minutes that are not a whole number between 1 and 1440, and a missing confidence. Each field shows its own message under the input, and nothing is saved until every field passes.

**2. Saved history.** Sessions are stored in `localStorage` as JSON, so a refresh, a closed tab or reopening the app tomorrow keeps everything. There is no backend and no network call in the app code.

**3. Edit and delete.** Edit loads the entry back into the form and updates it in place. Delete asks for a confirm tap before removing the row. After either one, the dashboard totals, both charts, the subject list, the tiers, the alerts and the recap are recalculated in the same pass.

**4. Filter and search.** Search runs across subject and topic text, a dropdown filters by subject, and a from/to range filters by date. Clear resets all of it. An empty result says no sessions match and offers the same Clear button.

**5. Goal and dashboard.** You set the weekly target yourself, in hours from 1 to 168 (half hours allowed). The dashboard shows the last 7 days against that target with a percentage, a progress bar, a day-by-day bar chart you can tap per day, and a subject split with each subject's share of the week. The Daily Pace screen puts the same week against a daily target line and adds a recap table.

**6. Smart alerts.** Four alerts built from your saved data, up to three shown at a time:

- A subject untouched for 3 or more days, with the day count.
- How far you are from this week's target, replaced by a target-hit message once you pass it.
- A nudge when nothing has been logged today.
- Your weakest subject, by lowest average confidence.

The coach card also sends you to the timer or the add form depending on what is missing.

## Study assistant

A chat card on the dashboard answers questions about your own saved sessions: weekly hours against the goal, weakest subject, any subject by name, today's total, the streak, the exam countdown, and what to revise next. It is rule-based keyword matching over the local data in `answerQuestion()`. There is no AI API call and nothing leaves the browser.

## Focus timer

15, 25, 45 or 60 minute presets, or a custom length from 1 to 180 minutes. Start, pause, resume, reset, and Finish and Log. When a sprint ends or you finish early, the add form opens with the subject, topic and minutes already filled in, and you only pick a confidence and save.

## LockedIn hand-off

The Focus timer can hand a sprint to LockedIn, the Android app that actually locks the phone. Choose the minutes in Focus (a preset or a custom length), fill in Subject and Topic if you want them logged, then press **Lock my phone (LockedIn app)**. The page opens:

```
lockedin://focus?minutes=<minutes>&subject=<urlencoded>&task=<urlencoded>
```

The scheme and the parameter names are fixed with the Android side, so the app can read them directly. Minutes are the sprint length, and Subject and Topic travel as URL-encoded text; both may be empty. The sprint also starts here, which means nothing breaks for anyone without the app: if LockedIn is not installed the link simply does nothing, and after 1.4 seconds the panel says so in plain words while the sprint keeps running in the browser. That message only disappears when the app really takes over (the tab goes hidden), not when the window merely loses focus.

### Getting the app

**Get LockedIn for Android (APK)** sits right under the hand-off button and downloads `assets/app/lockedin-v37.apk` from this repository, so the download works from the live site with nothing outside it. It is **Android only**; there is no iOS build.

- The APK is signed and installs over older LockedIn builds, keeping the timetable and streak.
- LockedIn needs **Usage access** (to see which app is in front) and **Show over other apps** (to draw the lock screen). It asks for both on first run, and neither is a device-admin or accessibility permission.
- The first tap on the hand-off may show an **"Open with"** prompt. Choose LockedIn and the sprint opens in the app.
- Android may warn that the APK is from an unknown source. That warning is normal for an app installed outside the Play Store.

## Tiers, sprints and the map

Subjects are grouped by average confidence: Strong at 4 and above, Moderate between 2.5 and 4, Needs Revision at 2.5 and below. Every subject row in Tiers and in Subjects has a Sprint button that pre-fills the timer with that subject.

## Data and backup

- **Export** downloads a JSON file with your sessions and settings.
- **Import** reads that file back. Every row is re-validated, bad rows are skipped, and the screen reports how many were imported and why any were skipped. A file that is not a StudySprint backup is refused.
- **Restore Sample Data** and **Clear All Sessions** let you try the demo or the empty state.
- The very first load seeds eight sample sessions and default settings (student Riya, 10 hour goal, Board Exams in 42 days) so the dashboard is not blank.

## Validation everywhere input is accepted

- Add and edit form: date, subject, topic, minutes and confidence as described above, with one inline message per field.
- Settings: weekly goal from 1 to 168 hours, exam date checked as a real calendar date, name up to 40 characters, exam name up to 50.
- Timer custom minutes: clamped to 1 to 180.
- Imported backup: every row re-validated, invalid rows skipped and counted.

## Phone and desktop

One layout, no separate app. The stylesheet switches at 1100px and again at 760px. On a wide screen you get the slim sidebar and the desktop top bar. Under 760px the sidebar and top bar are replaced by a mobile header and a floating bottom navigation bar, and every view stacks into a single column.

## Files

- `index.html` holds the markup for all ten views, the settings panel and the SVG charts.
- `styles.css` holds the whole design: the bento dashboard, the cards, the clock, the sheet screens and both breakpoints.
- `js/` holds the JavaScript, one file per concern. They are plain scripts, not modules, so the page still works when `index.html` is opened straight from disk. They load in this order:
  - `state.js` - storage keys, date helpers, sample data, load and save, session validation.
  - `analytics.js` - `computeAnalytics()` and the dashboard numbers.
  - `dashboard.js` - `renderAll()` and the dashboard cards, chart and alerts.
  - `tiers.js` - the priority tiers field, the hover fan and the subject art.
  - `nav.js` - view switching, the pebble and noodle transitions, the phone's more sheet.
  - `settings.js` - the settings panel.
  - `session-form.js` - the add and edit form and the confidence buttons.
  - `history.js` - the history list, its filters and the focus stats.
  - `timer.js` - the real clock, the dashboard dial and the focus timer.
  - `assistant.js` - the assistant's offline answer, the optional Gemini path and the key field.
  - `backup.js` - export and the sample data reset.
  - `scroll-text.js` - the grey pills that turn into real text on scroll.
  - `quiz.js` - the quiz bank and topic rows.
  - `notes.js` - the short notes deck, the note editor and the recall check.
  - `subjects.js` - the subject detail panel and its paint reveal.
  - `boot.js` - the first render.
- `assets/app/lockedin-v37.apk` is the Android app the Focus hand-off opens, served straight from the site.
- `assets/illustrations/` and `assets/tiers/` hold the drawn panel art and the tier thumbnails.

## Tech

- Plain HTML, CSS and JavaScript. No framework, no build step.
- Data in `localStorage`. No backend, no database, no API keys, no secrets, no analytics, and no network calls in the app code.
- Three libraries and asset sets load from CDNs in `index.html`: Google Fonts, Lucide icons and GSAP. Everything else is local, but the page needs an internet connection to fetch those three.

## Tools used

- **Instinct image generation** - the six hand-drawn panel illustrations in `assets/illustrations/` were generated with an AI image model, then cut out and tinted locally.
- **Instinct** (AI assistant) - helped write, review and test the code and the design, and wrote this README.
- **Google Fonts** - Plus Jakarta Sans, Barlow Condensed and JetBrains Mono, free fonts served from fonts.googleapis.com.
- **Lucide** - open-source icon set, loaded from unpkg.
- **GSAP 3.12.5** - animation library, loaded from cdnjs, used for the card entrance, the bar chart animation and the page transitions.
- **GitHub** - code hosting.
- **GitHub Pages** - live app hosting.
- **Google Chrome** - testing the app on laptop and phone-sized windows.

## Run it

It is a static site. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000. Keep the folder structure as it is, since `index.html` loads `styles.css` from the same directory and the scripts from `js/`.

## Notes

- Sample data is fictional: the subjects, the sessions and the exam are made up. The name in Settings starts as the app owner's own name and can be changed to anything there.
- "This week" means the last 7 days, including today.
- Clearing all sessions leaves the empty state; Restore Sample Data brings the demo back.
- No passwords, API keys or secrets anywhere in this repo.
