# Flooding model — inventory for attaching Hazbot

Written 2026-11-30. Sibling of `/Users/chaddorsey/Dropbox/dev/hazbot/INVENTORY.md` (the wildfire
inventory). **This note does not govern**; plans in `docs/plans/` do.

**Pin.** `upstream/flooding-model` at commit `083868b` ("build: Update to v2.6.1", `master`,
2026-11-23). `package.json` says `2.6.1`. Read-only clone. Every `path:line` below is inside that clone
(`upstream/flooding-model/`) unless it says otherwise. Wildfire comparisons use
`upstream/wildfire-model` (pin `10193cc`) and this repo's `apps/activity/src/evidence/runs.ts`.

**How claims were checked.** Source reading, plus four throwaway headless-Chrome scripts run against
the built `dist/` served from `127.0.0.1` on ports 5199 and 5198 (both stopped afterwards; port 5173 was
not touched). All non-localhost requests were aborted; no Concord host was contacted. The scripts live
outside the repo. Anything I did not run is listed in section 10.

**Biggest surprises, in one place**

1. The flood sim already exposes `window.sim` and `window.stores` (`src/models/stores.ts:25,33`) and
   `window.Chart` (chart.js 2.9.4 sets it, `node_modules/chart.js/dist/Chart.js:16067`). Wildfire needed
   patches for what flood gives away for free: model state, graph geometry and (by runtime plugin) a graph halo.
2. The engine is deterministic and a finished run can be scrubbed and replayed bit-for-bit. Measured.
3. Snapshots are huge (about 9.4 MB each, 57 per full run, roughly 530 MB of JS heap). Measured.
4. The camera and a per-cell colour overlay are NOT reachable. Two small patches would be needed.
5. The clone's `origin/production` branch is `v2.3.0` (2022-08-30), 59 commits behind `master`, with
   no `log.ts` and no payloads on Started/Stopped. Which branch the curriculum embeds is unknown (section 10).
6. Standalone (not in an iframe) the sim runs, but `log()` goes nowhere. Measured.

---

## 1. Stack and build

| Item | Value | Evidence |
|---|---|---|
| UI | React 18.2.0, MobX 6.9.0 (decorators), mobx-react 7.6.0, Material-UI 4.12.2 (`@material-ui/core`), react-tabs 6.0.1 | `package.json` deps; versions read from `node_modules/*/package.json` |
| 3D | three 0.153.0, `@react-three/fiber` 8.13.0, `@react-three/drei` 9.74.6, camera-controls 2.4.1, meshline 3.1.6 | same |
| Charts | chart.js **2.9.4** (canvas), react-chartjs-2 **2.11.1** (`Scatter`) | same; `src/components/graph.tsx:2` |
| Cross-section | inline SVG (svgr), morphed with polymorph-js 1.0.2 | `src/components/cross-section-svg-view.tsx:2,57,195` |
| Concord libs | `@concord-consortium/lara-interactive-api` 1.13.0, `@concord-consortium/log-monitor` 1.0.0 | `package.json` |
| Build | webpack 5.86.0, ts-loader `transpileOnly`, sass, TypeScript 5.1.3 | `webpack.config.js:32-34` |
| CSS class names | CSS modules with `localIdentName: '[name]--[local]--__flooding-v1__'`: stable, unhashed | `webpack.config.js:45` |
| Tests | Jest (jsdom), Cypress 13 (snapshot scenarios are `it.skip`) | `package.json` scripts; `cypress/e2e/snapshot-test/simulation.cy.ts:20` |
| CI | Node 20, `npm ci --legacy-peer-deps` | `.github/workflows/ci.yml:13,15` |

**Build, run 2026-11-30 on node v24.17.0, npm 11.13.0, macOS, inside `upstream/flooding-model`:**

| Command | Exit | Wall time |
|---|---|---|
| `npm ci` | **0** | 1 min 31.4 s (1800 packages; 81 audit findings, not acted on) |
| `npm run build` (runs `lint:build`, `clean`, `build:webpack`) | **0** | 1 min 48.6 s; webpack alone reported 71.4 s |

- Plain `npm ci` worked; the `--legacy-peer-deps` fallback was **not needed** (unlike wildfire, whose plain
  `npm ci` fails with ERESOLVE; `INVENTORY.md`, Unit 0 notes). CI still passes the flag; I did not test Node 20.
- Lint: 0 errors, 1 warning (`no-console` at `src/components/view-3d/use-show-coords-interaction.tsx:15`).
- Output `dist/`: 45 MB. The entry bundle is `assets/index.<hash>.js`, 13.7 MiB (nine inlined cross-section
  SVGs, up to 2.5 MB each; svgr prints "deoptimised the styling ... exceeds 500KB" notes, harmless). Map PNGs are
  under `dist/data/`.
- The clone's tracked source was not modified (`git status --short` is empty; `node_modules` and `dist` are git-ignored).
- Browser console on load: "Multiple instances of Three.js being imported" (warning), 3 failed Google Fonts
  requests (blocked on purpose), and, standalone only, "Interactive API is meant to be used in iframe".

## 2. Configuration

All options live in `src/config.ts`. The final config is `Object.assign(getDefaultConfig(), preset, getUrlConfig())`
(`src/models/simulation.ts:303`); `src/log.ts:5` does the same for `logMonitor`. **URL parameters win over presets,
presets win over defaults.**

### URL parsing (`src/config.ts:192-245`)
- Only keys present in `getDefaultConfig()` are read (`:221`). `true`/`false` strings become booleans; a string
  that parses as JSON becomes JSON (numbers, `[[1,2],[3,4]]`); `[a,b,c]` (not valid JSON) is split on commas into
  strings (`:229-236`, so `tabs=[maps,graph]` works); numeric strings become numbers; the rest stay strings.
- **`timePeriod` is not a default key, so `?timePeriod=past` is ignored.** Measured: with
  `?preset=present&timePeriod=past` the config kept `timePeriod: "present"`. Time period only comes from the preset.
- `?preset=<name>` selects the preset (`src/models/stores.ts:24`). **An unknown name crashes the page**:
  `presets[...]` is `undefined` and the constructor reads `.timePeriod` (`src/models/simulation.ts:101`). Measured:
  `?preset=bogus` throws "Cannot read properties of undefined (reading 'timePeriod')" and renders nothing.

### Options a student can see or feel (defaults from `getDefaultConfig`, `src/config.ts:138-190`)

| Option | Default | Effect | Lines |
|---|---|---|---|
| `rainIntensity` | `"medium"` | initial "Amount of Rain" slider (light/medium/heavy/extreme) | `config.ts:86,180`; applied `simulation.ts:361` |
| `rainDuration` | `2` (days, clamped 1..4) | initial "Storm Duration" | `config.ts:88,181`; `simulation.ts:13-14,261-263,362` |
| `startingWaterLevel` | `"medium"` | initial "Starting Water Level" (low 0, medium 1/3, high 2/3) | `config.ts:90,182`; `src/types.ts:8-13` |
| `extremeRain` | `true` | `false` removes the "Ext" mark | `config.ts:80`; `bottom-bar.tsx:108-110` |
| `veryLongStorm` | `true` | `false` removes the "Very Long" menu item | `config.ts:82`; `bottom-bar.tsx:129` |
| `maxLevees` | `10` | levee budget; `0` hides the Levee control entirely | `config.ts:65`; `bottom-bar.tsx:148` |
| `leveeHeight`, `riverBankSegmentLength` | `4` m, `700` m | levee size and segment length | `config.ts:61-63` |
| `tabs` | `["maps","graph","gauge1","gauge2","gauge3"]` | which side tabs exist; empty list removes the side panel | `config.ts:84,179`; `app.tsx:74` |
| `activeTab` | `"gauge1"` | tab open at load | `config.ts:94,184`; `ui.ts:91-92` |
| `mapType` | `"street"` | initial base map layer | `config.ts:92,183`; `ui.ts:90` |
| `timePeriodButtons` | `true` | show Past/Present/Future buttons in the Maps tab | `config.ts:96,185`; `maps-tab.tsx:173` |
| `simulationLength` | `14` (days) | length of a run; slider range; natural-end time | `config.ts:77,176`; `simulation.ts:395` |
| `rainStartDay` | `1` | sunny until day 1 | `config.ts:54`; `simulation.ts:179-181` |
| `rainStrength` | `[0.0025,0.005,0.0075,0.02]` | river rise per rain level | `config.ts:48`; `simulation.ts:198-216` |
| `floodPermeabilityMult`, `riverStageIncreaseSpeed`, `dampingFactor` | `0.1`, `0.125`, `0.99` | physics tuning | `config.ts:44,46,13` |
| `timeStep`, `speedMult`, `modelTimeToHours` | `5`, `2`, `0.05` | one animation frame = 2 steps x 5 = 10 model units = 0.5 simulated hours | `config.ts:5-6,52`; `simulation.ts:415-417` |
| `gridWidth` | `300` | 300 x 300 = 90,000 cells (measured) | `config.ts:155` |
| `view3d` | `false` | **flat 2D map on a quad, not terrain** (Silver City presets never set it) | `config.ts:56,164`; `terrain.tsx:28-33` |
| `minCameraDistance`, `maxCameraDistance` | `1`, `4` | zoom limits | `config.ts:102-104`; `view-3d.tsx:79-80` |
| `useGPU` | `false` | experimental GPU engine ("Some features are not working") | `config.ts:99-101` |
| `logMonitor` | `false` | shows the LogMonitor sidebar (developer tool) | `config.ts:106-107`; `app.tsx:92-98` |
| `showCoordsOnClick` | `false` | authoring alert; `console.log`s the cell | `use-show-coords-interaction.tsx:15` |
| `preset` | `"default"` | preset name (also reported as `presetName` in log payloads) | `config.ts:139` |

The remaining options (`elevation`, `permeability`, `riverData`, `waterDepth`, the texture images, `crossSections`,
`minElevation`/`maxElevation`, `elevationVerticalTilt`, `fillTerrainEdges`) define the map and are set by presets.

### Presets (`src/presets.ts:125-166`)

| Key | What it is |
|---|---|
| `default` | Silver City, **present** map, time-period buttons ON |
| `present` | same map, `timePeriodButtons: false` (used in AP/LARA activities, per the comment at `:128`) |
| `past` | past map, buttons off, **`maxLevees: 0`** (`:21`), so no levee control |
| `future` | future map, buttons off |
| `slope` | 5x5 test grid, `view3d: true`, no cross-sections (not curriculum) |
| `waterfall` | 100 m waterfall test model, `view3d: true` (not curriculum) |

`getSilverCityPreset(time)` (`:3-123`) builds the three real presets: 8000 m x 8000 m, elevation 170-250 m,
`view3dElevationMult: 3`, three cross-sections (gauge sites; each has river/levee/land gauge cell coordinates as
fractions of the grid, a marker image, `maxFloodDepth` 9 / 8.5 / 12.4 m, `maxRiverDepth` 4 / 4 / 8 m).

### Can config change without a reload?
**Yes, through `sim.load()`, and the student already triggers it.**
- `config` is `@observable` (`simulation.ts:72`; wildfire's is not). `sim.load(presetConfig)` rebuilds the cells
  and calls `restart()` (`:299-308`). The Past/Present/Future buttons call exactly that (`maps-tab.tsx:140-145`),
  allowed only before a run starts (`:148`). `stores.ts:18-23` documents `sim.load({...})` from the console as a feature.
- But `load` re-applies `getUrlConfig()` every time (`simulation.ts:303`), so a URL parameter overrides any later
  preset. A host cannot override a URL value in place; it must reload the iframe with a new URL.
- Setting a single `sim.config.X` is mostly useless: the engine copies values at construction
  (`flooding-engine.ts:58-64`), so a change applies only after the next `restart()`/`load()`.
- The student inputs (rain, duration, starting level) are not config. They are observable fields set by actions
  (`simulation.ts:257-270`) and locked once a run has started (`bottom-bar.tsx:111,117,142`).
- Dead end: `ui.config` is the first config object only (`stores.ts:28`); after a time-period `load()` it is stale.

## 3. The log spine

**`src/log.ts` is the single import.** Every call goes through `log(action, data)` from `src/log.ts:7-9`: the
LARA `log` function, wrapped by LogMonitor when `?logMonitor=true`. Unlike wildfire there is **no** analysis
engine consuming events, no LARA-side coupling beyond `log`, and no event bus: a Hazbot host gets events only from
the iframe `postMessage` stream (when embedded) or by watching `window.sim`/`window.stores`.

### Every event in `LOGGED-EVENTS.md`, checked against the emitting code
31 events documented, 31 call sites found by `grep`, **names and payload keys all match**. No undocumented event exists.

| Event | Emitted at | Payload in code | Note |
|---|---|---|---|
| SimulationStarted | `bottom-bar.tsx:83` | `getStartedData()` (below) | logged on **every** Start click, including resume |
| SimulationStopped | `bottom-bar.tsx:88` | `{outcome}` | Stop button only (see run section) |
| SimulationRestarted | `bottom-bar.tsx:78` | none | |
| SimulationReloaded | `bottom-bar.tsx:72` | none | |
| SimulationEnded | `simulation.ts:454`, via `fireSimulationEnded` | `{reason, outcome}` | callers: `simulation.ts:397`, `bottom-bar.tsx:69,76`, `app.tsx:43` |
| TopBarReloadButtonClicked | `top-bar.tsx:20` | none | page reloads 100 ms later (`:23`) |
| SimulationMouseEnter / Leave | `app.tsx:47,51` | `{clientX,clientY,percentX,percentY}` | handler is on the `.app` div, so it includes the bottom bar and top-left controls too (doc omits those) |
| SimulationClicked | `use-simulation-click-interaction.tsx:36` | `{clientX,clientY,percentX,percentY,terrainX,terrainY}` | fires only when the click hits the terrain mesh and is not a levee action. The FM-1 spec (`specs/FM-1-new-log-events.md`, req. 3) says `terrainX` can be null; the code cannot produce that |
| LeveeAdded / LeveeRemoved | `simulation.ts:293,295` | `{x,y}` normalised | no `segmentIndex`, **no time** |
| AddRemoveLeveeModeEnabled / Disabled | `bottom-bar.tsx:97,94` | none | |
| RainIntensityUpdated | `bottom-bar.tsx:50` | `{value}` = "Light"/"Med"/"Heavy"/"Ext" | on slider release (`onChangeCommitted`) |
| StartingWaterLevelUpdated | `bottom-bar.tsx:59` | `{value}` = "Low"/"Med"/"High" | on release |
| StormDurationUpdated | `bottom-bar.tsx:65` | `{value}` = "Short"/"Medium"/"Long"/"Very Long" | on change |
| MapLayerChanged | `maps-tab.tsx:71` | `{value}` street/topo/permeability | only when it changes |
| PlacesLayerShow / PlacesLayerHidden | `maps-tab.tsx:78,80` | none | **spelling differs from** `POILayerShown` (documented as is) |
| POILayerShown / POILayerHidden | `maps-tab.tsx:87,89` | none | |
| TimePeriodChanged | `maps-tab.tsx:144` | `{value}` past/present/future | |
| SidePanelTabChanged | `side-container.tsx:41` | `{value}` = "maps"/"graph"/"gauge1".. | |
| ZoomInClicked / ZoomOutClicked / CameraResetClicked | `nav-buttons.tsx:17,21,25` | none | |
| TimeSliderChanged | `time-slider.tsx:73` | `{day}` | on commit only; the scrub itself is silent |
| FullscreenEnabled / Disabled | `bottom-bar-container.tsx:14,17` | none | |
| ShareDialogOpened / AboutDialogOpened | `top-bar.tsx:29,34` | none | |

**Real gaps the doc does not state (not name mismatches):**
1. Clicking a gauge marker on the map changes the side tab **without logging** `SidePanelTabChanged`
   (`src/components/view-3d/gauges.tsx:24-27` calls `ui.setTabIndex` directly). Code read; not run.
2. The same quantity has two vocabularies: `RainIntensityUpdated` is "Med"/"Ext", but `SimulationStarted.rainIntensity`
   is "medium"/"extreme"; `stormDuration` is a number (days) in Started and a word in `StormDurationUpdated`.
3. `SimulationEnded` fires even if no run ever started (see run section). The doc says only "ends naturally or restart/reload".
4. Levee events carry no simulation time. They cannot be placed on a run's timeline from the log alone.
5. A scrub with the time slider pauses the sim without `SimulationStopped` (`snapshots-manager.ts:41`).
6. Two acre conversions: the chart uses `1/4047` (`flood-area-dataset.ts:7`), the outcome uses `0.000247105`
   (`simulation.ts:15`). They differ by about 0.004 percent. The tooltip says "Acres" on the river-stage chart too
   (`graph.tsx:80`), which plots feet.

### Exact payloads (verified by capturing the iframe `postMessage` stream; messages are `{type:"log", content:{action, data}}`)

`SimulationStarted.data` (`simulation.ts:460-481`), observed:
```
{ rainIntensity: "medium", stormDuration: 2, startingWaterLevel: "medium", simulationLength: 14,
  presetName: "present", activeTimePeriod: "present", levees: [] }
```
`levees` is `[{ segmentIndex, x, y, leveeHeight }]`, with `x`,`y` = `cell.x / gridWidth` unrounded. `rainIntensity` is one of
light/medium/heavy/extreme; `startingWaterLevel` low/medium/high; `activeTimePeriod` is past/present/future or `null`
(`slope`/`waterfall`). **`presetName` is the URL's `preset` value ("default" if absent) and does not change when the
student presses a time-period button; `activeTimePeriod` does.**

`SimulationStopped.data` = `{ outcome }` and `SimulationEnded.data` = `{ reason, outcome }`, where `reason` is one of
`"ByItself" | "SimulationRestarted" | "SimulationReloaded" | "TopBarReloadButtonClicked"` and `outcome` is
(`simulation.ts:483-512`, all floats rounded to 4 places by `r4`):
```
{ presetName, activeTimePeriod, timeInDays, timeInHours, floodAreaAcres,
  baselineGaugeReadings: [{gaugeIndex, riverDepth}],           // metres, 3 gauges
  finalGaugeReadings:    [{gaugeIndex, riverDepth}],
  baselineCrossSections: [{center:{waterDepth,waterSaturation}, left:{...}, right:{...},
                           leftLevee:{waterDepth,leveeHeight}, rightLevee:{...}}],   // x3
  finalCrossSections:    [ same ],
  leveeWaterLevels: [{segmentIndex, x, y, baselineWaterDepth, finalWaterDepth}] }     // placed levees only
```
Observed natural end with default inputs: `timeInDays: 14, timeInHours: 336, floodAreaAcres: 0`, final gauge depths
`2.3667 / 2.3667 / 4.5` m against baselines `1.6667 / 1.6667 / 3`. `timeInDays` is `floor(hours)/24`.
`baseline*` come from `captureBaseline()` at a start with `time === 0` (`simulation.ts:344-347`); they are
**empty arrays** when `SimulationEnded` fires before any run started. Gauge depth is metres here and feet on screen
(`gauge-reading-dataset.ts:8,29`).

**Default settings do not flood** (medium rain, medium storm, medium start level: 0 acres at day 14, measured). Extreme
rain, 3-day storm, high start level reached 1,716 acres by hour 50 (measured). A student must change inputs to see any flood.

### What defines a "run"

| Event | What the code does | Log |
|---|---|---|
| **Start** (button) | `start()`: if `time === 0`, capture baseline and re-arm the ended-flag; mark started/running; `rAF` loop (`simulation.ts:336-354`) | `SimulationStarted`, every click, resume included |
| **Pause** (Stop button) | `stop()` only sets running false; `simulationStarted` stays true, inputs stay locked (`:356-358`) | `SimulationStopped{outcome}` |
| **Natural end** | in `rafCallback`, when `timeInDays >= simulationLength`: `stop()` then `fireSimulationEnded("ByItself")` (`:394-398`). No Stopped is logged | `SimulationEnded{ByItself}` |
| **Restart** | `fireSimulationEnded("SimulationRestarted")`, `restart()` (cells reset, time 0, `simulationStarted=false`, inputs unlock, **inputs and levees kept**) | `Ended` (if not already fired), then `SimulationRestarted` |
| **Reload (bottom bar)** | `fireSimulationEnded("SimulationReloaded")`, `reload()` = `setDefaultInputs()` (inputs and levees reset to defaults) + `restart()` | `Ended` (if not already fired), then `SimulationReloaded` |
| **Reload (top bar)** | `fireSimulationEnded("TopBarReloadButtonClicked")`, then page reload after 100 ms (`top-bar.tsx:18-23`, `app.tsx:42-44`) | `Ended`, then `TopBarReloadButtonClicked` |
| **Scrub** (time slider) | `restoreSnapshot` calls `stop()` and rewinds (`snapshots-manager.ts:35-43`) | `TimeSliderChanged` on release; no Stopped |
| **Time period button** | `load()`, which calls `restart()`; allowed only when not started | `TimePeriodChanged` only. No Restarted/Ended |

Observed, in a real host-iframe capture:
- fresh page, Restart: the `SimulationEnded{SimulationRestarted}` fired with `timeInHours: 0` and **empty baselines**, then
  `SimulationRestarted`. (The once-flag `simulationEndedFired` starts false, `simulation.ts:96,452`.)
- Start, pause, Start again: Started, Stopped(`t=2h`), Started. Then natural end: `SimulationEnded{ByItself, t=336h}`.
- Start pressed again after the natural end: another `SimulationStarted`, **no** end event, the sim stays at 336 h and stops itself.
- Restart after the natural end: `SimulationRestarted` only (the flag is already set, so no second Ended).
- Start then Restart mid-run: Started, `Ended{SimulationRestarted, t=1h}`, Restarted. Same shape for Reload.
- By code reading, not run: after a natural end, scrubbing back and pressing Start resumes with the flag still set
  (it re-arms only when `time === 0`), so that replayed run produces a `SimulationStarted` and **never** a `SimulationEnded`.
  Scrub to day 0 then Start re-arms it and takes a new baseline.
- Levees can be placed or removed **during** a run (`toggleLevee` has no started-guard; the Levee button is never disabled,
  `bottom-bar.tsx:149-155`). Measured: toggling mid-run worked.

### Compared with wildfire's lifecycle (`apps/activity/src/evidence/runs.ts:1-62`)
Our tracker: Started opens a run (a repeat while open is a resume); `Ended{ByItself}` completes it; any other
`Ended`, `Restarted` or `Reloaded` abandons an open run.
- **Fits flood unchanged for the main paths.** Flood emits the same four event names and the same four `reason`
  values, and the same repeat-Started-on-resume. The tracker would work as is on the cases measured above.
- **Differences that matter, all pass through the tracker without breaking it but need a decision:**
  (a) flood fires `Ended` with no run started (wildfire guards on `simulationStarted`, `bottom-bar.tsx:341,353`);
  the tracker returns `none` for that, which is correct, but the payload has empty baselines and must not be
  read as a run. (b) A `Started` after a natural end opens a phantom run in the tracker that nothing closes
  until the next Restart (`runs.ts:46-49`); wildfire's natural end leaves the same hole. (c) A replay after a scrub is
  one tracker run with a rewind inside it and may never complete (see above). (d) Pause has an outcome in both sims.
  (e) Nothing in flood logs mid-run progress: no events between Start and End except the student's own.
- **What a flood "run record" would hold** (analogue of `RunRecord.setup`): rain intensity, storm duration, starting level,
  time period, placed levees (positions) at Start, and the outcome. Levees changed during the run and
  the scrub history are invisible in the log.

## 4. The Activity Player boundary

- **One file imports `@concord-consortium/lara-interactive-api`: `src/log.ts:1`.** (`grep` over `src/`.) The only other
  Concord import is `@concord-consortium/log-monitor` in `src/log.ts:2` and `src/components/app.tsx:15`. Wildfire has two files,
  `src/log.ts` and `src/interactive-state.ts` (`INVENTORY.md`).
- **What is sent:** `log(action, data)` only: 31 event names above. **No** interactive state (`setInteractiveState`,
  `getInteractiveState`, `getInitInteractiveMessage`), no authored state, no `setSupportedFeatures`, no question gating,
  no `setHeight`. The sim never reads anything from the host, so it has no report/read-only mode and no saved-run restore.
- **Standalone:** it runs. `lara-interactive-api` builds its client on first `log()` and `console.warn`s
  "Interactive API is meant to be used in iframe" (`node_modules/@concord-consortium/lara-interactive-api/index.js:4783-4785`).
  With `window.parent === window`, iframe-phone never starts its handshake (`node_modules/iframe-phone/lib/iframe-endpoint.js:96-101`),
  so messages are **queued forever and never sent**. Measured: zero log messages observed across a full 14-day run, a pause,
  a resume and a restart when loaded top-level. Inside an iframe whose host answers the `{type:"hello"}` handshake,
  every event arrived in order.
- **A host must answer the handshake.** Inside an iframe, the child posts `{type:"hello"}` every 200 ms (for 60 s) and queues
  `log` messages until the parent echoes `{type:"hello"}` (`iframe-endpoint.js:28-37,57-72,110-125`). (Whether this repo's sim bridge already answers it
  for wildfire was not checked here.)
- **Same-origin access:** if the host serves the sim from its own origin (as the wildfire setup does), the host can reach
  `contentWindow.sim`, `.stores`, `.Chart` directly. Verified only top-level and through cross-origin Playwright frames.

## 5. Student controls and displays

Screen at 1440 x 900 (measured with `getBoundingClientRect`). Top bar 22 px; left half (720 px) is the WebGL map; right half
(720 px) is the tabbed side panel; bottom bar fixed, 66 px; time display and zoom buttons float over the top-left of the map.

| Control / display | Where in DOM | Stable selector | Behaviour |
|---|---|---|---|
| Reload (page) | top bar, left | `[data-testid=reload]`, `aria-label="Reload"` | logs, reloads page after 100 ms |
| Share, About | top bar, right | `[data-testid=share]`, `[data-testid=about]` | dialogs, `aria-modal` |
| Time display | top-left over map | class `time-display--timeDisplay--__flooding-v1__` + weather class | "N days / M hours"; background shows weather |
| Zoom in/out, reset camera | under time display | `[data-testid=zoom-in]`, `zoom-out`, `reset-camera` | step 0.5 camera distance (`nav-buttons.tsx:10-26`) |
| **Amount of Rain** slider | bottom bar | `[data-testid=rain-intensity]` | marks Light/Med/Heavy/Ext, `step=null`; disabled once started |
| **Storm Duration** select | bottom bar | `[data-testid=rain-duration]` (wrapper), `rain-duration-select` | MUI Select, Short/Medium/Long/Very Long; locked with `pointer-events:none` only (`bottom-bar.scss:16-19`), not `disabled` |
| **Starting Water Level** slider | bottom bar | `[data-testid=starting-water-level]` | Low/Med/High; disabled once started |
| **Levee** tool + count | bottom bar | `[data-testid=levees-button]`; count is `leveesCount` div | toggles levee mode; hover highlights a river-bank segment; click toggles it; hidden when `maxLevees` is 0 |
| Reload / Restart | bottom bar | `reload-button`, `restart-button` | see run table |
| Start / Stop | bottom bar | `[data-testid=start-stop-button]` | one button; label flips Start/Stop; disabled until data ready |
| **Time slider** | bottom bar, "Time (days)" | `[data-testid=time-slider]` (thumb is `[role=slider]`) | marks 0..`simulationLength`; step 0.25 day; progress bar = furthest day reached |
| Fullscreen toggle | bottom bar, right | `div[title="Toggle Fullscreen"]` | no testid |
| Tabs: Maps, Graph, Gauge 1-3 | right panel, top | `[role=tab]` with text; classes `side-container--tab--__flooding-v1__` | no testid. Default open tab is Gauge 1 (index 2). **Inactive panels unmount** (react-tabs default): measured, exactly one `Chart` instance exists at a time |
| Maps tab | right panel | classes `maps-tab--*` | Street / Topographic / Permeability buttons (shown only if the texture exists), legend, "Places" and "Points of interest" checkboxes, Past / Present / Future buttons (`maps-tab.tsx:159-188`) |
| Gauge markers | on the WebGL map | none (three.js meshes) | click selects the gauge tab (unlogged) |
| Map | left canvas | the `<canvas>` under `app--topView--...`, 720 x 835 | flat textured quad plus water mesh |

Side-panel layout is `.sideContainer { width: 50% }` (`app.scss:19-27`); there is no sliding or collapsing panel.

### Displays
- **Map (three.js, one canvas).** Base layer = a PNG texture on a one-segment plane (`terrain.tsx:28-33,40-50`). Water is a second
  plane, `gridWidth x gridHeight` vertices, colour `rgb(80,172,255)`, per-vertex alpha = `min(1, depth/0.5) * 0.75` from `cell.waterDepth`
  (`water.tsx:19-31`; GPU path samples a texture, `water-vertex-from-gpgpu.glsl`). Scale, place-label and POI layers are extra
  quads (`view-3d.tsx:96-98`). Levees are `meshline` dashed pink/solid lines (`levees.tsx:22-28,110-121`), gauges are textured sprites
  (`marker.tsx`). Z order: water 0.001, labels 0.002, levees +0.005 (`water.tsx:73`, `terrain.tsx:40`, `levees.tsx:25`).
- **Graph tab: "Total Flood Area vs. Time"** (`flood-area-graph.tsx`). chart.js 2.9.4 **canvas** `Scatter`, one series ("gauge points",
  colour `#50acff`, `lineTension 0.2`, no points, animation off). One point per simulated hour: `{x: days, y: acres}` (`flood-area-dataset.ts:26-34`).
  Fixed y range 0..3400; x starts 0..14 and grows by 15 percent of 14 when exceeded (`graph.tsx:30-33`). There is **no "show all data"
  toggle** (that is wildfire's).
- **Gauge tab (x3):** a cross-section **SVG** on the left (`cross-section-svg-view.tsx`) and a "River Stage vs. Time" chart on the
  right (`gauge-reading-graph.tsx`), same chart type, y in feet, plus a coloured flood-stage line: `#FF9900` at 13.6 ft, `#AF27FF` at 15, `#FF1B00` at 28;
  y max 34 / 34 / 40. The cross-section morphs water paths between SVG states LOW, MED, HI, CREST, FLOOD4 with polymorph-js
  (`:59-78,195-215`); state comes from the water saturation and depth of five cells per gauge (`simulation.ts:162-170`).
  The inlined SVG exposes ids such as `center_water_line`, `left_water_line_LOW`, `flood_right_water_line` (checked in the asset files).

## 6. Seams equivalent to the wildfire patches

| Seam | Reachable today? | Evidence | Minimal patch if not |
|---|---|---|---|
| **three.js camera from `window`** | **No.** `window.debugCamera` and `window.hazbotCamera` are undefined (measured). Camera is drei's `<PerspectiveCamera makeDefault>` and `CameraControls`, held in a local ref (`view-3d.tsx:34,73-84`) | probe | `src/components/view-3d/view-3d.tsx`, **about 12 lines**: a child component inside `<Canvas>` that sets `window.hazbotCamera = camera` and `window.hazbotCameraControls = controlsRef.current` (analogue of wildfire 0001). Camera-controls API is `setPosition/setTarget/setLookAt`, not OrbitControls |
| per-cell / per-region colour on terrain or water | **No.** Terrain is a textured quad (no per-cell data); water colour is a constant uniform; only per-vertex **alpha** exists, and dry cells are discarded (`water-fragment.glsl:5`) | `terrain.tsx:35-50`, `water.tsx:19-31` | New file (about 70-90 lines): a `DataTexture` of `gridWidth x gridHeight` RGBA on a quad at z about 0.003, plus a `window.hazbotHighlight {set, clear, get}` and a 2-line mount in `view-3d.tsx:92-98`. About 100 lines, 2 files. A water-only tint would be smaller but cannot mark dry cells |
| graph geometry (plot area, series points) | **Yes, no patch.** `window.Chart.instances` gives the live chart.js object: `chartArea`, `scales["x-axis-1"/"y-axis-1"].getPixelForValue`, `data.datasets[i].data` | measured: `chartArea {left 69.52, top 8.4, right 671, bottom 656.68}`, chart 681 x 715 = canvas CSS size, canvas at (740,115), 51 points after 50 h | none |
| graph highlight (a halo like wildfire 0003) | **Probably yes, no patch.** `Chart.plugins.register(...)` takes a global plugin; registered after load it ran on the existing instance and drew a pixel (255,196,0,255) at the expected place | measured, one probe | none, if the host is same-origin with the sim |
| model state (sim, datasets, snapshots) | **Yes.** `window.sim`, `window.stores {simulation, ui, floodAreaDataset, gaugeReadingDataset, snapshotsManager}` | `stores.ts:25,33` | none |

Notes:
- **Camera write works today, read does not.** `stores.ui.setCameraPos/setCameraDistance` move the camera (`view-3d.tsx:47-51`
  calls `setPosition(..., true)`). Measured: zoom-in changed `ui.cameraPos` from (0.5, 0.5, 2) to (0.5, 0.5, 1.5). But `ui.cameraPos` is
  copied from the camera only when a drag ends (`view-3d.tsx:41-45,77`), and `ui.cameraTarget` is never updated by orbit or truck. Deriving a
  projection from it is wrong after the student moves the view. I did not measure the real camera against the derived one.
- **Chart instances are recreated.** `Graph` bumps its React `key` after fonts load (`graph.tsx:21-28,40`), and only the active tab's
  chart exists. Look up `Object.values(Chart.instances)[0]` on every read; never hold one.
- **Cell to world mapping** (for pointing at a gauge or a levee): world x = `(cell.x * cellSize + cellSize/2) / modelWidth`; world y the same with
  `cell.y` and `modelHeight`, plane width 1 (`levees.tsx:78-86`, `marker.tsx:35-37`, `helpers.ts:7-19`). Gauge marker position is
  `crossSections[i].riverGauge * model size` (`gauges.tsx:20-23`). Canvas pixel from this needs the camera patch.
- **Cross-section and gauge SVG** can be read and highlighted straight from the DOM (path ids above); no patch.

## 7. State and replay

### What exists
- `SimulationModel.snapshot()` returns `{ time, cellSnapshots }` where each cell contributes
  `{ waterDepth, waterSaturation, fluxL, fluxR, fluxT, fluxB, leveeHeight }` (`simulation.ts:542-547`, `cell.ts:12-20,76-86`).
  `restoreSnapshot` writes those back, sets `time`, and bumps the redraw flags (`:549-557`).
- `SnapshotsManager` (`snapshots-manager.ts`): `SNAPSHOT_INTERVAL = 6` simulated hours (`:4`). It listens to `hourChange` and stores a snapshot when
  `timeInHours % 6 === 0` (`:25-33`); `restart` empties the array (`:21,45-48`); `start` **truncates** snapshots after the current time
  (`:50-54`), so resuming after a scrub discards the rewound-over future. `maxDay` drives the slider limit.
- Time slider: `value = min(maxDay, value)`, 100 ms debounce, then `restoreSnapshot(day)` (`time-slider.tsx:62-69`); step `6/24` day (`:88`).

### Measured (default run, medium/2-day/medium, CPU engine)
- **57 snapshots** for a full run (hours 0, 6, ... 336), each with **90,000 cells**. One snapshot as JSON is **9,900,053 bytes (9.9 MB)**.
  JS heap grew by **533.7 MB** over a full run after garbage collection (Chrome `performance.memory`, whole run including the chart datasets, which are tiny).
  Memory is held by the page, not saved anywhere.
- **Survives restart? No.** `restart` empties it. **Survives reload or navigation? No**: held in memory only. Nothing is written to `localStorage` or sent to LARA.
- **A finished run can be scrubbed.** After natural end `snapshots.length` was 57 and `maxDay` 14; restoring day 5 reproduced
  the state hash recorded when the run passed hour 120. The slider still works after the end, and inputs stay locked (`simulationStarted` stays true).
- **Not captured by a snapshot:** the student inputs, `baselineSnapshot`, the dataset points (they are kept separately and sliced by time,
  `flood-area-dataset.ts:23`), `leveesCount`, `engine.floodArea`, UI state, and GPU textures. Measured: after restoring a snapshot taken before a
  levee was placed, the levee disappeared but `leveesCount` stayed 1 and `remainingLevees` stayed 3 (stale counter,
  `simulation.ts:549-557` never touches it). With `useGPU` the cell fields are restored but the GPU state is not (code read; not run).

### "The engine has no randomness": **confirmed**, with limits
- `grep` for `Math.random`, `Date.now`, `performance.now`, `new Date`, `setInterval` across `src/` finds nothing in the model or engines
  (the only `new Date` is the copyright year, `license-copy.tsx:20`; `setTimeout` is only the slider debounce and the reload delay). The shaders contain no noise or time uniform
  (`grep` over `src/models/engine/*.glsl`). The CPU engine uses only `Math.max/min` and arithmetic (`flooding-engine.ts:33-190`).
- **Measured, Chrome, CPU engine, same page:** a 14-day run driven by the real `requestAnimationFrame` loop (with a pause and a resume in it) and a run driven by a
  direct `sim.tick()` loop gave **identical state hashes at all 57 six-hour checkpoints** and at the end (`a1653f6d`). A second run after Restart, and a run
  that went back to day 5 by snapshot and resumed, ended with the same hash. A different rain level gave a different hash (so the hash is sensitive).
  The hash covers every cell's depth, saturation, four fluxes, levee height, and `sim.time`.
- **Why wall-clock does not matter:** time advances per frame in fixed steps (`simulation.ts:415-417`), not by elapsed time.
  The 705 s my slow headless run took matched a run done with no rendering at all.
- **Limits.** (a) Chrome only; (b) the terrain is read from PNGs through a 2D canvas (`image-utils.ts:54-129`), and I did not test whether other
  browsers or colour profiles decode the same pixel values; (c) the GPU engine (`?useGPU=true`) was not run: it uses float textures
  (half-float on Safari, `flooding-engine-gpu.ts:12-14,103-104`), so bit-identical replay across devices is not to be assumed;
  (d) one quirk, not randomness: the rain-start test compares model units to a day count (`simulation.ts:417`), harmless in practice.

### What it would take to save a run and replay it identically
Because the engine is deterministic on the CPU path, the minimum record is **inputs plus the pin**, not state:
1. Pin and config: commit `083868b` (or the version the curriculum uses), `preset`, any URL overrides, `timePeriod`.
2. At Start: `rainIntensity`, `stormDuration`, `startingWaterLevel`, placed levees (already in `SimulationStarted`).
3. During the run: every **levee toggle with its simulation time**, and every pause/resume/scrub/rewind with its simulation time. `LeveeAdded/Removed` carry
   no time and the scrub emits no stop, so the existing log cannot rebuild these. Two ways to get them: patch `toggleLevee` and `snapshots-manager.ts` to log time (a fourth
   patch, about 6 lines, not allowed today), or have the host read `window.sim.time` when it sees the event. The second is fragile: the message arrives
   asynchronously, after more ticks. (A host-side wrapper around `sim.toggleLevee` would be exact; `safeDescriptors: false` at `src/index.tsx:20` leaves the bound
   actions replaceable. That edits behaviour at runtime, so it is a decision for the owner, not something I did.)
4. Replay: load the same URL, apply inputs, `sim.start()`, drive `sim.tick()` and re-apply levees at the recorded times. Verified that tick-driving reproduces the rAF run exactly.
5. Alternative, a **state** save: serialise snapshots. 9.9 MB per snapshot, so a full run is about 560 MB of JSON. Too large without compressing or thinning to the
   hours the student inspected. Snapshots restore only into the same grid size and preset.
6. Reproducing the graph is free: both datasets are rebuilt from `hourChange` events as the run replays.

## 8. Hazbot, coach marks, analysis engine in this repo
**None.** `grep -ri` for `hazbot`, `coachmark`, `analysis-engine`, `help overlay` over the repo (excluding `node_modules`, `dist`, `.git`) matches
only the FM-1 spec title "Additional Log Events for Help Analysis" (`specs/FM-1-new-log-events.md:1`), whose stated purpose is "the telemetry
needed to design behavior-based help overlays". There is no `src/hazbot/`, no `hazbotRules`/`hazbotSidebar` config, no anchor
test-id list, no button, no engine, no rule sets. The LogMonitor sidebar (`app.tsx:94-98`) is the only analysis-adjacent code. The log spine, `window.sim`
and `window.Chart` are what a companion attaches to.

## 9. Differences from wildfire that matter

| Topic | Wildfire | Flooding |
|---|---|---|
| Layout | map plus a **sliding** right graph panel that opens on a tab (patch 0003 reads "panel open") | **fixed 50/50 split**; right half is always a tabbed panel (Maps, Graph, Gauge 1-3). Hazbot has no slide to avoid, but half the screen is panel and a 66 px bar is always at the bottom |
| Tabs | one graph tab | five tabs; Gauge 1 is the default; the graph tab is not the first thing seen |
| Graph | zone lines, recent/all toggle, `hazbotGraph` patch | one line (flood area) or one line plus a flood-stage line (gauges); no toggle |
| Space | zones (2-3), terrain, towns; spark placement | **no zones**; space is a river, three gauge sites, 48 river-bank segments (present map, measured), and levee segments; no spark/wind/placement setup |
| Student acts by | placing sparks, drawing fire lines, setting drought and wind | three inputs (rain, duration, starting level), **placing levees as objects**, choosing time period and map layer, scrubbing time |
| Time periods | none | Past / Present / Future maps swap the whole terrain, permeability and cross-section art; `past` has no levees; allowed only before a run starts |
| Run end | burns out (variable length) | fixed `simulationLength` (14 days) unless the student stops |
| Replay | none (no snapshots) | built-in snapshots plus a scrubbable time slider, deterministic engine |
| Window globals | patched in (`hazbotCamera`, `hazbotHighlight`, `hazbotGraph`) | `sim`, `stores`, `Chart` exist already |
| Config reload | `config` not observable; a change reloads the iframe | `config` observable and `sim.load()` swaps presets in place (URL still wins) |
| AP contract | log + interactive state + question gating | log only |
| Install | needs `--legacy-peer-deps` | plain `npm ci` works |
| Default outcome | a fire happens | **default settings produce no flood** |
| Camera | OrbitControls, real 3D terrain | drei CameraControls over a flat quad (`view3d: false`); the map is effectively top-down with limited tilt (`view-3d.tsx:81-83`) |

## 10. Not verified, and open questions

> **Resolved after this inventory was written (orchestrator, 2026-11-30).** Open question 1
> below ("Which flood version does the curriculum embed?") is answered by
> `docs/sims/flooding-model/CURRICULUM.md`: every embed in sequence 678 loads
> `flood.concord.org/index.html`, which served `version/v2.6.1/` on 2026-11-30, and the
> pin `083868b` carries the tag `v2.6.1` (`git tag --points-at HEAD`). So section 3
> describes the log spine students produce. `origin/production` (v2.3.0) is stale and is
> not what the curriculum loads.

**Not verified**
- **GPU engine** (`?useGPU=true`): never run. Statements about it are code reading.
- **Other browsers, real GPUs, other machines.** All runs were headless Chrome with SwiftShader software rendering on one Mac. Cross-browser determinism is untested.
  The Graph tab took about 20 s to appear after a click in that environment (the page was busy); I do not know whether a real browser is that slow, only that the click did not hang for good.
- **Real camera versus `ui.cameraPos`.** I did not measure how far they diverge after a drag or truck.
- **Gauge-marker click not logging** (`gauges.tsx:24-27`), the **slider's `onChangeCommitted` firing on an unchanged value**, and the **no-`Ended`-after-replayed-scrub** case are read from code, not run.
- **Other-period runs.** I ran only the `present` preset. Past and future maps (levee count of segments, gauge cells, cross-section art) were not run; `past` having no levee control is from `presets.ts:21` and `bottom-bar.tsx:148`.
- **`production` branch behaviour.** Read only through `git show origin/production:...`; never built.
- **Hazbot patches 0001-0003 equivalents** were not written or tried (rules). The estimated sizes are estimates.
- Node 20 (CI's version) was not tried.
- The runtime global chart plugin (halo) was tested once, on one chart, on a frame the plugin drew by hand; not tested through rebuild (font reload) or tab switching.

**Open questions for the owner**
1. **Which flood version does the curriculum embed?** The clone's `origin/production` is `v2.3.0` (2022-08-30, `faea37b`), 59 commits behind `master`, with
   no `src/log.ts`, no log-monitor, `lara-interactive-api ^1.1.1`, and `SimulationStarted`/`SimulationStopped` with no payload, no `SimulationEnded`, no mouse events, no `SimulationClicked`
   (`git grep` on `origin/production`; 24 events). The README calls `production` the stable branch and `master` the development branch
   (`README.md:3-11`). If Concord's activities embed `production`, **section 3 describes a log spine the students are not producing**. I may not request
   concord.org to check. `docs/sims/README.md` already lists this as open.
2. Is the iframe same-origin with the host (as wildfire's built copy is)? Sections 6 and 7 assume it.
3. Is the run record to include mid-run levee changes and scrubs? If yes, the log needs sim time on those events (a fourth patch, which is a bail-out
   today) or a host-side wrapper (not a patch; owner decision).
4. Does Hazbot need a camera patch at all? Pointing at gauges and levees needs it; pointing at the graph and cross-section does not.
5. Should the 9.9 MB snapshots be kept at all for a host? Reading them is possible through `stores.snapshotsManager.snapshots`; copying them out is
   not practical at this size.
6. The `default` preset shows no flood. Is the activity expected to open with changed inputs (URL parameters), as wildfire's pages do?
