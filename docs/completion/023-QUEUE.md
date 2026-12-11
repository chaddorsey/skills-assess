# 023 — the queue ledger and the merges of `evolution-readiness`

## Merges of `evolution-readiness` into `evolution-readiness-curriculum` (plan section 6.2)

| When | Merge commit | Parent on this branch | Parent on `evolution-readiness` | Gate N on the merged tree |
|---|---|---|---|---|
| EC0, 2026-12-09 | `0007ba9` (B0) | `7808930` | `12d8fff` | exit 0 |
| Start of session 2's units, 2026-12-09 (after EC4's tick, while EC5 ran in its own worktree) | `ccc32da4` (B1) | `4d918b22` | `1394bfd8` (ER3 seed, state hook, runs; ER4 graph read, regions, pointing — Node side; ER5 chrome) | exit 0 (activity 296 files, 4466 passed, 23 skipped); gate F diff empty; gate O against B1 rc 0. One conflict, `scripts/index.js` (both plans append imports): plan 022's lines taken, plan 023's three import lines re-applied |
| EC11 (after EC9's tick), 2026-12-09 | `7e7e6763` (B2) | `572fadbf` | `ce5e2194` (plan 022 finished: ER6 to ER10; its `022-FINAL.md` records 43 browser tests passed) | exit 0 on all 19 steps (activity 4661 passed, 23 skipped; scripts 441 pass, 0 fail) after `npm ci` in `tools/populations-build` (plan 022's SVG renderer); gates F, O (against `ce5e2194`), P equal to EC0's |

## The merge with `main` (2026-12-09, at the owner's word: "let's merge into main")

`main` at `58e16bbf` (138 commits past this branch's base: the `flood-engine` merges and plan 022's own merge
`c69bb223`) was merged into `evolution-readiness-curriculum` first. Three conflicts, both sides kept:
`apps/activity/src/sims/reporting-replay/replay.ts` (main's `offerOf`, this plan's `EXTRACTORS` key),
`scripts/pedagogy-scaffold-wording.mjs` and its test. Gate P's pins are now `main`'s own (the `flood-engine` merge
moved them; they are not EC0's any more).

`scripts/er-additive.test.mjs` (gate O's additive check) was first re-based on `58e16bbf` for this merge, then
**retired 2026-12-09 after the merge into `main`, at the owner's word: its job (proving plan 023 only added records to the shared stores) ended at the merge, and a fixed base commit fails on the next legitimate change to another curriculum's stores**. The file is in git history up to `495f2568`.

## Queue submissions (plan section 9; exactly two, Q1 at EC9 and Q2 at EC11)

Both from `/Users/chaddorsey/.hazbot-worktrees/evo-curr/apps/activity`, never awaited; output in `/tmp/hazbot-e2e/`.
The simulation bundles under `apps/activity/public/sim/` were copied from plan 022's worktree (built at `ce5e2194`).

| Batch | Command | Submitted | Result files | State when last read |
|---|---|---|---|---|
| Q1 | `PORT=5391 ../../tools/e2e/run-queue.sh ec-q1 ec-pages ec-question ec-statements ec-open ec-tours` | 2026-12-09 20:26 | `e2e-ec-q1-summary.txt`, `e2e-ec-q1-status.txt`, `log-ec-q1-<spec>.txt` | DONE at 20:28: `ec-pages` 21 passed, `ec-question` 2 passed, `ec-statements` 1 passed, `ec-open` 1 passed, `ec-tours` 2 passed; every line `exit=0` |
| Q2 | `GROUP=1 PORT=5391 ../../tools/e2e/run-queue.sh ec-q2 ec-pages ec-question ec-statements ec-open ec-tours er-boots sim-boots flood-boots lab-boots` | 2026-12-09 20:28 | `e2e-ec-q2-summary.txt`, `e2e-ec-q2-status.txt`, `log-ec-q2-group:….txt` | see `docs/completion/023-FINAL.md`, which copies the summary as it stood at the close |
