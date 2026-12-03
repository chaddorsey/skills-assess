# Plan 009: closing note

Written by the orchestrator on 2026-12-02. Plan 009 is complete: M1, M2, M4 and M5 are ticked; M3 is
not built (the owner's H1: no holds). Branch `mvp`, worktree `~/.hazbot-worktrees/mvp`. The unit
notes are `docs/completion/009-M1.md`, `009-M2.md`, `009-M4.md`, `009-M5.md` and
`009-MERGE-MAIN.md`; the owner's rulings are amendments 10 to 14 in the plan.

## M3

Not built (H1: no holds). No file exists for it.

## The final gates, on commit `0213dcd`

`main` (at `f356453`, plan 008 amendments 17 and 18) was merged in at `b6b793e` before these runs.

- **Gate A.** `tsc --noEmit` exits 0 in contracts, stage, sim-host and activity. Vitest passes
  contracts 45, stage 336, sim-host 109, activity 1523 with 2 skipped (the plan asks at least 45, 336,
  109, 1409). `npm run test:scripts` passes 47. `node scripts/check-no-notify.mjs` and
  `node scripts/pedagogy-check.mjs` exit 0.
- **Gate C.** After the fixture-writing run (76 tests pass),
  `git diff --exit-code -- fixtures/wildfire-model` exits 0.
- **The plan's own specs, three runs each**, taken one at a time in the detached worktree
  `~/.hazbot-worktrees/statements-e2e` at `0213dcd`, port 5302, one worker. No other Playwright run
  was active when each started, and the load at the start of each was at most 15.

| Spec | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| `page-change` (3 tests) | 16:03, 3 passed, 14.3 min | 16:30, 3 passed, 15.2 min | 16:55, 3 passed, 14.8 min |
| `wordless-tour` (2 tests) | 16:17, 2 passed, 12.2 min | 16:45, 2 passed, 10.0 min | 17:10, 2 passed, 9.5 min |

- **Gate B and the plan 007 specs, once each**, same worktree, commit and rules, in this order from
  17:20 to 18:31:

```
sim-boots exit=0 start=17:20 waited=0s dur=155s commit=0213dcd load=12.52 -> 5.49 others_at_end=5 ::   1 passed (2.6m);
upstream-contract exit=0 start=17:22 waited=0s dur=120s commit=0213dcd load=5.49 -> 6.54 others_at_end=5 ::   1 passed (2.0m);
geometry exit=0 start=17:24 waited=0s dur=225s commit=0213dcd load=6.54 -> 8.19 others_at_end=5 ::   1 passed (3.7m);
view exit=0 start=17:28 waited=0s dur=104s commit=0213dcd load=8.19 -> 12.91 others_at_end=5 ::   1 passed (1.7m);
highlight-burn exit=0 start=17:30 waited=0s dur=222s commit=0213dcd load=13.63 -> 12.31 others_at_end=5 ::   1 passed (3.7m);
hazbot-on-surface exit=0 start=17:34 waited=0s dur=95s commit=0213dcd load=12.31 -> 8.88 others_at_end=5 ::   1 passed (1.6m);
graph exit=0 start=17:35 waited=0s dur=278s commit=0213dcd load=8.88 -> 12.42 others_at_end=5 ::   1 passed (4.6m);
graph-probe exit=0 start=17:40 waited=0s dur=201s commit=0213dcd load=12.42 -> 14.39 others_at_end=5 ::   1 passed (3.3m);
thinking exit=0 start=17:43 waited=0s dur=279s commit=0213dcd load=14.39 -> 15.05 others_at_end=5 ::   2 passed (4.6m);
engine-smoke exit=0 start=17:48 waited=8s dur=149s commit=0213dcd load=14.25 -> 9.11 others_at_end=5 ::   1 passed (2.5m);
inspector exit=0 start=17:51 waited=0s dur=458s commit=0213dcd load=9.11 -> 8.06 others_at_end=5 ::   1 skipped;  4 passed (7.6m);
m2 exit=0 start=17:58 waited=0s dur=911s commit=0213dcd load=8.06 -> 22.84 others_at_end=5 ::   2 passed (15.1m);
statement exit=0 start=18:14 waited=36s dur=356s commit=0213dcd load=14.19 -> 14.69 others_at_end=5 ::   1 passed (5.9m);
statement-family exit=0 start=18:20 waited=0s dur=397s commit=0213dcd load=14.69 -> 15.78 others_at_end=5 ::   1 passed (6.6m);
inspector-ideas exit=0 start=18:27 waited=4s dur=254s commit=0213dcd load=14.84 -> 9.31 others_at_end=5 ::   1 passed (4.2m);
```

  (`others_at_end` in these lines counts shells of other sessions that match the process pattern,
  not Playwright runs.) `geometry` passed in one run. `m1` was not run: it is recorded only, under
  plan 004 amendment 96.

## What changed in existing tests, each with its reason

- `packages/contracts/src/contracts.test.ts`: `ACTION_TYPES` length 34 to 35 (the `nextPage` action,
  amendment 13).
- `apps/activity/src/engine/external/recorded.test.ts`: the bundled proposal list gains
  `statement-rival` (amendment 11).
- `apps/activity/src/sims/wildfire-model/adapter.test.ts`: the script list gains `next-page`
  (amendment 14), `tour-a2p3`, `tour-a2p4`, `tour-a2p5` and `first-run-reward` (M2).
- `apps/activity/src/actions/validate.test.ts` and `apps/activity/src/sources/script/schema.json`:
  the vocabulary gained `nextPage`.
- The sibling-posing tests and one line of `apps/activity/e2e/statement-family.spec.ts`: layout
  `plain` to `stagger` (plan 008 amendment 18, which refuses a statement sign in any other layout).

## For the owner

- **What each wordless tour points at** is in `009-M2.md`. A2P4's and A2P5's are thin: A2P4 shows
  nothing new on screen (wind is inside Setup's second step), and A2P5 has no target for "top" or
  "bottom" of the mountain.
- **Wording not reviewed:** the "Next page" control's strings (`PAGE_CHANGE_WORDS`).
- **Not decided:** which evidence, if any, should make the engine move a student to the next page;
  whether a model may fire `nextPage` (it is in the `edit` tier, off for models by default).
- **Finding outside this plan:** about 15 s after the wildfire simulation reports ready, its canvas
  changes size and every on-screen target moves (`009-M2.md`). The tour waits for it; nothing else
  does.

## Not verified

- No person has looked at the tours, the Next page control or its place beside Hazbot in a browser.
- The tour's limit paths (30 s, 5 min) are tested with fake timers only.
- A script's next step runs at once after `nextPage`, while the simulation reloads.
- Nothing here was tried with `family=` together with `tour=1`.
- The Activity Player is out of scope (H2).
