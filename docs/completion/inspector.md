# The engine inspector: completion note

A developer and researcher view of the pedagogical engine. It shows, while a
student works or from a saved session: every record entry, the runs, what the
engine believes about the student, what the policy decided and why, and what
the support ladder is doing. It is read-only: it never appends to the record,
dispatches an action or answers a question.

Built on branch `worktree-agent-a8a1e4c2ef35e6d1e`, from `main` at `3972ab0`.
Code: `apps/activity/src/features/inspector/` (`mount.ts` the drawer,
`views.ts` the five views, `model.ts` everything computed, `style.ts`, `dom.ts`),
`explain` in `apps/activity/src/engine/policy/causal.ts`, eight lines in
`apps/activity/src/main.ts`. `index.html` and `features/engine.ts` are unchanged.

## How to open it

Add `inspect=1` to the page's URL:

- `/?engine=causal&inspect=1` — everything: Record, Runs, Learner, Policy, Ladder.
- `/?inspect=1` — the engine is off, so only Record and Runs (live). Loading a
  file still shows all five views, recomputed from the file.

Without `inspect=1` none of it exists: `main.ts` loads the inspector's module
with a dynamic `import()` only under the switch, so not even its styles are in
the page (asserted in `e2e/inspector.spec.ts` test 1).

## Where it sits, and why

A drawer docked to the right edge of the window, 440 px wide by default
(320 px to 60% of the window; drag its left edge, or focus the edge and press
← / →; the width is kept for the browser tab's session). The page's own surface
(`#app`) is **narrowed** by the drawer's width rather than covered, so the
simulation's canvas, its bottom bar and its graph panel (which slides in from
the simulation's right edge) are never under the drawer. "Hide ›" collapses it
to a 28 px strip at the window's edge; the surface then widens again to all but
28 px. The surface re-lays out once when a drag ends, not on every pixel.

Why this and not the alternatives:

- **Over the right edge (overlay)** — rejected: the simulation's graph panel and
  its tab live at the simulation's right edge, exactly where an overlay would
  sit, and the graph is what the policy most often points at.
- **Over the bottom edge** — rejected: the simulation's controls (Spark, Start,
  Setup, speed) are in its bottom bar, and the prompt band is below it.
- **A second window** — rejected for now: on one 1440×900 laptop screen two
  windows fight for the same space, a pop-up can be blocked, and the inspector
  would need a channel between windows. The docked drawer gets the same effect
  without any of that.

At 1440×900 with `engine=causal`, the simulation frame is 680 px wide (x 300 to
980) with the drawer open at 440 px, and 1,092 px wide collapsed (read off the
screenshots below). At 680 px the simulation's bottom bar is cut at the right:
Spark, Start, Restart, Setup, Clear All, the vegetation key and Speed are all
visible and usable, but Fireline and Helitack (unused on the drought page) are
cut off. Collapse the drawer, or narrow it with ← on its edge, to get them
back. Without the switch nothing changes:
`e2e/sim-boots.spec.ts` passes unedited.

## The views

Everything shown is computed from a list of record entries — the live record
or a loaded file — by the engine's own pure folds (`deriveFacts`,
`deriveState`, `policySignals`, `explain`), so the inspector shows what the
engine reads, not a second opinion. Every `#n` is a link: it opens the Record
view at entry `n` with its JSON.

### Record

One row per entry: `seq`; time since the first entry (m:ss.s, from `at`); kind;
what happened (one line, `summaryOf` in `model.ts`); actor; the help it had;
source. Filters by kind (with counts) and by actor; click a row, or press Enter
on it, to see its full JSON. The view follows new entries when scrolled to the
bottom.

- **Actor** (`actorOf`): `student` for the student's own stream events,
  thinking-box saves and answers; `hazbot` for stream events Hazbot caused
  (`actor: "hazbot"`, an echo), actions dispatched on its behalf, and ladder
  rungs 1–5 (glance … focus); `activity` for the page's own card (questions,
  rungs 0, 6, 7 — plan amendment 46: the activity asks, not Hazbot), prompts,
  holds, and the record's bookkeeping (session, page, uptake, refusals). An
  action's own `presenter` field, where it has one, decides.
- **Help** is the entry's `assistance` stamp, as a coloured label — always the
  word, never colour alone. Warmer colours mean more help (unaided, unaided after
  support, prompted neutral, cued, revealed, prompted content, told). A question
  being asked shows "—": its stamp describes the answer.
- **Source** is the entry's `source` (`rules`, `model`, `script`) where it has one.

### Runs

One card per completed run (newest first), from `facts.runs`: the entries it
spans; each zone's terrain, vegetation and drought with the researchers' zone
code and its sparks; wind; what the zones differ on (`zonesDifferOn`); what
changed from the previous run (`differsFromPreviousOn`); whether it is a fair
test of the page's variable, confounded (and with what), at the starting state,
or otherwise not fair (`fairTest`, `atStartingState`); acres burned per zone
(`outcome.zones[].burnedAcres`, the simulation's own figure); the level-2 code
(`level2.symbol`); and whether the graph was in view after it, first by whom
(`graphAfter`). Below: runs cut short, and the page's codes (level 2, level 3,
simGroup / ecGroup — category labels, not scores — and coverage).

### Learner

From `deriveState`: the investigation's gaps, each named, explained, with the
entries that show it; the process facts observed per phase; noticing per target
(first by whom, with what help, first by the student, highest ladder rung
reached); the reasoning dimensions and what engaged each; the warrants
(available / not available / not observable with the reason); and the claim —
the current think-box text (carried, never read), frame, version, help, cited
runs, the latest run that bears on it, what happened since it was saved, and
every version with what happened between versions (runs completed, runs cut
short, supports, answers) and whether the previous version was tested.

### Policy

All eight rows of the causal policy for one evaluation, each with a status and a
plain-English reason, then the fired keys.

- **fired** — the row has a decision in `decide()`'s output at this evaluation.
  The engine acts on the first fired decision of the table only; the reason
  names the intent, target, rungs, trigger and key.
- **would fire** — the row's condition holds but its decision is held back: its
  key was already acted on, or row 7 has held the page.
- **not applicable** — the first condition of the row that fails, in words.

The status comes from the row's own `when` (the code `decide` runs). Only the
reason's words come from a parallel table, `WHY_NOT` in `causal.ts`, which
mirrors each row clause by clause; `explain.test.ts` checks the two agree on
every prefix of all eight fixtures at four moments (over 1,000 checks).

**Which evaluation.** The engine keeps no log of its evaluations, so the
inspector recomputes them. The selector offers: "Latest evaluation" (the
default), "Now" (the whole record, at the current time, with the engine's own
fired set), and one entry per moment the engine acted — the first support of
each episode, each hold-back, each question asked, each refusal — recomputed
over the record *before* that entry, at that entry's time, with the fired keys
rebuilt from the record (`firedFromRecord`, exactly as after a reload). "Latest
evaluation" is the most recent engine action if no trigger of a re-evaluation
(the engine's own list: a page, a think-box save, an uptake, an answer, a run
starting / ending / restarting / reloading, a spark, the graph shown) has come
after it, and "Now" otherwise.

### Ladder

Live: the open episode (intent, target, episode id and source, the rung now
with its start and ceiling, phase, and the time until it climbs or ends), the
budget for this page visit (used = the ladder's episodes started + the engine's
questions asked, of 6; remaining), the two quiet intervals with countdowns
(after an episode ended, from the ladder's `lastEndedAt`; after a question
closed, from the record), whether a run is in progress (then nothing above rung
2), the policy's status line, the fade memory per target, and the last eight
episodes with outcome.

"Time until it climbs" is `LADDER_WAIT_MS[rung]` minus the time since the
inspector first saw the episode *waiting* at that rung (it polls the ladder
every 500 ms, so it can be up to half a second late; an episode already waiting
when the inspector was opened says so instead of guessing). The ladder's state
carries no timestamp for the wait.

From a loaded file there is no live ladder: the open episode, the budget and
the episodes are rebuilt from the record (`episodesFromRecord`,
`budgetFromRecord`). Replies to a question, which the ladder does not count
against the budget, are not told apart there.

## Export, and viewing a past session

- **Export JSONL** downloads the live record as JSONL — `exportJsonl`, one entry
  per line — named `hazbot-record-<session>-<entries>.jsonl`. It is a local
  download (a `blob:` URL); nothing leaves the machine.
- **Load JSONL…** reads a JSONL file from disk (an export, or any file of record
  entries such as `fixtures/engine/*.jsonl`). A line that is not JSON, or not an
  entry (no `seq`, `at`, `kind`), is reported by number and nothing changes.
  Loaded, every view is recomputed from the file: facts, state, the policy's
  explanation (at the file's last entry, fired keys rebuilt from the file), the
  ladder from the record. A dark-blue banner reads "LOADED FILE: <name> (<n>
  entries) — not the live session", and the header says "Loaded file". The live
  simulation goes on underneath and is not driven; "Back to live" returns.

## Tests

Run on this branch, 2026-11-23.

- `tsc --noEmit`: clean in `packages/contracts`, `packages/stage`,
  `packages/sim-host`, `apps/activity`.
- `vitest run`: contracts 28 passed; stage 26 passed; sim-host 76 passed;
  activity 909 passed, 2 skipped (36 files). New here, 27 of them:
  - `apps/activity/src/engine/policy/explain.test.ts` (12): on all eight
    fixtures in `fixtures/engine/`, at four moments (+0, +1 s, +46 s, +1 h after
    the last entry) and with five fired sets (none, empty, rebuilt from the
    record, the first candidate's key, every candidate's key), the decisions of
    the rows `explain` marks `fired` deep-equal `decide`'s output; every row has
    a reason; `WHY_NOT` agrees with each row's `when` on every prefix of every
    fixture (more than 1,000 checks); the gate on a non-causal page; row 3 on
    `confounded` fired, then `would-fire` once its key is fired.
  - `apps/activity/src/features/inspector/model.test.ts` (15): time format,
    the actor of every kind, summaries, sources and stamps, every fixture entry
    formats, run rows (confounded, fair with the graph seen, starting state),
    episodes from the record (a 1→4 climb ending taken; a new episode after
    taken; a hold-back alone; an open one), the budget from the record,
    evaluation points and the default evaluation, `explainAt` with a live fired
    set, and loading a file (round trip of all eight fixtures; the first bad
    line named).
- Playwright, `HAZBOT_PORT=5194`, one worker:
  - `e2e/inspector.spec.ts`: "without the switch no inspector element exists"
    passed; "with the switch: live record, policy row 1 fired, export and load"
    passed (the frame ends where the drawer begins, open and collapsed; a
    `support` row `predict → thinking-box @ rung 1` appears; the evaluation
    before it shows row 1 `FIRED` with the other seven rows explained; the
    exported file has as many lines as the record had entries, read before and
    after the click; loading it shows that many record rows, the "LOADED FILE"
    banner, and the view does not move with the live record); the screenshot
    test (only with `INSPECTOR_SHOTS=1`) passed.
    Final run of all three on the committed code: 3 passed (1.4, 3.8 and
    6.2 min); the screenshot test was run once more after a last column-width
    change (passed, 7.2 min), and those are the shots committed.
  - `e2e/engine-smoke.spec.ts`: passed, unedited.
  - `e2e/sim-boots.spec.ts`: passed, unedited — on its second run. The first
    run, in a batch of five long specs, failed at its own spark click (no
    spark registered within 10 s, `sim.sparks.length` 0); that page has no
    `inspect=1`, so none of the inspector's code is loaded there. Rerun alone it
    passed (4.3 min). Recorded as a flake under load, not investigated further.

## What the screenshots show (`docs/completion/inspector-shots/`)

A live session at 1440×900 with `?engine=causal&inspect=1`: two sparks, one
run with the default (identical) zones, the page's question answered "Find out
what changes how a fire spreads"; then the `fair-test-drought` fixture loaded.

- `1-ladder-episode-open.png` — Ladder while the row-1 episode waits at rung 6:
  "28 s until it climbs or ends (wait 30 s)", budget 1 of 6, fade memory
  (thinking-box: next start 5). Clear.
- `2-policy-question-asked.png` — Policy at "Latest evaluation", which is the one
  before the question was asked (#23): row 2 FIRED with its follow-up routing,
  the other seven NOT APPLICABLE each with one line of why ("run 1 is not a fair
  test", "no spark placed since the last run…"). The clearest view.
- `3-record.png`, `4-record-json.png` — Record with kind and actor filters, the
  support rows bold, Hazbot's rows in brown, assistance chips; one answer's JSON
  open. Readable, but the "what" column is narrow at 440 px and long entries wrap
  to three or four lines, and one-word event names (`SimulationMouseEnter`)
  break mid-word; the simulation's `SimulationMouseEnter/Leave` events
  are noise (filter "student-event" off, or widen the drawer).
- `5-runs.png` — Run 1: "at the page's starting state (not a test)", both
  zones' setups, nothing differs, 5,165 / 4,821 acres, code N, graph not seen,
  then the page's codes. Clear.
- `6-learner.png` — Process gaps (prediction-not-made, at-starting-state,
  target-not-varied, single-condition, claim-not-stated) each with seq links,
  noticing per target, dimensions. Dense but ordered; the claim section is
  below the fold.
- `7-policy-now.png` — Policy re-evaluated now, with the engine's own fired keys.
- `8-ladder.png` — the `nameGap → setup-button` episode open at rung 6, budget
  2 of 6 (1 episode + 1 question), quiet intervals "over", recent episodes
  `predict … 1 → 2 → 6 timed-out` and `nameGap … open`.
- `9-loaded-learner.png`, `10-loaded-runs.png` — the fixture loaded: the dark
  blue "LOADED FILE: fair-test-drought.jsonl (26 entries) — not the live
  session" banner with "Back to live"; the header says "Loaded file"; noticing
  shows graph-tab first by hazbot, revealed, and first by the student, unaided.
  The banner is unmistakable.
- `11-collapsed.png` — collapsed to the 28 px "Inspector ‹" strip; the
  simulation's full bar (Fireline, Helitack) is back and nothing overlaps it.

Cluttered, plainly: the Record table at the default width; the Learner view's
length (everything is on one scrolling page, no folding). Clear: Policy, Ladder,
Runs, the loaded-file banner, and the docked layout (no overlap anywhere).

## Not verified

- **With a model proposer** (`model=recorded:<name>`): the policy is off then;
  the Policy view still explains the table as if it were on (its evaluation is
  recomputed), which may mislead. Not run.
- **Long sessions.** Every re-render rebuilds the whole Record table (throttled
  to one per 300 ms); not measured beyond about 100 entries. A record of
  thousands of entries may make the drawer sluggish.
- **"Latest evaluation" is a reconstruction**, not a log: the engine evaluates
  after a 250 ms debounce and when it wakes for a quiet interval or a lapse; the
  inspector recomputes at the entry the engine wrote, with fired keys rebuilt
  from the record. Where the engine's in-memory fired set differs from
  `firedFromRecord` (the known weakness in `E7.md`, "How re-firing is
  prevented"), a past evaluation can differ from what the engine saw.
- **The climb countdown** is up to 500 ms late, and unknown for a wait that began
  before the inspector was opened.
- **Actor of a support** is assigned by rung (1–5 Hazbot; 0, 6, 7 the
  activity), a reading of amendment 46, not a field in the record.
- **Keyboard and screen reader**: every control is a button, select or focusable
  row, tabs move with ←/→, the edge resizes with ←/→; tried only through
  Playwright clicks, not with a screen reader. Reduced motion: the inspector has
  no animation or smooth scroll; the media query is a guard only.
- **The second-window option** was not built (see "Where it sits").
- The width is kept in `sessionStorage` only.

## Owner answers to the open questions (2026-11-23), and what changed

1. **Narrower default:** yes. `DEFAULT_W` 440 → 360 px (`features/inspector/mount.ts`).
   The drag-resize and the stored width are unchanged.
2. **Policy when `model=` is set:** a warning, not hiding. The Policy view of a live
   session with `model=` in the URL opens with "The built-in policy is OFF: model=…
   is driving Hazbot…" (`data-testid="inspector-policy-off"`). The rows are still shown
   as what the built-in policy would do.
3. **Support's actor as a field:** yes. `LADDER_RUNGS` (contracts `engine.ts`) gains a
   `presenter` column (1–5 `hazbot`; 0, 6, 7 `activity`), and every `support` entry now
   carries `presenter` (contracts `evidence.ts`; written by `engine/ladder/episode.ts`,
   `engine/index.ts`, `engine/replay/simulate.ts` through `presenterOf` in
   `engine/ladder/assist.ts`). The field is optional: entries written before it fall
   back to the same table. The inspector's `actorOf` reads the field first.
4. **Mouse enter/leave hidden by default:** yes. A "mouse enter/leave N" chip in the
   Record view's actor row shows them again.

Also added after the first report: **Start over** (two clicks within 4 s, no browser
dialog) removes every `hazbot.evidence.v1.` key and reloads; other localStorage keys
are kept. Tested in `e2e/inspector.spec.ts`.
