---
title: "feat: pointing at named places on the flood map (vocabulary, locator, off-screen behaviour, the map's tour)"
type: feat
status: active; unit N0 started 2026-12-05
date: 2026-12-04
---

# feat: pointing at named places on the flood map

**Draft, written 2026-12-04 by a subagent of the session orchestrating plan 012, from a read-only
study of the git worktree `/Users/chaddorsey/.hazbot-worktrees/claims-map` (branch `claims-map`, HEAD
`eb9bfc0`) and of the git-ignored upstream clone `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model`
(HEAD `ceaccef`, the pin `083868b` plus `patches/flooding-model/0001-expose-camera.patch`). Proposed
repository path: `docs/plans/2026-12-04-013-feat-flood-map-pointing-plan.md` (no file under
`docs/plans/` in the main checkout or any worktree under `~/.hazbot-worktrees/` used 013 when this was
written). It governs nothing until the owner answers "Owner decisions needed first". Nothing in it has
been executed. No test, browser, network or model call was run to write it.**

**The goal in one sentence:** give Hazbot (and any script, tour or menu move) a small, verified
vocabulary of named places on the flood map that `lookAt`, `pointAt` and `moveTo` can reach wherever
the student's camera currently shows them, with a stated, recorded behaviour when a place is off the
map's view, without Hazbot or our code ever moving the flood map's camera or operating the simulation.

**Started 2026-12-05 (the orchestrator, Claude Fable 5.2).** Asked whether to use the open browser queue for this
plan's first unit, the owner answered "yes". Amendments in force: (1) the base is branch `flood-chooser` at the commit
this note is in (it holds `main` = `8a55913` plus plan 014's flood chooser, which the owner ordered to run before this
plan, and plan 015's new flood statements), not `main`; (2) the worktree is `~/.hazbot-worktrees/flood-map`, branch
`flood-map`; (3) the owner's answers of 2026-12-04 are in "Owner's answers" below (D1 no, D2 as recommended, D3
refuse and record why, D4 no; the place names are not yet approved), so unit N3 is not needed; (4) browser runs go
only through the gated runner script in the session scratchpad (one Playwright run on the machine at a time). Only
unit N0 is started; N1 onward wait for N0's findings and the owner's approval of the place names.

## Start here (reading order for a fresh agent)

1. This plan. Where it and a goal statement differ, this plan governs.
2. `docs/completion/S9.md` (how flood's gauge markers became pointable regions; the projection error
   measured; decisions 94(c) to 94(f)).
3. `docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`, amendment 94 (lines 378-420) and K10
   (lines 672-685): the camera is read-only; no flood patch beyond `0001`.
4. `patches/README.md` (the patch series and the rule "No second flood patch is planned: if one seems
   needed, bail out and report").
5. `docs/sims/flooding-model/INVENTORY.md` §3 (events), §5 (screen and displays, lines 280-320), §6
   (seams, lines 320-340).
6. `docs/completion/012-G14.md` and `docs/pedagogy/review/affordance-tours.md` (the flood rows; row 11 is
   the map).
7. `docs/pedagogy/store/authored/reveal-flood.json` (`named` places and the `read` items with `at`).

## Why this plan exists

In plan 012 unit G14 ("affordance tours": wordless just-in-time tours that ring a control and point
at it from home), the owner reviewed the sheet `docs/pedagogy/review/affordance-tours.md`. On the
flood `map` row (row 11, "the map itself (where the water is: along the river, higher ground, the far
bank, downstream, a protected place)", marked **No tour**) the owner wrote, verbatim:

> "We should make a plan for how to enable navigation/pointing on the flood map"

(recorded in `docs/pedagogy/store/authored/affordances-flood.json`, entry `map`, `owner.note`). Asked on
2026-12-04 whether this plan should be written, the owner answered, verbatim:

> "e) write the plan, please."

Eleven flood claims read the map (`affordances-flood.json`, entry `map`; the sheet's row 11 lists
ST-F-001, 002, 004, 019, 020, 021, 023, 028, 029, 030, 031). Today Hazbot cannot point at any place on
the map that would mean "this place", except the three gauge markers.

## What we start from (evidence; read in code unless marked otherwise)

### How pointing works today

- **Actions.** `packages/contracts/src/actions.ts`, `ACTION_SPECS` (line 377): `moveTo`, `stepTo`,
  `lookAt`, `pointAt` take a `Target` (tier `indicate`); `pulse` takes an anchor only (`anyAnchor`).
  `Target` (line 86) has four kinds: `anchor` (`AnyAnchorId`), `surface` (`home`, `prompt`, `sim`,
  `thinking`), `region` (`RegionRef = {name, index?}`), `graph` (`series`, `stretch`). **There is no
  "point" or "coordinate" target kind**; a place on a simulation must be a named region.
- **Region names** are a union across simulations (`RegionName`, `actions.ts:67`): wildfire's
  `REGION_NAMES = ["burned","burning","zone","spark","town"]` (`packages/contracts/src/sims/wildfire-model.ts:50`),
  flood's `FLOOD_REGION_NAMES = ["gauge-1","gauge-2","gauge-3"]`
  (`packages/contracts/src/sims/flooding-model.ts:78`), Connected Bio's `[]`.
- **Resolving a target** (`apps/activity/src/features/actions.ts`, `resolveTarget`, lines 685-718): an
  anchor is the centre of `bridge.anchorRect(id)`; a region is `bridge.region(ref)`, then
  `bridge.projectCell(region.centroid)`, and **only a projected point with `visible: true` is returned;
  otherwise `null`**. The realiser (`apps/activity/src/realisers/index.ts`, `locate`, lines 50-55) turns
  `null` into the refusal "`<target>` does not currently exist", recorded as `action-rejected`.
- **Projection** (`packages/sim-host/src/bridge/projection.ts`): cell → world
  `(x/(gridWidth-1)·planeWidth, y/(gridHeight-1)·planeHeight, elevation·ftToViewUnit)` → the camera's
  own `projectionMatrix` and `matrixWorldInverse`, read live each call → the canvas rectangle in the
  host page. `visible` is false when the point is behind the camera, outside near/far, **or outside the
  canvas** (`projectWorld`).
- **One-shot.** `toward()` in `realisers/index.ts` (lines 58-65) locates once, then hands the point to the
  character. A held point does **not** follow a target that moves afterwards. The S9 gauge test
  (`apps/activity/e2e/flood-actions.spec.ts:314-365`) goes home, drags the camera, and points again.
- **Tours.** `apps/activity/src/features/tour.ts`: a student act stops a tour (`isStudentAct`: any event
  ending in `Clicked`, plus a list). A rejected action does not stop a script
  (`apps/activity/src/sources/script/runner.ts:11-12`). `apps/activity/src/features/tour-ready.ts` waits
  until every region target of the tour resolves inside the frame and holds still (`SETTLE_PX = 1`), at
  most `SETTLE_LIMIT_MS = 30_000`. `apps/activity/src/features/affordance-tour.ts` plays
  `?affordance=<id>` through that machinery.

### What the flood map is (read in code and in the inventory)

- **Not a Leaflet or tile map.** It is one three.js canvas (`upstream/flooding-model/src/components/view-3d/view-3d.tsx`):
  a textured plane (street / topographic / permeability PNG, chosen in the Maps tab), a water mesh, and
  extra textured quads for the scale, the **place labels** (`placeLabelsImg`) and the **points of
  interest** (`pointsOfInterestImg`), plus levee lines and three gauge sprites. INVENTORY.md lines
  305-309.
- **The student can move the view.** drei `CameraControls` (camera-controls 2.4.1): left-drag rotates,
  right-drag trucks (pans), the wheel and middle button dolly (zoom)
  (`node_modules/camera-controls/dist/camera-controls.module.js:643-647`), within distance 1-4, polar
  0-0.45π, azimuth ±0.4π (`view-3d.tsx`; `packages/sim-host/src/sims/flooding-model/camera.ts`,
  `FLOOD_CAMERA_LIMITS`). Buttons `zoom-in`, `zoom-out`, `reset-camera` sit over the map's top left and
  are anchors in `FLOOD_ANCHORS`.
- **The host knows the live view.** Patch `0001-expose-camera.patch` sets `window.hazbotCamera` and
  `window.hazbotCameraControls` on every frame (`CameraExposer` in `view-3d.tsx`). `floodCamera`
  (`packages/sim-host/src/sims/flooding-model/camera.ts`) reads them, read-only: `target.set` and
  `update` throw. Each `projectCell` reads the camera afresh, so no view-change event is needed to point
  correctly at the moment of pointing.
- **View-change events.** The simulation logs only `ZoomInClicked`, `ZoomOutClicked`,
  `CameraResetClicked` (INVENTORY.md line 166). A drag, truck or wheel zoom logs nothing. The controls
  object itself is an event dispatcher with `update`, `control`, `controlstart`, `controlend`, `rest`,
  `sleep`, `wake`, `transitionstart` (camera-controls source, `dispatchEvent` calls). **Listening to it
  from the host needs no patch** (the object is already on `window`), but nothing in our code listens
  today, and this was not tried in a browser.
- **The map is always on screen.** Flood's layout is a fixed 50/50 split; the map is the left half and
  never hides (INVENTORY.md line 302; `apps/activity/src/sims/flooding-model/layout.ts`,
  `panel: {slides: false}`). The "Maps" tab on the right is a layer chooser, not the map. So "the map tab
  is not showing" cannot happen on flood; "the place is outside the camera's view" can.
- **Model coordinates.** The Silver City presets (`upstream/flooding-model/src/presets.ts`,
  `getSilverCityPreset`) are 8000 m × 8000 m, a 300-wide grid (`config.ts:155`), elevation 170-250 m,
  `view3dElevationMult: 3`. Each of the three cross-sections gives grid-fraction coordinates for
  `riverGauge`, `leftLevee`, `rightLevee`, `leftLandGauge`, `rightLandGauge` (e.g. gauge 1's river point
  is (187/300, 223/300)). `window.sim` exposes the cells (`isRiver`, `isRiverBank`,
  `riverBankSegmentIdx`, `baseElevation`) and `riverBankSegments` (`models/simulation.ts:73`,
  `models/cell.ts:33-36`).
- **Named places are pictures, not data.** The place labels and points of interest are PNG images, one
  set per time period (`src/public/data/{past,present,future}-maps/*_map_02_place_labels*.png`,
  `*_map_03_point_of_interest_labels.png`, 2048 × 2048). **No code or config holds a place name with a
  coordinate.** Viewed (this session, the present period's POI image only): six teal pins labelled
  Brookside University, Retirement Village, Bend Elementary, Grocery Store, Hospital, Airport. The past
  and future images were not viewed. Both layers are on by default (`models/ui.ts:95-96`) and the
  student can hide either in the Maps tab (`PlacesLayerShow/Hidden`, `POILayerShown/Hidden` events).
- **Time periods per page** (`apps/activity/src/sims/flooding-model/pages.json`): past on a1p7, a2p1,
  a2p6; present on a3p4, a4p5, a4p7, a5p2; future on a5p4, a5p5. `view3d` is absent on a5p2 (a flat map:
  S9 notes its z error was not measured).
- **The page text names places.** a4p5: "The Mayor of Silver City is planning to build levees to protect
  the hospital." (`docs/pedagogy/flooding-model/PAGES.md:1665`); a later question names Brookside
  University (`PAGES.md:1975`).

### What is pointable on the flood map today

- **The three gauge markers**, as regions `gauge-1..3` (`packages/sim-host/src/sims/flooding-model/gauges.ts`,
  `floodGaugeLocator`), present only on pages whose `tabs` list that gauge (not a1p7, a2p1). S9 measured
  on a3p4 at 1440×900: projection error 1.2 px top-down and 7.6 px at an 81° tilt; hand to marker 9.0 and
  13.2 px against a 40 px limit (`docs/completion/S9.md`, "pointAt gauge-1"); `docs/completion/point-hold.md`
  repeated it three times (9.6-13.5 px).
- **Nothing else.** The G14 sheet's row 11 says "nothing in flood's vocabulary names the map or a place on
  it". That is accurate for "the map" and for the places G3 reads, **but the gauge markers are places on
  the map and are already pointable**; G14's gauge tours chose the tab instead of the marker
  (`affordances-flood.json`, entry `gauge1`, note). This plan does not change the gauge tours.

### The places the claims read

`reveal-flood.json`, `named` entries of kind `place`, and the `read` items whose `display` is `map`:

| Place id (G3) | Plain (G3) | Claims | Can it be a fixed point on the map? |
|---|---|---|---|
| `along-the-river` | the low-lying land next to the river, along its whole length | ST-F-001, 004, 028 | Not one point. River cells are data (`cell.isRiver`); the preset's three `riverGauge` points lie on the river |
| `higher-ground` | land farther from the river and above it | ST-F-001, 004, 028 | No definition in any source; a threshold would be invented |
| `picked-spot` | the place the student predicted would flood first | ST-F-001 | No: the prediction is on an earlier, non-simulation page, not in the record |
| `protected-place` | the place the levees are meant to protect (on a4p5, the hospital) | ST-F-019, 021, 029, 031 | On a4p5, yes: the Hospital pin, if its pixel is measured |
| `far-bank` | the bank of the river across from the levees | ST-F-020, 023 | Only relative to the student's levees; a run records no bank (owner's acceptance of G10b reading 4, in `reveal-flood.json` `owner_rulings`) |
| `downstream` | land farther down the river than the levees | ST-F-030 | Only relative to the levees, and the flow direction is not in any data read here |
| `gauge-1..3` | (the gauges) | ST-F-020, 029 | Yes, already (regions `gauge-N`) |

### How wildfire does the equivalent

Wildfire's regions (`packages/sim-host/src/sims/wildfire-model/regions.ts`, `readCellState`,
`deriveRegions`) are derived from the simulation's own cell state: `zone` (each zone's cells), `burned`,
`burning`, `spark` and `town` (single cells from the model's spark and town positions in feet,
`feetToCell`). Every one comes from simulation data; none is typed in. The page refuses a region that
does not exist now. Wildfire's camera is writable (`view`, `restoreView`, with a "Back to my view"
button on our surface, `features/actions.ts` around line 730); flood's is not (plan 004 amendment
94(d)). Flood's locator follows the same shape (`SimRegionLocator` in
`packages/sim-host/src/bridge/regions.ts`: `key`, `locate`), which this plan extends.

## What "navigation" can mean (not assumed)

Hazbot and the family never operate a simulation. Three readings of "navigation/pointing on the flood
map":

1. **Point at a place wherever it is now.** The student pans, tilts or zooms; when Hazbot is asked to
   point at "the hospital", it finds where the hospital is drawn at that moment and points there. This
   uses only what exists (the live camera, `projectCell`). It does **not** by itself make a held point
   follow the map while the student moves it (today's actions are one-shot; see D4).
2. **Indicate a place that is off the view, without moving the map.** If the place is outside the
   canvas, Hazbot does something that says "over there" or "you'd need to move the view": for example a
   glance toward the edge of the map in the place's direction, or ringing the student's own
   `reset-camera` / `zoom-out` button (indicate tier; the student decides whether to press it).
3. **Hazbot or a script moves the map's view** (pans/zooms flood's camera to bring a place into view),
   as wildfire's `view` does, with a "Back to my view" button.

**Recommendation:** build (1) now; build (2) only in the form the owner chooses in D3; **do not build
(3)** in this plan. Reasons: (3) reverses plan 004 amendment 94(d), which the owner confirmed on
2026-12-01 ("Hazbot does not move flood's camera in this plan ... it would change what the student sees
in flood ... Reversible by the owner later"); the student's view is the student's own work surface, and
a camera moved by Hazbot logs no event, so the record could not tell the student's view from Hazbot's
(INVENTORY.md §3: a drag logs nothing); and the S9 camera shim refuses writes by design
(`camera.ts`, `refuse`). (3) is technically reachable without a new patch
(`stores.ui.setCameraPos`/`setCameraDistance` move the camera, INVENTORY.md lines 331-334), which is why
it must be a decision and not an accident. **(3) is owner decision D1**; if the owner chooses it, it
needs its own plan amendment and units (not written here).

### Rejected options (and why)

- **A new target kind `point` (raw map or model coordinates).** Rejected: `Target` is a pinned contract
  (`actions.ts:86`, `TARGET_KINDS`) shared by the validator, the claims menu and the snapshot schema; named
  regions already carry a centroid in cell coordinates, which is all a fixed place needs.
- **A second flood patch** (e.g. publishing place coordinates, or an event on camera change). Rejected:
  `patches/README.md` says no second flood patch is planned and to bail out if one seems needed. Nothing
  here needs one: the camera is already readable, and the controls' own events are reachable.
- **Reading place positions from `stores.ui.cameraPos`/`cameraTarget`.** Rejected: INVENTORY.md lines
  331-334 — `cameraPos` is copied only when a drag ends, `cameraTarget` is never updated.
- **Typing in place coordinates by eye** (e.g. "the hospital is about at 60 %, 65 %"). Rejected: an
  invented coordinate. Every coordinate in this plan comes from a deterministic read of the simulation's
  own image or data, recorded with the file's sha1, and is checked in the running simulation.
- **OCR of the label images to find names.** Rejected: a new dependency for six to twelve labels. The
  pin positions are found by a colour scan; the name next to each pin is read once by the measuring
  agent, recorded with a cropped image as evidence, and reviewed by the owner on a sheet.
- **A per-simulation world mapping in `bridge/projection.ts`** to remove the height error. Rejected as in
  S9 (amendment 94(e), "the owner's ruling not to"): the error is measured and recorded instead.
- **Deriving `higher-ground`, `far-bank`, `downstream` or `picked-spot` as regions in this plan.**
  Rejected for now (see the table above): each needs a definition the sources do not give, or data the
  record does not hold. They are listed in "Open questions for the owner".

## Design

### The named-place vocabulary

Proposed region names, added to `FLOOD_REGION_NAMES` (`packages/contracts/src/sims/flooding-model.ts`).
Final ids are fixed by unit N0's measurement and the owner's answer to D2; the shape is:

- **Points of interest**, one region per pin found on a period's POI image: id `poi-<slug>` from the
  label as drawn, e.g. `poi-hospital`, `poi-brookside-university` (present period, viewed). A region
  exists on a page only if that page's period image has that pin. The `poi-` prefix keeps the names from
  colliding with any wildfire name and reads well in `describeRegion`'s default case
  (`apps/activity/src/realisers/highlight.ts`: hyphens become spaces, "poi hospital"; N1 checks the
  plain wording and records it).
- **The gauge markers** stay `gauge-1..3`, unchanged in name, centroid and presence.
- **Optional (D2 option b): river points at the gauge sites**, `river-at-gauge-1..3`, from the preset's
  `crossSections[i].riverGauge` (simulation data, present on every page whether or not the gauge tab is,
  because the preset holds them). These would let a tour sweep "along the river" without inventing a
  point.

**Where coordinates come from.** POI: unit N0 runs a deterministic scan (node, `pngjs`, which the
repository already installs) over each period's `*_map_03_point_of_interest_labels.png`, finds each pin
by its colour (the colour is measured from the image, not assumed), and records the pin's dot centre in
image pixels, with the image's sha1. Image pixel → plane: `u = px/2048`, `v = 1 − py/2048` (assuming
three.js's default `flipY`; **inferred, to be measured in N0**) → world `(u·planeWidth, v·planeHeight)` →
the bridge's fractional cell `(u·(gridWidth−1), v·(gridHeight−1))`, exactly as `gauges.ts` writes a
marker's centre. The height is the bridge's own (amendment 94(e)'s accepted error).

**How a coordinate is verified against the simulation.** In the running simulation (N2), for each
place on each period's page: project the centroid with the live camera, take a screenshot of the frame,
and assert that a pixel of the measured pin colour lies within 40 px of the projected point (the 40 px
is the limit `flood-actions.spec.ts` already uses for the gauge marker). Record the measured distance.

### The coordinate path (model or image → screen)

`place table (cell-fractional centroid)` → `floodMapLocator.locate` (regions) → `bridge.region(ref)` →
`bridge.projectCell(centroid)` (live camera matrices, canvas rect, frame rect) → `{x, y, visible}` in
host-page viewport pixels → `resolveTarget` → the character. No new transform is written; the new code is
the locator and its table.

### How the view state is obtained

By reading the live camera at each resolve, as today (patch `0001`, `floodCamera`). No new patch. No
listener is needed for one-shot pointing. If the owner chooses continuous following (D4 option b), the
host may listen to `window.hazbotCameraControls`' `update`/`rest` events read-only (no patch, no write);
that is not in the base units.

### Off the view, or not drawn

- **Not drawn** (the page's period has no such pin; a gauge whose tab the page lacks): the locator does
  not return the region; the action is refused "region `<name>` does not currently exist" (unchanged
  behaviour; `flood-actions.spec.ts:466` already pins it for gauges).
- **Drawn but outside the canvas** (the student zoomed in or panned away): today also "does not currently
  exist", because `projectWorld` reports `visible: false`. D3 decides whether to keep that or add an
  indication (reading 2). Recommended: keep the refusal for now (option a); it is recorded, it never
  misleads, and a tour carries on past it (`runner.ts:12`).
- **The student hid the Places or Points-of-interest layer**: the pin is not drawn but the place still
  exists in the model. Recommended: the locator still returns POI regions (pointing at where the hospital
  is remains true), and N0 records whether the layer state is readable (`stores.ui.poiLayerEnabled`) in
  case the owner wants otherwise (open question 4).

### How tours (G14) and the claims menu would use it

- **The map's tour.** The `map` entry of `docs/pedagogy/store/authored/affordances-flood.json` gains
  `targets` (the new regions), a `tour` on wildfire's map pattern ("zone 1, then zone 2"): `lookAt
  region:<A>; pointAt region:<A>; wait 1500ms; lookAt region:<B>; pointAt region:<B>; wait 1500ms;
  clearPulse; goHome`, where A and B are two places drawn on every period's map (chosen from N0's table;
  if no POI is common to all three periods, the tour uses `river-at-gauge-*` if D2(b) is taken, and
  otherwise stays "No tour" with the reason updated). `scripts/pedagogy-affordances.mjs` regenerates
  `packages/contracts/src/claims/claim-affordances.ts` and the sheet. The owner re-reviews the regenerated
  row before the tour is offered (D6).
- **The claims menu.** `tour:affordance` (`packages/contracts/src/claims/claim-moves.ts`) is offered for a
  claim whose affordances have a tour; with a map tour, menus for the map-reading claims can gain that
  item where the menu's existing rules already offer it (which ones is computed by the regeneration, not
  asserted here) (`fixtures/claims-map/reach/*.expected.json` change by exactly those items; D5 grants the
  leave). Region targets match by name, any index (`apps/activity/src/claims/pick.ts`).
- **Per-claim places** (pointing at the hospital for ST-F-019 on a4p5) would need a table from G3's
  `at` ids to region ids per page. It is **not** built here (open question 2); the regions it would use
  are.

## Units

Models: Fable orchestrates and verifies by running the gates; Opus 5.5 for contracts, sim-host and page
code; Sonnet 5.5 for the measurement scan, tables and sheets. Each unit writes
`docs/completion/013-<unit>.md` with a "Not verified" section and the exact commands run. Order:
owner decisions → N0 → N1 → N2 → (N3 if D3 is b or c) → N4. The plan may stop after N2 with a usable
result (scripts can point at places; no tour yet).

**Where:** a new worktree `~/.hazbot-worktrees/flood-map`, branch `flood-map`, made from `main` at the
commit that contains plan 012's G14 (`packages/contracts/src/claims/claim-affordances.ts` exists and
`node scripts/pedagogy-affordances.mjs --check` exits 0). If `main` does not yet contain it when work
starts, bail out and report — do not decide which branch to start from.

### N0: Measure the flood map's places and view (no product code)

- **Goal:** record, as facts with evidence, what N1-N4 need. Measuring and recording, not setting a bar.
- **Dependencies:** owner decisions D1-D3 answered.
- **Files:** `scripts/flood-places-measure.mjs` (new, node, `pngjs`; reads the upstream clone's images,
  writes JSON); `docs/completion/013-N0.md`; `docs/completion/013-N0-data/places.json` and crops
  `docs/completion/013-N0-data/<period>-<slug>.png` (each pin with its label); a probe spec
  `apps/activity/e2e/flood-map-probe.spec.ts` (new; measurement only, presses only what a student would
  and only to move the camera as the student, as `flood-actions.spec.ts` does).
- **To record:**
  1. For each period, every pin on the POI image: dot centre (image px), pin colour (RGBA), label as
     drawn (read from the crop), image sha1. Also whether the place-labels image has pins (or only text).
  2. Texture orientation: on a present page, project the hospital's computed centroid with the live
     camera and report the screenshot pixel there and the nearest pixel of the pin colour, under both
     `flipY` assumptions. Record which holds.
  3. Projection error for two POI places, top-down and after the 350 px drag `flood-actions.spec.ts`
     uses, on a3p4 (view3d) and a5p2 (flat). Record px.
  4. Which places are inside the canvas at the default camera, at each `zoom-in` step (distance 2 →
     1.5 → 1), and after a 200 px truck (right-drag), at 1440×900.
  5. Whether `window.hazbotCameraControls.addEventListener('rest', …)` fires after a student drag
     (listen only; no write).
  6. Whether `stores.ui.poiLayerEnabled` / `placesLayerEnabled` are readable from the host.
  7. For D2(b): the three `riverGauge` points' cells and whether each cell has `isRiver === true` in
     each period.
- **Done when:** `013-N0.md` contains items 1-7, each as a measured value or the evidence that it could
  not be measured; `node scripts/flood-places-measure.mjs` run twice writes byte-identical
  `places.json`; no file under `apps/`, `packages/` or `docs/pedagogy/store/` changed except the new probe
  spec (`git diff --stat` in the note).

### N1: Vocabulary and locator

- **Goal:** places become regions through the existing region path.
- **Dependencies:** N0; D2; D5 (leave for the pinned vocabulary).
- **Files:** `packages/contracts/src/sims/flooding-model.ts` (`FLOOD_REGION_NAMES` extended);
  `packages/sim-host/src/sims/flooding-model/places.ts` (new: the place table per period, each row with
  its source image, sha1 and pixel from N0's `places.json`; `floodMapLocator` = gauges then places, a
  stable order); `packages/sim-host/src/sims/flooding-model/index.ts`;
  `apps/activity/src/sims/flooding-model/layout.ts` (`regions: floodMapLocator`);
  `apps/activity/src/sims/flooding-model/adapter.test.ts:120` (the pinned vocabulary, under D5);
  `docs/pedagogy/store/surface.json` via `node scripts/pedagogy-surface.mjs` (generated; never by hand);
  new tests `packages/sim-host/src/sims/flooding-model/places.test.ts`.
- **Test scenarios:** a fixture `sim` per period yields exactly N0's places; gauge regions are
  byte-identical to `floodGaugeLocator`'s output for the same fixture; a period without a pin yields no
  region for it; `key` changes when the period changes and not otherwise; the table's sha1s equal
  `places.json`'s.
- **Done when:** the new tests pass; every other existing unit test passes unedited, except
  `adapter.test.ts:120`'s expected list, whose only change is the appended names; `nameVocabularyOverlap()`
  (`packages/reporting/src/name-redaction.ts`) is still `[]`; `node scripts/pedagogy-surface.mjs --check`
  and `node scripts/pedagogy-check.mjs` exit 0; `git diff --exit-code -- fixtures/wildfire-model
  fixtures/flooding-model` exits 0; the replay sha1 (`REPLAY_OUT=… npm run -s replay`) equals the value in
  the last completion note on the starting commit (G14 recorded `2a61529c5f1cd0d14aecd0c99046b66b5d2423a1`).

### N2: Pointing at places in the browser

- **Goal:** prove pointing at places works, before and after the student moves the camera.
- **Dependencies:** N1.
- **Files:** `apps/activity/e2e/flood-places.spec.ts` (new); `docs/completion/013-N2.md`.
- **Test scenarios (a4p5, present, 1440×900, as `flood-actions.spec.ts` sets up):** for two places
  measured in N0: (i) the projected point has a pixel of the pin colour within 40 px; (ii) `moveTo` then
  `pointAt region:<place>` ends with the hand within 40 px of the pin (pose settled as
  `flood-actions.spec.ts` waits); (iii) the same after the test drags the camera 350 px as the student;
  (iv) after the student zooms in until N0 found the place outside the canvas, `pointAt` is refused with
  "does not currently exist" and one `action-rejected`; (v) on a past page, a present-only place is
  refused the same way; (vi) no `action-dispatched` of tier `operate`, no simulation event caused by
  Hazbot.
- **Done when:** `flood-places.spec.ts` passes three times, one run at a time (`--workers=1`, a free
  `HAZBOT_PORT`, no other Playwright run active); `flood-actions.spec.ts` gives the same pass/fail set,
  unedited, as a baseline run of it taken on the starting commit before N1 (recorded in N2's note);
  `flood-boots.spec.ts` and `affordance-tour.spec.ts` pass unedited.

### N3: Off-the-view behaviour (only if D3 is b or c)

- **Goal:** the indication the owner chose, and nothing else.
- **Dependencies:** N2; D3.
- **Files (option b):** `apps/activity/src/features/actions.ts`, a `lookAt`-only fallback for a region
  that exists but projects outside the canvas: the point clamped to the canvas edge on the line from the
  canvas centre; `pointAt` and `moveTo` keep refusing. **Files (option c):** a tour/script rule in
  `apps/activity/src/features/affordance-tour.ts` that, when a place step is refused as off-view, rings
  `reset-camera` (`lookAt`, `pointAt`, `pulse`, `wait 3s`, `clearPulse`) and goes on. Either way:
  `docs/completion/013-N3.md`.
- **Done when (b):** a unit test shows `lookAt` of an off-canvas region resolves to a point on the
  canvas edge and `pointAt` of it returns `null`; N2's spec gains a scenario asserting it and passes three
  times; `flood-actions.spec.ts`, `geometry.spec.ts` and `m2.spec.ts` give their baseline results
  unedited. **Done when (c):** a unit test of the rule; N2's spec gains the scenario (the ring within 4 px
  of `reset-camera`, the gap `flood-actions.spec.ts` asserts for rings) and passes three times; nothing
  is pressed (no `CameraResetClicked` in the record unless the test presses it as the student).

### N4: The map's tour and the menu

- **Goal:** the `map` affordance has a tour; the claims menu offers it.
- **Dependencies:** N2 (N3 if built); D5; D6 (the owner re-reviews the row).
- **Files:** `docs/pedagogy/store/authored/affordances-flood.json` (entry `map` only: `targets`,
  `targetsBasis`, `tour`, `plain`, `noTour: null`; `owner` reset to an empty answer for re-review — the
  owner's earlier note is kept verbatim in the completion note); generated by
  `node scripts/pedagogy-affordances.mjs`: `packages/contracts/src/claims/claim-affordances.ts`,
  `docs/pedagogy/review/affordance-tours.md`; regenerated fixtures under `fixtures/claims-map/`
  (write mode), and the claims snapshots if they carry affordances; `docs/completion/013-N4.md`; an e2e
  scenario added to a new spec `apps/activity/e2e/flood-map-tour.spec.ts`.
- **Done when:** `node scripts/pedagogy-affordances.mjs --check` exits 0 and two runs give identical
  bytes; `scripts/pedagogy-affordances.test.mjs` passes unedited; every changed `fixtures/claims-map/reach/*.expected.json`
  equals its old content once the added `tour:affordance` items for `map` are removed (checked by a
  script, as G14 checked); `git diff --exit-code -- fixtures/wildfire-model fixtures/flooding-model`
  exits 0; replay sha1 unchanged; `?affordance=map` on a4p5 records exactly `lookAt`, `pointAt`,
  `lookAt`, `pointAt`, `clearPulse`, `goHome`, all source `script`, nothing rejected, nothing pressed,
  three runs one at a time; `affordance-tour.spec.ts` and `claims-demo.spec.ts` pass unedited; the
  sheet's `map` row shows the new tour and an empty owner column. The tour is not called reviewed until
  the owner marks that row.

## Owner's answers, 2026-12-04 (recorded by the orchestrator, Claude Fable 5.2)

The orchestrator put five of the decisions below to the owner in this order and with these recommendations: (1) may
Hazbot ever move the map's view, recommended no; (2) which places, recommended every points-of-interest pin plus the
gauge markers and optionally the river at each gauge; (3) a place that is off the current view, recommended refuse and
record why; (4) should a held point follow the camera as the student moves the map, recommended no, each action
locates afresh; (5) the place names themselves, to be approved from image crops of each pin. The owner's answer,
verbatim: "1) no; 2) as you suggest; 3) agreed; 4) no; 5) I'll approve yes."

So: D1 no, Hazbot never moves the flood view. D2 as recommended. D3 refuse with the reason recorded (unit N3 is
therefore not needed unless the owner later asks for an off-view signal). D4 no. D7: the owner will review the names
when shown with the image crops; they are NOT yet approved. D5 and D6 were not put to the owner and stay open.

## Owner's answers, 2026-12-05 (recorded by the N1 agent, Claude Opus 5.5, from the orchestrator's brief)

The owner answered four questions raised by N0 (`docs/completion/013-N0.md`, "For the owner") on a review page. The
full record, with the page's item list, is `docs/completion/OWNER-ANSWERS-2026-12-05.md` in the worktree
`~/.hazbot-worktrees/claims-map` (section "Places on the flood map (plan 013)"; ids m1 to m4). In substance:

- **m1 (approve): all eleven places are pointing targets, each named from its pin's own label** (this answers D7; the
  ids in N0's table are approved and never change). Past map: General Store only. Present map: Brookside University,
  Retirement Village, Bend Elementary, Grocery Store, Hospital, Airport. Future map: those six plus 3D Movie Theater,
  Silver High School, Riverdale Mall, Amusement Park. Ids: `poi-general-store`, `poi-brookside-university`,
  `poi-retirement-village`, `poi-bend-elementary`, `poi-grocery-store`, `poi-hospital`, `poi-airport`,
  `poi-3d-movie-theater`, `poi-silver-high-school`, `poi-riverdale-mall`, `poi-amusement-park`.
- **m2 (include): the river at each of the three gauges is a pointing target** (D2 option (b) is taken:
  `river-at-gauge-1..3`, present on all three periods' maps; N0 item 7 measured each cell as a river cell in every
  period).
- **m3 (approve): a place hidden under the simulation's own controls** (flood's time display, its bottom bar) **is
  refused like a place off the view, with the reason recorded.** N0 finding 2 showed `visible: true` does not mean the
  student can see the place; this answer closes that gap.
- **m4 (approve): on a past page, pointing at the hospital is refused (it is not drawn); the General Store is its own
  place**, not an alias of the hospital.

Earlier answers stand: D1 no camera moves, D3 refuse off-view (so N3 is not built), D4 no following. Spelling and
distances follow the simulation (ids keep the drawn spelling, e.g. "Theater"; coordinates come only from the
simulation's own image and data). With these answers N1, N2 and N4 may run. D5 and D6 were still not put to the owner
as separate questions; N1 and N4 change only what D5 lists, and N4 leaves the map row's owner column empty for D6.

### The owner's ruling on N4's bail-outs, 2026-12-05 (relayed by the orchestrator)

The question put to the owner: a map tour visiting the river at gauge 1 then the river at gauge 2, with the targets
list and plain wording as drafted in `docs/completion/013-N4.md`; and whether the new row may be added to the tours
review sheet by regeneration, leaving existing answers as they are. The owner's answer, verbatim:

> "Approve the tour. No need for my added review — go with your recommendation on the row."

The orchestrator's instruction with it: apply the entry exactly as proposed, through the authored file and the
generator only, the row's owner answer recorded as approved on 2026-12-05 citing that quote, `affordances-flood.json`
staying APPROVED; regenerate the sheet; and if the sheet's diff touches anything but the map row, stop, revert, and
report. **It did** (see `docs/completion/013-N4.md`, "2026-12-05: applied, then reverted"): the generator also adds the
map's line to the sheet's "tour scripts" list. So the entry is not yet committed; the applied diff is kept in
`docs/completion/013-N4-data/map-entry-applied.diff`.

## Amendment to D5, 2026-12-05, by the orchestrator

The five tests that failed with the map entry applied all pin "the flood map has no tour", which is exactly what the
owner's approval of 2026-12-05 changes, so repinning them is the intended effect. D5's list is extended by exactly:

1. `scripts/pedagogy-affordances.test.mjs` lines 37 and 104: every row except the flood `map` row is still checked
   against `docs/pedagogy/review/answers-2026-12-04-tours/responses.json` exactly as before; the `map` row is checked
   against a new record beside it, `docs/pedagogy/review/answers-2026-12-05-tours/responses.json` (same shape, only
   `f-map`, the owner's verbatim words, relayed in chat by the orchestrator).
2. `apps/activity/src/claims/affordances.test.ts`: flood `map` removed from the no-tour pin, with a positive pin of its
   tour (river at gauge 1, then gauge 2); and the test's `onEntry` model taught the new regions by running the real
   `floodMapLocator` for each page's period, the assertion that every tour target is on screen at entry kept.
3. `apps/activity/src/features/affordance-tour.test.ts`: the a2p1 `?affordance=map` case now expects the tour; the flood
   "no tour" refusal stays covered by `time-period`, which still has none.

Nothing else changes.

## Amendment 2026-12-05 (N4), by the orchestrator

The map's line in the sheet's "tour scripts" list is the map row's own tour printed by the generator and is accepted as
part of that row (the earlier stop condition was the orchestrator's and is met in spirit: every other row and line
byte-identical). Apply `docs/completion/013-N4-data/map-entry-applied.diff`. **The fixture rule replacing N4's:** a
change under `fixtures/claims-map/reach/` is accepted only if (a) it is an added `tour:affordance` item for `map`, or
(b) it is an existing item whose `about` gains `"map"` and/or whose `feeds` gains an entry, with every previously
present value still present and in the same order; nothing dropped or reworded; checked mechanically by
`docs/completion/013-N4-data/check-map-fixtures.mjs`. Outcome: the rule is met (checker exit 0), but five existing
tests not on D5's list fail with the entry applied, so it was reverted and awaits a ruling
(`docs/completion/013-N4.md`, "2026-12-05 (second)").

## Amendment 2026-12-05, by the orchestrator

Ruling on N1's bail-out (`docs/completion/013-N1.md`): apply the held step. Flood's adapter `regions` becomes
`floodMapLocator` (`apps/activity/src/sims/flooding-model/layout.ts`), and
`apps/activity/src/sims/flooding-model/surface.test.ts` lines 29 and 36 are repinned to `floodMapLocator`, because the
pinned value is the thing N1 intends to change. D5's list is extended by exactly that test. The guarantee the old pin
gave is kept: a new assertion in that test that the gauge regions returned through the adapter are identical to
`floodGaugeLocator`'s. No other existing test changes. The orchestrator also asked that the bridge's rounded river cell
(186, 222) be checked as a river cell in the simulation's own data (it is; `docs/completion/013-N1.md`, "Update").
N4's held items (the map tour entry, its approval state, the owner's review sheet) are the owner's and stay as they
are.

**Progress, 2026-12-05 (read the notes for detail):** N1 complete as amended: the adapter switch is applied
(`docs/completion/013-N1.md`). N2's spec `apps/activity/e2e/flood-places.spec.ts` is written, not run
(`docs/completion/013-N2.md`). N4's non-browser work is complete under the owner's approval and the orchestrator's
amendments: the `map` entry has its tour, the sheet and the table are regenerated, the six claims-map reach fixtures
pass `docs/completion/013-N4-data/check-map-fixtures.mjs`, and the five pinned tests are repinned
(`docs/completion/013-N4.md`). Still owed: every browser run (listed in 013-N2.md and 013-N4.md).

**Progress, 2026-12-05, later (browser runs; detail and numbers in `docs/completion/013-N2.md` and `013-N4.md`, each
"2026-12-05 (browser runs…)" / "(fourth)").** Branch `flood-chooser` was merged into `flood-map` (merge commit
`57532ff`; two generated fixtures conflicted, taken from `flood-chooser` and regenerated by gate C; the fixture checker
against `flood-chooser` exits 0; every gate green; replay sha1 unchanged). Browser runs, all through
`tools/e2e/run-queue.sh`, on `57532ff`, no spec edited:
- **N2: every metric met.** `flood-places.spec.ts` 3 of 3 (6 tests each); hand within 40 px (largest 13.9 px);
  `flood-actions.spec.ts` 9 passed with the same titles and results as `flood-chooser`'s own run (the `f995327`
  baseline was never taken; compared by pass/fail and titles); `flood-boots` and `affordance-tour` pass.
- **N4:** the map tour 3 of 3 with exactly the six actions; `affordance-tour` passes; **`claims-demo` passed 2 of 3
  runs**: the one failure is its wildfire test (no statement at moment 2 within 60 s), not diagnosed, not shown to be
  caused by this plan; recorded in `013-N4.md`.
- **Owner's m3 in a real browser:** after one zoom-in on a4p5, Brookside University and Airport are inside the canvas
  but under flood's controls and are refused; the other four resolve; the bridge's covered test agreed with an
  independent in-frame check every time. At entry, all three river points are inside the canvas and uncovered on all
  nine flood pages (new probe `apps/activity/e2e/flood-river-probe.spec.ts`).

## Owner decisions needed first

Each with the recommendation first.

- **D1. Does Hazbot ever move flood's map view (reading 3)?** Recommended: **no**, not in this plan;
  amendment 94(d) stands. Alternative: yes, with a "Back to my view" button as on wildfire — then a
  separate amendment and units are written; this plan does not cover it.
- **D2. Which places?** Recommended: (a) every point-of-interest pin on each period's map, plus the
  existing gauge markers. Optional (b): also `river-at-gauge-1..3` from the preset's river points, for an
  "along the river" sweep. Not recommended: the place-label layer's text (towns, roads), unless N0 finds
  it has pins.
- **D3. A place that exists but is off the view.** Recommended: (a) refuse as today, with the reason
  recorded. Alternatives: (b) Hazbot glances (`lookAt` only) toward the edge of the map in the place's
  direction; (c) Hazbot rings the student's own `reset-camera` button so the student can choose to reset
  the view. Each of (b) and (c) is a pedagogical choice about suggesting the student move the view.
- **D4. Following while the student moves the map.** Recommended: (a) no continuous following; each new
  `lookAt`/`pointAt` locates afresh (today's behaviour). Alternative: (b) a held point re-aims while the
  camera moves (listening to the controls' events) — a stage change outside this plan's units.
- **D5. Leave to change pinned expectations**, exactly: the vocabulary list in
  `apps/activity/src/sims/flooding-model/adapter.test.ts:120` (names appended only); the generated
  `docs/pedagogy/store/surface.json`; and in N4 the generated affordance table, the sheet, and the
  `fixtures/claims-map` files that carry menus or affordances (only the added map items). Nothing else.
- **D6. The map row is re-reviewed.** Recommended: the regenerated `map` row of
  `docs/pedagogy/review/affordance-tours.md` goes to the owner, with the pin crops from N0, before the tour
  is described as approved.
- **D7. The place names on the sheet** (as the student would read them in Hazbot's assistive text, e.g.
  "poi hospital"). Recommended: the owner approves the list from N0's crops; ids never change after.

## Completion metrics (checkable without judgement)

- N0: `places.json` identical bytes on two runs; items 1-7 in `013-N0.md`.
- N1: listed tests pass; `adapter.test.ts:120` differs only by appended names; replay sha1 equal to the
  starting value; `fixtures/wildfire-model` and `fixtures/flooding-model` unchanged (exit 0).
- N2: `flood-places.spec.ts` 3 of 3 passes; hand within 40 px; `flood-actions.spec.ts` same pass/fail set
  as its baseline run, unedited.
- N3 (if built): as its "Done when".
- N4: generator `--check` exit 0, identical bytes twice; the fixture-diff script exits 0; the tour
  record as listed, 3 of 3.
- Throughout: `npx tsc --noEmit -p .` exits 0 in contracts, stage, sim-host, reporting, activity;
  Vitest counts not below the starting commit's; `npm run -s test:scripts`, `node scripts/check-no-notify.mjs`
  and `node scripts/pedagogy-check.mjs` exit 0; no `action-dispatched` of tier `operate` in any record.

## Standing rules (carried)

- Hazbot and the family never operate a simulation: no press, drag, set or camera write by our code. A
  test may act as the student, and says so.
- No push, no remote, no deployment, no model API, no spending.
- Generated stores and tables change only through `docs/pedagogy/store/authored/` and their generators;
  never by hand.
- Owner-approved wording is never altered (statements, sheet answers, owner notes are quoted verbatim).
- Each unit writes `docs/completion/013-<unit>.md` with a "Not verified" section.
- One Playwright run at a time, `--workers=1`; check that no other run is active before starting
  (`pgrep -f "node .*bin/playwrigh[t] test"` prints nothing), as G14 did.
- No second flood patch; no new action or target kind; `view` and `restoreView` stay refused on flood.

## Boundaries — do not

- Move, reset or zoom flood's camera from our code; lift `readOnly` on `floodCamera`.
- Add a target kind, an action, a predicate, a hold or a cover.
- Type in a coordinate that is not computed from the simulation's own image or data.
- Define `higher-ground`, `far-bank`, `downstream` or `picked-spot` as regions.
- Change a gauge region's name, centroid or presence; change the gauge or other flood tours.
- Edit an existing e2e spec, or change an expected value other than those D5 lists.
- Write a flood patch.

**Bail out and report — do not decide:**
- a place's position can only be had by a new patch, a camera write, or a guess;
- N0 finds the projected pin and the drawn pin more than 40 px apart under both orientations;
- the owner's answer to D1 is "yes" (it needs its own amendment);
- an existing test passes only with an expected value D5 does not list;
- `main` does not contain G14 when work starts;
- any spending.

An honest failure is a completion note that says what was tried and what happened.

## Open questions for the owner

1. D1-D7 above.
2. Should a claim's move point at the place that claim reads (e.g. the hospital for ST-F-019 on a4p5)?
   That needs a reviewed table from G3's `at` ids to region ids per page; not in this plan.
3. `far-bank`, `downstream`, `higher-ground`, `picked-spot`: keep them as words only, or define them
   (each needs a rule this plan will not invent; `far-bank` and `downstream` depend on where the
   student put levees, and a run records no bank)?
4. If the student has hidden the points-of-interest layer, should Hazbot still point at "the hospital"?
   (Recommended: yes; the place is still there.)
5. The levees row's note says "the places on the bank where a levee can go have no anchor or region".
   `window.sim.riverBankSegments` holds them; should they become regions in a later plan?

## Not verified / assumptions

**Read in code or files (this session):** everything in "What we start from" with a file path, including
the camera-controls mouse mapping and event names (library source in the upstream clone's
`node_modules`), the presets' coordinates, the present period's POI image (six pins, viewed), the
layer defaults, the one-shot resolve, the tour's stop and refusal rules, the pinned vocabulary test, the
redaction word list built from `FLOOD_REGION_NAMES`.

**Inferred, not measured:**
- That three.js's default `flipY` holds for the label quads, so image row 0 is the map's top (N0 item 2).
- That the POI and place-label quads are displaced by elevation like the terrain on view3d pages
  (S9's 94(e) error estimate may not transfer; N0 item 3).
- That the past and future POI images have pins of the same colour and a comparable set (not viewed).
- That listening to `hazbotCameraControls` events works from the host page (N0 item 5).
- That every POI is inside the canvas at the default camera at 1440×900 (N0 item 4).
- The river's flow direction (no data read gives it).
- That `flood-actions.spec.ts` still gives "8 passed, 1 failed" (S9, `point-hold.md`); plan 012 unit FP
  changed flood's bar standing after those runs, so N2 takes its own baseline.
- That adding `poi-*` names leaves `nameVocabularyOverlap()` empty (no given name among them is expected,
  not checked).
