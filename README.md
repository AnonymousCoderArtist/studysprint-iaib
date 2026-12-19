# StudySprint

Made for the IAIB 2026 hackathon.

<p align="center"><img src="docs/mockups/logo.png" width="120" alt="StudySprint logo"></p>

Log every study session and see where your week actually went: hours against your own weekly goal, time per subject, your weakest subject, your streak, and alerts that react to your own data. One page, no account, no server. There is also an Android app that locks your phone for a focus sprint and hands the session back when it ends.

![StudySprint dashboard](docs/mockups/hero.png)

![Works on every screen, and a real Android app](docs/mockups/every-screen-android.png)

Both scenes are drawn in the app's own ink-and-gouache style, with the real screens inside the devices: the same app on a laptop and on a phone, and a real Android app you can install from the link further down.

## How to use it

Everything is stored in this browser on this device. There is no account, no login and no server, and nothing you type leaves the browser unless you export it.

**Add a study session.** Open Add Session (the + in the sidebar, the + Add Session button on the dashboard, or the + tab on the phone). Fill in Date, Minutes (1 to 1440), Subject and, if you want, Topic. Then pick a Confidence from 1 to 5: Low, Shaky, Okay, Good, Solid. All four required fields have to be filled or the form names what is missing and saves nothing. Save Session stores it and takes you back to the dashboard, which recalculates straight away: hours in the last 7 days, the goal percentage, the seven day bars, the subject split, the weakest subject, the tiers and the alerts.

What confidence does: it is your own rating of how well you know that topic. Each subject's sessions are averaged, and that average is what the priority tiers, the weakest subject card and the weak subject alert read. Rate a session low and the app tells you to revise that subject.

**Set your goals.** The numbers you set live in Settings, which opens from the avatar at the top left, the gear on the phone header, or the goal pill on the dashboard.
- Student Name: used in the greeting, the avatar initial and the assistant's opening line.
- Weekly Goal in hours, 1 to 168, half hours allowed. The goal card, its percentage and the daily plan all use it. The daily plan is the weekly goal divided by seven, so 10 hours a week reads as about 1h 26m a day.
- Exam Name and Exam Date: the countdown pill in the top bar ("Board Exams • 42d") and the "42d to Board Exams" chip in the Today card.
Save Settings and the whole app re-renders with the new values.

**Priority Tiers.** This screen sorts your subjects into three folders by average confidence: Strong, Moderate and Needs Revision, each with a count. Hover a folder, or tab to it, and the subjects inside fan out of its top edge; move away and they fold back. Click a folder to pop its subjects out as a list, and click a subject there to open its detail. Click anywhere else or press Escape to close it.

**Focus timer.** In Focus Timing, pick 15, 25, 45 or 60 minutes, or type any number from 1 to 180 and press Set. Start Sprint begins the countdown, Pause holds it, Reset puts it back to the top. Finish & Log, or the timer reaching zero, opens Add Session with today's date, the minutes you ran and the subject and topic you typed on the timer, so all that is left is your confidence. The clock inside the dashboard dial is the real time of day.

The LockedIn handoff: "Lock my phone" opens the LockedIn Android app with the same minutes, subject and task, if that app is on the device. If it is not installed, the app says so in plain words and the sprint carries on in the browser. The APK link is under that button.

**Study assistant.** The assistant answers from your own saved logs, with no key and no network call: weekly hours, weakest subject, subjects you have not touched, your streak, today's plan, and the exam countdown. Type a question or tap one of the three suggestion chips. If the question is outside what your logs hold, it says what is missing instead of inventing an answer.

Gemini is optional. Connect Gemini opens a field for your own Gemini API key. With a key, the question goes to Gemini along with your saved numbers so it can answer more freely; if that call fails, the assistant says what went wrong and answers from your logs anyway. The key is kept in this browser only and never goes into the repo. Remove deletes it.

**Notes and recall.** Notes & Recall lists one row per topic you have logged. Click a topic and the right pane gives you three things:
- your note for that topic: type, then Save note. It stays on this device.
- a deck of short revision cards: scroll inside the pane and the deck flips, peeling one card off at a time. Edit on a card changes its title and text.
- a recall check: one multiple choice question, then Reveal answer, or scratch the cover away with the mouse or a finger to uncover it. The score sets that topic's confidence, which is what keeps the tiers and the weakest subject honest. For a topic with no question written yet, you rate yourself 1 to 5 instead.

**History.** History lists every saved session, newest first, with the total. Search by subject or topic, filter by subject, narrow the range with From and To, and Clear resets the filters. Edit on a row loads that session into the Add Session form and the button becomes Update Session. Delete turns that row into Confirm and Cancel, so nothing is removed until you tap Confirm. Everything recalculates.

**Backup and restore.** Backup & Tools has an export card, a settings card and a sample data card; the full set of buttons is in the Backup & Data section inside Settings. Export JSON downloads every session as one file. Import JSON reads a file back, validates every row, and skips and counts the bad ones in the report under the buttons. Restore Sample Data brings the demo sessions back. Clear All Sessions empties the app and shows the empty state. Since there is no account, clearing your browser data clears the sessions too, so export first if you care about them.

**On a phone.** Under 760px the sidebar becomes a bottom bar: Dashboard, Daily Pace, Add, Focus Timer, Notes, History. The other three screens, Subjects, Priority Tiers and Backup & Tools, are behind the grid button in the header, under More screens.

A look at the app first: the dashboard on a phone and on a laptop, captured from this code.

| | |
|---|---|
| ![Dashboard on a phone](docs/screenshots/phone/dashboard.jpg) | ![Dashboard on a laptop](docs/screenshots/desktop/dashboard.jpg) |
| **On a phone** | **On a laptop** |

## How to download and use it

**Android app.** [Download the APK](https://drive.google.com/file/d/1_JLn2uTftrSXaZIq2L-oYX4s0BW1Jz7z/view?usp=sharing) (Android 7 and up), open it on the phone, allow install from this source, and it installs as one app: StudySprint plus the LockedIn focus lock.

**Get LockedIn for Android (APK)** sits right under the hand-off button in Focus Timing, and it opens the current build on Google Drive: [StudySprint-LockedIn-v46.apk](https://drive.google.com/file/d/1_JLn2uTftrSXaZIq2L-oYX4s0BW1Jz7z/view?usp=sharing). It is **Android only**; there is no iOS build.

- The APK carries both halves in one install: the StudySprint page and the LockedIn focus lock.
- It is signed and installs over older builds, keeping your sessions, timetable and streak.
- LockedIn needs **Usage access** (to see which app is in front) and **Show over other apps** (to draw the lock screen). It asks for both on first run, and neither is a device-admin or accessibility permission.
- The first tap on the hand-off may show an **"Open with"** prompt. Choose LockedIn and the sprint opens in the app.
- Android may warn that the APK is from an unknown source. That warning is normal for an app installed outside the Play Store.

**Live web app.** https://anonymouscoderartist.github.io/studysprint-iaib/ opens in any browser. Nothing to install, no login, no account. (GitHub Pages has to be enabled on the repository for this URL to serve; if it shows GitHub's 404 page, that setting is still off.)

**On a phone.** Open that link in the phone's browser, then add it to the home screen: on iPhone, Share then Add to Home Screen; on Android Chrome, the three dot menu then Add to Home screen. It then opens from the home screen like a shortcut to the page. The site has no installable manifest, so this is a shortcut rather than an app store install, and the sessions stay in that phone's browser storage.

**Locally from the repo.**

```bash
git clone https://github.com/AnonymousCoderArtist/studysprint-iaib.git
cd studysprint-iaib
```

Then either open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

and visit http://localhost:8000. Both ways work: the scripts are plain files, not modules, so opening the page straight from disk is fine. Keep the folder structure as it is, since `index.html` loads the thirteen stylesheets from `css/` and the sixteen scripts from `js/`.

Fonts, icons and the animation library come from CDNs, so the page wants an internet connection for those. Without it the app still works and saves sessions, with fallback fonts and no icon glyphs.

| | |
|---|---|
| **Web app** | Plain HTML, CSS and JavaScript, no build step. Nine views, one page. |
| **Android app** | StudySprint + LockedIn in one APK: the same page in a WebView, plus the focus lock. |
| **Download** | [StudySprint-LockedIn-v46.apk](https://drive.google.com/file/d/1_JLn2uTftrSXaZIq2L-oYX4s0BW1Jz7z/view?usp=sharing) (Android 7 and up) |
| **Repo** | https://github.com/AnonymousCoderArtist/studysprint-iaib |
| **Made for** | IAIB 2026 (Ignite AI Buildathon, upGrad), problem statement **StudySprint - Smart Study Planner** |

## Documentation

### The six required features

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

### Study assistant

A chat card on the dashboard answers questions about your own saved sessions: weekly hours against the goal, weakest subject, any subject by name, today's total, the streak, the exam countdown, and what to revise next. It is rule-based keyword matching over the local data in `answerQuestion()`. There is no AI API call and nothing leaves the browser.

### Focus timer

15, 25, 45 or 60 minute presets, or a custom length from 1 to 180 minutes. Start, pause, resume, reset, and Finish and Log. When a sprint ends or you finish early, the add form opens with the subject, topic and minutes already filled in, and you only pick a confidence and save.

### LockedIn hand-off

The Focus timer can hand a sprint to LockedIn, the Android app that actually locks the phone. Choose the minutes in Focus (a preset or a custom length), fill in Subject and Topic if you want them logged, then press **Lock my phone (LockedIn app)**. The page opens:

```
lockedin://focus?minutes=<minutes>&subject=<urlencoded>&task=<urlencoded>
```

The scheme and the parameter names are fixed with the Android side, so the app can read them directly. Minutes are the sprint length, and Subject and Topic travel as URL-encoded text; both may be empty. The sprint also starts here, which means nothing breaks for anyone without the app: if LockedIn is not installed the link simply does nothing, and after 1.4 seconds the panel says so in plain words while the sprint keeps running in the browser. That message only disappears when the app really takes over (the tab goes hidden), not when the window merely loses focus.

The install and setup steps are in [How to download and use it](#how-to-download-and-use-it).

### Tiers, sprints and the map

Subjects are grouped by average confidence: Strong at 4 and above, Moderate between 2.5 and 4, Needs Revision at 2.5 and below. Every subject row in Tiers and in Subjects has a Sprint button that pre-fills the timer with that subject.

### Data and backup

- **Export** downloads a JSON file with your sessions and settings.
- **Import** reads that file back. Every row is re-validated, bad rows are skipped, and the screen reports how many were imported and why any were skipped. A file that is not a StudySprint backup is refused.
- **Restore Sample Data** and **Clear All Sessions** let you try the demo or the empty state.
- The very first load seeds eight sample sessions and default settings (student Riya, 10 hour goal, Board Exams in 42 days) so the dashboard is not blank.

### What the app does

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

### How the numbers work

Every figure on the dashboard comes from two things: the saved sessions list and the settings object. Both live in `localStorage`. Nothing is cached separately, nothing is estimated, and no number comes from a server. `computeAnalytics()` in `js/analytics.js` is the only place these are calculated; every screen reads its output.

Two conventions before the formulas:

- **"Week" means the last seven days**: today and the six days before it (`weekStart = today - 6`). It is a rolling window, not Monday to Sunday. A session stays in it until it is seven days old.
- **A session has one subject and one duration.** All of its minutes go to that subject. Nothing is split or shared between subjects.

#### Weekly total and the percentage of the goal

```
weekMinutes = Σ s.minutes        for sessions with (today - 6) ≤ s.date ≤ today
goalMinutes = 60 × weeklyGoalHours
goalPct     = min(100, round(100 × weekMinutes / goalMinutes))      (0 if no goal is set)
```

Plain language: add up the minutes of every session inside the last seven days, then divide by the weekly goal in minutes. The default goal is 10 hours, so `goalMinutes = 600`.

The badge is capped at 100%: logging double your goal still shows `100%`. The real total is never hidden, because the celebrate alert and the "Weekly: X" pill print the actual minutes.

#### The daily plan, and today against it

```
dailyGoalMins = goalMinutes / 7
dayPct        = min(100, round(100 × day.minutes / dailyGoalMins))    (90 minutes used when no goal is set)
```

The per-day target is simply the weekly goal spread evenly across seven days, so a 10 hour goal is 1 hour a day. Each day circle on the dashboard shows that day's minutes as a percentage of the daily target, capped at 100.

The bar chart is a different scale on purpose: bar height is relative to your best day of the week (`80 × day.minutes / max(day.minutes)`, with a 10% floor so a small day is still visible), because it is there to show shape. The dotted "Daily goal" line across the chart is the real `dailyGoalMins`.

#### The pace banner

```
avgDailyMins  = weekMinutes / 7
dailyGoalMins = goalMinutes / 7
neededToday   = max(15, round(dailyGoalMins - todayMinutes))
```

| Condition, checked in this order | Banner |
| --- | --- |
| no sessions at all | "Log sessions to track pace" |
| `weekMinutes ≥ goalMinutes` | "Weekly target crushed! Keep up the pace!" |
| `avgDailyMins < 0.85 × dailyGoalMins` | "You're slowing down. Aim for X more today" where `X = neededToday` |
| otherwise | "Keep up the pace!" |

The `0.85` and the 15 minute floor are judgement calls, not derived from anything. They exist so the banner does not nag on a small shortfall and never asks for a token 3 minutes.

#### Subject split percentages

```
share(subject) = round(100 × weekMinutes(subject) / weekMinutes)
```

Only subjects with minutes inside the seven-day window appear, largest first. Each share is rounded on its own, so the pills can add up to 99 or 101. That is rounding, not lost data.

#### Confidence, and the weakest subject

A session's confidence is the 1 to 5 rating you gave it, unless that topic has since been rated in Recall. A Recall rating is stored per topic and takes priority, because it is the newer evidence about the same material:

```
conf(s)        = recallStore[s.topic].value   if the topic has a Recall rating
               = s.confidence                 otherwise
avgConfidence  = Σ conf(s) / count(s)          over all sessions of that subject, all time
daysSince      = today - lastDate(s)           in whole days
weakest        = subject with the lowest avgConfidence
                 tie broken by the longest daysSince
```

There is no absolute cut-off for "weak". The weakest subject is the lowest of your own subjects, even if every one of them sits at 4.5 out of 5. The Needs Revision list does use cut-offs: a subject qualifies if `avgConfidence ≤ 3.5`, or it has not been studied for `3` days or more, or it is the weakest. Tiers use the same confidence figure with their own bands (Strong at 4 and above, Moderate between 2.5 and 4, Needs Revision at 2.5 and below).

#### Top subject for the week

The subject with the most minutes inside the seven-day window. Ties keep the order the subjects were first seen in the session list. If nothing was studied in the window, the card shows a dash rather than a name.

#### The streak

```
streak = number of consecutive days, ending today, that each have at least one session
```

Walk backwards from today while the day has a session; stop at the first empty day. A missed today means a streak of `0`, even if you studied every day before it. That is a deliberate, strict reading of "streak" rather than a bug: the number claims consecutive days up to and including today. The Focus tab has a second, separate streak over focus sprints that does allow today to be empty before it starts counting.

#### Smart alerts

Five rules, evaluated in this order. The dashboard shows the first three.

| Rule | Condition | Message |
| --- | --- | --- |
| untouched subject | some subject has `daysSince ≥ 3`; the longest-untouched one is used | "You haven't studied X for N days. Time to revise it!" |
| target hit | `weekMinutes ≥ goalMinutes` and a goal is set | "Target hit! X logged vs your Yh goal." |
| target short | a goal is set, sessions exist, and the target is not hit | "You're X short of this week's target." where `X = max(0, goalMinutes - weekMinutes)` |
| nothing today | sessions exist and `todayCount = 0` | "Nothing logged today. Start a quick sprint." |
| weakest subject | any subject exists | "Weakest subject: X (Y/5 confidence)." |

The three day mark, and showing the single longest-untouched subject instead of a list, are judgement calls. Every one of these reads only your own saved sessions and settings; none of them needs a network call.

#### The focus timer hand-off, and how those minutes reach the totals

```
on natural completion:  minutes = round(timerTotalMs / 60000)                    (the planned length)
on Finish while running: minutes = round((timerTotalMs - timerRemainingMs) / 60000) (elapsed, minimum 1)
```

The timer does not write a session by itself. When it ends, or when you press Finish, it opens the Add form with the date set to today, the subject and task you typed on the timer screen, and the minutes worked out as above. You still rate confidence and press Save. Only then does the session join `sessions`, and only then do those minutes appear in the weekly total, today's total, the streak and the charts. The minutes field stays editable, so a 25 minute sprint counts as whatever you save.

Timer lengths are clamped to 1 to 180 minutes, and a saved session's minutes to 1 to 1440.

#### The exam countdown

```
examDaysLeft = diffDays(today, settings.examDate)
```

Both dates are turned into whole days since the epoch in UTC before subtracting, so daylight saving and time zones cannot shift the answer by a day. A fresh install sets `examDate` to today plus 42 days as demo data. No date means the card reads "exam: not set"; a date in the past reads "exam passed".

#### How durations are printed

`formatDuration()` rounds to whole minutes and prints `45m` below an hour, `2h 45m` above it, and `0m` for zero. Every duration on screen goes through it, so the same session reads the same everywhere.

### Validation everywhere input is accepted

- Add and edit form: date, subject, topic, minutes and confidence as described above, with one inline message per field.
- Settings: weekly goal from 1 to 168 hours, exam date checked as a real calendar date, name up to 40 characters, exam name up to 50.
- Timer custom minutes: clamped to 1 to 180.
- Imported backup: every row re-validated, invalid rows skipped and counted.

### Phone and desktop

One layout, no separate app. The stylesheet switches at 1100px and again at 760px. On a wide screen you get the slim sidebar and the desktop top bar. Under 760px the sidebar and top bar are replaced by a mobile header and a floating bottom navigation bar, and every view stacks into a single column.

### What makes it different

- One page, no account, no server. Every session and setting stays in the browser on that device until you export it.
- Your confidence ratings do the sorting: they set the priority tiers, the weakest subject card and the smart alerts, so the app points at what to revise instead of just totalling hours.
- The Android app is part of the loop, not a wrapper: it locks the phone for the length of the sprint and hands the session back when it ends.
- The study assistant answers from your own logs with no key and no network call. Gemini is optional, with your own key, and the app still answers from the logs if that call fails.
- One stylesheet, from a 390px phone to a wide laptop: the sidebar and top bar become a bottom bar and a mobile header, and nothing is a separate mobile build.

### The build journey

[The problems we hit](docs/01-problems-we-hit.md) · [The challenges and how they were solved](docs/02-challenges.md) · [What each part of the build did](docs/03-what-each-part-did.md)

### Still in development

> **Still in development.** StudySprint is being built for IAIB 2026 and is not finished. Features are still changing and bugs may occur. Please report anything that looks wrong rather than working around it.

### Files

- `index.html` holds the markup for all ten views, the settings panel and the SVG charts.
- `css/` holds the stylesheet, sliced in source order and loaded in this order. The cascade depends on the order, so the files are not interchangeable:
  - `base.css` - tokens, the reset and base type.
  - `shell.css` - pills, avatar slots and the weekly recap card.
  - `layout.css` - the desktop shell, sidebar, workspace and the views.
  - `dashboard.css` - the bento grid, the study hours card, the clock card and the assistant card.
  - `sheets.css` - the split sheets, session setup and the daily pace graph.
  - `forms.css` - form fields and controls.
  - `tiers.css` - priority tiers, the fan arc and the page transition.
  - `panels.css` - panel headings, the subjects panel, the tier detail and the settings panel.
  - `phone.css` - the tablet and phone breakpoints.
  - `history.css` - the history list and the assistant typing indicator.
  - `field.css` - the priority tiers field and its folder rows.
  - `recall.css` - the recall check, scroll text and keyword chips.
  - `notes.css` - notes, subject detail, the short notes deck, the scratch reveal, the LockedIn hand-off and the Gemini key panel.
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

### Tech

- Plain HTML, CSS and JavaScript. No framework, no build step.
- Data in `localStorage`. No backend, no database, no API keys, no secrets, no analytics, and no network calls in the app code.
- Three libraries and asset sets load from CDNs in `index.html`: Google Fonts, Lucide icons and GSAP. Everything else is local, but the page needs an internet connection to fetch those three.

### Tools used

- **Instinct image generation** - the six hand-drawn panel illustrations in `assets/illustrations/` were generated with an AI image model, then cut out and tinted locally.
- **Instinct** (AI assistant) - helped write, review and test the code and the design, and wrote this README.
- **Google Fonts** - Plus Jakarta Sans, Barlow Condensed and JetBrains Mono, free fonts served from fonts.googleapis.com.
- **Lucide** - open-source icon set, loaded from unpkg.
- **GSAP 3.12.5** - animation library, loaded from cdnjs, used for the card entrance, the bar chart animation and the page transitions.
- **GitHub** - code hosting.
- **GitHub Pages** - intended live hosting. Not enabled on the repository yet, so the URL above still returns GitHub's 404 page.
- **Google Chrome** - testing the app on laptop and phone-sized windows, and capturing every screenshot and mockup in `docs/` from the running app.

### Notes

- Sample data is fictional: the subjects, the sessions and the exam are made up. The name in Settings starts as the app owner's own name and can be changed to anything there.
- "This week" means the last 7 days, including today.
- Clearing all sessions leaves the empty state; Restore Sample Data brings the demo back.
- No passwords, API keys or secrets anywhere in this repo.

## Every screen

Every view, twice: first as a scene drawn in the app's style with the real screen inside the device, then as a plain screenshot taken from this code at both widths. The scenes are generated artwork; the screens inside them and the screenshots are the running app.

Three wide shots to start: the web app in a laptop frame, two phones side by side, and the Android app.

![The web app in a laptop frame](docs/mockups/laptop.png)

![Two phones side by side](docs/mockups/phones.png)

![The Android app](docs/mockups/app.png)

### Desktop views

The ten views at laptop width, each in its own illustrated scene.

| | |
|---|---|
| ![Dashboard](docs/mockups/views-desktop/dashboard.png) | ![Add Session](docs/mockups/views-desktop/add.png) |
| **Dashboard** | **Add Session** |
| ![History](docs/mockups/views-desktop/history.png) | ![Notes & Recall](docs/mockups/views-desktop/notes.png) |
| **History** | **Notes & Recall** |
| ![Syllabus Map](docs/mockups/views-desktop/points.png) | ![Subjects](docs/mockups/views-desktop/subjects.png) |
| **Syllabus Map** | **Subjects** |
| ![Priority Tiers](docs/mockups/views-desktop/categories.png) | ![Daily Pace](docs/mockups/views-desktop/operations.png) |
| **Priority Tiers** | **Daily Pace** |
| ![Backup & Tools](docs/mockups/views-desktop/tools.png) | ![Focus Timing](docs/mockups/views-desktop/timer.png) |
| **Backup & Tools** | **Focus Timing** |

### Phone views

The same ten views at phone width. Two to a row so each screen stays big enough to read.

| | |
|---|---|
| ![Dashboard](docs/mockups/views/dashboard.png) | ![Add Session](docs/mockups/views/add.png) |
| **Dashboard** | **Add Session** |
| ![History](docs/mockups/views/history.png) | ![Notes & Recall](docs/mockups/views/notes.png) |
| **History** | **Notes & Recall** |
| ![Syllabus Map](docs/mockups/views/points.png) | ![Subjects](docs/mockups/views/subjects.png) |
| **Syllabus Map** | **Subjects** |
| ![Priority Tiers](docs/mockups/views/categories.png) | ![Daily Pace](docs/mockups/views/operations.png) |
| **Priority Tiers** | **Daily Pace** |
| ![Backup & Tools](docs/mockups/views/tools.png) | ![Focus Timing](docs/mockups/views/timer.png) |
| **Backup & Tools** | **Focus Timing** |

### Screenshots

Straight captures from this code, no scene around them: 390x844 for the phone and 1280x800 for the laptop.

#### Phone

| | |
|---|---|
| ![Dashboard](docs/screenshots/phone/dashboard.jpg) | ![Add Session](docs/screenshots/phone/add.jpg) |
| **Dashboard** | **Add Session** |
| ![History](docs/screenshots/phone/history.jpg) | ![Notes & Recall](docs/screenshots/phone/notes.jpg) |
| **History** | **Notes & Recall** |
| ![Syllabus Map](docs/screenshots/phone/points.jpg) | ![Subjects](docs/screenshots/phone/subjects.jpg) |
| **Syllabus Map** | **Subjects** |
| ![Priority Tiers](docs/screenshots/phone/categories.jpg) | ![Daily Pace](docs/screenshots/phone/operations.jpg) |
| **Priority Tiers** | **Daily Pace** |
| ![Backup & Tools](docs/screenshots/phone/tools.jpg) | ![Focus Timing](docs/screenshots/phone/timer.jpg) |
| **Backup & Tools** | **Focus Timing** |

#### Laptop

| | |
|---|---|
| ![Dashboard](docs/screenshots/desktop/dashboard.jpg) | ![Add Session](docs/screenshots/desktop/add.jpg) |
| **Dashboard** | **Add Session** |
| ![History](docs/screenshots/desktop/history.jpg) | ![Notes & Recall](docs/screenshots/desktop/notes.jpg) |
| **History** | **Notes & Recall** |
| ![Syllabus Map](docs/screenshots/desktop/points.jpg) | ![Subjects](docs/screenshots/desktop/subjects.jpg) |
| **Syllabus Map** | **Subjects** |
| ![Priority Tiers](docs/screenshots/desktop/categories.jpg) | ![Daily Pace](docs/screenshots/desktop/operations.jpg) |
| **Priority Tiers** | **Daily Pace** |
| ![Backup & Tools](docs/screenshots/desktop/tools.jpg) | ![Focus Timing](docs/screenshots/desktop/timer.jpg) |
| **Backup & Tools** | **Focus Timing** |

That is the whole app: ten views, one page, and the same layout from a phone to a laptop.
