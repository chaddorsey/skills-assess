# The Evolution Readiness simulations (`evolution-readiness`): inventory

Written 2026-12-09 in plan 022, unit ER0 (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`,
which governs; completion note `docs/completion/022-ER0.md`), branch `evolution-readiness`, worktree
`/Users/chaddorsey/.hazbot-worktrees/evo`. What upstream is, what was pinned and built, and what the later
units build on. Everything here was read from the pinned sources or measured in Node; **nothing was run in a
browser** (ER1 is the first run). The reading agent's full report on the two repositories, with every message
string quoted, every control, chart option and image, is kept verbatim as Appendix A of
`docs/completion/022-PLANNING.md`; this inventory names the section of it to read rather than copying it.

Sections "Events", "State" and "Images" describe upstream as pinned; plan 022's ER9 brings them up to what was
built.

## Verdicts

| Question | Verdict | Evidence |
|---|---|---|
| Can the pin be cloned anonymously? | Yes | `npm run upstream:sync -- evolution-readiness` cloned `https://github.com/concord-consortium/populations-models.git` with no login, twice exit 0, HEAD `867018e52db0fbb886c4e8dc91b96006390d94c6` both times; push URL `DISABLED-no-push` |
| Does it build with the pattern's `build:sim`? | Yes, by compiling and copying (K4): no Brunch, no Bower, no Jade build | `npm run build:sim -- evolution-readiness` exit 0; 45 files (23 models, 10 species, 11 environments, `js/vendor.js`), 1,440 KB; two builds byte-identical |
| Does every model file the pages load resolve its `require`s? | Yes | `scripts/er-incarnations.test.mjs`: for each of the 24 incarnations, every `require` in its compiled scripts names a module `vendor.js` registers (24 modules) or one of its own scripts registers; 33 distinct names, 0 unresolved |
| Is the incarnation manifest what the upstream pages say? | Yes | `scripts/er-incarnations.test.mjs` compares `scripts` and `domIds` of each of the 24 entries with its Jade page |
| Is there a guard that the art changes no model? | Yes: gate D | `scripts/er-retained.test.mjs` with `fixtures/evolution-readiness/{species,environments}.json`, written from the unpatched pin; a changed def (tried: `MATURITY_AGE` 25 to 26 in `varied-plants.coffee`) fails it |
| Can it run offline as upstream ships it? | No | Every page loads `www.google.com/jsapi`, Font Awesome from `netdna.bootstrapcdn.com`, and seven load d3 from `cdnjs.cloudflare.com`; the repo's network guard refuses all three. Plan 022 K7: the charts and icons are ours |
| Does it log what a student does? | Almost nothing | Only the three dam pages post `log`; plan 022 K8: the shell logs every incarnation |
| Is it seeded? | No | `Math.random` throughout; plan 022 K9: the shell seeds it |

## What is pinned

| Lock key | Repository | Commit | Role |
|---|---|---|---|
| `evolution-readiness` | `concord-consortium/populations-models` | `867018e52db0fbb886c4e8dc91b96006390d94c6` (`master`, 2020-10-01, "Update seed pack image for water field") | the simulations: models, species, environments, Jade pages, images, and the committed built library `vendor.js` (1,096,523 bytes, sha-256 `fc078264f9c51d254e6300b95be0079a11f507dad44f4a3745584021aef6f72a`) |
| `populations-js` | `concord-consortium/populations.js` | `604c76a026d185f57f4151dce77db85dc4061508` (`master`, 2019-02-14, package version 0.1.13) | reference only: the library's source. Not built (`scripts/build-sim.mjs` `NOT_A_SIMULATION`). The models run on the 0.0.8 build inside `vendor.js`, not on this (`022-PLANNING.md` section 4) |

Patches: none in ER0. Plan 022 K6 names exactly three (`0001-no-own-logging.patch`, `0002-redrawn-organisms.patch`,
`0003-redrawn-environments.patch`), written in ER2, ER6, ER7; `scripts/er-retained.test.mjs` refuses any other file in
`patches/evolution-readiness/`. Rejected pins (plan 022 section 4): the 2018 `gh-pages` deploy (`706e1eb`; four
incarnations missing, ten files stale), branch `rabbits-genome` (a 2018 experiment on a later library release).

## Compile and bundle

- **Tool:** `tools/populations-build/` (its own `package.json` and `package-lock.json`; `tools/` is not an npm
  workspace, so the root lockfile is unchanged). Pinned: `coffee-script` 1.7.1 (the line upstream's
  `coffee-script-brunch ~1.7.2` brings), `jade` 1.11.0 (read-only: renders the upstream pages so the manifest test can
  read their body ids; no page is built from Jade). `compile.mjs` compiles a file as `coffee --compile` does
  (function-wrapped, no header).
- **Build:** `npm run build:sim -- evolution-readiness` (`scripts/build-sim.mjs`, option `compileCopy`,
  `ER_COMPILE_COPY`). It installs the tool with `npm ci` when the tool's `node_modules/.hazbot-lock-hash` stamp does
  not match its lock; compiles exactly the files the manifest's `scripts` name (the union over the 24 incarnations:
  23 models, 10 species, 11 environments = 44); copies the clone's `vendor.js` byte for byte to `js/vendor.js`. It
  compiles into a temporary folder first, so a failure writes nothing.
- **Not built:** `models/hawk-rabbit-experiments.coffee` (no page loads it; identical to `hawk-rabbit-snow` except
  `limit: 30` on both rabbit buttons); `index`, `sepa`, `mhe` (wrapper pages; `sepa` embeds two pages on a Concord host,
  `mhe` frames two pages by absolute path).
- **Bundle at ER0** (`apps/activity/public/sim/evolution-readiness/`, git-ignored): `models/` 23, `species/` 10,
  `environments/` 11, `js/vendor.js`. No page yet (ER1 adds the shell as `index.html`), no images, no stylesheet.
- **Compiler line, measured by the planning agent:** compiling with 1.6.3 reproduces the 2018 deploy's files after
  whitespace normalisation except the ten that changed in source since; 1.7.1 differs from 1.6.3 only in closure
  code generation (`022-PLANNING.md` Appendix A, section 6(b)).

## The 24 incarnations

The list, ids and order are plan 022 section 1.1. The manifest `apps/activity/src/sims/evolution-readiness/incarnations.json`
holds, per incarnation: `id` (= upstream page name), `label` (from `interactives/index.jade`; `dam-plants` from
`interactives/sepa.jade`, "Dam model (plants)"; `hawk-rabbit-snow` and `hawk-rabbit-brown` have no upstream label, so
the page id, and `labelSource` says so), `page`, `scripts` (ordered), `domIds`, `graph`.

| # | Id | Scripts (species, environment, model) | Body ids |
|---|---|---|---|
| 1 | `five-sunlight-one-plant` | varied-plants; sunlight-flowerboxes; five-sunlight-one-plant | environment |
| 2 | `five-sunlight-three-plants` | varied-plants; sunlight-flowerboxes; five-sunlight-three-plants | environment |
| 3 | `five-sunlight-three-plants-graph` | varied-plants; sunlight-flowerboxes; five-sunlight-three-plants-graph | environment, make-graph, chart |
| 4 | `five-water-three-plants` | varied-plants; water-flowerboxes; five-water-three-plants | wrapper, environment, chart |
| 5 | `field-three-plants-breed-true` | varied-plants; sunlight-field; field-three-plants-breed-true | environment, chart |
| 6 | `three-sunlight` | varied-plants; sunlight-3-flowerboxes; three-sunlight | environment |
| 7 | `field-one-plant-one-sunlight` | varied-plants; sunlight-mountain; field-one-plant-one-sunlight | wrapper, environment |
| 8 | `field-one-plant-variation` | varied-plants; sunlight-field; field-one-plant-variation | wrapper, environment, chart |
| 9 | `field-water-one-plant-variation` | varied-plants; water-field; field-water-one-plant-variation | wrapper, environment, money, money-value, chart |
| 10 | `rabbit-controllable` | fast-plants-thin, white-rabbits; grass-field; rabbit-controllable | environment, side, time-value, up, left, right, down, hunger-slider, below, graph |
| 11 | `rabbit-controllable-multi` | fast-plants-thin, white-rabbits; grass-field; rabbit-controllable-multi | as 10 |
| 12 | `hawk-controllable` | fast-plants-roots, white-brown-rabbits, hawks, plus-one; snow; hawk-controllable | wrapper, environment, caught-value, graph |
| 13 | `hawk-rabbit-evolution` | fast-plants-roots, white-brown-rabbits, hawks; snow; hawk-rabbit-evolution | environment, below, graph |
| 14 | `mountain-sunlight-variation` | varied-plants; sunlight-mountain; mountain-sunlight-variation | environment, mountains5 … mountains1, chart-visibility, chart |
| 15 | `mountain-sunlight-variation-chart` | the same three files as 14 | environment, mountains5 … mountains1, chart |
| 16 | `grass-variation` | fast-plants-roots-clumping; desert; grass-variation | wrapper, environment, meta, water-level-container, water-level, water-level-indicator, timer, time, chart, modal-popup, modal-frame, water-level-select |
| 17 | `grass-rabbits-variation` | fast-plants-roots-clumping, varied-rabbits; desert; grass-rabbits-variation | wrapper, environment |
| 18 | `dam-plants-rabbits` | fast-plants-roots, varied-rabbits; dam; dam-plants-rabbits | wrapper, environment, meta, year, controls, build-button, water-level-container, water-level, water-level-indicator, highlight, highlight-none/-big/-medium/-small, chart1, chart2 |
| 19 | `dam-plants-rabbits-reverse` | fast-plants-roots, varied-rabbits; dam; dam-plants-rabbits-reverse | as 18 with remove-button in place of build-button |
| 20 | `super-model-foxes-open` | fast-plants-roots, white-brown-rabbits, hawks, foxes; open; super-model-foxes-open | environment, graph-legend, graph |
| 21 | `super-model-no-foxes` | fast-plants-roots, white-brown-rabbits, hawks; open; super-model-no-foxes | wrapper, environment, graph-legend, graph |
| 22 | `dam-plants` | fast-plants-roots; dam; dam-plants | as 18, plus fullscreen-button |
| 23 | `hawk-rabbit-snow` | white-brown-rabbits, hawks; snow; hawk-rabbit-snow | environment, meta, chart1 |
| 24 | `hawk-rabbit-brown` | white-brown-rabbits, hawks; snow; hawk-rabbit-brown | environment, meta, mountains5, mountains4, mountains1, chart1 |

The manifest is exact (every id, in document order); the table abbreviates. `fast-plants-roots-clumping.coffee`
registers itself as `species/fast-plants-roots` (the same module name as `fast-plants-roots.coffee`); 16 and 17 load
only the clumping file, so it stands in for the other there (`species.json` records `registers` per file).

## Controls

Every page's toolbar is built by the library (`ui/toolbar` in `vendor.js`): play/pause, reset, the add buttons (an
`<img>` of the button's `imagePath`, "scatter N" or click-to-place, an optional `limit`, an optional remove button),
the INFO and CARRY tools, and on five pages a speed slider. The pages add their own controls; their DOM ids are the
manifest's `domIds`. Per page, every add button with its species, traits, scatter and limit, every tool and every
custom control: `022-PLANNING.md` Appendix A, section 1, "Controls per page" and "Super-model trait overrides".
Points the later units need:

- The arrow keypad (`up`, `left`, `right`, `down`) of 10 and 11 uses Font Awesome glyphs; the hunger meter is a
  vertical PPSlider (`hunger-slider`) that does not move by hand.
- `hawk-controllable` has no toolbar button to add organisms: the hawk follows the pointer, a click strikes.
- `grass-variation`'s add button is disabled until the rain dialog (`modal-popup`, `water-level-select`, "Ok") is
  answered.
- `grass-rabbits-variation` relabels its three click-to-place buttons "A", "B", "C" by writing `innerHTML`.
- The dam models find their add and tool buttons by position (`.button:nth-child(3|4|5)`), not by id.
- `hawk-rabbit-brown`'s three radios (ids `mountains5`, `mountains4`, `mountains1`, "White / Sandy / Brown") are
  wired to nothing (K13).

## Graphs

**19** of the 24 incarnations draw a graph: manifest `graph` `bars` 13, `line` 6, `none` 5 (from plan 022 section
1.1's Graph column). Measured in ER0 with `grep -l` over `interactives/models/*.coffee`: `ColumnChart` in 12 model files
loaded by 13 pages (`mountain-sunlight-variation` serves two; `hawk-rabbit-experiments` also has one and is not built),
`LabGrapher` in 6. **Correction to plan 022 section 1** ("LabGrapher line graphs (7 pages)") and ER8 ("the 20
incarnations with a graph"): 7 is the number of pages that include d3 (`includes/shared-graph.jade`);
`hawk-rabbit-brown` includes d3 but draws a `ColumnChart`, so line graphs are 6 and graphs 19. One page,
`mountain-sunlight-variation`, hides its bars until "Show Graph". Bars are Google Charts
`ColumnChart` (one chart, or two on the dam pages: top and bottom halves); lines are LabGrapher (one sample per
environment step, `sampleInterval` 0.0545, x label "Time (s)"). Titles, axis titles, ranges, series and colours per
page: `022-PLANNING.md` Appendix A, section 1, "Graphs per page". Neither library can be shipped: plan 022 K7 replaces
both with the shell's `charts.js`, presenting the interfaces the models call (`google.load`,
`google.setOnLoadCallback`, `google.visualization.DataTable` with `addColumn`, `addRows`, `setValue`,
`google.visualization.ColumnChart(el).draw(data, options)`; `LabGrapher(selector, options)` with `addSamples`,
`reset`).

## Messages

Shown with `helpers.showMessage(html, parent, callback)`: a `div.message-box`, 280 px wide, an "Ok" button, not
modal, one at a time. Every string, verbatim, per incarnation, with what shows it: `022-PLANNING.md` Appendix A,
section 1, "End conditions, timed events and messages". Measured in ER0 (`grep -c showMessage` over the model
files): **no message is ever shown** by `five-sunlight-three-plants`, `five-sunlight-three-plants-graph`,
`field-one-plant-one-sunlight`, `field-one-plant-variation`, `field-water-one-plant-variation`,
`grass-rabbits-variation` (0 occurrences), nor by the three dam models and `grass-variation` (2 occurrences each: the
model's own `showMessage` wrapper, which nothing calls). The library itself shows "There was an error in the
model!" from `window.onerror` (the text ER1's `er-shell` watches for). Plan 022 K13: retained verbatim.

## Species and traits

Ten species files; their retained data (speciesName, agent class, defs, traits; not the images) is
`fixtures/evolution-readiness/species.json`, written in ER0 from the unpatched pin by `scripts/er-retained.test.mjs`.

| File | Registers | speciesName | Agent class |
|---|---|---|---|
| `varied-plants` | `species/varied-plants` | varied plants | BasicPlant |
| `fast-plants-roots` | `species/fast-plants-roots` | fast plants | FastPlant |
| `fast-plants-roots-clumping` | `species/fast-plants-roots` | fast plants | FastPlant |
| `fast-plants-thin` | `species/fast-plants-thin` | fast plants | FastPlant |
| `white-rabbits` | `species/white-rabbits` | rabbits | BasicAnimal |
| `white-brown-rabbits` | `species/white-brown-rabbits` | rabbits | BasicAnimal |
| `varied-rabbits` | `species/varied-rabbits` | rabbits | BasicAnimal |
| `hawks` | `species/hawks` | hawks | BasicAnimal |
| `foxes` | `species/foxes` | foxes | BasicAnimal |
| `plus-one` | `species/plus-one` | plus one | Inanimate |

The column values are read from `species.json`; if one differs, the fixture wins. Which trait picks which image, with
scales and anchors: `022-PLANNING.md` Appendix A, section 1, "Species and the traits that drive images". The traits
that pick an image (plan 022 K10's `modelState().counts.by`): `color`, `size`, `roots`, `root size`, `has flowers`,
health band.

## Environments

Eleven environment files; retained data (`columns`, `rows`, wrap, `seasonLengths`, `barriers`, rule count) is
`fixtures/evolution-readiness/environments.json`. Cells are 10 px. Grids, backgrounds, cell properties and rules:
`022-PLANNING.md` Appendix A, section 1, "Environments". Measured in ER0 (from `environments.json`):

| Environment | Grid | Wrap (east-west, north-south) | Seasons | Barriers | Rules |
|---|---|---|---|---|---|
| `dam` | 50×50 | no, no | [30,30,15,10] | 1 | 4 |
| `desert` | 45×45 | no, no | none | 0 | 3 |
| `grass-field` | 45×45 | no, no | none | 0 | 0 |
| `open` | 50×50 | no, no | none | 0 | 0 |
| `snow` | 45×45 | no, no | none | 0 | 0 |
| `sunlight-3-flowerboxes` | 58×49 | no, no | [30,30,15,10] | 6 | 2 |
| `sunlight-field` | 60×70 | no, no | [30,30,15,10] | 1 | 4 |
| `sunlight-flowerboxes` | 58×52 | yes, yes | none | 8 | 3 |
| `sunlight-mountain` | 60×52 | no, no | [30,30,20,5] | 2 | 4 |
| `water-field` | 70×74 | no, no | [30,30,15,10] | 1 | 4 |
| `water-flowerboxes` | 52×58 | yes, yes | none | 8 | 3 |

Every file sets both wrap flags explicitly (no `null` in the fixture's `wrap`). The models change some of this at run time (the mountain model sets barriers and sunlight; the dam models
write water levels; `hawk-rabbit-evolution`, the mountain and dam models swap backgrounds); those changes are model
code, guarded by the patches' line check in gate D, not by `environments.json`.

## Images

131 image files under `interactives/assets/images/` (8.7 MB; 120 PNG, 8 JPEG, 2 SVG, 1 GIF; plus two `.DS_Store`
files, not images, not listed): `agents/` 83, `environments/` 46, `ui/` 2. Their sha-256 values are
`fixtures/evolution-readiness/upstream-images.sha256` (format `<sha-256>  <path under images/>`, sorted), checked
against the clone by `scripts/er-incarnations.test.mjs`. ER6, ER7 and ER10 use it to prove the bundle holds no upstream
image. Per file sizes, uses and the unreferenced ones (`sandybunny.png`, `plant-healthy-75.png`, `seedpack_1/9.png`,
`seedpackcursor.*`): `022-PLANNING.md` Appendix A, section 2. The only credit on any image: `agents/grass/tallgrass.png`
(openclipart, netalloy, CC0, in its PNG metadata). Toolbar icons are not files of this repository: they are data URIs
in the library's stylesheet, which `master` does not hold (only the 2018 `gh-pages` `css/vendor.css`).

(added 2026-12-09, plan 022 unit ER9) **What we built.** Nothing of the above is in the bundle any more. The art is ours (plan K12): SVG sources in
`assets/evolution-readiness/art/` and the list of art ids `art.json` (131 ids: 80 organism and button ids, 5 extra
static `button-*` ids, 46 environment ids); the generator `scripts/er-art.mjs`; 141 committed files in
`assets/evolution-readiness/sprites/` (131 PNG, 9 atlases, `sprites.json` with every file's sha-256); 12 SVG icons in
`assets/evolution-readiness/icons/`. Organisms: ER6 (`docs/completion/022-ER6.md`, patch 0002; atlas frames are named
`<art id>-<animation>-<i>`). Environments: ER7 (`022-ER7.md`, patch 0003; each background is drawn at its environment's
own size, columns x 10 by rows x 10). The build copies `sprites.json`'s files to `images/<group>/` and nothing from
`interactives/assets/`. `fixtures/evolution-readiness/upstream-images.sha256` (131 lines, unchanged) is now the list of
what the bundle must not contain: `scripts/er-bundle.test.mjs` fails if any bundle file has a sha-256 on it, and if any
`images/...` string in the bundle's scripts names a file the bundle lacks. Before/after pictures and contact sheets:
`docs/completion/022-sheets/index.html`.

## Events

The library dispatches DOM `CustomEvent`s on `document` (`Environment.EVENTS`): `environment-start`, `-stop`,
`-step`, `-reset`, `agent-added` (`{agent}`; also on carry-tool drops and births), `agent-eaten` (`{predator, prey}`),
`season-changed` (`{season}`), `user-removed-agents` (`{species}`). iframe-phone: the library answers `play`, `stop`,
`reset` and posts them back. Only `dam-plants`, `dam-plants-rabbits`, `dam-plants-rabbits-reverse` post `log`
(`reverse` initialises the phone twice and logs each start, stop and reset twice). Detail: `022-PLANNING.md`
Appendix A, section 4. Plan 022 K8's one vocabulary is built in ER2.

(added 2026-12-09, plan 022 unit ER9) **What we built.** The shell's one vocabulary (plan K8; `shell/log.js`, `ER_EVENTS` in
`packages/contracts/src/sims/evolution-readiness.ts`) is 12 events: `ModelLoaded` (`model`, `seed`, `build`),
`ModelStarted`, `ModelStopped` (`by`: `"student"` or `"model"`), `ModelReset`, `OrganismsAdded` (`species`, `count`,
`button`), `OrganismsRemoved` (`species`), `ToolSelected` (`tool`), `AgentInspected`, `AgentCarried`, `ControlChanged`
(`id`, `value`) and `MessageShown` / `MessageClosed`. Nine of them (`ER_STUDENT_ACTS`) are always the student acting;
`ModelLoaded`, `MessageShown` and `ModelStopped` are not, because the model also stops itself. They are made from the
library's DOM events plus trusted presses; `environment-step`, `season-changed` and `agent-eaten` are never logged.
Patch 0001 removed the three dam models' own `log` posts and second iframe-phone initialisation, so no page logs twice.
The run lifecycle (`run-lifecycle.ts`): a run opens at the first `ModelStarted` after a load or reset and completes on
`ModelStopped {by: "model"}` or `ModelReset`. Source: `docs/completion/022-ER2.md`, `022-ER3.md`.

## State

In memory only: `window.model` (set by each model: `env`, `interactive`, and per model `plantSpecies`, `rabbitSpecies`,
`hawkSpecies`, `foxSpecies`, chart data and counters), `model.env.agents`, `env.date` (steps), `env.season`,
`env.cells[col][row]`, `env._isRunning`. A step is 54.5 ms (`Environment.DEFAULT_RUN_LOOP_DELAY`) until the speed
slider moves. Reset removes agents and sets `date` 0 but keeps cell properties, rules, barriers and species-def changes.
No serialisation. Plan 022 K10's `window.hazbotRun` is built in ER3.

(added 2026-12-09, plan 022 unit ER9) **What we built.** `window.hazbotRun` (plan K10; `shell/run.js`, format `er-run/1`): `current()` (`model`, `seed`,
`tick`, `running`), `modelState()` (`model`, `date`, `season`, `running`, per-species `counts` by trait value, and
`settings`, the page's controls) and `digests()`, the sha-256 of `modelState()` at ticks 50 and 100 (null until
reached, cleared by a reset). Read by `packages/sim-host/src/sims/evolution-readiness/read.ts`. `window.hazbotRandom`
(`shell/random.js`, K9): `?seed=` or a picked seed; the model's own generator serves `Environment.step`, a second one
serves student presses, everything else is the browser's. Measured at ER3 in the browser: seed 7 twice gives equal digests
at ticks 50 and 100 for `hawk-rabbit-evolution`, `dam-plants-rabbits` and `field-one-plant-variation`, and seed 8
differs at tick 100. Seven incarnations are marked `reproducible: false` in `incarnations.json` because their
`window.onload` places agents with the browser's `Math.random` (`022-ER3.md`; left open for the owner). Still no
serialisation of a run and no replay (plan K11). Source: `docs/completion/022-ER3.md`.

## Randomness

No seed. 15 literal `Math.random` call sites in the library section of `vendor.js`, 6 in the models, plus `ExtMath`
helpers (`three-sunlight`, `hawk-controllable`); none in species or environment files. Trait values without a default,
placement (`randomLocation`) and offspring all draw. Wall-clock enters through `setTimeout` step scheduling, two
`setTimeout`s in `hawk-controllable`, and `performance.now()` in `grass-variation`'s timer. Sites with line numbers:
`022-PLANNING.md` Appendix A, section 4, "EVERY source of randomness". Plan 022 K9's seeding is built in ER3.

## Licences

- `populations-models`: readme, "Copyright 2014 (c) by the Concord Consortium and is distributed under any of the
  following licenses: Simplified BSD, MIT, or Apache 2.0". No LICENSE file, no `license` field.
- `populations.js`: MIT `LICENSE`, "Copyright (c) 2018 Concord Consortium"; the readme repeats the three-licence text.
- Inside `vendor.js`: jQuery 1.11.0 (MIT), pixi.js v2.2.9 (MIT; carries Spine runtime classes under Esoteric
  Software's licence, unused), classList.js (public domain); iframe-phone, LabGrapher, Shutterbug (Concord projects,
  no banner in the bundle; not determined).
- Images: no licence or credit except `tallgrass.png` (CC0). Plan 022 copies no upstream image into the repository; the
  bundle copies them only in ER1 to ER5 (the "before" pictures) and none after ER7.
- Full text and line numbers: `022-PLANNING.md` Appendix A, section 5.

## Seams

Where the later units attach, none needing a patch beyond plan 022 K6:

- **The page:** our shell, the bundle's `index.html`, writes an incarnation's markup and `scripts` from the manifest
  while the document parses (K5); `domIds` is the list of ids the markup must hold (ER1's `markup.test.ts`).
- **The library's globals:** `require('models/environment').EVENTS`, `Environment.DEFAULT_RUN_LOOP_DELAY`,
  `PIXI.VERSION`, `iframePhone.getIFrameEndpoint`, `window.model` (ER1's `er-contract` tripwire).
- **Charts:** the `google.*` and `LabGrapher` surface the models call (K7).
- **Events:** the DOM events above, and the iframe-phone endpoint the library opens (K8).
- **Randomness:** `Environment.prototype.step` and the input handlers, wrapped at load (K9); `vendor.js` is never
  patched.
- **Art:** species `imageRules` (paths, scale, anchor, position, `animations`, `imageProperties`) and environment
  `imgPath`/`winterImgPath` and the models' `setBackground`/`preload`/`imagePath` lines (patches 0002, 0003), guarded by
  gate D.

**Defects retained (plan 022 K13; for the parallel session):** `hawk-rabbit-brown`'s chart shows fixed values
(`counts.top = [2,5,14]`; live counting commented out) and its three radios do nothing; reset does not clear cell
properties, rules or species-def changes, and the mountain model keeps `extinctionCount` and `successful` across reset;
`dam-plants-rabbits-reverse` logs each start, stop and reset twice (removed by patch 0001 with the other dam logging,
K8); `Environment.EVENTS.PLAY` is undefined, so the toolbar's play/pause icon is kept in step only by its own click
handler; `basic-animal`'s `runFrom` divides a function by 3 (`ExtMath.randomGaussian/3`, NaN); `dam-plants`'s CSS names
`assets/images/ui/fullscreen.svg`, a path the upstream build does not produce; `field-water-one-plant-variation`
preloads `seedpack_z.png` but its button shows `seedpack_6.png`; `mountain-sunlight-variation`'s chart writes bars 1 to
9 only.

## Not verified

- Nothing was run in a browser: rendering, timing, the message boxes, and whether every page boots on our shell.
- That writing an incarnation's scripts while the document parses keeps each model's `window.onload` (plan 022 section
  12; ER1).
- The licences of iframe-phone, LabGrapher and Shutterbug as bundled; who drew the images.
- The curriculum: which activity embeds which incarnation (plan 022 question Q2).
- The reading agent's per-page tables (controls, graphs, messages) were not re-derived in ER0; only the manifest
  (scripts, body ids), the compile, the require graph, the species and environment dumps and the image list were
  measured here, plus two `grep` counts (charts per model, `showMessage` per model) named where they are used.
