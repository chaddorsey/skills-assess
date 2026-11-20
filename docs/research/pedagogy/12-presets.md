# Presets and starting states — what each of the eleven simulation pages starts from, and what a student can change

Written 2026-11-20. Read-only research for the pedagogical engine. Nothing here was run in
a browser; every claim is read from source or computed from the data images, and is marked
accordingly.

**Sources read.** All upstream paths are relative to `upstream/wildfire-model/` in the repo
`/Users/chaddorsey/Dropbox/dev/hazbot` and are written `U/…` below.

- `U/src/presets.ts` (all 314 lines), `U/src/config.ts` (all 329 lines), `U/src/types.ts`,
  `U/src/models/zone.ts`, `U/src/models/cell.ts`, `U/src/models/simulation.ts`,
  `U/src/models/engine/fire-engine.ts`, `U/src/models/engine/get-fire-spread-rate.ts`,
  `U/src/models/utils/data-loaders.ts`, `U/src/models/utils/image-utils.ts`,
  `U/src/models/utils/grid-utils.ts`, `U/src/models/chart-store.ts`, `U/src/models/stores.ts`,
  `U/src/models/ui.ts`, `U/src/interactive-state.ts`
- `U/src/components/`: `terrain-panel.tsx`, `vegetation-selector.tsx`, `drought-selector.tsx`,
  `terrain-type-selector.tsx`, `zones-count-selector.tsx`, `wind-circular-control.tsx`,
  `wind-dial.tsx`, `bottom-bar.tsx`, `simulation-info.tsx`, `app.tsx`, `setup-snapshot.ts`,
  `top-bar/top-bar.tsx`, `view-3d/spark.tsx`, `view-3d/marker.tsx`,
  `view-3d/use-place-spark-interaction.tsx`, `view-3d/use-helitack-interaction.ts`,
  `view-3d/use-draw-fire-line-interaction.tsx`, `view-3d/town-marker.tsx`
- `U/LOGGED-EVENTS.md`, `U/docs/hazbot-validation/localhost-urls.md` (lines 1–40),
  `U/specs/WM-4-hazbot-new-wf-presets.md` (lines 1–95), `U/src/hazbot/rule-sets/index.ts`,
  `U/src/hazbot/wildfire/derive-defaults.ts`
- This repo: `apps/activity/src/rungs/rungs.json`, `apps/activity/src/rungs/rungs.ts`,
  `docs/research/pedagogy/7-simulation-progression.md`

**Computed values.** Zone boundaries, elevations, island membership, river extent and
town-to-spark distances were computed by re-implementing `populateGrid`
(`U/src/models/utils/image-utils.ts:12-53`) in Python over the PNGs in `U/src/public/data/`.
Spread rates were computed by porting `getFireSpreadRate`
(`U/src/models/engine/get-fire-spread-rate.ts:107-194`). The scripts were throwaway and are
not in the repo. Each such value is tagged **(computed)**. Treat them as correct to the
cell, not as browser-verified.

**Zone numbering.** Code and logs use zero-based `zoneIdx` 0, 1, 2. The screen says
"Zone 1, Zone 2, Zone 3" (`U/src/components/simulation-info.tsx:15`). This document writes
"zone 0 (shown as Zone 1)" where it matters.

---

## 1. The config model

### 1.1 How a configuration is resolved

`getResolvedConfig()` is `Object.assign(getDefaultConfig(), preset, getUrlConfig())`
(`U/src/config.ts:321-328`): defaults, overlaid by the preset, overlaid by URL parameters.

- The preset is `presets[urlConfig.preset || "default"]` (`U/src/config.ts:325-326`). An
  unknown preset name yields `undefined`, so only defaults plus URL parameters apply.
- **The merge is shallow** (`U/src/config.ts:318-320`). Each top-level key is taken whole
  from the highest-priority layer that defines it. A preset's `zones` replaces the default
  `zones` entirely; a URL `sparks` replaces any preset `sparks` entirely.
- Only keys that exist in `getDefaultConfig()` are read from the URL
  (`U/src/config.ts:283`). Any other query key is ignored by the simulation.
- URL value coercion, in this order (`U/src/config.ts:284-304`, `254-262`):

| URL form | Result |
|---|---|
| bare key (`showZoneLines`), `key=` (empty), or `key=true` | `true` (`config.ts:260`, `285`) |
| `key=false` | `false` |
| value that parses as JSON (`2`, `270.5`, `[[74500,34420],[74500,34420]]`) | the parsed JSON value |
| `[a,b,c]` that is not valid JSON | array of strings |
| numeric string | `parseFloat` |
| anything else | the string |

  Consequence for `rungs.json`: `"showZoneLines": ""` and (rung 11)
  `"severeDroughtAvailable": ""` both resolve to `true`. This repo emits an empty-valued
  parameter as a bare key (`apps/activity/src/rungs/rungs.ts:8-12`), which the upstream regex
  also reads as `true`.

- The resolved config is fixed for the page's life. The student's edits live in
  `SimulationModel.zones`, `.wind` and `.sparks`, not in `config`. "Clear All" (bottom bar)
  calls `reload()`, which re-applies the resolved config (`U/src/models/simulation.ts:517-523`,
  `381-398`). "Restart" keeps the student's zones, wind and sparks
  (`simulation.ts:484-515`).

### 1.2 Every config field

Defaults are from `getDefaultConfig()` (`U/src/config.ts:162-252`); meanings from the
interface comments (`config.ts:12-156`) and the code that consumes each field.

**Geometry and time**

| Field | Default | Meaning |
|---|---|---|
| `preset` | `"default"` | Name of the preset to load (`config.ts:163`). |
| `modelWidth` | 120000 ft | East–west extent (`config.ts:165`). 22.7 miles. |
| `modelHeight` | 80000 ft | North–south extent (`config.ts:166`). 15.2 miles. |
| `gridWidth` | 240 cells | Columns (`config.ts:168`). |
| `cellSize` | derived: `modelWidth / gridWidth` = 500 ft | Read-only getter (`config.ts:169`). One cell is 5.739 acres. |
| `gridHeight` | derived: `ceil(modelHeight / cellSize)` = 160 cells | Read-only getter (`config.ts:170`). Grid is 240 × 160 = 38,400 cells. |
| `maxTimeStep` | 180 model minutes | Upper bound on model time advanced in one animation frame (`config.ts:175`; used at `simulation.ts:73`). **Not a run-length limit.** |
| `modelDayInSeconds` | 8 | One model day takes 8 real seconds at the 1x speed tick (`config.ts:176`; `simulation.ts:55-74`). |
| `neighborsDist` | 2.5 cells | Radius within which a burning cell can ignite others (`config.ts:183`; `fire-engine.ts:36-71`). |
| `minCellBurnTime` | 200 model minutes | Floor on how long a cell burns (`config.ts:184`; `fire-engine.ts:214`). A cell never burns longer than 500 minutes (`cell.ts:32`). |
| `heightmapMaxElevation` | 20000 ft | Elevation of a pure-white heightmap pixel (`config.ts:186`; `data-loaders.ts:44`). |
| `fillTerrainEdges` | `true` | Sets the outer ring of cells to elevation 0 for display (`config.ts:215`; `simulation.ts:259-262`). The two outermost rows and columns are non-burnable (`simulation.ts:435-436`). |

**Landscape**

| Field | Default | Meaning |
|---|---|---|
| `zonesCount` | `undefined` | 2 or 3. When undefined, the Setup wizard opens with a "number of zones" step (`config.ts:196`; `terrain-panel.tsx:38`). |
| `zones` | Plains/Grass/Mild; Plains/Shrub/Medium; Plains/Forest/Severe | Per-zone terrain, vegetation, drought (`config.ts:197-213`). Truncated to `zonesCount` (`simulation.ts:383-386`). |
| `zoneIndex` | `undefined` | Which cell belongs to which zone: a 2D array or an image URL. When undefined the map is split into equal vertical strips, `[[0,1]]` or `[[0,1,2]]` (`simulation.ts:21-28`, `387`). Zone 0 is the west strip. |
| `elevation` | `undefined` | Heightmap, as a 2D array or image URL. When undefined it is derived from the zones' terrain types, e.g. `data/mountains-foothills-plains-heightmap.png` (`data-loaders.ts:10-16`, `33-47`). **When set, the wizard hides the terrain-type selector** (`config.ts:21-23`; `terrain-panel.tsx:297`). |
| `unburntIslands` | `undefined` | Mask of patches that may randomly be non-burnable. When undefined, derived as `data/<terrains>-islands.png` (`data-loaders.ts:49-55`). |
| `unburntIslandProbability` | 0.5 | Chance that each island patch is active on a given load (`config.ts:235`; `data-loaders.ts:64`). |
| `riverData` | `"data/river-texmap.png"` | Image whose non-transparent pixels are river cells; rivers do not burn (`config.ts:216`; `data-loaders.ts:78-88`; `cell.ts:66-68`). `null` means no river. |
| `riverColor` | `[0.067, 0.529, 0.882, 1]` | Display colour only (`config.ts:239`). |
| `towns` | `[]` | `{ name, x, y, terrainType? }`, x and y as fractions of model width and height (`config.ts:5-10`, `214`). A town with `terrainType` is **drawn only when the zone under it has that terrain type** (`simulation.ts:614-623`). |
| `sparks` | `[]` | Preset ignition points in feet, `[[x, y], …]` (`config.ts:31`, `174`). Added in order until the spark cap is reached (`simulation.ts:394-397`, `685-689`). |

**Wind**

| Field | Default | Meaning |
|---|---|---|
| `windSpeed` | 0 | Starting wind speed **in model units, not the number on screen** (`config.ts:177`). See 4.4. |
| `windDirection` | 0 | Degrees the wind blows **from**; 0 is a north wind, 90 an east wind (`config.ts:178`; `types.ts:93-95`). |
| `windScaleFactor` | 0.2 | Screen speed × 0.2 = model speed (`config.ts:217`; `wind-circular-control.tsx:59`, `69`). |
| `changeWindOnDay` | `undefined` | If a number, wind changes once when the run reaches that day (`config.ts:243`; `simulation.ts:584-604`). |
| `newWindDirection` | `undefined` | Direction after the change; random 0–360 if undefined (`simulation.ts:586`). |
| `newWindSpeed` | `undefined` | Speed after the change; random 0–20 if undefined, then multiplied by `windScaleFactor` (`simulation.ts:19`, `587`). |

**Features and their gates**

| Field | Default | Meaning |
|---|---|---|
| `fireLineAvailable` | `true` | When false the Fireline button is permanently disabled (`config.ts:240`; `simulation.ts:178-186`; `bottom-bar.tsx:96-105`). |
| `helitackAvailable` | `true` | When false the Helitack button is permanently disabled (`config.ts:241`; `simulation.ts:188-196`). |
| `fireLineDelay` | 1440 model minutes | Wait between fire lines (`config.ts:220`; `simulation.ts:184`). |
| `helitackDelay` | 240 model minutes | Wait between helitack drops (`config.ts:221`; `simulation.ts:194`). |
| `maxFireLineLength` | 15000 ft | A longer line is clipped (`config.ts:222`; `simulation.ts:740-746`). Minimum is 1500 ft (`use-draw-fire-line-interaction.tsx:10`, `36-39`). |
| `helitackDropRadius` | 2640 ft | Half a mile; 5 cells after rounding (`config.ts:223`; `simulation.ts:782`). |
| `severeDroughtAvailable` | `true` | When false the drought slider stops at Medium Drought (`config.ts:238`; `drought-selector.tsx:17-19`). |
| `droughtIndexLocked` | `false` | When true the drought slider is disabled (`config.ts:237`; `terrain-panel.tsx:319`). |
| `forestWithSuppressionAvailable` | `true` | Adds "Forest with Suppression" to the vegetation slider, **on Mountains zones only** (`config.ts:242`; `vegetation-selector.tsx:16-28`). |
| `showBurnIndex` | `true` | Shows the Fire Intensity Scale and colours burning cells by burn index instead of plain red (`config.ts:224`; `app.tsx:110-114`; `view-3d/terrain.tsx:119`). Display only: the burn index still drives the model when hidden. |
| `fireSurvivalProbability` | 0.1 | Chance that a low-intensity Forest cell is drawn as surviving (`config.ts:236`; `fire-engine.ts:183-185`). |

**Display and tooling (no effect on the model)**

| Field | Default | Meaning |
|---|---|---|
| `showZoneLines` | `false` | Dashed lines on zone boundaries (`config.ts:233`; `view-3d/zone-lines.tsx:22`). |
| `showVegetationKey` | `false` | Initial state of the Vegetation Key switch (`config.ts:225`; `stores.ts:32`). |
| `showModelDimensions` | `false` | Text readout of model size (`config.ts:219`; `app.tsx:99-104`). |
| `showCoordsOnClick` | `false` | Authoring aid (`config.ts:234`). |
| `terrainGlyphContrast` | `[6, 6, 6, 7]` | Glyph contrast per drought level (`config.ts:231`). |
| `terrainGlyphContrastBurnt` | 6 | Same, burnt ground (`config.ts:232`). |
| `tpiBands` | `[3, 8, 15]` | Ring radii, in cells, for the Topographic Position Index logged per spark (`config.ts:189`; `simulation.ts:283-346`). |
| `tpiMarginFraction` | 0.02 | Threshold used by upstream Hazbot's top/bottom spark predicate: 400 ft (`config.ts:192`). |
| `tpiDebug` | `false` | Overlay (`config.ts:194`). |
| `logMonitor` | `false` | Developer log sidebar (`config.ts:246`). |
| `hazbotRules` | `undefined` | Selects upstream's own analysis rule set (`config.ts:247`). **Never sent by this repo** (`apps/activity/src/rungs/rungs.ts:7`). |
| `hazbotSidebar` | `false` | Upstream developer sidebar (`config.ts:248`). |
| `bottomBarBaseline`, `topLines`, `cameraSettings` | `false` | Designer overlays (`config.ts:249-251`). |

### 1.3 Which fields lock or hide a control

| Control | Locked or hidden when | Citation |
|---|---|---|
| Number of zones | `zonesCount` is set: the first wizard step is skipped | `terrain-panel.tsx:38`, `263-273` |
| Terrain type | `elevation` is set, **or** there are 3 zones (the selector is drawn only for 2 zones with no `elevation`) | `terrain-panel.tsx:294-301` |
| Drought slider | `droughtIndexLocked` disables it; `severeDroughtAvailable=false` removes the top stop | `terrain-panel.tsx:314-320`, `drought-selector.tsx:17-19` |
| Vegetation slider | Never locked. Its options depend on terrain: Plains and Foothills offer Grass, Shrub, Forest; Mountains offer Shrub, Forest, and Forest with Suppression if the flag is on | `vegetation-selector.tsx:16-43` |
| Wind speed and direction | **Never locked. No config field does this.** | `terrain-panel.tsx:338-352` |
| Spark button | Disabled when sparks placed equals zone count; a preset that fills every slot leaves none | `simulation.ts:173-176`, `bottom-bar.tsx:78-85` |
| Fireline, Helitack | `fireLineAvailable=false`, `helitackAvailable=false` | `simulation.ts:178-196` |
| Setup button | Disabled from Start until Restart or Clear All | `simulation.ts:217-219`, `bottom-bar.tsx:172` |

The wizard has at most three panels: zones count, per-zone conditions, wind
(`terrain-panel.tsx:25-31`). Edits take effect only on "OK!" (`terrain-panel.tsx:103-125`);
"Cancel" discards them (`terrain-panel.tsx:89-101`).

Terrain changes drag vegetation with them: switching a zone to Mountains turns Grass into
Shrub, and switching away from Mountains turns Forest with Suppression into Forest
(`terrain-panel.tsx:158-169`).

---

## 2. Every preset in `presets.ts`

There are 28 presets. A preset sets only the fields listed; everything else is the default
from 1.2. Terrain: P = Plains, F = Foothills, M = Mountains. Drought: 0 None, 1 Mild,
2 Medium, 3 Severe. Zones are listed zone 0 / zone 1 / zone 2.

### 2.1 Test and authoring presets (no `zones`, so the default zones apply)

| Preset | Lines | Fields set |
|---|---|---|
| `basic` | `presets.ts:5-17` | `modelWidth` 100000, `modelHeight` 100000, `gridWidth` 100, `sparks` `[[50000,50000]]`, `zoneIndex` `[[0,1]]`, `elevation` `[[0]]`, `riverData` null |
| `basicWithWind` | `18-32` | as `basic`, plus `windSpeed` 1, `windDirection` 0 |
| `slope45deg` | `33-47` | as `basic`, plus `heightmapMaxElevation` 3000, `elevation` `[[100000,0],[100000,0]]` |
| `basicWithSlopeAndWind` | `48-64` | as `basic`, plus `windSpeed` 1, `windDirection` 0, `heightmapMaxElevation` 10000, `elevation` `[[10000,0],[10000,0]]` |
| `complexZones` | `65-80` | `zonesCount` 3, `zoneIndex` an 11 × 9 array of 0/1/2 |
| `zonesFromImage` | `81-84` | `zonesCount` 3, `zoneIndex` `"data/complexZones.png"` |

### 2.2 Presets with zones

| Preset | Lines | `zonesCount` | Zones (terrain / vegetation / drought) | Other fields |
|---|---|---|---|---|
| `default` | `85-96` | not set | M Forest 0 / F Shrub 1 / P Grass 2 | towns A |
| `defaultTwoZone` | `97-114` | 2 | F Grass 2 / F Shrub 1 | towns B |
| `defaultTwoZoneFixedTerrain` | `115-133` | 2 | F Grass 2 / F Shrub 1 | towns B; `elevation` `"data/foothills-foothills-heightmap.png"` |
| `townsThreeZone` | `134-146` | 3 | M Shrub 0 / F Shrub 0 / P Shrub 0 | towns A |
| `fiveTownsThreeZone` | `147-161` | 3 | M Shrub 0 / F Shrub 0 / P Shrub 0 | towns C |
| `dryTownsThreeZone` | `162-174` | 3 | M Forest 1 / F Shrub 2 / P Shrub 2 | towns D |
| `defaultThreeZone` | `175-187` | 3 | M Forest 0 / F Shrub 1 / P Grass 2 | towns A |
| `threeZonePlains` | `188-195` | 3 | P Grass 3 / P Shrub 2 / P Forest 0 | — |
| `threeGreenZonePlains` | `196-203` | 3 | P Grass 1 / P Grass 1 / P Grass 1 | — |
| `threeZoneFoothills` | `204-211` | 3 | F Grass 1 / F Shrub 1 / F Forest 1 | — |
| `threeGreenZoneFoothills` | `212-219` | 3 | F Grass 1 / F Grass 1 / F Grass 1 | — |
| `threeZoneMountains` | `220-227` | 3 | M Shrub 1 / M Forest 1 / M Forest 1 | — |
| `threeZoneMix` | `228-235` | 3 | M Grass 3 / F Shrub 3 / P Forest 3 | — |
| `extremeZones` | `236-251` | 3 | M Forest 2 / F Shrub 2 / P Grass 0 | — |
| `shrubThreeZone` | `252-259` | 3 | M Shrub 1 / F Shrub 1 / P Shrub 1 | — |
| `mountainTwoZone` | `260-266` | 2 | M Shrub 1 / M Shrub 1 | — |
| `mountainTwoZoneFixedTerrain` | `267-274` | 2 | M Shrub 1 / M Shrub 1 | `elevation` `"data/mountains-mountains-heightmap.png"` |
| `plainsTwoZone` | `275-281` | 2 | P Shrub 1 / P Shrub 1 | — |
| `mountainsandplainsTwoZone` | `282-288` | 2 | M Shrub 1 / P Shrub 1 | — |
| `hillThreeZone` | `289-296` | 3 | F Shrub 0 / F Shrub 1 / F Shrub 2 | — |
| `hillTwoZone` | `297-303` | 2 | F Shrub 1 / F Shrub 1 | — |
| `extremeZoneMix` | `304-311` | 3 | M Grass 3 / F Shrub 3 / P Forest 3 | — (identical to `threeZoneMix`) |

**No preset sets `windSpeed`, `windDirection` or `sparks` except the test presets in 2.1.**
On our pages those come from URL parameters only.

**Town sets** (x, y as fractions; the trailing letter is the town's `terrainType` filter):

- A (`presets.ts:91-95`): Skyview 0.12, 0.68 M; Rolling Rock 0.60, 0.25 F; Evensville 0.78, 0.55 P
- B (`presets.ts:103-113`, repeated `121-131`): Skyview 0.12, 0.68 M; Peaksburg 0.77, 0.37 M;
  Happy Valley 0.31, 0.36 M; Sunrise 0.81, 0.60 F; Hillsboro 0.36, 0.55 F;
  Rolling Rock 0.60, 0.25 F; Evensville 0.78, 0.55 P; Meadowland 0.15, 0.55 P;
  Greenfield 0.40, 0.15 P
- C (`presets.ts:154-160`): Skyview 0.12, 0.68 M; Happy Valley 0.4, 0.53 F;
  Rolling Rock 0.60, 0.25 F; Evensville 0.78, 0.55 P; River Run 0.8, 0.1 P
- D (`presets.ts:169-173`): Peaksburg 0.2, 0.55 M; Hillsboro 0.4, 0.3 F; Meadowland 0.8, 0.65 P

The same town name is at different coordinates in different sets (Peaksburg, Hillsboro,
Meadowland, Happy Valley). A learner model must key towns by rung, not by name.

`threeZoneMix` and `extremeZoneMix` put Grass on Mountains, a combination the wizard cannot
produce (`terrain-panel.tsx:165-168`). Neither is used by our rungs.

---

## 3. The eleven rungs, resolved

Order is `apps/activity/src/rungs/rungs.json`. "Resolved" means defaults + preset + that
rung's `params`.

### 3.1 Common to all eleven

| Property | Value | Citation |
|---|---|---|
| Model | 120000 × 80000 ft (22.7 × 15.2 miles), 220,386 acres | `config.ts:165-166`; `simulation.ts:152-155` |
| Grid | 240 × 160 cells of 500 ft (5.739 acres each) | `config.ts:168-170` |
| Zone layout | Equal vertical strips, zone 0 in the west. Zone 1 begins at column 121 (x = 60,500 ft) with 2 zones; zones 1 and 2 begin at columns 81 and 161 (x = 40,500 and 80,500 ft) with 3 zones **(computed)** | `simulation.ts:21-28`; `image-utils.ts:12-53` |
| Zone count | Fixed by the preset on every rung; the wizard's first step never appears | `terrain-panel.tsx:38` |
| Spark cap | Equal to the zone count: 2 or 3 | `simulation.ts:173-176` |
| Spark placement | Any cell, any zone. **Nothing enforces one spark per zone.** | `simulation.ts:685-689`; `use-place-spark-interaction.tsx:11-19` |
| Sparks before Start | Each spark marker can be dragged until the first Start, then is locked | `view-3d/spark.tsx:18-26`; `view-3d/marker.tsx:51-53` |
| Wind | Always editable in Setup: speed 0–30 on screen in steps of 1, direction any angle | `wind-circular-control.tsx:93-108`; `wind-dial.tsx:25-30` |
| River | `data/river-texmap.png`, 498 cells, all within rows 11–44 (y = 5,500 to 22,500 ft), spanning the full width in the south **(computed)** | `config.ts:216` |
| Run length | No configured limit. A run ends when no cell is burning or due to burn | `fire-engine.ts:168-174`; `simulation.ts:574-576` |
| Pace | One model day per 8 s at "1x"; the "0.5x" and "2x" ticks run at 0.25 and 4 times that (32 s and 2 s per day) | `config.ts:176`; `simulation.ts:46-50`, `55-74` |
| Always present | Clear All, Setup, Vegetation Key, Spark, Restart, Start/Pause, Speed, Fireline and Helitack buttons (the last two disabled when unavailable), graph tab, top-bar reload | `bottom-bar.tsx:157-243` |
| `showZoneLines` | `true` on all eleven (bare key in `rungs.json`) | `config.ts:260` |
| Upstream Hazbot button | Absent: this repo never sends `hazbotRules` | `rungs.ts:7`; `bottom-bar.tsx:260` |

The graph is "Acres Burned vs. Time": thousands of acres per zone, rounded up, against hours
(`U/src/components/graph.tsx:84-86`, `118`, `127-129`; read by grep only).

### 3.2 Per-rung starting configuration

Wind is given as screen value (model value). Vegetation options: G Grass, S Shrub,
F Forest, FwS Forest with Suppression. "Drought 0–2" means None, Mild, Medium.

| # | id, title | Preset | Zones at start | Wind at start | Preset sparks | Towns drawn |
|---|---|---|---|---|---|---|
| 1 | `a2p3` Not all wildfires behave the same way | `plainsTwoZone` | 2: P/S/Mild, P/S/Mild | 0 MPH from N (0, 0°) | none; student places up to 2 | none |
| 2 | `a2p4` Red Flag Warning | `plainsTwoZone` | 2: P/S/Mild, P/S/Mild | 0 MPH from N | none; up to 2 | none |
| 3 | `a2p5` The lay of the land | `mountainTwoZoneFixedTerrain` | 2: M/S/Mild, M/S/Mild | 0 MPH from N | none; up to 2 | none |
| 4 | `a3p2` Natural Vegetation | `threeGreenZonePlains` | 3: P/G/Mild × 3 | 0 MPH from N | none; up to 3 | none |
| 5 | `a3p3` Back to Suppression | `mountainTwoZone` | 2: M/S/Mild, M/S/Mild | 0 MPH from N | none; up to 2 | none |
| 6 | `a3p4` Fire Intensity | `shrubThreeZone` | 3: M/S/Mild, F/S/Mild, P/S/Mild | 0 MPH from N | none; up to 3 | none |
| 7 | `a3p5` Standing through fire | `mountainTwoZone` | 2: M/S/Mild, M/S/Mild | 0 MPH from N | none; up to 2 | none |
| 8 | `a4p1` Estimating risk | `defaultTwoZoneFixedTerrain` | 2: F/G/Medium, F/S/Mild | 10 MPH from W (2, 270.5°) | 2, both at (74500, 34420) ft | 3 of 9 (see 3.4) |
| 9 | `a4p4` Fighting fires | `townsThreeZone` | 3: M/S/None, F/S/None, P/S/None | 20 MPH from E (4, 100°) | 3, all at (50000, 40000) ft | 3 |
| 10 | `a4p6` The Concord Wildfire | `dryTownsThreeZone` | 3: M/F/Mild, F/S/Medium, P/S/Medium | 30 MPH from W (6, 265°) | 3, all at (35000, 31000) ft | 3 |
| 11 | `a5p5` Future wildfire risk | `fiveTownsThreeZone` | 3: M/S/None, F/S/None, P/S/None | 10 MPH from SSE (2, 165°) | none; up to 3 | 5 |

Compass labels come from `degToCompass` (`U/src/components/wind-dial.tsx:11-16`), which
rounds to 16 points; 100° reads "E" and 265° reads "W".

### 3.3 Features and what Setup allows, per rung

| # | Fire line | Helitack | Burn index shown | Severe drought | FwS flag | Terrain in Setup | Vegetation in Setup | Drought in Setup |
|---|---|---|---|---|---|---|---|---|
| 1 | off | off | off | off | off | **editable** (2 zones, no `elevation`) | G/S/F on Plains or Foothills; S/F on Mountains | 0–2 |
| 2 | off | off | off | off | off | **editable** | as rung 1 | 0–2 |
| 3 | off | off | off | off | off | locked (`elevation` set) | S/F | 0–2 |
| 4 | off | off | off | off | on (default) but **unreachable**: all zones Plains, terrain fixed | locked (3 zones) | G/S/F | 0–2 |
| 5 | off | off | off | off | on (default) | **editable** | S/F/FwS while Mountains; G/S/F otherwise | 0–2 |
| 6 | off | off | **on** | off | on (default); reachable in zone 0 only | locked (3 zones) | zone 0: S/F/FwS; zones 1, 2: G/S/F | 0–2 |
| 7 | off | off | **on** | off | on (default) | **editable** | as rung 5 | 0–2 |
| 8 | off | off | off | off | on (default) but unreachable: both zones Foothills, terrain locked | locked (`elevation` set) | G/S/F | 0–2 |
| 9 | **on** (default) | **on** (default) | off | off | on; zone 0 only | locked (3 zones) | zone 0: S/F/FwS; zones 1, 2: G/S/F | 0–2 |
| 10 | **on** (default) | **on** (default) | **on** (default; not in params) | off | on; zone 0 only | locked (3 zones) | as rung 9 | 0–2 |
| 11 | **on** (default) | **on** (default) | **on** | **on** | on; zone 0 only | locked (3 zones) | as rung 9 | 0–3 |

Sources for the flags: `rungs.json` params against the defaults at `config.ts:224`, `238`,
`240-242`. `droughtIndexLocked` is `false` on every rung.

**What "locked" does not cover.** On rungs 8, 9 and 10 the page tells the student not to
change the setup, but the simulation does not enforce it. The student can still open Setup
and change every zone's vegetation and drought and the wind
(`terrain-panel.tsx:303-352`). The preset sparks fill every slot, so the Spark button is
disabled (`bottom-bar.tsx:78-85`), but by the code each spark marker is still draggable
before the first Start (`view-3d/spark.tsx:18-26`, `view-3d/marker.tsx:51-53`). Dragging one
of the coincident markers would separate them into distinct ignition points. Upstream's own
spec lists "the fixed spark cannot be moved or removed" as something to confirm by hand
(`U/specs/WM-4-hazbot-new-wf-presets.md:86-90`); this document did not confirm it either
way. "Clear All" restores the preset sparks, zones and wind (`simulation.ts:517-523`).

**Fire line rules** (rungs 9–11): usable only after Start and before the run ends; arming it
pauses the run (`bottom-bar.tsx:96-105`, `367-385`). One line at a time, 1,500 to 15,000 ft,
built at the next Start, then a 1,440-minute (one day) wait (`simulation.ts:178-186`,
`740-775`; `use-draw-fire-line-interaction.tsx:10`).

**Helitack rules** (rungs 9–11): usable only during a run; 240-minute wait between drops
(`simulation.ts:188-196`). A drop affects a 5-cell (2,640 ft) radius: burning cells go back
to unburnt, pending ignitions are cancelled, and each drop lowers the cell's effective
drought by one level (`simulation.ts:777-800`; `cell.ts:77-83`).

### 3.4 Preset sparks and towns: positions, zones, distances

All values in this subsection are **(computed)** from `U/src/public/data/*.png` unless cited.
Grid coordinates are (column, row), row 0 at the south edge (`image-utils.ts:7-8`). +x is
east and +y is north, inferred from the wind vector (`get-fire-spread-rate.ts:165-166`); the
camera orientation was not checked. "Bearing" is degrees clockwise from north, from spark to
town. The towns' coordinates are `x × 120000`, `y × 80000` (`simulation.ts:617-618`).

**Rung 8 (`a4p1`).** Both sparks at (74500, 34420) ft: normalised (0.6208, 0.4303), grid
(149, 68), zone 1 (shown as Zone 2: Foothills/Shrub/Mild), elevation 4,706 ft, not on a
river or island. Wind 270.5° blows toward the east.

| Town | Drawn? | Position (ft) | Zone | Elevation (ft) | Distance from spark | Bearing |
|---|---|---|---|---|---|---|
| Rolling Rock | yes | 72000, 20000 | 1 | 4,125 | 14,635 ft (2.77 mi) | 190° |
| Sunrise | yes | 97200, 48000 | 1 | 7,564 | 26,452 ft (5.01 mi) | 59° |
| Hillsboro | yes | 43200, 44000 | 0 | 5,317 | 32,733 ft (6.20 mi) | 287° |
| Peaksburg | no | 92400, 29600 | 1 | 3,840 | 18,538 ft (3.51 mi) | 105° |
| Evensville | no | 93600, 44000 | 1 | 5,121 | 21,368 ft (4.05 mi) | 63° |
| Greenfield | no | 48000, 12000 | 0 | 3,608 | 34,712 ft (6.57 mi) | 230° |
| Happy Valley | no | 37200, 28800 | 0 | 5,587 | 37,721 ft (7.14 mi) | 261° |
| Meadowland | no | 18000, 44000 | 0 | 5,920 | 57,306 ft (10.85 mi) | 280° |
| Skyview | no | 14400, 54400 | 0 | 4,328 | 63,334 ft (12.00 mi) | 288° |

Only the three towns whose `terrainType` is Foothills are drawn, because both zones are
Foothills (`simulation.ts:620`; `presets.ts:122-130`). **The outcome payload still reports
all nine** (`simulation.ts:667-675`). A learner model reading `towns` for this rung must
filter to Rolling Rock, Sunrise and Hillsboro or it will reason about towns the student
cannot see. Hillsboro sits inside an island patch (see 5.3).

**Rung 9 (`a4p4`).** Three sparks at (50000, 40000) ft: normalised (0.4167, 0.5), grid
(100, 80), zone 1 (Foothills/Shrub/None), elevation 6,352 ft, not on a river or island.
Wind 100° blows toward 280° (west, slightly north).

| Town | Position (ft) | Zone | Elevation (ft) | Distance | Bearing |
|---|---|---|---|---|---|
| Skyview | 14400, 54400 | 0 Mountains | 14,745 | 38,402 ft (7.27 mi) | 292° — close to straight downwind |
| Rolling Rock | 72000, 20000 | 1 Foothills | 2,543 | 29,732 ft (5.63 mi) | 132° |
| Evensville | 93600, 44000 | 2 Plains | 706 | 43,783 ft (8.29 mi) | 85° — upwind |

**Rung 10 (`a4p6`).** Three sparks at (35000, 31000) ft: normalised (0.2917, 0.3875), grid
(70, 62), zone 0 (Mountains/Forest/Mild), elevation 6,261 ft, not on a river or island.
Wind 265° blows toward 85° (east).

| Town | Position (ft) | Zone | Elevation (ft) | Distance | Bearing |
|---|---|---|---|---|---|
| Hillsboro | 48000, 24000 | 1 Foothills | 7,093 | 14,765 ft (2.80 mi) | 118° |
| Peaksburg | 24000, 44000 | 0 Mountains | 11,940 | 17,029 ft (3.23 mi) | 320° — upwind |
| Meadowland | 96000, 52000 | 2 Plains | 706 | 64,514 ft (12.22 mi) | 71° — near downwind, far |

**Rung 11 (`a5p5`).** No preset sparks. Towns:

| Town | Position (ft) | Zone | Elevation (ft) | Note |
|---|---|---|---|---|
| Skyview | 14400, 54400 | 0 Mountains | 14,745 | |
| Happy Valley | 48000, 42400 | 1 Foothills | 5,596 | inside an island patch (see 5.3) |
| Rolling Rock | 72000, 20000 | 1 Foothills | 2,543 | |
| Evensville | 93600, 44000 | 2 Plains | 706 | |
| River Run | 96000, 8000 | 2 Plains | 549 | south of the river: not connected to the rest of the map through orthogonally adjacent non-river cells, but connected through diagonal ones. Whether fire crosses there was not determined. |

### 3.5 Terrain under each rung

**(computed)**; elevation statistics exclude the outer ring.

| Rungs | Heightmap | Zone 0 min / mean / max (ft) | Zone 1 | Zone 2 | Island patches |
|---|---|---|---|---|---|
| 1, 2 | `plains-plains` | 157 / 608 / 1,098 | 157 / 611 / 1,022 | — | **0** |
| 3, 5, 7 | `mountains-mountains` | 1,096 / 7,211 / 15,982 | 1,098 / 8,634 / 19,450 | — | 11 |
| 4 | `plains-plains-plains` | 157 / 557 / 941 | 346 / 720 / 1,098 | 157 / 550 / 941 | **0** |
| 6, 9, 10, 11 | `mountains-foothills-plains` | 863 / 6,993 / 15,982 | 706 / 4,970 / 10,001 | 157 / 637 / 2,455 | 13 |
| 8 | `foothills-foothills` | 1,333 / 4,901 / 8,078 | 1,304 / 4,752 / 8,000 | — | 16 |

On rungs 1, 2, 5 and 7 the terrain is editable, so the heightmap and island file change if
the student changes a zone's terrain type (`data-loaders.ts:10-16`).

Zone sizes differ slightly: 19,360 and 19,040 cells with two zones; 12,960, 12,800 and
12,640 with three **(computed)**. `burnPercentage` is per zone, so this matters only when
comparing acres.

### 3.6 Where `rungs.json` and upstream disagree

1. **Rung 11 rule set "54" does not exist upstream.** `U/src/hazbot/rule-sets/index.ts:16-27`
   exports ten rule sets: 23, 24, 25, 32, 33, 34, 35, 41, 44, 46. Upstream removed Hazbot
   from Activity 5 page 5 by curriculum decision ("54 has no successor",
   `U/LOGGED-EVENTS.md:141-146`) and lists the tab as 55, excluded
   (`U/docs/hazbot-validation/localhost-urls.md:28-36`). `rungs.json` records
   `"ruleSet": "54"`.
2. **Rung 8 preset and sparks differ from upstream's URL table.**
   `U/docs/hazbot-validation/localhost-urls.md` (tab 41 row) gives `preset=defaultTwoZone`
   with no `sparks`. `rungs.json` gives `defaultTwoZoneFixedTerrain` with
   `sparks=[[74500,34420],[74500,34420]]`. The `rungs.json` version matches what
   `U/specs/WM-4-hazbot-new-wf-presets.md:53-74` intended for the page, so the upstream table
   looks stale rather than `rungs.json` wrong. `rungs.json` is checked against the sequence
   file by `apps/activity/src/rungs/rungs.test.ts`.
3. **Rung 8 spark coordinate differs from upstream's spec by a few feet.** WM-4 records
   `[74510, 34414]` (`U/specs/WM-4-hazbot-new-wf-presets.md:70-74`); `rungs.json` has
   `[74500, 34420]`. Both fall in grid cell (149, 68), so the ignition cell is the same.
4. **`showZoneLines` is on every rung in `rungs.json` and on none of upstream's listed
   URLs.** It is a valid key (`config.ts:233`) and display-only.
5. **`hazbotRules` is deliberately absent** from every rung's params
   (`apps/activity/src/rungs/rungs.ts:7`), where upstream's URLs carry it. Upstream's own
   Hazbot button and question gating therefore never appear (`bottom-bar.tsx:260`;
   `interactive-state.ts:21-23`).

Corrections to `docs/research/pedagogy/7-simulation-progression.md`, from the same reading:

- It gives wind as "2 mph", "4 mph", "6 mph" (rows 8–11). Those are the URL values. The
  student sees **10, 20 and 30 MPH** (`simulation-info.tsx:34`, `49`; see 4.4). 30 is the
  top of the slider.
- Row 4 says "forest-with-suppression on". The flag is on by default, but the option is
  offered only on Mountains zones (`vegetation-selector.tsx:16-28`) and rung 4 is three
  fixed Plains zones. The student cannot select it there.
- Its statement that "what each preset contains" is uncatalogued is closed by this document.

---

## 4. Enumerations, scales, units

### 4.1 Terrain (`U/src/types.ts:52-74`)

| Value | Enum | Logged label | On-screen label |
|---|---|---|---|
| 0 | `Plains` | "Plains" | "Plains" |
| 1 | `Foothills` | "Foothills" | **"Hills"** |
| 2 | `Mountains` | "Mountains" | "Mountains" |

### 4.2 Vegetation (`U/src/types.ts:16-50`)

| Value | Enum | Logged label | On-screen label | Abbreviated |
|---|---|---|---|---|
| 0 | `Grass` | "Grass" | "Grass" | "Grass" |
| 1 | `Shrub` | "Shrub" | "Shrub" | "Shrub" |
| 2 | `Forest` | "Forest" | "Forest" | "Forest" |
| 3 | `ForestWithSuppression` | "Forest With Suppression" | "Forest with Suppression" | "Forest w Suppr." |

### 4.3 Drought (`U/src/types.ts:76-88`)

| Value | Enum | Label (logged and shown) | Fuel moisture: Grass / Shrub / Forest / FwS |
|---|---|---|---|
| 0 | `NoDrought` | "No Drought" | 0.1275 / 0.255 / 0.17 / 0.2125 |
| 1 | `MildDrought` | "Mild Drought" | 0.09 / 0.18 / 0.12 / 0.15 |
| 2 | `MediumDrought` | "Medium Drought" | 0.0525 / 0.105 / 0.07 / 0.0875 |
| 3 | `SevereDrought` | "Severe Drought" | 0.015 / 0.03 / 0.02 / 0.025 |

Moisture values are `moistureLookups` (`U/src/models/zone.ts:11-16`). The wizard header
reads "Drought Index" (`drought-selector.tsx:22`). The `ZoneUpdated` log event names the
field `moisture` (`terrain-panel.tsx:198`).

### 4.4 Wind scaling

- Screen speed = model speed ÷ `windScaleFactor` (0.2). The slider runs 0–30 in steps of 1
  and writes `value × 0.2` to the model (`wind-circular-control.tsx:58-69`, `100-103`).
- The engine treats the model value as miles per hour: `wind.speed × 88` ft/min
  (`get-fire-spread-rate.ts:152`). So "30 MPH" on screen drives the fire as 6 mph. The
  code comment gives the reason: the model is very sensitive to wind
  (`config.ts:217-218`).
- **Three different scales reach the logs.** `WindUpdated { speed }` carries the screen
  value (`wind-circular-control.tsx:66`). `SimulationStarted.wind.speed` carries the model
  value, with `scaleFactor` beside it (`bottom-bar.tsx:325-329`). `SimulationStarted.windSpeed`
  is the resolved config's starting value in model units, not the wind the run used.
- Direction is where the wind comes from, in degrees, 0 = north, 90 = east
  (`types.ts:93-95`). Fire is pushed the opposite way.

### 4.5 Burn index, labelled "Fire Intensity" on screen (`U/src/models/cell.ts:93-124`)

A cell's burn index comes from the highest spread rate (ft/min) with which fire reached it.

| Vegetation | Low | Medium | High |
|---|---|---|---|
| Grass | < 45 | ≥ 45 | never |
| Shrub | < 10 | 10 to < 50 | ≥ 50 |
| Forest | < 25 | ≥ 25 | never |
| Forest with Suppression | < 12 | 12 to < 40 | ≥ 40 |

The scale shows three swatches labelled "Low" and "High" at the ends
(`fire-intensity-scale.tsx:9-26`).

### 4.6 Units

| Quantity | Unit | Citation |
|---|---|---|
| Positions in config, sparks, model API | feet | `config.ts:13-31` |
| Positions in logs (`SparkPlaced`, `Helitack`, fire line events, `SimulationStarted.sparks`) | fraction of model width and height, 0–1 | `LOGGED-EVENTS.md:6`; `simulation.ts:366-367` |
| Model time | minutes; 1,440 per day | `fire-engine.ts:7` |
| Clock on screen | whole days and hours | `app.tsx:87-88`, `107-109` |
| Graph, `burnRates`, `maxBurnRate` | thousands of acres; thousands of acres per hour | `chart-store.ts:6-9`; `simulation.ts:637-655` |
| `burnedAcres` | acres | `simulation.ts:634-635` |
| Spread rate | ft/min | `get-fire-spread-rate.ts:105` |
| Elevation | feet | `data-loaders.ts:44` |

---

## 5. Facts for a learner model

### 5.1 Do the defaults already give a comparison?

"Differs between zones by default" compares the zones' configured terrain, vegetation and
drought only. Wind is one value for the whole map (`simulation.ts:389-392`), so wind can
never be compared between zones in a single run.

| # | Target variable (per `7-simulation-progression.md`) | What differs between zones by default | Is the default state a fair test of the target? |
|---|---|---|---|
| 1 | Drought | Nothing. Both zones Plains/Shrub/Mild. | No: it is control against control. The student must change drought in one zone and nothing else. Terrain and vegetation are also editable here, so confounds are available. |
| 2 | Wind | Nothing. | Not a between-zone test at all. The comparison is across runs. With identical zones, each run gives two replicates of one wind condition, provided the sparks are placed alike. |
| 3 | Spark position on a slope | Nothing configured. Terrain locked. | Depends entirely on where the student puts the two sparks. The zones' relief is not the same: zone 1 is higher (mean 8,634 ft, max 19,450 ft) than zone 0 (7,211 ft, 15,982 ft) **(computed)**. |
| 4 | Vegetation | Nothing. Three zones Plains/Grass/Mild. | No by default; the student must set three vegetations. Terrain is locked and wind starts at 0, so vegetation can be isolated if drought is left alone. Zone 1 is slightly higher ground than zones 0 and 2 **(computed)**. |
| 5 | Forest against Forest with Suppression | Nothing. Both zones Mountains/Shrub/Mild. | No by default; the student must set Forest in one zone and Forest with Suppression in the other. Terrain is editable; leaving Mountains removes the suppression option. |
| 6 | Fire intensity | **Terrain only**: Mountains, Foothills, Plains, all Shrub/Mild. | The defaults are a clean terrain comparison if one spark goes in each zone. For the page's open goal (highest intensity) there is no single target variable. |
| 7 | Tree survival | Nothing. As rung 5. | As rung 5. Only `Forest` cells can be drawn as survivors; `ForestWithSuppression` cells never are (`cell.ts:89-91`). |
| 8 | Risk under a fixed setup | **Vegetation and drought together**: Grass/Medium against Shrub/Mild, both Foothills. | Not a zone comparison: both sparks are one point in zone 1. The intended reading is across repeated runs. Between zones the default is confounded. |
| 9 | Fire lines and helitacks | **Terrain only**: all Shrub/No Drought. | Not a zone comparison: three sparks at one point in zone 1. The fair test is tool against no tool across runs, same setup. |
| 10 | Protecting a town | **Terrain, vegetation and drought**: Mountains/Forest/Mild against Foothills and Plains Shrub/Medium. | As rung 9, against a baseline run. |
| 11 | Severe drought, with and without tools | Terrain only at start: all Shrub/No Drought. | The page asks for all zones at Severe; then terrain is the only between-zone difference and the comparison is across runs. Spark position is free and must match between the two runs for the comparison to hold. |

Because sparks are unconstrained (3.1), "one spark per zone" is something to check in the
`SimulationStarted.sparks[].zoneIdx` values, not something to assume.

### 5.2 Expected spread rates **(computed)**

Flat ground, in the direction of fastest spread, ft/min, from a port of
`get-fire-spread-rate.ts:107-194`. Slope raises these. Columns are wind as shown on screen.

| Vegetation | Drought | 0 MPH | 10 MPH | 20 MPH | 30 MPH |
|---|---|---|---|---|---|
| Grass | None | 4.5 | 14.6 | 34.6 | 61.4 |
| Grass | Mild | 8.1 | 26.2 | 61.8 | 109.8 |
| Grass | Medium | 9.9 | 32.1 | 76.0 | 134.9 |
| Grass | Severe | 15.9 | 51.6 | 122.0 | 216.5 |
| Shrub | None | 1.4 | 7.9 | 18.4 | 31.2 |
| Shrub | Mild | 2.7 | 15.0 | 34.8 | 59.1 |
| Shrub | Medium | 3.6 | 19.9 | 46.3 | 78.6 |
| Shrub | Severe | 6.5 | 35.7 | 83.1 | 141.2 |
| Forest | None | 0.12 | 1.1 | 2.8 | 4.9 |
| Forest | Mild | 0.22 | 2.1 | 5.1 | 8.9 |
| Forest | Medium | 0.28 | 2.6 | 6.5 | 11.2 |
| Forest | Severe | 0.46 | 4.4 | 10.8 | 18.8 |
| Forest with Suppression | None | 0.62 | 4.2 | 9.4 | 15.5 |
| Forest with Suppression | Mild | 1.2 | 7.8 | 17.5 | 29.0 |
| Forest with Suppression | Medium | 1.5 | 10.1 | 22.7 | 37.6 |
| Forest with Suppression | Severe | 2.6 | 17.5 | 39.5 | 65.3 |

Readings that follow, on flat ground only:

- Order of spread at any drought and wind: Grass > Shrub > Forest with Suppression > Forest.
- With no wind on flat ground, nothing reaches Medium intensity in Shrub (needs 10) or
  Forest (needs 25). Rungs 1 and 4 at their defaults produce Low-intensity fires throughout.
- On flat ground Forest never reaches Medium within the settings a student can reach
  (maximum 18.8). Forest with Suppression reaches High only at Severe drought with strong
  wind. Slope can change both.
- Shrub at Medium drought and 30 MPH (rung 10, zones 1 and 2) is 78.6: High. Fire lines do
  not hold against High (5.3).

### 5.3 What is stochastic, and what controls it

| Source | Mechanism | Controlled by | When it is re-rolled | Citation |
|---|---|---|---|---|
| Unburnt islands | Each grey patch in the islands image is made non-burnable with probability 0.5, one draw per patch. | `unburntIslandProbability`; `unburntIslands` | Whenever cell data is rebuilt: page load, **Clear All**, and **OK! in Setup**. **Not on Restart**, which only resets each cell's fire state. | `data-loaders.ts:49-76`; `simulation.ts:410-458`, `517-523`, `810-817`; `cell.ts:131-140` |
| End of low-intensity fire | At each new model day, with probability 0.6 (day 1), 0.6 (day 2), 0.7 (day 3), 0.8 (day 4), 1.0 (day 5), a flag is set for the rest of the run. After that, a newly ignited cell whose burn index is Low does not spread fire. | Hard-coded table; no config field | Every run | `fire-engine.ts:9-16`, `150-158`, `197-199` |
| Fire survivors | When a `Forest` cell with Low burn index finishes burning, it is drawn as surviving with probability 0.1. Display only: the cell still counts as burnt. | `fireSurvivalProbability` | Every run | `fire-engine.ts:181-185`; `cell.ts:89-91`; `view-3d/terrain.tsx:121` |
| Wind change | A mid-run change to a random direction and speed. | `changeWindOnDay`, `newWindDirection`, `newWindSpeed` | **Off on all eleven rungs** (`changeWindOnDay` undefined) | `simulation.ts:584-604` |
| Frame timing | The time step depends on real frame duration, capped at `maxTimeStep`. Ignition times are computed, not stepped, so the effect on the burn pattern should be small; it was not measured. | `maxTimeStep`, `modelDayInSeconds`, Speed control | Every run | `simulation.ts:55-74`, `546-568` |

Consequences:

- **Rungs 1, 2 and 4 have no islands** at their default terrain **(computed: the two plains
  island images contain no grey patches)**. Their only randomness is the day-boundary draw.
  Rungs 1 and 2 gain islands if the student changes terrain.
- **Replicates made with Restart share one island pattern; replicates made with Clear All or
  a page reload do not.** For rung 8 ("run three times"), which button the student uses
  between runs changes how much the outcomes can vary.
- **A town inside an island patch cannot be reported burned on loads where that patch is
  active**, because its cell is non-burnable (`cell.ts:66-68`; `simulation.ts:667-675`).
  That applies to Hillsboro on rung 8 and Happy Valley on rung 11 **(computed)**: each has
  a 0.5 chance per load of being unburnable regardless of what the fire does.
- A spark placed on an active island removes that whole island when the run starts. It
  stays removed across Restart, until cell data is next rebuilt (Clear All, OK! in Setup,
  page load) (`fire-engine.ts:116-123`, `132-148`; `cell.ts:131-140`).
- The day-boundary rule means slow, low-intensity fires usually stop within a few model
  days whether or not fuel remains. Final burned area for such fires varies run to run even
  with an identical setup; rate of spread early in the run does not.

**Fire crossing a fire line is not random.** A fire-line cell blocks spread unless the
burning source cell's burn index is High (`cell.ts:126-129`; `fire-engine.ts:200-202`).
Grass and Forest never reach High, so lines always hold against them. Rivers and active
islands block at every intensity (`cell.ts:66-68`). Spread is blocked when a non-burnable
cell lies on the straight line between two cells up to 2.5 cells apart
(`fire-engine.ts:18-29`, `36-71`).

### 5.4 What the outcome payload reports

`SimulationEnded` carries `{ reason, outcome }`; `SimulationStopped` carries `{ outcome }`
(`U/LOGGED-EVENTS.md:13-14`; `interactive-state.ts:77-88`; `bottom-bar.tsx:284-286`,
`379-381`). `outcome` is built by `getOutcomeData` (`simulation.ts:626-683`).

| Field | Meaning |
|---|---|
| `reason` | `"ByItself"` (fire burned out), `"SimulationRestarted"`, `"SimulationReloaded"` (Clear All), `"TopBarReloadButtonClicked"`. A run ended by Restart or Clear All before burn-out is a truncated run. |
| `outcome.durationMinutes`, `durationHours` | Model time elapsed, 4 decimals (`simulation.ts:627-628`). |
| `outcome.zones[].zoneIndex` | 0-based zone. |
| `outcome.zones[].burnPercentage` | Percent of the zone's cells that ignited, 4 decimals. The denominator is every cell in the zone, including river, island and edge cells (`simulation.ts:233-236`, `445-449`, `631-632`). |
| `outcome.zones[].burnedAcres` | Ignited cells × 5.739 acres (`simulation.ts:633-635`). |
| `outcome.zones[].burnRates` | Thousands of acres per hour, one entry per sampled hour, index 0 = hour 1 (`simulation.ts:637-655`). |
| `outcome.zones[].maxBurnRate`, `timeOfMaxBurnRate` | Largest entry and the hour it occurred (`simulation.ts:649-652`). |
| `outcome.towns[]` | `{ name, burned }` for **every town in the config, drawn or not**. `burned` is true when the cell under the town is burning or burnt at the moment of the event (`simulation.ts:667-675`). |

Not in the outcome: when a town burned, fire intensity or burn index, surviving trees,
which islands were active, the wind, fire-line or helitack use. Setup and tools come from
other events: `SimulationStarted` (resolved config, plus the run's actual `zones` as labels,
`wind`, `sparks` with `zoneIdx` and `tpi`, `towns`, `fireLineMarkers`, speed;
`bottom-bar.tsx:298-334`), `ZoneUpdated`, `WindUpdated`, `SparkPlaced`, `FireLineAdded`,
`Helitack` (`LOGGED-EVENTS.md:27-53`).

Two cautions read from the code, not tested:

- A burning cell that a helitack drop returns to unburnt is not subtracted from the burned
  count, and counts again if it re-ignites (`simulation.ts:789-792`; `fire-engine.ts:186-196`).
  `burnPercentage` and `burnedAcres` can therefore overcount on rungs 9–11.
- `SimulationStarted` is logged on every press of Start, including a resume after a pause or
  after arming a fire line (`bottom-bar.tsx:280-336`). It is not one event per run.

---

## 6. Gaps

**Not verified in a running simulation.** Everything above. In particular: whether preset
sparks can in fact be dragged before Start (3.3); which way the camera faces, so whether
"east" is screen-right (3.4); whether fire crosses the river at diagonal segments, which
decides whether River Run on rung 11 can burn from a spark north of the river (3.4).

**Computed, not read.** Zone boundary columns, cell counts, elevations, island counts and
membership, river extent, distances, bearings, spread rates. The scripts were not kept.

**Referenced but not found or not read.**

- The "Wildfire Hazbot Feedback Tables" spreadsheet and its SIMINIT sheet, which upstream
  cites as the authority for each page's initial condition
  (`U/specs/WM-4-hazbot-new-wf-presets.md:17-21`). It is external (Google Sheets) and was not
  consulted. No upstream URL for Activity 5 page 5 was found in
  `U/docs/hazbot-validation/localhost-urls.md`.
- `docs/inputs/concord-sequence-830.json`, the source of `rungs.json`, was not opened;
  `rungs.json` was taken as given.
- `U/specs/WM-4-hazbot-new-wf-presets.md` beyond line 95, including the resolutions of its
  open questions Q1, Q3 and Q5.

**Upstream files not read** (so nothing here rests on them): `src/models/saved-state.ts`,
`src/models/fire-line-placement.ts`, `src/log.ts`, `src/components/graph.tsx` (grep only),
`src/components/speed-control.tsx`, `src/components/vertical-selectors.tsx`,
`src/components/zone-selector.tsx`, `src/components/terrain-summary.tsx`,
`src/components/view-3d/terrain.tsx` (lines 100–130 only), `view-3d/view-3d.tsx`,
`view-3d/zone-lines.tsx`, `view-3d/terrain-shader.ts`, `src/charts/**`, all of
`src/hazbot/**` except `rule-sets/index.ts`, `wildfire/derive-defaults.ts` and
`wildfire/hazbot-available.ts`, every `*.test.*` file, `cypress/**`, `README.md` (grep
only), `CHANGELOG.md`, `docs/hazbot-validation/2x.md`–`46.md`.

**In this repo, not read:** `docs/research/pedagogy/4-activity-sequence.md`,
`3-publications.md`, `INVENTORY.md`, `apps/activity/src/rungs/rungs.test.ts` (grep only),
`apps/activity/src/sim-frame.ts` (grep only).
