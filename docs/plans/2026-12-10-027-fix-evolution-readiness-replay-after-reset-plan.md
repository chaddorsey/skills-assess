# Plan 027 — Evolution Readiness: diagnose and fix replay of a run that begins at a Reset

**Status: accepted by the owner on 2026-12-10 ("close the info popup; remeasure"). Nothing is built. The goal statement
is `docs/GOAL-EVOLUTION-READINESS-AFTER-RESET.md`.** Written by the session that executed plan 025,
from that plan's notes, its fixtures and the code on `main` at `d47e8552` (the merge of plan 025). The causes below
marked "not identified" are not identified; this plan's first units find them before anything is fixed.

## The problem in one paragraph

Every Evolution Readiness model replays exactly from a page load (24 of 24, `fixtures/evolution-readiness/replay-matrix.json`).
A run that begins at a press of Reset does not always: seven models are marked `replayAfterReset: "none"` in
`apps/activity/src/sims/evolution-readiness/incarnations.json`, and a save from such a run on those models is written
`reproducible: false` with the reason "this model's runs do not replay exactly after a reset" and offers no Replay
button (`run-record.ts`, `ER_NOT_REPRODUCIBLE.afterResetNone`). A student who presses Reset between tries — the normal
way to try again — loses the film for every try but the first on those seven. No saved run is ever replayed wrongly:
the replayer refuses at `load` or stops at the first differing hash.

## Start here (reading order for an agent with no history)

1. This file, whole.
2. `docs/completion/025-RP4.md`, section "The `none`s and their causes"; `docs/completion/025-RP5.md`;
   `docs/completion/025-FINAL.md`, section 'Every "none" and "false", and why'.
3. `apps/activity/src/sims/evolution-readiness/shell/record.js`, the header (the record format, `start.via`,
   `start.leftover`) and `snapshotState` / `diffState` / `restoreState`; `shell/replay.js`, the header and `toStart`;
   `shell/replay-checkpoints.js` and the snapshot code it gates (a generic object-graph snapshot, roots `env`,
   `window.model`, `ExtMath`, the charts store).
4. `apps/activity/e2e/er-replay.spec.ts` (step 4 of its header, "AFTER A RESET") and `er-replay-inputs.ts` (each
   model's `first` and `second` episode).
5. The plan 025 file, section "Setting up the worktree, and the gates written out": gates N and F and the two pin
   commands are used here unchanged. `docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md`.

Work in a new worktree `/Users/chaddorsey/.hazbot-worktrees/evo-after-reset`, branch `evolution-readiness-after-reset`
from `main`. No remote; nothing is pushed. Playwright only through `PORT=5392 tools/e2e/run-queue.sh <label> <spec>`
(result: `/tmp/hazbot-e2e/e2e-<label>-summary.txt`). After any change under `shell/`, run
`npm run build:sim -- evolution-readiness`; in a new worktree `mkdir -p apps/activity/public/sim` first.

## 1. What is known

### 1.1 How an after-Reset run is recorded and replayed today (plan 025 BG8)

- The library's Reset does not re-seed the generators and does not clear everything. The recorder
  (`shell/record.js`) starts a new episode at a Reset with `start {via: "reset", rng, settings, leftover?}`: the two
  generator states and the controls' settings as the Reset press found them, and `leftover`, a sparse difference
  between the page's state at load and its state after the Reset over a fixed set of things: `env.season`,
  `env.date`, every cell's primitive properties, `window.model`'s primitive own properties.
- The replayer (`shell/replay.js` `toStart`) loads a fresh page, applies the settings, restores the generators,
  synthesizes a Reset press, lays `leftover` over the result and compares the state hash with the record's
  `startHash`. The hash (FNV-1a 32) covers agents (species, x, y, primitive properties), `env.season`, `env.date`,
  cells' primitive properties and the generator states.
- So anything a Reset leaves behind that is neither in `leftover`'s fixed set nor in the hash is invisible at tick 0
  and shows up later as a differing hash, or as an input whose target element does not exist.

### 1.2 The seven, with the evidence on disk

`incarnations.json` marks an id `none` if any queue run of the present code was `none` (runs named `er-replay-full3`,
`rerun`, `rp5-write`, `er-replay-final`). The matrix file holds the last write run only.

| id | Evidence (`incarnations.json` `replayEvidence`; `replay-matrix.json` `afterResetDifference`) | Cause |
|---|---|---|
| `field-one-plant-one-sunlight` | The replay stops at tick 0: the recorded mousedown's target `[id="environment"] > div:nth-child(2) > div:nth-child(1)` is not on the page | **Known** (`025-RP4.md`): the info tool's popup stays in `#environment` after a Reset and takes the next press on the field; a fresh page has no such element |
| `field-one-plant-variation` | The same, target `… > div:nth-child(2) > div:nth-child(2)` | Known, the same |
| `field-water-one-plant-variation` | The same | Known, the same |
| `five-water-three-plants` | First differing hash at tick 10 | **Not identified.** `025-RP4.md`'s guess: state held in objects of the library or the species, not primitives |
| `dam-plants-rabbits` | First differing hash at tick 10 | Not identified; the same guess |
| `super-model-no-foxes` | First differing hash at tick 10 in `er-replay-full3`; exact in the matrix file's run | Not identified; **intermittent** |
| `grass-rabbits-variation` | First differing hash at tick 10 in `rp5-write` only; RP4 measured it exact | Not identified; **intermittent** |

### 1.3 The result varies from run to run

`er-replay.spec.ts`'s header records that `hawk-controllable`'s `afterReset` was `none` in one run and `exact` in the
next; `super-model-no-foxes` and `grass-rabbits-variation` above did the same; `super-model-foxes-open` was `none` in
RP4's table and is `exact` now. The spec's inputs are scripted, so the variation is not in what was pressed. What
could vary between two runs of the same script, none of it measured:

- where in a step the Reset press lands (the spec presses by wall clock; a step may be in flight, an animation or a
  message box may be pending);
- how many ticks the first episode reached before the Reset (the tick counts in the matrix differ by a few from run
  to run: 200 to 211), hence what the first episode left behind;
- a timer of the model's own that outlives the Reset (plan 025 patched the hawk's two; `grass-variation` has a
  wall-clock timer believed to be display only, unproven).

This is the central fact for the plan: **one measurement per model is not evidence.** A model marked `exact` after a
Reset today is marked on a single passing run, and may be as intermittent as the others.

### 1.4 Tools that already exist

- The object-graph snapshot behind checkpoints (plan 025 RP5): it serializes everything reachable from `env`,
  `window.model`, `ExtMath` and the charts store (0.34 MB to 37.5 MB per model, `replay-matrix.json`
  `checkpointBytes`). Two such snapshots can be compared node by node; that comparison does not exist yet.
- `hazbotReplay.reloadPage()` and the host hook's reload (BG9): a fresh replay page in about 115 ms.
- The gate's after-Reset step and its scripts for all 24 models.

## 2. Decided

| # | Decision | Reason |
|---|---|---|
| D1 | Diagnose before fixing. No fix is written for a model until a note names the exact state that differed, with the two values | The four unidentified causes carry a guess, not a finding; `leftover` was itself built on a partial list and three earlier guesses in plan 025 were corrected by measurement |
| D2 | Every after-Reset verdict comes from repeated runs: 20 after-Reset episodes per model, with the Reset pressed at varied points (see AR1). `exact` means 20 of 20 | Section 1.3. The number is fixed here so it is not chosen after seeing results |
| D3 | The diagnostic is a diff of two object-graph snapshots taken at tick 0 of the after-Reset episode: on the recording page just after the Reset, and on the replay page just after `toStart`. Then, if they are equal, at each tick until the first differing hash | It sees everything `leftover` and the hash do not, with no guess about where to look |
| D4 | A fix lives in our shell (`record.js`, `replay.js`, `shell.js`, `log.js`) or, where the state is the library's and cannot be reached from outside, in the record (`leftover` widened to carry it). `vendor.js` is never patched | Plan 025's boundary, kept |
| D5 | The saved record format stays `er-record/1` if a change is additive and optional (as `leftover` was); a change old records cannot be read under gets a new format tag and old records keep replaying under the old path | Saves made since plan 025 must keep working |
| D7 | **Decided by the owner, 2026-12-10 ("close the info popup"):** our shell closes the info tool's popup when Reset is pressed (option B of section 3), on the live page and so in the replay | It was this plan's guess G1. The alternative, recording the popup in `leftover` and recreating it in the replay, is rejected: more code, more fragile, and the popup describes an organism the Reset has just removed |
| D8 | **Decided by the owner, 2026-12-10 ("remeasure"):** all 24 models are measured 20 times, not only the seven, and `incarnations.json` is rewritten from those results. A model may move from `exact` to `none` | It was this plan's guess G3. A verdict from one run is not evidence (section 1.3) |
| D6 | A model that is still not 20 of 20 after its fix stays `none` with its cause written down. That is a result, not a failure | The product already handles `none` honestly |

## 3. Options for the fix, to be chosen per cause in AR3 (recorded now so they are not re-derived)

| Option | What it does | For | Against |
|---|---|---|---|
| A. Widen `leftover` | Add the identified state to `snapshotState` / `diffState` / `restoreState` and to the hash | Smallest change; the pattern exists | Only reaches state that is plain data on reachable objects; one more fixed list that can be incomplete again |
| B. Clean at Reset | Our shell removes what the library's Reset leaves (for example closes the info popup, clears a leftover flag) in `wrapReset`, on the live page and so in the replay too | Removes the cause instead of copying it; fixes the three known `field-*` models directly | Changes what the student sees at a Reset (the popup closes). A product change, though a small one: the owner chose it, D7 |
| C. Carry the start as a full snapshot | The record of an after-Reset episode carries the object-graph snapshot at its tick 0; the replayer restores it instead of synthesizing a Reset | Exact by construction wherever checkpoints work | 0.34 to 37.5 MB per save; checkpoints do not work on 2 models; DOM the model made is not in the snapshot (the reason those 2 fail) |
| D. Replay the whole session | The record chains episodes: to replay episode 2 the replayer replays episode 1 and its Reset first | No new state capture; uses only what is proven exact | Records and load time grow with every Reset; a pre-plan-027 save has no chain; and it only works if a replayed Reset lands in the same state as the live one, which is the thing in doubt |

**Rejected outright:** making the live Reset reload the simulation frame (it would discard the student's settings
and the first run's chart, and changes the product for every model); marking every after-Reset save not reproducible
(gives up the 17 that work); loosening the hash so the difference is not seen (a replay that differs must be refused).

## 4. Best guesses (the work proceeds on each; the owner may overrule)

| # | Guess | What changes if overruled |
|---|---|---|
| G2 | 20 runs per model is enough to call a model exact (at a true failure rate of 1 in 10, 20 clean runs happen about 12% of the time; at 1 in 4, under 1%) | Raise the count; the cost is queue time (AR1 measures it) |

## 5. Named edits outside this plan's own files

This plan's own files: everything under `apps/activity/src/sims/evolution-readiness/`,
`packages/sim-host/src/sims/evolution-readiness/`, `fixtures/evolution-readiness/`, and
`apps/activity/e2e/er-replay*.spec.ts`, `er-replay-inputs.ts`, `ec-evidence.spec.ts`. **No edit to shared code is
expected.** If one is needed, that is a bail-out.

## 6. Units

Every unit: gates N and F exit 0; write `docs/completion/027-<unit>.md` with commands and output; tick the box here;
commit by path on the branch. Re-run a subagent's tests before ticking.

### [x] AR0 — base and pins

- **Done when:** `027-AR0.md` records `main`'s commit, the replay sha1 and flood H2 as measured (expected from plan
  025: `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`, `cdd032f38a140ade9ff38dda8ef67aef774323b3`), and the queue summary
  line of one unchanged `er-replay` run.

### [x] AR1 — measure how often (browser; awaited)

- **Do:** a new spec `apps/activity/e2e/er-replay-after-reset.spec.ts`: per model, 20 times: load with seed 7, play
  the script's `first` episode, press Reset, play `second`, read the record, replay it in a fresh page, write the
  verdict and the first difference. The Reset is pressed at a varied point: for run `k` (0 to 19), after the first
  episode has reached tick `60 + 7k`, and alternately while running and while paused. Results to
  `fixtures/evolution-readiness/after-reset-matrix.json`: per id, `exact` count of 20, and each failure's
  `{run, resetTick, wasRunning, difference}`.
- If 24 models × 20 runs would outlast `run-queue.sh`'s 4-hour wait, split the spec's run by model group (an
  environment variable naming the ids) into several queue runs with labels `er-replay-after-reset-<n>`; each must
  say `exit=0`.
- **Done when:** the queue summary line for `er-replay-after-reset` says `exit=0` (the spec fails only on a harness
  error, never on a verdict); the file lists 24 ids, each with a count from 0 to 20; `027-AR1.md` holds the table and
  says, per failing id, whether the failures gather at particular Reset points (running or paused; tick ranges).

### [x] AR2 — find what differs

- **Do:** a snapshot diff: `diffGraphs(a, b)` beside the checkpoint code, returning the paths (from a root, by
  property name) at which two object-graph snapshots differ, with both values; a unit test of it on hand-made graphs.
  For each id with a failure in AR1, at the failing Reset point: snapshot on the recording page after the Reset and
  on the replay page after `toStart`, diff; if equal, diff after each tick up to the first differing hash. For the
  three `field-*` models also list the children of `#environment` on both pages.
- **Done when:** `027-AR2.md` names, per failing id, the first differing path and its two values, or says in so many
  words that the graphs are equal up to the differing hash (then the state is outside the snapshot's roots: say
  which candidates remain — closures, DOM, timers — and what was tried). No fix is written in this unit.

### [x] AR3 — fix, one cause at a time

- **Do:** for each cause AR2 names, choose from section 3's options and write the choice and the reason in the note
  before the code. The info popup: option B (D7). Unit tests in `shell/record.test.ts` / `shell/replay.test.ts`
  that fail on the old code for each fix.
- **Done when:** those tests pass; `shell/record.test.ts`, `shell/replay.test.ts`, `shell/replay-matrix.test.ts`
  pass; a record saved before this unit (the fixture records plan 025's tests hold) still loads.

### [ ] AR4 — measure again (browser; awaited)

- **Do:** `er-replay-after-reset` again (20 per model), then `er-replay` and `er-replay-checkpoints`. Rewrite
  `replayAfterReset` and its evidence line in `incarnations.json` from this run alone: `exact` at 20 of 20, else
  `none` with the count and the cause.
- **Done when:** the three queue summary lines say `exit=0`; `replay-matrix.json`'s `replay` is `exact` on all 24
  (unchanged from plan 025); `027-AR4.md` holds the before and after counts per id. An id below 20 of 20 is a
  result: its cause and what was tried are in the note.

### [ ] AR5 — through the product (browser; awaited)

- **Do:** in `ec-evidence.spec.ts`, a case on one model AR4 moved from `none` to `exact` (if any): record, Reset,
  record again, pause, save; the save is `reproducible: true`; the film opens and its check says `exact`. The
  existing a10p1 assertion that a save after a Reset is not reproducible is kept only if a10p1's model
  (`super-model-no-foxes`) is still `none`; otherwise it is moved to a model that is.
- **Done when:** the queue summary line for `ec-evidence` says `exit=0`. If AR4 moved no id, this unit's note says so
  and the box is ticked with the spec unchanged.

### [ ] AR6 — close

- **Done when:** gates N and F exit 0; the replay sha1 and flood H2 equal AR0's; `docs/completion/027-FINAL.md` lists
  each tick, the two matrices, each remaining `none` with its cause, each guess, and what was not verified;
  `docs/sims/README.md` gains "State after plan 027". Nothing is pushed or merged: the merge into `main` is the
  owner's word.

## 7. Boundaries and bail-outs

**Do not:** push or add a remote; merge into `main`; patch `vendor.js`; add a patch beyond the five in
`patches/evolution-readiness/`; edit shared code; change wildfire's, flood's or the Lab's records, hooks, statements,
tables or fixtures; mark a model `exact` on fewer than 20 of 20; weaken or narrow the state hash.

**Bail out and report — do not decide:**

- A fix needs a sixth patch to the upstream clone, or an edit to shared code.
- A fix would change what a student sees beyond the info popup closing at a Reset (D7).
- A fix makes a from-load replay (`replay` in `replay-matrix.json`) anything but `exact` on any of the 24 and one
  attempt does not restore it.
- A record saved under plan 025 no longer loads.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- `run-queue.sh` gives up waiting on an awaited run.
- Anything costs money.

Anything else that fails is diagnosed in the unit's note and work continues. An honest failure is a written reason
with evidence, never a loosened check.

## 8. Not verified (when this plan was written)

- Why the result varies between runs (section 1.3 lists candidates; none was measured).
- That the 17 models marked `exact` after a Reset are exact more than once (D8; AR1 measures it).
- That the object-graph snapshot can be taken on the live recording page (plan 025 took it only in replay pages).
- How long 24 models × 20 after-Reset runs take in the queue. Plan 025's `er-replay` (24 models, one after-Reset
  run each, plus two replays) took about 7 minutes; AR1 may need to be split into several queue runs to stay inside
  `run-queue.sh`'s 4-hour wait.
- Whether the "first differing hash at tick 10" failures differ already at tick 1 (hashes are taken every 10 ticks;
  the a2p1 finding in `docs/completion/025-RP8.md` did).
- Whether `grass-variation`'s wall-clock timer is display only.
