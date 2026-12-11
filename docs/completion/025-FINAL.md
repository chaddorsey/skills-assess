# Plan 025 — final note: exact replay, saved runs and saved moments for Evolution Readiness

Plan: `docs/plans/2026-12-10-025-feat-evolution-readiness-replay-and-saved-runs-plan.md` (the plan governs; where this
note and the plan differ, the plan wins). Worktree `/Users/chaddorsey/.hazbot-worktrees/evo-replay`, branch
`evolution-readiness-replay`, made from `main` at `88e78e345b57068129e0d7627a4817b81aec88ed`. The goal statement is
`docs/GOAL-EVOLUTION-READINESS-REPLAY.md`.

**Status.** Units RP0 to RP9 are ticked in the plan; each has a note `docs/completion/025-<unit>.md` and a commit.
RP10 is this note and the section "State after plan 025" in `docs/sims/README.md`. RP11 (the merge into `main`) is
recorded in the section "RP11 — the merged tree" below, filled by the orchestrator before the merge, as is "RP10 — gates and pins on the branch". Nothing is pushed and no remote exists.

What was built, in one paragraph: the shell records each episode (seed, tick-stamped inputs, hashes) with
`shell/record.js`; replays it exactly in a second frame through `shell/replay.js` (`window.hazbotReplay`); the host
hook `erRunHook` and the adapter member `erRunRecord` make the repository's `saved-runs` capability available for
Evolution Readiness; the statement card accepts a run "as far as the stop"; the shelf saves a paused run as a moment
with a state piece; the fact fold classifies the student's interventions. All 24 incarnations replay exactly.

Values held for the whole plan (`docs/completion/025-RP0.md`): replay sha1
`63b903c0bc9c6e8f52d9b4518267c2f6a187923a`; flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`; upstream-sync HEAD
`7aa3c86aa1ec838da24beac4142c51866a7515e3` with four patches (pin
`867018e52db0fbb886c4e8dc91b96006390d94c6`), which became `a85ed7897928aaa8131f97b1cc20c9a593dc3b6e` with five patches
at RP2 (`docs/completion/025-RP2.md`). The build string is `er/867018e+5+022-ER2`.

## RP10 — gates and pins on the branch

Run by the orchestrator on 2026-12-10 on the branch at `8ca97424` plus this note and the README section (both
documents only; neither is read by a gate). Gates N and F, written out in the plan ("Setting up the worktree, and the
gates written out"):

```
[tsc packages/contracts] exit=0
[tsc packages/reporting] exit=0
[tsc packages/sim-host] exit=0
[tsc packages/stage] exit=0
[tsc apps/activity] exit=0
[vitest packages/contracts] exit=0
[vitest packages/reporting] exit=0
[vitest packages/sim-host] exit=0
[vitest apps/activity] exit=0
[test:scripts] exit=0
[check-no-notify] exit=0
[pedagogy-check] exit=0
[pedagogy-surface --check] exit=0
[pedagogy-scaffold-wording --check] exit=0
[pedagogy-glosses --check] exit=0
[pedagogy-situations --check] exit=0
[pedagogy-affordances --check] exit=0
[pedagogy-dependencies --check] exit=0
[pedagogy-questions --check] exit=0
[F: write fixtures] exit=0
[F: git diff fixtures] exit=0
GATES fail=0
```

Pins, by the plan's two commands (`npm run replay` with `REPLAY_OUT`; the flood `e2-offline.test.ts` run with
`HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict`, sha1 of `all+D8-strict+product/e2-aggregates.json`):

```
replay exit=0
replay sha1 63b903c0bc9c6e8f52d9b4518267c2f6a187923a
h2 test exit=0
flood H2 cdd032f38a140ade9ff38dda8ef67aef774323b3
```

Both equal `docs/completion/025-RP0.md`. `docs/sims/README.md` has the section "State after plan 025 (added
2026-12-10)". Nothing is pushed; `git remote` prints nothing.

## RP11 — the merged tree (filled before the merge)

Measured 2026-12-10, before the merge:

- `git -C /Users/chaddorsey/Dropbox/dev/hazbot rev-parse main` printed `88e78e345b57068129e0d7627a4817b81aec88ed`,
  and `git merge-base main evolution-readiness-replay` printed the same commit: `main` has not moved since the branch
  was made. `git merge main` in the worktree printed `Already up to date.` So the tree merged with `main` is the
  branch's own tree, and `main`'s own pins are RP0's (RP0 measured them on `88e78e34`).
- The gate N and F results and the two pins of the merged tree are therefore the block in "RP10 — gates and pins on
  the branch" above: 21 lines `exit=0`, `GATES fail=0`, replay sha1 `63b903c0bc9c6e8f52d9b4518267c2f6a187923a`,
  flood H2 `cdd032f38a140ade9ff38dda8ef67aef774323b3`. The orchestrator runs the gates once more on the commit that
  holds this note, immediately before the merge, and merges only on `GATES fail=0`; that run cannot be written into a
  file of the tree it measures, so it is reported in the session, and anyone can repeat it on `main` after the merge.
- `git -C /Users/chaddorsey/Dropbox/dev/hazbot status --short` printed nothing and
  `git -C /Users/chaddorsey/Dropbox/dev/hazbot branch --show-current` printed `main`.

The merge: `git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --no-ff evolution-readiness-replay`, the one commit this
plan makes in that checkout. To check afterwards: `git merge-base --is-ancestor evolution-readiness-replay main` exits
0 and `git diff --stat main evolution-readiness-replay` prints nothing. Nothing is pushed.

## Every unit's tick

Commits are from `git log --oneline main..HEAD` (short hashes). RP5 also has `f4cc3f28` (the BG9 text in the plan);
RP8 also has `6dcaaec8` (its first, bailed-out state) and `77fa2831` (the a2p1 fix).

| Unit | What it delivered | Commit | Note | Checkable evidence named in the note |
|---|---|---|---|---|
| RP0 | The branch, the base and the pins | `9d783762` | `docs/completion/025-RP0.md` | Gates N and F every line `exit=0`, `GATES fail=0`; replay exit 0, sha1 `63b903c0…`; H2 test exit 0, `cdd032f3…`; upstream-sync HEAD `7aa3c86a…` |
| RP1 | The episode recorder and `tick`, `phase` on every logged event; `FieldPressed` | `2e11f44f` | `docs/completion/025-RP1.md` | `record.test.ts`, `log.test.ts`, `facts/fold.test.ts`: 3 files, 52 tests passed; `fold.test.ts` and the three streams unedited |
| RP2 | Patch 0005: the hawk's two timers count model steps; five patches | `ed3d2f5f` | `docs/completion/025-RP2.md` | Two syncs print HEAD `a85ed7897928aaa8131f97b1cc20c9a593dc3b6e`; `grep -c setTimeout` on `hawk-controllable.coffee` prints 0; `er-retained.test.mjs` and `er-curriculum-reconcile.test.mjs`: 15 pass, 0 fail |
| RP3 | The replayer, `window.hazbotReplay` in a `replayMode=true` frame | `2db26fcd` | `docs/completion/025-RP3.md` | `shell/replay.test.ts`: 14 passed |
| RP4 | The determinism gate: all 24 incarnations replay exactly at seed 7 | `744b869b` | `docs/completion/025-RP4.md` | `er-replay exit=0 … 25 passed (6.9m)` (queue summary, commit `17138fc8`); `fixtures/evolution-readiness/replay-matrix.json` |
| RP5 | Checkpoints on 22 of 24; going back reloads the replay frame (BG9), exact on 24 | `5faa5c3a` | `docs/completion/025-RP5.md` | `er-replay exit=0 … 25 passed (7.0m)`; `er-replay-checkpoints exit=0 … 24 passed (12.6m)` (commit `f4cc3f28`) |
| RP6 | `erRunHook`, `erRunRecord`; `saved-runs` available for Evolution Readiness | `17138fc8` | `docs/completion/025-RP6.md` | `run-hook.test.ts:88` `isRunHook(erRunHook)` true; `run-record.test.ts:105` `isRunRecordMember(erRunRecord)` true; `capabilities.test.ts` `afterRP6EvolutionReadiness["saved-runs"]` ON |
| RP7 | A paused, unreset run is citable as far as its stop (`runPoint`) on the statement card | `faf326c4` | `docs/completion/025-RP7.md` | `curricula/evolution-readiness` and flood and Lab statement tests: 11 files, 214 tests passed; `ec-statements exit=0 … 1 passed (24.8s)` |
| RP8 | Save, attach and film: a paused save is a `moment` with picture, state and replay; the viewer plays, seeks and checks `exact` | `8ca97424` | `docs/completion/025-RP8.md` | `ec-evidence exit=0 … 3 passed (41.1s)`; `ec-statements exit=0 … 1 passed (24.4s)`; pins unmoved |
| RP9 | Interventions in the fact fold (five classes) and a count per run beside the extractor | `bab38ff1` | `docs/completion/025-RP9.md` | `facts` and `reporting` tests: 8 files, 112 tests passed; `facts/interventions.test.ts` |
| RP10 | This note, and the section "State after plan 025" in `docs/sims/README.md` | this note | this note | this note |
| RP11 | The merge into `main` | this note | this note | this note |

## The replay matrix

Source: `fixtures/evolution-readiness/replay-matrix.json` (format `er-replay-matrix/1`, seed 7, build
`er/867018e+5+022-ER2`), in the file's order. Columns: `replay` (two replays of a seed-7 recording with real presses,
each in a fresh load: every hash, the final state digest and the two replays' reads equal); `rewind` (BG9: the replay
frame reloaded and the record replayed again); `afterReset` (BG8: the episode after a Reset, replayed in a fresh load);
`checkpoints` (restore at tick 60, advance to 120: equal to a straight advance); `ticks` and `inputs` (the writing
run's record); `checkpointBytes` (the checkpoint at tick 60); `advanceMs` (one `advance` call from tick 0 to
`advanceTicks`, no checkpoint; 600 unless the model stopped itself earlier, then the tick reached is in the last
column). The `advanceMs` values are the matrix file's (the write run); `docs/completion/025-RP5.md` prints a re-run
that differs by a few ms.

| id | replay | rewind | afterReset | checkpoints | ticks | inputs | checkpointBytes | advanceMs | advanceTicks |
|---|---|---|---|---|---|---|---|---|---|
| `five-sunlight-one-plant` | exact | exact | exact | true | 204 | 36 | 526560 | 132 | 600 |
| `five-sunlight-three-plants` | exact | exact | exact | true | 205 | 33 | 528256 | 129 | 600 |
| `five-sunlight-three-plants-graph` | exact | exact | exact | true | 205 | 33 | 531728 | 130 | 600 |
| `five-water-three-plants` | exact | exact | none | false | 205 | 54 | 534240 | 260 | 600 |
| `field-three-plants-breed-true` | exact | exact | exact | false | 201 | 45 | 723680 | 198 | 600 |
| `three-sunlight` | exact | exact | exact | true | 205 | 39 | 498592 | 124 | 600 |
| `field-one-plant-one-sunlight` | exact | exact | none | true | 203 | 33 | 543984 | 145 | 600 |
| `field-one-plant-variation` | exact | exact | none | true | 203 | 36 | 721152 | 227 | 600 |
| `field-water-one-plant-variation` | exact | exact | none | true | 202 | 36 | 880912 | 279 | 600 |
| `rabbit-controllable` | exact | exact | exact | true | 200 | 33 | 335968 | 50 | 203 |
| `rabbit-controllable-multi` | exact | exact | exact | true | 203 | 36 | 369104 | 83 | 295 |
| `hawk-controllable` | exact | exact | exact | true | 203 | 24 | 700176 | 420 | 369 |
| `hawk-rabbit-evolution` | exact | exact | exact | true | 205 | 33 | 445216 | 292 | 600 |
| `mountain-sunlight-variation` | exact | exact | exact | true | 205 | 43 | 563648 | 165 | 600 |
| `mountain-sunlight-variation-chart` | exact | exact | exact | true | 204 | 37 | 563696 | 186 | 600 |
| `grass-variation` | exact | exact | exact | true | 211 | 31 | 396512 | 271 | 600 |
| `grass-rabbits-variation` | exact | exact | none | true | 205 | 21 | 361104 | 93 | 600 |
| `dam-plants-rabbits` | exact | exact | none | true | 203 | 45 | 4687888 | 4991 | 600 |
| `dam-plants-rabbits-reverse` | exact | exact | exact | true | 202 | 36 | 3813952 | 3558 | 600 |
| `super-model-foxes-open` | exact | exact | exact | true | 203 | 42 | 37536048 | 2076 | 600 |
| `super-model-no-foxes` | exact | exact | exact | true | 205 | 36 | 894144 | 319 | 600 |
| `dam-plants` | exact | exact | exact | true | 204 | 39 | 1003216 | 609 | 600 |
| `hawk-rabbit-snow` | exact | exact | exact | true | 203 | 27 | 358160 | 196 | 600 |
| `hawk-rabbit-brown` | exact | exact | exact | true | 204 | 42 | 359776 | 205 | 600 |

Totals in the matrix file: `replay` exact on 24 of 24; `rewind` exact on 24 of 24; `afterReset` exact on 18 and `none`
on 6; `checkpoints` true on 22 and false on 2.

**A disagreement between two files, stated as found.** `apps/activity/src/sims/evolution-readiness/incarnations.json`
(the file the product reads) has `replayAfterReset: "none"` on 7 ids and exact on 17: the six above plus
`super-model-no-foxes`. Its rule (its `about` text and `docs/completion/025-RP5.md`) is `none` if any of the runs of the
present code was `none`; `super-model-no-foxes` was `none` in `er-replay-full3`, the orchestrator's re-run of RP4 and a
write run, and the matrix file holds the last write run, in which it was exact. The product therefore treats seven as
`none`; the matrix file shows six. `replayRewind` is `exact` and `replayCheckpoints` agrees with the matrix
(22 true, 2 false) in `incarnations.json`.

## Every "none" and "false", and why

What the product does for these (all in `apps/activity/src/sims/evolution-readiness/run-record.ts`,
`ER_NOT_REPRODUCIBLE` and `erReproducibility`):

- **afterReset `none`.** A save from an episode that began at a Reset (`start.via === "reset"`) on such a model is
  `reproducible: false` with the reason "this model's runs do not replay exactly after a reset", and the viewer is not
  offered. Saves from the first episode of a load on the same model are unaffected (`replay` is exact on all 24).
  A model whose `replayAfterReset` was never measured would read "replay after a reset was not measured for this
  model". `docs/completion/025-RP8.md` shows this on a10p1: after a Reset the save is `reproducible: false` and no
  Replay button is offered. In every case the replayer refuses at `load` or stops at the first differing hash, so a
  saved run is never replayed wrongly (`docs/completion/025-RP4.md`).
- **checkpoints `false`.** The model gets no `hazbotReplay.checkpoint` and `restore`
  (`shell/replay-checkpoints.js` lists the ids that do), so the host's `replayCheckpoints("hazbotReplay")` finds no
  function and the viewer keeps no checkpoints. A backward seek then goes by BG9: `erRunHook.replay.load` sees the
  replay page is used, calls the page's `reloadPage()`, waits (polling every 50 ms, at most 60 s) for a new ready
  `hazbotReplay` with another `id` and loads the record there, then the viewer advances to the asked tick. Measured on
  a5p1 (the "no checkpoints" case of `e2e/ec-evidence.spec.ts`): backward seek `46 -> 23 via load, 79 ms`, forward
  `23 -> 33 via advance, 6 ms`; the reload took 113, 119 and 116 ms on three models
  (`docs/completion/025-RP8.md`, `025-RP5.md`).

### afterReset `none` (7 per `incarnations.json`; the matrix file has the first six)

| id | Cause as the notes give it | Evidence |
|---|---|---|
| `field-one-plant-one-sunlight` | The info tool's popup stays in `#environment` after a Reset and takes the next press on the field; a fresh page has no such element (`025-RP4.md`) | `afterResetDifference`: input at tick 0 (mousedown): target `[id="environment"] > div:nth-child(2) > div:nth-child(1)` is not on the page |
| `field-one-plant-variation` | The same info popup cause (`025-RP4.md`) | input at tick 0 (mousedown): target `[id="environment"] > div:nth-child(2) > div:nth-child(2)` is not on the page |
| `field-water-one-plant-variation` | The same info popup cause (`025-RP4.md`) | the same target as the previous row |
| `five-water-three-plants` | Not identified. `025-RP4.md` says "State outside the snapshot differs (not identified; a guess: objects of the library or the species, not primitives)" | first differing hash at tick 10: recorded 318106629, replayed 1670261633 |
| `dam-plants-rabbits` | Not identified; the same sentence of `025-RP4.md` | first differing hash at tick 10: recorded 3692622631, replayed 3532609468 |
| `grass-rabbits-variation` | The notes give no cause. `025-RP4.md` measured it exact after a Reset (its table), and `incarnations.json` records it `none` from one run (`rp5-write`) | first differing hash at tick 10: recorded 2761595520, replayed 1082923016 |
| `super-model-no-foxes` (`incarnations.json` only; exact in the matrix file) | Not identified; the same sentence of `025-RP4.md` | `incarnations.json` `replayEvidence`: first differing hash at tick 10 in `er-replay-full3` (none in `er-replay-final`, `full3`, `rerun`) |

`docs/completion/025-RP4.md` says the source of the tick-10 differences was not identified and calls the guess above a
guess. The widened hash (season, date, cells) and `start.leftover` (a sparse difference of season, date, cells and the
model object's primitive properties, laid over the replayer's own state after its Reset) were added to reduce these;
they did not remove all of them.

### checkpoints `false` (2)

| id | Cause | Evidence |
|---|---|---|
| `five-water-three-plants` | Both fail on DOM the model made, which a snapshot does not keep: after a restore at tick 60, a recorded mousedown at tick 92/93 inside the field's pane has no target (the pane's children are as they were at tick 120). Hashes up to there were equal (`025-RP5.md`) | `checkpointsDifference`: input at tick 93 (mousedown): target `[id="environment"] > div:nth-child(1) > div:nth-child(3) > div:nth-child(1)` is not on the page |
| `field-three-plants-breed-true` | The press at tick 75 on the winter message's Ok has no target; the message box is not rebuilt by a restore (`025-RP5.md`) | input at tick 75 (mousedown): target `[id="environment"] > div:nth-child(1) > div:nth-child(4) > div:nth-child(6)` is not on the page |

## Best guesses

Plan section 5. "Realised" means the work proceeded on it and a note records it built and passing.

| # | The guess | What happened | Note |
|---|---|---|---|
| BG1 | A paused save keeps kind `moment` but its title reads "Run {n}, stopped at {time}"; after Reset or a model stop it is kind `run`, "Run {n}" | Not realised. The draft rows `W16-title-stopped` and `W16-title-run` exist and nothing reads them; a card's title is made in shared `features/saved-runs.ts` (`runTitle`, `momentTitle`) and the member has no hook. The card reads "Moment in run 1". The edit it needs: an optional `SimRunCard.title?(n, kind, stopTick)` used in `cardModel` | `025-RP6.md`, `025-RP8.md` |
| BG2 | The card's setup line lists what was on the field at the first Start; the outcome line lists the counts at the stop | Realised, through BG3's state readings. On a10p1 the card shows "At the start: 400 fast plants, 5 hawks, 50 rabbits [draft]" and "At the stop: 137 fast plants, 86 rabbits [draft]" | `025-RP6.md`, `025-RP8.md` |
| BG3 | A state reading is written to the evidence record at every stop and at Reset | Realised: `ModelStarted`, `ModelStopped` and `ModelReset` data carry `state` (337 bytes at the start and 287 at the stop on a10p1); the Reset's is read on entry to `reset()`, before the field is cleared | `025-RP8.md` |
| BG4 | Marks for interventions on the scrubber, only if the viewer can take them with no layout change; otherwise a list on the card | No unit note records marks on the scrubber or a list of interventions on the card. The interventions are in the fold and counted per run beside the extractor (`erRunInterventions`). Treated as not built | `025-RP9.md` (the count); no note for the marks |
| BG5 | Hashes every 10 ticks, FNV over every organism's species, position and primitive properties, plus the two generator states | Realised with a widening: `hashEvery` is 10; the hash also covers `env.season`, `env.date` and every cell's primitive properties (a null or 0 cell value counts as absent) | `025-RP1.md`, `025-RP3.md`, `025-RP4.md` |
| BG6 | `attach=1` and the notebook switch added to this curriculum's review URLs; no defaults profile | Realised: `docs/completion/023-review/switches.json` (and the regenerated `index.html`) carry `attach=1` and `notebook=1` | `025-RP8.md` |
| BG7 | The speed slider is a viewing fact, not an input | Realised: `#speed-slider` and `.pp-slider` and the drag after a press on it are never an input; its value is `speed` in the record; the fold leaves `ControlChanged speed-slider` out of the interventions | `025-RP1.md`, `025-RP9.md` |
| BG8 | An episode that begins at a Reset is recorded with `start {via: "reset", rng, settings}`; measured per incarnation as `afterReset` | Realised in the recorder, the replayer and the measure; partly realised in the result: `afterReset` is exact on 18 (matrix file; 17 in `incarnations.json`) and `none` on 6 (7). `start.leftover` was added to the record | `025-RP1.md`, `025-RP3.md`, `025-RP4.md`, `025-RP5.md` |
| BG9 | Going back in the film is a fresh page: `erRunHook.replay.load` reloads the replay frame and loads the record there; the in-page rewind is removed | Realised: exact on 24 of 24; about 115 ms before the record loads; `features/replay.ts` untouched. The in-page rewind RP3 built had measured `none` on up to 10 of 24 models | `025-RP4.md`, `025-RP5.md` |

## The owner's two decisions at RP8

`docs/completion/025-RP8.md` began as a bail-out (not ticked) because the shelf needed edits to shared code that
plan section 6 did not name. The owner answered on 2026-12-10 with the words "1-yes; 2-state". Both edits are in plan
section 6 (rows added 2026-12-10) and each is marked `Plan 025, unit RP8` in its file.

1. **"1-yes": `apps/activity/src/evidence/saved.ts`.** `START_NAMES` gains `"ModelStarted"` and `STOP_NAMES` gains
   `"ModelStopped"` (old values `["SimulationStarted", "StartedModel"]` and `["SimulationStopped", "StoppedModel"]`).
   Without it `itemOf()` is null for every run of this simulation: the shelf mounted but offered nothing (seen on
   a10p1: phase `paused`, `startedSeq` 7, `pausedSeq` 9, offer `{"run": null, "moment": null}`). No other simulation
   logs those names.
2. **"2-state": `apps/activity/src/features/saved-runs.ts`.** In `save()` a moment's `state` piece is
   `momentStateOf(member, <data of the entry at pausedSeq>)`; it was `null` for every moment. The new exported
   `momentStateOf` calls the member's optional `momentState`, read structurally, so `evidence/run-record.ts` is not
   edited. Only `erRunRecord.momentState` (in `apps/activity/src/sims/evolution-readiness/run-record.ts`) exists; it
   returns the `ModelStopped` entry's `data.state` through `toErModelState`. Flood's, wildfire's and the Lab's moments
   keep the pieces they had; the replay sha1 and flood H2 did not move.

## Corrections made during the work

Only those the unit notes record, each with its evidence.

1. **The hash was widened (RP3, RP4).** The first hash (organisms and the two generator states) could not see season,
   date or cell state. `er-replay-full1` had 23 exact and one script timed out; after the hash gained season, date and
   every cell's primitive properties, `er-replay-full2` had 24 exact; `er-replay-full3` was the write run
   (`025-RP4.md`, `025-RP3.md`).
2. **Field moves in the hawk's state are recorded whether or not the model runs (RP3):** its handler moves the hawk
   while paused too (`025-RP3.md`, correction 1 to RP1's recorder).
3. **`start.leftover` added to an after-Reset record (RP3, RP4):** the replayer lays it over its own state after its
   Reset (`025-RP3.md`, `025-RP4.md`).
4. **`afterReset` in `incarnations.json` was first over-conservative, then rewritten (RP4, RP5).** It was first written
   `none` over every run including `er-replay-full2`, which predates `start.leftover` and refused almost everywhere;
   RP5 rewrote it from runs of the present code only (`er-replay-full3`, the re-run of RP4 and RP5's runs). The same
   file says `er-replay-full1` and `full2` measured superseded code and are not counted (`025-RP4.md`, `025-RP5.md`).
5. **The in-page rewind was replaced by BG9 (RP5).** RP4 measured it `none` on up to 10 of 24 models (a Reset does not
   restore a fresh page's state) and the shared viewer ends in "failed" when `load` is refused. In RP4 `super-model-no-foxes`'
   rewind was exact in one run and `none` in two; with the reload it is exact on 24 (`025-RP4.md`, `025-RP5.md`).
6. **A subagent's edit to `packages/contracts/src/curriculum.ts` was reverted (RP7).** The flag's type had been added
   there; plan section 6 names only `features/flood-statement.ts`. After the revert
   `git diff --stat -- packages/contracts/src/curriculum.ts` prints nothing and the flag is read structurally by
   `stopPointOf(curriculum: unknown)` (`025-RP7.md`).
7. **The a2p1 field-press scale finding and fix (RP8, in `shell/replay.js`).** A run recorded on a2p1
   (`field-three-plants-breed-true`) through the activity page did not replay, three times: `firstDifference {tick: 10,
   recorded: 1903659238, replayed: 515979717}`. Cause: the recording frame (shell scale 0.8407) and the replay frame
   (0.958) were scaled differently, and the library's `(pageX - rect.x) / (rect.width / env.width)` gave a point one or
   two ulps away (recorded x 119.46437964105635, replayed 119.46437964105637). Fix: for a field input only, the view
   element's `getBoundingClientRect` answers `{x: 0, y: 0, width: env.width, height: env.height}` and the event carries
   the recorded environment point. Gate extended in `e2e/er-replay.spec.ts`: four models recorded in a 760 x 520
   viewport with no `?seed=` and replayed at the default size, `HAZBOT_ER_REPLAY_SCALED_ALL=1` for all 24. Across all
   24: 24 exact with the fix; with the old replayer 6 differed at tick 10 (`five-water-three-plants`,
   `field-three-plants-breed-true`, the three other `field-*` models, `hawk-controllable`). RP4's matrix, measured at
   one scale, had overstated what a student's saved run would do on any model with presses on the field. The a2p1 case
   passes in the activity page in `ec-evidence.spec.ts`: `{"op":"checked","tick":47,"result":"exact"}`
   (`025-RP8.md`).
8. **`highlight-big` added to `ER_VIEW_CONTROLS` (RP9):** the subagent's list held three of the four highlight radios;
   the orchestrator added the fourth (`025-RP9.md`).
9. **`025-RP8.md` itself was corrected:** first written as "BAILED OUT, not ticked", now the unit's result after the
   owner's answer; the bail-out sections are kept as the evidence for the two shared edits.
10. **`FieldPressed` for the click that ends a carry drop was narrowed (RP3)**, as RP1's open risk 4 handed on
    (`025-RP1.md`, `025-RP3.md`).
11. **The matrix's `rewind`, `afterReset`, `ticks` and `inputs` are written and not compared** by `er-replay.spec.ts`,
    because they vary with what the recorded run left behind (`025-RP4.md`).

## Rejected options

So they are not re-proposed. From plan section 4 and from the notes.

| Rejected | Reason |
|---|---|
| A recording of state snapshots as the base format | K1: exact replay reproduces on all tested models; snapshots give a film that cannot be checked and a second, larger format |
| Stamping inputs with wall-clock time | Plan section 1.3: the same inputs one tick late diverge |
| A run closes at each student Stop, or at each intervention | K3, K5: it would number one population history as several runs, and fragment a steered rabbit's run per arrow press |
| A new saved-item kind or evidence-ref kind for stop points | K4: `moment` and `runPoint` already carry them |
| Saving a moment from inside the replay viewer | A moment's identity needs a pause entry in the record; it would be a new identity and a change to shared evidence code |
| Calling each model's functions to apply an input; recording every pointer move | K6, K7: 24 input vocabularies; thousands of entries with no effect |
| Patching `vendor.js`, or a third random generator; intercepting `setTimeout` generically | Plan 022 K6; the library's own run loop is a `setTimeout` inside a step, so telling it from a model's timer needs a per-model list, a patch by another name; K8's two lines are the only patch |
| Changing the shared viewer's layout, or a film renderer of our own | The existing viewer is the film |
| Checkpoints as a precondition for shipping | K12: the film works without them |
| Renaming this simulation's events to `StartedModel` and `StoppedModel` to avoid the `saved.ts` edit | It would change contracts `ER_EVENTS` (section 6 allows only `FieldPressed` there), plan 022's lifecycle, plan 023's fold and 24 captured streams (`025-RP8.md`) |
| For the state piece of a moment: taking `state` from the stop entry's data for every simulation without asking the member | The Lab's `StoppedModel` data is a bag of an interactive's bound properties and one could be named `state` (`025-RP8.md`) |
| Taking the moment's state from the run hook's read at the press | It is the same reading while paused, but the stop entry's is the one the card's outcome line reads, so the piece and the card cannot disagree (`025-RP8.md`) |
| Adding the stop-point flag's type to `packages/contracts/src/curriculum.ts` | Not named in plan section 6; reverted in RP7 (`025-RP7.md`) |
| Carrying the intervention count on the extractor's items | The shared `Extractor` returns `EvidenceItem[]` with no place for it and `packages/reporting` is not this plan's to edit; a second reader `erRunInterventions` instead (`025-RP9.md`) |
| The in-page rewind inside a used replay page | Not exact on all models and a refused `load` ends the shared viewer; BG9 (`025-RP4.md`, `025-RP5.md`) |
| A checkpoint of closure variables, model-made DOM and timers | Not captured by design; the two `false` checkpoints are the consequence (`025-RP5.md`) |

## Not verified

Plan section 9 first.

| Item | Status |
|---|---|
| That synthesized events drive every model's handlers as real presses do (K6) | Verified by RP4: all 24 replay exactly with the replayer's synthesized events, and the a2p1 case through the activity page by RP8. Touch input is not exercised (below) |
| The 17 incarnations not in plan section 1.3, including the carry tool | Verified by RP4: all 24 exact, the two carry models included (`five-water-three-plants`, `three-sunlight`) |
| That the shelf mounts with no edit to `main.ts` | Verified by RP8: the shelf mounts with no `main.ts` edit, but the offer needed the `saved.ts` edit (the owner's "1-yes") |
| How long a backward seek takes with no checkpoint | Verified by RP5: `advanceMs` per incarnation above (4991 ms on `dam-plants-rabbits`, 3558 ms on `dam-plants-rabbits-reverse`, 2076 ms on `super-model-foxes-open`, under 1 s on the others); reload about 115 ms. The step rate with no delay is the same measure |
| That `grass-variation`'s wall-clock timer is display only | Still open: no note proves it; its runs are exact (`replay` exact, afterReset exact), which is consistent with it and does not prove it |
| That a replay recorded in one browser engine matches in another | Still open: Chromium only (`025-RP4.md`, `025-RP5.md`, `025-RP8.md`) |

Open items the notes list:

- Touch input on the field in a replay: built with `TouchEvent` and `Touch` where the browser can, otherwise the replay
  stops with a reason; Playwright sends none (`025-RP3.md`, `025-RP4.md`, `025-RP8.md`).
- BG1's card titles and K13's minutes and seconds in the viewer, which need shared code (`features/saved-runs.ts`
  `cardModel`; `features/replay.ts` `hourOf`, which words time as "Hour h of H") (`025-RP6.md`, `025-RP8.md`).
- The intervention count is a second reader, `erRunInterventions(record)`, not a field on the extractor's items; the
  fold does not filter `ControlChanged` by actor; nothing in RP9 was run in a browser (`025-RP9.md`).
- The stale picker: `features/statement.ts` redraws an open card's choices only on flood's events, so after a Reset the
  stop-point choice stays drawn and picking it cites nothing; the same staleness existed for completed runs on this
  curriculum before RP7 (`025-RP7.md`).
- `super-model-foxes-open`'s checkpoint is 385 059 objects and 37.5 MB at tick 60 against a 400 000 object limit; a later
  one may be refused (the viewer then keeps none), and playback may slow on it and on the two `dam-plants-rabbits`
  models (`025-RP5.md`). The matrix file's `checkpointBytes` for it is 37536048.
- How long a checkpoint itself takes; a restore at any tick other than 60; one record per model; a line chart shows no
  lines after a restore until the next step (`025-RP5.md`).
- The source of the tick-10 differences behind the `afterReset` `none` on five ids (`025-RP4.md`).
- A run saved while open and then ending: this simulation's runs do not end by themselves, so `tryPair`'s end-state
  path was not exercised (`025-RP8.md`).
- RP1's open risks, none of which a note records as closed one by one: a trusted click on a radio or checkbox followed
  by trusted `input` and `change` recorded separately (RP3 skips a recorded `change` or `input` only when the browser
  fired it during the replayed press); a key press whose target is `body` draws from the browser's generator; a model
  that defers start-up work on its own timer falls outside `startHash`; `FieldPressed` also fires for an info-tool
  click on empty ground and an add-mode click that added nothing (`025-RP1.md`).
- Best guesses made in RP9, which the owner may overrule: graph and highlight controls are class `tool`; `FieldPressed`
  while the model is not running is left out (`025-RP9.md`).
- The wording: every new student-facing row is a draft in `docs/pedagogy/store/authored/scaffold-wording-evo.json`
  (section W16) shown only with `drafts=1`; none is approved (K14).

## Boundaries kept

Only what the notes and the plan's own records support:

- Nothing is pushed and no remote was added (`025-RP0.md`: "No remote was added").
- Five patches: `0005-hawk-timers-by-step.patch` is the fifth, and plan section 8's "a sixth patch seems needed"
  bail-out did not occur in any note. `vendor.js` is unpatched (the notes record no edit to it; the patch series is
  the five files under `patches/evolution-readiness/`).
- No wording approved: every new row is a draft (K14).
- Other simulations' fixtures unchanged: `git diff --stat -- fixtures/` printed nothing in RP1, RP9 and the gate F runs;
  gate F's last result in the notes is `[F: git diff fixtures] exit=0` (RP5's second run, RP8); the only fixture file
  written by this plan is `fixtures/evolution-readiness/replay-matrix.json`. The replay sha1 and flood H2 were
  re-measured in RP8 and equal RP0's. Flood's, the Lab's and wildfire's statement tests passed unedited (RP7).
- Shared files edited, each named in plan section 6 and marked `Plan 025, unit …`: `packages/contracts/src/sims/evolution-readiness.ts`
  (`FieldPressed`, data notes), `apps/activity/src/features/flood-statement.ts` (RP7),
  `apps/activity/src/curricula/capabilities.test.ts` (RP6), `scripts/er-retained.test.mjs` and `patches/README.md`
  (RP2), `apps/activity/src/evidence/saved.ts` and `apps/activity/src/features/saved-runs.ts` (RP8, the owner's two
  answers). `features/replay.ts` is untouched (RP5), and `packages/contracts/src/curriculum.ts` is untouched (RP7).
- Playwright ran only through `tools/e2e/run-queue.sh`, on port 5392.
