# The challenges, and how each one was solved

The problems list is the bug log. This is the smaller set of things that were hard in a structural way: they needed a different approach, not another patch.

[Back to the README](../README.md) · [Problems](01-problems-we-hit.md) · [What each part did](03-what-each-part-did.md)

---

## Making a transition match a reference exactly

The arch reveal is not a circle that grows. It is seven rings of alternating colour with one shared centre at the bottom of the screen, spacing that scales with the viewport (`max(width × 0.06875, 48px)`), and a radius that must reach the furthest corner (`hypot(width/2, height) + 2`) exactly when the animation ends. Change any of those numbers and the last ring either finishes early or never quite covers.

The rule we settled on: copy the construction, do not reinterpret it. The maths in `js/nav.js` is the reference's maths with the reference's constants, and the only thing this app supplies is the progress value. Two attempts that "adapted" it were rejected before it was rebuilt this way.

## Keeping the outgoing page on screen during the transition

The obvious way to do a full-screen transition is an overlay with a background colour. That is also what makes it feel like a curtain: for half a second the app disappears and comes back.

What the app does instead: it clones the page you are leaving, keeps the clone underneath, and clips the *clone* with a hole that is the same circle the rings use. The new page is underneath the clone, so it is already visible inside the hole. Nothing in the transition paints an opaque background of its own; the only thing on screen is the old page, the rings, and the new page inside them.

The cost is honest: cloning the page is a DOM copy, so frame time during the transition went from about 17.3ms to about 21.6ms. That is the price of the old page staying visible, and it was measured rather than guessed.

## Proving the handover instead of claiming it

"The last frame matches the real page" is not something you can see by eye at 60 frames a second. So it was measured: the animation is slowed with `gsap.globalTimeline.timeScale()`, the exact progress is polled from the DOM, a screenshot is taken at the last overlay frame and another after teardown, and the two are compared pixel by pixel. On the phone the difference is zero. On the desktop it is 0.006% of pixels, all of them the outer ring's last 8px at the extreme corners before full cover.

The same method was used for every visual claim in this repo: drive the real page in headless Chrome over the DevTools protocol with real timers, capture frames, and diff them. Headless Chrome's `--virtual-time-budget` is not usable for this, because it stalls `requestAnimationFrame` and the animations never advance.

## One source of truth for every number

Every figure in the app comes from two objects: the saved sessions and the settings. `computeAnalytics()` in `js/analytics.js` is the only place they are turned into totals, percentages, streaks, tiers and alerts, and every screen reads its output. That is why editing a session updates the dashboard, both charts, the subject list, the tiers, the alerts and the recap in one pass: there is nothing cached to keep in sync.

The trade-off is documented rather than hidden: rounding happens per subject, so the subject split pills can add up to 99 or 101. "Week" means the last seven days, not Monday to Sunday. A streak of zero when today is empty is deliberate.

## Building an Android app around a web page, without a build toolchain

The Android app wraps the same page. There is no framework: the WebView is set up in one activity, and the page is served from a fixed local origin (`https://appassets.local/`) out of the APK's assets rather than from `file://`.

That choice is not cosmetic. The app keeps everything in `localStorage`, and `file://` storage behaviour varies between Android versions and vendors. A stable origin means the data lives in one place, survives app updates, and behaves the same as it does on the web.

The APK is built with the Android build tools directly (`aapt2`, `javac`, `d8`, `zipalign`, `apksigner`) rather than Gradle, which keeps the build to a handful of commands and no project generator.

## Testing an app you cannot run

There was no Android device and no emulator available (the emulator refuses to start without KVM, and the build machine has a single core). So the parts that could be tested were tested hard, and the parts that could not were said out loud rather than glossed over.

- The packaged page was unpacked from the APK, served with the network switched off, and compared against the web build pixel by pixel.
- The scripts that ship inside the APK were run against a fake DOM that behaves like the timer page, covering custom minutes, presets, the default, the web hand-off path, and the restore-on-return path.
- Anything that needed the phone itself - the lock drawing over other apps, storage surviving a real app kill - was reported as unverified and checked by the person holding the phone.

## Local-only data, and the hand-off between two apps

StudySprint has no backend. Sessions live in `localStorage`, the export is a JSON file, and the import re-validates every row and reports what it skipped.

The focus lock is a separate Android app, so the two have to agree without a server. The web app opens `lockedin://focus?minutes=…&subject=…&task=…`; the Android app reads those parameters, owns the session, and the page adopts it back when it returns. Nothing is shared except that URL and the app's own storage.
