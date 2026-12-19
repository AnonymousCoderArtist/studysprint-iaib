# Problems we hit

A record of the things that actually went wrong while building StudySprint, what the symptom looked like, what was really causing it, and what fixed it. Nothing here is theoretical: every entry cost a build round and was caught by looking at the screen, not by reading the code.

[Back to the README](../README.md) · [Challenges](02-challenges.md) · [What each part did](03-what-each-part-did.md)

---

## 1. The tier cards hid behind the folder band

**Symptom.** In Priority Tiers the subject cards sat *under* the coloured band, so the band's label was readable but the cards were mostly gone. Raised later on request, the cards then nearly touched the heading on a short laptop window.

**Cause.** Paint order. The band and its label were painted before the cards, so the cards covered the text; flipping it the other way buried the cards completely. There was no position that worked until the cards were deliberately tucked behind the band's bottom edge and lifted by the right amount.

**Fix.** The band paints over the card bottoms, and the cards are lifted by two thirds of their height instead of half. On a short window (1366x768, about 681px of viewport) that lift is clamped so the card tops stop 18px short of the heading instead of 2.5px.

## 2. The arch transition: three separate bugs in one animation

**Symptom.** The reveal looked wrong in three different ways across three rounds: the rings and the hole were not concentric, the hole's centre moved with the incoming section, and the area outside the rings went black instead of showing the page you came from.

**Cause.** Three independent mistakes. The clip circle was centred on the section that was sliding in rather than on the rings. The rings were drawn from the floor while the clip came from the top. And the overlay painted its own background, so anything outside the rings was a black plate instead of the outgoing page.

**Fix.** One centre for everything: the bottom centre of the viewport. The hole radius *is* the innermost ring's radius, so the new page fills the hole exactly and no empty cream ring shows. The overlay paints no background of its own; the outgoing page is snapshotted and stays visible outside the rings while the new page shows inside the hole.

## 3. The page jumped at the handover ("goes full screen then comes to its place")

**Symptom.** At the end of the arch the incoming page appeared full screen for a moment and then snapped into its layout.

**Cause.** The outgoing snapshot was a single element with `inset: 0`, and its clip hole was centred on the *snapshot box*. On a phone the page is 2231px tall, so the hole sat about 1400px below the bottom of the screen: the old page covered the hole the whole way and the new page only appeared when the overlay was torn down. On desktop the same bug was a 16px offset.

**Fix.** A viewport-sized wrapper carries the mask, and the cloned page sits inside it at its real position and full height. The clone is inserted only after the view switch (the view switch toggles document-wide classes that were corrupting the clone), and the overlay is removed two animation frames after the last frame, so the final frame is painted first.

**Measured.** Last overlay frame against the frame after teardown: phone 390x844 mean difference 0.000, max 0, 0.000% of pixels changed. Desktop 1280x813 mean 0.006, 0.006% of pixels changed, and that residue is the last 8px of the outermost ring at the two extreme corners before full cover.

## 4. A transition disappeared

**Symptom.** "Why did u remove the other transition, both should be there."

**Cause.** The app once had two transitions that alternated. When the wipe was consolidated into a single one, the second was deleted along with it. Nothing in the history showed a per-navigation split: one transition served every navigation until it was replaced.

**Fix.** The second transition (the noodle) was restored from the commit before the consolidation, and the two now alternate in a fixed order rather than randomly: noodle first, then the arch, then the noodle again. The counter lives in memory, so a reload starts on the noodle.

## 5. The answer reveal was a thin strip

**Symptom.** The answer under a recall question read as a small horizontal band, not a card.

**Cause.** The answer card was 78px tall in its locked state with 14px padding and sat 10px *below* the question card, so it looked like a footnote to the question.

**Fix.** It is now a real card: 138-150px tall, 18-20px padding, bigger tag and body text, and it overlaps the question card by 30px. The question card gets 46px of bottom padding when revealed so the overlap covers empty space and never the last answer option.

## 6. Small type in the Weekly Recap

**Symptom.** The recap's labels were set `nowrap` at 12px next to a large figure, so the figure was squeezed and the labels felt detached from it.

**Cause.** The label was sized to never wrap, which forced the figure to shrink to make room.

**Fix.** Labels to 14px at weight 800 with tighter leading, supporting line to 13px and allowed to wrap, and the text block capped at half the card so the figure gets the rest. The figure's auto-shrink now measures the real text block instead of estimating it from `scrollWidth`.

## 7. Tapping a tier card left it stuck open

**Symptom.** A tap on a tier row opened the cards and they stayed open, or closed and immediately reopened.

**Cause.** On touch, focus fires before click, so the row was already open when the click handler ran and toggled it again.

**Fix.** The click handler ignores the click that belongs to the same tap that opened the row, using a short timestamp window, and the row only closes on a second, separate tap.

## 8. A custom 5-minute sprint locked the phone for 25

**Symptom.** Typing 5 in Custom Minutes and starting a sprint locked for 25 minutes.

**Cause.** The page only applies a typed number when **Set** is pressed. The app read the dial's readout at the moment of the tap, which still said 25:00, and took that as the session length.

**Fix.** The app now presses the page's own **Set** first, so the page and the lock agree on one number, then reads the dial and clamps to 1-180. The cover's clock is fed the same number and updates as the session counts down.

## 9. The session vanished when you left the app

**Symptom.** Start a sprint, switch to another app, come back: a fresh timer, not running, and the old one dead a minute in.

**Cause.** The session was never owned by the app. It lived only in the page's JavaScript, and the phone's battery manager tears the page down when the app goes to the background. Coming back loaded a brand new page.

**Fix.** The app owns the session: start time and minutes live in the app's own storage. When the page loads or comes back to the foreground it asks the app what is running and adopts it, filling the page's own Custom Minutes with the time left and starting the page's timer from there. If the page's own counter has drifted while in the background, it re-adopts the app's number.

## 10. The app's fonts silently fell back

**Symptom.** Text in the packaged app was visibly bigger and a heading wrapped onto two lines, while the same page in a browser was correct.

**Cause.** The bundled stylesheet pointed at the font files one directory off, so every `@font-face` 404'd and the browser quietly used system fonts. Nothing errored.

**Fix.** The paths were corrected and the packaged app was re-rendered with the network switched off and compared against the web build: pixel-identical on dashboard, Notes & Recall and Priority Tiers.

## 11. The live link is still a 404

**Symptom.** `https://anonymouscoderartist.github.io/studysprint-iaib/` returns GitHub's "Site not found" page.

**Cause.** GitHub Pages is not enabled on the repository. It is a repository setting only the owner can switch on.

**Status.** Open. Everything else in this README is what the app does when it is served; the hosted copy needs Pages turned on.
