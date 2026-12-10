# GOAL — AR0 → AR1 → AR2 → AR3 → AR4 → AR5 → AR6 (seven units)

Measure, diagnose and fix the replay of Evolution Readiness runs that begin at a Reset, so that every model is either exact on 20 of 20 measured runs or marked `none` with a named cause.

**Repo** `/Users/chaddorsey/Dropbox/dev/hazbot`; work in a new worktree `/Users/chaddorsey/.hazbot-worktrees/evo-after-reset`, branch `evolution-readiness-after-reset` from `main`, no remote. Venue: this machine.

**Read before starting:** `docs/plans/2026-12-10-027-fix-evolution-readiness-replay-after-reset-plan.md`, "Start here". The plan governs; where this statement and it differ, the plan wins.

**Discipline:** Each unit writes `docs/completion/027-<unit>.md` with commands and output, then ticks its box in the plan. Re-run a subagent's tests before ticking. Commit by path on the branch; no commit is made in `/Users/chaddorsey/Dropbox/dev/hazbot`. Diagnose before fixing: no fix is written for a model until AR2's note names the state that differed, with both values. A needed decision is a best guess in the plan, never a question to the owner. Playwright only through `PORT=5392 tools/e2e/run-queue.sh`; AR1, AR4, AR5 await their queue runs. Decided by the owner: the shell closes the info popup at a Reset (D7); all 24 models are measured, not only the seven (D8).

**Completion metrics** (every unit: gates N and F exit 0):
- AR0: `027-AR0.md` records `main`'s commit, the replay sha1, flood H2, and one unchanged `er-replay` queue line saying `exit=0`.
- AR1: queue summary line(s) for `er-replay-after-reset` say `exit=0`; `fixtures/evolution-readiness/after-reset-matrix.json` lists 24 ids, each with an `exact` count from 0 to 20 and, per failure, `{run, resetTick, wasRunning, difference}`.
- AR2: the unit test of `diffGraphs` passes; `027-AR2.md` names, for every id below 20 in AR1, the first differing path and its two values, or states that the snapshots are equal up to the differing hash and which candidates remain.
- AR3: each fix has a unit test that fails on the old code; `shell/record.test.ts`, `shell/replay.test.ts`, `shell/replay-matrix.test.ts` pass; the records plan 025's tests hold still load.
- AR4: queue lines for `er-replay-after-reset`, `er-replay`, `er-replay-checkpoints` say `exit=0`; `replay-matrix.json` has `replay: exact` on all 24; every id's `replayAfterReset` in `incarnations.json` is `exact` only at 20 of 20, else `none` with its count and cause.
- AR5: queue summary line for `ec-evidence` says `exit=0`.
- AR6: replay sha1 and flood H2 equal AR0's; `027-FINAL.md` lists every tick, both matrices, each remaining `none` with its cause, and what was not verified; `docs/sims/README.md` has "State after plan 027".

**Boundaries — do not:**
- Push, add a remote, or merge into `main` (the merge is the owner's word).
- Patch `vendor.js`; add a patch beyond the five in `patches/evolution-readiness/`.
- Edit shared code.
- Change wildfire's, flood's or the Lab's records, hooks, statements, tables or fixtures.
- Mark a model `exact` on fewer than 20 of 20; weaken or narrow the state hash.
- Mark wording approved; show this curriculum's draft content without `drafts=1`.

**Bail out and report — do not decide:**
- A fix needs a sixth patch or an edit to shared code.
- A fix would change what a student sees beyond the info popup closing at a Reset.
- A fix leaves a from-load replay not `exact` on any of the 24 after one attempt to restore it.
- A record saved under plan 025 no longer loads.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- `run-queue.sh` gives up waiting on an awaited run.
- Anything costs money.

A model still below 20 of 20 after its fix is a result, not a failure: write its cause and what was tried, and continue. An honest failure is a written reason with evidence, never a loosened metric.
