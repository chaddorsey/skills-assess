# GOAL — RP0 → RP1 → … → RP10 → RP11 (twelve units)

Give every Evolution Readiness model exact replay (seed plus step-stamped inputs) and wire its runs and stop points into the existing save, cite and attach mechanism, then merge it into `main`.

**Repo** `/Users/chaddorsey/Dropbox/dev/hazbot`; work in a new worktree `/Users/chaddorsey/.hazbot-worktrees/evo-replay`, branch `evolution-readiness-replay` from `main`, no remote. Venue: this machine.

**Read before starting:** `docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md`, "Start here". The plan governs; where this statement and it differ, the plan wins.

**Discipline:** Each unit writes `docs/completion/025-<unit>.md` with commands and output, then ticks its box in the plan. Re-run a subagent's tests before ticking. Commit by path on the branch; the only commit made in `/Users/chaddorsey/Dropbox/dev/hazbot` is RP11's merge. A needed decision is a best guess in plan section 5, never a question to the owner. Playwright only through `tools/e2e/run-queue.sh`; RP4, RP5, RP8 await their queue run.

**Completion metrics** (every unit: plan gates N and F exit 0):
- RP0: `025-RP0.md` records `main`'s commit, the replay sha1, flood H2, and upstream-sync HEAD `7aa3c86aa1ec838da24beac4142c51866a7515e3`.
- RP1: `shell/record.test.ts`, `shell/log.test.ts` pass; `facts/fold.test.ts` passes on plan 022's 3 captured streams UNEDITED.
- RP2: two syncs print the same HEAD; `grep -c setTimeout` on the clone's `hawk-controllable.coffee` prints 0; `scripts/er-retained.test.mjs` passes.
- RP3: `shell/replay.test.ts` passes.
- RP4: queue summary line for `er-replay` says `exit=0`; `fixtures/evolution-readiness/replay-matrix.json` lists 24 ids, each `exact` or `none`; the seven models of plan section 1.3's table are `exact`.
- RP5: every `exact` id has `checkpoints: true` or `false` in the matrix; `025-RP5.md` holds ms from tick 0 to 600 per id.
- RP6: tests assert `isRunHook(erRunHook)`, `isRunRecordMember(erRunRecord)`, and `saved-runs` available in `capabilitiesOf`.
- RP7: flood's and the Lab's statement tests pass UNEDITED; `ec-statements` passes in the queue with its Reset press removed.
- RP8: queue summary line for `ec-evidence` says `exit=0`.
- RP9: `facts/interventions.test.ts` and the extractor's tests pass on plan 023's 24 streams.
- RP10: replay sha1 and flood H2 equal RP0's; `025-FINAL.md` lists every tick, the matrix and each `none` with its cause.
- RP11: `git merge-base --is-ancestor evolution-readiness-replay main` exits 0; `git diff --stat main evolution-readiness-replay` prints nothing; gates N, F at 0 on that tree.

**Boundaries — do not:**
- Push, add a remote, contact Concord, or merge into `main` before RP11.
- Patch `vendor.js`; add a patch beyond `0005-hawk-timers-by-step.patch`.
- Change wildfire's, flood's or the Lab's records, hooks, statements, tables or fixtures.
- Edit shared code beyond plan section 6, or the layout of `features/replay.ts` or `features/saved-runs.ts`.
- Mark wording approved; show this curriculum's content without `drafts=1`.

**Bail out and report — do not decide:**
- The shelf or viewer needs a shared-code edit that plan section 6 does not name.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- One of RP4's seven is not `exact` after one fix attempt on RP1 and RP3.
- A sixth patch seems needed, or another simulation's product shape would change.
- `run-queue.sh` gives up waiting (its own 4-hour limit) on an awaited run.
- At RP11 the `main` checkout is not clean, or the merged tree fails a gate or a pin after one fix.
- Anything costs money.

A model recorded `none` in RP4, or `checkpoints: false` in RP5, is a result, not a failure: diagnose it in the unit's note and continue. An honest failure is a written reason with evidence, never a loosened metric.
