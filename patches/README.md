# Private patch series

Patches applied, in file-name order, on top of the pinned upstream commit named in
`upstream.lock.json`. They are applied by `scripts/upstream-sync.mjs` with `git am`
under a fixed author, committer and date, so applying them twice gives the identical
HEAD sha. Nothing here is ever sent upstream; each is written so it could be a
plausible upstream pull request.

## wildfire-model (pin `10193cced970a09c0703daa53daf5f82bee72a61`)

| Patch | What | Files |
|---|---|---|
| `0001-expose-camera.patch` | `window.hazbotCamera` (the live three.js camera) and `window.hazbotCameraControls` (the OrbitControls), set unconditionally, without `?cameraSettings=true` | `src/components/view-3d/view-3d.tsx` |
| `0002-highlight-hook.patch` | `window.hazbotHighlight {set, clear, get}`: a per-cell colour override the terrain consults in both render paths | `src/components/view-3d/terrain-highlight.ts` (new), `terrain.tsx`, `terrain-shader.ts` |
| `0003-graph-hook.patch` | `window.hazbotGraph {get, highlight}`: the graph's own geometry (panel open, all data shown, canvas, plot area, axis ranges, per series zone/colour/drawn points) and a halo under a line drawn by a chart.js plugin | `src/components/graph-hook.ts` (new), `graph.tsx`, `src/charts/components/line-chart.tsx` |
| `0004-seeded-draws.patch` | The model's five random draws (four sites: active unburnt islands, the end of low intensity fire, fire survival, a random wind change's direction and speed) come from a keyed generator: a draw depends on a seed and on what is decided, not on call order. Two seeds as config keys: `islandSeed`, drawn each time the cells are built and recorded with the cells that build writes; `runSeed`, drawn at load and at every Restart, kept by a resume. A seed in the URL is used as given and never redrawn. `Math.random` is not replaced; chart downsampling and the Hazbot button's blink stay on it. With its own Jest tests | `src/models/utils/keyed-random.ts` (new), `keyed-random.test.ts` (new), `src/models/simulation-seeds.test.ts` (new), `src/config.ts`, `src/models/simulation.ts`, `src/models/utils/data-loaders.ts`, `src/models/engine/fire-engine.ts`, `fire-engine.test.ts` |
| `0005-run-record-and-replay.patch` | The current run's record: kept from the creation of a run's engine until the next run's, so a run ended by Restart is still complete, with the model state Restart ended it with. It holds both seeds, the resolved configuration without them, the setup (zones, zone map, wind, sparks), which unburnt islands earlier runs had removed, every tick's step (the live loop still takes it from real elapsed time), the burned-cell count after each tick, and every input in order with the ticks completed when it took effect (a helitack drop, a fire line built, a pause, a resume). `window.hazbotRun {format, current(), modelState()}` reads it and the model state (time, the burn map with survivors, burned cells per zone, wind). `window.hazbotReplay {load(record), advance(to, budgetMs), ticks()}`, in an instance loaded with the record's seeds in its URL, rebuilds the record's cells, starts its run without the live loop and ticks the recorded steps, applying each input where it took effect, reporting the first tick whose burned count differs from the record's. Nothing is logged and how a live run advances time is unchanged. The digest and the pacing are hazbot's. With its own Jest tests | `src/models/run-record.ts` (new), `src/models/run-hook.ts` (new), `src/models/run-record.test.ts` (new), `src/models/simulation.ts`, `src/models/stores.ts` |
| `0006-replay-checkpoints.patch` | `window.hazbotReplay` gains `checkpoint()` and `restore(cp)`: everything the next tick of a loaded replay depends on (every cell's ignition time, spread rate, burn time, fire state, island, survivor, fire-line and under-construction flags and helitack drop count; the engine's day, low-intensity and stop flags and burned cells per zone; the time, the wind and whether it changed and from what, the fire lines and helitack drops so far with their timestamps and order, the markers, the running and ended flags; the replaying instance's own record), and putting the replay back to it so it continues exactly as it did. The draws are keyed (0004), so there is no generator position. Refused once the record is loaded again. Nothing logged; a live run unchanged. With its own Jest tests | `src/models/replay-checkpoint.ts` (new), `src/models/replay-checkpoint.test.ts` (new), `src/models/simulation.ts`, `src/models/run-hook.ts` |
| `0007-replay-view.patch` | An instance loaded only to show a replayed run (`replayMode=true` in its URL, read from the URL alone, never a configuration key, so the replay's configuration still equals the record's) is read-only as upstream's report mode (Start, Restart, Clear All, Setup, Spark, Fireline, Helitack and the speed disabled; the top bar's reload not shown), while its Graph tab, the graph's own controls, the vegetation key and the camera stay usable. Its graph is drawn from what the replay hook samples after a load and after every replayed tick (the burned acres once per hour per zone, a marker for each fire line and helitack drop), so it shows the run up to the tick the replay is at; a checkpoint carries that graph beside the model's own checkpoint (unchanged), so a replay put back to a tick shows the graph it showed there. `window.hazbotRun.view()` says whether the graph panel is open. Nothing logged; a live run unchanged. With its own Jest tests (hazbot plan 019, unit N3; `docs/completion/019-N3.md`) | `src/models/replay-mode.ts` (new), `src/models/replay-view.test.ts` (new), `src/models/chart-store.ts`, `src/models/run-hook.ts`, `src/models/stores.ts`, `src/models/ui.ts`, `src/components/graph.tsx`, `src/components/vegetation-key-switch.tsx`, `vegetation-key-switch.test.tsx` |

The third patch was approved by the owner on 2026-11-20 and is governed by
`docs/plans/2026-11-20-003-feat-pedagogical-engine-plan.md` (Unit E1; API in
`docs/completion/E1.md`). The fourth and fifth are named by plan 005's K10
(`docs/plans/2026-11-30-005-feat-saved-runs-wildfire-plan.md`) and were written in units
V6 (`docs/completion/V6.md`) and V7 (`docs/completion/V7.md`); 0005 is one patch, not the
split K10 allows. K10 also names `0006-frame-capture.patch`, which was to be written only
if V0 failed (it did not). No other wildfire patch is planned: if one seems needed, bail
out and report. Plan 005 ended with V9 on 2026-12-04 (`docs/completion/M4b.md`) with
the series at these five patches; V8 and V9 changed and added no patch.

**Superseded for `0006` (2026-12-06):** plan 019
(`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`, section 6c) names
`0006-replay-checkpoints.patch`, written in unit N2 (`docs/completion/019-N2.md`); unit N3's
`replayMode` patch takes the next number, `0007` (`0007-replay-view.patch`, written in unit N3,
`docs/completion/019-N3.md`).

HEAD with the series applied: `d356362358efa95670978fff00f3dc69ae3ad58a` (two syncs on
2026-12-07 gave this sha both times; with 0001-0006 it was `36dce9d9a8c281ea395913a4827c7b546cc80b14`,
with 0001-0005 `269ae3784f3923b453e4200a99802045d444fe6c`, with 0001-0004 `88136e35…`).

`0001` and `0002` were formatted when the series had two patches, so their subjects
read `[PATCH 1/2]`, `[PATCH 2/2]`; `0003` reads `[PATCH 3/3]`; `0004` was formatted on
its own with `-N` and reads `[PATCH]`; `0005` was written from the clone's working-tree
diff in the same mailbox form (subject `[PATCH]`, the fixed identity and date, a zero
"From" sha), because the session that wrote it could not commit in the clone; `git am`
applies it under the fixed identity like the others. `git am` drops the bracket, so the commits (and
the HEAD sha) do not depend on it.

## flooding-model (pin `083868bb416cecada72e7ca829cf8085a10b8b98`)

| Patch | What | Files |
|---|---|---|
| `0001-expose-camera.patch` | `window.hazbotCamera` (the live three.js camera) and `window.hazbotCameraControls` (the controls), set unconditionally. Hazbot only reads them, to project a gauge marker to the screen; it never moves flood's camera (plan 004, amendment 94(d)) | `src/components/view-3d/view-3d.tsx` |
| `0002-run-record-and-replay.patch` | The run record and `window.hazbotRun` / `window.hazbotReplay {load, advance, ticks}` (plan 018, unit RR1; `docs/completion/018-RR1.md`, "What a flood run record holds") | `src/models/run-record.ts` (new), `src/models/run-hook.ts` (new), `src/models/run-record.test.ts` (new), `src/models/simulation.ts`, `src/models/snapshots-manager.ts`, `src/models/stores.ts` |
| `0003-replay-checkpoints.patch` | `window.hazbotReplay` gains `checkpoint()` and `restore(cp)`: the values the model's own snapshot holds (time, every cell's water depth, saturation, four fluxes and levee height), packed as `cellValues()` packs them and put back through the model's own `restoreSnapshot()`, and what that snapshot does not hold (every cell's initial water saturation; the engine's water saturation increment and sums; the three settings, the levee count, the run flags; the Time slider's snapshots so far and last day; the replaying instance's own record). Refused once the record is loaded again. Nothing logged; a live run unchanged. With its own Jest tests | `src/models/replay-checkpoint.ts` (new), `src/models/replay-checkpoint.test.ts` (new), `src/models/simulation.ts`, `src/models/run-hook.ts` |
| `0004-replay-view.patch` | An instance loaded only to show a replayed run (`replayMode=true` in its URL, read from the URL alone, never a configuration key) shows every side-panel tab (Maps, Graph and the three gauges) whichever the page's own `tabs` were, and keeps the map layers, a gauge's marker, the zoom and camera buttons and the camera usable; everything that would change the run is disabled (rain, storm duration, starting water level, the levee button, Reload, Restart, Start, the Time slider, the time period buttons, the top bar's reload). The graphs fill as the replay advances; a checkpoint also carries the flood area and gauge readings beside the model's own checkpoint (unchanged), so a replay put back to a tick holds the graph data it held there. `window.hazbotRun.view()` names the open tab. Nothing logged; a live run unchanged. With its own Jest tests (hazbot plan 019, unit N3; `docs/completion/019-N3.md`) | `src/models/replay-mode.ts` (new), `src/models/replay-view.test.ts` (new), `src/components/replay-mode.test.tsx` (new), `src/models/run-hook.ts`, `src/models/stores.ts`, `src/models/ui.ts`, `src/components/app.tsx`, `bottom-bar.tsx`, `maps-tab.tsx`, `side-container.tsx`, `time-slider.tsx`, `view-3d/gauges.tsx`, `src/geohazard-components/top-bar/top-bar.tsx`, `bottom-bar/playback-controls.tsx` |

Named by plan 004's K10 (`docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`);
written in unit S9 (`docs/completion/S9.md`). HEAD with the series applied:
`ceaccef3efcd94e59aa8c60f3862a78b830b0fb1` (two syncs on 2026-12-01 gave this sha both
times). No second flood patch is planned: if one seems needed, bail out and report.
**Superseded:** plan 018 unit RR1 added `0002` (HEAD `da3da9bf6c982e261e27b5bdcb5498a4e529ecff`);
plan 019 unit N2 added `0003` (`docs/completion/019-N2.md`). HEAD with 0001-0003:
`3110b2faedaf117313e323e163bcee7624bb77bc` (two syncs on 2026-12-06 gave this sha both times).
Unit N3's `replayMode` patch took the next number, `0004` (`docs/completion/019-N3.md`). HEAD with 0001-0004:
`a7632af4a12f80065e9884f8df5a817900111c1a` (two syncs on 2026-12-07 gave this sha both times).

## connected-bio-spaces (pin `236cd95224fef5a2f94852d3b91e371c246c4459`)

| Patch | What | Files |
|---|---|---|
| `0001-build-on-current-node.patch` | Builds on current Node: dart-sass in place of node-sass, with the three `.sass` files that needed a syntax change | `package.json`, `package-lock.json`, `src/components/spaces/breeding/breeding-view.pea.sass`, `src/components/spaces/organisms/chromosome-viewer.sass`, `src/components/spaces/organisms/organisms-container.sass` |
| `0002-log-student-actions.patch` | Sends an allow-list of the student's state-tree actions over the iframe-phone channel as log events named `<store>.<action>` with their arguments | `src/index.tsx` |

Both are named by plan 004's K10; written in unit S11 (`docs/completion/S11.md`), first
checked in a host page in S12 (`docs/completion/S12.md`). HEAD with the series applied:
`cde8b844006f79465fe33a22198a852152868a65`. No third patch is planned: if one seems
needed, bail out and report.

## Changing a patch

1. `npm run upstream:sync -- <key>` (clone at the pin plus the series; no argument means
   `wildfire-model`). The steps below name wildfire's paths; use the key's own.
2. In `upstream/wildfire-model`, edit and amend the relevant commit (or add a fixup and rebase).
   Use the same fixed identity: `hazbot patches <hazbot-patches@invalid>`, date `2026-01-01T00:00:00Z`.
3. `git -C upstream/wildfire-model format-patch -N --no-stat --no-signature -o ../../patches/wildfire-model`
   and rename to the names above.
4. `npm run upstream:sync` twice; the two HEAD shas must match. `npm run build:sim`.

Full API semantics are recorded in `docs/completion/U0.md`.

## lab (agentscript-models, pin `bf713f1392aaf3da13dbe8cde1f3790b4fc5a84e`)

The Lab water model (plan 016, unit L0, option A; `docs/sims/lab/INVENTORY.md`). The lock entry also names the three
submodules the water page loads (`lib/agentscript`, `lib/iframe-phone`, `lib/shutterbug.js`), each checked out at the
commit the pin records.

| Patch | What | Files |
|---|---|---|
| `0001-local-jquery.patch` | A build patch: `water/lab-embeddable.html` loads jQuery, jQuery UI and the jQuery UI theme from the copies the repository already carries under `air-pollution/bower_components` (jQuery 1.11.1, jQuery UI 1.10.3, theme 1.10.4) instead of `code.jquery.com` and `ajax.googleapis.com` (jQuery 1.11.3, jQuery UI 1.10.3 and its theme). Without it the page makes requests outside localhost, which the network guard refuses. The version difference touches nothing a student sees: every jQuery UI widget on the page is hidden by the interactive's `controls` | `water/lab-embeddable.html` |
| `0002-seeded-draws.patch` | Plan 016, unit L6a (section 6b.3 L6a, "Seeding"): before any model script, reads `seed` from the page's URL (`?seed=<n>`, an unsigned 32-bit integer; the shell, `apps/activity/src/sims/lab/shell/`, picks one per model load and logs it in `StartedModel`'s data). Two mulberry32 generators, the model's (`seed`) and the droplet's (`seed ^ 0x9e3779b9`); `Math.random` draws from the model's only while `APP.step` runs and from the droplet's only while `APP.addRainSpotlight` runs (`@rain.oneOf()`, `water-model.coffee` line 537), and from the browser's own otherwise (jQuery and iframe-phone draw too, at times no run depends on). So following a droplet never changes the model. `window.hazbotRandom` {seed, state(), restore(st), wrap(app)}: the generators' states, readable and restorable (plan 019 N2's checkpoints); `wrap(APP)` is called once in the page's controls-ready handler, after `APP.setRootVars()`. Without `?seed=` the page draws as before | `water/lab-embeddable.html` |

Named and justified in `docs/completion/016-L0.md` (plan 016's L0 allows `patches/lab/` "only if a build patch is
needed"). `scripts/build-sim.mjs` refuses to copy a model page that still names a CDN. HEAD with the series applied:
`21ab4cb0ef9cad54babb9711203827871f9bd715` (two syncs on 2026-12-05 gave this sha both times). The patch exposing model
state that plan 016 names conditionally (`0001-expose-model.patch`) was NOT written: the state is readable without it
(INVENTORY section 6). No further patch is planned: if one seems needed, bail out and report.

Superseded in part by plan 016, unit L6a (2026-12-07): its plan names `0002-seeded-draws.patch` (above). HEAD with the
series (0001, 0002) applied: `fcf480883d400a2631a29cdb1b329eb6afddad9c` (two syncs on 2026-12-07 gave this sha both
times; `docs/completion/016-L6.md`). No further patch is planned: if one seems needed, bail out and report.

## evolution-readiness (populations-models, pin `867018e52db0fbb886c4e8dc91b96006390d94c6`)

The Evolution Readiness simulations (plan 022, `docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`;
inventory `docs/sims/evolution-readiness/INVENTORY.md`). Unit ER0 (2026-12-09) wrote no patch: two syncs gave HEAD
`867018e52db0fbb886c4e8dc91b96006390d94c6` both times (the pin itself, 0 patches).

| Patch | What | Files |
|---|---|---|
| `0001-no-own-logging.patch` | Removes, from the three dam models, the block at the end of each `window.onload` that opened the iframe-phone endpoint a second time (`phone.initialize()` after the library's `ui/interactive` had) and posted `log` messages of its own ('Model Start', 'Model Stop', 'Model Reset' — twice each in the reverse model, which registered two sets of listeners —, 'Build Dam' / 'Remove Dam', 'Add Plants', 'Add Rabbits', 'Use Magnifying Glass' by toolbar position, 'Add Highlight', 'Remove Highlight') and wrote them to the console. Deletions only (113 lines); nothing else in the models changes. Our shell logs every incarnation with one vocabulary (plan 022 K8, `apps/activity/src/sims/evolution-readiness/shell/log.js`) | `interactives/models/dam-plants.coffee`, `dam-plants-rabbits.coffee`, `dam-plants-rabbits-reverse.coffee` |
| `0002-redrawn-organisms.patch` | Every organism image is one of ours (plan 022 K12; `assets/evolution-readiness/sprites/`, copied by the build to `images/agents/`). In the ten species files: image `path`, `scale`, `anchor`, `position`; `animations` for the rabbits, the fox and the hawk (atlas frames `<art id>-<animation>-<i>`); `imageProperties` (the side-view animals flip to face the way they move, the hawk turns). In the models: the add buttons' `imagePath` and the paths in the `preload` lists (and three paths added to `grass-rabbits-variation`'s list: the rabbits' atlases, which that model, not passing its rabbit species to the preloader, never loaded), nothing else. No trait, def, rule, `useIf` or message changes; gate D's dumps of the species are byte-identical | `interactives/species/*.coffee` (10), `interactives/models/*.coffee` (20) |
| `0003-redrawn-environments.patch` | Every background is one of ours (plan 022 K12; `assets/evolution-readiness/sprites/`, copied by the build to `images/environments/`). In the environment files: `imgPath` and `winterImgPath`. In the models: the paths in the `preload` lists and in the `setBackground` and `_updateMountains` calls (`dam-<year>`, `dam-rv-<year>`, `snow-<n>`, `mountains-<n>`). No grid, season, barrier, rule or message changes; gate D's dumps of the environments are byte-identical | `interactives/environments/*.coffee` (11), `interactives/models/*.coffee` (10) |

Unit ER2 (2026-12-09, `docs/completion/022-ER2.md`) wrote `0001`, formatted with `git format-patch -1 -N --no-stat
--no-signature` from a commit made under the fixed identity and date, and renamed to its K6 name. HEAD with the series
(0001) applied: `918501b30ab9db92c20282aabe6d675721a48317` (two syncs on 2026-12-09 gave this sha both times).

Unit ER6 (2026-12-09, `docs/completion/022-ER6.md`) wrote `0002` the same way. HEAD with the series (0001, 0002)
applied: `7c73e06d9e86f95d515dbe96d3613063cf90abf4` (two syncs on 2026-12-09 gave this sha both times). The shell's
build string counts the patches (`shell/log.js` `PATCH_COUNT`, now 2).

Unit ER7 (2026-12-09, `docs/completion/022-ER7.md`) wrote `0003` the same way. HEAD with the series (0001, 0002,
0003) applied: `3a035201093a679076fad25cb6ef3052e15519f9` (two syncs on 2026-12-09 gave this sha both times);
`PATCH_COUNT` is 3.

**A fourth patch, added 2026-12-10 at the owner's word ("fix the rabbit move() call and test it"):**
`0004-rabbit-arrow-move.patch`. In `interactives/models/rabbit-controllable.coffee` and
`rabbit-controllable-multi.coffee` the arrow-press handler set the rabbit's speed to 20 and then called `@rabbit.move()`
with no argument; the pinned library's `BasicAnimal.move(speed)` throws `invalid speed` unless given a number, so every
arrow press during a run raised the library's error box over the controls and the rabbit did not move (seen by the
owner on a6p1, reproduced in a browser). The handler now calls `@rabbit.move @rabbit.get('speed')`. One line in each
file; no other rule, trait or image changes. HEAD with the series (0001 to 0004) applied:
`7aa3c86aa1ec838da24beac4142c51866a7515e3` (two syncs on 2026-12-10 gave this sha both times); `PATCH_COUNT` is 4.
K6's "only three" below is plan 022's rule as written; this patch is the one exception, and
`scripts/er-retained.test.mjs` names it.

**A fifth patch, added 2026-12-10 (plan 025 K8, unit RP2; the owner allowed the exception for determinism under replay):**
`0005-hawk-timers-by-step.patch`. In `interactives/models/hawk-controllable.coffee` the model's two `setTimeout` calls
(the hawk's wings back to 0 200 ms after a strike; the "+1" agent's `die()` 1000 ms after a catch) are now counts of
completed model steps, decremented in an `Environment.EVENTS.STEP` listener: 4 steps and 18 steps. The model's RESET
listener clears both, so a reset leaves nothing pending; a new strike during the 4 steps restarts the count (the old
code's earlier timer would also have reset the wings). Wall-clock timers do not advance with the model, so under an
exact replay they would end at moments unrelated to the recorded steps. No other rule, trait or image changes; after it
the model holds no `setTimeout`. HEAD with the series (0001 to 0005) applied:
`a85ed7897928aaa8131f97b1cc20c9a593dc3b6e` (two syncs on 2026-12-10 gave this sha both times); `PATCH_COUNT` is 5.
`scripts/er-retained.test.mjs` names it as the second exception to K6's three.

Plan 022's K6 names the only three patches this series may hold; each is written in the unit named:

| Patch | What | Unit |
|---|---|---|
| `0001-no-own-logging.patch` | Removes the `phone.post 'log'` calls and the second `iframePhone` initialisation from the three dam models; the shell logs every incarnation | ER2 |
| `0002-redrawn-organisms.patch` | Image paths, scale, anchor, position, `animations`, `imageProperties` in the species files and the `imagePath`/`preload` lines of the models; no trait, def or rule change | ER6 |
| `0003-redrawn-environments.patch` | `imgPath`, `winterImgPath` and background paths in the environment files and the `setBackground`/`preload` lines of the models; no grid, season, barrier or rule change | ER7 |

`scripts/er-retained.test.mjs` (gate D) refuses any other file in `patches/evolution-readiness/`, and any line 0002 or
0003 adds or removes under `interactives/models/` that contains neither `images/` nor `imagePath`. `vendor.js` is never
patched. If another patch seems needed, bail out and report.

The lock also pins `populations-js` (`concord-consortium/populations.js`, `604c76a026d185f57f4151dce77db85dc4061508`), a
reference only: no patches, not built.
