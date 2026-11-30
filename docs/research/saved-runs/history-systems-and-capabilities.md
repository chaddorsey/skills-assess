# Saved runs: Concord's history systems, and what each simulation can support

Date: 2026-11-30. Research only. **This note does not govern.** It is input to the saved-runs
plan (`004` or later, not yet written). Where it and a plan differ, the plan wins. It was
written for a reader who has seen none of the conversation that asked for it.

**Why it exists.** Plan amendment 63 puts saved runs in scope ("save, recall and replay
runs"), and amendment 64 authorises a seeded-random patch so that a saved wildfire run
reproduces exactly (`docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md:456-466`).
The owner named the patterns to borrow: "the implementations of 'history systems' or
similar in `concord-consortium/collaborative-learning` and other places in
`concord-consortium` repos" (same file, `:468-469`). REQ §9 states the aspiration ("save
individual simulation runs, replay them, keep them for reference, and use a run — or a point
within a run — as evidence", `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md:510-513`)
and its design consequence: the record "should already store enough per run (setup, sparks,
outcome, and where the upstream allows, a restorable state) that saved runs can be built on
it later without a migration" (`:521-523`).

**How it was produced.** Anonymous, read-only `git clone --depth 1` of four public
`concord-consortium` repositories into a scratch directory outside this repo, with the push
URL set to `DISABLED-no-push`. Four clone attempts were made, none failed. The three
simulations were read where they already sit under `upstream/` (nothing there was changed).
Nothing was built or run. No `gh`, no authenticated access, no request to a Concord host.
Fetched code was treated as data.

| Repository | Commit read | Commit date | Licence |
|---|---|---|---|
| `concord-consortium/collaborative-learning` (CLUE) | `c363379a9724e33d6b4ee1303fdee82f1b741761` | 2026-11-23 | MIT (`LICENSE`; `package.json:147`) |
| `concord-consortium/codap` (v3 under `v3/`) | `e6123965fb62ba21bec4a560678b42e41abffff1` | 2026-11-26 | MIT (`LICENSE.md`; `v3/package.json:107`) |
| `concord-consortium/activity-player` | `7ff3ad342c4b8737966028b1b9e8217999335ae5` | 2026-11-25 | MIT (`LICENSE`; `package.json:87`) |
| `concord-consortium/lara-interactive-api` | `f9812d836258eb9ebf8ef967db75617b0d0aa410` | 2022-10-25 | MIT (`LICENSE`) |
| `upstream/wildfire-model` | pin `10193cc` + patches 0001–0003 (HEAD `4931c7a`) | 2026-01-01 (HEAD) | MIT |
| `upstream/flooding-model` | `083868b` | 2026-11-23 | MIT |
| `upstream/connected-bio-spaces` | `236cd95` | 2021-07-30 | MIT |
| `populations.js` 0.1.13 (dependency of Connected Bio, read in `upstream/connected-bio-spaces/node_modules/`) | as installed | — | MIT (`LICENSE`) |

Paths below are relative to each repository's root. Paths into this repo start at its root
(`apps/`, `packages/`, `docs/`). Wildfire paths are at HEAD `4931c7a`; `git diff 10193cc HEAD
--stat` shows patches 0001–0003 change 7 files, none of which is cited below for model
behaviour.

---

## 0. Findings in brief

1. **CLUE's history system records patches to MobX-State-Tree documents.** It is not a
   recording of anything that runs on its own. What carries over is its shape, not its code:
   an append-only list of entries with ids. "Position" (how many entries have been applied)
   is kept separate from "entry". Entries are tagged as user or background. Playback runs on a
   copy that records nothing. Log events carry the id of the history entry they belong to. A
   save says whether it is exact, and if not, why.
2. **The Activity Player already has a host-side history for iframed interactives.** These
   are "interactive state histories" (`activity-player/src/firebase-db.ts:32-36, 482-545`): a
   full-state copy is saved under a fresh id on each state save, and that id is stamped on
   every log event in between (`src/lib/logger.ts:206-207`). Of everything examined, this is
   the closest match to "a host page recording an iframed simulation".
3. **Wildfire already saves each run's end state through the LARA interactive-state message,
   and Hazbot's host receives it and drops it.** `ISavedRunState`
   (`upstream/wildfire-model/src/models/saved-state.ts:36-66`) holds the setup (including fire
   lines and timed helitack drops), the outcome, the hourly burn series behind the graph, the
   graph annotations, and a 2-bit-per-cell burn map. Wildfire redraws it read-only when
   started with `mode: "report"` (`src/interactive-state.ts:35-68`). Hazbot's host stores the
   value in memory only (`packages/sim-host/src/lara/host.ts:149-150`) and never appends it
   to the evidence record.
4. **A seeded PRNG alone will not make wildfire exact.** Model time advances once per
   animation frame, by an amount computed from the real time since the last frame
   (`src/models/simulation.ts:53-74, 546-568`). The fire spread depends on how time is cut
   into ticks (§2.1.3). So exactness also needs either (i) a fixed model timestep or (ii) a
   record of every tick's timestep, plus the tick at which each helitack drop landed.
   Patching the global `Math.random` would also break exactness: three.js
   (`node_modules/three/src/math/MathUtils.js:10-15`) and wildfire's own blinking Hazbot
   button (`src/components/hazbot-button.tsx:95`) draw from it at times set by the wall
   clock.
5. **Flood is already deterministic on its default CPU path.** It has no `Math.random` in
   `src/`, and each frame advances a fixed amount of model time
   (`src/models/simulation.ts:407-421`). Its own test asserts bit-exact equality between two
   runs (`src/models/simulation-serialization.test.ts:33-75`). What its log lacks is the model
   time of a levee toggled mid-run (`src/models/simulation.ts:292-296`).
6. **Connected Bio posts no log events at all.** Its only messages are `interactiveState`
   and `supportedFeatures` (`src/index.tsx:87, 129, 134`). Hazbot's run derivation
   (SimulationStarted…SimulationEnded) has nothing to work on there without a patch. Its
   random calls are spread through the app, its UI, and a third-party bundle (`populations.js`).

Ranked replay strategies, per simulation (detail in §2.5):

| Sim | 1st | 2nd | 3rd |
|---|---|---|---|
| Wildfire | (c) play back captured outputs: the `ISavedRunState` it already emits, drawn by its own report mode | (a) re-simulate from setup + seed + timed inputs (needs patches: keyed PRNG plus fixed or recorded timestep) | (b) scrub snapshots (needs a patch to emit per-hour burn maps; view-only) |
| Flood | (a) re-simulate from setup + timed levee toggles (no PRNG work; a small logging patch for exact levee times) | (b) its own in-memory snapshots, every 6 model hours, for scrubbing within the live session | (c) outputs only: no series is logged, so this needs a patch |
| Connected Bio | (c) outputs only: breeding results and collected mice are already in its interactive state | (b) whole-state restore of that interactive state via `initInteractive` | (a) only after logging and PRNG patches that reach a third-party bundle; weakest |

---

## 1. Hazbot today, in one page

- The record is an append-only, gap-free sequence of entries. `seq` starts at 1 and continues
  across reloads (`packages/contracts/src/evidence.ts:49-56`;
  `apps/activity/src/evidence/record.ts:107-115`). Each entry is one localStorage key,
  `hazbot.evidence.v1.<seq>`, written once and never rewritten
  (`apps/activity/src/evidence/store.ts:23-25, 65-73`).
- A simulation log event becomes a `student-event` entry with `name`, `data`, `actor`
  (`student` or `hazbot`) and `causeSeq`. A Hazbot press is attributed by an expectation
  registered before the press (`pendEcho`; `record.ts:33-55`; `evidence.ts:73-89`).
- A run is derived, not stored. `createRunTracker` opens a run on `SimulationStarted`
  (another while one is open counts as a resume) and completes it on
  `SimulationEnded{reason:"ByItself"}`. Any other end, `SimulationRestarted` or
  `SimulationReloaded` abandons it (`apps/activity/src/evidence/runs.ts:3-61`).
  `deriveRuns` builds a `RunRecord` with `setup` (zones, wind, sparks), `durationMinutes`,
  per-zone `burned`, and the supports dispatched during the run (`runs.ts:70-133`;
  `evidence.ts:253-275`).
- Rules that bind any change (`docs/HANDOFF-2026-11-29.md:171-175`): facts and state are pure
  folds with no clocks and no DOM. Evidence changes are additive and deliberate, and fixtures
  are regenerated once, on purpose. "Not observed" is absence, never an `unknown` value.
- The host answers every `hello` with `initInteractive` in `mode: "runtime"`, carrying the
  last stored state (`packages/sim-host/src/lara/host.ts:138-142`;
  `packages/sim-host/src/lara/messages.ts:76-91`). It stores an incoming `interactiveState`
  in a closure variable (`host.ts:149-150`). That variable is not part of the record.

---

## Part 1 — Concord's history systems

### 1.1 CLUE (`collaborative-learning`): document history, undo, and playback

**What it is.** It records every change to a CLUE document (an MST tree) as patches. Those
patches serve undo/redo and also a "time travel" playback slider (`docs/history-framework.md:1-7`).
The design is meant to coordinate several MST trees across iframes, but the doc says plainly:
"we do not currently have any iframe tiles, so this capability of the system hasn't been
tested yet" (`docs/history-framework.md:7`).

**Data model of an entry.**
- `TreePatchRecord` = `{tree, action, patches, inversePatches}` for one tree
  (`src/models/history/history.ts:4-19`). Undo applies `inversePatches` reversed; redo
  applies `patches` (`:11-18`).
- `HistoryEntry` holds `id` (identifier), `tree`, `model`, `action` and `undoable`,
  `created: Date` (client clock), `records[]`, and `state: "recording" | "complete"`. Revert
  metadata (`isRevert`, `revertsEntryId`, `triggeringBatchIds`), `uid` of the originating
  user, `timedOut`, `lateRecordForEntryId`, `isConversionEntry`, `background` and
  `producerTileId` are optional (`history.ts:35-87`). A volatile `source` field says how the
  entry arrived (`local`, `remote` or `revert`) and deliberately does not round-trip
  (`:94-102`).
- So entries are **patches, not snapshots and not actions**. The action name is kept only
  as a label.
- **Grouping async work.** One user action = one entry. A parent action and its child
  actions record as one entry, and so does an MST `flow` across its awaits
  (`docs/undo-and-time-travel.md:5, 59-75`). Mechanically, an entry stays `recording` while
  any "exchange" is open. Each tree, and each shared-model update, opens an exchange under
  the entry's id (`src/models/history/tree-manager.ts:612-660, 663-675`;
  `src/models/history/tree-monitor.ts:85-102, 332-422`). The entry completes when the last
  exchange closes (`tree-manager.ts:642-660`).
- **Ordering.** An entry joins `document.history` when it **completes**, not when it starts,
  so a slow entry can land after a fast one that began later. The doc records a real failure
  this caused: a change stored before the tile it changes existed
  (`docs/history-framework.md:292`).
- **Who and when.** Firestore stores `index`, `previousEntryId` and a server `created`
  timestamp per entry (`src/models/history/firestore-history-manager.ts:440-454`;
  `docs/history-framework.md:288-296`). The design discussion rejected client clocks
  because they "can be years off" in some schools (`:334`). It also explains why an `index`
  was chosen over a linked list or per-session ids (`:298-341`).

**Persistence.** Each entry is one Firestore document under the CLUE document's metadata
document (`docs/history-framework.md:273-276`). Entries are downloaded only when playback
needs them (`:278`), and there is no paging yet (`:280`). Separately, the document's
*content* is saved with an envelope naming the last entry it holds. The save is marked
**exact** (`exactThrough`) or **intermediate** (`notExact`, with the reason and evidence)
(`docs/history-framework/content-saves.md:22-38`). `SessionExactness` keeps the *first*
reason a session stopped being exact, from a closed list (`unrecorded-change`,
`timed-out-entry`, `catch-up-apply-failed`, …) (`src/models/history/session-exactness.ts:1-51`).

**Playback and scrub.** The position/index distinction is explicit. Position `p` means
entries `0…p-1` are applied, so there is one more position than entries, and an entry id
names an *applied* entry (`docs/history-framework.md:81-104`). `goToHistoryEntryPosition`
moves the trees to a position by applying patches forward or backward, records a failure per
(index, direction), and can stop short where history cannot be rebuilt
(`tree-manager.ts:923-975`). Playback runs on a **copy of the document**
(`docs/history-framework.md:282`). Its own applies use `FAKE_HISTORY_ENTRY_ID`, so
playback is never recorded as new history (`tree-manager.ts:822-838`; `tree-monitor.ts:204-211`).
The slider's stops are positions of kinds `initial`, `user`, `latest`, `earliest`, `comment`
and `link`. Background entries get no stop (`docs/history-framework.md:110`;
`src/components/playback/playback-control-model.ts:37-80, 240-280`). Play advances one stop
every 500 ms, and each step waits for its seek to settle
(`playback-control-model.ts:13, 597-607`). Playback start, stop and seek are logged as
their own events (`HISTORY_PLAYBACK_START/STOP/SEEK`) carrying the entry id and position
(`src/models/history/log-history-event.ts:34-56`). Ordinary log events carry
`documentHistoryId` (`src/models/document/log-document-event.ts:117, 126`). That id names the
last *completed* entry, which for some tiles is the entry before the change being logged
(`docs/history-framework.md:108`).

**How undo differs from history.** The `UndoStore` holds *references* to history entries plus
an index (`docs/history-framework.md:16`; `src/models/history/undo-store.ts:26`). A new
action discards the redo tail (`undo-store.ts:141-150`). Undo applies the inverse patches
through the trees (`undo-store.ts:182-198`). Undo is itself an action that creates a history
entry (`docs/history-framework.md:154`), so history stays append-only while the undo stack is
edited. `withoutUndo()` keeps an action in history but off the undo stack. `asBackground()`
marks code-driven entries (a simulator step, for example) as background, which implies
`withoutUndo` (`docs/undo-and-time-travel.md:9-43`).

**Multiple trees and shared models.** `TreeAPI` and `TreeManagerAPI` are written to work over
postMessage (`docs/history-framework.md:10-11`). One `HistoryEntry` can hold records for
several trees. When a shared model changes, the manager pushes a snapshot to the other trees
inside the same entry (`docs/history-framework.md:252-271`).

**Known limitations, in CLUE's own words.**
- Iframe trees are untested (`docs/history-framework.md:7`).
- History loading has no batching or paging (`:280`).
- `numHistoryEntriesApplied` can lag the copied document (`:282`).
- Adding an entry slows as history grows. 0.4 ms with a short history versus 1.5 ms at
  10,000 entries, because MST re-snapshots the whole array. A running Simulation tile makes
  this matter (`:356-362`).
- A long jump through playback is slow: about 14.5 s across 5,015 entries / 100,145 patches
  (`:222-227`).
- Undo and redo change the index before async patches finish (`:365`).
- About 6,500 of 6,700 stops in one 2024 document were canvas pans recorded every animation
  frame (`:199`).

### 1.2 CODAP v3: tree manager and undo, including undo for iframed plugins

**Data model.** This is the same family as CLUE: `TreePatchRecord` and `HistoryEntry` with
`id`, `tree`, `model`, `action`, `undoable`, `created`, `records`, `state`. CODAP adds
`noDirty`, `clearsRedo`, `customPatches` and `clientData` (`v3/src/models/history/history.ts:5-54`).
`customPatches` let an entry carry side-effect callbacks instead of MST patches.

**Persistence.** In CODAP v3 the history serves undo and redo within the session. The
tree manager says "When the history is serialized, we'll only serialize the CDocument"
(`v3/src/models/history/tree-manager.ts:55-58`). A grep of `v3/src` found no reader of
`document.history` outside `models/history/`, and `update document` clears the history
(`v3/src/data-interactive/handlers/document-handler.ts:221`;
`v3/src/models/history/undo-store.ts:93`). (See "Not verified".)

**Iframe plugins: the directly relevant part.** CODAP has a relay protocol for plugins in
iframes (`v3/doc/plugin-undo-redo-architecture.md`):
- The plugin tells CODAP `undoableActionPerformed`. CODAP pushes an entry with **no MST
  patches**, only custom undo/redo handlers that post `undoAction`/`redoAction` back to the
  plugin (`:13-36`). "CODAP does not know what the plugin did" (`:5`).
- Data changes a plugin makes through the API are deliberately kept off the undo stack, so
  one logical plugin action is one entry (`:40-46`).
- Plugin and host entries interleave on one stack in chronological order (`:48-59`).
- Limitations, as stated (`:111-127`): the handlers do not wait for the plugin's answer, so
  a failed plugin undo leaves the stack already changed. A removed plugin makes its entries
  silent no-ops. There is no per-plugin scope. Ids are unstable when a tile is re-created.
- Logging is tied to history changes: `applyModelChange(() => …, { log, undoStringKey })`
  sends the log through the history service (`v3/docs/logging-architecture.md:69-81`).

### 1.3 Activity Player and the LARA protocol: host-side state history for iframed interactives

**The protocol** (`lara-interactive-api/docs/implementing-interactive.md:110-139`). It is the
same protocol Hazbot's host implements. The interactive posts `interactiveState` (any JSON).
The host polls `getInteractiveState` every 5 s, on focus, on mouseout, and before leaving the
page. `"nochange"` means unchanged. The host gives the state back in `initInteractive` on the
next load. The `lara-interactive-api` repo is a 2022 sandbox. The live client library is the
npm package `@concord-consortium/lara-interactive-api`, which the Activity Player pins at
1.15.0 (`activity-player/package.json:173`).

**Interactive state histories** (Activity Player).
- Turned on per activity or sequence by the authored flag `save_interactive_state_history`
  (`src/components/app.tsx:420-429`).
- The managed interactive pre-allocates an id, `interactiveStateHistoryIdRef = nanoid()`
  (`src/components/activity-page/managed-interactive/managed-interactive.tsx:95`). Each new
  state is written with that id as a history entry, and a fresh id is allocated straight
  after (`:201-212`, also `:334-345`).
- Every log event from the interactive in the meantime is stamped with the **current
  (pending) id** (`:358-366`; `src/lib/logger.ts:206-207`). A log event therefore names the
  state snapshot that will next contain its effect.
- **Entry model**: `{id, answer_id, question_id, state_type: "full", created_at}` plus who:
  platform/context/user ids, or an anonymous `run_key` (`src/types.ts:452-476`). The state is
  a **full snapshot**, not a diff (`state_type: "full"`). It is stored in a sibling
  collection (`interactive_state_history_states/<id>`), written in one Firestore batch with
  the answer (`src/firebase-db.ts:32-36, 482-545`).
- **Thumbnails**: `getInteractiveSnapshot` renders the iframe through Shutterbug and returns
  a `snapshotUrl` (`iframe-runtime.tsx:255-275`). Shutterbug uploads to a remote service
  (`lara-interactive-api/docs/shutterbug.md:1-5`), which this project's boundaries rule out.
- No playback UI was found in the Activity Player. The history is a store that reports or
  research read later (see "Not verified").

### 1.4 History-like features inside the three simulations

These are covered in Part 2. In short: wildfire saves an end-of-run state and redraws it in
report mode (`src/models/saved-state.ts`, `src/interactive-state.ts`). Flood keeps in-memory
snapshots every 6 model hours behind a time slider (`src/models/snapshots-manager.ts:4-54`;
`src/components/time-slider.tsx:62-75`). Connected Bio posts an MST-derived user snapshot on
every change (`src/index.tsx:83-98`).

### 1.5 What transfers to "a host page recording runs of an iframed simulation"

CLUE's history is over MST documents whose every change is an MST action the system can
intercept. Hazbot sees a simulation only through `log`/`interactiveState` messages from an
iframe it does not control, and between messages the simulation advances on its own. So
CLUE's machinery (patches, inverse patches, exchanges, tree manager) does **not** transfer.
Its rules do.

| Idea (source) | Transfers? | Why / how |
|---|---|---|
| Append-only history; undo and revert are new entries, never deletions (CLUE `docs/history-framework.md:154`; `undo-store.ts:151-160`) | **Yes** | Hazbot's record already works this way. A "deleted" saved run must be a new entry such as `run-unsaved`, never a removed key. |
| Stable entry id, separate from ordinal (CLUE `HistoryEntry.id`; Activity Player nanoid) | **Yes** | `RunRecord.run` is an ordinal re-derived each time (`runs.ts:129`). A saved run needs a stable key: `sessionId` + `startedSeq` already exists and is unique per browser record, but "Start over" erases the record (`apps/activity/src/features/inspector/mount.ts:206-225`). |
| Position ≠ entry; one more position than entries (CLUE `docs/history-framework.md:81-104`) | **Yes** | A "point within a run" (REQ §9) should be a model-time position (wildfire minutes; flood model time; populations `date`), not an event index. "Before the first event" is position 0. |
| Log events carry the id of the state they belong to (Activity Player `logger.ts:206-207`; CLUE `log-document-event.ts:117`) | **Yes** | Each `student-event` already sits between a run's start and end seqs. For replay attribution, stamp the run or replay id on entries written while a replay is active (§3.4). |
| Full-state snapshot per save, keyed by id (Activity Player `state_type: "full"`) | **Yes, for wildfire** | Wildfire's `ISavedRunState` is that full state, delivered on the same message. Append it to the record on arrival. |
| Exact vs not exact, with the first reason kept (CLUE `session-exactness.ts`; `content-saves.md:22-38`) | **Yes** | A saved run should say whether it can re-simulate exactly, and if not, why (`variable-timestep`, `helitack-time-unknown`, `levee-time-hour-only`, `no-seed`, `unpatched-build`). The alternative is a silently wrong replay. |
| User vs background entries (CLUE `asBackground`, `docs/undo-and-time-travel.md:26-43`) | **Yes, by analogy** | Replay-produced events are "background" with respect to student evidence and must be excluded from facts. |
| Playback on a copy that does not record (CLUE `FAKE_HISTORY_ENTRY_ID`, `tree-manager.ts:822-838`) | **Yes** | Replay in a second iframe whose stream is not wired to the record, or wire it to a distinct entry kind. |
| Playback controls logged as their own events (CLUE `log-history-event.ts:34-44`) | **Yes** | Record `replay-started` / `replay-ended` as page-authored entries. |
| Server-assigned order, not client clocks (CLUE `docs/history-framework.md:334`) | **Partly** | Hazbot has no server. `seq` is the order and `at` is only a stamp. Model time, not `at`, must time inputs within a run. |
| Patches + inverse patches, exchanges, the tree manager (CLUE, CODAP) | **No** | Hazbot cannot intercept the simulation's state changes, and the simulations are not MST (wildfire and flood use MobX classes; Connected Bio uses MST only for its UI and backpack). |
| Relay undo to an iframe that knows how to undo itself (CODAP plugin protocol) | **No, for now** | Hazbot does not offer undo, and none of the three simulations implements an undo message. Worth knowing as the precedent if "go back to this point" is ever asked of the live simulation. |
| Remote thumbnails via Shutterbug (Activity Player) | **No** | It needs a remote service. A local alternative is to draw the end state in a hidden iframe and screenshot nothing: store data, render on demand. |

---

## Part 2 — Capability matrix for the three simulations

### 2.1 Wildfire (`upstream/wildfire-model`, pin `10193cc` + 0001–0003)

#### 2.1.1 Sources of nondeterminism

`Math.random` call sites in `src/` outside tests:

| Site | What it decides | When it is called |
|---|---|---|
| `src/models/engine/fire-engine.ts:155` | whether low-intensity fire ends on a new model day (probabilities by day at `:9-16`) | once per new day, on the first tick of that day (`:151-158`) |
| `src/models/engine/fire-engine.ts:183` | whether a burnt cell becomes a fire survivor (`fireSurvivalProbability`, default 0.1, `src/config.ts:236`) | once per cell as it turns Burnt, in cell-index order within a tick |
| `src/models/simulation.ts:586-587` | new wind direction and speed when `changeWindOnDay` is set and no `newWind*` is configured | once, at the first tick with `timeInDays >= changeWindOnDay` (`:584-605`). Default `changeWindOnDay: undefined` (`src/config.ts:243`) |
| `src/models/utils/data-loaders.ts:64` | which unburnt islands are active (`unburntIslandProbability`, default 0.5, `src/config.ts:235`) | at data load, once per grey shade in the island map. Runs again on every reload or zone change, **before** the run starts |
| `src/charts/downsample-data.ts:51` | `shuffle()` | not called anywhere in `src/` outside tests (grep) |
| `src/components/hazbot-button.tsx:95` | idle time before the next blink of Concord's own 2D Hazbot button | on a `setTimeout`, set by the wall clock |
| `node_modules/three/src/math/MathUtils.js:10-15` (three 0.153.0, `package.json:159`) | `generateUUID()` for every new three.js object | whenever the renderer creates objects |

**Timing.**
- Each frame, `rafCallback` computes `realTimeDiffInMinutes` from the `requestAnimationFrame`
  timestamp and calls `tick(computeTimeStep(…))` (`src/models/simulation.ts:546-568`).
- `computeTimeStep = min(maxTimeStep, optimalTimeStep*4, ratio*realTimeDiffInMinutes)`, where
  `ratio = 86400 / modelDayInSeconds * speedMultiplier` (`:53-74`). With the defaults
  (`modelDayInSeconds: 8`, `maxTimeStep: 180`, `src/config.ts:175-176`), that is about 3
  model minutes per frame at 60 fps and speed 1, capped at about 12. A 30 fps machine takes
  about 6-minute steps.
- **Model time therefore advances per animation frame by a variable amount.** The first tick
  after every start or resume uses `timeStep = 1` (`:562-565`; `prevTickTime = null` at
  `:475`).
- Speed can be changed during a run (`src/components/bottom-bar.tsx:91-94`; logged as
  `SpeedChanged`, `src/components/speed-control.tsx:31`). The three speeds are 0.25×, 1× and
  4× (`src/models/simulation.ts:45-49`).

**GPU.** The fire engine runs on the CPU. WebGL is used only to draw the terrain
(`src/components/view-3d/terrain-shader.ts`).

**Cross-browser floating point.** The spread rate uses `Math.pow`, `Math.exp` and `Math.cos`
(`src/models/engine/get-fire-spread-rate.ts:77-190`). ECMAScript leaves these functions'
precision to the implementation, so bit-exactness across browser engines is not guaranteed
even with a seed and a fixed timestep (see "Not verified").

#### 2.1.2 What a seeded-PRNG patch must touch

- **Replace the four model sites** (`fire-engine.ts:155,183`; `simulation.ts:586-587`;
  `data-loaders.ts:64`) with an injected generator. **Do not override the global
  `Math.random`**: three.js and the 2D Hazbot button would consume numbers at wall-clock
  times, and the stream the model sees would differ on every run.
- **Prefer keyed (counter-based) draws to one sequential stream.** Survivor =
  `u(seed, "survivor", cellIndex)`, day end = `u(seed, "day", day)`, island =
  `u(seed, "island", shade)`, wind = `u(seed, "wind")`. With a sequential stream, the order of
  survivor draws depends on which cells turn Burnt in which tick, so any change in tick cuts
  reshuffles every later draw. Keyed draws remove that coupling, and also the coupling to how
  many times islands are re-drawn during setup.
- **Seed in config.** `getUrlConfig` reads every key of `getDefaultConfig()` from the URL
  (`src/config.ts:280-306`), so adding `seed` to the defaults makes `?seed=` work with no
  other change. `SimulationStarted` logs the whole config (`src/components/bottom-bar.tsx:298-307`),
  so the seed then reaches the evidence record unprompted.
- **Islands are drawn at setup, not at run start.** The seed in force at data load is the one
  that counts, so the seed must not change between the setup and the run it is recorded with.

#### 2.1.3 Would determinism then hold? Not without fixing time

The fire's spread is not independent of how time is cut into ticks (`fire-engine.ts:150-235`):
- A cell turns Burning only on the first tick where `time > ignitionTime`. It then updates
  its unburnt neighbours' ignition and burn times. New states and ignition times are applied
  only after the loop over all cells (`:224-232`). With coarser ticks, more cells turn in the
  same tick. A neighbour can turn Burning in the same tick in which another neighbour lowers
  its ignition time. Its own contributions that tick then use the older, higher time. The
  result is different ignition times downstream.
- `time - ignitionTime > cell.burnTime` (Burning→Burnt), the end of the run (`fireDidStop`),
  and `durationMinutes` (`src/models/simulation.ts:627`) are all read at tick times.
- The day-boundary roll and the automatic wind change fire on the first tick past the
  boundary (`fire-engine.ts:151-158`; `simulation.ts:584-605`). The wind change then applies
  to spread computed from that tick on.
- The graph samples acres when `timeInHours` changes on render (`src/components/graph.tsx:97-110, 130-133`;
  `src/models/chart-store.ts:40-60`). That is the value after whichever tick crossed the
  hour.

So a seed fixes *which* random outcomes occur, and the tick sequence fixes the rest. Two ways
to make the tick sequence reproducible:
- **(i) Fixed model timestep.** Advance by a constant `dt` per sub-step, running as many
  sub-steps per frame as the speed calls for. The outcome then depends only on setup, seed,
  inputs and `dt`. Pace on slow machines would drop instead of steps growing. This **changes
  upstream physics' discretisation** relative to Concord's live wildfire (it currently caps at
  `optimalTimeStep*4`). It is beyond "seeded random" and is the owner's decision (see
  "Questions for the owner").
- **(ii) Record the timestep sequence.** The patch posts each tick's `timeStep` (or a batch
  of them) to the host, and replay feeds them back through `tick()`. That is about one
  number per frame: on the order of 10³ per run at 3 model minutes per tick, roughly 10–20 KB
  as JSON (arithmetic, not measured). Live behaviour is unchanged. Replay needs a hook that
  drives `tick()` from a list instead of `requestAnimationFrame`.

**Inputs during a run, and whether their timing is recoverable.**
- *Fire line.* Pressing the fire-line button **pauses** the run (`src/components/bottom-bar.tsx:377-383`).
  Markers are queued and **built on the next start** (`src/models/simulation.ts:472,
  748-762`). The record already has the pause's model time (`SimulationStopped.outcome.durationMinutes`,
  `bottom-bar.tsx:283-286`) and the queued markers in the resume's `SimulationStarted.fireLineMarkers`
  (`bottom-bar.tsx:316-318`; `simulation.ts:356-378`). So the timing is recoverable from the
  record, at the tick where the pause landed.
- *Helitack.* It does **not** pause. It applies immediately at the current `simulation.time`
  (`simulation.ts:777-801`) and is enabled whenever started and not ended
  (`bottom-bar.tsx:107-115`). The `Helitack` log carries `x, y, elevation` and **no model time**
  (`src/components/view-3d/use-helitack-interaction.ts:18`). The time is in
  `ISavedRunState.setup.helitackDrops[].time` (`saved-state.ts:45, 115`). Under option (i),
  that time names a tick. Under option (ii), it must match a cumulative sum of recorded steps.
  The patch should log `time` (or a tick index) with `Helitack`.
- *Speed.* `SpeedChanged` during a run changes the step size under the current code. With
  (i) and speed-independent `dt`, speed affects only pace. With (ii), it is already inside
  the recorded steps.
- *Wind.* The student sets wind only in the setup panel (`src/components/terrain-panel.tsx:345`),
  and setup is disabled once started (`simulation.ts:217-219`). The only mid-run wind change
  is the configured `changeWindOnDay`.
- *Sparks.* Set before the run. Logged sparks are normalised (`x / modelWidth`,
  `simulation.ts:362-368`). `ISavedRunState` keeps model feet (`saved-state.ts:42-43, 112`),
  which avoids a round-trip through a float division.
- *Pause/resume.* A resume resets `prevTickTime` (`simulation.ts:475`), so the first tick is
  1 minute. That is deterministic, but it means **where the student paused changes the tick
  sequence**. Under (i) that is harmless if a pause lands between sub-steps. Under (ii) it is
  inside the recording.

#### 2.1.4 Snapshot and restore; size

- **Built in, end of run only.** `buildSavedState` (`saved-state.ts:100-136`) is sent with
  `setInteractiveState` + `flushStateUpdates` at a run's **first** end, whatever the reason
  (`src/interactive-state.ts:14-18, 70-88`). Abandoned runs are therefore saved too.
  `applySavedState` redraws it read-only, with the graph (`saved-state.ts:228-264`). It is
  used only when `initInteractive.mode === "report"` (`interactive-state.ts:33-68`), after
  checking that the preset and grid match (`saved-state.ts:158-226`).
- **Size, by arithmetic.** The default grid is 240 × 160 = 38,400 cells
  (`src/config.ts:165-169`). The burn map is 2 bits per cell = 9,600 bytes, or 12,800 base64
  characters (`saved-state.ts:15-17, 72-81`). Burn samples are 2–3 zones × one `[hour, acres]`
  pair per model hour. In total, roughly 15–20 KB of JSON per run. A localStorage quota of
  about 5 MB holds a few hundred.
- **Mid-run state is not restorable upstream.** A cell carries ignition time, burn time,
  spread rate, fire state, survivor, fire-line and helitack counts. The engine carries `day`,
  `endOfLowIntensityFire` and `burnedCellsInZone` (`fire-engine.ts:100-104`). None of this is
  serialised. A full mid-run snapshot would be about 2.5 MB (38,400 cells × ~8 doubles) and
  would need a patch.

#### 2.1.5 Outcome and graph without replaying

- **Outcome.** `SimulationEnded.data.outcome` is already in the record: duration, per-zone
  burn percentage and acres, per-zone hourly `burnRates`, max rate and its time, and towns
  burned (`simulation.ts:626-684`). `RunRecord` keeps only duration and burned
  (`runs.ts:105-113`).
- **Graph series.** The exact series is `ISavedRunState.burnSamples` (rounded to 4 dp,
  `saved-state.ts:121-123`). An approximate series can be rebuilt today from the logged
  `burnRates` (successive differences of hourly samples, each rounded to 4 dp,
  `simulation.ts:643-652`).

#### 2.1.6 Driving the simulation from the host to a saved setup

- Configuration is read from the URL when the simulation is built, and a change reloads the
  iframe (`INVENTORY.md:101-104`). `zones` (JSON), `sparks`, `windSpeed`, `windDirection`
  and every other config key are URL-settable (`src/config.ts:280-306`), and so would a new
  `seed` be. So the host can rebuild a saved setup with **no** patch, at the cost of an iframe
  reload (about a minute headless, `docs/HANDOFF-2026-11-29.md:105`).
- To **show** a saved end state, the host can answer `hello` with `mode: "report"` and the
  saved `ISavedRunState`. That is a host-side change to `messages.ts:76-91`, with no upstream
  patch, and the URL must carry the same preset (`saved-state.ts:169-171`). Report mode makes
  the model read-only (`interactive-state.ts:45-49`). The live student iframe would be
  replaced unless a second iframe is used.

### 2.2 Flood (`upstream/flooding-model` @ `083868b`)

**Nondeterminism.**
- There is no `Math.random` anywhere in `src/` (grep).
- Each frame runs `speedMult` engine steps of a fixed `timeStep` (`src/models/simulation.ts:394-421`).
  The defaults are `timeStep: 5`, `speedMult: 2` and `modelTimeToHours: 0.05`, so 0.5 model
  hours per frame (`src/config.ts:140-141, 162`). **Model time advances per frame by a fixed
  amount.** Frame rate changes pace, not outcome.
- The run ends when `timeInDays >= simulationLength` (14 days default, `src/config.ts:176`),
  which is checked in the frame loop (`simulation.ts:394-398`).
- The GPU engine (`src/models/engine/flooding-engine-gpu.ts`) is off by default
  (`useGPU: false`, `src/config.ts:186`) and marked "Experimental. Some features are not
  working" (`:99-101`). On it, results may differ across GPUs, and `restoreSnapshot` writes
  only to `cells` (`simulation.ts:549-557`), not to the GPU textures (see "Not verified").
- **Evidence of determinism.** The upstream test steps two models with the same config,
  snapshots and restores one, and asserts every cell property equal with `===`
  (`src/models/simulation-serialization.test.ts:33-75`).

**What a seeded-PRNG patch would touch.** Nothing; there is no randomness. The patch flood
needs is for **timing**:
- Levees can be toggled during a run. The levee button has no `disabled`
  (`src/components/bottom-bar.tsx:147-155`), unlike the rain and water-level inputs
  (`:111, 142`), and the levee interaction does not check whether the run is going
  (`src/components/view-3d/use-levee-interaction.tsx:13, 31`; grep only).
- `LeveeAdded` and `LeveeRemoved` carry `x, y` and no time (`simulation.ts:292-296`).
- The nearest timing in the log is `SimulationStopped.outcome.timeInDays`, which is
  hour-floored (`simulation.ts:124-126, 488`). An hour is 4 engine steps.
- A one-line logging patch, adding `time` to those two events, makes re-simulation exact.
- Levees placed while **paused** are already in the resume's `SimulationStarted.levees`
  (`simulation.ts:460-481`; `bottom-bar.tsx:83`).

**Snapshot and restore.**
- `SnapshotsManager` stores `simulation.snapshot()` every 6 model hours
  (`src/models/snapshots-manager.ts:4, 25-33`): time plus 7 numbers per cell
  (`src/models/cell.ts:76-86`). The time slider restores one (`snapshots-manager.ts:35-43`;
  `src/components/time-slider.tsx:62-75`, logged `TimeSliderChanged{day}`).
- Starting again after a scrub **truncates** later snapshots (`snapshots-manager.ts:50-54`).
  So a flood "run" can branch: scrub back, add a levee, resume. Hazbot's `RunTracker` would
  see one run with a resume.
- **Size, by arithmetic.** 300 × 300 = 90,000 cells (`src/config.ts:155`) × 7 values = 2.5 MB
  per snapshot as Float32, more as JSON. A 14-day run has 57 snapshots, about 144 MB. These
  live in memory only and are not storable as a saved run. Keep at most the final state, or
  re-simulate.

**Outcome and graph without replay.** `SimulationEnded.outcome` has flood area,
baseline/final gauge readings, cross-sections, and levee water levels
(`simulation.ts:451-457, 483-510`). The gauge and flood-area **series** behind the graphs are
built on `hourChange` (`src/models/gauge-reading-dataset.ts`, `flood-area-dataset.ts`), are
not logged, and flood sends no `interactiveState` (grep). Getting series without
re-simulating needs a patch.

**Driving to a saved setup.**
- Config is read as `Object.assign(defaults, preset, getUrlConfig())` at load
  (`simulation.ts:300-306`). The time period changes the preset in place
  (`src/components/maps-tab.tsx:141`).
- Rain intensity, storm duration and starting water level are UI inputs, disabled once
  started (`bottom-bar.tsx:111, 142`). Whether they are URL keys was not checked (see "Not
  verified").
- Restoring levees from the host would need a patch, or URL support if it exists.

### 2.3 Connected Bio (`upstream/connected-bio-spaces` @ `236cd95`)

**What the host sees.**
- No log events. The only posts are `interactiveState` and `supportedFeatures`
  (`src/index.tsx:87, 129, 134`).
- The state is posted on **every** MST snapshot of `backpack`, `ui`, `organisms` and
  `breeding` (`src/index.tsx:83-98`), and holds collected mice, nest pairs with their
  litters, and organism rows (`src/models/stores.ts:98-122`; `src/models/spaces/breeding/breeding.ts:75-147`).
- The populations model (hawks and mice) is **not** in it.
- `initInteractive` in **runtime** mode loads `interactiveState` (or `linkedState`) into the
  stores (`src/index.tsx:116-125`). So, unlike wildfire, the host can restore Connected Bio's
  saved state in runtime mode.

**Nondeterminism.**
- `Math.random` sites in the app:
  - population agents: `src/models/spaces/populations/mouse-model/mice.ts:83,96,100,108,159,179,194,211,233,237`,
    `hawks.ts:24`, `hawks-mice-interactive.ts:205,224,250,334`;
  - genetics: `src/utilities/genetics.ts:23,25,27,33`;
  - breeding: `src/models/spaces/breeding/breeding.ts:194,207,227,233,289`, plus `shuffle`
    at `src/utilities/data.ts:51`;
  - user actions and UI: `src/components/collect-button.tsx:97-99` (the sex and genotype of
    a collected mouse), `src/components/spaces/organisms/nucleus-view.tsx:84,121` (DOM keys
    at render), `src/components/spaces/proteins/util/amino-acid-utils.ts:178`.
- Inside the bundled `populations.js` (0.1.13, MIT): `src/helpers.js:38,48,53,57`
  (`ExtMath.randomInt/randomFloat`), `src/models/environment.js:202,204`, plus
  `agent.js`, `trait.js`, `basic-animal.js`, `basic-plant.js`, `fast-plant.js` (16 + 4 + 2 +
  5 + 8 + 3 + 2 sites by count). Connected Bio loads it from `dist/populations.js`
  (its `package.json` `main`).
- **Timing.** The environment steps on a `setTimeout` loop. Each step is one `date++`
  (`node_modules/populations.js/src/models/environment.js:446-458, 467-482, 519-521`), and
  the delay depends only on the speed setting (`:437-443`). **Model time is per fixed
  step**, not per frame. The chart samples every 5th step (`mouse-populations-model.ts:274-281`).
  Reset uses `setTimeout(…, 100)` to avoid an extra step (`src/models/spaces/populations/populations.ts:101-106`).
- Inputs during a run include: add hawks (toolbar, `mouse-populations-model.ts:434-441`),
  change the environment colour (`:374-378`), inspect or select mice, collect a mouse into
  the backpack, and change mutation/inheritance flags (`:380-384`).

**What a seeded patch must touch, and whether it would hold.**
- A global `Math.random` override would be consumed by UI renders (`nucleus-view.tsx:84,121`)
  and by user-timed collects at times that do not line up with steps. That fails.
- A real fix must inject a generator into the app's model files **and** into `populations.js`.
  `populations.js` is a third-party `dist` bundle, so patching it means patching
  `node_modules` or vendoring it.
- With that done, steps are discrete and every input could be timed by `environment.date`.
  Determinism would then plausibly hold (see "Not verified").

**Snapshot and restore.**
- The posted interactive state is small and fully restorable.
- The populations environment can be saved only as live objects in memory
  (`saveAndDestroyEnvironment` returns `{agents: Agent[], date}`,
  `hawks-mice-interactive.ts:50-53, 401-406`; called on panel close,
  `mouse-populations-model.ts:417-420`). That is not serialisable data.
- The population chart data is MST (`mouse-populations-model.ts:196`) but is not in the
  interactive state.

**Outcome and graph without replay.** Breeding outcomes (the litters) arrive in the
interactive state. Population counts and chart series do not leave the iframe at all.

**Driving to a saved setup.** Use `initInteractive` with the saved interactive state, in
runtime mode (`src/index.tsx:118-124`), plus URL params merged over authoring defaults
(`:38`).

### 2.4 The matrix

| | Wildfire | Flood | Connected Bio |
|---|---|---|---|
| `Math.random` in model | 4 sites (`fire-engine.ts:155,183`; `simulation.ts:586-587`; `data-loaders.ts:64`) | none | ~20 app sites + ~40 in `populations.js` |
| `Math.random` outside model, wall-clock timed | yes (three.js UUIDs; `hazbot-button.tsx:95`) | not checked in dependencies | yes (`nucleus-view.tsx`, `collect-button.tsx`) |
| Model time step | per frame, **variable**, real-time based | per frame, **fixed** | per `setTimeout` step, **fixed** (`date++`) |
| GPU in model | no | optional, off by default | no |
| Inputs during run | fire line (pauses; timing in record), helitack (no time in log), speed | levee toggle (no time in log), time-slider scrub | hawks, environment colour, collect, flags |
| Restorable state upstream | end of run only, `ISavedRunState`, ~15–20 KB, report mode | in-memory snapshots every 6 h, ~2.5 MB each; not emitted | `interactiveState` (backpack, breeding, organisms), runtime mode; populations not included |
| Outcome in record today | yes (`SimulationEnded.outcome`) | yes (`SimulationEnded.outcome`) | no log events at all |
| Graph series without replay | yes, exact via `ISavedRunState.burnSamples`; approximate via `burnRates` | no (patch needed) | breeding: in state; populations: no |
| Host can drive to a saved setup | yes, by URL (reload); end-state view by `mode: "report"` | partly by URL/preset; levees not verified | yes, by `initInteractive` runtime state |
| Exact re-sim after patching | yes, if keyed PRNG **and** fixed or recorded timestep **and** helitack tick known; same browser engine | yes now (CPU), once levee times are logged | plausible, only with `populations.js` patched |

### 2.5 Ranked replay strategies

**Wildfire.**
1. **(c) Captured outputs**, via its own `ISavedRunState`. It already exists and is already
   delivered to our host. It redraws the end state and the graph with wildfire's own code.
   Cost: append it to the record, and add a report-mode path in the host. No upstream patch.
   It cannot show the fire *spreading*.
2. **(a) Re-simulate** from setup + seed + timed inputs. This is the only way to watch a run
   again or reach a point inside it. Patch cost: keyed PRNG at four sites, `seed` in config,
   time logged with `Helitack`, and fixed `dt` or a recorded-step hook. The tick decision is
   the owner's. With (i) fixed `dt`, the saved run is small (setup + seed + inputs). Verify
   each re-sim by comparing its `ISavedRunState` (burn map + outcome) byte for byte with the
   saved one. That is a checkable exactness test.
3. **(b) Scrub snapshots.** A patch could post a 2-bit burn map each model hour (≈9.6 KB each
   before base64) for a view-only scrub. If (a) works, scrubbing is just re-simulating to an
   hour, so (b) is only worth it if (a) is rejected.

**Flood.**
1. **(a) Re-simulate.** It is deterministic today on the CPU path. Needs: setup from
   `SimulationStarted`, `time` on levee events (small patch), `TimeSliderChanged` for
   branches.
2. **(b) Its own snapshots.** Good for scrubbing within a live session. Too large to save.
3. **(c) Outputs only.** The end outcome is in the record now. Series need a patch.

**Connected Bio.**
1. **(c) Outputs only.** For breeding, the litters are the run's result and are already in
   `interactiveState`. Populations runs have no outputs outside the iframe without a patch.
2. **(b) Whole-state restore** via runtime `initInteractive`. It works for backpack, breeding
   and organisms today, but not populations.
3. **(a) Re-simulate.** It needs a logging patch (Connected Bio emits no events) and a PRNG
   patch reaching into `populations.js`. Weakest.

---

## Part 3 — The evidence record versus a saved run

### 3.1 What the record stores per run today

From the `SimulationStarted` entry's `data` (wildfire: the whole resolved config, with 2-D
arrays replaced by size strings, plus sparks with zone and TPI, queued fire-line markers,
zone labels, wind with scale factor, towns, speed; `bottom-bar.tsx:298-334`):
- **setup**: `RunRecord.setup` keeps zones, wind and sparks (normalised)
  (`runs.ts:90-104`). The rest stays in the entry.
- **inputs during the run**: every `student-event` between `startedSeq` and `endedSeq`,
  stamped with wall-clock `at` (`evidence.ts:49-56`). Fire-line timing is recoverable (§2.1.3).
  Helitack model time is not.
- **outcome**: `SimulationEnded.data.outcome` (duration, per-zone burn, `burnRates`, towns).
  `RunRecord` keeps duration and burned.
- **attribution**: `actor`, `causeSeq`, `assistance` and `supportSeq` on each event.
  `RunRecord.supports` lists dispatched actions during the run (`runs.ts:79-84`).
- **not stored**: the seed (none exists yet), the tick sequence, the `ISavedRunState`, a
  thumbnail, the exact graph series, and any run id beyond `startedSeq`.

### 3.2 What a saved run needs

| Field | Wildfire source | Already in record? |
|---|---|---|
| Stable id | `sessionId` + `startedSeq` | yes, derivable |
| Setup | `SimulationStarted.data` (all config); exact sparks in model feet from `ISavedRunState.setup` | yes (normalised); exact in saved state |
| Seed | `SimulationStarted.data.seed` once `seed` is a config key | **no**, needs patch; then automatic |
| Timed inputs | fire line: from record; helitack: `ISavedRunState.setup.helitackDrops[].time` or a patched log field; speed: `SpeedChanged` + tick | partly |
| Tick sequence (only if timestep is not fixed) | patched posting of per-tick steps | **no** |
| Outcome | `SimulationEnded.outcome` | yes |
| Graph series | `ISavedRunState.burnSamples` (exact) or rebuilt from `burnRates` | approx. yes; exact no |
| End state for display | `ISavedRunState` | **no** (received by host, dropped) |
| Thumbnail | render on demand from the burn map (2 bits/cell is enough for a small image); no stored image | no; not needed if rendered |
| Build identity | `ISavedRunState.identity.appVersion` (`saved-state.ts:37, 104-110`) plus our patch-series hash | partly |
| Exactness and its reason | computed: `exact` iff seed present, timestep fixed or recorded, every in-run input has a model time, and same build | no |

### 3.3 Can saved runs be a pure derivation of the record plus additive fields?

**Yes**, if two additions are made deliberately (each regenerates fixture bytes once, on the
E0 precedent, `docs/HANDOFF-2026-11-29.md:173`).

1. **Record the simulation's `interactiveState` as an entry when it arrives.** Use a new kind
   such as `sim-state`, with `{state}`, or with a hash plus side storage if 15–20 KB per run
   is too much for localStorage. It arrives just after `SimulationEnded`
   (`interactive-state.ts:84-87`), so `deriveRuns` can attach the next `sim-state` after a
   run's end entry, with no clock.
2. **Fields that only the patches can supply** (seed in config, `time` on `Helitack` and
   flood's levee events, steps if not fixed) arrive inside existing `student-event` `data`.
   That data is `unknown`, so the contract does not change. A missing field means "not
   observed", and the saved run is then marked not exact with that reason. No `unknown`
   value is invented (`docs/HANDOFF-2026-11-29.md:175`).

**Saving** a run (the student's choice to keep it) is itself an event and must be an
append-only entry (`run-saved {startedSeq, label?}`; un-saving = `run-unsaved`). The list of
saved runs is then a fold over the record, like every other derived view. Nothing about a run
needs to be rewritten.

### 3.4 Attribution: telling a replay from a new run

A replay in the student's live iframe would emit `SimulationStarted`, the events in between,
and `SimulationEnded{ByItself}`. Today `RunTracker` would count that as a **new completed
run**, and the engine's facts would treat its events as the student's. Options:

- **A. A second, unwired iframe for replay** (CLUE's copy plus `FAKE_HISTORY_ENTRY_ID`
  pattern). Its stream never reaches the record, and only `replay-started` / `replay-ended`
  entries are appended by the page. This is the simplest and safest, and keeps the student's
  live state untouched. Cost: a second simulation load (about a minute headless) and memory.
  Report-mode end-state display fits here naturally.
- **B. Same iframe, replay mode.** The page appends `replay-started {ofStartedSeq}` before
  driving the simulation, and records every stream event until `replay-ended` as a **new
  entry kind** (for example `replay-event`), not as `student-event`. Facts read only
  `student-event` entries, so they are unaffected. It is like CLUE's background entries,
  which no playback stop or activity count reads (`docs/history-framework.md:185-193`).
  Risk: a press during replay is the student's, and the boundary must be exact. The
  `pendEcho` experience shows that a time window fails here: main-thread stalls of 20.9 s
  were measured (`docs/HANDOFF-2026-11-29.md:174`). It would need a fence like the one used
  for echoes.
- **C. Tag `actor: "replay"`.** **Rejected.** `actor` answers "who caused this
  student-visible event", and every fact that filters by kind would still read these. It
  widens a union the whole engine switches on.

Recommendation for the plan to decide: **A**, with **B** only if two simulation iframes prove
too heavy.

---

## Options considered and rejected (with reasons)

- **Treat a re-run of the same setup as a replay.** Rejected by owner ruling (amendment 64,
  `…-engine-plan.md:460-466`). The random sites in §2.1.1 make the outcomes differ.
- **Global `Math.random` override as the seeding patch.** Rejected: three.js
  (`MathUtils.js:10-15`) and the 2D Hazbot button (`hazbot-button.tsx:95`) in wildfire, and UI
  renders in Connected Bio (`nucleus-view.tsx:84,121`), consume it at wall-clock times.
- **One sequential seeded stream for wildfire.** Rejected in favour of keyed draws. The order
  of survivor draws depends on how ticks are cut (§2.1.3), and island draws repeat on every
  setup change (`data-loaders.ts:64`).
- **Store CLUE-style patches of simulation state.** Rejected: the host cannot observe the
  simulation's state changes, only its messages. Even with a patch, a 38,400-cell grid
  changing every frame would reproduce CLUE's own measured slowdowns
  (`docs/history-framework.md:222-227, 356-362`).
- **Store flood's 6-hourly snapshots as the saved run.** Rejected on size: about 144 MB per
  14-day run (§2.2). Flood re-simulates exactly instead.
- **Shutterbug thumbnails.** Rejected: a remote service. Render from stored data instead.
- **Time inputs by wall clock (`at`).** Rejected: `at` is the arrival time on our page.
  Model time per tick varies with frame rate. Only model time (or tick index) places an input.
- **Rebuild wildfire's graph only from `burnRates`.** Rejected as the primary source:
  rounding accumulates. Use `burnSamples` from the saved state, and keep `burnRates` as a
  fallback for runs recorded before `sim-state` exists.

---

## Questions for the owner (bail out and report; do not decide in a plan)

1. **Fixed model timestep for wildfire.** Exact replay needs either (i) a fixed `dt`, which
   changes how Concord's fire model is discretised and paced in our build, or (ii) recording
   every tick's step (live behaviour unchanged, larger saved runs, replay hook needed).
   Amendment 64 authorised seeded randomness, not a timestep change.
2. **Second iframe for replay** (option A in §3.4): memory and a second load are acceptable?
3. **Exactness across browsers** is not promised by JavaScript (`Math.pow`/`exp`/`cos` in
   `get-fire-spread-rate.ts`). Is "exact on the same browser engine and build" the bar, with
   the replay checked against the saved `ISavedRunState` and marked not exact on mismatch?

---

## Not verified

- Nothing was built or run. All sizes are arithmetic from source constants, not
  measurements. No timing or performance figure here is ours; those quoted are CLUE's own.
- That CODAP v3 never persists its history: based on a grep for readers of
  `document.history` outside `v3/src/models/history/` and on the comment at
  `tree-manager.ts:55-58`. The save path itself was not traced.
- That the Activity Player has no playback UI for interactive state histories: not searched
  beyond the files cited. Report or portal code that may read them was not examined.
- That wildfire's tick-cut dependence (§2.1.3) changes outcomes *measurably*. It is argued
  from the code, not demonstrated by running two step sequences.
- That wildfire's `ISavedRunState` arrives at our host after `SimulationEnded` in a real
  session. Inferred from `interactive-state.ts:84-87` and `host.ts:149-150`. Not observed in
  a captured message log.
- That wildfire in `mode: "report"` emits no log events while restoring. Not checked. If it
  does, option A in §3.4 absorbs them, and option B would need to.
- That wildfire's mid-run wind cannot change other than by `changeWindOnDay`. Based on the
  wind control living only in the setup panel and `setupEnabled = !simulationStarted`.
- That flood's levee interaction works while running. The absence of gating was found by
  grep, not by running.
- That flood's GPU path breaks snapshot restore. Inferred from `restoreSnapshot` touching
  only `cells`. GPU float differences across hardware are general knowledge, not measured.
- Whether flood's rain, storm and water-level inputs and levees are URL keys.
- Whether flood's dependencies (three.js and others) call `Math.random` at render. Irrelevant
  today because flood's model uses none.
- Connected Bio's determinism after a full PRNG injection. Plausible from the discrete
  `date++` stepping, but untested, and `populations.js` agent iteration order was not audited.
- Per-file `Math.random` counts inside `populations.js` are from `grep -c`, not reviewed site
  by site.
- That the pinned Connected Bio and flood commits match the versions the curriculum embeds
  (`docs/sims/README.md` says this is unchecked).
- Bit-exactness of any simulation across browser engines.
