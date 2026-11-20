# Walking skeleton — what was proved at runtime (plan Unit 1)

Run 2026-11-20 on this machine. Code: `spikes/skeleton/` (throwaway). Results:
`fixtures/skeleton-results.json` (booleans plus the evidence for each). Captured
log stream: `fixtures/log-stream-rung1.jsonl`.

Re-run: `npx playwright test -c spikes/skeleton/playwright.config.ts` from the
repository root (about 12 minutes; see "Slow load" below). It needs the built
simulation at `apps/activity/public/sim/` (`npm run build:sim`).

Setup: system Google Chrome driven by Playwright 1.65.1 (`channel: "chrome"`,
headless, SwiftShader), viewport 1280×800. The host page (`spikes/skeleton/index.html`)
puts the simulation in an iframe offset 40 px / 30 px from the page corner, so a
rectangle that forgets the iframe's own position is caught. The simulation is
the build of `wildfire-model@10193cc` plus patches `0001` and `0002`, at rung 1's
URL: `preset=plainsTwoZone&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false&showZoneLines`
(Concord's Activity 2 page 3 parameters with `hazbotRules` removed). Grid 240×160.
Every test ran behind the network guard (`tools/e2e/network-guard.ts`); it
recorded no request outside localhost and Google Fonts.

| Probe | Result | Evidence |
|---|---|---|
| 1 — a `log` message reaches a bare iframe-phone parent | **true** | The host answered `hello` with `initInteractive` (`mode:"runtime"`) and received `{action,data}` log messages; `SparkButtonClicked` arrived after the Spark button was pressed. The simulation says `hello` twice on one load, so the host must answer every `hello`, as the plan says. |
| 2 — Start's rectangle contains the pixel that starts a run | **true** | Our rectangle (iframe rectangle + element rectangle) was {678,675,60×76}; Playwright's independent `boundingBox()` was identical; a click at its centre (708,713) set `sim.simulationStarted`. |
| 3 — cell → pixel → spark | **true** | Cells (60,40), (20,20), (100,70) projected to (429.8,502.0), (285.6,567.3), (567.1,411.0); a click there in spark-placement mode gave `sim.sparks[0]` at exactly (60,40), (20,20), (100,70) — error 0 cells each. |
| 4 — `inert` on Start | **true** | With `inert`: `focus()` on Start left it unfocused, Tab from Spark did not land on Start, Enter and a click both left `simulationStarted` false. Without: Tab from Spark landed on Start, Enter started the run; on a fresh load a click blocked under `inert` started the run once `inert` was removed. |
| 5 — host engine agrees with the simulation | **true** | With `hazbotRules=23`: one default run to burn-out, then the simulation's Hazbot button. The simulation logged `HazbotButtonClicked {matchedCategory:2, categoryUsed:2, categoryCurrent:2}`; an engine constructed in Node from upstream's parts (as `replay-fixture.test.ts` does, never the singleton), with defaults derived from the configuration the simulation had loaded, and fed the same seven logged events, selected `{best:2, used:2, current:2}`. One click, one agreement. |
| 6 — cross-origin (simulation on `localhost:5181`, host on `5180`) | **[true, false, false, false]** | Probe 1 still passes. Probes 2, 3 and 4 fail at the first touch of `contentWindow.document` with `SecurityError: Blocked a frame with origin "http://localhost:5180" from accessing a cross-origin frame`. This is the compatibility ledger's measurement: in the Activity Player as built, only the log channel survives. |
| 7 — patch `0002` highlight hook | **true** | Cells (58..62, 38..42) set to `[1,0,1,1]`. Vegetation key off: pixel at cell (60,40) went [92,135,29] → [164,0,152] (change 135), pixel at (20,20) changed 0, after `clear()` the (60,40) pixel was 0 from its original. Vegetation key on (`showVegetationKey=true`): [55,84,14] → [164,0,152] (change 138), far pixel 0, after clear 0. Thresholds were ≥40, ≤10, ≤10. |

## What later units should take from this

- **Projection** (`spikes/skeleton/probe.ts`, `projectCell`): world =
  (x/(gridWidth−1)·1, y/(gridHeight−1)·planeHeight, elevation·ftToViewUnit) with
  `planeHeight = modelHeight/modelWidth` and `ftToViewUnit = 1/modelWidth`; then
  `projectionMatrix · matrixWorldInverse` read off `window.hazbotCamera`
  (call `updateMatrixWorld(true)` first); NDC to the `<canvas>` rectangle inside
  the iframe, plus the iframe's rectangle. Never rebuild the projection from
  `fov`: upstream's `TopDownFraming` sets zoom and a view offset.
- **Sparks** are stored in model feet: cell = `floor(spark / sim.config.cellSize)`.
- **Cells** are a flat array, index `y * gridWidth + x`.
- **The camera settles over the first frames** after load (upstream's
  `CameraFitter`). Wait until a projection stops changing before trusting it.
- **Host engine** (probe 5, in `skeleton.spec.ts`): import by path from
  `upstream/wildfire-model/src/hazbot/{engine,wildfire,rule-sets}`; defaults from
  `deriveWildfireDefaults({zones, windSpeed, windDirection})` using the
  simulation's own `sim.config`, serialised to plain data. Playwright's
  TypeScript loader imports these upstream files as they are.
- With `hazbotRules` set the simulation also posts `supportedFeatures` and
  `unlockQuestions`; a bare iframe-phone parent warns about the latter. The
  real host (Unit 3) must accept or record it. Without `hazbotRules` (our rungs)
  the simulation never declares `questionGating` (K5).
- A highlight colour is sRGB; `[1,0,1,1]` renders as [164,0,152] on screen in
  both paths because of the scene's lighting.

## Slow load — a finding, not a failure

Each page load of the simulation took 48–55 s in headless Chrome before the
Start button appeared, with SwiftShader and with hardware (Metal) rendering
alike. A request trace showed every file delivered within about 1 s and no
request pending; a CPU profile showed no single hot function (largest: native
"(program)" time and garbage collection). The cost is main-thread work inside
the simulation's own startup under headless Chrome. It was not measured in a
visible browser window. Consequence: every end-to-end test that loads the
simulation pays about a minute per load, so later specs should do as much as
they can on one load. Once running, the simulation renders at 60 frames per
second with hardware rendering and about 11 with SwiftShader.
