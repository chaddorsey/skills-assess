# M4b: slice 2 end to end (plan 005, unit V9)

Plan: `docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`, unit V9 (Wave 8). Goal statement:
`docs/GOAL-SAVED-RUNS-V0-V9.md`. Worktree `~/.hazbot-worktrees/saved-runs`, branch `saved-runs`. Spec and this note
written by the orchestrator (Claude Fable 5.2), the model the plan names for V9. No network, no model API, no new
dependency, no money. V9 changed no product code, no fixture and no patch: it added
`apps/activity/e2e/m4b.spec.ts` (commit `f7e2360`) and this note, and edited three documents (below).

**What M4b is.** Milestone M4b is slice 2 of plan 005 proved in one browser session: on a wildfire page with
`engine=causal`, runs are seeded, a saved run can be replayed in a viewer beside the live simulation, the replay is
checked tick by tick against what was stored, and a researcher sees the replays and their checks in the inspector, live
and from an exported file loaded in another browser profile.

## How the spec runs

One test on `/?page=a2p3&engine=causal&inspect=1` at 1440 x 900. Sparks are placed through the simulation's own test
helper (`window.test`); Start, Restart, "Save this run", the think box, each card's Replay control and the viewer's
scrubber and Close are pressed as a student presses them. Any statement or engine question raised on the way is
answered by the same helper `m4a.spec.ts` uses, without asserting which one appears.

## Scenario by scenario, with the assertion that proves it

### 1. Three runs of one setup, separated by Restart, each saved; their seeds differ

- Each run ends by itself (`SimulationEnded`, reason `ByItself`) and is saved with "Save this run".
- The three stored replay records agree on zones, wind, sparks, speed and configuration (deep equality on those
  fields) and their three `runSeed` values are pairwise different. The island seed is the same in all three.
- In the counted run on `f7e2360` (queue label `v9b`): run seeds 3200402253, 3090450094, 2804456113; island seed
  651998679 for all; 390, 386 and 237 ticks; sparks at (30000, 39750) and (90000, 39750) in each.

### 2. Each replays exact

- Each card's Replay opens the viewer; the scrubber's End key takes it to the last tick; the record gains, for that
  item, `replay` entries `opened` at tick 0, `sought` at the last tick, `checked` at the last tick with result
  `exact`, then `closed`. The viewer shows "This replay matches the original."
- Each `checked` entry carries the item's stored tick count and digest. Over the three replays together the record
  gains no `SimulationStarted`, `SimulationEnded`, `SimulationStopped` or `SimulationRestarted` event (the check is on
  those four names only; see "Corrections"), and no card is labelled as differing.

### 3. An idea with two attachments

- An idea is saved in the think box; run 1 is attached as supporting it and run 2 as going against it through the
  picker. The record gains exactly two `attachment` entries (`op: "attach"`; stances `supports` and `against`) and the
  think box lists two attached items. (That attaching writes no thinking version is `attach.spec.ts`'s and
  `m4a.spec.ts`'s assertion, not this spec's.)

### 4. Export, and the loaded view in a fresh profile

- The session is exported from the inspector. In a fresh browser context (network guard installed) the file is
  loaded. The loaded view's saved section equals the live inspector's saved section exactly (same items, attachments
  and saved facts), the Record tab's `replay` rows equal the live rows exactly, and the file's `replay` entries equal
  the live record's. Before the load, the fresh profile's own record has no `saved`, `attachment`, `thinking`
  or `replay` entry and a different session id; the file's entries equal the live record's for `saved`, `unsaved`,
  `attachment` and `replay`, and every piece each `saved` entry names (the replay record among them) is in the file.
  After the load the fresh profile still shows "Nothing saved yet.", has no saved card, and its own record has no
  `saved`, `unsaved`, `attachment` or `replay` entry. The network guard on the fresh context recorded no violation.

## Corrections made while writing the spec

1. First run of the spec failed on my own check: the pattern `/^Simulation/` for "the live simulation did nothing
   during a replay" also matched the simulation's mouse enter and leave events. Narrowed to
   `/^Simulation(Started|Ended|Stopped|Restarted)$/`. The product was not changed.
2. A wrong test id in the first draft (`saved-card-differs` is the real one for the card's mismatch label).

## Documents made true (the unit's second half)

- `docs/brainstorms/2026-11-30-saved-runs-requirements.md`: status paragraph (plan 005 ended; what exists).
- `patches/README.md`: one sentence, that V8 and V9 changed and added no patch.
- `docs/sims/README.md`: new section "State after plan 005 (added 2026-12-04)".

## Gates

All browser runs below are on commit `f7e2360`, one spec at a time, `--workers=1`, started only when no other
Playwright run existed and the 1-minute load was at most 20 (queue labels `v9b` and `v9c`, 2026-12-04).

**Full gate B (the fifteen specs):**

| Spec | Result |
|---|---|
| `sim-boots` | 1 passed |
| `upstream-contract` | 1 passed |
| `geometry` | failed once (a spark click placed no spark: `sparkCells` length 0 at `geometry.spec.ts:312`), then 1 passed unedited on the rerun. The plan's rule for this spec (plan 007 amendment 21, applied here) is that one clean pass counts. |
| `view` | 1 passed |
| `highlight-burn` | 1 passed |
| `hazbot-on-surface` | 1 passed |
| `graph` | 1 passed |
| `graph-probe` | 1 passed |
| `thinking` | 2 passed |
| `engine-smoke` | 1 passed |
| `inspector` | 4 passed, 1 skipped |
| `m2` | 2 passed |
| `statement` | 1 passed |
| `inspector-ideas` | 1 passed |
| `page-change` | 3 passed |

`m1` (run and recorded only): 1 failed, "still lit after the screenshot was taken, over the whole burn", expected 321,
received 0. Not a gate.

**Plan 005's own specs:**

| Spec | Result |
|---|---|
| `m4b` | 1 passed (12.6 min) |
| `m4a` | 1 passed |
| `saved-runs` | 2 passed |
| `replay-exact` | 3 passed |
| `seeded` | 2 passed |
| `attach` | 1 passed |
| `replay` | **2 passed, 1 failed, twice.** See below. |

**The `replay.spec.ts` failure (open, not fixed here).** Test 1 holds the viewer open for 60 s while the replay
plays, presses Close, and asserts the `closed` entry lands less than 70 s after `opened`. It landed at 82.8 s in the
first run and 70.5 s in the rerun (unedited), so Close took about 22.8 s and 10.5 s to take effect. In V8's counted
run the same press took 2.7 s (`docs/completion/V8.md`, "Where the plan was wrong", item 1: the replay frame shares
the page's main thread). The test stops at that assertion, so the checks after it (the question has not lapsed, it
lapses 15 s after closing, the second replay is exact) did not run in these two runs; the same facts are asserted
with a fake clock in `apps/activity/src/features/replay.test.ts`, which passes. The other two tests of the spec
passed both times. Not decided here: whether the cause is this machine today (headless software WebGL; six other
sessions' browser processes were alive throughout) or the viewer's own close path. The bound was not loosened and
the product was not changed. Read from the code, not measured: the spec's `closeViewer` first reads the whole
record from the page, then Playwright's click waits for the button to be stable across animation frames, and the
play loop (`apps/activity/src/features/replay.ts`, `play`) advances up to `PLAY_MAX_TICKS` (4) ticks and redraws the
replay frame on every animation frame; with slow frames each of those waits is several frames long, so the measured
latency is an upper bound on what a real press would wait. A measurement with a real pointer event dispatched in the
page (`performance.now()` at dispatch and at `closed`) would separate the two; not done.

A third unedited run of `replay.spec.ts` (queue label `v9d`, on `02e98be`, started 13:03 at load 19.6) failed the same
assertion with 166.9 s (Close about 107 s after the press); the other two tests passed. During that run another
worktree's full test suites were running and the 1-minute load reached 40 to 98, so this run says only that the
latency grows with machine load; it does not separate the machine from the product either. `replay.spec.ts` is V8's verification, not one of gate B's fifteen specs, so V9 is
ticked with this recorded as an open defect: **a Close press while a replay plays can take 10 to 23 s to land on
this machine.**

**Gates A and C** (rerun by the orchestrator after the browser runs, with the document edits and this note in the
tree): `tsc --noEmit` exit 0 in `packages/contracts`, `packages/sim-host`, `packages/stage`, `apps/activity`; vitest
contracts 46, sim-host 136, stage 336, activity 1680 passed / 2 skipped (run with `HAZBOT_WRITE_FIXTURES=1`); then
`git diff --exit-code -- fixtures/wildfire-model` exit 0; `npm run -s test:scripts` 47 passed; `node
scripts/check-no-notify.mjs` ok; `node scripts/pedagogy-check.mjs` 11 passed.

## Not verified

- Exactness is shown on one machine and one browser build (Chromium 158, headless). A replay on another browser or
  engine build is labelled "not checked on this browser" by design (V8); no second browser was tried.
- Three runs of one setup only, on A2P3 only, each replayed once and only by a jump to the end (the scrubber's End
  key). Playing through at speed, and seeking backwards, are covered by `replay.spec.ts` and `replay-exact.spec.ts`,
  not here.
- A paused moment (rather than a finished run) is not replayed in this spec.
- Why Close took 10 to 23 s to land while a replay played in today's two `replay.spec.ts` runs (2.7 to 7 s in V8's
  runs); see "Gates". The three checks that follow that assertion in the spec did not run in a browser today.
  Nothing was measured on a school Chromebook or on any machine with a real GPU.
- The words the viewer shows ("Replay", "This replay matches the original.", and the rest listed in
  `docs/completion/V8.md`) have not been reviewed by the owner.
- `replay` entries carry no assistance stamp (the orchestrator's decision in V8, reversible).
- Nothing was tried with students.

## Close latency measured in the page (2026-12-04)

The owner's answer on whether to measure (ruling 13 in `docs/completion/OWNER-RULINGS-2026-12-04.md` on branch
`claims-map`), verbatim: "3) if it's easy to measure, go for it, but we're trying to get this all completed, so it's
also fine to defer if it won't be fast." One run of a temporary spec (written by an Opus 5.5 agent, run by the
orchestrator alone under the runner's new lock; not committed; queue label `close3`, on `e38f033`, 1 passed, 11.0 min;
1-minute load 16.5 at the start, 49.7 when the saved run ended, 35.1 at the end). One finished run of 235 ticks was
saved; five cycles of open, Play, then Close while still playing.

| Cycle | How Close was pressed | From the press to the `closed` entry | Notes |
|---|---|---|---|
| 1 | `button.click()` inside the page | 1.25 s | the click handler itself ran 1.24 s (it removes the replay frame in the same task) |
| 2 | same | 1.27 s | handler 1.26 s |
| 3 | same | 1.36 s | handler 1.34 s |
| 4 | Playwright `locator.click()`, as `replay.spec.ts` did | 11.4 s (the call returned after 17.8 s) | the click event, once sent, waited 59 ms for its handler; the rest is Playwright waiting for the button to be stable |
| 5 | Playwright `mouse.click()` at the button's coordinates (a trusted press, no wait for stability) | 0.97 s | the event waited 20 ms for its handler |

While the replay played, animation frames came every 233 to 333 ms at the median (p95 400 to 850 ms, longest 1.95 s),
with 13 to 19 long tasks in each 10 s sample (longest 1.7 s).

**What this shows.** The 10 to 107 s in the three failed `replay.spec.ts` runs was Playwright's own wait for a stable
button while the page drew 3 to 4 frames a second, not the product: a press closes the viewer in about 1 to 1.4 s on
this machine, nearly all of it the close handler tearing down the replay frame. **The spec was not changed.** The orchestrator tried `page.mouse.click` at the button's coordinates in `closeViewer`
(uncommitted) and ran `replay.spec.ts` twice with it (queue labels `v9e`, `v9f`): test 1 failed both times on the same
70 s bound (open for 154.5 s and 130.7 s; Close 27.7 s and 18.0 s after the press), the other two tests passed. Neither
run was clean: full test suites of the `claims-map` worktree overlapped both, and under that load the replay frame
alone took 70.6 s and 63.2 s to load, longer than the test's 60 s window, so the bound could not be met however Close
was pressed. The change was reverted as unproven. `replay.spec.ts` test 1 therefore stays a recorded open item: its
wall-clock design (30 s / 60 s / 15 s with a 10 s allowance) does not hold on this machine under headless software
rendering once anything else is running. The facts it checks are covered with a fake clock in
`apps/activity/src/features/replay.test.ts`. Not done: a run of the spec on an otherwise idle machine, or a redesign
of the test's timing.

**Still not verified.** A machine with a real GPU, a Chromebook, or a longer run. That 1 to 1.4 s for the close
handler, and 3 to 4 frames a second while a replay plays, are themselves slow; both were measured only under headless
software rendering at load 17 to 40.
