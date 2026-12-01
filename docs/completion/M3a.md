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

- `m3a.spec.ts`, `flood-boots` and `flood-runs` were not rerun on `ab35400`. Between
  their runs and `ab35400` the changes are: the flood layout's `reachControls` flag, one
  pinned layout in a unit test, one comment in `features/actions.ts`, and the
  bar-control test. None of the three specs points at a bar control.
- The whole of `flood-actions.spec.ts` was not rerun after `goHome` was added between
  bar controls; only the bar-control test was (`a97-bar-2`). The other eight tests
  passed in `a97-flood-actions-1`, which already had the layout change.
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
