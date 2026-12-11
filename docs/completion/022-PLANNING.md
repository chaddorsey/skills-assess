# 022-PLANNING — the Evolution Readiness simulations: what was found before the plan was written

Plan: `docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md` (it governs). Goal statement:
`docs/GOAL-EVOLUTION-READINESS.md`. Written 2026-12-09 on branch `evolution-readiness`, worktree
`/Users/chaddorsey/.hazbot-worktrees/evo` (from `main` `30e055d`), by a planning agent (Claude Fable 5.2)
with three Sonnet 5.5 reading agents. Documents only: no product code changed, no browser run.

## 1. Result in one line

The simulations are the 24 pages of the public repository `concord-consortium/populations-models`; they
compile with CoffeeScript alone, load three hosts the repo's network guard refuses (so charts and icons
must be ours anyway), log almost nothing, draw from `Math.random` with no seed, and draw every organism
as a still picture. A plan of eleven units (ER0 to ER10) and a goal statement of 3,813 characters are
written. Nothing blocks a start; seven questions for the owner each carry a recommendation (section 9).

## 2. Sources, commits, licences

| What | URL | Commit | Licence, as stated |
|---|---|---|---|
| The models | `https://github.com/concord-consortium/populations-models.git` | `master` `867018e52db0fbb886c4e8dc91b96006390d94c6` (2020-10-01, "Update seed pack image for water field"); `gh-pages` `706e1eb8594d68e1750519fbd0562a656f3675d8` (a 2018 deploy of `f1042b2`); `rabbits-genome` `2ca2708a0ba4f3a6872973d1c798cf5854754c41` | `readme.md`: "Populations-Models is Copyright 2014 (c) by the Concord Consortium and is distributed under any of the following licenses: Simplified BSD, MIT, or Apache 2.0." No LICENSE file; no `license` field |
| The library | `https://github.com/concord-consortium/populations.js.git` | `master` `604c76a026d185f57f4151dce77db85dc4061508` (2019-02-14, version 0.1.13); tag `0.0.8` = `aa31e128dfac921bb8c52dbcc5ef7ba76f7dab89` | `LICENSE`: MIT, "Copyright (c) 2018 Concord Consortium"; readme repeats the three-licence text |
| Connected Bio (style) | already pinned: `upstream.lock.json`, `connected-bio-spaces`, `236cd95224fef5a2f94852d3b91e371c246c4459` | | `LICENSE`: MIT, "Copyright (c) 2018 Concord Consortium". One licence; no separate statement on artwork, images or fonts |

How they were found: nothing about Evolution Readiness is in this repo or in the main checkout's
`upstream/` (which holds only `coachmarks`, `connected-bio-spaces`, `flooding-model`, `wildfire-model`).
An anonymous query of GitHub's public repository search for the organisation listed
`populations-models`, `populations.js`, `populations-react`, `cb-populations`,
`connected-bio-populations`, `dat-cross-farm`; no repository is named for Evolution Readiness. The
library's readme says it "originally evolved from the Evolution Readiness project". The models' index
numbers them 1.1 to 4.7 (flowerpots, field, rabbits, hawks, mountains, dam, open model).

Both repositories were cloned anonymously (the pattern `scripts/upstream-sync.mjs` documents: "one
anonymous read-only clone", every push URL replaced) into the git-ignored
`upstream/populations-models` and `upstream/populations.js` of this worktree, push URL
`DISABLED-no-push`. **They are not in `upstream.lock.json` yet** (unit ER0 adds the entries, and the
clone moves to `upstream/evolution-readiness/` by `upstream:sync`). No Concord host was contacted; no
`gh`; nothing pushed.

Third parties inside the committed `vendor.js`: jQuery 1.11.0 (MIT), pixi.js v2.2.9 (MIT; it carries
Spine runtime classes under Esoteric Software's licence, unused here), classList.js (public domain),
iframe-phone, LabGrapher, Shutterbug (Concord projects, no banner in the bundle). Loaded from other
hosts, not shipped: Google Charts loader (not redistributable), Font Awesome 4.0.3, d3 3.4.2.

Images: no credit or licence note anywhere except one file's PNG metadata
(`agents/grass/tallgrass.png`: openclipart, author netalloy, CC0). The plan copies no upstream image.

## 3. The incarnations

The list of 24 is the plan's section 1.1. Everything a unit needs about each — its files, its add
buttons with limits, its tools, its custom controls and their DOM ids, its chart library, titles, series
and colours, every message string, its timed events, the traits that pick an image, the environments'
grids, seasons and barriers — is **Appendix A, sections 1 and 2**, the reading agent's report, kept
verbatim. It was read from source at the commits above; a few long message strings were re-quoted from
the source lines it names.

Not incarnations: `index.jade` (the upstream harness: a list, one frame, play/stop/reset over
iframe-phone), `sepa.jade` (five entries, two of them pages on a Concord host), `mhe.jade` (two frames
with absolute paths), `models/hawk-rabbit-experiments.coffee` (no page), branch `rabbits-genome`.

## 4. The library: why the models stay on what they ship with

`vendor.js` at the models repository's root (added 2020-09-21) is `populations.js` 0.0.8's built
`public/js/app.js` plus three 2020 hand edits (slider scale; pointer coordinates under CSS scaling; a
depth sort by sprite y), with jQuery, iframe-phone, LabGrapher, pixi 2.2.9 and Shutterbug. A diff of
its application section against the library's tags found 0.0.8 the closest (121 differing lines).

The models cannot run on the library's `master` (0.1.13, what Connected Bio uses) unmodified:
(1) every model begins `require 'models/environment'`, `require 'ui/interactive'` …, names that exist
only in the 0.0.8 Brunch build; (2) species and environments call `require.register`; (3) models use a
global `ExtMath`, which 0.1.13 no longer sets on `window`; (4) 0.1.13's `src/app.js` exports
`AnimatedSprite` without importing it (read, not built).

What 0.0.8 already has and upstream never used: sprite-sheet animation (`image.animations`, `vendor.js`
line 36924; the atlas form Connected Bio's mice use) and facing (`imageProperties`). So the redrawn
organisms can walk and face their direction by editing species files only.

## 5. Connected Bio's style (the launching point)

Read in `upstream/connected-bio-spaces` of the main checkout, read-only.

- Tokens: `src/components/vars.sass`, `colors.scss`. Populations space: ground `#d49600`, header and
  toolbar `#ebb93e`, panel `#ffecc0`, hover `#ffd56d`, label `#976B00`, darkest `#6d4d00`; chrome greys
  `#434e56`, `#dde2e5`, `#f1f3f6`; blue `#0caadd`.
- Frame: `two-up-display.sass` — two white-bordered panels (3 px, radius 7 px), 30 px headers.
- Toolbar: `spaces/populations/populations-container.sass` — buttons 52×50, radius 5 px, icon 44×28
  over an 11 px Ubuntu label; hover, pressed, "sticky" (on) and disabled states.
- Icons: inline SVG symbols in `src/index.html` lines 13–409; flat, one colour, filled by CSS.
- Organisms: mice are PNG sprite sheets (`src/assets/unit/mouse/populations/sandrat-{light,tan,dark}-sprite.png`,
  1500×108, six 250×108 frames: `stop-<c>-0`, `walk-<c>-0..4`) with a JSON atlas; the hawk is one
  top-down PNG scaled by height; backgrounds are 900×900 painted PNGs.
- Graphs: chart.js 2.9.3; line chart with `lineTension 0.1`, point radius 1, legend at the bottom with
  29 px boxes, default grid, 12 px axis titles; series colours `#dfc39d`, `#bf8f53`, `#5d3515`.
- Fonts: Ubuntu 400/500/700 and Lato from Google Fonts (no font files in the repository).
- Our integration of Connected Bio: adapter with five anchors and one tour, a log patch, no runs, no
  graph read, no regions (`docs/completion/S12.md`, `M3b.md`).

## 6. What runs today

- **Compiled, not run.** In a scratch copy (outside the repo), `coffee --compile` with coffee-script
  1.7.1 turned `interactives/` into 45 JavaScript files (24 models, 10 species, 11 environments) with
  0 errors; all pass `node --check`; every `require` resolves to `vendor.js` or a sibling file (33
  names, 0 unresolved). Jade 1.11.0 compiled 27 of 27 pages once `DIGEST(x)` was read as `x`. Node
  v24.17.0. Compiling with 1.6.3 reproduces the 2018 deploy's files except the ten that changed in
  source since (listed in Appendix A, section 6).
- **The upstream build was not attempted** (Brunch 2.10.10, Bower): not needed.
- **Nothing was opened in a browser** — this task's rule. Any upstream page would also request
  `www.google.com`, `netdna.bootstrapcdn.com` and `cdnjs.cloudflare.com`.
- The scratch build (`/private/tmp/claude-502/s/396398912716/scratchpad/er-build/`) is temporary and is
  not an input to the plan; ER0 rebuilds from the pin.

## 7. Could not determine

1. **The curriculum.** Which activities embed which page, in what order, with what text. No public
   source this work may read describes it; the activity sequence appears to live on Concord's own
   hosts, which were not fetched. Question Q2.
2. Whether older Java versions of the activities exist and matter. None was found. Question Q6.
3. Who drew the upstream images, and whether the readme's licence statement is meant to cover them.
4. The licences of iframe-phone, LabGrapher and Shutterbug as bundled.
5. Whether pixi 2.2.9 refuses `.svg` at run time, and whether writing script tags during parsing keeps
   each model's `window.onload` working (both reasoned from reading; the plan's section 12).
6. How the committed `vendor.js` was wired into upstream's own build (no script copies it).
7. Whether a seeded run is exactly repeatable (unit ER3 measures it and has an honest-failure path).

## 8. Baseline gates, measured at `30e055d` on 2026-12-09 in this worktree (no browser)

| Gate | Result |
|---|---|
| `npx tsc --noEmit` in `packages/contracts`, `packages/reporting`, `packages/sim-host`, `packages/stage`, `apps/activity` | exit 0, each |
| `npm run -s test:scripts` | exit 0 |
| `node scripts/check-no-notify.mjs` | "ok (3 git repo(s) checked)", exit 0 (the two new clones included) |
| `node scripts/pedagogy-check.mjs`; `node scripts/pedagogy-surface.mjs --check` | exit 0; exit 0 |
| `npx vitest run` in `packages/contracts`; `packages/reporting`; `packages/sim-host` | 53 passed; 156 passed; 206 passed |
| `cd apps/activity && npx vitest run --maxWorkers=3` | 277 files, 4121 passed, 23 skipped, exit 0 |

Gate C (fixtures rewritten and compared) was not run.

## 9. Questions for the owner (each with the answer the plan proceeds on)

1. **Which incarnations are in scope?** Recommended: all 24 of the plan's section 1.1, including the
   three the upstream index leaves out (`dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown`); not the
   wrapper pages, the orphan model or the 2018 branch.
2. **Which of them does the curriculum use, and in what order?** It could not be read without a Concord
   host. Recommended: this does not hold up the simulation work (all 24 are built); the owner gives the
   parallel session the sequence export or page list, saved under
   `docs/sims/evolution-readiness/inputs/`.
3. **May the new art start from Connected Bio's palette, buttons, icon style and chart look?** Its
   repository is MIT with no separate statement on artwork. Recommended: yes for style; every drawing
   new; no image file copied from either upstream.
4. **Keep the models' behaviour and messages exactly, defects included?** (For example
   `hawk-rabbit-brown`'s chart shows fixed numbers and its radio buttons do nothing.) Recommended: yes;
   the defects are listed for the parallel session, and fixing one is a later, separate decision.
5. **The key and name `evolution-readiness`?** Recommended: yes (the lock entry names the
   `populations-models` repository, as `lab` names `agentscript-models`).
6. **Do the original Java versions matter?** Recommended: no; the HTML5 models at the pin are the source.
7. **Saved runs and exact replay for these simulations?** Recommended: not in this plan; a later plan,
   on the seed, state hook and digests this one builds.

## 10. The goal statement: the two reviews, and what was stripped

Length 3,813 characters (`wc -m`). Reviewed twice for gates that loop or need a person:

- **Self-set bars removed.** A draft had ER0 "record the baseline gates, then hold later units to
  them"; the gates were measured instead (section 8) and the statement names the commit. A draft
  contrast threshold "to be chosen after measuring Connected Bio's" became the fixed 4.5, checked
  against the token values the plan fixes (6.6:1 computed).
- **Ordering loops removed.** (a) "No upstream image in the bundle" was first ER7's metric, but ER6 and
  ER7 may run in parallel and each would wait on the other: each now checks its own folder, and the
  whole-bundle check is ER10's. (b) "The art changed no model" was first the seeded digests of ER3,
  which would have made ER6 to ER8 depend on ER3 succeeding: it is now gate D, a Node comparison with
  `species.json` and `environments.json` written in ER0 from the unpatched pin. (c) The manifest is
  checked against the upstream Jade pages in the clone, which exist at ER0, not against the shell ER1
  builds.
- **Mid-flight "stop and ask" removed.** "Show the owner the before/after sheets and wait" became the
  sheets written in ER9 with nothing waiting; "ask which incarnations" became a recommendation the
  build proceeds on, with dropping an incarnation a bail-out; "ask whether to fix upstream defects"
  became a boundary (retain) and a bail-out; a non-repeatable seeded run is an honest failure with a
  recorded flag, not a question.
- **Likeness** is stated not to be a metric; the art metrics are file inventories, byte identity and
  hash comparisons.

## 11. Risks that could sink the goal

1. **First browser run is ER1.** Everything about run-time behaviour is read, not seen. If the shell
   cannot load a model the way the plan's K5 describes, K5 names its fallback.
2. **The amount of drawing**: 80 organism ids, 46 environments, 12 icons, two chart kinds. Variants
   are generated from parameters, which is what makes it tractable; it is still the largest part.
3. **Repeatable runs** may fail for pointer-driven incarnations; the plan does not depend on it.
4. **The public repositories could disappear**; the pin then cannot be cloned on another machine (a
   bail-out). The clones exist on this machine now.
5. **The curriculum is unknown to this work**; the parallel session cannot place pages without it.

---

# Appendix A — the reading agent's report on the two repositories (verbatim)

Paths beginning `/private/tmp/…/scratchpad/` in it were temporary.

## A.0 Report

Node used: v24.17.0. Nothing was written inside /Users/chaddorsey/.hazbot-worktrees/evo (git status clean there). No browser or server was run, so nothing below is runtime-verified; syntax and require-graph were checked statically only.

Abbreviations:
- PM = /Users/chaddorsey/.hazbot-worktrees/evo/upstream/populations-models
- PJ = /Users/chaddorsey/.hazbot-worktrees/evo/upstream/populations.js
- I = PM/interactives
- Scratch = /private/tmp/claude-502/s/396398912716/scratchpad/er-build. It holds `ghpages/` (gh-pages archive), `src/` (copy of master), `out/` (my build, CoffeeScript 1.7.1), `out163/` (CoffeeScript 1.6.3 JS only) and `tools/` (npm installs).

### 0. Big picture

- Pages are static `<script>` pages. Each loads `js/vendor.js` plus `species/X.js`, `environments/Y.js` and `models/Z.js`, and `window.onload` runs `helpers.preload [model, env, species...]` then `model.run()`.
- `js/vendor.js` provides a Brunch-style global `require` and `require.register`. Species and environment files call `require.register "species/NAME"` and `"environments/NAME"` themselves. Models call `require 'models/environment'`, `'ui/interactive'` and so on, which are registered inside vendor.js (lines 34613-38600 of PM/vendor.js).
- Library: populations.js 0.0.8 (pixi.js 2.2.9, CanvasRenderer) plus Sept-2020 hand patches. See section 3.
- Rendering is Pixi on a canvas. All charts are either Google Charts `ColumnChart` or LabGrapher line graphs.
- The graph-and-timing facts that matter for a re-implementation:
  - The step interval is `Environment.DEFAULT_RUN_LOOP_DELAY` = 54.5 ms.
  - One simulated "second" is about 18.35 steps (`t = floor(env.date * 54.5 / 1000)`).
  - LabGrapher x-axis "Time (s)" uses `sampleInterval = 0.0545`.
  - One sample is added per STEP event, whatever the slider speed.

### 1. INCARNATIONS TABLE

### Pages, labels, files and environment

"gh-pages" below means origin/gh-pages (2018-06-14, deploy of f1042b2). In the Index label column, "master n.n" is the label in I/index.jade lines 9-31. gh-pages' own index has only 17 entries, with different numbering for 4.2 and later.

Environment (env) is drawn as `columns x rows` cells of 10 px each, so a 60x70 field is 600x700 px. "Seasons" means `seasonLengths` [spring, summer, fall, winter] in steps. Every "wrap" in the table means east-west and north-south wrap (the flowerboxes envs); the others have `wrapEastWest false` and `wrapNorthSouth false`.

| Page (I/*.jade) | Index label | Model (I/models/) | Species files loaded | Env file | gh-pages? |
|---|---|---|---|---|---|
| five-sunlight-one-plant | 1.1 Flowerpots with one plant (sunlight) | five-sunlight-one-plant | varied-plants | sunlight-flowerboxes | yes (model differs) |
| five-sunlight-three-plants | 1.2 Flowerpots with three plants (sunlight) | five-sunlight-three-plants | varied-plants | sunlight-flowerboxes | yes (identical) |
| five-sunlight-three-plants-graph | 1.3 Flowerpots with graph (sunlight) | five-sunlight-three-plants-graph | varied-plants | sunlight-flowerboxes | yes (model differs) |
| five-water-three-plants | 1.4 Flowerpots with three plants (water) | five-water-three-plants | varied-plants | water-flowerboxes | yes (model differs: master adds the chart, dialogs and tool buttons) |
| field-three-plants-breed-true | 2.1 Field, three plants, breed true | field-three-plants-breed-true | varied-plants | sunlight-field | yes (differs only by compiler version) |
| three-sunlight | 2.2 Three flowerpots | three-sunlight | varied-plants | sunlight-3-flowerboxes | yes (differs only by compiler version) |
| field-one-plant-one-sunlight | 2.25 Field, one sunlight with variation (sunlight) | field-one-plant-one-sunlight | varied-plants | sunlight-mountain | master only |
| field-one-plant-variation | 2.3 Field, one plant with variation (sunlight) | field-one-plant-variation | varied-plants | sunlight-field | yes (small fix: chart loop 0..9 changed to 0..10) |
| field-water-one-plant-variation | 2.4 Field, one plant with variation (water) | field-water-one-plant-variation | varied-plants | water-field | yes (model differs: master adds the chart) |
| rabbit-controllable | 3.1 Single rabbit (controllable) | rabbit-controllable | fast-plants-thin, white-rabbits | grass-field | yes (identical) |
| rabbit-controllable-multi | 3.2 Rabbit population (controllable) | rabbit-controllable-multi | fast-plants-thin, white-rabbits | grass-field | yes (identical) |
| hawk-controllable | 3.3 Hawk and rabbits (controllable) | hawk-controllable | fast-plants-roots, white-brown-rabbits, hawks, plus-one | snow | yes (tuned: master 250 plants, 28+28 rabbits, xmax 20; 2018 had 200, 25 and xmax 30) |
| hawk-rabbit-evolution | 3.4 Hawks and rabbits in changing environment | hawk-rabbit-evolution | fast-plants-roots, white-brown-rabbits, hawks | snow | yes (identical) |
| mountain-sunlight-variation | 4.1 Plant variation with mountains | mountain-sunlight-variation | varied-plants | sunlight-mountain | yes (identical) |
| mountain-sunlight-variation-chart | 4.1 Plant variation with mountains (with chart) | same model file | varied-plants | sunlight-mountain | yes |
| grass-variation | 4.2 Variation in grass | grass-variation | fast-plants-roots-clumping (see below) | desert | master only |
| grass-rabbits-variation | 4.3 Variation in rabbits and grass | grass-rabbits-variation | fast-plants-roots-clumping, varied-rabbits | desert | master only |
| dam-plants-rabbits | 4.4 Dam model | dam-plants-rabbits | fast-plants-roots, varied-rabbits | dam | yes (master adds INFO tool, magnifier logging) |
| dam-plants-rabbits-reverse | 4.5 Dam model (reverse) | dam-plants-rabbits-reverse | fast-plants-roots, varied-rabbits | dam | yes (master adds INFO tool, and the water-level indicator shows 0% rather than 9%) |
| super-model-foxes-open | 4.6 Open model: grass, rabbits, hawks and foxes | super-model-foxes-open | fast-plants-roots, white-brown-rabbits, hawks, foxes | open | yes (identical) |
| super-model-no-foxes | 4.7 Open model: grass, rabbits, hawks | super-model-no-foxes | fast-plants-roots, white-brown-rabbits, hawks | open | master only |
| dam-plants | not in index (gh-pages has it, master index does not list it) | dam-plants | fast-plants-roots | dam | yes |
| hawk-rabbit-brown | not in index (embedded by mhe.jade) | hawk-rabbit-brown | white-brown-rabbits, hawks | snow | yes (identical) |
| hawk-rabbit-snow | not in index (embedded by mhe.jade) | hawk-rabbit-snow | white-brown-rabbits, hawks | snow | yes (identical) |
| mhe | not in index | none | none | none | yes |
| sepa | not in index | none | none | none | yes (gh-pages sepa.html is the 2018 version) |
| index | the host harness | none | none | none | yes |

Orphans and aliasing:
- `models/hawk-rabbit-experiments.coffee` has no jade page. It is identical to `hawk-rabbit-snow.coffee` except that both add-rabbit buttons have `limit: 30` (lines 34 and 46). It is compiled in gh-pages, but no page loads it. Orphan.
- `species/fast-plants-roots-clumping.coffee` is not orphaned, but it is misnamed. Its first line is `require.register "species/fast-plants-roots"`, the same module name as `fast-plants-roots.coffee`. grass-variation.jade and grass-rabbits-variation.jade load only the clumping file, while their models call `require 'species/fast-plants-roots'`. So the clumping file is a drop-in shadow of fast-plants-roots on those two pages.
  - It uses the `*-2.png` grass images at scale 0.6, `max offspring distance` 50 and `growth rate` 0.004.
  - It has no `glow` trait or layer.
  - Roots-3 grass is always drawn non-brown.
  - It is absent from gh-pages.
- `species/plus-one.coffee` is used only by hawk-controllable (the "+1" popup, `hawkPlus1.png`).
- `environments/desert.coffee` is used only by grass-variation and grass-rabbits-variation. It is absent from gh-pages.
- The index entries "mhe/sepa" are not index entries. They are separate wrapper pages (below).
- All 21 index entries have a matching page.
- Pages not in the index: dam-plants, hawk-rabbit-brown, hawk-rabbit-snow, mhe, sepa and index itself.

Wrapper pages:
- `I/index.jade` (the harness):
  - A left list of the 21 pages and one `#model-iframe`.
  - Checkbox `#zoom` ("Zoom out", scale 0.75 with a 1267x800 iframe).
  - Buttons `#play`, `#stop` and `#reset`. Each does `phone.post({type:'play'|'stop'|'reset'})` through `iframePhone.ParentEndpoint`.
  - Each list item has a "link" to the raw page.
- `I/sepa.jade` ("SEPA Populations.js Models"):
  - Same harness for 5 entries.
  - The first two are external: https://models-resources.concord.org/sepa-models/lifespan.html ("Sand rats") and .../lifespan-time.html ("Sand rats time-graph").
  - The other three are local: dam-plants.html ("Dam model (plants)"), dam-plants-rabbits.html ("Dam model (rabbits)") and dam-plants-rabbits-reverse.html ("Dam model reverse (rabbits)").
  - It registers empty listeners for 'log', 'play', 'stop' and 'reset'.
- `I/mhe.jade` ("MHE Grade 3 mockup"):
  - Two 900x400 iframes with absolute paths `/hawk-rabbit-snow.html` and `/hawk-rabbit-brown.html`.
  - These break unless the site is served at the domain root.

### Controls per page

Standard toolbar (a `div.toolbar` in `#environment`, built by `ui/toolbar`):
- Play button toggles to pause.
- Reset button.
- Organism add buttons, each an `<img>` of `imagePath`. If `showRemoveButton` is set, a `no-button` is added.
- Tool buttons: INFO_TOOL (`.info-tool`) and CARRY_TOOL (`.carry-tool`).
- A speed slider only if `speedSlider: true` (a PPSlider jQuery plugin, hidden input `#speed-slider`, default 50).
- "scatter N" buttons drop N random organisms per click. Buttons without `scatter` enter a modal "add by click" mode.
- `limit` means that after `limit` agents the button disables. For scatter buttons the count is per agent, so a limit of 180 with scatter 45 allows 4 clicks.

Add-button contents are `species + imagePath + traits`.

| Page | Add buttons | Tools | Speed slider | Custom HTML in the jade |
|---|---|---|---|---|
| five-sunlight-one-plant | seedpack_10.png: varied plants, size=1, limit 20 | none | no | none |
| five-sunlight-three-plants | seedpack_10 (size 1, root size 5), seedpack_6 (size 5, root 5), seedpack_2 (size 9, root 5); limit 20 each | none | no | none |
| five-sunlight-three-plants-graph | same 3 seed packs, limit 20 | none | no | `button#make-graph` "Make graph" (position absolute; sets `startData=true`), `#chart` |
| five-water-three-plants | seedpack_x (root size 1, size 5), seedpack_y (root 5, size 5), seedpack_z (root 10, size 5); no limit | INFO, CARRY | no | `#chart` |
| field-three-plants-breed-true | seedpack_6 (5/5), seedpack_10 (1/5), seedpack_2 (9/5); no limit; `CHANCE_OF_MUTATION = 0` | INFO | yes | `#chart` |
| three-sunlight | seedpack_6 (size 5, root 5, gen 1, complete false), limit 1 | INFO, CARRY | no | none (all scripted) |
| field-one-plant-one-sunlight | seedpack_6 (5/5), limit 40 | INFO | yes | none |
| field-one-plant-variation | seedpack_6 (5/5), no limit; mutation 0.3; "root size" non-mutatable | INFO | yes | `#chart` |
| field-water-one-plant-variation | seedpack_6 (size 5, root 1), limit 20; mutation 0.3; "size" non-mutatable | INFO | yes | `#money` box "Money remaining: $20" (`#money-value`; $1 per planted seed), `#chart` |
| rabbit-controllable | none | none | no | Arrow keypad `button#up/#left/#right/#down` (font-awesome arrows), "Time: N seconds" (`#time-value`), "Hunger:" vertical PPSlider `#hunger-slider` (labels "Not hungry"/"Very hungry", not movable), `#graph` |
| rabbit-controllable-multi | none | none | no | same keypad, timer, hunger slider and graph |
| hawk-controllable | none (the hawk follows the mouse) | none | no | "Rabbits caught: N" (`#caught-value`), `#graph` |
| hawk-rabbit-evolution | tallgrass.png (fast plants, scatter 45, limit 180); rabbit2.png (white-brown rabbits: mating desire bonus -20, hunger bonus -10, age 3, resource consumption rate 10; scatter 30, limit 30); hawk.png (hawks: mating desire bonus -10; scatter 2, limit 2) | INFO | yes | `#graph` |
| mountain-sunlight-variation (+chart) | seedpack_6 (5/5), scatter 8, limit 40; mutation 0.21; "root size" non-mutatable | INFO | yes | 5 radios `#mountains1`..`#mountains5` (name `mountain-size`), title "Mountain height:"; only the end labels "High" (5) and "Low" (1, checked) are shown; plain variant has `button#chart-visibility` "Show Graph" / "Hide Graph" and a hidden `#chart`; the -chart variant always shows `#chart` |
| grass-variation | medgrass.png (fast plants, roots random in {1,2,3}, scatter 60, limit 60; the button is disabled until a rain level is chosen) | none | no | "Amount of rain" blue level bar (`#water-level-indicator`) with labels "Lots of rain" / "Little rain"; `#time` ("Time:", wall-clock seconds); `#chart`; modal `#modal-popup` text "Select an amount of rain to test, and then run the experiment!" with `select#water-level-select` options Most / Medium / Least and a button "Ok" (`model.setRain()`) |
| grass-rabbits-variation | 3 modal buttons, relabelled "A", "B", "C" (via innerHTML prefix): smallgrass-2.png (roots 1), medgrass-2.png (roots 2), tallgrass-2.png (roots 3); no limit | none | no | none (jade is only `#wrapper > #environment`; the rest is leftover CSS) |
| dam-plants-rabbits | medgrass.png (fast plants: population size modifier 0.0, roots random 1-3; scatter 140, limit 140); smallbunny.png (varied rabbits: age random from [3,50,100]; scatter 40, limit 40) | INFO | no | `button#build-button` "Build Dam"; "Year: N" (`#year`); "Water below the dam" bar with "Lots of water" / "Little water"; "Highlight:" radios None / Big rabbits / Medium rabbits / Small rabbits (`#highlight-none|big|medium|small`); `#chart1`, `#chart2` |
| dam-plants-rabbits-reverse | none | INFO | no | `button#remove-button` "Remove the Dam"; same Year, water bar, highlight radios and two charts |
| dam-plants | medgrass.png (plants only, scatter 140, limit 140) | INFO | no | Build Dam button, Year, water bar, highlight radios "Big grass / Medium grass / Small grass", two charts, `#fullscreen-button` (screenfull; CSS references `assets/images/ui/fullscreen.svg`, a path that does not exist in the built output) |
| super-model-foxes-open | tallgrass.png (grass: resource consumption rate 2, limit 4000, scatter 400, remove button); rabbit2.png (rabbits, limit 700, scatter 70, remove button; traits below); hawk.png (limit 150, scatter 6, remove button); fox.png (limit 140, scatter 6, remove button) | INFO | no | `#graph`, `#graph-legend` ("Grass", "Rabbits", "Hawks", "Foxes") |
| super-model-no-foxes | tallgrass.png (grass, limit 4000, scatter 400, remove button); rabbit2.png (limit 150, scatter 50, remove button); hawk.png (limit 15, scatter 5, remove button) | INFO | no | `#graph`, `#graph-legend` ("■ Grass", "■ Rabbits", "■ Hawks"); page includes the fullscreen/resize include |
| hawk-rabbit-snow | rabbit2.png (white; mating desire -20, hunger -10, age 3, consumption 10, color "white", scatter 30); smallbunny.png (brown; same, color "brown", scatter 30) | INFO | no | `#chart1` |
| hawk-rabbit-brown | rabbit2.png only (white, scatter 30) | INFO | no | radios "Add new rabbits: White / Sandy / Brown" (ids `mountains5/4/1`; these are NOT wired to any code), `#chart1` |

Super-model trait overrides on the rabbit button:
- foxes-open rabbit: mating desire bonus -20, hunger bonus -10, age 3, resource consumption rate 10, min offspring 3, max 10, metabolism 1, chance of being seen 0.17, mating distance 250, vision distance 500, color "white".
- foxes-open hawk: min offspring 2, max 4, mating distance 140, eating distance 50, vision distance 350, metabolism 6.
- foxes-open fox: max offspring 3, mating distance 220, eating distance 50, metabolism 3.
- no-foxes rabbit: maturity age 2000, mating desire bonus -12, fear bonus -200, hunger bonus -15, age random 1-25, resource consumption rate 10, min offspring 1, max 3, metabolism 0.6, chance of being seen 0.3, mating distance 900, vision distance 1000.
- no-foxes hawk: age random 1-10, mating desire bonus -25, min offspring 0, max 1, mating distance 340, eating distance 150, vision distance 1000, metabolism 1.
- no-foxes also sets `rabbitSpecies.defs.MATURITY_AGE = 35` and `MAX_AGE = 4000`.

### Graphs per page

LabGrapher options common to all line graphs: `realTime:false`, `dataType:'samples'`, `sampleInterval = 0.0545`, `xFormatter`/`yFormatter` "2d", `xlabel "Time (s)"`. A sample is added on every Environment STEP. Legends are not drawn by LabGrapher; the legend is custom HTML on the super-models.

| Page | Library and type | Title and axes | Series, colours and what is sampled |
|---|---|---|---|
| five-sunlight-three-plants-graph | Google ColumnChart in `#chart`, 500x400 | title "Number of Flowers"; hAxis "Plant Type (Leaf Size)", vAxis "Flowers" (min 0, max 10, 6 gridlines, becomes auto when any count exceeds 10); no legend | 10 bars "1".."10"; bar 1 #5942BF, bars 2-8 #904078, bars 9-10 #D34441. Counts flowering plants (`has flowers`) with size 1, 5 and 9 only (written to bar rows 0, 4, 8). Redrawn on STEP only after "Make graph" is pressed, and only when a count changed. |
| five-water-three-plants | Google ColumnChart, 450x360 | "Number of Flowers"; hAxis "Plant Type (Root Size)"; vAxis "Flowers" | 10 bars "1".."10", all #888 (grey). Counts flowering plants by `root size` on every STEP. |
| field-three-plants-breed-true | Google ColumnChart, 500x400 | as 1.3 | Same colours as 1.3. Only updated when season is "summer". Counts flowering plants with size 1, 5 and 9 only. |
| field-one-plant-variation | Google ColumnChart, 500x400 | as 1.3 | 10 bars with gradient #5942BF, #5F42B8, #65429F, #73419E, #874084, #904078, #9F416B, #B5435A, #C84349, #D34441. Summer only. Counts flowering plants by `size`. |
| field-water-one-plant-variation | Google ColumnChart, 500x400 | "Number of Flowers"; hAxis "Plant Type (Root Size)" | 10 bars, all #888. Summer only. Counts flowering plants by `root size`. |
| mountain-sunlight-variation(-chart) | Google ColumnChart in `#chart`, 500x400 | title "Number of flowers"; hAxis "Plant Type (Leaf Size)"; vAxis "Flowers" | same 10-colour gradient as field-one-plant-variation. Summer only. Counts flowering plants by `size`. Bars 1-9 are written (loop `0..8`); size 10 is not shown. |
| rabbit-controllable | LabGrapher in `#graph` | title "Number of plants in field"; xlabel "Time (s)"; ylabel "Number of plants"; x 0-30, y 0-80; x ticks 15, y ticks 8 | 1 series (default colour): count of plants. Initial sample [22] at reset. |
| rabbit-controllable-multi | LabGrapher | same title and labels; x 0-100, y 0-140; ticks 20 and 7 | 1 series: count of plants. Initial sample [90]. |
| hawk-controllable | LabGrapher | title "Number of rabbits"; ylabel "Number of rabbits"; x 0-20, y 0-80; ticks 15 and 8 | series 1 white rabbits [153,153,153] (grey), series 2 brown rabbits [153,85,0]. Initial sample [28,28]. |
| hawk-rabbit-evolution | LabGrapher | title "Number of rabbits"; x 0-100, y 0-50; ticks 10 and 10 | series 1 white [153,153,153], series 2 brown [153,85,0]. A third colour [255,0,0] is declared but no third series is ever sampled. `countRabbits()` returns [white, brown] each step. |
| super-model-foxes-open | LabGrapher | title "Number of organisms"; x 0-100, y 0-50; ticks 10 and 10 | 4 series: grass [0,170,0] (CSS #00AA00), rabbits [153,153,187] (#9999BB), hawks [163,31,5] (#A31F05), foxes [222,183,9] (#DEB709). |
| super-model-no-foxes | LabGrapher | same title; x 0-30 | 3 series: grass, rabbits, hawks with the same colours. |
| dam-plants-rabbits, dam-plants-rabbits-reverse | 2 Google ColumnCharts (`#chart1` top half and `#chart2` bottom half), each 300x250 | "Rabbits and plants in top of the field" and "...bottom of the field"; vAxis "Number of organisms" (0-30, 6 gridlines); hAxis "Organisms"; no legend | 3 categories "Small", "Medium", "Big" with 2 series: rabbits per `size` 1/2/3 (#b77738, #6b5021, #4c190a) and plants per `roots` 1/2/3, shown as floor(count*1.5) (#00FF00, #00CC00, #008800). Updated on every STEP and on clicks of the add buttons (the `.button:nth-child(3|4)` hack). |
| dam-plants | 2 Google ColumnCharts, 300x250 | "Plants in <top/bottom> half of the field"; hAxis "Plant types"; vAxis "Number of plants" | 3 bars "Small"/"Medium"/"Big", with style roles for the three greens. |
| grass-variation | Google ColumnChart, 300x250 | title "Grass"; hAxis "Grass types"; vAxis "Number of plants" (max 50) | bars "Small" #00FF00, "Medium" #00CC00, "Big" #008800 (counts by `roots`). Updated on every STEP. |
| hawk-rabbit-snow | Google ColumnChart, 300x250 | title "Rabbits in the field"; hAxis "Rabbit types"; vAxis "Number of rabbits" (max 20) | bars "Brown" #904f10 and "White" #c5c4c3, real counts by `color`. |
| hawk-rabbit-brown | same chart | title "Rabbits remaining" | 3 bars "Brown" (value 2, #904f10), "Sandy" (value 5, #f2b05e), "White" (value 14, #c5c4c3). The values are hard-coded (`counts.top = [2,5,14]`; the live counting is commented out); the chart is a fake. |
| three-sunlight, five-sunlight-one-plant, five-sunlight-three-plants, field-one-plant-one-sunlight, grass-rabbits-variation | none | n/a | n/a |

### End conditions, timed events and messages

Message box: `helpers.showMessage(html, parentElement, callback)` creates `div.message-box` at top = offsetTop+50, width 280, centred, with an "Ok" button. Any previous box is removed. It is not modal. Strings below are verbatim; `<br/>` and `\n` are as in the source.

**five-sunlight-one-plant** (the Env events are AGENT_ADDED, STEP and RESET):
- When 20 seeds are added before the first step: "You ran out of seeds! <br/><br/> Each seed packet only has 20 seeds. <br/>Press play to start the model and watch your plants grow".
- When all plants are older than MATURITY_AGE+20 and at least one flowers: "Great! You found the right flower box for the plant.<br/><br/>Look to see how much sun the plant needs to grow a flower." followed by " Try planting the rest of your seeds in the other boxes." if fewer than 20 were added.
- When all plants are mature, none flowers, and more than 100 steps have passed since the last add: "You haven't yet found out which flower box is right for your plant.<br/><br/>Try planting the rest of your seeds in the other boxes."
- Each message shows once per reset.

**five-water-three-plants** (setupDialogs; shows each message once until a new seed is planted or a reset; waits until all plants are mature; the first rule below is checked first, then the "wilted" rules):
- At least 3 flowering plants of each root-size class (the code classifies by `roots is 5`, `is 10`, else) and none wilted: "Good job! All your plants are in the right boxes.<br/>Take a picture of your model and continue on."
- Many healthy but several wilted: "You've got lots of healthy plants, but still a few wilted ones! Can you work out where they should go?"
- Many healthy but one wilted: "You've got lots of healthy plants, but still one wilted one! Can you work out where it should go?"
- Otherwise, wilted plants (n): "Uh oh, N of your plants are wilted! Try to find the right environment for them using the Carry button." or "Uh oh, one of your plants is wilted! Try to find the right environment for it using the Carry button."

**field-three-plants-breed-true**:
- First time `env.get(0,0,'season')` is "winter", the model pauses, then resumes on Ok: "Winter has come and snow has fallen. <br/><br/>All your plants have died. Boo hoo! <br/><br/>But if they've flowered and dropped seeds maybe baby plants will grow.<br/>Click 'OK' and let's see what happens."

**three-sunlight** (scripted; the model stops while each message is showing and restarts on Ok; `env.usingSeasons = true`):
- Wrong box for the seed, in summer: "You planted your seed in a flowerbox where the light level is wrong for it.\nIt won't make a flower and it won't drop any seeds."
- Plant died with no seeds: "Your plant wilted and died, and left no seeds so no new plants will grow.\n Hit 'reset' and try again."
- No plants after one had existed: "You have no more plants!\n If you want to restart, click the Restart button."
- Dropped in between boxes: "Uh oh, you dropped a plant in between the flower boxes and it died!\n If you want to restart, click the Restart button."
- 15 steps into generation-2 summer: "Two of the new plants are wilted.\nUse the Information Tool to look at the plants more closely.\nDo all the plants have the same leaf size?"
- 50 steps into generation-2 fall, if not all healthy: "Try moving your wilted plants to different flowerboxes and see what happens."
- All healthy for 16 steps, and 6 plants: "Good job! Each of your plants is in an environment that makes it healthy!\nIf you want to experiment again, you can reset the model,\nor you can continue on."
- All healthy for 16 steps, fewer than 6 plants: "Each of your plants is in an environment that makes it healthy!\nHowever, some of your plants were dropped between flower boxes.\nIf you want to try again to make all six plants healthy, you can reset the model."
- Scripted seeding: 10 steps after the first plant flowers in fall, the model creates 6 gen-2 offspring (sizes 5,5,5,5,4,6) at random x positions inside the box. All plants carry `is immortal` true until the script frees them.

**mountain-sunlight-variation**:
- Checked on SEASON_CHANGED, skipping winter and spring. Radio buttons call `_updateMountains(backgroundImage, barriers, leftSunlight, rightSunlight)` as follows:
  - radio 1: mountains1.jpg, empty barriers, sunlight 6/6.
  - radio 2: mountains2flipped.jpg, 7/5.
  - radio 3: mountains3flipped.jpg, 8/4.
  - radio 4: mountains4flipped.jpg, 9/3.
  - radio 5: mountains5flipped.jpg, 10/2.
  - Agents inside a new barrier die. Reset clicks radio 1.
- Extinction messages (all stop the env):
  - "Your plants went extinct. Click reset and try again."
  - "Your plants went extinct on one side. Remember, the challenge is to have flowering plants\ngrowing on both sides of the mountains. Click reset and try again."
  - "Your plants went extinct again. The environment changed too quickly.\nWait a few seconds... " is not present; the actual text is "Your plants went extinct again. The environment changed too quickly.\nWait a few seasons before you change the mountain height."
  - "Half your plants went extinct again. The environment changed too quickly.\nWait a few seasons before you change the mountain height."
  - "The plants went extinct. Why did the plants go\nextinct when the mountains changed quickly?"
- Success (mountain height 4 reached, season fall, at least 10 healthy non-seed plants on each side, for more than 1 year):
  - "Great job! The mountains grew slowly enough so that the plants could evolve.\nTake a Snapshot to help answer the question."
  - "Congratulations! The mountains grew slowly and the plants had time to evolve.\n Take a Snapshot to help answer the question.\nThen click reset and try changing the environment quickly. What do you think will happen?"

**rabbit-controllable**:
- At t >= 30 s: stops. "Congratulations! Your bunny was able to find enough food to live!"
- Rabbit dead: stops. "The bunny died because it was not able to find enough food to live. Click Reset and try again!"
- Hunger = round(100 - energy). Hunger above 70 shows the food bubble; hunger above 5 switches to EATING; hunger above 99 kills the rabbit.
- Arrow buttons step the rabbit 20 px (only while running).

**rabbit-controllable-multi**:
- A new, immortal, non-breeding rabbit is added every 10 s.
- On rabbit death: stops. "The bunny died because it was not able to find enough food to live!<br/>How long were you able to survive for?<br/>How many rabbits are in the field?<br/>If you'd like to try again, click Reset."

**hawk-controllable**:
- The hawk follows the mouse (`env.addState 'hawk-follow-mouse'`). A click sets `wings` 1 for 200 ms and tries to eat the nearest rabbit. A brown rabbit is always caught; a white one is caught only if `ExtMath.flip() is 1` (50%). A catch spawns a "+1" for 1000 ms.
- At t >= 20 s, or when no rabbits remain, it stops. Zero catches: "Oh no, you didn't catch any rabbits!<br/>Press Reset to try again, and be sure to click on the rabbits to eat them."
- Otherwise: "Good job! You caught N rabbits!<br/>You caught W white rabbits and B brown rabbits." and, after Ok: "Take a picture of the graph. Then continue on."
- Population top-ups on each STEP: if the total of white and brown rabbits is below 15, then with probability 0.4 two rabbits (1 white, 1 brown) are added. If grass is below 200, 1-10 plants are added.

**hawk-rabbit-evolution**:
- At t = 10, 20, ... 90 s, `brownness = 0.1 * t/10` and the background changes to `images/environments/snow-N.png`; reset restores snow.png. Rabbit `chance of being seen` is 0.6 - brownness*0.6 for brown and brownness*0.6 for white.
- At t > 99: stops. "All the snow is gone. Look at the graph.<br/>How many white and brown rabbits are left in the field?"
- "Uh oh, all the rabbits have died!<br/>Did you add any plants? Reset the model and try it again."
- "Uh oh, all the animals have died!<br/>Was there any food for the rabbits to eat? Reset the model and try it again."
- "Uh oh, all the hawks have died!<br/>Were there any rabbits for them to eat? Reset the model and try it again."
- Silent population tuning on every STEP:
  - Fewer than 9 rabbits (and some plants): add 4 (two plain, two of a "faked" colour, brown once `brownness > 0.5`).
  - Fewer than 2 hawks: add a hawk.
  - Plant growth rate 0.007 / 0.0035 / 0.0005 by plant count (below 100, below 300, otherwise).

**hawk-rabbit-snow and hawk-rabbit-brown**:
- The same checkRabbits / checkHawks messages as hawk-rabbit-evolution, minus the plant-related ones.
- Two hawks are added at load. Rabbits are topped up when fewer than 9 exist.
- Snow: `brownness` 0, background snow.png, the timer only resets the background. Brown: `brownness` 1, background snow-2.png.

**super-model-foxes-open / super-model-no-foxes**:
- End message every 350 steps (foxes-open) or 400 steps (no-foxes), on reset (if not already shown), and 20 (foxes-open) or 50 (no-foxes) steps after a species goes extinct unless the user removed it: "If you've been able to discover what happens in the model, you can continue on.\n\nIf not, you can keep running the model, or reset it if you want to run a new model." The env stops.
- Silent population-control rules adjust hawks, foxes, rabbits and (no-foxes) grass offspring, metabolism and growth. Grass below 60 spawns 1-2 grass per step.

**dam-plants-rabbits / dam-plants-rabbits-reverse / dam-plants**:
- "Build Dam" (or "Remove the Dam") sets `env.date = floor(10000/54.5) - 1`, i.e. the clock jumps to the start of a 10 s "year".
- Time does not pass until the button is pressed (`env.date` is held at 0).
- Every 10 s (one year) the background changes to `dam-year{1..10}.png` (reverse: `dam-rv-year{n}.png`). The "Year" span updates and the water level (10 minus years elapsed in dam, or the reverse) is written to every cell below the midline (row > rows/2). The blue bar `#water-level-indicator` height is set in percent.
- Highlight radios set the `glow` property on agents of size 1/2/3.
- No message strings.

**grass-variation**: no messages. On load or reset, the modal popup is shown and the add button is disabled. On "Ok" the rain level is applied to the whole map (water 10 / 8.5 / 6.7), the popup is hidden and the button is re-enabled. The timer counts real seconds from the first agent added while running.

**grass-rabbits-variation**: no messages. On load and reset, 3 immortal rabbits (sizes 1/2/3) are added with `vision distance` 800, `eating distance` 30, `metabolism` 20, `max offspring` 0, and a custom `chase()`. All cells get `water` 10.

**field-one-plant-one-sunlight**: no messages. A STEP handler throttles plant reproduction by population: above 500 plants offspring 0-1; above 400, 0-2; above 250, 0-3; otherwise 1-3.

**field-water-one-plant-variation**: the money box decrements by $1 per user-added agent (unless `agent.bred`) and resets to $20.

### Species and the traits that drive images

All images are listed in section 2 with sizes. `scale` is the sprite scale; `anchor` defaults to (0.5, 0.5). Sprite scale is also multiplied by `agent.getSize()` (see section 3).

**varied-plants** (`speciesName "varied plants"`, BasicPlant). It has two traits: `size` 1-10 (leaf size) and `root size` 1-10, both mutatable. Defs: MAX_AGE 10000, SPROUT_AGE 10, MATURITY_AGE 25, CAN_SEED true, IS_ANNUAL true, CHANCE_OF_SEEDING 0.6, CHANCE_OF_MUTATION 0.2, and an info-popup label with "Leaf Size: " and "Root Size: ". Image layers:
- Layer "plant" (environment, info-tool, carry-tool): `seed.png` if age < 10. Otherwise `leaves{11-size}.png` if health > 0.99, else `leaves_wilted{11-size}.png`, scale 0.2, anchor (0.5, 1). So leaf size 1 maps to `leaves10.png` and size 10 to `leaves1.png`.
- Layer "roots" (info-tool and carry-tool only): `roots{root size}.png`, scale 0.2, anchor (0.5, 0), position y -2, shown when age >= 10.
- Layer "flower" (all contexts): `flower{11-size}.png`, scale 0.2, position (-3, -51), shown when `has flowers`.
- The roots layer is not drawn in the environment; roots only appear in the info popup.

**fast-plants-roots** (`speciesName "fast plants"`, FastPlant). It has traits growth rate 0.0035, max offspring 3, max offspring distance 200, roots in {1,2,3} default 2, food quantity 100, and `glow`. Defs: INFO_VIEW_SCALE 2.5, MATURITY_AGE 14. Images: `smallgrass.png`, `medgrass.png`, `tallgrass.png` for roots 1/2/3 when `chance of survival` > 0.999 (scale 0.5, anchor (0.5, 1)); `*-brown.png` otherwise; `*-glow.png` is a layer drawn when `glow` is true (environment context only).

**fast-plants-roots-clumping**: as above but uses `smallgrass-2*.png`, `medgrass-2*.png`, `tallgrass-2.png` at scale 0.6, growth rate 0.004, max offspring distance 50, no glow.

**fast-plants-thin** (`"fast plants"`): a single `tallgrass.png` at scale 0.35, no variants. Growth rate 0.0015, CHANCE_OF_MUTATION 0, MATURITY_AGE 14.

**white-rabbits** (3.1 and 3.2):
- Traits: speed 10, prey [fast plants], vision distance 150, eating distance 30, mating distance 100, max offspring 6, resource consumption rate 35, metabolism 0.5, `bubble showing` in {love, food, fear, none}, `is selected`, `type` in {slow, fast}.
- Layers: rabbit (`rabbit-fast.png` if type is fast; `whiteBunny_red.png` if `is selected`; otherwise `rabbit2.png`; scale 0.7, anchor (0.8, 0.47); nothing is drawn when current behavior is hiding) and thought bubble (`love-bubble.png`, `fear-bubble.png`, `food-bubble.png`, scale 0.7, anchor (0.77, 1), position y -16).

**white-brown-rabbits** (`"rabbits"`):
- The trait `color` is in {white, brown}.
- Defs: MATURITY_AGE 20 (2018: 9), INFO_VIEW_SCALE 2.5, info popup label "Color: ".
- Traits: speed 30, prey [fast plants], predator [hawks, foxes], vision distance 200, eating distance 50, mating distance 50, max offspring 6, resource consumption rate 35, metabolism 0.5.
- Image: `rabbit2.png` for white, `smallbunny.png` for brown, scale 0.2, anchor (0.8, 0.47).

**varied-rabbits** (`"rabbits"`):
- The trait `size` is in {1,2,3}; the other traits are glow and bubble showing.
- Defs: MATURITY_AGE 10, INFO_VIEW_SCALE 2.5.
- Images: `smallbunny.png` / `medbunny.png` / `bigbunny.png` at scale 0.2, anchor (0.8, 0.47); glow layer `*_glow.png`, anchor (0.75, 0.47); `food-bubble.png` when `bubble showing` is food.
- Prey is empty; the dam and desert environment rules set prey to fast plants with the matching `roots` equal to the rabbit's size.

**hawks** (`"hawks"`, BasicAnimal):
- Traits: speed 80, prey [rabbits], vision distance 150, eating distance 50, mating distance 50, max offspring 3, resource consumption rate 10, metabolism 0.5, wings 0.
- Defs: INFO_VIEW_SCALE 1, MATURITY_AGE 15 (2018: unset), MAX_AGE 10000 (2018: default).
- Image: `hawk-small.png` while eating or `wings` is 1, else `hawk.png`; scale 0.2, anchor (0.5, 0.2).

**foxes** (`"foxes"`): speed 60, prey [rabbits], vision distance 300, eating distance 50, mating distance 50, max offspring 2, resource consumption rate 10, metabolism 0.5. Image `fox.png` at scale 0.2, anchor (0.5, 0.2).

**plus-one** (Inanimate): `hawkPlus1.png`, scale 0.2, anchor (0, 1), position y -11.

### Environments

All use a cell size of 10 px.

| Env | Grid and size | Background | Seasons / barriers / rules |
|---|---|---|---|
| sunlight-flowerboxes | 58x52 (580x520), wrap on, `sunlight` 10/8/6/4/2 by row bands (<13, <22, <32, <41, else) | sun5levels.jpg | 8 barriers (top, 5 row dividers, side walls). Health = 1 - |(11 - size) - sunlight| / 20 once age > SPROUT_AGE+4. `is immortal` while young or health >= 0.87. `has flowers` when age > MATURITY_AGE and health >= 0.95. |
| sunlight-3-flowerboxes | 58x49, `sunlight` 7/6/5 by row band | sun3levels.png | Seasons [30,30,15,10]; 6 barriers. Health formula as above. `has flowers` when health >= 0.99. |
| sunlight-field | 60x70, `sunlight` = ceil(row/7) (1-10 down the field) | sun10levels.png; winter overlay snow-overlay.png (tiling sprite, layer 101) | Seasons [30,30,15,10]. Health is a quadratic in |(11 - size) - sunlight|; unhealthy plants never flower. Immortal in spring and summer if health > 0.9; mortal in fall. |
| sunlight-mountain | 60x52, uniform sunlight 6 | mountains1.jpg | Seasons [30,30,20,5]. Barriers at x 0-39 and 561-600. Mountain barriers are set by the model. |
| water-flowerboxes | 52x58, `water` 0.1/0.25/0.5/0.75/1 by column band | water5levels.png | Barriers for 6 vertical slices. Health = 1 - |root size - 10*water| / 20. |
| water-field | 70x74, `water` = col/70 | water10levels.png; winter overlay snow-overlay.png | Seasons [30,30,15,10]. Health is a quadratic in |root size - 10*water|. |
| grass-field | 45x45 | grass.jpg | none |
| snow | 45x45 | snow.png | none |
| open | 50x50 | green2.png | none |
| desert | 45x45 | desert.jpg | Rules: rabbits get prey set by size; plants with `roots` 1 or 2 get `chance of survival` = 1 - 0.1*dryness; no rule for roots 3. |
| dam | 50x50 | dam-year0.png (the reverse model uses dam-rv-year0.png) | Seasons [30,30,15,10]; barrier [0,247,500,20] (reverse model sets its own). Rules: prey by size; chance of survival and growth rate by `water` and `roots`. |

### rabbits-genome branch (two lines)

origin/rabbits-genome has 7 April-2018 commits by Eli Kosminsky from merge-base d35ebad (2018-01-11, master as of that day): Biologica genetics for the rabbits (`species/biologica/rabbits.coffee`), sand-rat images (`sandrat-dark.png`, `sandrat-light.png`), random colours, environment switching, rabbits that no longer need food, and a bower pin of populations.js 0.0.17-genetics.
`git diff --stat master origin/rabbits-genome` says 63 files, 319 insertions, 41464 deletions. Almost all of that is master's later work being absent (vendor.js, the new models, the desert env, the `-2` grass images); the branch's own changes are only 9 files, 150 insertions and 53 deletions.

### 2. ASSET INVENTORY

All files in I/assets/images/ (131 files; 8.8 MB; the root `PM/medgrass.png` 4921 B is a stray copy of `agents/grass/medgrass.png`, referenced nowhere). Format is name (px size, bytes). Every literal image path in models/species/environments/jade exists on disk; none are referenced but missing. gh-pages has all of these except `grass/*-2*.png`, `grass/*-glow.png` (2018 has glow), `agents/varied-plants/*` (present), `ui/*` and `environments/desert.jpg`; I verified that every image referenced by the 2018 JS exists in gh-pages.

### agents/foxes
- `fox.png` (263x164, 36482): species foxes; add button in super-model-foxes-open.

### agents/grass
- `tallgrass.png` (39x60, 4004): fast-plants-roots roots 3, fast-plants-thin, add-button icon (3.4, 4.6, 4.7). Its PNG metadata says: Source https://openclipart.org/detail/84037/grass-by-netalloy, Author netalloy, Title grass, Copyright "CC0 Public Domain Dedication http://creativecommons.org/publicdomain/zero/1.0/".
- `tallgrass-brown.png` (39x60, 5612) and `tallgrass-glow.png` (39x60, 2044): roots 3 variants.
- `medgrass.png` (39x38, 4921): roots 2; add button in grass-variation, the dam pages and dam-plants.
- `medgrass-brown.png` (39x38, 4960), `medgrass-glow.png` (39x38, 1880).
- `smallgrass.png` (32x23, 3152), `smallgrass-brown.png` (32x23, 3189), `smallgrass-glow.png` (32x23, 1541).
- `smallgrass-2.png` (50x95, 3833), `smallgrass-2-brown.png` (50x95, 3463), `medgrass-2.png` (50x95, 6838), `medgrass-2-brown.png` (50x95, 6844), `tallgrass-2.png` (50x95, 8290): fast-plants-roots-clumping; add buttons in grass-rabbits-variation (`smallgrass-2`, `medgrass-2`, `tallgrass-2`).
- The rabbits-genome branch has re-edited versions of the non-`-2` grass PNGs (different bytes).

### agents/hawks
- `hawk.png` (545x268, 83737); `hawk-small.png` (411x196, 58322); `hawkPlus1.png` (154x93, 6250; plus-one species).

### agents/rabbits
- `rabbit2.png` (105x82, 12114): white rabbit (white-brown-rabbits, white-rabbits; the add-button icon for 3.4, 4.6, 4.7, snow, brown).
- `smallbunny.png` (100x78, 12624): brown rabbit, varied-rabbits size 1; the add button in dam-plants-rabbits and hawk-rabbit-snow.
- `medbunny.png` (125x100, 15542), `bigbunny.png` (134x121, 16636), `smallbunny_glow.png` (130x108, 4114), `medbunny_glow.png` (155x130, 5235), `bigbunny_glow.png` (164x151, 6130).
- `rabbit-fast.png` (130x115, 26816), `whiteBunny_red.png` (135x114, 20899): white-rabbits (the red one marks the controlled rabbit).
- `fear-bubble.png`, `food-bubble.png` (87x80, 4359-4838), `love-bubble.png` (87x80, 3184): thought bubbles.
- `sandybunny.png` (100x78, 13465): **unreferenced** (only the radio label "Sandy" in hawk-rabbit-brown, with no image).

### agents/plant-healthy-75.png
- (75x75, 7597): **unreferenced** (PNG comment: "Created with GIMP").

### agents/varied-plants
- `leaves1..10.png` (465x354, 53-123 KB), `leaves_wilted1..10.png` (465x354, 33-94 KB), `roots1..10.png` (428x240, 13-30 KB), `flower1..10.png` (152x152, 24-28 KB), `seed.png` (20x18, 3304): all by varied-plants species. `roots5.png` appears twice in the code; `roots9/8/7/6/...` are all present.
- Seed packs in `buttons/`, all 75x93 (14-17 KB):
  - `seedpack_2.png`: size 9 (1.2, 1.3, 2.1).
  - `seedpack_6.png`: size 5 (1.2, 1.3, 2.1, 2.3, 2.25, 2.2, 4.1, 2.4).
  - `seedpack_10.png`: size 1 (1.1, 1.2, 1.3, 2.1).
  - `seedpack_x.png`, `seedpack_y.png`, `seedpack_z.png`: root size 1/5/10 (1.4).
  - `seedpack_1.png`, `seedpack_9.png`: **unreferenced**.
  - Note that the latest commit "Update seed pack image for water field" and the preload lists in the water-field model name `seedpack_z.png`, while the water-field button actually uses `seedpack_6.png`.
- `seedpackcursor.png` (30x34, 4678) and `seedpackcursor.gif` (30x35, 1442): **unreferenced** in the models (they exist in populations.js examples too).

### environments
- Backgrounds:
  - `snow.png` (450x450, 276409), `snow-1..9.png` (450x450, 236-261 KB; snow-9 is 236235), `snow-overlay.png` (699x700, 394399, the winter overlay for the field envs; shared by sunlight-field and water-field).
  - `grass.jpg` (450x450, 59840), `green2.png` (500x500, 1482), `desert.jpg` (1024x768, 134587, 4.2/4.3).
  - `mountains1.jpg` (600x524, 162020), `mountains2..5flipped.jpg` (600x524, 244-260 KB).
  - `sun3levels.png` (580x488, 64055), `sun5levels.jpg` (580x522, 127441), `sun10levels.png` (767x700, 578650).
  - `water5levels.png` (520x580, 206852), `water10levels.png` (700x739, 775234).
- Dam sequences, all 500x500: `dam-year0..10.png` (8-26 KB) and `dam-rv-year0..10.png` (7-23 KB). The reverse sequence is not simply the forward one reversed: `dam-year0` has the same bytes as `dam-rv-year10` (21534 B) and `dam-year10` the same size as `dam-rv-year0` (23044 B). Which file is which is a separate question and was not examined further.
- The background images do not match the grid size in some cases (for example water-field is 700x740 but the grid is 700x740, which fits; sunlight-field is 600x700 but the file is 767x700, so it is clipped).

### ui
- `ui/fullscreen.svg` and `fullscreen-exit.svg` (20x20, 1401 B each). Referenced by dam-plants.jade CSS as `assets/images/ui/...`, a path that is wrong in the built tree (brunch strips `assets/`).

PNG metadata: 120 PNGs have 218 text chunks, but the only credit anywhere is `tallgrass.png` (netalloy, CC0, openclipart). The rest are tool tags ("Adobe ImageReady", "Created with GIMP", ImageMagick dates, XMP blocks). No other drawing is credited or licensed anywhere in either repo.

### Assets from populations.js (not in populations-models/assets)

UI icons live in `PJ/src/assets/ui/themes/{default,flat}/` (0.0.8: `app/assets/ui/themes/...`, same except `default/info-tool.png` differs between 0.0.8 and master):
- `default/carry-plant.png` (131x137, 6047), `default/info-tool.png` (60x60, 4800), `default/no.png` (100x100, 4440), `default/pause.png` (48x48, 1537), `default/play.png` (48x48, 2558), `default/reset.png` (48x48, 2789).
- `flat/` has the same names: `carry-plant` (131x137), `info-tool` (200x200, 7645), `no` (100x100), `pause` (48x48, 215), `play` (48x48, 756), `reset` (48x48, 841), plus `triangular-pattern.png` (118x168, 6576).
- The ER pages never apply the `flat` class, so only the `default` theme and the data-URI cursor are used.
- In the built CSS these icons are inlined as base64 data URIs. gh-pages `css/vendor.css` (144040 B) holds them, so there are no separate runtime image requests for the toolbar, and `bower.json`'s `public/ui/carry-plant.png` override is not needed for it.
- The carry cursor is an inline `cursor: url("data:image/gif;base64,...")`.
- `examples/images/` is a copy of the same agent and environment images, plus extras not used by ER: `animated-fox/fox-sprite.png` (239x86) and `.json`, `animated-mouse/mouse-sprite.png` (2100x108) and `.json`, `mice/mouse.png` (263x263), `environments/high-res.png` (900x900), `mixed.png` (500x500).

### CSS locations and class names (0.0.8 source, `app/styles/*.styl`; compiled into the gh-pages `css/vendor.css`)
- `main.styl`:
  - `#environment` (inline-block; `canvas` floats left), with `.toolbar` (grey #DDD, float left; `.button` 52x52 with gradient and radius, states `:hover`, `:active`, `.modal`, `.modal-active`, `.disabled`, `.no-button`; icon `div.play`, `.pause`, `.reset`, `.carry-tool`, `.info-tool` 48-50 px).
  - Cursors: `.add-agents` (copy), `.info-tool` (zoom-in), `.carry-tool` (data-URI).
  - `#chart` 400x400.
  - `.message-box` (position absolute, #FDF1D1, border #FAE8B8 5px, with `.button` "Ok").
  - `.preload-message` (full-page white, `.text` centred "Loading... N%").
- `themes.styl`: default and `#environment.flat` icon mappings.
- `info-tool.styl`: `.bubble` (220 px wide popup with `::before` pointer; modifiers `.top`, `.bottom`, `.left`, `.right`, `.hidden`), `.title-bar` (#E4E4FF, `.title`, `.close`), `.content` (160 px tall), `.details`, `.agent` (125x160 canvas), `.agent-property`, `.agent-property-value`. The close icon is the Font Awesome glyph `fa fa-times-circle-o`.
- `pp-slider.styl`: `.pp-slider` and the tooltip (speed slider and hunger slider).
- `graph.styl`: `.graph, #graph` (LabGrapher), with a hack for FontAwesome.
- Page-specific CSS is inline in each jade (for example `#graph { position:absolute; top:500px; left:5px; width:500px; height:300px }` on 3.1, 3.2, 3.4).
- The 2018 stylesheet is not committed in master (`PM/.gitignore` ignores `/public`); the only built copy is on gh-pages.

### 3. RENDERING AND ANIMATION

### What vendor.js actually is

- Root `PM/vendor.js` (38858 lines, 1,096,523 B, added 2020-09-21 in 1830d1f "Add vendor.js as pre-build script", patched in 5760a26 and 7bee080). gh-pages `js/vendor.js` is 38830 lines, 1,096,651 B. The two differ only by the 2020 patches, the jade runtime appended in gh-pages, and the position of the pixi licence block.
- Layout: Brunch require shim (lines 1-115); jQuery 1.11.0 (lines 116-10462, MIT); classList.js polyfill (10465-10650, public domain); iframe-phone (line 10717 onward, a browserified bundle: `IframeEndpoint`, `ParentEndpoint`, `IframePhoneRpcEndpoint`, `structured-clone`); LabGrapher (line 11193 onward, minified UMD, uses global `d3`); pixi.js v2.2.9 (`PIXI.VERSION = "v2.2.9"` at line 14018, compiled 2015-04-08); Shutterbug (around line 34340; wired when `Shutterbug` is defined); then a second Brunch loader and the populations.js app modules (lines 34521-38606).
- d3 is NOT in vendor.js. LabGrapher needs the `d3` global, which pages get from a CDN `<script>` via `includes/shared-graph.jade` (only pages with LabGrapher).
- The app section equals populations.js tag 0.0.8's `public/js/app.js` byte for byte except for the 2020 patches. I diffed the vendor.js app section against `app.js` at tags 0.0.8, 0.0.9, 0.0.14, 0.0.17, 0.0.17-genetics and 0.0.18: 0.0.8 is closest, with only 121 diff lines. The gh-pages copy has no 2020 patches.
- The 2020 patches (hand-edited into the built JS, not in any populations.js branch):
  - `PPSlider` accepts `opts.scale`, and the speed slider is created in a 500 ms `setTimeout` with a scale computed from the view's bounding rect.
  - Mouse and touch handlers compute `envX/envY` from `getBoundingClientRect()` divided by scale.
  - `EnvironmentView._sortStage()` was added, called after render and after agent adds. It is active only if `environment.depthPerception` is truthy. It sorts each layer's children by sprite y so agents lower on screen draw on top. Models set `env.depthPerception = true` (grass-variation, grass-rabbits-variation) in master.
- How `PM/vendor.js` is wired into the build is not determined: `config.coffee` joins only `bower_components` into `js/vendor.js`, `package.json` has no step that copies it, and `build-and-deploy.sh` does not mention it. Brunch itself would not pick up a file at the repo root (`paths.watched: ['interactives']`), so it appears to be copied to `public/js/vendor.js` manually.
- Dependency declared in `PM/bower.json`: pixi.js v2.2.9 and populations.js 0.0.8. The `rabbits-genome` branch pins 0.0.17-genetics. populations.js's own tags (e.g. 0.0.8 on 2015-02-10, aa31e12) exist.

### How agents are drawn (0.0.8)

- `views/environment-view`: `new PIXI.Stage(0xFFFFFF, true)` and `new PIXI.CanvasRenderer(width, height)` (Canvas, not WebGL). Layers are `PIXI.DisplayObjectContainer`s keyed by `agent._viewLayer` (default 1; BasicAnimal 2; hawk-controllable sets the hawk to layer 5; rabbit-controllable-multi sets the controlled rabbit to layer 3). Layer 0 is the background sprite plus barrier graphics (red, hidden unless `showingBarriers`); layer 100 holds the carried agent; layer 101 holds the winter overlay.
- The render loop is `requestAnimFrame` (decoupled from the sim step): each frame every agent's view `rerender`s and the stage renders.
- `species.getImages(agent, {context})` walks `imageRules` (each is `{name, contexts?, rules:[{image:{path, scale, anchor, position, animations}, useIf(agent)}]}`). For each layer, the first rule whose `useIf` is true (or has none) is the layer's `selectedImage`; layers with no match are skipped. Each layer becomes one sprite, keyed by the layer `name`, drawn in the order the layers are listed in the species file. Layers with a `contexts` list draw only in those contexts (`environment`, `info-tool`, `carry-tool`).
- Sprite properties: `scale = image.scale * agent.getSize()` (default 1). For BasicPlant `getSize()` is 1 before SPROUT_AGE and then min(age/MATURITY_AGE, 1), so plants grow in size until mature; Agent's default is min(age/MATURITY_AGE, 1) if MATURITY_AGE is defined, else 1; FastPlant always 1. Anchor and position come from the image spec.
- When the selected image path changes, only the texture is swapped (`sprite.setTexture`).
- Movement and flipping: agent views support `species.imageProperties = {initialFlipDirection: 'left'|'right'|'up'|'down', rotate, initialRotationDirection}` (mirror by negating scale, or rotate to `direction`). NO species in populations-models sets `imageProperties`, so rabbits, hawks and foxes are never flipped or rotated; they are drawn facing the same way as they move. The only direction-dependent visuals are the `hawk-small` swap and thought bubbles.
- Frame animation: `src/animated-sprite.js` (`PIXI.AnimatedSprite`, frames from `PIXI.Texture.fromFrame(animationName-i)`) and `AnimatedAgent` (movements STOP, MOVESTEP) exist in 0.0.8, and a species image may have an `animations` array. No ER species uses `animations` or an animated agent, so ER agents are static single-frame sprites; the only per-frame changes are texture swaps by `useIf` and the scale growth by age.
- Backgrounds: `env.setBackground(path)` swaps the background sprite's texture. Used by hawk-rabbit-evolution (`snow.png` then `snow-1` to `snow-9` at t = 10..90 s), mountain pages (`mountains1.jpg` to `mountains5flipped.jpg`), dam pages (`dam-year0..10` or `dam-rv-year0..10`).
- Winter: when `winterImgPath` is set and the date hits a year's first winter day, `addWinterImage` draws a tiling sprite of `snow-overlay.png` on layer 101; it is removed on the last winter day. Seasons are SEASONS = spring, summer, fall, winter; `SEASON_CHANGED` fires when the computed season changes. Year length = sum of `seasonLengths` (85 steps for [30,30,15,10]).
- Barriers are axis-aligned rectangles (`[x, y, width, height]` in px). `crossesBarrier` and `isInBarrier` block movement and placement; `addAgent` returns false inside a barrier.
- Info tool (INFO_TOOL): click an agent and the environment-level `info-tool` state creates an `InfoView`: an HTML `div.bubble` with a 125x160 CanvasRenderer showing the agent's `info-tool`-context layers (scaled by `INFO_VIEW_SCALE`, default 1.25), a title ("Plant" for plants, "Animal" for animals; the `label` string, capitalised) and a text view of `INFO_VIEW_PROPERTIES` (plants: "Leaf Size: n", "Root Size: n"; white-brown rabbits: "Color: white|brown"; others show nothing). A close icon (`fa-times-circle-o`) hides it. The popup is appended to `#environment` (hard-coded id). Because the roots layer has `contexts: ['info-tool','carry-tool']`, the roots show only here and while carrying.
- Carry tool: mousedown picks up the nearest agent hit by `PIXI.InteractionManager.hitTest`; the agent follows the cursor (rendered on layer 100 in `carry-tool` context, so roots show) and drops on mouseup (back to the origin if the drop is in a barrier).
- Add-organism "scatter" and click-to-plant modes are described in section 1.

### 0.0.8 versus populations.js master (604c76a, 2019-02-14, package version 0.1.13, tags up to 0.1.13)

- 55 commits after tag 0.0.19 (2018-03-13) up to master; the `0.0.8..master` diff is 337 files (25862+/30183-).
- Packaging: master is ES modules built with webpack to `dist/populations.js` as a UMD library named `Populations` (`webpack.config.js`), plus `src/populations.d.ts` and `examples/`. It imports pixi from `bower_components/pixi.js/bin/pixi`. There is no CommonJS `require.register` and no `require('ui/interactive')`.
- Models cannot run unmodified against master. Evidence:
  1. Every model starts with `helpers = require 'helpers'`, `Environment = require 'models/environment'`, `Interactive = require 'ui/interactive'` and so on. The module names no longer exist in master; the library exports them as `Populations.Environment`, `Populations.Interactive`, etc.
  2. Species and environment files use `require.register "species/..."`, provided by the Brunch shim only.
  3. Models use the global `ExtMath` (`ExtMath.randomInt` in three-sunlight, `ExtMath.flip()` in hawk-controllable, `ExtMath.normalizeRads` in the helper code). In 0.0.8 `helpers.coffee` line 32 does `window.ExtMath = {}`; in master `src/helpers.js` line 51 declares a local `const ExtMath = {}` and only exports it.
  4. `PM/vendor.js` (the app section) is the 0.0.8 build, not a master build.
  5. `src/app.js` in master exports `AnimatedSprite` without importing it (line 35 of the export list; there is no `import AnimatedSprite`), so a webpack build of that file looks broken as committed (not tested).
- API differences that matter if the models were ported:
  - Renderer: `PIXI.autoDetectRenderer` (WebGL when available) versus 0.0.8's CanvasRenderer; `viewWidth`/`viewHeight` environment options, CSS scaling (`Interactive.scale`), `showToolbar` option, per-agent `zIndex()` (default = y) used by a built-in `depthPerception` sort (so the 2020 vendor.js hack is native in master); mouse-handler API for agents; genetics (Biologica) support; `helpers.preload` callback made optional.
  - Unchanged and relevant: Environment.EVENTS names, the `Interactive` options and iframe-phone play/stop/reset protocol, `helpers.showMessage`, trait and species structure, the step order and `DEFAULT_RUN_LOOP_DELAY`.
- Other quirks present in both: `Environment.EVENTS.PLAY` does not exist (the toolbar listens for `Environment.EVENTS.PLAY`, i.e. `undefined`), so the toolbar's play/pause icons are kept in sync only by the click handlers. `basic-animal` `runFrom` uses `ExtMath.randomGaussian/3` (a function divided by 3, i.e. NaN), a latent 0.0.8 bug.

### 4. HOST COMMUNICATION AND STATE

### iframe-phone and postMessage

- populations.js (`ui/interactive` in both 0.0.8 and master, only when the global `iframePhone` exists): `phone = iframePhone.getIFrameEndpoint()`; listeners `'play'`, `'stop'`, `'reset'` (each calls the matching toolbar button click, with `ignoreEvent` to avoid echo); and Environment START, STOP and RESET events post `{type:'play'}`, `{type:'stop'}`, `{type:'reset'}` back to the parent unless the change originated from the host; then `phone.initialize()`.
- In 0.0.8 `window.onerror` is also hooked: it shows "There was an error in the model!" with the message, source and line in a message box.
- populations-models models (only the three dam pages): after preload they call `phone = iframePhone.getIFrameEndpoint(); phone.initialize()` AGAIN, then log with `phone.post 'log', {action, data}`:
  - dam-plants-rabbits: `data.model = "Dam Model Rabbits-Plants"`. Actions: 'Model Start', 'Model Reset', 'Model Stop' (from Environment START/RESET/STOP), 'Build Dam', 'Add Plants' (`.button:nth-child(3)` click), 'Add Rabbits' (`:nth-child(4)`), 'Use Magnifying Glass' (`:nth-child(5)`), 'Remove Highlight', and 'Add Highlight' with `{organisms: "Small Rabbits" | "Medium Rabbits" | "Big Rabbits"}`.
  - dam-plants-rabbits-reverse: initializes the phone twice and registers two sets of listeners, so every Start/Stop/Reset is logged twice. The first set uses `metadata = {model: "Dam Plants-Rabbits Reverse"}` and actions 'Model Start', 'Model Reset', 'Model Stop', 'Remove Dam'; the second uses `data.model = "Dam Model Rabbits-Plants Reverse"` and adds 'Use Magnifying Glass' (`.button:nth-child(3)`), 'Remove Highlight', 'Add Highlight'.
  - dam-plants: `data.model = "Dam Model Plants"`; actions include 'Build Dam', 'Add Plants', 'Use Magnifying Glass', 'Remove Highlight', 'Add Highlight' with organisms "Small Plants", "Medium Plants" or "Big Plants".
  - Each logs also to the console with `%c Logging:` styling.
- The host harness side (`I/index.jade`, `I/sepa.jade`): `new iframePhone.ParentEndpoint(iframe)`; `phone.post({type: 'play'|'stop'|'reset'})`; sepa also adds empty listeners for 'log', 'play', 'stop' and 'reset'.
- iframe-phone protocol: a "hello" handshake. The iframe endpoint posts hello every 200 ms until acknowledged (timeout 60 s), messages are JSON `{type, content}` via `postMessage`, and the parent targets the iframe origin ('*' for file://).
- Shutterbug: if `Shutterbug` is defined (it is bundled in vendor.js), `Interactive` creates `window.shutterbug = new Shutterbug("body")` and repaints on `shutterbug-saycheese`. Nothing in ER pages posts HTML fragments by itself.
- No localStorage, cookies, `fetch`, XHR or network logging in either repo apart from the above.

### Events (Environment.EVENTS.*; dispatched as DOM CustomEvents on `document`; `Events.addEventListener(type, cb)`; `evt.detail` carries the data)

- START "environment-start" (env.start(), detail `{}`); STOP "environment-stop" (env.stop()); STEP "environment-step" (end of every step, after rules, agent steps, resource replenishment and removal of dead agents); RESET "environment-reset" (env.reset(): stops, removes all agents, `date = 0`, then dispatches; the toolbar reset button also resets the add buttons and the UI state first).
- AGENT_ADDED "agent-added" (`{agent}`; also fires on drops by the carry tool and on offspring); AGENT_EATEN "agent-eaten" (`{predator, prey}`; used by hawk-controllable); SEASON_CHANGED "season-changed" (`{season}`); USER_REMOVED_AGENTS "user-removed-agents" (`{species}`, from the remove buttons; used by the super-models).

### Run loop and state a host can read

- `Environment.start()` runs `setTimeout`-chained steps with `_runLoopDelay` (initially `DEFAULT_RUN_LOOP_DELAY` = 54.5 ms); `setSpeed(0..100)`: `fps = -1/((speed-141)/4000) - 27.3`, `delay = 1000/fps` (speed 50 gives about 60 ms; 0 about 934 ms; 100 about 14 ms). The slider's initial position (50) does not call `setSpeed`, so the default stays 54.5 ms until the slider is moved.
- `step()` order: `date++` (and season/winter overlay), apply every rule to every agent, then for each agent `_consumeResources()` and `step()`, `_replenishResources()` (cell `food` +3 per step up to 100), `removeDeadAgents()`, then the STEP event.
- Reset semantics: removes every agent and sets `date = 0`, but does NOT clear env cell properties, rules, barriers, seasons or species defs. Models re-seed their own state on the RESET event (re-adding rabbits, resetting counters, `@env.setBackground(...)`); species-def mutations such as `CAN_SEED = false` and `CHANCE_OF_MUTATION` persist for the page's life. Some models carry state across reset deliberately (mountain model's `extinctionCount` and `successful`).
- Global read access: `window.model` is set by each model file with `@env`, `@interactive`, `@plantSpecies`, `@rabbitSpecies`, `@hawkSpecies`, `@foxSpecies` where defined, plus `chartData`, `outputGraph` and model-specific counters. `model.env.agents` is the live agent array; each agent has `get(prop)`, `getAllProperties()`, `getLocation()`, `species`, `isDead`. `env.date`, `env.season`, `env.carriedAgent`, `env._isRunning`, `env.cells[col][row]` hold the state. Everything is plain JS objects in memory; there is no serialization.

### EVERY source of randomness (no seeding facility exists)

- populations.js 0.0.8 as bundled in `PM/vendor.js` (app section, 15 literal `Math.random()` call sites):
  - `helpers` (8): Array shuffle (line 274), `randomElement` (284), `ExtMath.randomInt` (290), `randomFloat` (297), `randomValue` (301), `randomGaussianIrwinHall` (317), and two in `randomGaussianJava` (337, 338).
  - `models/agent` (3): mutation chance per trait (734), offspring angle (751), survival check (782).
  - `basic-animal` (1): mate-seeking wander speed (989).
  - `basic-plant` (3): flowering (1427), fall seeding (1433), seeding (1437).
  - It also calls the helper wrappers at: offspring count (691), offspring distance (750), animal direction (911), wander speed and direction via `randomGaussian` (997, 999), nearest-prey tie-break (1170), the `chance of being seen` camouflage check (1285), FastPlant reproduction and survival (1503, 1513), `randomLocation` (1711-1717) and `Trait.getRandomValue` (2476, 2478). In the 0.0.8 coffee source the same calls total 38 matches of the string "Math.random" (including the `ExtMath.random*` names).
- populations.js master: the same structure (16 occurrences in `src/helpers.js`, 4 in trait, 2 in environment, 2 in fast-plant, 8 in basic-animal, 3 in basic-plant, 5 in agent). Counted by occurrences of the string, which includes the helper names.
- populations-models: 6 literal `Math.random()` sites: `super-model-no-foxes.coffee:272` (grass respawn), `dam-plants.coffee:224`, `dam-plants-rabbits.coffee:263`, `dam-plants-rabbits-reverse.coffee:279` (each `if Math.random() < 0.1` calling the no-op `_makeLandFertile`), `hawk-controllable.coffee:114` (rabbit top-up, 0.4) and `:127` (grass top-up count). Plus `ExtMath` calls: `three-sunlight.coffee:126-127` (child placement) and `hawk-controllable.coffee:171` (`ExtMath.flip()` for catching white rabbits). Species and environment files contain none.
- Indirect: every `createAgent()` call uses `Trait.getRandomValue()` for traits without a default (random size, roots, color, sex via flip, direction), and the add buttons place agents with `environment.randomLocation()`.
- No seeding facility, no PRNG object, and nothing replaces `Math.random`; determinism would have to be added by stubbing `Math.random` before vendor.js loads.
- Time sources: sim time is step-based, but wall-clock enters via `setTimeout` step scheduling, `setTimeout` in hawk-controllable (200 ms wings and 1000 ms "+1" timers), and `window.performance.now()` for the grass-variation timer.

### External hosts loaded at runtime

| Host | Where (file:line) | What |
|---|---|---|
| https://www.google.com/jsapi | `I/includes/shared-js.jade:2` (every model page; `google.load("visualization","1",{packages:["corechart"]})` on line 3 loads the corechart bundle from gstatic/google dynamically) | Google Charts loader. It is NOT redistributable or usable offline. Used by every Google-chart page (list in the graphs table). The LabGrapher-only pages (3.1, 3.2, 3.4, 4.6, 4.7) still load it because `shared-js` is included on every page. |
| //netdna.bootstrapcdn.com/font-awesome/4.0.3/css/font-awesome.css | `I/includes/shared-css.jade:3` (every model page) | Font Awesome 4.0.3 (webfonts fetched from the same host). Needed for the info popup close icon, the arrow keypad, and LabGrapher's FontAwesome hack. |
| //cdnjs.cloudflare.com/ajax/libs/d3/3.4.2/d3.min.js | `I/includes/shared-graph.jade:1` (pages 3.1, 3.2, 3.3, 3.4, 4.6, 4.7, hawk-rabbit-brown) | d3 3.4.2 for LabGrapher. |
| https://models-resources.concord.org/sepa-models/lifespan.html and lifespan-time.html | `I/sepa.jade:10-11` | External iframe sources on the sepa page. |
| https://github.com/concord-consortium/populations.js | `I/index.jade:224`, `I/sepa.jade:200` | A link only. |

- Fonts: 'Lato', georgia, times in `index.jade:112` and `sepa.jade:85` as CSS font-family fallbacks only (no `@font-face`, no web-font fetch). The compiled CSS has no external `url(...)`; every `url(...)` is a `data:` URI.
- `vendor.js` contains many http(s) URLs but only in comments and the pixi console banner; no runtime fetches to any host. The 2018 gh-pages HTML has the same three CDN hosts (21 pages with jsapi, 23 with the font-awesome link, 7 with d3) plus the sepa links.

### 5. LICENCES

- `PM/readme.md` "License" section (lines 57-71), verbatim:
  "Populations-Models is Copyright 2014 (c) by the Concord Consortium and is distributed under any of the following licenses: - Simplified BSD (http://www.opensource.org/licenses/BSD-2-Clause), - MIT (http://www.opensource.org/licenses/MIT), or - Apache 2.0 (http://www.opensource.org/licenses/Apache-2.0). Populations.js is Copyright 2014 (c) by the Concord Consortium and is distributed under any of the following licenses: [the same three]."
- `PM` has no LICENSE file, and `package.json`/`bower.json` have no license field.
- `PJ/readme.md` lines 85-92 has the same tri-licence text for populations.js. `PJ/LICENSE` is the MIT licence, "Copyright (c) 2018 Concord Consortium" (standard MIT text); `PJ/package.json` has no license field.
- Images: no licence, copyright or attribution file or note covers the rabbit, hawk, fox, plant, flower, seed-pack, environment or dam drawings. The only credit anywhere is inside `agents/grass/tallgrass.png`'s PNG metadata: Author "netalloy", Title "grass", Source https://openclipart.org/detail/84037/grass-by-netalloy, Copyright "CC0 Public Domain Dedication http://creativecommons.org/publicdomain/zero/1.0/". Whether the readme's licence statement is meant to cover the other images is not determined (it says "Populations-Models is Copyright 2014 by the Concord Consortium", which would presumably include them). Authorship of the artwork is not determined.
- Third-party libraries inside `vendor.js`:
  - jQuery 1.11.0 (lines 116-125): "Copyright 2005, 2014 jQuery Foundation, Inc. and other contributors. Released under the MIT license http://jquery.org/license" (Date 2014-01-13); the second block at 710-716 is Sizzle (2013 jQuery Foundation, MIT).
  - pixi.js v2.2.9 (line 13962-13970): "Copyright (c) 2012-2014, Mat Groves ... pixi.js is licensed under the MIT License." Inside pixi: Ivan Kuckir "Released under MIT licence" (line 19770), Polyk (MIT), a "Spine Runtimes Software License Version 2.1, Copyright (c) 2013, Esoteric Software" block (line 27957; a restrictive licence that requires a Spine licence for use of the Spine runtimes; the Spine classes are part of pixi's bundle but are unused by ER), Ryan Juckett (permission-based, line 28223), `@copyright Mat Groves, Rovanion Luckey` (27295).
  - classList.js: "License: Dedicated to the public domain" (line 10459).
  - iframe-phone, LabGrapher and Shutterbug: no licence banner in the bundled text (iframe-phone, lab-grapher and shutterbug are Concord Consortium projects, licence not stated in the bundle; not determined).
  - screenfull v3.3.2 (inline in `I/includes/resize.jade`): "(c) Sindre Sorhus; MIT License".
  - PPSlider (jQuery plugin in `ui/ppslider`) and the populations.js app code: Concord Consortium (see above).
  - Loaded from CDNs, not redistributed: d3 3.4.2 (BSD-3-clause; not stated in this repo), Font Awesome 4.0.3 (fonts under SIL OFL, CSS under MIT; not stated in this repo), Google Charts loader (not redistributable; Google's terms apply; `google.load` fetches code at runtime).
- So an offline copy needs replacements for Google Charts (all the ColumnChart pages) and local copies of d3 and font-awesome.

### 6. BUILD ATTEMPT

Verdict: the 2018 gh-pages tree is already a working, self-contained static site apart from CDN hosts. Master compiles with just CoffeeScript and Jade; Brunch, bower and yarn are not needed (and were not attempted, section 6c).

### (a) gh-pages tree

`git archive origin/gh-pages | tar -x` gives 27 HTML pages, `css/vendor.css`, `js/vendor.js` (with the 2018 app code and a jade runtime), `models/` (20 JS files), `species/` (9), `environments/` (10), `includes/` (7 leftover fragments), `images/` and `index.html`. I resolved every local `src`/`href` in every page and every image path in the compiled JS: nothing is missing. The only unresolvable paths are `index.html`/`sepa.html` (`+model+`, a string inside inline JS) and `mhe.html` (the absolute `/hawk-rabbit-*.html`). External requests are the three CDNs above plus the two sepa links. It lacks 7 master models (field-one-plant-one-sunlight, grass-variation, grass-rabbits-variation, super-model-no-foxes, plus species `fast-plants-roots-clumping` and env `desert`) and the 3 new pages.

### (b) Compiling master

Method (scratch only; recorded in `/private/tmp/claude-502/s/396398912716/scratchpad/er-build/tools/build-jade.js`):
- `npm install coffee-script@1.7.1 jade@1.11.0` into `er-build/tools` (npm registry only).
- `coffee --compile --output ../out interactives/` (the same command as `config.coffee`'s afterBrunch hook). Result: 0 errors, 45 JS files (24 models, 10 species, 11 environments), all pass `node --check`.
- `node tools/build-jade.js src/interactives out`: 27 of 27 jade files compile (`jade 1.11.0`, pretty). The `+script(src=...)` and `+stylesheet` mixins in `includes/_helpers.jade` write the string `DIGEST(path)` into the attribute (digest-brunch rewrites that in a production build). I replaced `DIGEST(x)` with `x` with a regex. No other digest handling is needed. `include includes/...` works with relative paths.
- Assets: `cp -R interactives/assets/. out/` (so `assets/images/x` becomes `images/x`, the same as brunch's `conventions.assets`), `PM/vendor.js` to `out/js/vendor.js` (it parses with `node --check`), and `css/vendor.css` copied from the gh-pages tree because master does not contain it (it is produced by bower from populations.js 0.0.8's `public/css/app.css`).
- Static checks: every `require('...')` in the compiled models, species and environments resolves to a module registered in vendor.js or in a species or env file (33 distinct names, 0 unresolved). All local `src`/`href` in the 27 built pages resolve (apart from the same `+model+` and `/hawk-rabbit-*` strings). `PM/vendor.js` provides `require`: its first block (lines 1-115) defines the global `require`, `require.register` and `require.define` (Brunch loader), and the second block (line 34521 on) registers the populations.js app modules.
- Only `dam-plants.html`'s CSS `url(assets/images/ui/fullscreen.svg)` would be a broken reference, as noted above.
- Compiler-version note: the 2018 deploy was compiled with CoffeeScript 1.6.3 (header comment). My 1.7.1 output differs textually from it (1.7 wraps closures as `(function(_this){...})(this)`). Compiling again with `coffee-script@1.6.3` (`er-build/out163`, JS only) gives output that is equal to the gh-pages file after whitespace normalisation for every model, species and environment file except the 10 below.

Models and files whose compiled JS differs from gh-pages (with 1.6.3, so real source changes only), 10 files:
- `models/dam-plants-rabbits`, `dam-plants-rabbits-reverse`, `dam-plants`: master adds `toolButtons: [INFO_TOOL]` (rabbits and reverse), a "Use Magnifying Glass" log entry, and in reverse the water indicator "0%" instead of "9%".
- `models/field-one-plant-variation`: chart loops `0..10` and `0..9` instead of `0..9` and `0..8`.
- `models/field-water-one-plant-variation` (66 lines) and `models/five-water-three-plants` (57 lines): the Google chart, the `resize` layout and (five-water) the CARRY tool and dialogs were added (the 2018 versions had no chart).
- `models/hawk-controllable`: 250 plants and 28+28 rabbits (2018: 200 and 25), consumption rate 8 (2018: 10), fear bonus 20 (2018: -1000), graph xmax 20 (2018: 30), and grass and rabbit top-ups on each step.
- `species/fast-plants-roots`: plant scale 0.5 (2018: 0.35).
- `species/hawks`: adds MATURITY_AGE 15 and MAX_AGE 10000.
- `species/white-brown-rabbits`: MATURITY_AGE 20 (2018: 9).

Identical to gh-pages (the other 21 files with matching names): the 1.1-sibling models (five-sunlight-three-plants, field-three-plants-breed-true, mountain-sunlight-variation, three-sunlight, rabbit-controllable, rabbit-controllable-multi, hawk-rabbit-brown/snow/evolution/experiments, super-model-foxes-open, and so on) and 10 of 11 envs (all but desert) and species. Note that with 1.7.1 many more files differ textually (21 models) only because of the compiler's closure codegen.

### (c) Real build

Not attempted: `npm install`, `bower install` and `brunch build` were not run because (a) and (b) answered the question. Observations that bear on it: bower would fetch `pixi.js v2.2.9` and `populations.js 0.0.8` from GitHub and fetch `lab-grapher`, `iframe-phone`, `shutterbug` and `classList` from `raw.githubusercontent.com`/`git://github.com` (several of those URLs are old and may be dead, which is presumably why `vendor.js` was committed). `yarn.lock` and `package-lock.json` pin brunch 2.10.10, which targets Node 6-era; likely problems on Node 24 are not determined.

### Results and where to look

- Built site: `/private/tmp/claude-502/s/396398912716/scratchpad/er-build/out/` (27 HTML pages; `js/vendor.js`; `css/vendor.css`; `models`, `species`, `environments`, `images`). It is the layout the pages expect (relative URLs), ready to serve statically. It was never opened in a browser, and every page still needs the Google, Font Awesome and d3 hosts.
- 2018 deploy: `.../er-build/ghpages/`. CoffeeScript 1.6.3 output: `.../er-build/out163/`.
- Other files: PM/vendor.js, PM/config.coffee, PM/readme.md, PM/bower.json, I/includes/*.jade, I/index.jade; PJ/src/** and PJ/webpack.config.js; the 0.0.8 sources I extracted to `/private/tmp/claude-502/s/396398912716/scratchpad/pop008/` and master's `src` to `.../popmaster/`.

Unknowns and cautions for the plan:
- No code was executed in a browser, so rendering correctness, Google Charts behaviour and LabGrapher behaviour are unverified.
- Authorship and licences of the artwork other than `tallgrass.png`, and the licences of iframe-phone, lab-grapher and shutterbug in the bundle, are not determined.
- The mapping of dam-year versus dam-rv-year images to the model narrative (which direction the water changes) was not visually checked.
- One text I quoted is truncated by 220-char cuts in my reading for a few long strings only where I marked them; the five messages quoted in full are copied from source lines (three-sunlight.coffee:217-218, mountain-sunlight-variation.coffee:174, 179).
