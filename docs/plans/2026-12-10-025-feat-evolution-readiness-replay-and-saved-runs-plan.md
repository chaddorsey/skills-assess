---
title: "Plan 025 — exact replay, saved runs and saved moments for Evolution Readiness"
type: feat
status: DRAFT for the owner (planning only; nothing in this plan is built)
date: 2026-12-10
---

# Plan 025 — exact replay, saved runs and saved moments for Evolution Readiness

**Goal, in one sentence:** every Evolution Readiness model records its run as a seed plus the student's inputs stamped
with the model step they landed on, replays that record exactly as a scrubbable film, and offers its runs and stop
points through the repository's existing save, cite and attach mechanism, so a student can substantiate a claim with
them and we can analyse what the student did.

- Written 2026-12-10 by Claude Fable 5.2 in `/Users/chaddorsey/.hazbot-worktrees/evo-curr`, branch
  `evolution-readiness-curriculum`, at `444f07c3` (equal to `main` on that date). Docs only: this file changes no
  product code.
- **This plan governs** its own units. Where it differs from plan 022
  (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`) on saved runs and replay, this plan wins: plan
  022's K11 left them out "for a later plan", and this is that plan. Plan 022's other decisions stand. Plan 023
  (`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`) stands except its best guess BG43, which
  section 3 K4 below replaces.
- The measurements in section 1 were made in a browser on 2026-12-10 with temporary probe specs that were deleted
  afterwards (they were never committed). Their numbers are recorded here; unit RP4 rebuilds the probe as a permanent
  spec, so nothing in this plan rests on a file that no longer exists.

## The owner's words this plan answers (verbatim, 2026-12-10)

> write a plan for exact replay with step-stamped inputs across all evolution readiness models and wire them up to our
> run- and moment-saving mechanism so we can use them to substantiate claims. Note that the definition of a run may
> need to reflect the fact that runs do not have a defined length in ER curriculum as opposed to floods or wildfires,
> so we may need to define a run by the point at which the user stopped or took some other action.

Earlier the same day, on the choice between exact replay and a recording of snapshots:

> we definitely need the equivalent of a scrubbable film, with logged and classifiable student inputs/interactions we
> can analyze.

## Start here (reading order for an agent with no history)

1. This file in full. Section 3 is decided, section 4 is rejected (do not re-propose), section 5 is best guesses the
   work proceeds on, section 7 is the units.
2. The closest precedent, the Lab, which also has a shell-made hook, a mulberry32 seed and no upstream replay patch:
   `apps/activity/src/sims/lab/shell/run.js` (`createRecorder`, `createReplay`, checkpoints holding the generator
   state), `apps/activity/src/sims/lab/shell/shell.js` (`window.hazbotRun`, `window.hazbotReplay`),
   `packages/sim-host/src/sims/lab/run-hook.ts` (`LabRunRecord`, `packLabRun`), `apps/activity/src/sims/lab/run-record.ts`,
   `apps/activity/src/sims/lab/replay-view.ts`.
3. The interfaces to implement: `packages/contracts/src/sim.ts` (`SimAdapter`, `SimRunPhase`, `SimSaveWindow`);
   `packages/sim-host/src/bridge/run.ts` (`SimRunHook`, `isRunHook`, `replayCheckpoints`, `runView`);
   `apps/activity/src/evidence/run-record.ts` (`SimRunRecord`, `SimRunCard`, `SimReplayView`).
4. The mechanism being wired to: `apps/activity/src/features/saved-runs.ts` (the shelf), `features/replay.ts` (the
   viewer: modal, Play, Pause, scrubber), `features/attach-control.ts`, `features/statement.ts` (`RunChoice`,
   `citationRefs`), `features/flood-statement.ts` (`memberRunChoices`, `floodUnfinishedRun`, `firstRunRefusesBy`),
   `apps/activity/src/evidence/saved.ts`, `evidence/content.ts`, `packages/contracts/src/evidence.ts` (`SavedEntry`,
   `AttachmentEntry`, `ReplayEntry`), `packages/contracts/src/engine.ts` (`EvidenceRef`).
5. Evolution Readiness as it stands: `apps/activity/src/sims/evolution-readiness/adapter.ts`, `run-lifecycle.ts`,
   `run-phase.ts`, `run-data.ts`, `facts/runs.ts`, `facts/fold.ts`, and the shell: `shell/log.js`, `shell/random.js`,
   `shell/run.js`. Patches: `patches/evolution-readiness/` and `patches/README.md` (the series is four patches; this
   plan adds a fifth, K8).
6. `tools/e2e/README.md`: Playwright runs only through `tools/e2e/run-queue.sh`, one browser run on the machine at a
   time.

## 1. What is known (measured 2026-12-10 unless a file is named)

### 1.1 What exists

- **Seed.** `shell/random.js`: `?seed=<uint32>`; two mulberry32 generators. `Math.random` draws from the MODEL's
  generator while `Environment.prototype.step` runs and while a model starts up, from the INPUT's while a trusted
  press event is dispatched on the toolbar, the field or a control, and from the browser's otherwise.
  `window.hazbotRandom {seed, state(), restore(st)}`.
- **Step counter.** `shell/run.js`: `window.hazbotRun.current().tick` counts completed
  `Environment.prototype.step` calls since load or the last `environment-reset`. The model's own `env.date` is not a
  step counter: on `dam-plants-rabbits` it stayed 0 while 237 steps ran. Models ran at 16 to 18 steps per second.
- **State read.** `window.hazbotRun.modelState()`: counts by species and trait, and the page controls' settings. No
  positions, no record of inputs. Nothing writes a state reading into the evidence record today (plan 023 BG27).
- **Log.** `shell/log.js` posts twelve event types (`ER_EVENTS` in
  `packages/contracts/src/sims/evolution-readiness.ts`). Each carries a wall-clock time only. Mouse moves and the
  hawk's strike on the field are not logged.
- **No run capture.** The adapter has `runLifecycle`, `runData` and `runPhase` and lacks `runCapture` and
  `runRecord`, so the capability `saved-runs` is off (`apps/activity/src/curricula/capabilities.ts`: it needs
  `runRecord` and `runPhase`), no shelf mounts, and there is nothing to attach.

### 1.2 Cost of reading state (browser, fields populated)

| Page | Organisms | `modelState()` | Size | Every organism's species, x, y | Size |
|---|---|---|---|---|---|
| a10p2 (`super-model-foxes-open`) | 1,159 | 0.18 ms | 399 bytes | 0.06 ms | 26 KB |
| a8p1 (`dam-plants-rabbits`) | 607 | 0.10 ms | 402 bytes | 0.035 ms | 14 KB |
| a10p1 (`super-model-no-foxes`) | 429 | 0.07 ms | 341 bytes | 0.03 ms | 10 KB |

A step takes about 55 to 60 ms of wall time at the default speed, so a state read on every step costs under 1%.

### 1.3 Does a seeded run with mid-run inputs reproduce? Yes, on all seven models tested

Method: load with `seed=7`; record a free-running run with real (trusted) presses, noting the tick each press's
events landed on; reload with `seed=7` and replay each press with the model held at exactly that tick (a wrapper on
`Environment.prototype.step` skipped steps at the gate tick); compare, at every 5th or 20th tick, a fingerprint of
every organism (species, x, y and every primitive property).

| Model | Mid-run inputs | Record vs replay | Replay vs replay | Same inputs one tick late |
|---|---|---|---|---|
| `super-model-no-foxes` | remove hawks (tick 55), add rabbits (120) | identical to tick 200 | identical | differs by tick 60 |
| `dam-plants-rabbits` | build dam (55), add rabbits (120) | identical to tick 200 | identical | differs by tick 60 |
| `grass-variation` | rain level (56), add grass (120) | identical to tick 200 | identical | differs by tick 160 |
| `mountain-sunlight-variation` | mountain height (55, 120), plant a seed on the field (90) | identical to tick 200 | identical | differs by tick 160 |
| `hawk-controllable` | two mouse moves (30, 50), one strike on the field (70) | identical to tick 100 | identical | not run |
| `rabbit-controllable` | eight arrow presses, two pairs one tick apart | identical to tick 120 | identical | differs by tick 15 |
| `rabbit-controllable-multi` | the same | identical to tick 120 | identical | differs by tick 15 |

What this establishes, and its limits:

- **The tick must be recorded with each input.** One tick late changes the run. Wall-clock time is not enough.
- **A press never straddled a step** in these runs: all of a press's events landed on one tick (JavaScript is
  single-threaded, so an input is always handled between two steps).
- **The replay used real presses**, made by Playwright. Unit RP3's replayer must apply inputs without a person, so
  its events are not trusted, and `shell/random.js` gives the INPUT generator only to trusted presses. K6 covers this;
  it is not yet proven.
- **17 of 24 incarnations are untested**, including the two with the carry tool (`five-water-three-plants`,
  `three-sunlight`).
- **Wall-clock code in the models** (read in `upstream/evolution-readiness/interactives/models/`):
  `hawk-controllable.coffee:141` (`setTimeout`, 200 ms, resets the hawk's `wings` property after a strike) and `:178`
  (`setTimeout`, 1000 ms, removes the "+1" agent after a catch); `grass-variation.coffee:160-167` (a displayed timer
  from `performance.now()`). The hawk run above matched, but a catch schedules both timers, so a replay at another
  speed can differ. K8 removes the two timers.

### 1.4 What a run is today in Evolution Readiness: two rules that disagree

- **The adapter's lifecycle** (plan 022 ER3, `run-lifecycle.ts`): the first `ModelStarted` after a load or reset
  opens a run; `ModelStopped {by: "student"}` pauses it; it completes on `ModelStopped {by: "model"}` or
  `ModelReset`; a reload abandons it.
- **The facts fold** (plan 023 EC7, `facts/runs.ts`): a run is closed when paused or completed; a later
  `ModelStarted` resumes the same run under the same number.
- **The effect** (plan 023 BG43): the situations reader raises a statement card at a pause, but the card
  (`features/flood-statement.ts`, `firstRunRefusesBy` and `memberRunChoices`) accepts only a run the lifecycle
  completed. On 14 of plan 023's 24 test streams the first card would be refused live; `ec-statements.spec.ts`
  presses Pause and then Reset to get past it.

## 2. The shape of the result

1. **The shell records.** From load or reset onward it keeps one record: the model, the seed, the build, every
   student input with its tick, and a state hash at intervals.
2. **The shell replays.** A second frame opened with `replayMode=true` loads a record, re-runs the model from the
   seed and applies each input at its tick. It answers the repository's replay interface, so the existing viewer
   (`features/replay.ts`) plays, pauses and scrubs it. That viewer is the film.
3. **The shelf mounts.** With `runCapture` and `runRecord` on the adapter, the existing shelf
   (`features/saved-runs.ts`) offers Save. A save holds the picture, the state and the replay record.
4. **A run is citable and saveable at any stop** (K3, K4). The statement card offers the run "as far as the stop";
   the attach control (`attach=1`) ties a saved item to a claim with a stance.
5. **Inputs are logged with their tick and classified** (K10), for analysis and for marks on the film.

## 3. Decided (K-numbered; each with its reason)

| # | Decision | Reason |
|---|---|---|
| K1 | **Exact replay is the base: seed plus tick-stamped inputs.** A recording of snapshots is not the base | Section 1.3: all seven tested models reproduce. One record gives the film, the check that a saved run is genuine, and the classifiable input log. Snapshots give a film that cannot be checked and a second, larger format |
| K2 | **The replay unit is the episode:** from a load or a reset to the next reset or load. Ticks count from the episode's start. Inputs made before the first Start (adding organisms, setting controls) are in the record at tick 0 | The model's state at any tick depends on everything since the last reset, and `hazbotRun`'s tick already resets on `environment-reset`. A record that began at Start could not reproduce a run whose setup was made before it |
| K3 | **A run has no defined length. It is one run per episode:** it opens at the first Start and stays the same run, under the same number, through every student Stop and resume; it ends only when the model stops it or the student presses Reset (the adapter's lifecycle, unchanged) | The models have no day count or end time (only three stop themselves, on a timer or a death). Splitting a run at every Stop would number one continuous population history as several runs, and a resumed "run" could not be replayed without the one before it |
| K4 | **The evidence unit is the stop point:** a run paired with one of the student's Stops. A run with at least one stop point is citable and saveable "as far as that stop". The statement card accepts it; the shelf saves it; the fold's "closed when paused" means "has a stop point". This replaces plan 023 BG43's workaround | The owner: "define a run by the point at which the user stopped". The repository already has both halves: a save during a pause is a saved item of kind `moment` (identity `moment:<session>:<startedSeq>:<pausedSeq>`), and a citation of an unfinished run is an `EvidenceRef` `{kind: "runPoint", startedSeq, atSeq}` read by `claims/tiers.ts` and `claims/linked.ts`. No new entry kind is needed |
| K5 | **An intervention is not a stop.** An input made while the model runs (a control, an add or remove, a carry, a steer) is recorded and marked on the film (K10); it does not close the run or create a citable item by itself | The owner's "or took some other action" is honoured by recording and classifying the action. Making each one an evidence unit would fragment a steered rabbit's run into a unit per arrow press. A student who wants to cite the moment of an intervention pauses there |
| K6 | **Inputs are recorded at the level of the press and replayed as synthesized events on the same target,** inside the INPUT generator. `window.hazbotRandom` gains `asInput(fn)`, which runs `fn` with `Math.random` drawing from the INPUT generator, as a trusted press does | One recorder and one replayer serve all 24 incarnations with no per-model code. Calling each model's functions directly would need 24 input vocabularies. `asInput` adds a member and leaves `state()`'s `{model, input}` shape alone (plan 022 section 13 rejected changing that shape) |
| K7 | **Pointer moves are recorded only where they act, one per tick:** the last move over the field in each tick while the hawk model runs or while the carry tool holds an organism. Every press and release is recorded in full | The handlers set a location on each move; only the last location before a step can affect that step. Section 1.3's hawk run reproduced with moves applied at their ticks |
| K8 | **A fifth patch, `0005-hawk-timers-by-step.patch`:** in `hawk-controllable.coffee` the two `setTimeout` calls become counts of model steps (4 steps for the wings, 18 for the "+1"; 200 ms and 1000 ms at the default 54.5 ms step) | They change an organism's property and the list of organisms on a wall-clock delay, the only two such sites in the 24 models. The owner allowed a fourth patch on 2026-12-10 for the rabbit models; `patches/README.md` and `scripts/er-retained.test.mjs` name each exception |
| K9 | **The hook is the shell's, as the Lab's is.** `window.hazbotRun` gains the record; `window.hazbotReplay {ready, load, advance, ticks, checkpoint, restore}` exists in a frame opened with `replayMode=true`. The library (`vendor.js`) is wrapped, never patched | Plan 022 K6 and K9; the Lab precedent (`sims/lab/shell/run.js`, `shell.js`) |
| K10 | **Every logged event gains `tick`** (and `phase`: `setup`, `running` or `paused`). One event is appended to `ER_EVENTS`: `FieldPressed {x, y}` for a press on the field that no other event names (the hawk's strike). The facts fold derives `interventions`, each classified `setup`, `intervention` (while running), `paused-change`, `tool` or `steer` | The owner: "logged and classifiable student inputs/interactions we can analyze". The fields are additive: a stream without them stays valid, and the build string's shell version stays `022-ER2` (fixtures pin it; plan 022 section 13) |
| K11 | **A model that fails the determinism gate is saved without a replay.** `incarnations.json` gains `replay: "exact"` or `"none"` with the evidence. A save on a `"none"` model holds the picture and the state, `reproducible: false`, and a reason | The store already has this (`SavedEntry.reproducible`, `reason`; the Lab's `labReproducibility`). An honest "cannot replay" beats a film that may differ from what the student saw |
| K12 | **Checkpoints are built last and only where proven.** Without them the viewer seeks backward by reloading the record and advancing from tick 0, which the existing viewer already does | A checkpoint must capture every organism and each model's own counters and graph; that is per-model work with a real chance of failure. The film works without it; RP5 measures how slow a backward seek is |
| K13 | **Time is shown as elapsed model time,** `tick × 54.5 ms`, as minutes and seconds | There is no day or hour. The models' own timers compute seconds the same way (`rabbit-controllable.coffee:135`, `hawk-controllable.coffee:189`) |
| K14 | **New student-facing words are draft rows** in `docs/pedagogy/store/authored/scaffold-wording-evo.json`, shown only with `drafts=1` | Plan 023 D3: nothing of this curriculum's is approved by the owner |

## 4. Rejected (so it is not re-proposed)

| Rejected | Why |
|---|---|
| A recording of state snapshots as the base format | K1. It remains a fallback only in the sense of K11 (picture and state, no film) |
| Stamping inputs with wall-clock time | Section 1.3: one tick late diverges |
| A run closes at each student Stop and a resume opens a new run | K3 |
| A run closes at each intervention | K5 |
| A new saved-item kind or evidence-ref kind for stop points | K4: `moment` and `runPoint` already carry them |
| Saving a moment from inside the replay viewer (at a tick where the student never stopped) | A moment's identity needs a pause entry in the record (`pausedSeq`). It would be a new identity and a change to shared evidence code. Later, if the owner wants it |
| Calling each model's functions to apply an input | K6 |
| Recording every pointer move | K7; a 20 second hawk run would hold thousands of entries for no effect on the model |
| Patching `vendor.js`, or a third random generator | Plan 022 K6; plan 022 section 13 |
| Making the shell intercept `setTimeout` generically | The library's own run loop is a `setTimeout` created inside a step; telling it from a model's timer needs an allow-list per model, which is a patch by another name. K8 is two lines |
| Changing the shared viewer's layout, or adding a film renderer of our own | The existing viewer is the film. RP8 adds marks through data the viewer already accepts, or not at all (BG4) |
| Registering Evolution Readiness in the teacher dashboard | Plan 023 section 4; unchanged |
| Checkpoints as a precondition for shipping | K12 |

## 5. Best guesses (the work proceeds on each; the owner may overrule)

| # | Guess | Why | What changes if overruled |
|---|---|---|---|
| BG1 | A save during a pause keeps the store's kind `moment` but its draft title reads "Run {n}, stopped at {time}"; a save after Reset or a model stop is kind `run`, "Run {n}" | K3 and K4 with no change to the store. The word "moment" on a student's only way to save a run would mislead | The title row is re-drafted |
| BG2 | The setup line of a card lists what was on the field and the controls' values at the first Start; the outcome line lists the counts by species at the stop | Both come from the record and `modelState()`; there is no other summary of a run | Rows re-drafted |
| BG3 | A state reading is written to the evidence record at every stop (student or model) and at Reset, not on every step | It fills the fold's state layer (plan 023 BG27) at a cost of about 400 bytes per stop; per-step readings stay in the replay record as hashes only | The interval changes |
| BG4 | Marks for interventions on the scrubber are built only if `features/replay.ts` can take them through the replay piece's `display` data with no layout change; otherwise the list of interventions is shown on the card and the marks are left for a later plan | The viewer is shared by wildfire, flood and the Lab | A named edit to the viewer is added |
| BG5 | Hashes are taken every 10 ticks, an FNV hash over every organism's species, position and primitive properties, plus the two generator states | The Lab hashes every tick on a far smaller state; section 1.2 shows a full read is cheap, but every tick would grow the record without helping the film | The interval changes |
| BG6 | `attach=1` and the notebook switch are added to this curriculum's review URLs; no defaults profile is added | Plan 023 D15 | — |
| BG7 | The speed slider's value is recorded as a viewing fact, not an input; a replay plays at the viewer's pace | It changes the delay between steps, not what a step does (`shell/run.js` leaves it out of the state for that reason) | It becomes an input |
| BG8 | (Added in execution, 2026-12-10, RP0.) An episode that begins at a Reset is recorded with `start {via: "reset", rng, settings}`: the two generator states and the controls' settings as the Reset press found them. The replayer loads fresh, applies the settings, restores the generator states and synthesizes the Reset press, then checks `startHash`. RP4 measures this per incarnation as `afterReset: exact` or `none`; a save from an after-reset episode on a `none` is `reproducible: false` | `shell/random.js` never re-seeds at Reset, so the seed alone reproduces only the first episode of a load (K2 says the unit is the episode but not how a later one starts). Replaying every earlier episode to reach the Reset would be exact but its cost grows with the session | The replayer replays the session's earlier episodes instead |
| BG9 | (Added in execution, 2026-12-10, after RP4.) Going back in the film is a fresh page: when the viewer loads a record into a replay page that has already been used, our host hook (`erRunHook.replay.load`, `packages/sim-host/src/sims/evolution-readiness/run-hook.ts`) reloads the replay frame, waits for it to be ready, and loads the record there. The in-page rewind RP3 built is removed | RP4 measured the in-page rewind `none` on up to 10 of 24 models (a Reset does not restore a fresh page's state), and the shared viewer ends in "failed" when a `load` is refused; a fresh load replays exactly on all 24. The edit is in this plan's own file; `features/replay.ts` is untouched | A backward seek is refused on the models whose in-page rewind is not exact, unless they have checkpoints |

## 6. Named edits outside this plan's own files

This plan's own files are everything under `apps/activity/src/sims/evolution-readiness/`,
`packages/sim-host/src/sims/evolution-readiness/`, `apps/activity/src/curricula/evolution-readiness/`, the `-evo`
stores and tables, `patches/evolution-readiness/`, and new specs `apps/activity/e2e/er-replay*.spec.ts` and
`ec-evidence.spec.ts`. Edits elsewhere, each marked `Plan 025, unit …` with the old value:

| File | Edit | Unit |
|---|---|---|
| `packages/contracts/src/sims/evolution-readiness.ts` | `ER_EVENTS` gains `FieldPressed`; the data notes gain `tick` and `phase` | RP1 |
| `apps/activity/src/features/flood-statement.ts` | For a simulation whose curriculum asks for it (a member flag, not a simulation key), `firstRunRefusesBy` accepts a run with a stop point, and the run choices include the open run "as far as the stop" through the existing `unfinishedRun` option | RP7 |
| `apps/activity/src/curricula/capabilities.test.ts` and the pins plan 023 BG12 lists | The Evolution Readiness row: `saved-runs` becomes available | RP6 |
| `scripts/er-retained.test.mjs`, `patches/README.md` | The fifth patch named | RP2 |
| `apps/activity/src/evidence/saved.ts` | **Added 2026-12-10 by the owner's answer "1-yes"** to RP8's bail-out (`docs/completion/025-RP8.md`): `START_NAMES` gains `"ModelStarted"`, `STOP_NAMES` gains `"ModelStopped"` (old values: `["SimulationStarted", "StartedModel"]`, `["SimulationStopped", "StoppedModel"]`). Without it `itemOf()` is null for every run of this simulation | RP8 |
| `apps/activity/src/features/saved-runs.ts` | **Added 2026-12-10 by the owner's answer "2-state"**: in `save()`, a moment's `state` piece is `momentStateOf(member, <stop entry's data>)` (old value: `null` for every moment); new exported `momentStateOf`, which reads the member's optional `momentState` structurally. Only `erRunRecord` has one, so no other simulation's moments change. No layout change | RP8 |
| `apps/activity/src/main.ts` | None expected: the shelf mounts for an engine-free simulation with `runRecord` and `runPhase` in the flood column, which is this curriculum's. If the mount condition refuses, that is a finding for the unit's note and a bail-out (section 8), not an edit | RP6 |

## 7. Units

Branch `evolution-readiness-replay` from `main`, worktree `/Users/chaddorsey/.hazbot-worktrees/evo-replay`. Each unit
writes `docs/completion/025-<unit>.md` with the commands run and their output. Every unit: `npx tsc --noEmit` in the
five packages, the four vitest suites, `npm run test:scripts` and `node scripts/pedagogy-check.mjs` exit 0 (gate N);
`HAZBOT_WRITE_FIXTURES=1 npx vitest run` in `apps/activity` leaves `git diff --exit-code -- fixtures/` at 0 (gate F).
Playwright only through `tools/e2e/run-queue.sh`. Unlike plan 023, three units here (RP4, RP5, RP8) can only be
proven in a browser, so their queue runs are awaited.

### Setting up the worktree, and the gates written out (for a session with no history)

A new worktree has no installed packages, no upstream clones and no built simulation bundles (all are ignored by
git). From the new worktree's root:

1. `npm ci`, then `npm ci` again inside `tools/populations-build` (plan 022's SVG renderer and CoffeeScript compiler).
2. The upstream clone of the models: `cp -R /Users/chaddorsey/.hazbot-worktrees/evo-curr/upstream ./upstream` if that
   worktree still exists (its `upstream/evolution-readiness` holds the pinned commit, so the sync below needs no
   network). If it does not exist, `npm run upstream:sync -- evolution-readiness` makes one anonymous read-only clone
   from GitHub, as `scripts/upstream-sync.mjs` documents; that is the repository's own documented path and is allowed.
3. `npm run upstream:sync -- evolution-readiness` (applies the patch series), then
   `npm run build:sim -- evolution-readiness` (writes `apps/activity/public/sim/evolution-readiness/`).
4. The other simulations' bundles, which the boot specs and the dev server need and this plan never changes:
   `cp -R /Users/chaddorsey/.hazbot-worktrees/evo-curr/apps/activity/public/sim/{wildfire-model,flooding-model,lab,connected-bio-spaces} apps/activity/public/sim/`
   if that worktree exists; otherwise sync and build each key the same way as step 3.
5. A dev server port of the worktree's own for the queue: `PORT=5392`.

**Gate N** is the list in plan 023, section 8, "Gates", item N
(`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`): `tsc --noEmit` in the five packages,
vitest in the four, `npm run test:scripts`, `node scripts/check-no-notify.mjs`, `node scripts/pedagogy-check.mjs`,
and the seven `--check` scripts, each exit 0. `scripts/er-additive.test.mjs`, which that section also names, was
retired on 2026-12-09 and is not part of any gate.

**The two pins** (RP0, RP10, RP11), written out:

```
cd apps/activity
REPLAY_OUT=/tmp/025-replay.json npm run -s replay && shasum /tmp/025-replay.json          # the replay sha1
D=/Users/chaddorsey/hazbot-data/flood/analysis; T=rp-$(date +%s)
mkdir -p $D/$T-root/analysis $D/$T-out
for l in b1-out c3-out codes records; do ln -sfn $D/$l $D/$T-root/analysis/$l; done
ln -sfn $D/$T-out $D/$T-root/analysis/e3-out
HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict HAZBOT_FLOOD_DATA=$D/$T-root \
  npx vitest run --maxWorkers=2 src/sims/flooding-model/data-replay/e2-offline.test.ts
shasum "$D/$T-out/all+D8-strict+product/e2-aggregates.json"                                # flood H2
rm -rf $D/$T-root $D/$T-out
```

On `main` at `444f07c3` (2026-12-10) these gave replay sha1 `63b903c0bc9c6e8f52d9b4518267c2f6a187923a` and H2
`cdd032f38a140ade9ff38dda8ef67aef774323b3`. RP0 measures again and its own values are the ones to hold. If
`/Users/chaddorsey/hazbot-data/flood/analysis/` is absent, write `H2 not measurable` and hold the replay sha1 alone.

The goal statement for this plan is `docs/GOAL-EVOLUTION-READINESS-REPLAY.md`.

### [x] RP0 — base and pins

- **Done when:** the branch exists; `docs/completion/025-RP0.md` records `main`'s commit, gate N and gate F at exit
  0, the replay sha1 and flood H2 printed by `npm run replay` and the H2 test (the values to hold for the whole
  plan), and the bundle at `apps/activity/public/sim/evolution-readiness/` built by
  `npm run upstream:sync -- evolution-readiness` then `npm run build:sim -- evolution-readiness`, with
  `[upstream-sync] HEAD 7aa3c86aa1ec838da24beac4142c51866a7515e3`.

### [x] RP1 — the recorder, and ticks in the log

- **Files:** `shell/record.js` (new; loaded after `run.js`), `shell/run.js`, `shell/log.js`, `shell/random.js`
  (`asInput`), `shell/*.test.ts`, contracts `ER_EVENTS`.
- **Builds:** the episode record `{format: "er-record/1", model, seed, build, inputs: [{tick, type, target, x, y,
  value}], ticks, hashes, startHash, running}`; `window.hazbotRun.record()`; `tick` and `phase` on every logged
  event; `FieldPressed`.
- **Done when:** `shell/record.test.ts` passes: a scripted sequence against a fake environment yields the expected
  inputs with their ticks; a reset starts a new record at tick 0; two moves in one tick keep the last (K7); a press
  made while paused is stamped with the paused tick. `shell/log.test.ts` passes with `tick` and `phase` on all
  thirteen events. `apps/activity/src/sims/evolution-readiness/facts/fold.test.ts` passes on plan 022's three
  captured streams UNEDITED (they have no `tick`).

### [x] RP2 — the hawk's timers by step

- **Files:** `patches/evolution-readiness/0005-hawk-timers-by-step.patch`, `patches/README.md`,
  `scripts/er-retained.test.mjs`, `shell/log.js` (`PATCH_COUNT` 5),
  `docs/sims/evolution-readiness/inputs/model-rules/hawk-controllable.md` (quotations).
- **Done when:** two runs of `npm run upstream:sync -- evolution-readiness` print the same HEAD;
  `grep -c setTimeout upstream/evolution-readiness/interactives/models/hawk-controllable.coffee` prints 0;
  `node --test scripts/er-retained.test.mjs scripts/er-curriculum-reconcile.test.mjs` exits 0.

### [x] RP3 — the replayer

- **Files:** `shell/replay.js` (new), `shell/shell.js` (`replayMode=true`: the record's seed, no logging, controls
  that would change the run disabled), `shell/replay.test.ts`.
- **Builds:** `window.hazbotReplay {ready, load(record), advance(to, budgetMs), ticks}`: steps the environment
  itself (the library's timer loop does not run), applies each input at its tick inside `hazbotRandom.asInput`, keeps
  the environment's running flag equal to the recorded one at every input (the rabbit's arrow press moves it only
  while running), compares each recorded hash.
- **Done when:** `shell/replay.test.ts` passes against a fake environment: inputs are applied in recorded order
  before the step after their tick; a hash that differs stops the advance and reports the tick; `advance` returns
  within its budget and resumes.

### [x] RP4 — the determinism gate, all 24 incarnations (browser; awaited)

- **Files:** `apps/activity/e2e/er-replay.spec.ts` (new), `apps/activity/e2e/er-replay-inputs.ts` (one scripted
  sequence per incarnation: its setup presses, Start, at least two inputs while running that use each control the
  incarnation has, a Stop and a resume, and for the two carry models a drag), `incarnations.json` (`replay`),
  `fixtures/evolution-readiness/replay-matrix.json`.
- **The test, per incarnation:** record with real presses at `seed=7`; replay the record in a second load through
  `hazbotReplay`; replay it again. Pass = every recorded hash equals the replay's, the two replays are equal, and the
  final `modelState()` digests are equal.
- **Done when:** the queue summary line for `er-replay` says `exit=0`, and `replay-matrix.json` lists all 24 ids,
  each `exact` or `none`, with the first differing tick for a `none`. The spec passes when the matrix on disk equals
  what it measured, so a `none` is a recorded result, not a failing test. **A `none` is diagnosed in the note (the
  draw site or the handler) and does not block the next unit** (K11).
- **Regression check, not a bar:** the seven models of section 1.3 are `exact`. If one is not, that is a defect in
  RP1 or RP3: fix it before ticking.

### [x] RP5 — checkpoints (browser; awaited; may end with none)

- **Files:** `shell/replay.js` (`checkpoint()`, `restore(cp)`), `e2e/er-replay-checkpoints.spec.ts`.
- **Done when:** for each `exact` incarnation the spec records one of two results in `replay-matrix.json`:
  `checkpoints: true` (restore at tick 60 then advance to 120 gives the hashes of a straight advance) or
  `checkpoints: false`; the hook offers the pair only where true. `docs/completion/025-RP5.md` holds, per
  incarnation, the measured milliseconds to advance from tick 0 to tick 600 with no checkpoint.

### [x] RP6 — the host's hook and the adapter's members

- **Files:** `packages/sim-host/src/sims/evolution-readiness/run-hook.ts` (`erRunHook`, `ErRunRecord`, pack and
  unpack), `apps/activity/src/sims/evolution-readiness/run-record.ts` (`erRunRecord`: `reproducibility` from
  `incarnations.json`'s `replay`, `piece`, `unpack`, `replayQuery`, `digest`, `continues`, `tickMinutes` by K13,
  `card`), `replay-view.ts`, `adapter.ts` (two members), their tests, the capability pins.
- **Done when:** `isRunHook(erRunHook)` and `isRunRecordMember(erRunRecord)` hold in tests;
  `capabilitiesOf` gives `saved-runs` available for `evolution-readiness`; a packed record unpacks to deep-equal;
  `run-record.test.ts` builds a piece from plan 022's captured streams' runs.

### [x] RP7 — the stop point on the statement card

- **Files:** `features/flood-statement.ts` (section 6), `curricula/evolution-readiness/index.ts` (the flag),
  `scaffold-wording-evo.json` (draft rows: the stop-point label by K13, the card's setup and outcome lines, BG1,
  BG2), `curricula/evolution-readiness/members.test.ts`, `e2e/ec-statements.spec.ts`.
- **Done when:** a jsdom test shows, on a1p1 with one run paused and never reset, that the card is not refused and
  its choices hold one item whose reference is `{kind: "runPoint"}`; flood's and the Lab's statement tests pass
  UNEDITED; `ec-statements.spec.ts` passes through the queue with its Reset press removed.

### [x] RP8 — save, attach, film (browser; awaited)

- **Files:** `e2e/ec-evidence.spec.ts` (new), the state reading at a stop (BG3; in `shell/log.js` or the host's
  hook), review URLs in `docs/completion/023-review/switches.json`.
- **Done when:** `ec-evidence.spec.ts` passes through the queue. On a10p1 with `drafts=1&attach=1`: set up, Start,
  remove hawks while running, Stop; Save writes a `saved` entry of kind `moment` with pieces `picture`, `state`,
  `replay` and `reproducible: true`; the statement card cites the stop point; the attach control writes an
  `attachment` with a stance; opening the saved item starts the viewer, Play advances it, a seek forward and a seek
  backward land on the asked tick, and the `replay` entry of op `checked` says `exact`. On one `none` incarnation, if
  RP4 found any: Save writes `reproducible: false` and the viewer is not offered.

### [x] RP9 — interventions in the fold and the reporting extractor

- **Files:** `sims/evolution-readiness/facts/` (`interventions.ts`, `fold.ts`),
  `sims/evolution-readiness/reporting/extractor.ts`, their tests.
- **Done when:** `facts/interventions.test.ts` passes: each event of a stream is classified by K10's five classes
  from its `phase` and name; a stream without `phase` classifies by the fold's own run spans; the extractor's tests
  pass on plan 023's 24 streams with an `interventions` count per run.

### [x] RP10 — close

- **Done when:** gates N and F at exit 0; the replay sha1 and flood H2 equal RP0's; `docs/sims/README.md` has a
  section "State after plan 025"; `docs/completion/025-FINAL.md` lists every unit's tick, the replay matrix, every
  best guess, every `none` and why, and what was not verified. Nothing is pushed.

### [x] RP11 — merge into `main` (added 2026-12-10 at the owner's word: "add merging to main")

- **Steps:** in the worktree, merge `main` into `evolution-readiness-replay` (conflicts: keep both sides' work);
  run gates N and F there; run `npm run replay` and the flood H2 test and compare with the values a clean checkout of
  that `main` commit gives (they are `main`'s own, which may have moved since RP0). Then, only if
  `git -C /Users/chaddorsey/Dropbox/dev/hazbot status --short` prints nothing and that checkout is on `main`:
  `git -C /Users/chaddorsey/Dropbox/dev/hazbot merge --no-ff evolution-readiness-replay`. That merge commit is the one
  commit this plan makes in that checkout.
- **Done when:** `git merge-base --is-ancestor evolution-readiness-replay main` exits 0;
  `git diff --stat main evolution-readiness-replay` prints nothing; `docs/completion/025-FINAL.md` (committed on the
  branch before the merge) records the merged tree's gate N and F results and the two pins. Nothing is pushed.
- **Bail out and report:** the `main` checkout is not clean or not on `main`; or gates N or F fail on the tree merged
  with `main` after one fix attempt; or the replay sha1 or flood H2 on the merged tree differ from `main`'s own.

## 8. Boundaries and bail-outs

**Do not:** push, add a remote, or contact Concord; merge into `main` before RP11; patch `vendor.js`; change wildfire's, flood's or the Lab's run
records, hooks, statements, tables or fixtures; change the layout of `features/replay.ts` or `features/saved-runs.ts`;
mark any wording approved; show this curriculum's content without `drafts=1`; run `playwright test` except through
`tools/e2e/run-queue.sh`.

**Bail out and report — do not decide:**

- The shelf or the viewer needs an edit to shared runtime code that section 6 does not name.
- The replay sha1, flood H2 or another simulation's fixtures move and a revert does not restore them.
- Fewer than the seven models of section 1.3 are `exact` after one fix attempt on RP1 and RP3.
- A sixth patch seems needed.
- Wildfire's, flood's or the Lab's product shape would change.

Anything else that fails is diagnosed in the unit's note, and work continues. An honest failure is a written reason
with evidence, never a loosened check.

## 9. Not verified

- That synthesized events drive every model's handlers as real presses do (K6). Section 1.3 used real presses.
- The 17 incarnations not in section 1.3, including the carry tool.
- That the shelf mounts on this curriculum's pages with no edit to `main.ts` (section 6).
- How long a backward seek takes with no checkpoint; the step rate with no delay was not measured.
- That `grass-variation`'s wall-clock timer is display only. Its run matched to tick 200, which is consistent with
  that and does not prove it.
- That a replay recorded in one browser engine matches in another. The existing check records a digest only on the
  same engine; this plan does not widen it.
