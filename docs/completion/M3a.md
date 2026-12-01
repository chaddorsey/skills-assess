# M3a — wildfire and flood on one page (plan 004, unit S10)

Written 2026-12-01 by the orchestrating session in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`. Governing plan:
`docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`. Code under test: commit
`ab35400`; every later commit up to this note changes only files under `docs/`.

## Result in one line

M3a is reached with one recorded failure: one Hazbot page loads wildfire or flood by key,
each through its own adapter; flood is recorded, its runs are derived, and Hazbot looks,
points and rings on it without pressing anything; the bar-control test in
`flood-actions.spec.ts` fails on two of seven controls, which the owner ruled does not
block (amendment 98).

## What was verified, by the orchestrator's own runs

All end-to-end runs: main checkout, `HAZBOT_PORT=5302`, one at a time, system Chrome,
network guard on. The run label is the log name in the session scratchpad
(`log-<label>.txt`); the logs are not kept in the repository.

| Check | Result | Run label, commit |
|---|---|---|
| Gate A: `npx tsc --noEmit` in four packages | exit 0 each | `ab35400` |
| Gate A: Vitest | contracts 33, stage 29, sim-host 109, activity 1105 passed and 2 skipped | `ab35400` |
| Gate A: `node --test scripts/` | 22 pass | `ab35400` |
| Gate A: `node scripts/check-no-notify.mjs` | exit 0 | `ab35400` |
| Gate C: three fixture tests with `HAZBOT_WRITE_FIXTURES=1` | 64 passed; `git diff --exit-code -- fixtures/wildfire-model` exit 0 | `ab35400` |
| Gate B: `sim-boots`, `upstream-contract`, `geometry`, `view`, `highlight-burn`, `hazbot-on-surface`, `graph`, `graph-probe`, `engine-smoke` | 1 passed each | `fin2-*`, `ab35400` |
| Gate B: `thinking`, `m2` | 2 passed each | `fin2-*`, `ab35400` |
| Gate B: `inspector` | 4 passed, 1 skipped (the skip is in the spec at baseline) | `fin2-inspector`, `ab35400` |
| `m1` (run and recorded; not required, amendment 96) | failed 3 of 3 at `m1.spec.ts:83`, expected 321, received 0 | `fin2-m1-1..3`, `ab35400` |
| `m3a.spec.ts` | 1 passed, 21.2 min | `m3a-2`, `67ed83f` |
| `flood-boots.spec.ts` | 2 passed | `m9-flood-boots`, `fe72701` |
| `flood-runs.spec.ts` | 1 passed, 791 s | `m9-flood-runs`, `fe72701` |
| `flood-actions.spec.ts` | 8 passed, 1 failed (the bar-control test) | `a97-flood-actions-1`, then `ab35400`'s test alone as `a97-bar-2` |
| `npm run upstream:sync -- flooding-model` twice | one sha both times, `ceaccef3efcd94e59aa8c60f3862a78b830b0fb1`; build exit 0 | orchestrator, 2026-12-01 |

The same twelve gate B specs also passed on `7a88fde` (labels `fin-*`), before amendment
97's change to flood's layout.

What `m3a.spec.ts` asserts, in one browser session:

- Wildfire at `/?engine=causal&inspect=1`: two sparks, a run to its end, one run card;
  entries are stored under `hazbot.evidence.v1.`.
- Flood at `/?sim=flooding-model&page=a2p1&inspect=1`: heavy rain, a long storm, a run to
  its natural end, one run card; entries are stored under
  `hazbot.evidence.flooding-model.v1.`, and neither store holds the other's entries.
- A flood export loads back through the inspector on the flood page with the same entry
  count and run list.
- The same file is refused on the wildfire page, with the message
  `the file is a record of the simulation "flooding-model", and this page shows
  "wildfire-model"`, and wildfire still shows one run.

## Recorded failures

1. **`flood-actions.spec.ts`, the bar-control test** (line 269). After the owner allowed
   Hazbot to cover the bar (amendment 97), five of seven controls end with the hand
   within the 16 px limit; `reload-button` ends 24.7 px away and `time-slider` 24.0 px
   (run `a97-bar-2`). Cause as far as measured: the held point pose ends with the hand
   48 px from the feet instead of 62-63 px in those cases. The pose is played in
   `packages/stage/src/character.ts`, which plan 004 does not allow to change. The owner
   ruled on 2026-12-01 that this is an open item and not a blocker (amendment 98).
   Measurements: `docs/completion/S9.md`, "After the owner's ruling on the bar".
2. **`m1.spec.ts`** fails on every run since baseline `b6df0f4`. The owner removed it as
   an expected metric on 2026-12-01 (amendment 96). It is not fixed.

## Not verified

- The whole of `flood-actions.spec.ts` has not passed (bar-control test aside) on
  `ab35400` in a run on a quiet machine. See "Reruns on `ab35400`" below: two whole-file
  runs on 2026-12-01 failed further tests, both while the machine's load average was
  above 13 (earlier passing runs had 8 to 15 at their end).
- Where Hazbot stands while covering flood's bar was measured as rectangles and not
  looked at by a person.
- The flood run card shows "flooded area at end 0 ac" (known from
  `docs/completion/S5.md`); the two K6 gaps recorded there remain.
- No flood page other than A1P7, A2P1 and A3P4 was driven end to end.
- No request left localhost or Google Fonts in any guarded run; a run without the guard
  was never made.

## Owner decisions taken during M3a

Amendments 78-98 in the plan. Those of 2026-12-01: 94 and 95 confirmed; 96 (`m1` no
longer an expected metric); 97 (covering flood's bar allowed "for now"); 98 (the short
pose is an open item, not a blocker).

## Reruns on `ab35400` (2026-12-01)

Run after this note was first written, on the main checkout at `ab35400` (later commits
change only `docs/`). Load is the machine's one-minute load average at start and end.

| Spec | Result | Load | Run label |
|---|---|---|---|
| `flood-boots.spec.ts` | 2 passed (5.4 min) | 7.0 to 15.2 | `fin3-flood-boots` |
| `flood-runs.spec.ts` | 1 passed (13.5 min) | 11.6 to 18.4 | `fin3-flood-runs` |
| `m3a.spec.ts` | 1 passed (38.0 min) | 32.9 to 53.9 | `fin3-m3a` |
| `flood-actions.spec.ts` | 7 passed, 2 failed (28.7 min) | 13.9 to 27.2 | `fin3-flood-actions` |
| `flood-actions.spec.ts` | 6 passed, 3 failed (48.7 min) | 53.9 to 53.5 | `fin3-flood-actions-solo` |

The two `flood-actions` runs are not evidence for or against the code. `fin3-flood-actions`
overlapped `m3b.spec.ts` on port 5303 (run in parallel at the owner's request, a departure
from the one-worktree-at-a-time rule). `fin3-flood-actions-solo` ran alone among the
tests, while other applications on the machine (a video call, a presentation program,
browsers) held the load above 50.

- `fin3-flood-actions` failed the bar-control test (amendment 98 already excludes it) and
  the graph-line test (`flood-actions.spec.ts:358`): hand 154.3 px from the line, limit
  40. Earlier runs of that test alone gave 24 and 32.9 px.
- `fin3-flood-actions-solo` failed the bar-control test (hands 28.8 to 114.5 px, limit
  16), the `gauge-1` test before the drag (50.9 px, limit 40; after the drag 13.1 px) and
  the graph-line test (423.2 px). In the two worst bar readings and in the graph-line
  reading both hands are within 2 px of each other and about 22 px above the feet, which
  is the walking pose, not the held point: the measurement was taken before Hazbot had
  arrived and raised an arm. The tests wait a fixed time after `pointAt`, and at this
  load the page's animation frames did not keep up. This is a reading of the recorded
  coordinates, not a traced cause.
- The ring tests (4 px gaps on all four targets), the `lookAt` test (0 px), the rejection
  tests and "nothing pressed" passed in both runs.

No limit was raised and no wait was lengthened in response.

### Third whole-file run and a pose probe (2026-12-01, after the table above)

| Run | Result | Load | Label |
|---|---|---|---|
| `flood-actions.spec.ts`, alone | 7 passed, 2 failed (30.8 min) | 9.1 to 17.2 | `fin4-flood-actions-quiet` |

Failed: the bar-control test (amendment 98) and the `gauge-1` test before the drag, 53.0
px against a limit of 40 (after the drag 14.0 px). The graph-line test passed at 30.2 px.

Across the three whole-file runs on `ab35400` the `gauge-1` test passed 1 of 3 and the
graph-line test 1 of 3. **S9's metric "hand within 40 px of the graph line and `gauge-1`"
is therefore not met reliably on `ab35400`.** This corrects the paragraph above that calls
the first two runs "not evidence for or against the code": load is involved, but it is
not the whole account.

What the readings show, for `pointAt gauge-1` before the drag, feet within 3 px of
(479, 313) in every run:

| Hand, px right of the feet | Hand to marker | Runs |
|---|---|---|
| 63.0 | 8.9 to 11.5 px | `s9-flood-actions-4`, `m9-flood-actions`, `a97-flood-actions-1`, `fin3-flood-actions` |
| 48.4 | 30.2 px | `s9-flood-actions-3` |
| 22.3 | 50.9, 53.0 px | `fin3-flood-actions-solo`, `fin4-flood-actions-quiet` |

The graph-line test read 22.3 px in every run in which it passed (18.8 to 32.9 px from
the line), so that test has never measured a raised arm; it passes because the standing
spot alone puts the hand within 40 px.

A probe (a temporary copy of the spec, `e2e/zz-pose-probe.spec.ts`, deleted afterwards,
which read the hand every 250 ms for 12 s after `poseSettled` returned; three runs of the
`gauge-1` test, `probe-1..3`) gave:

- `probe-1` before the drag: 3.8 px when `poseSettled` returned (the arm was not yet up
  and three looks 250 ms apart had seen no movement), 66.2 px by 3.1 s, 61.8 px from 5.0
  s to 10.2 s, then 22.3 px from the next reading at 13.7 s to the end. The page gave no
  reading for 3.5 s between the last 61.8 and the first 22.3. After the drag: 22.3
  throughout. Test failed.
- `probe-2`: before 22.3 throughout; after 63.0 throughout. Test failed.
- `probe-3` (load 17): 63.0 throughout, before and after. Test passed.

So the arm reaches the pointing pose and can later fall to the 22.3 px pose and stay
there, with nothing in the record moving Hazbot (the feet do not move). In the one case
caught, the fall came across a 3.5 s gap in which the page did not answer. 22.3 px is
probably the idle pose and 48.4 px a blend; that is an inference from the three values,
not something read from the rig.

Not established: what ends the hold. `apps/activity/src` calls `character.release()` only
in `go` and `goHome` (`features/actions.ts:482`, `:502`), both of which move the feet,
and `character.play` for `speak` and emotes, which the test does not use. The hold itself
is `Character.play("point", { hold: true })` in `packages/stage/src/character.ts`, which
plan 004 freezes. If the cause is there, the fix is a change to `packages/stage`: a
bail-out condition, reported to the owner and not decided here. `poseSettled` in the
spec also returns early when the page stalls; lengthening it was not done, because it
would not stop the hold being lost afterwards.

Ruled out by reading the code on `ab35400` (no further runs):

- **The engine.** The spec loads `/?sim=flooding-model&page=<id>` without `engine=causal`,
  so `startEngine` creates nothing; the engine's go-home rule (`engine/index.ts`,
  `goHomeIfDue`) is not on the page.
- **A dispatcher timeout.** The dispatcher ends an action after 20 s
  (`DEFAULT_MAX_REALISE_MS`) and a queued one after 15 s; either would make
  `completed.ok` false, and the test asserts it true before it measures. The failures
  are on the distance, not on that assertion.
- **Speech.** `features/hazbot.ts` plays `speak` when a line is shown; the test shows none.
- **The clip ending.** `character.ts:293-294` sets every one-shot clip to
  `clampWhenFinished`, and the `finished` listener (`character.ts:355-357`) skips a held
  clip.

That leaves the frame loop and animation mixer inside `packages/stage` under a slow or
stalled page as the place the hold is lost. The debug handle (`window.__hazbot`) returns
plain data only, so the clip weights cannot be read from a test without adding to it.

