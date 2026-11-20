# Hazbot avatar — inventory of what Concord has built

Written 2026-11-19 from read-only clones. Nothing was forked, pushed, or opened
upstream. On 2026-11-19 the work moved to its own local repository at
`/Users/chaddorsey/Dropbox/dev/hazbot`; this file sits at its root.

Sources read (all public, all MIT):
- `github.com/concord-consortium/wildfire-model` @ `10193cc` (`package.json` says `1.7.0`; `git describe` says `v1.7.0-11-g10193cc`, i.e. eleven commits after the `v1.7.0` tag. Observed in the clone on 2026-11-20 by Unit 0; "v1.7.0" alone was imprecise)
- `github.com/concord-consortium/coachmarks` @ `ace70bc` (0.0.1-pre.13)
- `github.com/concord-consortium/activity-player` (shallow)

## Where Hazbot lives

There is no `hazbot` repo. Hazbot is a feature inside `wildfire-model`, built by
Doug Martin between June and October 2026 (PRs #118-#156, Jira WM-*). Three layers:

| Layer | Where | State |
|---|---|---|
| Analysis engine | `wildfire-model/src/hazbot/engine/` (~13k lines with rule-sets and tests) | Feature-complete. Host-agnostic BY LINT RULE: `engine/.eslintrc.js` forbids imports from outside the directory, forbids mobx, forbids react-dom. Slated for extraction as `@concord-consortium/analysis-engine` (`src/hazbot/TBD.md` §8) |
| Wildfire bridge | `wildfire-model/src/hazbot/wildfire/` | `translate`, factor variables, sim-props, tour map, feedback levels 1-3 |
| Coach marks | separate repo + npm `@concord-consortium/coachmarks` | 52 commits, sole author Doug Martin. Popover/pointer/tour library on `@floating-ui/react`. Themes: `hazbot`, `codap`. Brought to CODAP parity 2026-11-13 (CODAP-1500) |

`src/hazbot/TBD.md` §5 ("Student-facing UI is missing") is STALE: the button,
feedback popover, tours and escalation have all shipped since it was written.

## The avatar today

`wildfire-model/src/components/hazbot-button.tsx` (389 lines). A MUI button in
the bottom bar showing three stacked SVGs — `hazbot-back.svg` (28 KB),
`hazbot-eyes.svg`, `hazbot-blinks.svg` in `src/assets/bottom-bar/`. Its only
animation is a blink on a recursive `setTimeout` and a CSS pulse when feedback
is ready. Not rigged, not 3D, does not move. Clicking it opens a coachmarks
popover whose body is the matched category's `feedback` text.

## The seams an avatar can attach to

1. **`src/log.ts` is the single spine.** Every logged event goes to LARA, to the
   log-monitor sidebar, and to `engine.consume({name, data, at})`. Anything that
   wants to be aware of the student subscribes here or to the engine.
2. **Engine snapshot.** `engine.subscribe` / `getSnapshot`, and
   `computeCategorySelectionForEngine()` giving `{best, current, used}`.
3. **Coachmarks handle.** `createCoachmarksEngine()` returns an `EngineHandle`;
   tours are arrays of `EngineStep` built by `hazbot/wildfire/build-tour.ts`.
4. **Anchor test ids.** `hazbot/wildfire/anchor-testids.ts` is a typed, closed
   list of ten `data-testid`s tours may point at.

## The Activity Player boundary

Exactly two files import `@concord-consortium/lara-interactive-api`:
`src/log.ts` and `src/interactive-state.ts`. The latter returns immediately
when `!inIframe()`. So wildfire-model with Hazbot runs standalone, and the AP
contract is: log events out, interactive state out, `questionGating` /
`unlockQuestions` out (AP-76, activity-player PRs #591, #593).

## Relevant mismatches with codap-spirit-animal

- wildfire-model already ships `three@0.153.0` with `@react-three/fiber` for the
  terrain; spirit-animal uses `three@^0.185.1`, no React.
- wildfire-model is React 18 + MobX + webpack + TypeScript + Jest;
  coachmarks is React 18 + vitest + tsup. spirit-animal is plain ES modules + Vite.
- Dot observes CODAP through a plugin API and acts by synthetic input into an
  iframe. Hazbot is INSIDE the simulation's own React tree — no iframe, no
  injection needed to point at or drive the sim.

## Concord's own progression of simulation controls (added 2026-11-19)

Source: the public sequence "Wildfire Module with Hazbot (26-27)",
`https://authoring.concord.org/api/v1/sequences/830.json`, fetched read-only on
2026-11-19 and saved as `docs/inputs/concord-sequence-830.json`. Five activities,
43 pages, 11 of which embed the simulation. Every embed is
`wildfire.concord.org/branch/master/index.html` plus URL parameters.

The `hazbotRules` number is activity digit + page digit (rule-set 23 = Activity 2,
page 3). Rule-set 54 is requested by Activity 5 page 5 but has no rule-set: upstream
removed that page's Hazbot deliberately because it is a performance assessment
(`wildfire-model/LOGGED-EVENTS.md:141-146`; documented upstream, so not a gap to
fill. Checked 2026-11-20 in the Unit 0 clone).

| Page | Title | Preset | Zones | Fire line | Helitack | Severe drought | Suppressed forest | Burn index | Other |
|---|---|---|---|---|---|---|---|---|---|
| A2 P3 | Not all wildfires behave the same way | plainsTwoZone | 2, plains, shrub | off | off | off | off | off | |
| A2 P4 | Red Flag Warning | plainsTwoZone | 2, plains, shrub | off | off | off | off | off | |
| A2 P5 | The lay of the land | mountainTwoZoneFixedTerrain | 2, mountains, fixed heightmap | off | off | off | off | off | |
| A3 P2 | Natural Vegetation | threeGreenZonePlains | 3, plains, grass | off | off | off | on | off | |
| A3 P3 | Back to Suppression | mountainTwoZone | 2, mountains | off | off | off | on | off | |
| A3 P4 | Fire Intensity | shrubThreeZone | 3, mixed terrain | off | off | off | on | on | |
| A3 P5 | Standing through fire | mountainTwoZone | 2, mountains | off | off | off | on | on | |
| A4 P1 | Estimating risk | defaultTwoZoneFixedTerrain | 2, towns | off | off | off | on | off | wind and sparks preset |
| A4 P4 | Fighting fires | townsThreeZone | 3, towns | on | on | off | on | off | wind and sparks preset |
| A4 P6 | The Concord Wildfire | dryTownsThreeZone | 3, towns, drier | on | on | off | on | on | wind and sparks preset |
| A5 P5 | Future wildfire risk | fiveTownsThreeZone | 3, five towns | on | on | on | on | on | wind preset |

How Concord varies the experience: five feature switches (`fireLineAvailable`,
`helitackAvailable`, `severeDroughtAvailable`, `forestWithSuppressionAvailable`,
`showBurnIndex`), the preset (zone count, terrain, vegetation, towns), and preset
wind and sparks. What it never varies: Spark, Start, Restart, Reload, Setup, the
wind control and the chart are present on every page. Each page's focus variable
(drought, wind, terrain) is set by the page's instructions and its rule-set, not
by hiding the other setup controls.

Configuration is read from the URL when the simulation is constructed.
`SimulationModel.load(presetConfig)` cannot change rung in place: URL parameters
always overlay the passed config (`src/config.ts:321-328`) and `config` is not
observable (`src/models/simulation.ts:80`). A rung change reloads the iframe.

## Corrections made by Unit 0 (2026-11-20)

- **The camera is NOT reachable with zero upstream changes.** The plan's pass-2
  claim that it is was wrong. `window.debugCamera` is assigned only by `CameraDebugTracker`, which `View3d`
  mounts only when `config.cameraSettings` is true (`src/components/view-3d/view-3d.tsx`,
  the `{cameraSettingsEnabled && <CameraDebugTracker .../>}` line); the default is
  false (`src/config.ts`), and turning it on adds a debug panel and enables panning.
  Patch `0001-expose-camera.patch` therefore publishes `window.hazbotCamera` and
  `window.hazbotCameraControls` unconditionally.
- **The default terrain has no colour hook.** Per-cell colours are computed inside
  `updateColors` in `terrain.tsx`, and the textured shader path composites fire in the
  fragment shader. Patch `0002-highlight-hook.patch` adds the hook for both.
- Build note: upstream installs with `npm ci --legacy-peer-deps` (its CI does the
  same); plain `npm ci` fails with ERESOLVE on `react-chartjs-2`'s React 17 peer range.
