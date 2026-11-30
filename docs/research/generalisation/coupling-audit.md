# Coupling audit: where the simulation-agnostic seam falls

Date: 2026-11-30. Read-only audit. **This note does not govern.** The plans in
`docs/plans/` govern. The intended consumer is the first unit of the generalisation
plan (`docs/plans/…-004-…`, not yet written), as `docs/sims/README.md` says.

- Repo: `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`.
- Commit audited: `b55eb9d851b4470e359dbe8aa87c7c334cef5dce` (`git rev-parse HEAD`).
- The working tree was not clean when audited. Uncommitted edits sat in
  `scripts/upstream-sync.mjs`, `upstream.lock.json`,
  `docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md` and
  `docs/HANDOFF-2026-11-29.md`, and `docs/sims/` was untracked. Line numbers for
  `scripts/upstream-sync.mjs` are from the working tree. Every other line number is
  from HEAD, and HEAD and the working tree were identical for those files.
- Upstream clones read: `upstream/wildfire-model` (pin `10193cc`),
  `upstream/flooding-model` (pin `083868b`), `upstream/connected-bio-spaces` (pin
  `236cd95`). All three are git-ignored, so paths into them are not tracked in
  this repo. Both new pins were read as-is. Neither has been built.
- Method: a per-file keyword grep (wildfire terms, upstream event-name literals,
  test ids), then a read of every file with hits and of every file that looked
  generic but sat on a coupling path (imports of `runs.ts`, `causal.ts`,
  `pages.ts`). No test or build was run. Nothing outside this file was modified.

## 0. Summary

- **107 non-test source files were classified:** 77 in `apps/activity/src` and 30 in
  `packages/{contracts,sim-host,stage}/src`.
  - **GENERIC 50**
  - **FAMILY 4**
  - **MIXED 38**
  - **WILDFIRE 15**
- **"Family" is a smaller set than the brief assumed.** Flood shares wildfire's run
  lifecycle events, a 3D terrain view with a cell grid, and a bottom bar.
  - It does **not** share zones. Wildfire's experimental design is "two or three
    zones compared inside one run". That is wildfire-only, and it runs through
    facts, state, policy, inspector and contracts.
  - Flood's graph is one tab among five in a side container, not wildfire's
    single sliding panel.
  - Flood's camera uses drei `CameraControls`, not `OrbitControls`.
  - Flood has no `anchor-testids.ts` and no `hazbot` code at all.
  - So most code the brief would call FAMILY is MIXED here: the mechanism is shared
    and the constants are wildfire's.
- **The seam is the `Facts` type.** `packages/contracts/src/engine.ts:682-699`
  (`Facts`) and `:476-516` (`RunFacts`) bake zones, sparks, wind and burned acres
  into the one structure that state, policy, ladder, inspector and the external
  snapshot all read. Until `Facts` splits into a generic core plus a per-sim
  `setup`/`outcome`/`comparison` part, no consumer can be shared.
- **Connected Bio breaks three things flood keeps:** an event log, one 3D canvas,
  and DOM test ids. It also has a run only in one of its spaces. See §3.
- **The in-flight family branches don't collide with the proposed moves.** There are
  eleven `family*` branches (not eight; see §5.3). None changes a file under
  `apps/activity`, `packages/contracts`, `packages/sim-host`, `fixtures/`,
  `scripts/` or `tools/e2e`. They change `packages/stage/src/index.ts` and add
  files under `packages/stage` and `tools/`. No move proposed here touches
  `packages/stage`.

---

## 1. Classification, file by file

Classes:
- **G (GENERIC):** nothing simulation-specific.
- **F (FAMILY):** assumes a Concord geohazard sim with a LARA log stream, a 3D
  terrain cell grid, a chart panel and a bottom bar, but names no wildfire concept.
- **W (WILDFIRE):** names wildfire concepts, DOM ids or payload shapes throughout.
- **M (MIXED):** a generic or family mechanism with wildfire constants inside it.
  For an M or W file, the third column names what has to move out, and what a
  simulation-neutral interface would supply instead.

A G file can still *import* an M or W module. That is noted where it matters,
but the class describes the file's own content.

### 1.1 `apps/activity/src` (77 files: G 33, F 2, M 27, W 15)

#### actions/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `actions/dispatcher.ts` | G | Table-driven from `ACTION_SPECS`. Its only wildfire word is a comment, `:103` ("20-hour window"). | none |
| `actions/holds.ts` | G | Uses `PREDICATE_NEEDS` from contracts and has no literals of its own (grep finds none). | none (inherits the anchor table from contracts) |
| `actions/permissions.ts` | G | 27 lines, tier gate only. | none |
| `actions/predicates.ts` | M | `:11-33` maps `sim.sparkPlaced`→`SparkPlaced` and `sim.setupChanged`→`ZoneUpdated`/`WindUpdated`/`ZonesCountChanged`/`TerrainPanelClosed`. | The predicate matcher machinery stays. The adapter supplies a `predicates` table mapping event names to predicate names, plus the run-start and run-end tests. |
| `actions/validate.ts` | G | Table-driven from `REGION_NAMES` and `ANY_ANCHOR_IDS`. `:61` has an example string `{name:"burned"}` and `:86` says "Concord's ten anchors" (cosmetic). | none (message strings only) |

#### engine/external/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `engine/external/index.ts` | G | Re-exports only. | none |
| `engine/external/library.ts` | M | `:5` globs `../../../../../fixtures/engine/proposals/*.json`. | The proposal library path becomes per-sim. |
| `engine/external/propose.ts` | M | `:253-256`: the steering ban lifts when `facts.runs.some((r) => r.zonesDifferOn.length > 0)`. | The adapter supplies `steeringLifted(facts)`. |
| `engine/external/recorded.ts` | M | `:9-10` and `:77-81` map triggers to `SimulationStarted`, `SimulationEnded`, `SparkPlaced` and `ChartTabShown`. | The adapter supplies a trigger→event-name table. |
| `engine/external/rules.ts` | M | `:52` `ANSWER_TERMS` (drought, slope, wind, vegetation…) and `:54` `EFFECT_WORDS` (spreads, burns). The `STEERING` regex at `:50` is generic. | The adapter supplies the answer-term and effect-word lists. |
| `engine/external/schema-check.ts` | G | A JSON-Schema subset checker. | none |
| `engine/external/snapshot-schema.ts` | M | `:76` doc says "a2p3 is the drought page, a2p5 the terrain page". The schema mirrors the `Facts` type. | The page doc becomes per-sim, and the facts part of the schema becomes per-sim. |
| `engine/external/snapshot.schema.json` | W | Generated. Describes wildfire `Facts` (five wildfire hits: zones, sparks). | Regenerate per sim. |
| `engine/external/snapshot.ts` | G | Assembles the snapshot. It imports `inquiryOf` from `state/pages.ts` (`:37`). | none of its own |
| `engine/external/world.testkit.ts` | W | `:19-21` `MEDIUM_ZONE`, `DEFAULTS.sparks` and `FAIR.zones`. `:155-157` emits `SparkButtonClicked`. Test support, not `*.test.ts`. | Move it to the wildfire sim folder. |

#### engine/facts/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `engine/facts/coding.ts` | W | `:16-24` is a port of the researchers' `rules.py` (two zones, drought, `oneSparkPerZone`). | Move whole to the wildfire folder (it is ISLAND research coding of wildfire runs). |
| `engine/facts/compare.ts` | W | `:12-16` `zonesDifferOn`. `:10` imports `sameSparks` and `sameWindDirection`. | Move whole. The adapter supplies `compareWithinRun` and `compareRuns`. |
| `engine/facts/index.ts` | M | `:39-66` is a generic run fold built on `createRunTracker`. `:59-61` reads `SimulationEnded`. `:83` `zonesDifferOn`. `:115` `ZoneVariable`. | The fold stays. The adapter supplies `readSetup`, `readOutcome`, comparisons, run coding and the page target. |
| `engine/facts/outcome.ts` | W | `:11-18` reads `zones[].burnedAcres`, `burnPercentage`, `burnRates` and `maxBurnRate`. | Becomes the adapter's `readOutcome`. |
| `engine/facts/pages.ts` | W | `:33-63` lists the `a2p3`/`a2p5` start zones (Plains/Shrub/Mild Drought) and targets. | Becomes the adapter's `pages` table. |
| `engine/facts/replay.ts` | W | `:9-14` reads ISLAND replay rows with zone codes such as "Ps1" and spark counts. | Move whole. |
| `engine/facts/setup.ts` | W | `:15-17` `TERRAINS`, `VEGETATIONS`, `DROUGHTS`. `:68` `readSetup`. Also generic helpers `obj`/`arr`/`num` at `:6-9`. | `readSetup` becomes the adapter's. The `obj`/`arr`/`num` helpers move to a generic util first (9 importers rely on them). |
| `engine/facts/supports.ts` | G | `supportFacts` and `elicitationFacts` (`:5`, `:22`). | none |
| `engine/facts/thinking.ts` | M | `:17` imports `DROUGHTS` and `TERRAINS`. `:26-29` gives variable orderings and "spread = maxBurnRate". `:72-78` compares the zones of one run. | The bearing mechanism stays. The adapter supplies a variable order table, an outcome measure and a within-run comparison. |
| `engine/facts/view.ts` | M | `:75-140` is a generic panel show/hide fold keyed on `ChartTabShown`, `VegetationKeyShown`, `TerrainPanelButtonClicked`, `SpeedChanged` and others. | The adapter supplies a `panels` table (event name → panel id, show or hide) and a setup-dialog event table. |

#### engine/ (core, ladder, policy, replay)

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `engine/index.ts` | M | `:133-140` `RELEVANT_EVENTS` includes `SparkPlaced` and `ChartTabShown`. `:61-62` imports `policy/causal` and `policy/words` directly. `:443` has the status note "only the drought page (a2p3) and the terrain page (a2p5)". | The adapter supplies `relevantEvents`, the policy table, the words and the supported pages. |
| `engine/ladder/assist.ts` | M | `:66-70` treats `GraphDataRangeToggled` with `showAll === true` as a reveal. | The adapter's graph hook supplies its "range revealed" event. |
| `engine/ladder/budget.ts` | G | `:47-54`, numbers only. | none |
| `engine/ladder/episode.ts` | G | Its only "rung" is the ladder rung. No wildfire literals. | none |
| `engine/ladder/fade.ts` | G | 42 lines, generic. | none |
| `engine/ladder/index.ts` | G | Passes `series` through (`:197`). `:28`, `:125` use `createRunTracker` from `evidence/runs.ts`. | none of its own (depends on the run tracker) |
| `engine/ladder/ports.ts` | G | Port types only. | none |
| `engine/ladder/targets.ts` | M | `:90-91` `SETUP = terrain-button` and `BURNED = region burned`. `:104` `RUN_CHANGES`. `:110-` uses `ChartTabShown`, `right-panel-tab` and `TerrainPanelButtonClicked`. The `LadderTarget` interface at `:43-58` is generic. | The `LadderTarget` interface stays. The adapter supplies the `LADDER_TARGETS` table. |
| `engine/policy/causal.ts` | M (mostly W) | `:194-` `ROWS` (wildfire rows). `:60-75` `policySignals` tracks `SparkPlaced`. `:66` `RUN_BOUNDARIES` (family). `decide`/`candidates`/`explain`/`firedFromRecord` at `:437-476` and `:623` are generic. | The policy engine (`decide`, `explain`, keys) moves to generic. The adapter supplies `ROWS` and `policySignals`. |
| `engine/policy/words.ts` | W | `:68-80` "Explore what the fire does", "watch how the fire moves through each zone", and per-page `a2p3`. `CARD_WORDS` (`:46`) and `SENTENCE_MAX_LENGTH` (`:25`) are generic. | Move `WORDS` to the sim folder. Keep `CARD_WORDS`, `QuestionOption` and `SENTENCE_MAX_LENGTH` generic. |
| `engine/replay/aggregate.ts` | W | `:26` quotes row 2's wording "Find out what changes how a fire spreads". | Move whole (ISLAND wildfire replay). |
| `engine/replay/simulate.ts` | W | `:10-12` reads replay rows with zone codes and spark counts. | Move whole. |

#### engine/state/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `engine/state/claim.ts` | G | Its only zone mention is a comment, `:33`. | none |
| `engine/state/evidence.ts` | G | No hits. | none |
| `engine/state/index.ts` | G | Wires the parts. `:6` imports `inquiryOf` from `./pages`. | none of its own |
| `engine/state/merge.ts` | G | Uses noticing helpers (`:11`). | none |
| `engine/state/noticing.ts` | M | `:36-42` map `setup-button`→`TerrainPanelButtonClicked`, `burned-region` (not observable, "burned region"), and `vegetation-key`→`VegetationKeyShown`. | The adapter supplies a noticing table (target → events, or a not-observable reason). |
| `engine/state/pages.ts` | W | `:7-10` `INQUIRY_OF_PAGE = { a2p3, a2p5 }`. | Becomes the adapter's `pages[].inquiry`. |
| `engine/state/process.ts` | M | `:41` `changed-setup`→`TerrainPanelSettingsSaved`. `:115-118` the gap `sparks-missing` (`oneSparkPerZone`). | The adapter supplies a setup-saved event, plus sim-specific investigation gaps. |
| `engine/state/reasoning.ts` | M | `:36` reads `r.zonesDifferOn`. The dimension map comes from contracts `FRAME_VARIABLE_DIMENSION` (`:3`). | The adapter supplies "variables varied within a run" and the dimension table. |
| `engine/state/seqs.ts` | G | 21 lines. | none |

#### evidence/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `evidence/export.ts` | G | JSONL in and out. | none |
| `evidence/record.ts` | G | Append-only record. `:9`, `:105` use `createRunTracker` to emit `abandoned`. | none of its own |
| `evidence/runs.ts` | M | `:25-59` `createRunTracker` is FAMILY: it keys on `SimulationStarted`, `SimulationEnded{reason:"ByItself"}`, `SimulationRestarted` and `SimulationReloaded`, which flood logs identically. `:71-115` `buildRun` and `:136-160` `runsToJson` read `zones[].vegetation/terrainType/droughtLevel`, `wind`, `sparks` and `burned`. | The adapter supplies `runLifecycle` (the tracker) and `runRecord` (setup and outcome copy). |
| `evidence/store.ts` | G | localStorage prefix only. | none |
| `evidence/upgrade.ts` | G | Upgrades entry shapes. | none |

#### features/

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `features/actions.ts` | M | `:36` `EXTRA_BAR_CONTROLS = ["vegetation-key-switch"]`. `:164` and `:174` list the bar controls (`terrain-button`, `spark-button`, `fireline-button`, `helitack-button`). `:203-259` geometry of `right-panel` and `right-panel-tab` (a panel that slides in by its own width). `:41` `zoneOf`. `:180-187` reach ratios measured at 1440×900. | The adapter supplies `layout`: bar control ids, a graph panel and tab ids with a slide model, and series→line index. The reach ratios are rig-specific, not sim-specific. |
| `features/engine.ts` | G | Card UI. Imports `CARD_WORDS` (generic) and the engine. | none of its own |
| `features/hazbot.ts` | G | `:4`, `:26` mention "off the terrain" in comments only. | none |
| `features/inspector/dom.ts` | G | No hits. | none |
| `features/inspector/model.ts` | M | `:207-247` formats a run row from `zones`, `sparks`, `wind` and `burnedAcres`, and `:235` "not one spark per zone". `:25` imports `policy/causal`. | The adapter supplies `describeRun(runFacts)` and the policy. |
| `features/inspector/mount.ts` | G | Drawer chrome. `:31` names the `engine=causal` switch. | none |
| `features/inspector/style.ts` | G | CSS. ("fired" here is a row status.) | none |
| `features/inspector/views.ts` | M | `:171-176` run card labels ("sparks, wind", "zones differ on", "burned"). `:207-210` gap texts naming zones and sparks. | The adapter supplies run card fields and gap texts. |
| `features/script.ts` | M | Imports `../scripts/fixture-cross.hazbot?raw` (the M1 script). | The script library becomes per-sim. |
| `features/thinking.ts` | M | `:46-56` frame labels ("drought", "the spark's position", "the fire's spread"). `:175-190` `setupDifference` over zones (`droughtLevel`, `terrainType`). | The adapter supplies `frameLabels` and `describeSetupDifference`. |

#### main, realisers, rungs, scripts, sources, surface

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `main.ts` | M | `:7` `import { RUNGS, rungQuery } from "./rungs/rungs"`. `:28` `rungQuery(RUNGS[0]!)`. `:64` `RUNGS[0]!.id`. This is the composition root and the place to choose an adapter. | Takes `adapter.pages[0]` instead. |
| `realisers/graph.ts` | M | A FAMILY mechanism (open/close, range, highlight through `SimGraphPort`). `:65` and `:105` pend echoes `ChartTabShown`, `ChartTabHidden` and `GraphDataRangeToggled`. `:89` announces "zone 1/2/3 line". | The adapter's graph hook supplies its echo event names and a series label. |
| `realisers/highlight.ts` | M | `:42-51` `PASSIVE_EVENTS` (`SimulationEnded`, `HazbotCoachMarkHiddenByRun`, …). `:56-69` `describeRegion` (burned area, fire, zone, spark, town). `:20-26` the colour choice is justified against burnt ground. | The adapter supplies passive events, region labels and a highlight colour. |
| `realisers/index.ts` | G | Registry. | none |
| `realisers/restore-view.ts` | G | 7 lines. | none |
| `realisers/types.ts` | F | `:91-175` ports for cell highlight, camera pose (`framePose(bounds: CellBounds)`) and graph (`spec(series, stretch)`). These are geohazard-shaped but name no wildfire concept. They do use `GraphSeries` from contracts. | The `GraphSeries` type becomes per-sim. |
| `realisers/view.ts` | F | Frames the camera on a region's cell bounds. | none (needs a camera and cell grid) |
| `rungs/rungs.json` | W | Eleven wildfire pages, for example `:7` "Not all wildfires behave the same way", `preset: plainsTwoZone`, `helitackAvailable`. | Move to the sim folder. |
| `rungs/rungs.ts` | M | `:2` `import data from "./rungs.json"`. `rungQuery` and `rungById` are generic. | Takes the table from the adapter. |
| `scripts/fixture-cross.hazbot` | W | "wait for sim.runEnded", "moveTo region:burned", "highlight burned tint". | Move to the sim folder. |
| `sim-frame.ts` | M | `:8-10` `RUNG1_PARAMS = "preset=plainsTwoZone&helitackAvailable=false…"`. `:12` `SIM_TITLE = "Wildfire simulation"`. `simUrl` (`/sim/index.html`) assumes one built sim. | The adapter supplies a title, default params and a build path. |
| `sources/script/language.ts` | G | Table-driven from contracts (`:35-39`). The example comments at `:21-22` show `graph:zone1:steepest` and `burned, zone:1`. | none (inherits the tables) |
| `sources/script/runner.ts` | G | Imports predicates and holds. | none |
| `sources/script/schema.json` | W | Generated by `buildScriptSchema()` (`language.ts:389`). Embeds the wildfire anchor, region and series enums (`:64-80`). | Regenerate per sim. |
| `surface.ts` | G | Its only terrain mention is a comment, `:16`. | none |
| `vite-env.d.ts` | G | 1 line. | none |

### 1.2 `packages/contracts/src` (7 files: G 2, M 5)

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `actions.ts` | M | Tiers, sources, action union and `ACTION_SPECS` are generic. Wildfire parts:<br>• `:19-30` `ANCHOR_IDS`, "Concord's ten anchor test ids, verbatim from wildfire-model/src/hazbot/wildfire/anchor-testids.ts", including `fireline-button` and `helitack-button`<br>• `:40` `EXTRA_ANCHOR_IDS` (`vegetation-key-switch`)<br>• `:63` `REGION_NAMES = ["burned","burning","zone","spark","town"]`<br>• `:73` `GRAPH_SERIES = ["zone1","zone2","zone3"]`<br>• `:102-109` `PREDICATE_NAMES` (`sim.sparkPlaced`)<br>• `:115-122` `PREDICATE_NEEDS` | See §2 |
| `bridge.ts` | M | Rect, camera and projection types are generic. Wildfire parts:<br>• `:58-69` `CellStateSnapshot` has `fireState`, `zoneIndex`, `sparks`, `towns`<br>• `:98-104` `GraphPoint.acres` ("thousands of acres")<br>• `:106-108` `GraphLine.zone`<br>• `:124-128` `GraphHighlightSpec {zone, fromHour, toHour}` | See §2 |
| `engine.ts` | M | Actors, assistance, `LADDER_RUNGS`, intents, budget, timing, thinking boxes and elicitation are generic. Wildfire parts:<br>• `:111-127` `ENGINE_TARGET_IDS` (`setup-button`, `burned-region`)<br>• `:173` `GRAPH_WORTH_SHOWING_ACRES = 6_000`<br>• `:242-253` `FRAME_VARIABLES`, `FRAME_OUTCOMES`<br>• `:331` `ZONE_VARIABLES`<br>• `:344-362` the researchers' run codes and `SparkPosition`<br>• `:378-475` zone, spark, wind and outcome facts<br>• `:476-516` `RunFacts.zonesDifferOn`<br>• `:585-614` `ViewFacts.vegetationKey`, `setup`, `speed`<br>• `:799` gap `sparks-missing`<br>• `:846-860` `FRAME_VARIABLE_DIMENSION`<br>• `:1011` `NOTICING_TARGET_IDS` adds `vegetation-key` | See §2 |
| `evidence.ts` | M | Entry kinds are generic. `:255-275` `RunRecord.setup.zones/wind/sparks` and `burned`. | See §2 |
| `index.ts` | G | Re-exports. | none |
| `rung.ts` | M | The `Rung` interface is Concord-page-generic. `:18` `RUNG_COUNT = 11` and `:15` `ruleSet` ("Concord's rule-set", which exists only in wildfire's hazbot engine) are wildfire's. | See §2 |
| `shield.ts` | G | Uses the `AnchorId` type only. | none |

### 1.3 `packages/sim-host/src` (14 files: G 6, F 2, M 6)

| File | Class | Evidence | To move out / interface supplies |
|---|---|---|---|
| `bridge/anchors.ts` | G | `:9-17` looks up `data-testid`. | none (but Connected Bio has no test ids; see §3) |
| `bridge/blocking.ts` | G | `inert` by test id. | none |
| `bridge/camera.ts` | M | `:22-23` `UPSTREAM_MIN_DISTANCE = 0.8` and `UPSTREAM_MAX_DISTANCE = 5`. `:5-7` assumes OrbitControls limits (polar 0..0.4π, azimuth ±45°). `reach-in.ts:69-78` `LiveControls` is the OrbitControls shape (`target`, `update()`). Flood uses drei `CameraControls` (`upstream/flooding-model/src/components/view-3d/view-3d.tsx:5`, `:37-38` `controls.setTarget`/`setPosition`). | The adapter supplies camera limits and a controls shim through its patch. |
| `bridge/graph.ts` | M | Checks patch 0003's data: `:53-62` `zone`, `hour` and `acres` fields; `:76-77` `zone` spec; `:238` `drawnSeries(snapshot, zone)`. `steepestStretch` and `pointOnGraph` are generic geometry. | The adapter's graph hook supplies the series key and value field names. |
| `bridge/highlight.ts` | F | Patch 0002's `hazbotHighlight.set(cells, rgba)`. Cell-grid-generic. | none (needs a per-sim patch) |
| `bridge/index.ts` | M | `:66-69` the comment and API "Fire state, zone and elevation of every cell; sparks and towns". `:220` re-exports `FIRE_STATE`. `:109-125` graph API with "Show All Data". | The cell-state and graph members become adapter-typed. |
| `bridge/pointer.ts` | G | No hits. | none |
| `bridge/projection.ts` | F | `:1-20` cell→world→pixel using `gridWidth`, `planeWidth`, `ftToViewUnit` and elevation. Flood cells also have elevation (`upstream/flooding-model/src/models/cell.ts:55`). | none (FAMILY) |
| `bridge/reach-in.ts` | M | Generic: `frameRect`, `query(testId)`, `canvasRect`.<br>Wildfire:<br>• `:51-54` `SimStatus.simulationEnded`, `cellsStateFlag` (flood has `cellsSimulationStateFlag`, `upstream/flooding-model/src/models/simulation.ts:91`, and no public `simulationEnded`)<br>• `:310-329` `readCellState` reads `cell.fireState`, `cell.zoneIdx`, `m.sparks`, `m.towns`<br>• `:157` `GRAPH_RANGE_LABELS {"Show All Data", "Show Recent Data"}`<br>• `:167` selector `[data-testid="right-panel"] #line-chart-controls`<br>• `:366` `right-panel-tab`<br>Family: `:358-361` patch globals `hazbotCamera`, `hazbotCameraControls`, `hazbotHighlight`, `hazbotGraph`. | The adapter supplies `readCellState`, status flag names, graph DOM selectors and range labels. |
| `bridge/regions.ts` | M | `:6-9` `FIRE_STATE = {Unburnt:0, Burning:1, Burnt:2}` copied from `upstream/wildfire-model/src/models/cell.ts:4-8`. `:69` region names `"burned" \| "burning"`. The connected-components algorithm (`:66-`) is generic. | The adapter supplies region definitions (name → cell predicate). |
| `index.ts` | G | 3 lines. | none |
| `lara/host.ts` | G | The LARA/iframe-phone endpoint. No sim terms (its hits are all `window`). | none |
| `lara/iframe-phone.d.ts` | G | Types. | none |
| `lara/messages.ts` | M | `:92` `interactive: { id: "hazbot-sim", name: "Wildfire" }`. | The adapter supplies the interactive name. |

### 1.4 `packages/stage/src` (9 files: G 9)

All nine files are GENERIC: `character.ts`, `cursor.ts`, `emotes.ts`, `index.ts`,
`props.ts`, `rig-contract.ts`, `speech.ts`, `stage.ts`, `timeline.ts`. Every
keyword hit is the substring "wind" in `window` (for example `stage.ts:101`,
`speech.ts:172`) or a `data-testid` on Hazbot's own elements (`speech.ts:55`, `:94`).
`rig-contract.ts` was read by grep only, never edited.

### 1.5 Groups

| Group | Class | Evidence | Note |
|---|---|---|---|
| `scripts/build-sim.mjs` | M | `:12` `cloneDir = … 'upstream','wildfire-model'`. `:13` one `outDir` (`apps/activity/public/sim`). | Needs a key argument and `public/sim/<key>/`. |
| `scripts/upstream-sync.mjs` | G | `:13` `DEFAULT_SIM = 'wildfire-model'`. `:124` already takes a lock-entry argument (working-tree version). | Default only. |
| `scripts/check-no-notify.mjs`, `scripts/index.js`, `scripts/*.test.mjs` | G | Host-name and remote guards. | — |
| `tools/e2e/fixtures.ts`, `tools/e2e/network-guard.ts` | G | Network guard, `CHROME_USE`. | Imported by 16 specs as `../../../tools/e2e/fixtures` and by `packages/stage/e2e` as `../../tools/e2e/fixtures`. |
| `fixtures/log-stream-rung1.jsonl` | W | Line 4 `SparkPlaced`, line 5 `SimulationStarted {preset: plainsTwoZone, …}`. | A captured wildfire stream. |
| `fixtures/evidence-two-runs.jsonl`, `.runs.json` | W | `SparkButtonClicked` at seq 3. The run record has zones. | — |
| `fixtures/grid-burnt-block.json` | W | `fireState` grid. | Used by `regions.test.ts`. |
| `fixtures/skeleton-results.json` | W | `"pin": "wildfire-model@10193cc + patches 0001, 0002"`. | — |
| `fixtures/engine/*.jsonl`, `*.facts.json`, `*.state.json`, `proposals/*.json` | W | Generated from wildfire payloads (`generate.ts:32-37` `RUNG_1 = "a2p3"`, `DEFAULT_ZONE`). | — |
| `fixtures/engine/generate.ts`, `load.ts` | W | `generate.ts:19-20` and `load.ts:6-8` import `../../apps/activity/src/evidence/record`, `store`, `export`, `engine/facts/index` and `engine/state/index`. | A **reverse import** from fixtures into the app. Any move of those app files breaks it. |
| `apps/activity/index.html` | M | `:6` `<title>Wildfire</title>`. Layout CSS is generic. | — |
| `apps/activity/{vite,vitest,playwright}.config.ts`, `package.json`, `tsconfig.json` | G | Port 5173, `e2e/` test dir, `src/**/*.test.ts`. | — |
| `apps/activity/public/sim/` | W | The built wildfire bundle (hashed assets). | One sim per build. |
| `apps/activity/e2e/hazbot-on-surface.spec.ts` | W (light) | `:12` waits for `[data-testid="start-button"]` inside the sim. Flood has `start-stop-button` (`upstream/flooding-model/src/geohazard-components/bottom-bar/playback-controls.tsx:64`). | Otherwise generic. |
| `apps/activity/e2e/thinking.spec.ts` | W (light) | `:85` uses the frame "drought / spread / increase". | — |
| The other 11 specs (`engine-smoke`, `geometry`, `graph-probe`, `graph`, `highlight-burn`, `inspector`, `m1`, `m2`, `sim-boots`, `upstream-contract`, `view`) | W | For example `graph.spec.ts:5-6` "zone 2's drought set higher… one spark per zone", `sim-boots.spec.ts:36` expects `preset=plainsTwoZone`, and `upstream-contract.spec.ts:8` cites `anchor-testids.ts`. | — |

---

## 2. Question 1: the smallest simulation adapter interface

This is the minimum the GENERIC files need from a simulation, gathered from every
M and W row above. Functions cannot live in `packages/contracts` (§3 explains why),
so the interface is a type in contracts and an implementation per sim in
`apps/activity/src/sims/<key>/adapter.ts`. Each member lists where its current
wildfire values live.

| # | Member | What it supplies | Comes from today |
|---|---|---|---|
| 1 | `key`, `title`, `interactiveName` | Lock key, iframe title, LARA interactive name | `sim-frame.ts:12`, `lara/messages.ts:92`, `index.html:6`, `build-sim.mjs:12` |
| 2 | `pages` | Per page: id, URL params, title, inquiry type, target variable, starting state, target values, rule-set id | `rungs/rungs.json`, `contracts/rung.ts:18`, `sim-frame.ts:8-10`, `engine/facts/pages.ts:33-63`, `engine/state/pages.ts:7-10` |
| 3 | `runLifecycle` | `observe(name, data, seq) → RunTransition` (started / completed / abandoned / none), plus `relevantEvents`, `runBoundaries`, `passiveEvents` | `evidence/runs.ts:25-59`, `engine/index.ts:133-140`, `policy/causal.ts:66`, `ladder/targets.ts:104`, `realisers/highlight.ts:42-51` |
| 4 | `predicates` | Implementations for each `PREDICATE_NAMES` entry, plus `PREDICATE_NEEDS` | `actions/predicates.ts:11-33`, `contracts/actions.ts:102-122` |
| 5 | `runData` | `readSetup(startData)`, `readOutcome(endData)`, `runRecord(start, end)`, `compareWithinRun(setup)`, `compareRuns(prev, cur)`, `fairTest(setup, target)`, `codeRuns` (optional; research coding) | `facts/setup.ts:68`, `facts/outcome.ts:7`, `evidence/runs.ts:71-115`, `facts/compare.ts:16-100`, `facts/coding.ts` |
| 6 | `vocabulary` (tables) | Frame variables, outcomes, labels, value order, dimension map, answer and effect words, steering-lift test, run and gap descriptions | `contracts/engine.ts:242-253`, `:846-860`, `features/thinking.ts:46-56`, `:175-190`, `facts/thinking.ts:26-29`, `external/rules.ts:52-54`, `external/propose.ts:253-256`, `inspector/model.ts:207-247`, `inspector/views.ts:171-210` |
| 7 | `observables` | Panel fold (event → panel show/hide), setup dialog events, noticing table, setup-saved event | `facts/view.ts:75-140`, `state/noticing.ts:36-42`, `state/process.ts:41` |
| 8 | `anchors` and `layout` | Anchor ids (closed list), extra anchors, bottom-bar controls, graph panel and tab ids with a slide model | `contracts/actions.ts:19-40`, `features/actions.ts:36`, `:164`, `:174`, `:203-259` |
| 9 | `regions` | Region names, plus a cell-state reader and a cell predicate per region | `contracts/actions.ts:63`, `contracts/bridge.ts:58-69`, `sim-host/bridge/regions.ts:6-9`, `:69`, `reach-in.ts:310-329`, `realisers/highlight.ts:56-69` |
| 10 | `graph` hook | Series ids, value field names and units, echo event names (shown, hidden, range), range labels and DOM selectors, "worth showing" threshold, "range revealed" test | `contracts/actions.ts:73`, `contracts/bridge.ts:98-128`, `reach-in.ts:88-94`, `:157-167`, `:366`, `realisers/graph.ts:65`, `:89`, `:105`, `contracts/engine.ts:173`, `ladder/assist.ts:66-70` |
| 11 | `highlight` hook | Patch global name, and a colour that reads on this sim's map | `reach-in.ts:360`, `realisers/highlight.ts:20-26` |
| 12 | `camera` | Patch globals, a controls shape or shim, limits | `reach-in.ts:69-78`, `:358-359`, `camera.ts:5-7`, `:22-23` |
| 13 | `targets`, `policy`, `words` | `LADDER_TARGETS`, `ENGINE_TARGET_IDS`, policy `ROWS`, `policySignals`, `WORDS`, recorded-proposal triggers and library, authored scripts | `ladder/targets.ts:61-`, `contracts/engine.ts:111-127`, `policy/causal.ts:60-75`, `:194-`, `policy/words.ts:58-`, `external/recorded.ts:77-81`, `external/library.ts:5`, `features/script.ts` + `scripts/fixture-cross.hazbot` |

Members 9 to 12 are optional capabilities. A sim without a 3D cell grid (Connected
Bio) would supply `null`, and the dispatcher would refuse the `region`, `view` and
`highlight` actions with a stated reason. It already refuses when a port is not
wired (`realisers/highlight.ts:53-54` `NO_HIGHLIGHT`, `NO_REGIONS`).

The core `Facts` type has to split so that member 5 can be typed. Generic core:
- `rung`, `runs[].{run, startedSeq, endedSeq, graphAfter}`;
- `abandoned`, `inProgress`;
- `view.graph`;
- `supports`, `elicitations`, `thinking`.

Per-sim part:
- `runs[].setup`, `runs[].outcome`;
- the comparisons (`zonesDifferOn`, `fairTest`, `differsFromPreviousOn`, `level2`);
- `codes`, `coverage`;
- the rest of `view`.

Today those fields are all in `contracts/engine.ts:476-699`.

## 3. Question 2: the wildfire parts of `packages/contracts`, and what "no functions" implies

The wildfire-specific contracts content is listed exhaustively in the
`actions.ts`, `bridge.ts`, `engine.ts`, `evidence.ts` and `rung.ts` rows of §1.2.
In short:
- **Closed vocabularies with wildfire values:** `ANCHOR_IDS`, `EXTRA_ANCHOR_IDS`,
  `REGION_NAMES`, `GRAPH_SERIES`, `PREDICATE_NAMES`/`PREDICATE_NEEDS`,
  `ENGINE_TARGET_IDS`, `NOTICING_TARGET_IDS`, `FRAME_VARIABLES`, `FRAME_OUTCOMES`,
  `ZONE_VARIABLES`, `FRAME_VARIABLE_DIMENSION`, `INVESTIGATION_GAPS`,
  `RUNG_COUNT`, `GRAPH_WORTH_SHOWING_ACRES`.
- **Wildfire payload shapes:** `CellStateSnapshot`, `GraphPoint`, `GraphLine`,
  `GraphHighlightSpec`, `RunRecord`, `ZoneSetupFacts`, `SparkFacts`, `WindFacts`,
  `RunSetupFacts`, `ZoneOutcomeFacts`, `RunOutcomeFacts`, `RunFacts`,
  `ViewFacts`, `Level2Letter`/`Level2Marker`/`StreakKind`, `SparkPosition`.

Two tests enforce the rule:
- `contracts.test.ts:154-157` forbids any exported runtime function.
- `contracts.test.ts:160-168` forbids `export function|class` and exported arrow
  constants in every source file.
- `engine.test.ts:43-47` is stricter for `engine.ts` alone: it forbids the text
  `=>\s*[{(]` anywhere in the file.

What that implies for per-sim tables:

1. **Per-sim data tables can live in contracts.** Pages, anchors, frame variables
   and region names are all `as const` arrays and objects, for example a new
   `packages/contracts/src/sims/wildfire-model.ts`. The test at
   `contracts.test.ts:162` reads only `readdirSync(dir)`, not subdirectories. So a
   `sims/` subfolder would **escape** the no-function check unless the test is
   extended to recurse. Whoever adds the folder must extend that test in the same
   change.
2. **Every per-sim behaviour must live outside contracts.** That covers
   `readSetup`, `readOutcome`, the run tracker, predicates, region predicates,
   policy rows (their `when` conditions are functions) and target `shows()`
   tests. The adapter can be *declared* in contracts as an interface with method
   signatures (`observe(name: string, data: unknown, seq: number): RunTransition;`),
   which the regexes allow. The one exception is `engine.ts`: a method whose
   return type is an object literal written with `=>` would trip
   `engine.test.ts:46`. Put the adapter interface in its own file, not in `engine.ts`.
3. **The derived union types are the real problem.** `AnchorId`, `RegionName`,
   `GraphSeries`, `FrameVariable`, `EngineTargetId` and `PredicateName` are each
   `(typeof TABLE)[number]` over one wildfire table. The `Action` union, the
   validator, `ACTION_SPECS` params (`actions.ts:291-317`) and the generated
   `schema.json` close over them. There are three options. Choosing one is a
   design decision for the plan, not for this audit:
   - **(a) Union across sims.** Each type is the union of every sim's table, so
     the per-sim closure is checked at runtime by the validator against the
     active adapter.
   - **(b) Generic parameter.** A type parameter `Action<V extends SimVocabulary>`
     threads through the dispatcher, the ladder and the policy.
   - **(c) Branded string at the boundary.** The type becomes a branded `string`,
     validated only against the active sim's table.

   Option (a) changes the least code. It weakens static checking: a wildfire
   anchor would typecheck in flood code.
4. **Count assertions pin wildfire.**
   - `contracts.test.ts:84-87`: `ANCHOR_IDS` length 10, `EXTRA_ANCHOR_IDS`
     exactly three.
   - `contracts.test.ts:51`: series `zone1..3`.
   - `engine.test.ts:154`, `:173-174`: the target list and frame lists.

   Splitting the tables means rewriting these assertions per sim.

## 4. Question 3: what Connected Bio breaks that flood does not

| Assumption | Flood (`upstream/flooding-model`) | Connected Bio (`upstream/connected-bio-spaces`) |
|---|---|---|
| A LARA log stream | **Kept.** `LOGGED-EVENTS.md` lists the same lifecycle events. Code: `src/log.ts` | **Broken.** No `lara-interactive-api` dependency, and no `log` call anywhere in `src`. The only iframe-phone traffic is `initInteractive`, `getInteractiveState`/`interactiveState` and `supportedFeatures` (`src/index.tsx:117-140`). The LARA host would receive nothing. The evidence record would have no `student-event` entries, so facts, state and policy would all be empty. |
| A run with start and natural end | **Kept**, and the shape is identical: `SimulationStarted`, `SimulationEnded {reason: "ByItself" \| …, outcome}`, `SimulationRestarted`, `SimulationReloaded` (`LOGGED-EVENTS.md`, Simulation Lifecycle table). `createRunTracker` would work unchanged. The outcome differs: `floodAreaAcres`, gauge readings and cross-sections instead of zones. | **Partly broken.** Only the populations space has play, pause and reset (`src/models/spaces/populations/populations.ts:45-106`, `isPlaying`, `play()`, `pause()`, `reset()`). No "ended by itself" was found, and there is no outcome payload. The four spaces (`src/models/ui.ts:3`: populations, breeding, organism, dna) have no run at all. |
| One 3D view with a cell grid | **Kept.** `src/components/view-3d/` (terrain, water) and `Cell.elevation` (`src/models/cell.ts:55`). But: (1) drei `CameraControls`, not `OrbitControls` (`view-3d.tsx:5`); (2) the state flag is `cellsSimulationStateFlag` (`src/models/simulation.ts:91`); (3) cells carry `waterDepth`, not `fireState` (`cell.ts:28`). | **Broken.** `populations.js` draws on a 2D canvas (one `getContext` call and no `THREE` in `node_modules/populations.js/dist/populations.js`). The organism space uses GIFs (`src/components/spaces/organisms/organism-view.tsx:7`). There is no cell grid, no camera and no elevation, so `projection.ts`, `camera.ts`, `highlight.ts` and `regions.ts` don't apply. |
| One graph | **Changed.** The graph is one tab of `maps`/`graph`/`gauge1-3` in a side container (`src/components/side-container.tsx:43`, `:55-85`). There are two graph kinds (`flood-area-graph.tsx`, `gauge-reading-graph.tsx`). Tab switching logs `SidePanelTabChanged {value}`, not `ChartTabShown`. | **Changed more.** The two-up display has a left panel and a right panel with chart buttons (`src/components/spaces/populations-space.tsx:53-65`, `src/components/two-up-display.tsx:17-28`). There are four chart components in `src/components/charts/`. |
| DOM test ids for anchors | **Partly.** There is no `anchor-testids.ts` and no `hazbot` code in `src`. Some test ids exist: `start-stop-button`, `restart-button`, `reload-button` (`src/geohazard-components/bottom-bar/playback-controls.tsx:37-64`), and `rain-intensity`, `starting-water-level`, `rain-duration-select` (`src/components/bottom-bar.tsx:105-136`). | **Broken.** `grep -rn 'data-test' src` (excluding tests) returns 0 matches. Anchors would need class or structure selectors, which upstream does not keep stable. |
| A live model object on `window` | **Kept.** `(window as any).sim = simulation` and `.stores` (`src/models/stores.ts:24-32`). | **Broken.** Only `window.saveState` exists (`src/index.tsx:85`), and only for console inspection. The MST store is not exposed. |
| Same stack | React and MobX with `@react-three` | React 16, MobX 5, mobx-state-tree 3 and chart.js 2 (`package.json`). The app is wrapped in `scaleToFit` (`src/index.tsx:105`), which scales the DOM, so anchor rectangles would need the scale applied. |

**Both new sims need patches, and patches are a bail-out under the current
boundaries.** Hazbot needs patches 0001 to 0003 for camera, highlight and graph in
wildfire (`docs/HANDOFF-2026-11-29.md` §4, `INVENTORY.md:108-117`). Flood would
need equivalent patches. Connected Bio would need at least an event-emitting patch
before any engine input exists. The boundary reads "No new upstream changes … A
fourth patch is a bail-out" (`docs/HANDOFF-2026-11-29.md:118`). `docs/sims/README.md:29`
says a patch "must be named in the governing plan before it is written (amendment
62)". So generalising beyond wildfire's observation needs an owner ruling on
per-sim patches.

## 5. Question 4: which tests and fixtures pin wildfire, and what survives a move

### 5.1 Unit tests that pin wildfire values

The figure in brackets is the count of wildfire-term lines (drought, spark, zone,
burn, `a2p*`, `terrain-button`, `right-panel`, `ChartTab`).

Heavy (more than 20):
- `actions/dispatcher.test.ts` (75), `holds.test.ts` (23), `predicates.test.ts` (25), `validate.test.ts` (24)
- `engine/facts/coding` (29), `edges` (52), `fixtures` (21), `parts` (25), `setup` (66)
- `engine/index.test.ts` (68), `ladder/ladder.test.ts` (66), `policy/causal.test.ts` (67)
- `state/state.test.ts` (51), `evidence/record.test.ts` (73)
- `features/inspector/model.test.ts` (21), `features/thinking.test.ts` (23)
- `sources/script/language.test.ts` (51)
- `sim-host/bridge/regions.test.ts` (72), `plain-data.test.ts` (29)

Medium (5 to 19):
- `external/propose` (15), `recorded` (10), `snapshot` (10)
- `facts/parity` (6), `facts/replay` (14), `ladder/targets` (11)
- `policy/words` (6), `state/no-score` (9)
- `realisers/graph` (19), `realisers/highlight` (20)
- `evidence/runs` (5), `runner` (5)
- `contracts/contracts` (8), `contracts/engine` (6)
- `sim-host/graph` (18), `lara/host` (8)

No wildfire terms:
- `actions/import-graph.test.ts`, `policy/explain.test.ts`, `state/fixtures.test.ts`
- `stage/*.test.ts` (all five)
- `sim-host/pointer.test.ts`, `projection.test.ts`
- `scripts/upstream-sync.test.mjs`

### 5.2 What breaks on a pure file move (no logic change)

A move breaks a test when the test or something it imports uses a relative path
that crosses the moved boundary:

- **Fixture paths by relative depth.** These would break if either the test or
  `fixtures/` moved:
  - About 18 unit tests import `../../../../../fixtures/engine/generate` or
    `load`, or read `../../../../../fixtures/engine/`. Examples:
    `facts/fixtures.test.ts`, `state/state.test.ts`, `policy/causal.test.ts`,
    `inspector/model.test.ts`, `external/snapshot.test.ts`.
  - `engine/index.test.ts` uses `../../../../fixtures/engine/generate`.
  - `predicates.test.ts` uses `../../../../fixtures/log-stream-rung1.jsonl`.
  - `regions.test.ts` uses `../../../../fixtures/grid-burnt-block.json`.
  - `evidence/runs.test.ts:8` uses `new URL("../../../../fixtures/", …)` for
    `evidence-two-runs.*`.
  - `e2e/inspector.spec.ts` uses `../../../fixtures/engine/fair-test-drought.jsonl`.
  - `external/library.ts` (non-test) globs `../../../../../fixtures/engine/proposals/*.json`.
- **Reverse imports from fixtures into the app.** These break if
  `evidence/record.ts`, `evidence/store.ts`, `evidence/export.ts`,
  `engine/facts/index.ts` or `engine/state/index.ts` moves:
  - `fixtures/engine/generate.ts:19-20`
  - `fixtures/engine/load.ts:6-8`
- **`actions/import-graph.test.ts` hard-codes source paths:**
  - `:16` `ALLOWED = "actions/dispatcher.ts"`
  - `:194` `FACTS_DIR = "engine/facts/"`
  - `:259-260` expects `engine/facts/index.ts` and `engine/facts/coding.ts` in the closure
  - `:305` `STATE_DIR = "engine/state/"`
  - `:350` expects `engine/state/{index,process,reasoning,claim,noticing,evidence,merge,pages,seqs}.ts`

  Moving `facts/coding.ts` or `state/pages.ts` out of those folders fails this
  test by design. Its purity rule (no realisers, features, bridge or DOM) must
  then be extended to cover `sims/<key>/`, or the purity guarantee for the moved
  folds is silently lost.
- **`e2e/*.spec.ts` import `../../../tools/e2e/fixtures`** (16 sites). Moving
  `tools/e2e` breaks them, and also `packages/stage/e2e` (`../../tools/e2e/fixtures`).
- **The generated schema `sources/script/schema.json`** is compared byte for byte
  with `buildScriptSchema()` (`language.test.ts:308`). It survives a move but not
  a table split.

These survive a pure move unchanged, as long as each test moves beside its source
in the same relative arrangement:
- all `packages/stage` tests;
- `sim-host` `pointer`, `projection`, `graph`, `plain-data` and `lara/host`
  (sibling imports only);
- `permissions`, `dispatcher`, `holds`, `validate`, `runner`;
- `ladder/targets.test.ts`; `ladder/ladder.test.ts` only if `engine/` and
  `evidence/` keep their relative depth, because it imports
  `../../evidence/record` and `../../evidence/store`;
- `realisers/*.test.ts`;
- `evidence/record.test.ts` (sibling imports only). `evidence/runs.test.ts`
  survives only if `fixtures/` stays put (see above);
- `facts/coding.test.ts`, `facts/parity.test.ts`, `facts/replay.test.ts`.
  These have sibling imports only, checked from their import lines, not by
  running them. `parity.test.ts` reads its data from `HAZBOT_ISLAND_REPLAY`
  (`:25`) and is skipped without it.
- `rungs.test.ts`;
- `scripts/*.test.mjs`.

Survival under a *logic* split (for example extracting `ROWS` from
`causal.ts`) is a different matter. Every heavy test in §5.1 would need edits.

### 5.3 E2E

All 13 specs drive the real wildfire build. Two are only lightly coupled
(`hazbot-on-surface`, `thinking`; §1.5). None would run against flood or
Connected Bio unchanged.

## 6. Question 5: target layout and ordered moves

### 6.1 Proposed layout

This follows the rule in `docs/sims/README.md:10-11`: anything that belongs to one
sim lives under a folder named by its `upstream.lock.json` key.

```
packages/contracts/src/
  actions.ts, engine.ts, evidence.ts, bridge.ts, rung.ts, shield.ts   generic types + generic tables
  sim.ts                      SimAdapter interface (method signatures only; NOT in engine.ts)
  sims/wildfire-model.ts      wildfire tables: anchors, regions, series, frame vocab, targets, gaps
                              (requires contracts.test.ts:162 to recurse into sims/)
packages/sim-host/src/
  bridge/                     reach-in core (frame, query, canvas, patch globals), anchors, blocking,
                              pointer, projection, highlight, camera math, graph geometry
  sims/wildfire-model/        cell-state reader, FIRE_STATE + region predicates, graph-hook field
                              mapping and DOM selectors, OrbitControls limits
apps/activity/src/
  actions/ evidence/ engine/{ladder,state,policy-engine,external} features/ realisers/ sources/   generic
  sims/wildfire-model/
    adapter.ts                implements SimAdapter
    pages/rungs.json, pages.ts (facts PAGES + INQUIRY_OF_PAGE)
    facts/ setup.ts outcome.ts compare.ts coding.ts replay.ts run-record.ts
    policy/ causal-rows.ts words.ts
    targets.ts  observables.ts  vocabulary.ts  inspector.ts
    replay/ simulate.ts aggregate.ts
    scripts/fixture-cross.hazbot
    testkit/world.testkit.ts
fixtures/wildfire-model/      every current fixture (all are wildfire's; docs/sims/README.md:41-42)
apps/activity/public/sim/wildfire-model/   built bundle (build-sim.mjs takes a key)
```

### 6.2 Ordered moves

"Files touched" counts the moved files plus the import sites found by grep. The
counts are approximate: the importer grep is regex-based (see §7). "Plan paths?"
says whether the move changes a path that a `docs/plans/*.md` file cites:
- plan 001 = `2026-11-19-001-feat-hazbot-roaming-avatar-plan.md`;
- plan 003 = `2026-11-20-003-feat-pedagogical-engine-plan.md`.

A yes means a numbered amendment (next free: 65) and the full suite run before and
after (`docs/sims/README.md:54-55`).

| # | Move | Files touched (approx.) | Plan paths? | Family branches touched? |
|---|---|---|---|---|
| 0 | **Add, don't move.** Write `contracts/src/sim.ts` (adapter interface) and make `contracts.test.ts` recurse. Start `apps/activity/src/sims/wildfire-model/adapter.ts` as a thin wrapper that *re-exports* the existing modules. | 3 new + 1 test | No | No |
| 1 | Move the generic helpers `obj`/`arr`/`num` out of `facts/setup.ts:6-9` into a generic util. | 1 + 9 importers | No | No |
| 2 | Move `fixtures/*` → `fixtures/wildfire-model/*`, and fix the relative paths. | 33 fixture files + about 22 referencing files (§5.2) + `generate.ts`/`load.ts` internal paths | **Yes.** Plan 001 cites `fixtures/skeleton-results.json`, `log-stream-rung1.jsonl`, `grid-burnt-block.json`, `evidence-two-runs.*`. Plan 003 cites `fixtures/engine/` and `fixtures/engine/proposals/`. `docs/sims/README.md:41-42` deliberately deferred this move. | No |
| 3 | Move the whole-file WILDFIRE modules into `apps/activity/src/sims/wildfire-model/`:<br>`rungs/rungs.json`; `facts/{setup,outcome,compare,coding,pages,replay}.ts`; `state/pages.ts`; `policy/words.ts`; `replay/{simulate,aggregate}.ts`; `scripts/fixture-cross.hazbot`; `external/world.testkit.ts`; and their tests. | 14 moved + about 20 tests moved + about 45 import sites + `import-graph.test.ts` (paths at `:259-260`, `:350`) + `fixtures/engine/load.ts` | **Yes.** Plan 003 cites `policy/words.ts` and `engine/facts/`, and plan 001 cites `rungs/` and `apps/activity/src/scripts/fixture-cross.hazbot`. | No |
| 4 | Split `policy/causal.ts` into a generic policy engine (`decide`, `candidates`, `explain`, `firedFromRecord`, `nextLapseAt`) and the wildfire `ROWS` plus `policySignals`. | 2 + 5 importers + `causal.test.ts`, `explain.test.ts` | **Yes.** Plan 003 cites `policy/causal.ts` twice. | No |
| 5 | Split the MIXED engine files by extracting their tables into the adapter: `ladder/targets.ts` (`LADDER_TARGETS`), `facts/view.ts` (panel table), `state/noticing.ts`, `state/process.ts`, `facts/thinking.ts`, `engine/index.ts` (`RELEVANT_EVENTS`, status note), `ladder/assist.ts`, `external/{rules,recorded,propose,library,snapshot-schema}.ts`. | 13 + their tests (about 12) | **Yes.** Plan 003 cites `engine/index.ts`, `engine/external/`, `engine/state`, `engine/ladder/`. | No |
| 6 | Split `evidence/runs.ts` into the family tracker (generic, adapter-supplied) and the wildfire `buildRun`/`runsToJson`. | 1 + 6 importers + `fixtures/evidence-two-runs.runs.json` byte check | **Yes.** Plan 001 cites `runs.ts` three times. | No |
| 7 | Split the MIXED features and realisers: `features/actions.ts` (layout table), `features/thinking.ts`, `features/inspector/{model,views}.ts`, `features/script.ts`, `realisers/{graph,highlight}.ts`, `sim-frame.ts`, `rungs/rungs.ts`, `main.ts`, `index.html`. | 12 + tests | **Yes.** Plan 003 cites `features/actions.ts` (3), `features/thinking.ts`, `features/engine.ts`. Plan 001 cites `main.ts` and `sim-frame.ts`. | No |
| 8 | Split `packages/sim-host`: `reach-in.ts` (cell reader, graph DOM), `regions.ts` (`FIRE_STATE`), `graph.ts` (field names), `camera.ts` (limits), `index.ts`, `lara/messages.ts`. | 6 + `regions.test.ts`, `plain-data.test.ts`, `graph.test.ts` | **Yes.** Plan 001 cites `packages/sim-host/src/bridge/`, `regions.ts` (4), `reach-in.ts` (2), `highlight.ts` (4). Plan 003 cites `bridge/graph.ts`. | No |
| 9 | Split `packages/contracts`: move the wildfire tables to `sims/wildfire-model.ts`, and choose the union-type strategy (§3 point 3). Regenerate `schema.json` and `snapshot.schema.json`. | 5 contracts files + 2 contracts tests + every consumer of `AnchorId`/`RegionName`/`GraphSeries`/`FrameVariable` (most of apps/activity) | **Yes.** Plan 003 cites `packages/contracts/src/engine.ts` (4), `actions.ts`, `engine.test.ts`. Plan 001 cites `contracts.test.ts`. | No |
| 10 | Make `scripts/build-sim.mjs` take a key and write `public/sim/<key>/`, and make `sim-frame.ts` `simUrl` key-aware. | 2 + `sim-boots.spec.ts:36` | **Yes.** Plan 001 cites `scripts/build-sim.mjs`. | No |
| 11 | Move `tools/e2e` (only if wanted; not needed). | 2 + 18 importers | Plan 001: no `tools/e2e` citation found | **Yes.** Every family branch adds files under `tools/` (`compare-renders.mjs`, `extract-skeleton.mjs`), though not under `tools/e2e`. Moving `tools/e2e` doesn't conflict with those added files, but `packages/stage/e2e/*.spec.ts` on the family branches import `../../tools/e2e/fixtures` (`git diff main...family` adds `packages/stage/e2e/family.spec.ts` and `lineup.spec.ts`). **Recommendation: do not move `tools/e2e`.** |

Moves 0 to 3 are pure relocations. Moves 4 to 9 change code and need the full
suite, as defined in the plan 003 "Implementation units" preamble
(`docs/HANDOFF-2026-11-29.md:102`).

### 6.3 Family branches

There are **eleven** `family*` branches with worktrees in `~/.hazbot-worktrees/`,
not eight:
- `family`, `family-f2` … `family-f6`;
- `family-fr-a`, `family-fr-chick`, `family-fr-croc`, `family-fr-rabbit`,
  `family-fr-viewer`.

`docs/sims/README.md:52` says eight. Command:

```
git diff --name-status main...<branch> -- apps packages/contracts packages/sim-host \
  packages/stage/src scripts tools fixtures package.json upstream.lock.json patches
```

In scope for this audit, every branch only:
- **modifies** `packages/stage/src/index.ts` (`family`, `f2`, `f6`, and all five
  `fr-*`);
- **adds** files under `packages/stage/src/` (`family-*.ts`, `*-glb.test.ts`,
  `screen-card.ts`, `sign-*.ts`, and `card-clear.test.ts` on four `fr-*`
  branches) and under `packages/stage/{e2e,test-page}`;
- **adds** `tools/compare-renders.mjs` and `tools/extract-skeleton.mjs`.

None touches `apps/`, `packages/contracts`, `packages/sim-host`, `fixtures/`,
`scripts/` or `patches/`. So moves 0 to 10 don't touch any file the family
branches have changed. All of `packages/stage` is GENERIC and no move proposes
to touch it. Merge bases:
- `812ee9f` for `family` and the five `fr-*`;
- `3972ab0` for `f2` to `f6`.

## 7. Risks

1. **`Facts` is the true seam, and splitting it is not a file move.** Moves 4 to 9
   all depend on deciding how `Facts` and `RunFacts` divide
   (`contracts/engine.ts:476-699`). Every engine test and every engine fixture's
   `.facts.json` and `.state.json` bytes would change. The handoff treats that as
   a deliberate, recorded regeneration (`docs/HANDOFF-2026-11-29.md:173`).
2. **The ISLAND parity claim is wildfire-bound.** "Run coding is at parity with the
   researchers' `rules.py` (852 students, 0 mismatches)"
   (`docs/HANDOFF-2026-11-29.md:78`). This rests on `facts/coding.ts` and
   `facts/compare.ts` keeping exact behaviour. Moving them is safe. Generalising
   their logic is not.
3. **The purity guarantee can be lost silently.** `import-graph.test.ts` checks
   purity only from `engine/facts/` and `engine/state/` (`:194`, `:305`). Folds
   moved to `sims/wildfire-model/facts/` would be reached through `engine/facts/index.ts`
   imports and still walked, but only if the closure follows them. A sim adapter
   imported from elsewhere would not be checked.
4. **The contracts no-function test does not recurse** (`contracts.test.ts:162`).
   A `sims/` subfolder escapes it unless the test is changed.
5. **The patch boundary.** Flood and Connected Bio both need upstream patches
   before Hazbot can see their camera, highlight or graph, or, for Connected Bio,
   any event at all. That is a bail-out under `docs/HANDOFF-2026-11-29.md:118` and
   `:187`. It is the owner's decision, not the plan's.
6. **The layout geometry was measured against wildfire.** `features/actions.ts:180-259`
   encodes a right panel that slides by its own width, and a bar along the bottom.
   Flood's graph is a tab in a side container that may not slide. Connected Bio is
   scaled to fit (`src/index.tsx:105`). "Layout is measured against the real sim"
   (`docs/HANDOFF-2026-11-29.md:177`) means re-measuring per sim, not reusing
   constants.
7. **Union-type choice.** Option (a) in §3 point 3 weakens type checking. Options
   (b) and (c) touch nearly every file in `apps/activity`.
8. **Completion notes cite paths too.** `docs/completion/*.md` cite many of the
   files proposed for moves. They are not governing, but a reader following them
   after a move would find dead paths.

## 8. Not verified

- **No test, typecheck or build was run** for this audit. The test counts in the
  handoff (`:59`) were not re-run.
- **Importer counts in §6.2 come from a regex over `from "…"` specifiers.** A
  first pass missed `new URL("…/fixtures/", import.meta.url)` references, and
  one (`evidence/runs.test.ts:8`) was found and added afterwards. Others of that
  form may remain. The regex may also miss multi-line imports, and it conflates same-named files (`./pages` in
  both `facts/` and `state/`). Treat them as approximate.
- **Whether flood's `SimulationEnded{reason:"ByItself"}` fires reliably** was read
  from `LOGGED-EVENTS.md` only, not from flood's source call sites. The private
  `simulationEndedFired` at `upstream/flooding-model/src/models/simulation.ts:96`
  suggests it does.
- **Whether flood's graph panel slides like wildfire's**, and what DOM the
  `SidePanelTabChanged` tabs carry, was not read in detail.
- **Whether the Connected Bio populations model ever ends a run by itself** was
  not checked inside `populations.js` or `src/models/spaces/populations/mouse-model/`.
- **Whether `populations.js` renders only on a 2D canvas** rests on one
  `getContext` occurrence and zero `THREE` or `createjs` matches in its `dist`
  bundle. The rendering path was not traced.
- **Connected Bio's `proteins` component folder** (`src/components/spaces/proteins`)
  and the `dna` space were not read.
- **Neither new pin has been checked** against the version the curriculum embeds
  (`docs/sims/README.md:19-22`).
- **The light-coupling verdicts for `e2e/hazbot-on-surface.spec.ts` and
  `e2e/thinking.spec.ts`** rest on grep hits, not a full read.
- **Plan citations were found by grepping the two plans** for `apps/…`,
  `packages/…`, `fixtures/…`, `scripts/…` paths and bare file names. Plan prose
  that names a file without its extension or directory may have been missed.
  `docs/plans/2026-11-20-002-feat-hazbot-family-rig-plan.md` cites only
  `packages/stage` paths, and no move touches them.
- **`packages/stage/src/rig-contract.ts`** was read only through grep output and
  classified GENERIC. It was not opened in full.
