# Connected Bio Spaces: inventory and build go/no-go

Written 2026-11-30 for the team that will attach Hazbot (the animated companion described in
`docs/HANDOFF-2026-11-29.md` §1) to Concord Consortium's Connected Bio simulation, the way it is
already attached to the wildfire simulation. **This note does not govern.** It records what
upstream built and what was measured. The governing documents are the plans in `docs/plans/`.

- **Source.** `upstream/connected-bio-spaces` is a read-only clone of
  `github.com/concord-consortium/connected-bio-spaces` at `236cd95224fef5a2f94852d3b91e371c246c4459`
  (`package.json` 2.1.0, commit date 2021-07-30). Every `path:line` below is relative to
  that clone, at that commit, unless it says `node_modules/…` (installed from the clone's
  `package-lock.json`).
- **How the work was done.** The source was read directly. The build was attempted in the clone
  (its `node_modules/` and `dist/` are git-ignored). Source edits were tried only in a throwaway
  copy (`git archive HEAD`) in a session scratch directory. The copy was then served on
  127.0.0.1:5291 and driven by headless Playwright with the system Chrome. Every request that
  left 127.0.0.1 was blocked. Nothing was sent to a Concord host, nothing was pushed or forked,
  and the clone's tracked files are unchanged (`git status` was empty afterwards).
- **Companion document.** `docs/sims/connected-bio-spaces/CURRICULUM.md` lists the module's
  pages and the exact embed URLs. This inventory does not repeat that list. Two corrections to
  it are in §1.
- **Machine load.** The machine's load average was about 62 during the browser probes, because
  other sessions were running end-to-end suites. All timings below are inflated by that load.
  None of them is a performance measurement.

## 0. Verdicts

| Question | Answer |
|---|---|
| Build | **Builds, with two minimal changes that would become patches** (§A). On the machine's Node 24 the decisive blocker is `node-sass@4.13.0`: `Error: Node Sass does not yet support your current environment: OS X Unsupported architecture (arm64) with Unsupported runtime (137)`. This is the cause of all 43 webpack errors. Alias `node-sass` to dart-sass in `package.json` and fix 3 Sass syntax slips in 3 files, and the build succeeds (`build exit=0`, 0 errors). Node 24 also needs `NODE_OPTIONS=--openssl-legacy-provider`; the cached Node 16 does not. |
| Renders | Yes. Population, organism and breeding spaces (mouse) and breeding (pea) render headless with no page errors. Screenshot evidence is in §A.4. |
| Log stream | **None.** No logging calls exist in `src/`. The only outbound data is `interactiveState` (§3, §4). |
| Is there a "run"? | **Population: yes, but open-ended.** Run, Pause and Reset exist, but there is no end and no outcome. **Organism, breeding: no.** Their natural units are discrete acts (§5). |
| Cheapest evidence tap | **Zero patch, verified live**, from a same-origin host page. (a) populations.js publishes its lifecycle as DOM `CustomEvent`s on the iframe's `document`. (b) The MobX-State-Tree (MST) stores can be reached through React's root fiber, and each store root accepts a middleware through `$treenode.addMiddleWare`, which records every student action with its arguments. (b) relies on MST and React internals. The robust alternative is one patch of about 20 lines in `src/index.tsx` (§4). |
| Go / no-go | **Go**, with the two build patches. §9 lists the five places where Hazbot's wildfire assumptions break. The biggest is that there is no log spine and no "run" outside the population space. |

## A. Build spike (Part A)

### A.1 Toolchain facts (verified)

- `package.json` pins React 16.14, MobX 5.5, mobx-state-tree 3.4.0, webpack 4.41.2 and TypeScript 3.1.1
  (`package-lock.json`). Also present: `populations.js` 0.1.13, `populations-react` 0.0.3,
  `organelle` 0.0.15 (bundles fabric 2.0.0-rc.4), `node-sass` 4.13.0, `canvas` 2.6.0 (a native node
  module, listed under `dependencies`) and `cypress` 6.5.0.
- Upstream CI used Node 12.13.0 (`.travis.yml`: `node_js: 12.13.0`, `npm ci`, `npm run build`).
- Machine: `node v24.17.0` (Homebrew, arm64) and npm 11.13.0. `n` v8.2.0 is installed at
  `/usr/local/bin/n` with one cached version, `16.15.0`. That version is an **x86_64** binary
  (`/usr/local/n/versions/node/16.15.0/bin/node: Mach-O 64-bit executable x86_64`). No other
  Node was downloaded.

### A.2 Commands, exit codes and errors (in order)

All of these were run in `upstream/connected-bio-spaces` unless marked *copy*.

| # | Command | Exit | Decisive line |
|---|---|---|---|
| 1 | `npm ci` (Node 24) | 1 | `canvas@2.6.0` native build: `../../nan/nan_callbacks.h:55:23: error: no member named 'AccessorSignature' in namespace 'v8'`. npm then rolled back `node_modules`. |
| 2 | `npm ci --ignore-scripts` | 0 | Installs in about 50 s. No native module is built: `canvas`, `node-sass` and `cypress` stay without binaries. |
| 3 | `npm run build` (lint, clean, webpack) | 1 | `tslint` **passes**. webpack: `Error: error:0308010C:digital envelope routines::unsupported` (webpack 4 md4 hashing on OpenSSL 3). |
| 4 | `NODE_OPTIONS=--openssl-legacy-provider npm run build` | 1 | 43 × `ERROR in …sass`/`.css`: `Node Sass does not yet support your current environment: OS X Unsupported architecture (arm64) with Unsupported runtime (137)`. These are the only errors. `canvas` is never needed at build time. |
| 5 | *copy*: `package.json` `"node-sass": "npm:sass@1.32.13"`, then `npm install --ignore-scripts` and build 4 | 1 | 7 dart-sass errors. dart-sass 1.32 rejects semicolons in the indented syntax (`top-bar.sass`, `two-up-display.sass`, `main-content.sass`, `index.sass`) plus 3 real syntax slips. |
| 6 | *copy*: `npm install --ignore-scripts -D "node-sass@npm:sass@1.108.2"`, then build 4 | 1 | 3 errors left. The semicolons are accepted by this version. |
| 7 | *copy*: fix the 3 slips (below), then build 4 | **0** | `0` errors. `assets/index.<hash>.js` 2.51 MiB and `.css` 232 KiB; `dist/` is 13 MB, with `index.html`, `mice-authoring.html`, `peas-authoring.html` and `organelles/`. There are 235 Sass deprecation warnings, which are harmless. |
| 8 | *copy*: `n exec 16.15.0 npm run build:webpack` (no `NODE_OPTIONS`) | 0 | Same bundle hash as #7 (`1602023922608394a9d8`). Node 16 removes the OpenSSL flag but not the Sass change. |

Not tried, and why:
- **Node 12 x64 through `n`.** It would probably build unchanged, because node-sass 4.13 has a
  darwin-x64 Node 12 binary. But `n install` switches `/usr/local/bin/node` machine-wide, and this
  `n` has no download-only command. That changes the owner's machine, so it was left alone.
- **Pinning `canvas` or `cypress`.** Neither is needed for the browser build.

### A.3 The minimal changes (each becomes a patch if adopted)

1. **`package.json` (+ `package-lock.json`)**: `"node-sass": "^4.13.0"` → `"node-sass": "npm:sass@^1.108.2"`.
   sass-loader 7.1.0 calls `require("node-sass")` but accepts dart-sass by its `info` string
   (`node_modules/sass-loader/lib/loader.js:46`, `:101-105`), so `webpack.config.js` needs no change.
   The alternative is to set `options.implementation: require("sass")` in `webpack.config.js`
   (two loader entries); that edits the config instead of the package name.
2. **Three Sass slips that libsass tolerated** (10 insertions, 6 deletions):
   - `src/components/spaces/breeding/breeding-view.pea.sass:30`: trailing comma at the end of a selector list.
   - `src/components/spaces/organisms/chromosome-viewer.sass:45`: `margin 5px 0` has no colon.
   - `src/components/spaces/organisms/organisms-container.sass:144-149`: `from {opacity: 0}` uses braces
     inside the indented syntax. It was rewritten as nested `from` / `opacity: 0`.
3. **Build environment, not a patch.** Install with `npm ci --ignore-scripts`. On Node ≥17, build with
   `NODE_OPTIONS=--openssl-legacy-provider`.

Not verified: whether dart-sass output is visually identical to libsass output. The screenshots
looked right to the eye, but no pixel comparison against `connected-bio-spaces.concord.org` was
done, because requests to Concord hosts are not allowed.

### A.4 Headless load (copy's `dist`, `python3 -m http.server 5291`, stopped afterwards)

| URL query (JSON, URL-encoded) | Rendered | Left title | Canvases |
|---|---|---|---|
| none | top bar "Deer Mice", Explore column, empty main panel (`main-content none`) | – | 0 |
| `{"unit":"mouse","ui":{"investigationPanelSpace":"populations"}}` | population field with about 30 mice, toolbar, "Fur Colors vs Time" chart | Explore: Population | 4 |
| `…"organism"…` | two organism rows | Explore: Organism | 4 |
| `…"breeding"…` | nesting view, 6 pairs | Explore: Nesting Pairs | 0 |
| `…"dna"…` | **empty main panel** (see §1) | – | 0 |
| `{"unit":"pea","ui":{"investigationPanelSpace":"breeding"}}` | "Peas", greenhouse | Explore: Greenhouse Experiments | 0 |
| `{"unit":"pea","ui":{"investigationPanelSpace":"populations"}}` | empty main panel (pea has no population model) | – | 0 |

- **Page errors.** None. Each page made 2 external requests (blocked), which logged as
  `net::ERR_FAILED`; they are probably web fonts.
- **Responsiveness under load.** With the population space open, the page did not respond to
  Playwright queries for about 30 s after load. This was measured under load average 62, so the
  cause is unknown.
- **Population run.** Run → the button label changed to "Pause" → Pause → Collect mode → a click
  on the canvas put a mouse in the backpack after 3 clicks. All of this worked.

## 1. Units, authoring and configuration

**How configuration is read.** The whole query string is one URL-encoded JSON object
(`src/utilities/url-params.ts:10-19`). If it does not parse, the result is `{unit:"mouse"}`.
The page builds its starting state as
`merge({}, defaultAuthoring, urlParams, studentData)` (`src/index.tsx:38`), with the defaults in
`src/components/authoring.tsx:17-81`, and reads it **once**, at start (`modelInitialized`,
`src/index.tsx:20,34-36`). Nothing re-reads configuration at runtime, so changing configuration
means reloading the iframe. This is the same as wildfire.

**Special URL forms:**
- `?authoring…` turns on the JSON-schema authoring form (`url-params.ts:21-23`,
  `index.tsx:46-50`). The text `authoring` is stripped before parsing, so `?authoring{"unit":"pea"}` works.
- `mice-authoring.html` and `peas-authoring.html` are Formik authoring pages (`index.tsx:51-78`).
  Each opens `index.html?<json>` in a new window (`components/authoring-common.tsx:7-8`).
- `?saveToLocalStore` turns on localStorage save and restore under the key `cbioSaveState`
  (`index.tsx:31,89-91,142-144`). The flag is detected only when the query *starts* with that text
  (`url-params.ts:25-27`). Such a query is not valid JSON, so **this flag cannot be combined with
  any authored configuration**; it always runs the default mouse setup.
- There is no URL parameter that selects a "run", a seed or a level beyond those listed here.

**Units.** `unit` is `"mouse" | "pea"` (`src/authoring.d.ts:8`; definitions in `src/models/units.ts:135-453`).
- **mouse ("Deer Mice").** Population, organism and breeding spaces are all available.
  - The six fixed breeding pairs are RC×RR, CC×RR, CC×CC, RR×RR, RC×RC and CC×RC (`units.ts:237-244`).
  - Breeding charts: genotype, phenotype, sex (`units.ts:245`).
- **pea ("Peas").** **Breeding only.**
  - `createPopulationsModel` and `createOrganismsModel` return `null` for pea
    (`models/spaces/populations/populations.ts:12-14`, `models/spaces/organisms/organisms-space.ts:35-37`).
  - Its six "Experiments A–F" use plants rR, RR and rr, three of them self-fertilised
    (`units.ts:365-418`).
  - Charts: genotype and phenotype (`units.ts:419`).

**Spaces and the left panel.**
- `ui.show{Population,Breeding,Organism,DNA}Space` and `ui.investigationPanelSpace` select the
  buttons and the opening space (`authoring.d.ts:66-73`).
- If the opening space is not shown, it falls back to `"none"` (`models/ui.ts:9-25`).
- The left panel has two sections: "Explore", with one button per space, and "Sample", the
  backpack, which has 6 slots (`components/left-nav-panel.tsx:17-33`).
- `leftPanel:false` hides it, together with every Collect button (`populations-container.tsx:126`,
  `breeding-container.tsx:104`).
- `topBar` shows the title bar (`index.tsx:101,109`).

**Correction to the brief and to `CURRICULUM.md` §1a: there is no reachable DNA/protein space.**
- The DNA Explore button is hard-coded off: `const showDNASpace = false; // eventually use ui.showDNASpace && dna`
  (`components/left-nav-panel.tsx:40`).
- The space table maps `dna` to `undefined` (`components/main-content.tsx:26`), so
  `investigationPanelSpace:"dna"` renders an empty panel. This was observed in §A.4.
- The protein viewer exists, but **only inside the organism space**, as that row's right-hand
  "information" panel at receptor zoom (`components/spaces/organisms-space.tsx:107-121`).
- So the student sees three spaces (Population, Organism, Heredity) plus the backpack, not four.

**Second correction to `CURRICULUM.md`.** Its note says the mapping between the R/C and Rᴸ/Rᴰ
allele letters "was not checked". The code fixes it: **C = Rᴸ (light), R = Rᴰ (dark)**.
- The population chart labels the CC series "RᴸRᴸ Mice"
  (`mouse-populations-model.ts:78`, fed `numCC` at `:247`).
- CC mice are "white", which the UI calls light brown (`hawks-mice-interactive.ts:128-131`,
  `mice.ts:149`).
- The breeding pie labels CC as "RᴸRᴸ" (`units.ts:209`).

**Which controls each unit and configuration shows** (authored switches, `authoring.d.ts:82-142`):

| Authored switch | Shows or hides |
|---|---|
| `populations.showSwitchEnvironmentsButton` | the "Change" button (`mouse-populations-model.ts:458-464`) |
| `populations.includeNeutralEnvironment` | whether Change cycles through Mixed (`hawks-mice-interactive.ts:278-292`) |
| `populations.numHawks` | Add/Remove hawks is enabled only when > 0 (`mouse-populations-model.ts:443,454`) |
| `populations.inheritance.showStudentControlOf{Mutations,Inheritance}` | the Mutations and Inheritance checkboxes (`:488-510`) |
| `populations.enable{Color,Genotype,Alleles}Chart`, `enablePieChart` | the graph buttons and the pie toggle (`:514-546`, `populations-charts.tsx:95`) |
| `populations.showInspectGenotype` | genotype in the Inspect panel (`populations-space.tsx:41`) |
| `organisms.showZoomTo{Receptor,Nucleus}` | the zoom-in button at cell level (`components/zoom-control.tsx:59`) |
| `organisms.useMystery{Organelles,Substances}` | renamed labels (`organisms-space.ts:79-90`) |
| `breeding.enableStudentControlOfMutations` | the Mutations checkbox (`breeding.ts:420-428`) |
| `breeding.enableInspectGametes` | the Gametes Show/Hide toggle (`breeding-container.tsx:50`) |
| `breeding.show{Parent,Offspring}Genotype` | genotype labels and the Heterozygotes checkbox (`breeding.ts:409-418`) |
| `breeding.enable{Color,Genotype,Sex}Chart` | the graph buttons (`breeding.ts:431-471`) |
| `*.instructions` (Markdown) | the right panel's Instructions tab. When it is empty, the space opens on Data (`populations.ts:78-82`, `breeding.ts:280-284`, `organisms-space.ts:114-120`) |

## 2. The spaces

**Shared layout.**
- Each space is a `TwoUpDisplayComponent`: a left model panel and a right panel with three icon
  tabs, Instructions, Data and Information (`components/two-up-display.tsx:36-101`).
- The right panel has a footer row of "Graph:" buttons (`:103-161`).
- The organism space stacks two of these, one per row (`FourUpDisplayComponent`,
  `organisms-space.tsx:36-44`).
- The whole app is scaled with a CSS `transform: scale(…)` to fit its frame
  (`components/hoc/scaleToFit.tsx:82-89`; base width 1000, aspect 1.6/1.66, `index.tsx:22-29,100-105`).
  Host geometry must therefore come from `getBoundingClientRect`, never from hard-coded pixels.

**Charts.** All charts are Chart.js 2.9 through react-chartjs-2, drawn on `<canvas>`:
- line chart = `Scatter` (`components/charts/line-chart.tsx:2`);
- bar chart (`bar-chart.tsx:3`);
- pie chart = `Pie` (`pie-chart.tsx:3`).

### 2.1 Population space (mouse only)

**What the student does.** The student runs a mouse population on a beach, mixed or field
background. They add and remove hawks, change the environment, watch fur-colour counts change
over time, and inspect or collect individual mice.

**Rendering.**
- The field is drawn by `populations.js`, using **PIXI.js v2.2.9** (`node_modules/populations.js/src/views/environment-view.js:1,29`,
  `autoDetectRenderer`, so WebGL or canvas).
- It is mounted through `populations-react`'s `PopulationsView`
  (`components/spaces/populations/populations-container.tsx:103-107`).
- The environment is 450×480 model units, shown at 900 wide (`hawks-mice-interactive.ts:9-18`).
- Agents are PIXI sprites. They are not DOM elements.

**Controls.** The toolbar is in `populations-container.tsx:109-145`. Buttons come from
`mouse-populations-model.ts:431-512`.

| Control | Selector | Effect |
|---|---|---|
| Run / Pause | `[data-test=run-button]` | `populations.togglePlay()` (`populations.ts:84-93`) |
| Add / Remove (hawks) | `[data-test=Add]` / `[data-test=Remove]` (`data-test` = title, `populations-container.tsx:55`) | Adds `numHawks` hawks, `setHawksAdded`, and writes a chart annotation "Hawks added"/"Hawks removed" (`mouse-populations-model.ts:434-456`) |
| Change (environment) | `[data-test=Change]`; its label shows Beach / Mixed / Field | `interactive.switchEnvironments` → `model.setEnvironmentColor` and a chart annotation (`hawks-mice-interactive.ts:278-292`, `mouse-populations-model.ts:374-379`) |
| Inspect | `[data-test=inspect-button]` (**not unique**: it is reused 3× in breeding) | `toggleInteractionMode("inspect")`, which pauses the run (`populations.ts:130-145`). A mouse click then shows that mouse in Information (`populations-container.tsx:212-220`) |
| Collect | `[data-test=collect-button]` (also used in breeding) | `toggleInteractionMode("select")`. A mouse click copies it to the backpack and removes it from the field (`:200-211`) |
| Reset | `[data-test=reset-button]` | `populations.reset()` (`populations.ts:101-107`) |
| Females/Males, Heterozygotes checkboxes | `.populations-toolbar .check-container` (no `data-test`) | `setShowSexStack` / `setShowHeteroStack`. These are display overlays only |
| Mutations, Inheritance checkboxes | same | `setBreedWithMutations` / `setBreedWithInheritance`, plus a chart annotation |
| Right tabs | `[data-test=right-header] .button-holder` (3, in order) | `populations.setRightPanel` |
| Graph: Fur Colors / Genotypes / Alleles | `[data-test=right-footer] .button-holder` | `model.setChartType` (`mouse-populations-model.ts:410-413`) |
| Show All Data / Show Recent Data | `.chart-header .button-holder` (text) | `toggleShowMaxPoints` (`populations-charts.tsx:107-109`, `mouse-populations-model.ts:393-400`) |
| Pie toggle | `.chart-header .small-icon` | `toggleShowPieChart` |
| Time scrubber | `#line-chart-controls` (rc-slider); disabled while running | `chartData.setDataSetSubset` (`populations-charts.tsx:215-234`) |

**Data.**
- Each sample has 9 series: fur colours as counts (Light, Medium, Dark Brown); genotypes as
  percentages (RᴸRᴸ, RᴸRᴰ, RᴰRᴸ, RᴰRᴰ); alleles as percentages (Rᴸ, Rᴰ)
  (`mouse-populations-model.ts:35-162`).
- A sample is taken on every 5th model step, and time is `date/10` months (`:267-282`).
- The "recent" window is 25 points (`:33`).
- Chart annotations are vertical lines for environment changes and settings changes (`:284-323`).
- **The chart data lives in the MST population store**, but that store is never saved (§3).

### 2.2 Organism space (mouse only)

**What the student does.**
- The student drags (click-selects) a backpack mouse into one of two rows
  (`organisms-space.tsx:172-176`, `stores.ts:41-48`).
- They zoom from the whole mouse (an animated GIF in a canvas through `gifler`,
  `organisms/organism-view.tsx:29,56-76`) to the **cell**, then to the **receptor** (membrane) or
  the **nucleus**.
- At cell or receptor level they measure substance levels in a location, or add a substance.
- At receptor level they inspect the working or broken receptor protein, which opens the protein
  viewer. At nucleus level they condense, pair and colour the chromosomes and inspect one.

**Rendering.**
- Cell and receptor views are **Organelle** models (`createModel`, `organisms/organelle-wrapper.tsx:4,315-341`).
  Organelle draws on **fabric.js canvases**, using SVG art loaded into fabric objects
  (`:346-349`; the `node_modules/organelle/lib/organelle.js` bundle).
- Organelle agents (hormone dots, G-proteins) are created through `model.world.createAgent`
  (`:181,367-393`).
- The nucleus is **React-rendered inline SVG**. Its chromosome `<path>`s carry
  `data-name="c2a|c2b|c8a|c8b|x1|x2|y"` (`organisms/nucleus-view.tsx:126,205-215`), and SMIL
  `<animate>` morphs them between expanded, condensed and paired (`:197-204`).
- The chromosome viewer uses `react-inlinesvg` and `<img>` (`organisms/chromosome-viewer.tsx:2,95`).
- The protein viewer is inline SVG plus an rc-slider (`proteins/protein.tsx:113`, `proteins/protein-viewer.tsx:11`).

**Controls (per row).** The row index is 0 or 1. Every selector below appears **twice**, so it
must be scoped to the row's container.

| Control | Selector | Effect |
|---|---|---|
| Row slot (place / remove a mouse) | `.collect-button-holder` inside the row; `[data-test=x-close-backpack]` | `setRowBackpackMouse` / `clearRowBackpackMouse` (`organisms-space.ts:94-139`) |
| Zoom out / in | `[data-test=zoom-out]`, `[data-test=zoom-in]` | `row.setZoomLevel` (organism ↔ cell ↔ receptor). At cell level, zoom-in becomes a "target" toggle: `setMode("target-zoom")`, then click the receptor or the nucleus in the model (`zoom-control.tsx:66-85`, `organelle-wrapper.tsx:463-470`) |
| Measure | `[data-test=measure]` | `setMode("assay")`. Clicking a location then calls `setActiveAssay`, `setRightPanel("data")` and `setMode("normal")` (`organelle-wrapper.tsx:133-139`) |
| Add + substance radio (Pheomelanin, Eumelanin, Activated SP, Hormone) | `[data-test=add-substance]`; `.substance-type-container .radio-button.{pheomelanin,eumelanin,signal-protein,hormone}` | `setMode("add")`, `setSelectedSubstance`. A click in the model then calls `organismsMouse.addSubstance(organelle, substance, 100)`, with a see-saw for the melanins (`organelle-wrapper.tsx:144-161`) |
| Inspect (protein) | `[data-test=inspect]` | `setMode("inspect")`. Clicking a receptor calls `setSelectedOrganelle` and `setRightPanel("information")` (`:140-143`) |
| Nucleus: Condense/Expand, Pair/Unpair, Inspect, Color | `[data-test=condense]`, `[data-test=color]` (**used twice**: the Pair button and the Color checkbox, `manipulation-controls.tsx:104,123`), `[data-test=inspect-dna]` | `toggleNucleusCondense`, `toggleNucleusPair`, `setMode("inspect")`, `toggleNucleusColor`. Clicking a chromosome calls `setSelectedChromosome`, which opens Information (`organisms-row.ts:147-169`) |
| Protein viewer: DNA, "Amino acids on protein", slider, info box | footer checkboxes; rc-slider | `setShowProteinDNA`, `setShowProteinAminoAcidsOnProtein`, `organisms.setProteinSliderSelectedAminoAcidIndex`, `setShowInfoBox` (`organisms-space.tsx:47-71,148-165`) |

**Data.**
- The Data tab is a horizontal stacked bar chart: one group per measured location, one bar per
  substance, axis fixed at 0–800 (`organisms-row.ts:46-89`).
- Values come from `getSubstanceValue` = base value by fur phenotype (`mouse/mouse-cell-data.ts`)
  plus a delta (`mouse/organisms-mouse.ts:64-83`).
- The delta follows a deterministic birth/death update every 100 ms while the row is not paused
  (`:90-95,109-169`).
- An addition holds its level for 3.5 s before it decays (`:171-175`).
- The cell colour is set from the eumelanin level every model step (`organelle-wrapper.tsx:396-440`).

### 2.3 Breeding ("Heredity") space (mouse and pea)

**What the student does.**
- In the **nesting view** (6 nest pairs), the student clicks a pair to enter it
  (`nest-pair.tsx:137-147`, `breeding.ts:337-348`), or inspects a pair.
- In the **breeding view**, they press **Breed** to produce one litter of 3–5
  (`breeding.ts:286-292`, `:133-145`), scroll through the litters, show gametes, inspect a parent
  or an offspring, collect an offspring to the backpack, and **Reset** to clear that pair's litters.

**Rendering.** Plain DOM, with `<img>` stacks for mice and peas (`components/stacked-organism.tsx`),
an SVG arrow panel for the gametes (`breeding/arrow-panel.tsx:27`) and Chart.js pies in Data
(`breeding/breeding-data-nest-panel.tsx:90`).

**Controls.**

| Control | Selector | Effect |
|---|---|---|
| Nesting ↔ Breeding switch | `[data-test=breed-button]` (toolbar) | `toggleInteractionMode("breed")` + `clearInspectedNest`, or `clearNestPairActiveBreeding` (`breeding-container.tsx:136-143`) |
| Gametes Hide / Show | `[data-test=gametes-button] .inner-button.left/.right` | `hideGametes` / `showGametes` |
| Inspect, Collect | `[data-test=inspect-button]`, `[data-test=collect-button]` in `.breeding-toolbar` | `toggleInteractionMode` |
| Nest pair | `[data-test=nest-pair-background-image]` (6). A stacked-organism `<div>` sits over it and intercepts real clicks; Playwright needed `force:true` | `setNestPairCurrentBreeding` or `setInspectedNest` |
| **Breed** (in view) | `.breed-button-container button` (its `data-test` is the wrong value `inspect-button`, `breeding-view.tsx:118`) | `breeding.breedLitter()` |
| **Reset** (in view) | `.reset-button-container button` (also `data-test=inspect-button`, `:142`) | `breeding.clearLitters()` |
| Litter scroll | rc-slider in the offspring area (`:206`), mouse wheel | component state only. **Not in the store** |
| Offspring / parent click | `.litter` items | `setInspectedMouse` (inspect mode) or `backpack.addCollectedMouse` (select mode) (`breeding-view.tsx:357-376`) |
| Females/Males, Heterozygotes, Mutations checkboxes | `.breeding-toolbar .check-container` | `setShowSexStack`, `setShowHeteroStack`, `setBreedWithMutations` |
| Graph: phenotype / Genotypes / Sex | right footer | `setChartType` |
| Data panel pie click | per pair | `setNestPairCurrentBreeding` (`breeding-data-nest-panel.tsx:94-99`) |

Dead code: `setInspectedGamete` (`breeding.ts:353-356`) has no caller in `src/components`.

### 2.4 Backpack ("Sample")

Six slots in the left panel (`left-nav-panel.tsx:67-86`):
- **Click a slot** to select it (`backpack.selectMouse`).
- **× to remove** it (`collect-button.tsx:43-50,102-109`).
- In the organism space, the selected mouse is placed into the first empty row
  (`stores.ts:41-48`).

See §7.

## 3. State tree

**There is no single root.**
- `createStores` builds **five independent MST trees**: `ui`, `backpack`, `populations` (mouse
  only), `organisms` (mouse only) and `breeding` (`src/models/stores.ts:30-78`).
- They are joined by a plain object handed to the mobx-react `Provider` (`index.tsx:107-111`).
- `organisms` refers to backpack mice by explicit `resolveIdentifier` (`organisms-space.ts:40-47`).

**`getUserSnapshot`** (`stores.ts:98-122`) contains:
- `version: 1`;
- `ui.investigationPanelSpace`;
- `backpack.collectedMice`;
- `breeding.backgroundType` and `breeding.nestPairs`;
- `organisms.organismsMice` and `organisms.rows`.

It **excludes**:
- **the whole population store**: the run state, chart data, annotations, hawks and environment
  colour;
- all population agent state;
- organism substance deltas;
- breeding UI state (mode, inspect info, chart type, gametes shown, which pair is open);
- litter scroll position;
- every right-panel choice except the organism rows' `rightPanel`;
- per-row hover, selection, substance and chromosome (removed by `postProcessSnapshot`,
  `organisms-row.ts:172-183`).

It is published:
- on every `onSnapshot` of `backpack`, `ui`, `organisms` and `breeding`, **not** of `populations`
  (`index.tsx:83-98`);
- as `window.saveState`;
- through `phone.post("interactiveState", …)`;
- and to localStorage when `saveToLocalStore` is set.

The snapshot contains live MST nodes, sent by structured clone
(`node_modules/iframe-phone/lib/iframe-endpoint.js:12-21`). It is queued until the parent
answers `hello` (`:35-39,66-72`). A request `getInteractiveState` is answered `"nochange"`
(`index.tsx:128-130`).

**Measured** (§A.4 probes, default mouse configuration):
- Before any student change, `window.saveState` is `null`. Nothing is posted until a store changes.
- After entering one nest: 3,131 bytes.
- After one litter: 3,598 bytes.
- After 25 litters in one pair: 3,218 bytes, because litters are condensed (next paragraph).
- After Run, 10 s, Pause: **still `null`**. A population run produces no snapshot.
- After collecting one mouse: 3,243 bytes.

**Does applying a snapshot restore a space faithfully?**
- **Population: no.**
  - Agent state lives only inside populations.js (`env.agents`). On the first load it is rebuilt
    at random (`interactive.setup` → 30 mice, `hawks-mice-interactive.ts:182-187`).
  - Within one page session, leaving the space stashes the live agent objects in a module
    variable and puts them back on return (`populations.ts:114-117`,
    `mouse-populations-model.ts:176,338-349,417-421`, `hawks-mice-interactive.ts:389-406`).
  - Nothing of this survives a reload.
- **Breeding: almost.**
  - Pairs and litters are restored, **unless a pair has more than 20 litters**. Then
    `postProcessSnapshot` saves only `{litters, offspringByGenotype}` (`breeding.ts:151-171`), and
    `afterCreate` rebuilds the litters **at random**: shuffled genotypes, random litter sizes,
    random offspring sexes (`:172-220`).
  - The background colour is random if it is not saved (`:226-229`), and parent sexes are random
    on first creation (`:233-234`).
  - Mice get fresh `uuid`s on creation.
- **Organism: partly.**
  - Rows, zoom level, mode, measured locations and nucleus state are restored. Substance deltas
    are not (`organisms-mouse.ts:53-62` keeps them in a closure), so levels restart at base values.
- **When restore happens.** Only at load, through `initInteractive.interactiveState` or
  `linkedState` (`index.tsx:118-125`). There is no in-place restore path in the app.

## 4. Evidence: the smallest tap

**Nothing exists to replace the wildfire log.** No `log(` calls exist, there is no
`lara-interactive-api`, and the only `onAction` uses are two internal ones: deselecting backpack
mice (`stores.ts:53-65`) and animations (`populations-charts.tsx:49-54`, `nucleus-view.tsx:96`).

**Options, cheapest first. Each was checked on the built copy from a same-origin host page,
`host-probe.html`, which performs the iframe-phone handshake.**

1. **`interactiveState` diffing (no patch). Verified.**
   - The host received `supportedFeatures`, then one `interactiveState` per store change: 3,131 B
     on entering a nest and 3,598 B after Breed.
   - It **cannot** see the population space at all: Run, Pause, Reset, hawks, environment change,
     checkboxes and charts produced no message (verified for Add, Run, Pause, Reset).
   - It does not see the organism substance additions, the breeding mode, inspect selections or
     the chart type.
   - Snapshots fire on any store change, so the host learns *what changed*, not *what the student
     pressed*.
   - **Not sufficient alone.**
2. **populations.js DOM events (no patch). Verified.**
   - `populations.js` publishes every lifecycle event as `document.dispatchEvent(new CustomEvent(type, {detail}))`
     (`node_modules/populations.js/src/events.js:17-21`).
   - The event types are `environment-start`, `-stop`, `-step` and `-reset`, plus `agent-added`
     `{agent}` and `agent-eaten` `{predator, prey}` (`src/models/environment.js:601-607`,
     `src/models/agents/basic-animal.js:206`).
   - A host listener on `iframe.contentDocument` received `agent-added` 72, `environment-start` 1,
     `environment-step` 6, `environment-stop` 2 and `environment-reset` 1 for Add hawks, Run,
     25 s, Pause, Reset. Stop counts twice because reset also stops. Only 6 steps ran in 25 s
     under the machine load.
   - This gives the population run lifecycle without a patch, but not *why* (it does not show
     hawks, environment changes or checkboxes).
3. **MST middleware through the React fiber (no patch). Verified.**
   - The host walked `iframe.contentDocument.getElementById("app")._reactRootContainer._internalRoot.current`
     and found the `Provider`'s `stores` prop on the 2nd fiber visited.
   - It installed `stores[k].$treenode.addMiddleWare(fn)` on each of the 5 roots and kept calls
     with `type==="action" && parentId===0`.
   - Recorded for nest → Breed → Population button: `breeding.setNestPairCurrentBreeding([id])`,
     `breeding.breedLitter([])`, `ui.setInvestigationPanelSpace(["populations"])`,
     `populations setViewHeight([400])` at `/model/chartData`, `populations.initializeGraph([])`.
   - This is a full student-action stream with arguments and paths.
   - **Risk:** `$treenode`, `addMiddleWare` (with that capital W) and `_reactRootContainer` are
     internals of mobx-state-tree 3.4.0 and React 16. They are stable only because the pin never
     moves.
4. **Recommended patch (if a patch is acceptable).** About 20 lines in `src/index.tsx`, after
   `createStores` (line 80):
   - set `window.cbioStores = stores`;
   - for each defined root, `onAction(root, call => phone.post("log", {store: k, ...call}), true)`.
     This is MST's public API (`onAction`, already imported in `stores.ts:12`); `true` attaches
     after the action runs.
   - optionally, `phone.post("log", …)` on populations.js `Events` for start, stop, reset and eaten.
   - This is the same shape as the wildfire patches: one new file or hook, written so that it
     could plausibly be an upstream pull request.
   - Under the repo's rules this is a new patch series for `connected-bio-spaces` and must be
     named in a governing plan first (`docs/sims/README.md`, "Where things go"; plan amendment 62).

**Noise a tap must drop.** Each item below is a separate top-level action:
- `addDataPoint` × 9 every 5th step, at `/model/chartData/dataSets/N`;
- `setViewHeight`;
- `setHoveredOrganelle` and `setHoveredZoomTarget` on every hover;
- `setPaused`, which is a consequence of `setMode`;
- `deselectMouse`, caused by `stores.ts:53-65`.

The organism substance `SubstanceDelta.setAmount` calls run every 100 ms, but on detached roots,
so the store taps never see them (`organisms-mouse.ts:57-62,166`).

**MST actions that are meaningful student moves.** A tap would record these.

| Space | Action (path) | Student move |
|---|---|---|
| any | `ui.setInvestigationPanelSpace(space)` | opened a space |
| backpack | `addCollectedMouse(mouse)` | collected a sample (sex, genotype, origin) |
| backpack | `removeCollectedMouse(i)`, `selectMouse(m)` | discarded or selected a sample |
| population | `togglePlay` (or `play`/`pause`), `reset` (root) | run, pause, reset |
| population | `model.setHawksAdded(bool)` + `model.addSettingsAnnotation(label)` | added or removed hawks |
| population | `model.setEnvironmentColor(color)` | changed environment (note: it is called from populations.js code, not from a button handler) |
| population | `model.setBreedWithMutations`, `model.setBreedWithInheritance` | changed the genetics settings |
| population | `toggleInteractionMode("inspect"|"select")`, `model.setInspectedMouse(m)` | inspected a mouse |
| population | `model.setChartType`, `model.toggleShowMaxPoints`, `model.toggleShowPieChart`, `setRightPanel` | used the graph |
| population | `model.setShowSexStack`, `model.setShowHeteroStack` | turned on overlays |
| organism | `setRowBackpackMouse(row, m)`, `clearRowBackpackMouse(row)` | chose which mouse to study |
| organism | `rows/N.setZoomLevel(level)`, `rows/N.setMode(mode)` | navigated levels and tools |
| organism | `rows/N.setActiveAssay(organelle)` | measured a location |
| organism | `organismsMice/N.addSubstance(organelle, substance, ±100)` | added a substance (the experiment) |
| organism | `rows/N.setSelectedSubstance` | chose a substance |
| organism | `rows/N.setSelectedOrganelle(receptorWorking|Broken)` | inspected a protein |
| organism | `rows/N.toggleNucleusCondense`, `toggleNucleusPair`, `toggleNucleusColor`, `setSelectedChromosome(id)` | nucleus work |
| organism | `setProteinSliderSelectedAminoAcidIndex`, `setShowInfoBox`, `rows/N.setShowProteinDNA`, `setShowProteinAminoAcidsOnProtein` | explored the protein |
| breeding | `setNestPairCurrentBreeding(id)`, `clearNestPairActiveBreeding()` | opened or closed a pair |
| breeding | `breedLitter()` | bred one litter |
| breeding | `clearLitters()` | reset the pair |
| breeding | `setInspectedNest(id)`, `setInspectedMouse(mouseId, pairId, litter, isParent)` | inspected |
| breeding | `showGametes`/`hideGametes`, `toggleInteractionMode`, `setBreedWithMutations`, `setShowSexStack`/`setShowHeteroStack`, `setChartType`, `setRightPanel` | display and settings |

**Gap.** The *outcome* of `breedLitter` (which offspring were born) is not in the action's
arguments. Read it afterwards from `nestPairs[i].litters`, either from the snapshot or from the
store.

## 5. Is there a "run"?

**Population: yes, but it is open-ended and has no outcome.** The lifecycle is:
- **Load.**
  - `createInteractive` builds the populations.js `Environment` with one rule that sets each
    mouse's "chance of being seen" from its colour and the background (`hawks-mice-interactive.ts:9-42`).
  - After preloading, `setup()` adds 30 mice at the authored percentages (`:89-91,157-185`).
  - About 1 s after the first mount, the graph gets its first point (`populations-container.tsx:30-38`).
- **Run.**
  - `togglePlay` → `interactive.play()` (`populations.ts:84-93`). That clicks populations.js's
    hidden toolbar button, which calls `environment.start()`
    (`node_modules/populations.js/src/ui/interactive.js:134-136`, `src/models/environment.js:446-459`).
  - `start()` starts a `setTimeout` loop at a 54.5 ms default delay and fires `environment-start`.
  - The MST flag `isPlaying` follows the populations.js `START`, `STOP` and `RESET` events
    (`populations.ts:52-59`).
- **Each step** (`environment.js:467-483`). The rules run, then each agent steps: mice wander,
  mate, age and die, and hawks hunt. Dead agents are removed and `environment-step` fires.
  - The app's step listener reseeds the field if fewer than 5 mice remain
    (`hawks-mice-interactive.ts:328-344`).
  - **It also "stabilises"**: without mutations, any colour that falls to 1 is topped back up to 3,
    unless hawks are present and the colour is wrong for the background (`:346-373`).
  - Carrying capacity is 50, or 10 when only the wrong colour is left (`:375-386`).
  - A data point is added every 5th step (`mouse-populations-model.ts:274-282`).
- **Pause.** `togglePlay` → `stop()`. Inspect or Collect mode also pauses, and leaving that mode
  resumes the run if it was running (`populations.ts:130-145`).
- **Reset.** `populations.reset()` → stop. After 100 ms, `model.reset()` → `interactive.reset()`
  (populations.js `environment.reset()`, which removes all agents, sets date = 0 and fires
  `RESET`) → `setup()` repopulates 30 mice. Then `setHawksAdded(false)` and `initializeGraph()`
  clear the chart and annotations (`populations.ts:101-107`, `mouse-populations-model.ts:386-392,325-332`).
  The environment colour is *not* reset.
- **Leave the space.** `close()` → stop + `saveInteractive()`. The agents survive in memory until
  the space is reopened (§3).
- **Ends.** **Never on its own.** No step limit, extinction end or `SimulationEnded` equivalent
  exists, and the stabiliser above prevents extinction in most configurations.
- **What a "run record" would hold.**
  - setup: environment, hawks on or off, inheritance and mutations, the initial mix;
  - the settings changes *within* the run, which the chart's own annotations already mark;
  - the time series.
  - Natural cut points are Run…Pause intervals, or Reset-to-Reset epochs, and the student can
    change the environment or the hawks mid-run. This is a different shape from wildfire's
    "SimulationStarted → SimulationEnded{ByItself}" (`apps/activity/src/evidence/runs.ts:4-12`).

**Organism: no run.** The natural units of activity are:
- *place a mouse in a row*, then *measure a location* (`setActiveAssay`);
- *add a substance to a location* (`addSubstance`) and watch the bar respond over the next few
  seconds;
- *compare the two rows* (two mice side by side is the design);
- *inspect a receptor protein*;
- *condense, pair or colour the nucleus and inspect a chromosome*.

The substance model is continuous in time, but there is no start or stop. The row pauses only
while in add, assay or inspect mode (`organisms-row.ts:124-134`).

**Breeding: no run.** The natural units are:
- *open a pair*;
- *breed one litter* (one action, one random outcome of 3–5 offspring);
- *accumulate litters* (the pie chart and "Total offspring" are the pair's running outcome);
- *reset the pair*;
- *inspect a parent or offspring*;
- *collect an offspring*.

A pair's growing litter set is the closest thing to an "experiment", and Reset is its only boundary.

## 6. Randomness

There is **no seed anywhere**. populations.js and organelle call `Math.random` directly, and
lodash `shuffle` uses it too.

**`Math.random` in `src/` (9 non-test files).**

| Site | Drives | Live? |
|---|---|---|
| `models/spaces/populations/mouse-model/mice.ts:83,96,100,108,159,179,194,211,233,237` | mating chance, wander speed and direction, mate success, old-age death, whether a body is left, mutation, random offspring colour | yes |
| `…/hawks.ts:24` | hawk circling phase | yes |
| `…/hawks-mice-interactive.ts:205,224,250,334` | starting age, heterozygote orientation, which mouse the newborns appear beside | yes |
| `models/spaces/breeding/breeding.ts:194,207,227,233,289` (+ lodash `shuffle` at `:143,188,198,216`) | litter size 3–5, rebuilt litters, background colour, parent sex, gamete display order | yes |
| `utilities/genetics.ts:23,25,27,33` | which allele each gamete carries, mutation, X/Y | yes (breeding) |
| `components/collect-button.tsx:97-99` | `addTestMouseToBackpack` | **dead** (never called) |
| `components/spaces/proteins/util/amino-acid-utils.ts:178` | `convertAminoAcidsToCodons` | **dead** (no caller) |
| `utilities/data.ts:51` | `shuffle` | **dead** (only `downsample` is imported) |
| `components/spaces/organisms/nucleus-view.tsx:84,121` | DOM keys | irrelevant |

**Library internals.**
- populations.js: `src/helpers.js:38,48,53`, `src/models/agent.js:140,249,276,305`,
  `src/models/environment.js:202-204` (random locations), plus hunting in
  `agents/basic-animal.js`.
- organelle: 18 `Math.random` occurrences in `lib/organelle.js`. These are visual only; the
  substance numbers are deterministic.
- `uuid` v4 ids are random too.

**What seeding would take.** Replace `Math.random` with a seeded PRNG *before the bundle runs*
(for example `Math.random = mulberry32(seed)` in a small patch at the top of `src/index.tsx`).
This covers app code, populations.js, lodash and uuid in one place.
- **Population.** Even with a seed, a re-simulation reproduces only if the *timing* of student
  actions relative to steps is also reproduced, because hawks, environment changes, Inspect
  pauses and collected mice all change the step sequence. The run loop is `setTimeout`-driven.
  This was not tested.
- **Breeding.** A seed plus the ordered list of `breedLitter` calls reproduces litters exactly,
  because there is no time dependence.

**What "save and replay" would mean, per space.**
- **Population.** Restore is impossible from the snapshot (§3). Re-simulation needs a seed *and*
  step-indexed action timing. **Play back recorded chart data**: the 9 series plus annotations
  live in `populations.model.chartData`, which the tap in §4 can read. This is the practical
  meaning, and it matches what the student actually reasons about.
- **Breeding.** Restore the snapshot (exact up to 20 litters per pair), or replay the action log
  with a seed.
- **Organism.** Restore the snapshot for structure. Replay the `addSubstance` actions with their
  timestamps to recreate the levels; the update is deterministic, but tied to its 100 ms timer.

## 7. Backpack / collect

**Yes, it is already a "saved sample" concept, with up to 6 slots.**
- `BackpackModel { collectedMice: BackpackMouse[], maxSlots: 6, activeMouse: reference }`
  (`models/backpack.ts:4-9`).
- Each `BackpackMouse` is `{species, id (uuid), sex, genotype, label, originMouseRefId?}`
  (`models/backpack-mouse.ts:15-23`). Phenotype and images are derived.

**Sources.**
- Population Collect builds a new `BackpackMouse` from the agent's sex and genotype and removes
  the agent from the field (`populations-container.tsx:200-211`). It records **no** time, no
  environment and no run, and no origin id.
- Breeding Collect copies an offspring or parent with `originMouseRefId` = the source mouse id.
  `cloneExists` prevents duplicates, and the nest view outlines collected offspring
  (`breeding-view.tsx:357-376`, `nest-pair.tsx:121-135`, `backpack.ts:30-32`).
- Authors can pre-load the backpack (`authoring.d.ts:74-81`).

**Use and storage.**
- It is the hand-off between spaces: organism rows reference backpack mice
  (`organisms-mouse.ts:48`).
- It is **in `getUserSnapshot`** (`stores.ts:104-106`), so it persists through `interactiveState`
  and localStorage.
- When the backpack is full, `addCollectedMouse` returns `false` silently (`backpack.ts:41-47`).

## 8. Seams for an avatar (look, point, pulse a ring, highlight inside a view)

**Precondition.** The sim is self-hosted on the same origin as our page, as wildfire is. Then
`iframe.contentDocument` is readable, which the host probe confirmed.

**Reachable with no patch.**
- **Geometry for looking, pointing and rings.** Every control is DOM and can be measured with
  `getBoundingClientRect`, which accounts for the CSS scale transform.
- **Stable `data-test` hooks** exist for the main controls (§2 tables): `run-button`, `Add`,
  `Remove`, `Change`, `inspect-button`, `collect-button`, `reset-button`, `measure`,
  `add-substance`, `inspect`, `zoom-in`, `zoom-out`, `condense`, `inspect-dna`, `breed-button`,
  `gametes-button`, `nest-pair-background-image`, `backpack-items`, `explore-options`,
  `left-panel`, `right-header`, `right-content`, `right-footer`, `line-chart`, `bar-chart`.
- **Selector defects**, to be handled with structural selectors:
  - `inspect-button` is on 3 different breeding buttons, including Breed and Reset
    (`breeding-view.tsx:118,142`);
  - `color` is on two nucleus controls;
  - all organism selectors repeat per row;
  - checkboxes and graph buttons have no `data-test`; select them by container class and text.
- **Highlight inside the population view.** The app already draws a "hover-indicator" sprite on any
  agent whose `hover` trait is `"inspect"` or `"select"` (`mice.ts:278,288-313`; set by
  `populations-container.tsx:221-227`).
  - The host gets agent objects from the `agent-added` event `detail.agent` (§4 option 2), or
    from `stores.populations.interactive.environment.agents` (option 3).
  - It can then call `agent.set("hover","select")` to ring a mouse with no patch.
  - Not visually verified.
  - Agent coordinates are model units (450×480 shown at 900 px wide, `hawks-mice-interactive.ts:9-17`)
    and need scaling to the canvas rectangle.
- **Highlight in the nucleus.** Chromosome `<path data-name=…>` elements are in the DOM. Changing
  their stroke is drawing over the sim's own art, so check this against the owner's rule
  (`HANDOFF` §6).
- **Breeding and backpack.** Everything is DOM: litters, nest images, backpack slots.
- **Graphs.** Chart.js 2 instances are reachable as `Chart.instances` inside the iframe only if
  the `Chart` global exists, and the bundle imports it as a module. **Not verified.** Without
  that, reading plotted geometry needs the chart's own plugin, which is what wildfire's patch 0003
  did.

**Needs a patch (or the fiber hack).**
- **An action stream** (§4).
- **A line halo in the population chart** like wildfire's `hazbotGraph.highlight`: a Chart.js
  plugin in `components/charts/line-chart.tsx`.
- **Highlighting inside the organelle (fabric) cell view.** The organelle `model` is a private
  field of the `OrganelleWrapper` class component (`organelle-wrapper.tsx:43`). It is reachable
  only through the fiber's `stateNode.model`, and then `model.view.getModelSvgObjectById(id).setColor(…)`,
  as the app itself does at `:416-433`. **Not verified.**
- **Pressing controls for the student.** This is the same rule as wildfire: `operate` stays off
  (`HANDOFF` §6).

## 9. Where this breaks Hazbot's wildfire assumptions

1. **There is no log spine.**
   - Wildfire's whole evidence path assumes one LARA log stream of `{name, data}` events
     (`packages/contracts/src/evidence.ts:41-47` `StreamEvent`).
   - Here, the stream must be built from 5 MST roots plus populations.js DOM events, or from
     snapshot diffs.
   - Event names would be MST action names with paths and positional arguments, not semantic log
     names. The `student-event` entry can carry them, but every downstream fold that switches on
     wildfire names (`SimulationStarted`, …) does not apply.
2. **"Runs" exist only in one space, and differently there.**
   - `createRunTracker`/`deriveRuns` (`apps/activity/src/evidence/runs.ts:13-61,119-133`) need a
     start, a natural end (`ByItself`) and an outcome payload.
   - The population space has start and stop but no end or outcome, and settings change mid-run.
   - Breeding and organism have no runs at all.
   - `RunRecord` (`evidence.ts:255-275`) is wildfire-shaped (zones, wind, sparks, burned acres).
   - A Connected Bio equivalent needs other units: *epochs* between Resets, *litters per pair*,
     and *substance additions per row*.
3. **There is no single 3D view and no camera.**
   - The views are a PIXI 2D canvas (population), fabric canvases (cell and receptor), a GIF in a
     canvas (organism), inline SVG (nucleus, protein) and DOM (breeding).
   - Wildfire patches 0001 and 0002 (camera, terrain highlight) have no counterpart.
   - Pointing into a view means mapping model coordinates to a 2D canvas rectangle per view.
4. **There is more than one graph, and more than one of each.**
   - The population line chart switches between 3 data sets (counts versus percentages), has a pie
     option, and carries its own annotations.
   - The organism space has **two** bar charts, one per row.
   - Breeding has one pie per pair.
   - Every graph sits behind the right panel's "Data" tab, per space and per row.
   - Wildfire's single graph tab and single `hazbotGraph` do not generalise.
5. **Navigation inside the sim.**
   - The student moves between spaces inside one iframe (`setInvestigationPanelSpace`).
   - Organism rows hold two different mice.
   - Sampled mice carry across spaces through the backpack.
   - Wildfire's "rung = one page = one configuration" mapping holds only for the authored page
     configuration. Within a page, Hazbot must track the current space, row and zoom level as state.

Also different:
- **Restore after reload is lossy.** The population space restarts, litters are re-randomised
  above 20, and organism levels reset. This matters to the evidence record's "continuing across
  reloads".
- **No `Math.random` seed means replay is not byte-identical** without the seeding patch in §6.

## 10. Not verified, and open questions

**Not verified:**
- Visual parity of the dart-sass build with libsass or the deployed site.
- A build on Node 12 x64, which upstream CI used. It was not tried, because `n install` would
  switch the machine's `node`.
- The `agent.set("hover", …)` highlight, done from the host.
- Fabric highlighting through the fiber's `stateNode.model`.
- Chart.js instance access from the host.
- Whether `onSnapshot` fires on pure hover changes in the organism rows. `postProcessSnapshot`
  strips the hover fields, but the reaction may still emit. If it does, hover would cause an
  `interactiveState` post. This was not measured.
- populations.js's own iframe-phone hooks (`play`/`stop`/`reset` messages,
  `node_modules/populations.js/src/ui/interactive.js:38-66`) are guarded by a global
  `iframePhone`, which this bundle does not define. They are probably inactive. No such messages
  were seen in the host probe.
- Whether a seeded `Math.random` reproduces a population run.
- Behaviour and timing on an unloaded machine. Every browser measurement here was taken at load
  average about 62. The roughly 30 s of post-load unresponsiveness on the population page is
  unexplained.
- The organism space was rendered but not exercised: no zoom, measure or add-substance was
  scripted.
- The pea unit's breeding was rendered but not exercised.

**Open questions (the owner's to decide, not decided here):**
- **Patch policy.** The build needs 2 patches (§A.3). An action stream through the public MST API
  needs a third. The zero-patch fiber tap relies on library internals. `docs/sims/README.md`
  requires each patch to be named in a governing plan first.
- **What counts as a "run" for Connected Bio evidence.** Reset epochs, Run–Pause intervals,
  litters, or substance additions? This decides whether `RunRecord` is generalised or replaced.
- **Persistence.** Should Hazbot's page keep its own record of population chart data and litters,
  given that upstream's snapshot drops or condenses both?
- **Pea scope.** Pea is breeding only and has no backpack use in its authoring page
  (`index.tsx:63-78`, `leftPanel:false`). Is it in scope?

## Scratch artefacts (session-local, not kept)

The build logs, the throwaway copy with the patched `package.json` and Sass files, the probe
scripts and the screenshots were left in this session's scratch directory, which may be cleared:
`/private/tmp/claude-502/-Users-chaddorsey-Dropbox-dev-hazbot/bc3bf5fc-d0a0-40f3-ad7d-224b5f3f065f/scratchpad/`
(`build/01…17-*.log`, `build/sass-fixes.diff`, `build/package-json.diff`, `cbs-copy/`,
`probe*.mjs`, `shots/`). Everything needed to redo the work is in §A.2 and §A.3. The clone
`upstream/connected-bio-spaces` now holds a `node_modules/` from `npm ci --ignore-scripts`
(git-ignored) and no `dist/`.
