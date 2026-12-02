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

The gate on the merged commit is recorded below when it has run.
