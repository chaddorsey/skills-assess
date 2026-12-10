# 023 — the queue ledger and the merges of `evolution-readiness`

## Merges of `evolution-readiness` into `evolution-readiness-curriculum` (plan section 6.2)

| When | Merge commit | Parent on this branch | Parent on `evolution-readiness` | Gate N on the merged tree |
|---|---|---|---|---|
| EC0, 2026-12-09 | `0007ba9` (B0) | `7808930` | `12d8fff` | exit 0 |
| Start of session 2's units, 2026-12-09 (after EC4's tick, while EC5 ran in its own worktree) | `ccc32da4` (B1) | `4d918b22` | `1394bfd8` (ER3 seed, state hook, runs; ER4 graph read, regions, pointing — Node side; ER5 chrome) | exit 0 (activity 296 files, 4466 passed, 23 skipped); gate F diff empty; gate O against B1 rc 0. One conflict, `scripts/index.js` (both plans append imports): plan 022's lines taken, plan 023's three import lines re-applied |

## Queue submissions (plan section 9; exactly two, Q1 at EC9 and Q2 at EC11)

None yet. Nothing a browser could show exists before EC9 attaches the curriculum (D14).

| Spec | State |
|---|---|
