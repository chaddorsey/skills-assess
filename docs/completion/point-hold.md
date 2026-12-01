# The lost point hold: e2e evidence (plan 004 amendment 100)

Fix: commit `f660855`, `packages/stage/src/character.ts` (a held one-shot keeps its facing through a
flight, and the arrival swaps the base to idle underneath the hold). Unit proof:
`packages/stage/src/hold.test.ts` (three tests, failed before the change, pass after).

Branch `family-into-main` (merge `dcb54a5` of `family` into `main`, plus plan 008 draft `d70ca56` and
the fix). Runs of 2026-12-01, `HAZBOT_PORT=5193`, `--workers=1`.

## `apps/activity/e2e/flood-actions.spec.ts`, three whole-file runs with the fix

| Run | Result | Duration |
|---|---|---|
| 1 | 8 passed, 1 failed | 21.2 min |
| 2 | 8 passed, 1 failed | 18.5 min |
| 3 | 8 passed, 1 failed | 18.2 min |

- **`gauge-1` (limit 40 px): passed 3 of 3.** Hand-to-marker before / after the camera drag:
  run 1 9.8 / 11.1 px; run 2 13.5 / 11.4 px; run 3 10.4 / 9.6 px. Before the fix (amendment 99, on
  `ab35400`): passed 1 of 3, failures at 50.9 and 53.0 px.
- **Graph line (limit 40 px): passed 3 of 3.** Hand to line: run 1 16.2 px; run 2 11.0 px; run 3
  10.5 px. Before the fix: passed 1 of 3, failures at 154.3 and 423.2 px.
- Rings, `lookAt`, rejection tests and "nothing pressed": passed 3 of 3.

Amendment 99 is therefore answered: the `gauge-1` and graph-line tests pass without any limit raised,
wait lengthened or retry added.

## The bar-control test (amendment 98) is unchanged by the fix

`flood-actions.spec.ts:269` failed in all three runs (controls out of 7 beyond 16 px: 7, 5, 5; misses
24.0-169.5 px). This test was already accepted as failing (amendment 98; baseline run `a97-bar-2`:
2 of 7 missed, 24.0 and 24.7 px). To tell a regression from load, the test was run alone, twice with
`f660855`'s `character.ts` and twice with its parent's (`f660855^`), back to back on the same machine:

| Variant | Controls missed (of 7) | Misses (px) |
|---|---|---|
| with fix, run 1 | 7 | 23.1-134.5 |
| with fix, run 2 | 6 | 24.6-53.2 |
| without fix, run 1 | 6 | 25.8-61.7 |
| without fix, run 2 | 6 | 25.6-60.2 |

The fix does not change this test's result. The short point pose at bar controls (amendment 98's open
item: the hand about 48 px right of the feet instead of 62-63) is a separate defect and stays open.
That these runs miss more controls than `a97-bar-2` did is recorded, not explained.

## Other gates on the same tree

- Family e2e (`HANDOFF-FAMILY-INTEGRATION.md`'s four specs): 9 passed.
- `main`'s gate B e2e specs, family off: 26 passed, 1 skipped.
- Stage e2e (`STAGE_PORT=5182 FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit`): 57 passed (39.1 min).
- Unit: stage 336 passed; activity 1121 passed, 2 skipped; contracts 33; sim-host 109; scripts 30;
  `tsc --noEmit` clean in four packages; pedagogy-check 11/11.
