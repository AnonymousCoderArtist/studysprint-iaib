# StudySprint

A smart study planner for students. Log each study session, and the app shows where your week actually went: hours studied in the last 7 days, time per subject, your weakest subject, progress towards your weekly target, and alerts that react to your own data.

**Live app:** https://anonymouscoderartist.github.io/studysprint-iaib/
**Repo:** https://github.com/AnonymousCoderArtist/studysprint-iaib

Made for **IAIB 2026** (Ignite AI Buildathon, upGrad), problem statement **StudySprint - Smart Study Planner**.

No account, no login, no server, no database. Everything you enter is saved in your own browser.

## What it does

You add a session: date, subject, optional topic, minutes studied, and your confidence from 1 to 5. You set your own weekly target in hours. The app turns that into feedback:

- Hours studied in the last 7 days, against your target.
- A per-subject time chart for the last 7 days, plus a day-by-day bar chart of the week.
- Your weakest subject, by lowest average confidence.
- Progress bar towards the weekly goal.
- Alerts built from your data, such as a subject going cold, or hours left to hit the target.
- A focus timer that hands the finished session straight to the add form.
- Exam countdown, study streak, weekly recap, revision list, and a rule-based coach.

## Screenshots

- [Dashboard on a phone](screenshots/dashboard-phone.png)
- [Dashboard on a laptop](screenshots/dashboard-laptop.png)
- [Add session form with validation](screenshots/add-form.png)
- [History with filters](screenshots/history.png)
- [Focus timer](screenshots/timer.png)
- [Backup export and import](screenshots/data-backup.png)

All screenshots use the fictional name Aarav and fictional study data.

## The six required features

| # | Feature | Where it lives |
|---|---|---|
| 1 | Add a study session with validation | `index.html` `#view-add`, `validateEntry()` in `app.js` |
| 2 | Saved history that survives a refresh, browser storage only | `loadSessions()` / `saveSessions()` on `localStorage`, key `studysprint.sessions` |
| 3 | Edit and delete, with everything recalculating | `startEdit()`, `submitForm()`, `deleteSession()` + `confirmDelete()` |
| 4 | Filter or search | `filterSessions()`, filters bar in `#view-history` |
| 5 | Weekly goal plus dashboard with a chart and a progress bar | `renderDashboard()`, `renderChart()`, `renderDayChart()` |
| 6 | At least two smart alerts that react to the data | `buildAlerts()`, rendered into `#alerts` |

**1. Add with validation.** The form rejects a blank subject, a missing date, a future date, a date before 2000, zero or negative minutes, fractional minutes, more than 1440 minutes, and a missing confidence. Each field shows its own error message under the input, and nothing is saved until every field passes. The date picker also refuses future dates at the browser level.

**2. Saved history.** Every session is stored in `localStorage` as JSON, so a refresh, a closed tab, or reopening the app tomorrow keeps everything. There is no backend and no network call anywhere in the app.

**3. Edit and delete.** Each entry has Edit and Delete. Edit loads the entry back into the form, and Save updates it in place. Delete asks for confirmation first. After either one, the dashboard totals, the charts, the weakest subject, the alerts and the recap all recalculate from the new data in the same pass.

**4. Filter and search.** Filter by subject, by a from/to date range, and search across subject and topic text at the same time. The Clear button resets everything. If the From date is after the To date the app says so instead of showing a silent empty list.

**5. Goal and dashboard.** You set the weekly target yourself, in whole hours from 1 to 100. Until you set one, the dashboard shows "set your weekly target below" rather than assuming a number. The dashboard shows hours in the last 7 days against the target, a percentage, a progress bar, a day-by-day chart of the week, and a per-subject chart.

**6. Smart alerts.** Four data-driven alerts, any of which can appear at once:

- "You haven't studied Science for 5 days. Time to revise it!" - fires for any subject untouched for 3 or more days, and clears when you log it again.
- "Maths is your weakest subject right now (average confidence 1/5). Give it 30 minutes today." - fires when your lowest-confidence subject is one you have studied in the last 3 days.
- "You're 3.5 hours short of this week's target." - calculated from this week's total, and replaced by a celebration when you hit the goal.
- "No study logged today yet. Even 20 minutes keeps the streak alive."

## Validation, everywhere input is accepted

- Add form: date present, real, not future, not before 2000; subject present and up to 40 characters; topic up to 60; minutes a whole number from 1 to 1440; confidence 1 to 5. Errors appear inline, one per field.
- Weekly goal: whole hours from 1 to 100, with an inline error and no save until it passes.
- Exam: name and date both required, date sanity-checked.
- Focus timer custom minutes: whole number from 1 to 240. Anything else shows an error and the timer does not start.
- Imported backup: every row is re-validated, bad rows are skipped and reported, and a file that is not a StudySprint backup is refused.
- Name: trimmed, required, 20 characters maximum.

## Works on a phone and on a PC

One layout, no separate app. Tested with a real browser at 320, 360, 390, 414 and 1280 pixels wide: no horizontal scrolling on any view, a bottom navigation bar on phones and a top bar on laptops, and all four screens usable at the narrowest width.

## Data safety (bonus)

The **Your data** card exports everything - sessions, goal, name, exam - as a JSON file, and imports one back. Importing asks first, then replaces the current data, re-validating every row on the way in. Useful when someone clears their browser data or moves to another device, and it works entirely offline.

## Other extras

- **Focus timer:** 15, 25 or 50 minutes, or a custom length. When it ends, the add form opens with the subject and minutes filled in.
- **Exam countdown:** save your next exam and see the days left.
- **Study streak:** consecutive days with at least one session.
- **Weekly recap:** total hours, best day, top subject, and the comparison with the previous week.
- **Revise today:** topics rated 1-2 that you have not touched for 3 or more days.
- **Smart coach:** short tips generated from your own numbers.
- **Animations:** a hand-drawn line-art mascot that jogs while the timer runs, naps on pause, and holds a Done sign, plus a confetti celebration when a session is saved.

## Tech

- Plain **HTML, CSS and JavaScript**. No framework, no build step.
- Data in **localStorage**. No backend, no database, no API keys, no secrets, no analytics, no external requests at runtime.
- One library: the **lottie-web** player, bundled locally, for the confetti celebration.
- All artwork is original for this project and lives in `img/` as optimised WebP.
- Fonts bundled locally: **Baloo 2** and **Nunito** on the home page, **Sora** and **Inter** on the Add, History and Timer pages.
- Everything is local, so the app also runs with no internet connection.
- Hosted on **GitHub Pages**.

## Tools used

- **Instinct** (AI assistant) - helped write, test and review the code and the design.
- **Instinct's AI image generator** - created the original artwork: the ambient background, the hero illustration and the sticker icons.
- **Google Fonts** - Baloo 2, Nunito, Sora and Inter, free SIL Open Font License fonts, bundled locally in `fonts/`.
- **lottie-web** - open-source Lottie player (MIT license), bundled locally in `js/`.
- **LottieFiles free animations** - "Checkmark With Confetti" by Jonas Ester, used under the LottieFiles Simple License, bundled locally in `js/animations.js`.
- **GitHub** - code hosting.
- **GitHub Pages** - live app hosting.
- **Google Chrome** - testing on laptop and phone-sized screens.
- **Node.js** - ran the logic test suite (`test.js`, 60 checks).

No app builder, framework, chart library or other third-party library was used.

## Run it yourself

It is a static site. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

then visit http://localhost:8000.

To run the logic tests:

```bash
node test.js
```

`test.js` covers validation, the week window, per-subject totals, the weakest subject, all four alerts, the streak, filtering and search, the recap, the revision list, the day chart, and backup import validation. 60 checks.

## How it was tested

- 60 automated logic checks in `test.js`.
- Browser runs at 320, 360, 390, 414 and 1280 pixels wide, checking every view for horizontal overflow.
- A full lifecycle run: add two sessions, refresh, edit one, delete the other, refresh again, and confirm the stored data and the dashboard totals match.
- Every form field driven with bad input to confirm it is refused.

## Notes

- All sample data in the app is fictional. No real personal details are used, and the name in the screenshots (Aarav) is fictional.
- "This week" means the last 7 days, including today.
- No passwords, API keys or secrets anywhere in this repo.
