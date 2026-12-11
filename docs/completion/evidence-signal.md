# The evidence signal and the summary's "Just now" (2026-12-10)

Repo `hazbot`, branch `evidence-signal` (from `main` at `24e9dd46`). No plan document governs this; it was asked for
directly by the owner on 2026-12-10, after the summary page (`apps/activity/summary.html`) was merged. This note is
the record of what was built, what was decided, and what was not checked.

## What the owner asked for (verbatim core)

> we want to make it clearer during our demos that evidence toward these is being generated live across the student's
> performance. During the course of activities, whenever a student action generated useful evidence toward this
> dashboard, we want to make it evident in the activity. We want to create a subtle-but-just-noticeable animation in
> the lower-left corner of the screen -- a blue-purple page-shaped card should appear, lift slightly, then drop and
> disappear into the lower-right corner of the screen. That lower-right corner should display a slight upturned-corner
> page icon that is normally just barely visible in a way that displays the background color of the dashboard. On
> mouseover this page corner should turn slightly more and the pointer should turn to the link-clicking pointer
> [...] (Clicking should open the dashboard in a new tab.) [...] the corner should lift slightly to swallow it as the
> card enters the corner. The card should pulse-glow just slightly as it enters the corner, then fade with a speed-up
> ease [...] The full lift-drop-to-disappear animation should take just over 1 second, with the lift taking
> approximately 0.2 seconds and the drop largely gravitational [...] The dashboard should have a "Just now" live
> section highlighted subtly and appearing in the space below the top two (strongest so far and growing over time)
> cards, clickable to jump to the section relevant to the most recent evidence -- in that section, the most recent
> evidence generated should be presented in a similarly highlighted fashion; this should fade after viewing, or within
> five minutes of the evidence's creation. This should function on all places and activities:
> wildfire/flood/evolution/connectedbio.

## What was built

| File (under `apps/activity/`) | What it is |
|---|---|
| `src/features/evidence-signal.ts` | The page side: the turned-up corner (a link to `summary.html?sim=<key>`, new tab), the card and its flight, the switch. Mounted in `src/main.ts` for every simulation. |
| `src/reporting/live/items.ts` | `liveEvidence(entries, sim)`: the evidence a record holds, as a flat list; `createEvidenceTracker()`: which of it is new. Pure. |
| `src/reporting/live/worker.ts` | A Web Worker around the tracker. The page posts its record; the worker answers `{fresh, total}`. |
| `src/reporting/summary/model.ts` | `justNowOf(view, now, seen)` and `JUST_NOW_MS` (five minutes). |
| `src/reporting/summary/view.ts`, `style.ts`, `words.ts`, `main.ts` | The "Just now" section, the highlighted block in the skill's section, viewed tracking, expiry, and a small page for simulations with no summary. |

### The animation (`features/evidence-signal.ts`)

- **Corrected 2026-12-10 by the owner**, after seeing the first version (the card appeared in the lower-left and was
  thrown across the page): "Cards should appear in the lower right, just above the corner, then lift-drop into the
  lower-right corner, not fly across the page." The first version read the request's "lower-left corner" literally;
  do not go back to it.
- The card appears at right 14 px, bottom 58 px (40 x 52), just above the corner.
- Total `FLIGHT_MS = 1150`; lift `LIFT_MS = 200` (the card rises about 26 px), a short moment at the top, then a
  fall that quickens (gravity-like easing) with a drift of 22 px to the right, ending with the card's centre just
  inside the corner.
- From 74% to 86% of the way: a purple glow and slight brightening. From 80%: shrink to 0.2 and fade to 0 on an
  accelerating ease.
- At 72% the corner grows from 20 px to 40 px (class `swallow`) and settles after the card is gone.
- One card at a time; at most one more waits. Several pieces of evidence found in one reading of the record play one
  card, not one each.
- With the system's "reduce motion" set, no card flies; the corner lifts and settles.
- The corner at rest is 20 px; hover or keyboard focus makes it 32 px with the link pointer. The colour shown under it
  is the reporting pages' background (`#f3f5f7`, or `#10161b` when the system is in dark mode, as those pages are).
- No words on the card or corner. The link's accessible name is "Open the learning summary in a new tab" (draft).

### What counts as evidence (`reporting/live/items.ts`)

- Wildfire, flood, Evolution Readiness (each has an extractor): the extractor's items that bear on a critical-thinking
  indicator. For flood this is tested to be exactly the set of items the dashboard shows
  (`src/reporting/live/items.test.ts`). No rule is applied and no level is computed.
- Connected Bio and the Lab (no extractor exists): the record's own product entries (an idea written, a statement
  answered, a reason, a saved result, an attachment, a question) plus the first time each kind of student move is made
  on a page. This is NOT interpreted evidence and the summary page says so.
- Evidence already in the record when the page opens is not announced. A record that got shorter (Start over) becomes
  the new baseline, unannounced.

### "Just now" on the summary page

- Evidence whose time is within the last five minutes and that has not been viewed. Shown below the opening's cards as
  one large row (the newest) and a "N more in the last five minutes" accordion. Each row links to `#fresh-<skill id>`.
- In that skill's section the newest such evidence is set apart above the lead example, tagged "Just now · <time>",
  in the same purple tint.
- Viewed means: at least half of the highlighted block was on screen for 2.5 s. It then fades (3 s) to an ordinary
  example and is not highlighted again in that tab (ids kept in `sessionStorage`, key
  `hazbot.summary.just-now.seen`).
- The page redraws itself when the oldest "just now" evidence turns five minutes old.
- `summary.html?demo=1&justnow=1` draws the sample record as of one minute after its last entry, so the section can be
  looked at without doing an activity.
- For a simulation with no summary (today: Evolution Readiness, Connected Bio, the Lab), `summary.html?sim=<key>` shows
  a note that nothing interprets its record yet, the last five minutes of `liveEvidence`, and a total.

## Decisions, with what was rejected

1. **The page does not import the reporting layer.** `sims/reporting-boundary.test.ts` (plan 010 C4) forbids it. The
   page starts `reporting/live/worker.ts` as a separate script and receives two numbers. The boundary test now names
   this as the one exception and pins it to that file, that worker, and a reply of exactly `fresh:number` and
   `total:number`.
   - Rejected: importing `items.ts` from the page (breaks the boundary).
   - Rejected: a hidden `<iframe>` that reads storage itself. The e2e specs enumerate the page's frames in 122 places;
     a second frame could break an unknown number of them.
2. **The switch.** `signal=1` on, `signal=0` off; otherwise it follows the defaults profile (`src/defaults.ts`): on in
   the dev server and in a build, off under the Playwright configuration (`VITE_HAZBOT_DEFAULTS=off`). So no existing
   spec sees the corner, the card or the worker.
   - Rejected: always on. The full e2e suite takes hours and was not re-run for this change.
3. **The corner opens the summary page, not the researcher dashboard.** "Just now", "strongest so far" and "growing
   over time" are the summary's. The summary links on to the researcher dashboard.
4. **Earlier rulings this changes, on the owner's instruction above.** `vite.config.ts` and `summary/main.ts` said the
   activity page "neither imports nor links to" the reporting pages, and the summary is "never for the student". The
   activity page now links to it. Levels are still never shown on the activity page. Whether the corner should exist
   outside demos is the owner's call; `signal=0` removes it.
5. **Connected Bio and the Lab get an uninterpreted list** rather than nothing (the owner asked for all four
   simulations) and rather than a card on every click (it would say nothing).

## Checked, and not checked

Checked (2026-12-10, worktree `/Users/chaddorsey/.hazbot-worktrees/evidence-signal`):

- `npx tsc --noEmit` in `apps/activity`: no errors.
- `npx vitest run` in `apps/activity`: `Test Files 348 passed (348)`, `Tests 5151 passed | 23 skipped (5174)`. New
  tests: `src/reporting/live/items.test.ts`, `src/features/evidence-signal.test.ts`, one test added to each of
  `src/reporting/summary/view.test.ts` and `src/sims/reporting-boundary.test.ts`.
- One headless Chrome, driven by a throwaway script (not a spec, not committed), against the dev server, flood page
  `a4p5` with the simulation's own frame not loaded (it keeps a headless main thread busy for about a minute):
  - the sample record's first 104 entries in storage at load: `total 36`, `fired 0` (nothing announced);
  - the remaining 30 entries written to storage, dated now: `total 58`, `fired 1`, one card, removed when done;
  - the corner's cursor is `pointer`; pressing it opened `summary.html?sim=flooding-model` in a new tab;
  - that tab showed "Just now" below the two opening cards; pressing its row scrolled to the highlighted block in
    skill 3.1; 2.5 s later that block and its row had the class `viewed`.
  - the drop (the corrected version), paused at set times at 1440 x 900 (card's left edge, top): 200 ms (1384, 770);
    450 ms (1384, 770); 700 ms (1388, 789); 900 ms (1394, 816); 1040 ms (1402, 845), opacity 0.80; 1100 ms
    (1409, 862), opacity 0.54. The Just now checks above were made with the first version of the animation.

Seen by the owner (2026-12-10, after the merge into `main` at `8c03b77b`), verbatim: "This evidence animation all
looked good to me just now". That is the owner watching the animation at real speed in an ordinary browser, which the
checks above could not do. It does not say which simulations were tried, and it is not a measurement of the delay
between an action and the card, so those items below stand.

Not checked, or checked and found wanting:

- **How soon the card follows the action, in an ordinary browser.** Not measured. In the headless Chrome above, the
  worker took 4 s to read the record once warm, and 30 s the first time; the same reading takes 15 to 25 ms in Node.
  That browser ran an allocation-heavy benchmark 23 times slower than Node on the same machine (2786 ms against
  122 ms), and took 30 s to draw `summary.html?demo=1`, so the delay there says little about a real browser. The
  designed delay is up to 0.6 s (the poll) plus 0.35 s (settling) plus the reading.
- **A real student action producing the card.** The record was written into storage by the script, not by using a
  simulation. Wildfire, Evolution Readiness, Connected Bio and the Lab were not driven at all; Connected Bio's page
  was only loaded (the corner appeared; a card was played by `__hazbot.evidenceSignal.fire()`).
- **No Playwright spec** was written or run. The signal is off under the Playwright configuration, so the existing
  specs do not exercise it and should be unaffected; that was not re-run.
- **A production build** (`vite build`) was not made; the worker was only run by the dev server.
- The corner's swallow (it grows as the card arrives) was not captured in a picture: it is driven by a timer, and
  the pictures were taken with the animation paused.
- Dark-mode corner colour, reduced motion in a real browser, and narrow screens: not looked at.
- All new words are draft: "Just now", "New evidence from the activity, in the last five minutes.", "Go to it",
  the link's label, and the uninterpreted list's words in `reporting/live/items.ts`.
- When Evolution Readiness joins the dashboard (branch `er-dashboard`, not merged at the time of writing), the summary
  page will pick it up through `isDashboardSim`; nothing here was tested against that branch.

To look at it: `npx vite` in `apps/activity`, open `/?sim=flooding-model&page=a4p5`, and either do something in the
activity or run `__hazbot.evidenceSignal.fire()` in the console. `/summary.html?demo=1&justnow=1` shows "Just now"
on the sample record.
