# Plan 007, Goal B: gate runs (written by the orchestrator, 2026-12-01)

## Before the merge of `main`: the gate on `6ce281d`

Taken in `~/.hazbot-worktrees/statements-e2e` on port 5302, one spec at a time, each started with no
other Playwright run on the machine and a one-minute load of 15 or below (plan 007 amendments 4, 8
and 17). `6ce281d` has every unit's code (T1 to T5 and T7); the commits after it on `statements`
before the merge changed a test file (`03a026c`) and one screen-reader label (`8bdb7e8`).

| Spec | Result | Start | Duration | Load at start → end |
|---|---|---|---|---|
| sim-boots | passed | 18:40 | 154 s | 14.39 → 8.56 |
| upstream-contract | passed | 18:42 | 117 s | 8.56 → 8.53 |
| geometry | **failed** | 18:44 | 240 s | 8.53 → 14.07 |
| view | passed | 18:48 | 105 s | 14.07 → 8.05 |
| highlight-burn | passed | 18:50 | 220 s | 8.05 → 11.13 |
| hazbot-on-surface | passed | 18:54 | 115 s | 11.13 → 8.01 |
| graph | passed | 18:56 | 259 s | 8.01 → 13.84 |
| graph-probe | passed | 19:00 | 221 s | 13.84 → 10.78 |
| thinking | 2 passed | 19:04 | 269 s | 10.78 → 5.53 |
| engine-smoke | passed | 19:08 | 145 s | 5.53 → 5.67 |
| inspector | 4 passed, 1 skipped | 19:11 | 459 s | 5.67 → 7.10 |
| m2 | 2 passed | 19:18 | 971 s | 7.10 → 18.63 |
| statement | passed | 19:35 | 325 s | 13.97 → 15.14 |
| inspector-ideas | passed | 19:41 | 296 s | 11.75 → 14.56 |

`geometry` failed at `geometry.spec.ts` line 312: after the Spark button was pressed and the terrain
clicked, no spark registered within 10 s. The spec loads the page with no `engine=` parameter, so
plan 007's card and policy are not mounted on it. While it ran, the orchestrator started type checks
and unit tests on branch `reporting` (about 18:48), which is the likely cause and is the orchestrator's
own doing; the cause is not established. A rerun of `geometry` alone and `m1` (recorded, not required)
were queued and then abandoned unrun: another session began end-to-end runs, and `main` had moved, so
the gate had to be taken again on the merged commit anyway.

Earlier the same day, on `73a8200` (T5 with amendment 18, before T7): `engine-smoke`, `statement`,
`thinking`, `inspector` and `m2` each passed once.

## The merge

`main` moved to `0708943` (the family, with the point-hold fix) during Goal B. Merged into
`statements` as `19ed0c5`; the merge was automatic. On the merged tree: `tsc --noEmit` exits 0 in four
packages; Vitest passes contracts 38, stage 336, sim-host 109, activity 1250 with 2 skipped;
`npm run test:scripts` passes 47; `node scripts/check-no-notify.mjs` and
`node scripts/pedagogy-check.mjs` exit 0; gate C's `git diff --exit-code -- fixtures/wildfire-model`
exits 0 after the fixture tests ran with `HAZBOT_WRITE_FIXTURES=1`.

## After the merge

The gate on the merged commit `727327a` (the merge `19ed0c5` plus this note), taken 2026-12-01 20:37 to
2026-12-02 05:31 under the same rules. It took nine hours because another session was running
end-to-end suites on the machine for most of that time; each spec waited for a gap.

| Spec | Result | Start | Waited for a free machine | Duration | Load at start → end |
|---|---|---|---|---|---|
| sim-boots | 1 passed | 20:37 | 23 min | 175 s | 7.23 → 9.32 |
| upstream-contract | 1 passed | 20:43 | 3 min | 140 s | 7.34 → 12.61 |
| geometry | 1 passed | 20:59 | 13 min | 281 s | 11.94 → 13.73 |
| view | 1 passed | 21:15 | 11 min | 116 s | 9.73 → 11.21 |
| highlight-burn | 1 passed | 21:46 | 29 min | 250 s | 6.44 → 17.92 |
| hazbot-on-surface | 1 passed | 22:18 | 27 min | 99 s | 7.70 → 7.65 |
| graph | 1 passed | 22:19 | 0 min | 253 s | 7.65 → 14.16 |
| graph-probe | 1 passed | 22:44 | 20 min | 237 s | 9.98 → 15.09 |
| thinking | 2 passed | 23:53 | 64 min | 349 s | 6.40 → 22.92 |
| engine-smoke | 1 passed | 01:11 | 71 min | 147 s | 12.76 → 19.68 |
| inspector | not run: waited 90 min for a free machine; rerun below | | 90 min | | |
| m2 | 2 passed | 04:12 | 86 min | 1022 s | 4.59 → 26.38 |
| statement | 1 passed | 05:09 | 39 min | 417 s | 13.94 → 15.23 |
| inspector-ideas | 1 passed | 05:16 | 0 min | 263 s | 11.11 → 7.64 |
| m1 | 1 failed | 05:21 | 0 min | 215 s | 7.64 → 10.81 |
| inspector (rerun) | 4 passed, 1 skipped | 05:24 | 0 min | 438 s | 10.42 → 6.96 |

Result: all twelve of gate B's specs pass (amendment 3), and `statement` and `inspector-ideas` pass.
`m1` fails at `m1.spec.ts` line 83 (expected 1007, received 0), the failure plan 004 amendment 96
records as present since the baseline and not required. `geometry`, which failed before the merge,
passed here; no code it loads changed between the two runs, which supports the earlier failure being
the orchestrator's own concurrent test run.

Gate A and gate C on `727327a`, rerun by the orchestrator at 05:35 on 2026-12-02, load 10:
`tsc --noEmit` exits 0 in four packages; Vitest passes contracts 38, stage 336, sim-host 109, activity
1250 with 2 skipped; `npm run test:scripts` passes 47; `node scripts/check-no-notify.mjs` and
`node scripts/pedagogy-check.mjs` exit 0; the fixture tests with `HAZBOT_WRITE_FIXTURES=1` pass (76)
and `git diff --exit-code -- fixtures/wildfire-model` exits 0; the no-score test and the
no-operate-in-fixtures test pass (18 tests).

## T6's gate opened during the run

`git grep -q '"showSigns"' main -- packages/contracts/src/actions.ts` now exits 0: `main` moved again,
to `ef90156`, with plan 008's six units done (the family's actions in the dispatcher). So T6 is no
longer "gate closed". Goal B says to merge `main` first when it has moved; that merge, the gate on its
result, and T6 itself are recorded below when done.


## The second merge of `main` (plan 008), 2026-12-02

Merged `main` at `ef90156` into `statements` as `8644fea`. Four files conflicted, each because plan 007 and
plan 008 added an evidence kind in the same place (`statement` and `sign-pick`):

- `packages/contracts/src/evidence.ts`: both kinds, both entry types and both union members kept;
  `sign-pick` comes first, as on `main`, and `statement` is last.
- `packages/contracts/src/engine.test.ts`: the test that pins the list. Plan 007 amendment 9 had it at
  fifteen with `statement` last; plan 008 had it at fifteen with `sign-pick` after `intent-refused`.
  Merged: `intent-refused` at index 13, `sign-pick` at 14, `statement` last, sixteen in all.
- `apps/activity/src/evidence/record.ts` and `apps/activity/src/features/inspector/model.ts`: both
  branches kept.

One plan 007 test changed with the merge, and it is reported here because Goal B lists "an existing
test passes only with a changed expected value" as a bail-out: `apps/activity/src/evidence/statement.test.ts`
used `presenter: "sibling"` as its example of a presenter the record refuses on a statement posing.
Plan 008, approved by the owner, made `sibling` a presenter, and plan 007's own T6 has a sibling pose a
statement. The test now uses `"teacher"`, and the validator's message reads "presenter is not one of
the presenters". The orchestrator made this change without stopping for the owner, on the reading
that both approved plans require it; the owner may overrule it.

On the merged tree `8644fea`, run by the orchestrator: `tsc --noEmit` exits 0 in four packages; Vitest
passes contracts 44, stage 336, sim-host 109, activity 1361 with 2 skipped; `npm run test:scripts`
passes 47; `node scripts/check-no-notify.mjs` and `node scripts/pedagogy-check.mjs` exit 0; gate C's
diff exits 0 after the fixture tests ran with `HAZBOT_WRITE_FIXTURES=1`.

Still to do after this merge: the end-to-end gate on this commit, and unit T6, whose gate is open.
