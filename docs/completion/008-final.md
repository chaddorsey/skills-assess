# Plan 008 — final verification (2026-12-02)

Branch `family-actions`, after merging `family-actions-a6` (A6, `017fa07`) into A1–A5 (`b610f95`).
Run by `final008.sh` (the session's scratchpad), one worker, port 5194.

## Gate A
- `npx tsc --noEmit` exits 0 in `packages/contracts`, `packages/stage`, `packages/sim-host`, `apps/activity`.
- vitest: contracts 39 passed; stage 336 passed; sim-host 109 passed; activity 1232 passed + 2 skipped.
- `npm run test:scripts` exits 0; `node scripts/pedagogy-check.mjs`: 11 checks passed, 0 skipped.

## Gate C
- `HAZBOT_WRITE_FIXTURES=1 npx vitest run` (apps/activity), then `git diff --exit-code -- fixtures/`: exit 0.

## Gate B (12 specs, one run)
- 16 passed, 1 skipped, 1 failed: `m2.spec.ts:202` (pass A), hand 50.9 px from the line's steepest point
  (limit 40), in a 52-minute run under load.
- Re-run alone, per the plan's rule for failures under load, as an A/B (`-g "pass A"`, three runs each):

  | Code | Runs | Hand gap (px) |
  |---|---|---|
  | HEAD (A4's `features/actions.ts`, stand-aside) | 3/3 passed | 11.5, 13.6, 11.0 |
  | `features/actions.ts` from `eb4c419` (before A4) | 3/3 passed | 11.9, 11.8, 13.1 |

  Load average 5.6 at the start and 17.8 at the end. A4 does not move the hand; the failure is load.
- `m1` (recorded only, not in gate B): failed, "still lit after the screenshot was taken, over the whole burn".

## Family and new specs (one run)
- `family`, `family-c2`, `family-c4`, `family-huddle`, `family-actions`, `family-demo`, `family-pages`,
  `inspector-family`: 18 passed, 1 failed: `family.spec.ts:67`, feet 5.7 px from the slot. This is the feet
  flake shown to predate A2/A3 (`008-A2-A3.md`, A/B 6 runs each); likely `FamilyCharacter.stepTravel` in
  `packages/stage`, not touched by plan 008.

## Family off
- `flood-actions`, `cbio-actions`, `flood-boots`, `cbio-boots`: 17 passed, 1 failed: the known bar-control
  test (`flood-actions.spec.ts:269`, plan 004 amendment 98; `point-hold.md` A/B).

## Stage e2e
- `STAGE_PORT=5182 FAMILY_CHARACTERS=mannequin,chick,crocodile,rabbit`: 57 passed.

PNGs under `docs/completion/` rewritten by the runs were restored with `git checkout`.
