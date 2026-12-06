# 018: `flood-chooser` and `flood-map` merged into `flood-engine` (before F2 and P2)

Written 2026-12-05 by the orchestrating session (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/engine`.
Required by plan 018, "Amendment 2026-12-05 (M0 and F2)": `flood-map` merged before F2 or P2.

## What was done

1. `git merge flood-chooser` (fast merge commit `5699291`): the browser gate's spec fixes (`claims-demo`, `ct-report`,
   `sim-boots`, `m3a`, `m3b`, `wildfire-claims-probe`) and `docs/completion/E2E-GATE-2026-12-05.md`. No conflicts.
2. `git merge --no-commit flood-map` (plan 013 N0 to N4 and plan 018 M0). No textual conflicts; six
   `fixtures/claims-map/reach/*.expected.json` files and `claim-affordances.ts` auto-merged.
3. Fixtures regenerated, not trusted from the text merge: `HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3`.
   One file differed from the auto-merged text:
   `fixtures/claims-map/reach/flood-facts-synthetic-a5p2-unknown-days-open-run.expected.json`, one claim's `about`
   gains `"map"` (plan 013's map affordance applied to a claim present only on `flood-engine`). The regenerated
   bytes are committed.
4. `node scripts/pedagogy-surface.mjs --check` exit 0 after the merge (the stale `surface.json` the handoff predicted
   is no longer stale).

## Gates after the merge

| Gate | Exit | Value |
|---|---|---|
| tsc in contracts, sim-host, stage, reporting, activity | 0 (each) | |
| vitest contracts / sim-host / stage / reporting | 0 | 53 / 162 / 336 / 148 passed (sim-host 145 → 162: plan 013's tests) |
| vitest activity `--maxWorkers=3` (with `HAZBOT_WRITE_FIXTURES=1`) | 0 | 157 files; 2813 passed, 6 skipped (I3: 2807) |
| `npm run -s test:scripts` | 0 | 245 tests, 243 pass, 2 skipped (U0: 230; plan 013 added scripts tests) |
| `node scripts/check-no-notify.mjs` | 0 | |
| `node scripts/pedagogy-check.mjs` | 0 | 21 checks passed |
| gate C: `git diff -- fixtures/wildfire-model fixtures/flooding-model` | empty | claims-map: the one regenerated file above |
| wildfire replay sha1 | 0 | `12bd3575be05cb93bae6d8647ed61e31be975f00` (unchanged) |

## Not verified

- No browser spec was run on the merged tree. The gate's spec fixes were verified only on `flood-chooser`.
- The H1 numbers were not re-run (the handoff asks for that before G1).
