---
title: Evolution Readiness simulations — brought in by the wildfire and flood pattern, with redrawn graphics
type: feat
status: DRAFT for the owner (planning only; nothing built)
date: 2026-12-09
---

# Plan 022 — the Evolution Readiness simulations

**Goal, in one sentence:** every Evolution Readiness simulation (24 incarnations of one agent-based
model: plants and light, plants and water, rabbits, hawks, foxes, a dam) loads in a Hazbot page by key
and page from a pinned upstream entry, is recorded and readable through the same adapter, contracts
tables and fixtures wildfire and flood use, and is drawn with new organisms, environments, graphs and
controls in the Connected Bio style.

- Written 2026-12-09 by a planning agent (Claude Fable 5.2) on branch `evolution-readiness`, worktree
  `/Users/chaddorsey/.hazbot-worktrees/evo`, cut from `main` at `30e055d`. Docs only: no product code,
  no browser run.
- **This plan governs.** Where `docs/GOAL-EVOLUTION-READINESS.md` and this plan differ, this plan wins.
- Evidence for every claim below is in `docs/completion/022-PLANNING.md` (sources, commits, what was
  read, what was run, what was not determined). Claims about upstream code were **read, and compiled
  in Node, but never run in a browser**; section 12 lists what that leaves unverified.
- The owner's questions, each with a recommended answer the build proceeds on, are in section 11.

## The owner's words this plan answers (verbatim)

> create an updated version (likely a fork) of the simulations from the Evolution Readiness curriculum.
> Our ultimate goal will be to integrate these activities into the framework we've developed here in the
> same way we have done with flood and wildfire, but we will likely have a parallel session work on the
> activity parsing and overall integration. Your side will be to bring the simulation and associated
> visualizations into the overall folder following the patterns we've used for flood and wildfire and to
> update the graphics for the simulation's elements, including its rabbits and hawks and other
> animations, and the graphs, buttons, etc. You can use the graphical styles from the ConnectedBio
> simulation elements and graphs as a launching point for this work. Retain the overall simulation and
> its various incarnations, but interpret and integrate them as needed in a manner following the wildfire
> and flood patterns so we can bring them into the overall framework and API successfully.

And, 2026-12-09, through the coordinator:

> We want to do this following the patterns we've used for wildfire and flood, rather than get tied up
> in language of forks, etc.

So this plan uses only the repo's own terms: a pinned entry in `upstream.lock.json`, `upstream:sync`,
our `patches/<key>/`, `build:sim` into `apps/activity/public/sim/<key>/`, contracts tables, an adapter,
fixtures, specs. Where the source cannot follow the pattern as it stands, section 3 names the nearest
equivalent inside the pattern and decides it, with the reason.

## Start here (reading order for an agent with no history)

1. This file, in full. Section 3 is what is decided, section 4 what is rejected, section 8 the units.
2. `docs/completion/022-PLANNING.md` — the evidence: sources, the 24 incarnations with their controls,
   graphs and messages, the image inventory, licences, the compile result.
3. `docs/sims/README.md` (the layout rule) and `patches/README.md` (how patches are made and named).
4. The nearest precedent, the Lab water model (old CoffeeScript, no build, "our shell"):
   `docs/completion/016-L0.md`, `016-L1.md`, `docs/sims/lab/INVENTORY.md`,
   `apps/activity/src/sims/lab/` (especially `shell/`), `packages/contracts/src/sims/lab.ts`,
   `packages/sim-host/src/sims/lab/`.
5. The Connected Bio precedent (minimum adapter, a log patch): `docs/completion/S11.md`, `S12.md`,
   `M3b.md`, `apps/activity/src/sims/connected-bio-spaces/`.
6. Plan 019 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`), section 3.2
   "Checklist for an N-th simulation" and "Gates (every unit)".
7. `packages/contracts/src/sim.ts` (`SimAdapter`, rule K7: an optional member is absent, never stubbed)
   and `tools/e2e/README.md` (browser rules; section 9 here restates them).
8. Before starting any unit: the completion notes already written, `docs/completion/022-ER*.md`, and
   the ticks in section 8. Progress is read from disk, never from memory.

## 1. What the Evolution Readiness simulations are (measured 2026-12-09)

| What | Value |
|---|---|
| Models | `https://github.com/concord-consortium/populations-models.git`, `master` at `867018e52db0fbb886c4e8dc91b96006390d94c6` (2020-10-01). 28 commits. Readme: "Copyright 2014 (c) by the Concord Consortium ... distributed under any of ... Simplified BSD, MIT, or Apache 2.0". No LICENSE file |
| Library | `populations.js`, an agent-based population simulator whose readme says it "originally evolved from the Evolution Readiness project". The models run on release 0.0.8 (2015) with three hand patches from 2020, committed built as `vendor.js` at the models repository's root (1,096,523 bytes), together with jQuery 1.11.0, iframe-phone, LabGrapher, pixi.js v2.2.9 and Shutterbug |
| Library source, for reference | `https://github.com/concord-consortium/populations.js.git`, `master` at `604c76a026d185f57f4151dce77db85dc4061508` (package version 0.1.13, MIT LICENSE file). Connected Bio uses 0.1.13. **The models cannot run on it unmodified** (module names, a global `ExtMath`, a broken export; `022-PLANNING.md` section 4) |
| Source form | CoffeeScript 1.x models, species and environments (`interactives/{models,species,environments}/*.coffee`); one Jade page per incarnation (`interactives/*.jade`); images in `interactives/assets/images/` (131 files, 8.8 MB) |
| Upstream build | Brunch 2.10.10 + Bower. **Not needed and not used:** `coffee --compile` alone turns the whole tree into 45 JavaScript files with 0 errors (coffee-script 1.7.1, Node v24.17.0); every `require` in them resolves to `vendor.js` or a sibling file |
| Published build | branch `gh-pages` at `706e1eb8594d68e1750519fbd0562a656f3675d8`: a 2018 deploy, 20 models. Older than `master` (4 models missing, 10 files changed since). Used here only as the source of the original stylesheet `css/vendor.css`, which `master` does not hold |
| Rendering | pixi `CanvasRenderer` on one `<canvas>` in `#environment`. An agent is one sprite per image layer; a species' `imageRules` pick the image by the agent's traits. **No upstream agent is animated, flipped or rotated**, though the bundled library supports sprite-sheet animations (`image.animations`, `vendor.js` line 36924) and flipping (`imageProperties.initialFlipDirection`) |
| Graphs | Google Charts `ColumnChart` (13 pages; loaded from `www.google.com/jsapi`, not redistributable, not usable offline) and LabGrapher line graphs (7 pages; needs d3 3.4.2 from a CDN) |
| Hosts a page contacts | `www.google.com` (every page), `netdna.bootstrapcdn.com` (Font Awesome, every page), `cdnjs.cloudflare.com` (d3). The repo's network guard refuses all three |
| Talking to a host | iframe-phone: the library answers `play`, `stop`, `reset` and posts the same three back. Only the three dam pages post `log` events. Nothing else is logged |
| Randomness | `Math.random` throughout (15 literal call sites in the bundled library, 6 in the models, plus `ExtMath` helpers). No seed |
| State | In memory only: `window.model`, `model.env.agents`, `env.date`, `env.season`. No serialisation |
| Curriculum | The activity sequence that embeds these pages was **not found anywhere this work may read** (section 12). The models' own index numbers them 1.1 to 4.7 |

### 1.1 The 24 incarnations (ids are the upstream page names; this is the list every unit means)

| # | Id | Upstream label | Organisms | Environment | Graph |
|---|---|---|---|---|---|
| 1 | `five-sunlight-one-plant` | 1.1 Flowerpots with one plant (sunlight) | varied plants | sunlight-flowerboxes | none |
| 2 | `five-sunlight-three-plants` | 1.2 Flowerpots with three plants (sunlight) | varied plants | sunlight-flowerboxes | none |
| 3 | `five-sunlight-three-plants-graph` | 1.3 Flowerpots with graph (sunlight) | varied plants | sunlight-flowerboxes | bars |
| 4 | `five-water-three-plants` | 1.4 Flowerpots with three plants (water) | varied plants | water-flowerboxes | bars |
| 5 | `field-three-plants-breed-true` | 2.1 Field, three plants, breed true | varied plants | sunlight-field | bars |
| 6 | `three-sunlight` | 2.2 Three flowerpots | varied plants | sunlight-3-flowerboxes | none |
| 7 | `field-one-plant-one-sunlight` | 2.25 Field, one sunlight with variation | varied plants | sunlight-mountain | none |
| 8 | `field-one-plant-variation` | 2.3 Field, one plant with variation (sunlight) | varied plants | sunlight-field | bars |
| 9 | `field-water-one-plant-variation` | 2.4 Field, one plant with variation (water) | varied plants | water-field | bars |
| 10 | `rabbit-controllable` | 3.1 Single rabbit (controllable) | grass, white rabbit | grass-field | line |
| 11 | `rabbit-controllable-multi` | 3.2 Rabbit population (controllable) | grass, white rabbits | grass-field | line |
| 12 | `hawk-controllable` | 3.3 Hawk and rabbits (controllable) | grass, white and brown rabbits, hawk, "+1" | snow | line |
| 13 | `hawk-rabbit-evolution` | 3.4 Hawks and rabbits in changing environment | grass, white and brown rabbits, hawks | snow (melting, 10 backgrounds) | line |
| 14 | `mountain-sunlight-variation` | 4.1 Plant variation with mountains | varied plants | sunlight-mountain (5 heights) | bars, hidden until asked |
| 15 | `mountain-sunlight-variation-chart` | 4.1 ... (with chart) | same model file as 14 | sunlight-mountain | bars |
| 16 | `grass-variation` | 4.2 Variation in grass | grass (3 root sizes) | desert | bars |
| 17 | `grass-rabbits-variation` | 4.3 Variation in rabbits and grass | grass, rabbits (3 sizes) | desert | none |
| 18 | `dam-plants-rabbits` | 4.4 Dam model | grass, rabbits (3 sizes) | dam (11 backgrounds) | 2 bars |
| 19 | `dam-plants-rabbits-reverse` | 4.5 Dam model (reverse) | grass, rabbits (3 sizes) | dam (11 backgrounds) | 2 bars |
| 20 | `super-model-foxes-open` | 4.6 Open model: grass, rabbits, hawks and foxes | grass, rabbits, hawks, foxes | open | line |
| 21 | `super-model-no-foxes` | 4.7 Open model: grass, rabbits, hawks | grass, rabbits, hawks | open | line |
| 22 | `dam-plants` | not in the upstream index | grass | dam | 2 bars |
| 23 | `hawk-rabbit-snow` | not in the upstream index | white and brown rabbits, hawks | snow | bars |
| 24 | `hawk-rabbit-brown` | not in the upstream index | white rabbits, hawks | snow (brown) | bars (**hard-coded values upstream**) |

23 model files (14 and 15 share one), 10 species files, 11 environment files. Controls, messages (quoted
in full), traits and chart options per incarnation: `022-PLANNING.md` section 3. **Not incarnations, not
built:** `index`, `sepa` and `mhe` (wrapper pages; `sepa` embeds two Concord-hosted pages),
`models/hawk-rabbit-experiments.coffee` (no page loads it), branch `rabbits-genome` (a 2018 experiment
on a later library release).

## 2. The pattern, step by step (what "the way flood and wildfire are done" means here)

Sources: `docs/sims/README.md`, `patches/README.md`, `scripts/upstream-sync.mjs`,
`scripts/build-sim.mjs`, `packages/contracts/src/sim.ts`, plan 019 section 3.2, completion notes `S3`,
`S9`, `S11`, `S12`, `016-L0`, `016-L1`.

| Step | What | Where | For Evolution Readiness (key `evolution-readiness`) |
|---|---|---|---|
| P1 | Pin | `upstream.lock.json`: `{url, commit}`; `npm run upstream:sync -- <key>` clones anonymously into git-ignored `upstream/<key>/`, sets every push URL to `DISABLED-no-push`, checks out the pin, applies `patches/<key>/*.patch` with `git am` under a fixed identity (two syncs give one sha) | ER0 |
| P2 | Inventory | `docs/sims/<key>/INVENTORY.md` (what upstream built, licences, events, state, randomness, seams) | ER0 |
| P3 | Patches | `patches/<key>/NNNN-*.patch`, each **named in the governing plan before it is written**; listed in `patches/README.md` with the patched HEAD sha | Section 3, K6; ER2, ER6, ER7 |
| P4 | Build | `npm run build:sim -- <key>` writes git-ignored `apps/activity/public/sim/<key>/`; per-key options in `BUILD_OPTIONS` of `scripts/build-sim.mjs`. The page is always `/sim/<key>/index.html?<query>` (`apps/activity/src/sim-frame.ts`, `simUrl`) | ER0, ER1 |
| P5 | Contracts tables | `packages/contracts/src/sims/<key>.ts`: key, page ids, page type, anchors, region names, graph series, events, student acts; exported from `packages/contracts/src/index.ts`; anchors, regions and series added to the unions in `packages/contracts/src/actions.ts` | ER2, ER4 |
| P6 | Adapter | `apps/activity/src/sims/<key>/{adapter.ts,pages.json,layout.ts,scripts.ts,adapter.test.ts}`, registered in `apps/activity/src/sims/index.ts`. Optional members absent until built (K7) | ER2, then ER3, ER4 |
| P7 | Event stream | The simulation says `hello` and posts `log {action, data}` over iframe-phone; the LARA host (`packages/sim-host/src/lara/host.ts`) turns each into a `student-event` entry, `actor:"student"` | ER2 |
| P8 | Readers in the frame | `packages/sim-host/src/sims/<key>/` (regions, graph, state, run hook), reached only through `packages/sim-host/src/bridge/reach-in.ts` | ER3, ER4 |
| P9 | Fixtures | `fixtures/<key>/log-stream-<page>.jsonl`, captured by the boots spec through our own page, replayed by the adapter's unit tests | ER2, ER3 |
| P10 | Specs | `apps/activity/e2e/<prefix>-boots.spec.ts`, `-actions.spec.ts`; wildfire also has `upstream-contract.spec.ts`, "the tripwire for a moved upstream pin" | ER1 (`er-contract`), ER2 to ER4 |
| P11 | Tests that pin the key list | `apps/activity/src/sims/registry.test.ts` lines 25–26, `apps/activity/src/sim-frame.test.ts` lines 89, 100, 101, `apps/activity/src/sims/flooding-model/adapter.test.ts` line 105, `apps/activity/src/curricula/capabilities.test.ts` (`KEYS` and the per-key tables), `apps/activity/src/evidence/sign-pick.test.ts` line 117, `apps/activity/src/evidence/stance-uncited.test.ts` (counts every `fixtures/**/*.jsonl`: 32 today), `scripts/build-sim.test.mjs`, `scripts/upstream-sync.test.mjs`, `scripts/index.js` (a new `scripts/*.test.mjs` runs only if named there) | **Named edits**, allowed in ER0 and ER2 only (section 8) |
| P12 | Docs | A dated section appended to `docs/sims/README.md`; a section in `patches/README.md` | ER9 |

## 3. Decided (K-numbered; each with its reason)

**K1. Key `evolution-readiness`; the lock entry names the models repository.** As `lab` names
`agentscript-models`. A second entry, `populations-js`, pins the library source as a reference only
(added to `NOT_A_SIMULATION` in `scripts/build-sim.mjs`, as `lab-framework` is).

**K2. One key, 24 pages.** The pattern has one key per upstream repository and one page id per embed
(flood: 9 pages of one model by URL parameters). Here the 24 incarnations are 24 pages of one key: page
id = incarnation id, `params: {model: <id>}`, query `model=<id>`. Reason: one library, one set of
species and art, one adapter; 24 keys would repeat every table 24 times.

**K3. The pin is `master` (`867018e`), not the 2018 published build.** `master` holds four incarnations
and ten changed files the 2018 build lacks.

**K4. No Brunch, no Bower, no Jade: `build:sim` compiles and copies.** New build option `compileCopy` in
`scripts/build-sim.mjs`: (a) compile the 44 CoffeeScript files the 24 incarnations load (23 models, 10
species, 11 environments) with coffee-script **1.7.1**, the line the upstream `package.json` names; (b)
copy `vendor.js` byte for byte to `js/vendor.js`; (c) copy our shell, our art. The compiler lives in a
tool package of its own, `tools/populations-build/` (its own `package.json` and lock; `tools/` is not an
npm workspace), so the root lockfile, which other sessions share, does not change. Reason: the upstream
toolchain is from 2015 and fetches from dead URLs; the compile alone reproduces it (measured).

**K5. Our shell is the page (the Lab precedent, one frame instead of two).**
`apps/activity/src/sims/evolution-readiness/shell/` is copied in as the bundle's `index.html`. It reads
`?model=<id>` and, **while the document is still parsing** (so each model's `window.onload` still
fires), writes that incarnation's markup and its script tags from the manifest
`apps/activity/src/sims/evolution-readiness/incarnations.json`. The manifest is derived from the
upstream Jade pages and checked against them by a Node test (script lists and DOM ids), so the Jade
pages stay the source of truth for what an incarnation loads. The shell owns: page chrome, the charts,
the event log, the seed, the state hook, the icons. Reason: anchors must be elements of the simulation
frame's own document (`reach-in.ts` `find`); the Lab note records that a second live frame halves the
frame rate; and the chrome is being redrawn anyway.

**K6. Patches, all named here (P3). No other patch may be written.**

| Patch | What | Unit |
|---|---|---|
| `0001-no-own-logging.patch` | Removes the `phone.post 'log'` calls and the second `iframePhone` initialisation from `interactives/models/dam-plants.coffee`, `dam-plants-rabbits.coffee`, `dam-plants-rabbits-reverse.coffee`. The shell logs every incarnation with one vocabulary (K8); upstream's reverse model logs each start twice | ER2 |
| `0002-redrawn-organisms.patch` | In `interactives/species/*.coffee` and the `imagePath`/`preload` lines of `interactives/models/*.coffee`: image paths, scale, anchor, position, `animations`, `imageProperties`. No trait, def or rule changes | ER6 |
| `0003-redrawn-environments.patch` | In `interactives/environments/*.coffee` and the `setBackground`/`preload` lines of the models: `imgPath`, `winterImgPath`, background paths. No grid, season, barrier or rule changes | ER7 |

`vendor.js` is **never patched**: what the shell needs from the library it wraps at load (K9, K10).

**K7. The charts are ours; the models are not edited for them.** The shell's `charts.js` draws SVG bar
and line charts and presents the two small interfaces the models call (measured by `grep`):
`google.load`, `google.setOnLoadCallback`, `google.visualization.DataTable` (`addColumn`, `addRows`,
`setValue`), `google.visualization.ColumnChart(el).draw(data, options)`; and `LabGrapher(selector,
options)` returning `{addSamples, reset}`. Reason: Google's loader cannot be shipped or run offline; one
chart module gives one style and one place to read a graph from (K11). Font Awesome and d3 are not
loaded; the icons are our SVG.

**K8. One event vocabulary, logged by the shell.** From the library's DOM events (`environment-start`,
`-stop`, `-reset`, `agent-added`, `user-removed-agents`, `agent-eaten`, `season-changed`) and the
student's presses, posted as `log {action, data}` through the iframe-phone endpoint the library already
opens:

`ModelLoaded {model, seed, build}` · `ModelStarted` · `ModelStopped {by: "student"|"model"}` ·
`ModelReset` · `OrganismsAdded {species, count, button}` · `OrganismsRemoved {species}` ·
`ToolSelected {tool: "info"|"carry"|"none"}` · `AgentInspected {species, properties}` ·
`AgentCarried {species, from, to}` · `ControlChanged {id, value}` · `MessageShown {text}` ·
`MessageClosed`

Nothing per step, per offspring or per pointer move is logged (Connected Bio's lesson: drop noise before
the page sees it). Births, deaths and silent top-ups by a model are state, read through K10.

**K9. Seeded draws without touching the library.** `?seed=<uint32>`; the shell picks one when absent
and logs it in `ModelLoaded`. Two mulberry32 generators as in `patches/lab/0002-seeded-draws.patch`:
`Math.random` draws from the model's while `Environment.prototype.step` runs and from the input
generator while a student's handler on the toolbar, the canvas or a control runs, and from the
browser's own otherwise. `window.hazbotRandom {seed, state(), restore(st)}`.

**K10. The state hook is the shell's.** `window.hazbotRun {format: "er-run/1", build, current(),
modelState(), digests()}`. `modelState()` is plain data: `{model, date, season, running, counts:
{<speciesName>: {total, by: {<trait>: {<value>: n}}}}, settings: {...}}`, the traits being those that
pick an image (`color`, `size`, `roots`, `root size`, `has flowers`, health band). `digests()` gives a
sha-256 of `modelState()` at ticks 50 and 100. `build` is `"er/<pin sha, 7>+<patch count>+<shell
version>"`.

**K11. Capabilities built in this plan, and those left absent (K7 of `sim.ts`).**

| Framework need | Can the source supply it? | This plan |
|---|---|---|
| Load by key and page, handshake | Natively (iframe-phone `hello`) | ER2 |
| Event stream into the record | Only three pages log; the rest by the shell | ER2 (K8) |
| Anchors | By patchless shell markup: every control carries `data-testid` | ER2, ER4 |
| Run lifecycle, run data, run phase | From K8's events: a run opens at the first `ModelStarted` after a load or reset, pauses and resumes on stop and start, **completes** on `ModelStopped {by:"model"}` or `ModelReset`, is abandoned by a new session | ER3 |
| Seeded randomness | With the shell (K9) | ER3 |
| State for a facts fold | With the shell (K10). The fold itself is the parallel session's | ER3 |
| Graph read | With the shell's charts: `window.hazbotGraph.get()` | ER4 |
| Regions | With a 2D `project` (as Lab): flowerboxes, field halves, mountain sides, dam halves | ER4 |
| Graph control, highlight | Not built. No panel to open; no per-cell hook. Absent | — |
| View control (camera) | Not applicable (2D, fixed view). Absent | — |
| Saved runs, exact replay (`runCapture`, `runRecord`, `hazbotReplay`) | **Not in this plan.** The seed, the state hook and the digests are the base a later plan needs. Reason: three incarnations are driven by the pointer or the keyboard in real time, and a record format for 24 incarnations is a product decision | — |
| Predicates, engine, facts, curriculum, statements, tours, starter vocabulary | The parallel session's (section 6) | — |

**K12. The art is ours, redrawn, kept in the repo as source.** SVG sources and a generator; rendered
PNG sprites and JSON atlases committed beside them; the build copies them and **copies no upstream
image**. Section 7.

**K13. Upstream behaviour is retained as it is**, including what looks wrong: `hawk-rabbit-brown`'s
chart shows fixed numbers and its three radio buttons do nothing; a reset does not clear every state.
The student-facing message strings are retained verbatim (they are wording, the parallel session's).
Changing any of this is a bail-out, not a fix.

## 4. Rejected (so it is not re-proposed)

| Rejected | Why |
|---|---|
| Building with upstream's Brunch and Bower | Pins a 2015 toolchain; Bower fetches from `git://` and raw URLs that no longer serve; `vendor.js` was committed in 2020 for that reason. The compile alone gives the same files |
| Pinning the published 2018 build (`gh-pages`) as a static copy | Four incarnations missing, ten files stale, and it is not source |
| Porting the models to `populations.js` 0.1.13 (what Connected Bio uses) | Every model would change (`require` names, the `ExtMath` global), 0.1.13's own entry file exports a name it never imports, and "retain the simulation" would no longer be checkable against the pin |
| Rewriting the models in TypeScript | Same reason, more so |
| 24 lock entries or 24 keys | One repository, one library, shared species: K2 |
| A wrapper page with the model in an inner frame (upstream's own `index.jade`, Lab's two frames) | Anchors must be in the simulation frame's own document; a second frame halves the frame rate (Lab note) |
| Redirecting `index.html` to a per-incarnation page | The frame's URL would stop matching what the adapter made; specs assert the `src` |
| Keeping Google Charts or LabGrapher with local copies | Google's loader is not redistributable and fetches code at run time; LabGrapher needs d3 and Font Awesome and cannot be styled as one system with the bar charts |
| Patching `vendor.js` | A 1.1 MB built file; every need here is met by wrapping at load (K9, K10) |
| Replacing upstream image files in place, same names | Sizes and anchors differ and animation needs species changes; and "no old image is loaded" could not be tested by name |
| SVG files loaded as sprites directly | pixi 2.2.9's asset loader chooses by file extension and has no `svg` entry (read in `vendor.js`, not run) |
| Copying Connected Bio's image files | Not needed: it has no rabbit, fox or plant. Its tokens and icon style are the launching point; every drawing is new (question Q3) |
| Saved runs and replay in this plan | K11 |
| Fixing upstream's defects | K13 |
| Fetching the curriculum from a Concord host, or asking Concord | Requirement R1 |

## 5. Requirement R1 — fully independent development

No push, no remote, no deploy, no issue, pull request or comment, no `gh` against `concord-consortium`,
no request to any `concord.org` or `concordqa.org` host, by any tool or test. The only network use is
what `scripts/upstream-sync.mjs` already does (an anonymous read-only `git clone` of a public
repository, push URLs disabled), the npm registry for `tools/populations-build/`, and Google Fonts in
the browser (the network guard's own allowance). `node scripts/check-no-notify.mjs` is a gate of every
unit. The pages `sepa` and `mhe` name Concord hosts and are not built; no file under `apps/`,
`packages/`, `scripts/`, `fixtures/` or `assets/` may contain a Concord host name.

## 6. The line between this plan and the parallel session

**This plan:** the simulation, its visualisations and graphics, and the simulation-side tables the
pattern requires: lock entries, patches, build, shell, `packages/contracts/src/sims/evolution-readiness.ts`,
the adapter with `pages`, `layout`, `runLifecycle`, `runData`, `runPhase`, `graphRead`, `regions`,
`studentActs`; `packages/sim-host/src/sims/evolution-readiness/`; `fixtures/evolution-readiness/`;
`docs/sims/evolution-readiness/INVENTORY.md`; the `er-*` specs.

**The parallel session:** the curriculum's pages and sequence (`docs/sims/evolution-readiness/CURRICULUM.md`,
`inputs/`), `apps/activity/src/curricula/<id>/`, the adapter members `curriculum`, `facts`,
`starterVocabulary`, `scripts` (tours), `predicates`, `engine`; statements, claims, wording, pedagogy,
engine rules, reporting, defaults.

**Where they meet (the interface; frozen at ER2's commit, changed afterwards only by appending):**

1. The URL `/sim/evolution-readiness/index.html?model=<id>[&seed=<n>]`, `<id>` one of section 1.1.
2. `packages/contracts/src/sims/evolution-readiness.ts`: `ER_KEY`, `ER_INCARNATION_IDS`, `ErPage`,
   `ER_EVENTS`, `ER_STUDENT_ACTS`, `ER_ANCHORS`, `ER_REGION_NAMES`, `ER_GRAPH_SERIES`.
3. `apps/activity/src/sims/evolution-readiness/pages.json`: this plan writes one page per incarnation
   (id = incarnation id). The parallel session **adds** curriculum pages (`a<n>p<m>`) whose
   `params.model` names an incarnation; it does not remove the 24.
4. The event names and data of K8, with captured examples in `fixtures/evolution-readiness/`.
5. `window.hazbotRun.modelState()` (K10), read through `packages/sim-host/src/sims/evolution-readiness/read.ts`.

The parallel session should branch from `evolution-readiness` at or after ER2's commit, or work only in
its own folders until then.

## 7. The graphics plan

### 7.1 How upstream draws, and what that allows

One canvas; one sprite per image layer per agent; the first rule of a layer whose `useIf(agent)` holds
gives the image; sprite scale = image scale × the agent's size (plants grow to maturity). Layers may be
limited to contexts (`environment`, `info-tool`, `carry-tool`): a plant's roots show only in the info
popup and while carried. The library's `image.animations` takes a JSON atlas (frames named
`<animationName>-<i>`) and plays a named animation per movement (`stop`, `walk`) — the form Connected
Bio's mice use (`sandrat-*-sprite.json`: six 250×108 frames in a row). So **walk cycles and facing can
be added in the species files alone** (patch `0002`), with no library change.

### 7.2 The target style — Connected Bio as the launching point

Read from `upstream/connected-bio-spaces` (`src/components/vars.sass`, `colors.scss`,
`spaces/populations/populations-container.sass`, `two-up-display.sass`, `charts/chart.sass`,
`src/index.html`'s inline icon symbols); MIT, one licence for the whole repository.

- **Frame:** two white panels (3 px white border, radius 7 px) on a coloured ground; a 30 px header
  with a white title; the simulation left, the graph right; a toolbar band under the simulation.
- **Tokens** (`shell/tokens.css`, exactly these names): `--er-ground` `#d49600`, `--er-header`
  `#ebb93e`, `--er-panel` `#ffecc0`, `--er-panel-light` `#fff8e6`, `--er-button` `#ffecc0`,
  `--er-button-hover` `#ffd56d`, `--er-button-on` `#d49600`, `--er-icon` `#ebb93e`, `--er-label`
  `#6d4d00`, `--er-text` `#434e56`, `--er-chrome` `#dde2e5`, `--er-accent` `#0caadd`, `--er-white`
  `#ffffff`. (`--er-label` is Connected Bio's darkest amber, not its `#976B00` label colour, which
  gives 4.1:1 on `#ffecc0`; the darker one gives 6.6:1.)
- **Type:** Ubuntu 400/500/700 from Google Fonts (as Connected Bio; the guard serves it from a local
  cache), 11 to 14 px; chart text in the same family.
- **Buttons:** 52×50, radius 5 px, no border, an icon (44×28 box, flat single-colour glyph) over an
  11 px label; hover, pressed/on (white on `--er-button-on`), disabled (opacity .5). Every toolbar
  button gets a **word** under its icon, which upstream never had.
- **Organisms:** flat vector shapes with soft gradient shading, a dark outline, a grey ground shadow;
  side view for animals that walk, top view for the hawk; colour variants are recolours of one drawing.
- **Graphs:** white ground, `rgba(0,0,0,.1)` grid, 12 px axis titles, legend under the plot with
  29 px swatches, 2 px lines with 1 px points, flat bars. Series colours keep upstream's meaning
  (white rabbits grey, brown rabbits brown, grass green) but are chosen with the repo's `dataviz` skill
  so they separate on white.

### 7.3 Inventory — every visual element to redraw (the list ER5 to ER8 are measured against)

Art ids are the file stems under `assets/evolution-readiness/sprites/` (PNG, plus `.json` where
animated). **"Anim"** lists animation names; each has frames `<name>-0 … <name>-(n-1)`.

**A. Organisms (ER6) — 71 art ids**

| Art id(s) | Replaces upstream | Anim / states |
|---|---|---|
| `rabbit-white`, `rabbit-brown` | `rabbit2.png`, `smallbunny.png` (as the brown rabbit) | `stop` (1), `walk` (5) each |
| `rabbit-small`, `rabbit-medium`, `rabbit-big` | `smallbunny.png`, `medbunny.png`, `bigbunny.png` | `stop` (1), `walk` (5) each |
| `rabbit-small-glow`, `rabbit-medium-glow`, `rabbit-big-glow` | `*_glow.png` | static |
| `rabbit-fast`, `rabbit-selected` | `rabbit-fast.png`, `whiteBunny_red.png` | `stop` (1), `walk` (5) each |
| `bubble-food`, `bubble-fear`, `bubble-love` | the three thought bubbles | static |
| `hawk` | `hawk.png`, `hawk-small.png` | `soar` (4), `strike` (1) |
| `plus-one` | `hawkPlus1.png` | static |
| `fox` | `fox.png` | `stop` (1), `walk` (5) |
| `grass-small`, `grass-medium`, `grass-tall`, each also `-dry` and `-glow` (9) | `smallgrass*`, `medgrass*`, `tallgrass*` | static |
| `grass-clump-small`, `-medium`, `-tall`, and `-small-dry`, `-medium-dry` (5) | the `*-2*.png` grasses | static |
| `leaves-1 … leaves-10`, `leaves-wilted-1 … -10` (20) | `leaves*.png`, `leaves_wilted*.png` | static |
| `roots-1 … roots-10` (10) | `roots*.png` | static |
| `flower-1 … flower-10` (10) | `flower*.png` | static |
| `seed` | `seed.png` | static |

**B. Add-button pictures (ER6) — 9 art ids:** `seedpack-2`, `seedpack-6`, `seedpack-10`, `seedpack-x`,
`seedpack-y`, `seedpack-z`; the rabbit, hawk, fox and grass buttons reuse `rabbit-white`,
`rabbit-brown`, `rabbit-small`, `hawk`, `fox`, `grass-*`; plus `button-grass-a`, `-b`, `-c` (the "A",
"B", "C" grasses of `grass-rabbits-variation`).

**C. Environments (ER7) — 46 art ids:** `snow-0 … snow-9` (the melt, one parametrised drawing);
`grass-field`; `open-field`; `desert`; `mountains-1 … mountains-5`; `sun-boxes-5`, `sun-boxes-3`,
`sun-field-10`, `water-boxes-5`, `water-field-10` (the light and water levels must read as levels:
drawn as bands with a sun or drop mark per band); `winter-overlay`; `dam-0 … dam-10` and
`dam-rv-0 … dam-rv-10` (one parametrised drawing; water level and year).

**D. Chrome (ER5) — 12 icons** under `assets/evolution-readiness/icons/` (SVG, used as is):
`play`, `pause`, `reset`, `info`, `carry`, `remove`, `close`, `arrow-up`, `arrow-down`, `arrow-left`,
`arrow-right`, `carry-cursor`. And these styled parts of the shell: frame and panels, toolbar and its
buttons (add, remove, tool, play, reset), the speed slider and the hunger meter, the arrow keypad,
radio groups (mountain height, highlight), the rain picker dialog, the level bars (water below the dam,
amount of rain), counters (time, year, money, rabbits caught), the message box and its Ok button, the
info popup, the loading screen, the error box.

**E. Graphs (ER8):** the bar chart (single series, two series, per-bar colours) and the line chart
(1 to 4 series, fixed axes, legend), for the 20 incarnations that have one.

### 7.4 Technique

- **Sources:** hand-written SVG in `assets/evolution-readiness/art/` — one file per drawing, with
  variants by parameter (colour, size, frame pose, melt fraction, water level) applied by the
  generator, not by copied files.
- **Generator:** `scripts/er-art.mjs` reads the sources and `assets/evolution-readiness/art/art.json`
  (the list of art ids, their source, parameters, pixel size and frames), rasterises with
  `@resvg/resvg-js` (pinned in `tools/populations-build/`; pure code, no browser), and writes
  `assets/evolution-readiness/sprites/<id>.png`, `<id>.json` (atlas, Connected Bio's form) and
  `sprites.json` (every file with its sha-256). Rendered files are committed, so the build needs no
  rasteriser and a reviewer can open them.
- **Sizes:** drawn at twice the size they are shown at, for sharp scaling.
- **Bundle:** `build:sim` copies `assets/evolution-readiness/sprites/` to `images/` and the icons to
  `icons/`. It copies nothing from the clone's `interactives/assets/`.

### 7.5 How looks are judged

Likeness and appeal are **never a metric**. They are judged like this, and the judging is recorded:

1. The agent that draws **reads its own renders**: after each generator run it opens the sprite sheet
   (`docs/completion/022-ER<n>-shots/sheet-<group>.png`, made by `scripts/er-sheets.mjs` from the
   committed PNGs, on the background they will stand on, at shown size and at 4×) and writes in the
   completion note what it saw and what it changed. At least two rounds per group, each round's sheet
   kept.
2. In the simulation, **once per unit**: the `er-shell` spec with `HAZBOT_ER_SHOTS=<dir>` saves one
   screenshot per incarnation after a fixed number of steps on seed 7; the agent reads all 24.
3. **For the owner:** `docs/completion/022-sheets/index.html` (ER9) puts each incarnation's "before"
   (ER1, upstream's art and stylesheet) beside its "after", and the sprite sheets below. The owner's
   reaction is taken after the goal ends; nothing waits for it.

What *is* measured: every art id of 7.3 has its files; the bundle holds no upstream image; no request
under the bundle fails; the models' species, environments and logic are unchanged (section 8, gate D).

## 8. Units

Order: **ER0 → ER1 → ER2 → ER3 → (ER4 · ER5) → (ER6 · ER7) → ER8 → ER9 → ER10.** Parenthesised units
may run in parallel, one worktree each, cut from `evolution-readiness` at the previous unit's commit and
merged back into it; they still share the one browser queue.

**Models.** Fable 5.2 orchestrates and does ER5 to ER8 and ER10, where judgement shows in what a
student sees. Opus 5.5 builds ER0 to ER4 (adapter, contracts, runtime, tests). Sonnet 5.5 does ER9
(mechanical). Never raise a unit's model: a unit that fails on its model is diagnosed in its note.

**Every unit:** writes `docs/completion/022-<unit>.md` (what was built; commands, exit codes and
counts; every pinned value changed, old and new; every picture looked at; "Not verified"); ticks its
box here; commits by path (`git add -- <paths>`, never `-A`) on `evolution-readiness` or its own unit
worktree, never in `/Users/chaddorsey/Dropbox/dev/hazbot`; message prefix `feat(022):` or `docs(022):`.
A subagent's report is a claim: the orchestrator re-runs the unit's tests before ticking.

**Gates (every unit, all exit 0):**
- **A.** `npx tsc --noEmit` in `packages/contracts`, `packages/reporting`, `packages/sim-host`,
  `packages/stage`, `apps/activity`; `npx vitest run` in `packages/contracts`, `packages/reporting`,
  `packages/sim-host`; `cd apps/activity && npx vitest run --maxWorkers=3`; `npm run -s test:scripts`;
  `node scripts/check-no-notify.mjs`; `node scripts/pedagogy-check.mjs`;
  `node scripts/pedagogy-surface.mjs --check`. (Measured at `30e055d` on 2026-12-09: all exit 0;
  `022-PLANNING.md` section 8.)
- **C.** After `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3`:
  `git diff --exit-code -- fixtures/wildfire-model fixtures/flooding-model fixtures/claims-map
  fixtures/claims-reading fixtures/lab fixtures/connected-bio-spaces`.
- **D (from ER0 on).** `scripts/er-retained.test.mjs` passes: see ER0.
- **Other simulations untouched:** `git diff --stat 30e055d -- patches/wildfire-model
  patches/flooding-model patches/connected-bio-spaces patches/lab apps/activity/src/sims/wildfire-model
  apps/activity/src/sims/connected-bio-spaces apps/activity/src/sims/lab packages/stage
  apps/activity/src/engine` is empty, and for `apps/activity/src/sims/flooding-model` shows only
  `adapter.test.ts` (P11's one line).

### [x] ER0 — pin, compile, inventory (Opus 5.5; no browser)

- **Files:** `upstream.lock.json` (entries `evolution-readiness` and `populations-js`, section 1's
  URLs and commits); `scripts/build-sim.mjs` (`NOT_A_SIMULATION` gains `populations-js`;
  `BUILD_OPTIONS["evolution-readiness"]` with the new `compileCopy` option), `scripts/build-sim.test.mjs`,
  `scripts/upstream-sync.test.mjs`, `scripts/index.js`; `tools/populations-build/{package.json,
  package-lock.json,compile.mjs}`; `apps/activity/src/sims/evolution-readiness/incarnations.json`;
  `scripts/er-incarnations.test.mjs`, `scripts/er-retained.test.mjs`;
  `fixtures/evolution-readiness/{species.json,environments.json,upstream-images.sha256}`;
  `docs/sims/evolution-readiness/INVENTORY.md`; `patches/README.md` (a section, no patch yet).
- **Done when:**
  - `npm run upstream:sync -- evolution-readiness` run twice exits 0 both times and prints HEAD
    `867018e52db0fbb886c4e8dc91b96006390d94c6` both times; `git -C upstream/evolution-readiness remote
    get-url --push origin` prints `DISABLED-no-push`.
  - `npm run build:sim -- evolution-readiness` exits 0. The bundle has exactly 23 files in `models/`,
    10 in `species/`, 11 in `environments/`, no `models/hawk-rabbit-experiments.js`; `js/vendor.js` has
    the sha-256 of the clone's `vendor.js`; every `.js` file passes `node --check`; a second build
    gives a byte-identical file list with identical sha-256s.
  - `incarnations.json` has exactly the 24 ids of section 1.1, in that order, each with `label`,
    `page`, `scripts` (ordered), `domIds`, `graph` (`none`|`bars`|`line`).
  - `er-incarnations.test.mjs` passes with 0 skipped: for each id, `scripts` equals the
    `+script(src=…)` list of `upstream/evolution-readiness/interactives/<page>.jade` after the shared
    includes; `domIds` equals the ids that Jade body declares; every `require` in the compiled files
    resolves to a module `vendor.js` or a listed script registers. (With no clone the test skips and
    says so; this unit's run must not skip.)
  - **Gate D is created:** `er-retained.test.mjs` loads each compiled species and environment file in
    a Node `vm` with a recording `require` and compares, byte for byte, the dump of `{speciesName,
    agentClass name, defs, traits}` per species with `fixtures/evolution-readiness/species.json`, and
    of `{columns, rows, wrap, seasonLengths, barriers, rule count}` per environment with
    `environments.json` (both written in this unit from the unpatched pin); and asserts, reading the patch
    files themselves, that every line `patches/evolution-readiness/0002-*.patch` and `0003-*.patch` add
    or remove under `interactives/models/` contains `images/` or `imagePath`, and that no patch file
    other than K6's three exists. With no patch it passes.
  - `upstream-images.sha256` lists the sha-256 of all 131 files under `interactives/assets/images/`.
  - `INVENTORY.md` has these headings: Verdicts; What is pinned; Compile and bundle; The 24
    incarnations; Controls; Graphs; Messages; Species and traits; Environments; Images; Events;
    State; Randomness; Licences; Seams; Not verified.

### [x] ER1 — the shell, first boot, the "before" pictures (Opus 5.5; one browser run)

- **Files:** `apps/activity/src/sims/evolution-readiness/shell/{index.html,shell.js,shell.css,
  charts.js,markup.js}`, `shell/markup.test.ts`, `shell/charts.test.ts`; `scripts/build-sim.mjs`
  (copies the shell; **in this unit only** also copies the clone's `interactives/assets/images/` and
  extracts `css/upstream.css` with `git show 706e1eb8594d68e1750519fbd0562a656f3675d8:css/vendor.css`);
  `apps/activity/e2e/er-shell.spec.ts`, `apps/activity/e2e/er-contract.spec.ts`.
- **Done when:**
  - `markup.test.ts`: for each of the 24 ids the shell's markup contains every id in that
    incarnation's `domIds`, each once; an unknown or missing `model` gives the text
    `Unknown model "<x>". Known models: …` and no `<canvas>`.
  - `charts.test.ts` (jsdom): a `ColumnChart` drawn from a `DataTable` of 10 rows renders 10 bar
    elements with `data-value` equal to the values; `LabGrapher` after `addSamples([3,5])` twice has 2
    series of 2 points; `reset()` empties them.
  - No shell file contains `google.com`, `bootstrapcdn`, `cdnjs` or `fa-`.
  - `er-shell` (browser, through the queue): for **each of the 24 ids**, at
    `/sim/evolution-readiness/index.html?model=<id>&seed=7`: `window.model.env` is defined; one
    `canvas` inside `#environment` has width > 0; no `.message-box` contains `There was an error in
    the model`; after one press of `[data-testid="play"]`, `model.env.date > 0` within 10 s; no
    response under `/sim/evolution-readiness/` has status ≥ 400; the network guard's violations are
    empty. It writes `docs/completion/022-ER1-shots/<id>.png` (24 files).
  - `er-contract` (the tripwire, as `upstream-contract.spec.ts` is for wildfire): on
    `hawk-rabbit-evolution`, `expect.soft` for each of: `require('models/environment').EVENTS` has
    `START, STOP, STEP, RESET, AGENT_ADDED, AGENT_EATEN, SEASON_CHANGED, USER_REMOVED_AGENTS`;
    `Environment.DEFAULT_RUN_LOOP_DELAY === 54.5`; `PIXI.VERSION === "v2.2.9"`; `window.model` has
    `env`, `interactive`, `rabbitSpecies`, `hawkSpecies`, `plantSpecies`; `iframePhone.getIFrameEndpoint`
    is a function.

### [x] ER2 — adapter, vocabulary, the event stream (Opus 5.5; one browser run)

- **Files:** `packages/contracts/src/sims/evolution-readiness.ts`, `packages/contracts/src/index.ts`,
  `packages/contracts/src/actions.ts` (the three unions); `apps/activity/src/sims/evolution-readiness/
  {adapter.ts,pages.json,layout.ts,adapter.test.ts}`; `apps/activity/src/sims/index.ts`; the shell's
  logging (`shell/log.js`, `shell/log.test.ts`); `patches/evolution-readiness/0001-no-own-logging.patch`,
  `patches/README.md`; `fixtures/evolution-readiness/log-stream-{five-sunlight-one-plant,
  hawk-rabbit-evolution,dam-plants-rabbits}.jsonl`; `apps/activity/e2e/er-boots.spec.ts`; **and the
  named edits of P11**, each marked in its file `Plan 022, unit ER2` with the old value:
  `registry.test.ts` (five keys), `sim-frame.test.ts` (the message text),
  `flooding-model/adapter.test.ts` line 105, `curricula/capabilities.test.ts` (a row for the key),
  `evidence/sign-pick.test.ts` line 117 only if the key has no run lifecycle at this unit (it does not;
  ER3 removes it again), `evidence/stance-uncited.test.ts` (32 → 35).
- **Done when:**
  - Two syncs give one HEAD sha, recorded in `patches/README.md`; gate D passes.
  - `adapter.test.ts`: `simByKey("evolution-readiness")` is ok; 24 pages in section 1.1's order;
    `pages.query` gives `model=<id>`; `runLifecycle`, `runData`, `graphRead`, `regions`, `camera`,
    `highlight`, `predicates`, `engine`, `facts`, `curriculum`, `runRecord` are absent; every anchor in
    `layout` is in `ER_ANCHORS`; the three fixtures parse and every event name in them is in `ER_EVENTS`.
  - `log.test.ts` (jsdom, synthetic DOM events): `environment-start` gives one `ModelStarted`; a stop
    not preceded by a press of play/pause gives `ModelStopped {by:"model"}`; 100 `environment-step`
    and 100 `agent-added` events with no press give 0 log posts.
  - `er-boots` (browser): at `?sim=evolution-readiness&page=hawk-rabbit-evolution` the frame's `src`
    matches `^/sim/evolution-readiness/index\.html\?model=hawk-rabbit-evolution`; every `hello` is
    answered; the `session` entry has `sim:"evolution-readiness"`; storage is under
    `hazbot.evidence.evolution-readiness.v1.`; pressing Play as the student records `ModelStarted`
    with `actor:"student"`; 30 s of running adds 0 entries; each of `ER_ANCHORS`'s ids that page's
    `layout` lists resolves to exactly one element. At `page=dam-plants-rabbits`, pressing Build Dam
    records exactly one `ControlChanged` with `id:"build-button"` and no entry named `Build Dam`.
    With `HAZBOT_ER_FIXTURE_DIR` set it writes the three fixtures.

### [x] ER3 — seed, state, runs (Opus 5.5; one browser run)

- **Files:** `shell/random.js`, `shell/run.js` and their `*.test.ts`; `apps/activity/src/sims/
  evolution-readiness/{run-lifecycle.ts,run-data.ts,run-phase.ts}` and tests; `adapter.ts`
  (`runLifecycle`, `runData`, `runPhase`, `studentActs`); `packages/sim-host/src/sims/
  evolution-readiness/{index.ts,read.ts}`; `fixtures/evolution-readiness/{runs-start-reset.jsonl,
  runs-start-model-stop.jsonl,seeded-digests.json}`; `apps/activity/e2e/er-seeded.spec.ts`; named
  edits: `sign-pick.test.ts` line 117 back to its ER0 value, `stance-uncited.test.ts` (35 → 37),
  `capabilities.test.ts` (the key's row).
- **Done when:**
  - `random.test.ts`: with `seed=7`, the first five draws inside a wrapped step equal the first five
    of mulberry32(7); a draw outside a step or a handler does not advance either generator;
    `restore(state())` repeats the next draw.
  - `run-lifecycle.test.ts`: `runs-start-reset.jsonl` gives exactly 1 run, ended `completed`;
    `runs-start-model-stop.jsonl` gives 1 run, `completed`; a stream with no `ModelStarted` gives 0;
    start, stop, start, reset gives 1.
  - `er-seeded` (browser), for `field-one-plant-variation`, `hawk-rabbit-evolution` and
    `dam-plants-rabbits`: two loads with `seed=7` and the same presses give equal `digests()` at ticks
    50 and 100, and a load with `seed=8` gives a different digest at tick 100; the digests are written
    to `seeded-digests.json`; `ModelLoaded`'s `seed` is `7`.
  - **If the digests cannot be made equal** for an incarnation: that is an honest failure, written up
    with the first differing tick and the draw site; the incarnation is listed `reproducible: false`
    in `incarnations.json`; later units do not depend on it (gate D is what guards the models).

### [x] ER4 — graph read, regions, pointing (Opus 5.5; one browser run) · parallel with ER5

- **Files:** `packages/contracts/src/sims/evolution-readiness.ts` (`ER_REGION_NAMES`,
  `ER_GRAPH_SERIES`), `packages/contracts/src/actions.ts`; `packages/sim-host/src/sims/
  evolution-readiness/{graph.ts,regions.ts}` and tests; `shell/charts.js` (`window.hazbotGraph.get`);
  `adapter.ts`, `layout.ts` (`graphRead`, `regions`, `reachControls`); `apps/activity/e2e/
  er-actions.spec.ts`; `capabilities.test.ts` (the key's row).
- **Regions (decided):** `flowerbox-1 … flowerbox-5` (top to bottom, or left to right for water),
  `field-top`, `field-bottom`, `mountain-left`, `mountain-right`, `dam-above`, `dam-below`,
  `field` (the whole canvas). **Series (decided):** `plants`, `rabbits`, `white-rabbits`,
  `brown-rabbits`, `hawks`, `foxes`, `grass`, `flowers-by-leaf-size`, `flowers-by-root-size`,
  `by-size-top`, `by-size-bottom`.
- **Done when:**
  - `regions.test.ts`: for a synthetic 580×520 canvas at (10, 20) on `five-sunlight-one-plant`,
    `flowerbox-1`'s rectangle is the first row band of `environments.json`'s barriers, offset by
    (10, 20), within 1 px; a region not of that incarnation is `null`.
  - `graph.test.ts`: from a synthetic `hazbotGraph.get()` the reader returns series names that are
    all in `ER_GRAPH_SERIES`, and plain data (`structuredClone` round-trips it).
  - `er-actions` (browser): on `hawk-rabbit-evolution`, a `pointAt` each of `play`, `reset`,
    `add-rabbits` puts the ring within 4 px of the element's rectangle; `pointAt` region `field`
    resolves; after 5 s of running, `bridge.graph.read()` has series `white-rabbits` and
    `brown-rabbits` with ≥ 1 point each; an `openGraph` action is recorded `action-rejected`; nothing
    in the simulation is pressed by Hazbot (the record has no `student-event` during the script).

### [x] ER5 — chrome: frame, buttons, controls, icons (Fable 5.2; one browser run) · parallel with ER4

- **Files:** `shell/{tokens.css,shell.css,markup.js}`, `shell/tokens.test.ts`;
  `assets/evolution-readiness/icons/*.svg`; `scripts/build-sim.mjs` (stops extracting
  `css/upstream.css`); `scripts/er-sheets.mjs` and its test (the sheet maker of 7.5).
- **Done when:**
  - `tokens.test.ts`: `tokens.css` defines exactly the 13 names of 7.2 with those values; the WCAG
    contrast ratio of `--er-label` on `--er-button` and of `--er-white` on `--er-button-on` computed
    in the test is ≥ 4.5 and ≥ 3 respectively; `shell.css` contains no colour literal outside
    `tokens.css` (every `#rgb`/`rgb(` in it is inside a `var(--er-…)` fallback or absent).
  - The 12 icon files of 7.3 D exist, each parses as SVG with a `viewBox`, none contains `<image` or
    a URL.
  - The bundle has no `css/upstream.css`; `markup.test.ts`, `adapter.test.ts` and `log.test.ts` pass
    UNEDITED; every toolbar button in `markup.js` has a `data-testid` and a non-empty text label.
  - Browser: `er-shell` passes UNEDITED and writes `docs/completion/022-ER5-shots/<id>.png` (24);
    the completion note lists, per incarnation, what was looked at and changed (7.5).

### [x] ER6 — organisms and their animation (Fable 5.2; one browser run) · parallel with ER7

- **Files:** `assets/evolution-readiness/art/*.svg` and `art.json` (groups A and B);
  `scripts/er-art.mjs`, `scripts/er-art.test.mjs`, `scripts/index.js`; `tools/populations-build/`
  (adds `@resvg/resvg-js`, pinned); `assets/evolution-readiness/sprites/**`;
  `patches/evolution-readiness/0002-redrawn-organisms.patch`, `patches/README.md`;
  `scripts/build-sim.mjs` (copies `sprites/` to `images/`; **stops copying the clone's agent images**);
  `scripts/er-bundle.test.mjs` (the bundle checks below and ER7's and ER10's; skips, saying so, when
  there is no bundle).
- **Done when:**
  - `er-art.test.mjs`: every art id of 7.3 A and B (80) has `sprites/<id>.png` and an entry in
    `sprites.json` whose sha-256 matches the file; each animated id has `<id>.json` with exactly the
    frames 7.3 names; running the generator into a temporary folder gives byte-identical files
    (twice).
  - Two syncs give one HEAD sha, recorded; **gate D passes** (`species.json` byte-identical: no trait
    or def changed).
  - After `build:sim`: no file in the bundle has a sha-256 listed in `upstream-images.sha256` under
    `agents/`; every string matching `images/agents/[^"']+` in the bundle's `.js` files names a file
    that exists in the bundle.
  - Browser: `er-shell` passes UNEDITED (so no image request fails), writing
    `docs/completion/022-ER6-shots/`; `er-seeded` passes UNEDITED where ER3 left an incarnation
    reproducible. The note holds each round's sheet and what was changed.

### [x] ER7 — environments (Fable 5.2; one browser run) · parallel with ER6

- **Files:** `assets/evolution-readiness/art/*.svg`, `art.json` (group C); `sprites/**`;
  `patches/evolution-readiness/0003-redrawn-environments.patch`, `patches/README.md`;
  `scripts/build-sim.mjs` (stops copying the clone's `environments/` images; after ER6 and ER7 it
  copies nothing from `interactives/assets/`).
- **Done when:**
  - `er-art.test.mjs` covers the 46 ids of 7.3 C the same way; each background's pixel size equals
    its environment's `columns × 10` by `rows × 10` from `environments.json`, times 2.
  - Two syncs, one sha; **gate D passes** (`environments.json` byte-identical).
  - After `build:sim`: no file in the bundle has a sha-256 listed in `upstream-images.sha256` under
    `environments/`; every string matching `images/environments/[^"']+` in the bundle's `.js` files
    names a file that exists in the bundle. (The check over the whole bundle is ER10's, because ER6 and
    ER7 may run in parallel and neither may wait for the other.)
  - Browser: `er-shell` UNEDITED, writing `docs/completion/022-ER7-shots/`; on
    `hawk-rabbit-evolution` the spec's existing 404 check covers `snow-1 … snow-9`.

### [x] ER8 — graphs (Fable 5.2; one browser run)

- **Files:** `shell/charts.js`, `shell/charts.css`, `shell/charts.test.ts`, `shell/tokens.css`
  (series colours, appended: `--er-series-<name>` for each name in `ER_GRAPH_SERIES`).
- **Done when:**
  - `charts.test.ts` passes with its ER1 assertions UNEDITED, plus: every series drawn has a legend
    entry whose text is the series' label; bar and line colours come from `--er-series-*` tokens
    (no colour literal in `charts.js`); axis titles equal the `options` the model passed (`title`,
    `hAxis.title`, `vAxis.title`, `xlabel`, `ylabel`) for the 20 incarnations with a graph, checked
    against `incarnations.json`'s `graph` and a recorded options fixture
    `fixtures/evolution-readiness/chart-options.json` written in this unit from the compiled models.
  - `packages/sim-host/src/sims/evolution-readiness/graph.test.ts` passes UNEDITED.
  - The `dataviz` skill's validator, run on the series colours against white, reports no failure; its
    output is in the note.
  - Browser: `er-shell` and `er-actions` pass UNEDITED; shots in `docs/completion/022-ER8-shots/`.

### [x] ER9 — sheets and documents (Sonnet 5.5; no browser)

- **Files:** `docs/completion/022-sheets/index.html` and its images (made by `scripts/er-sheets.mjs`
  from `022-ER1-shots/`, `022-ER8-shots/` and the sprites); `docs/sims/README.md` (a section "State
  after plan 022"); `patches/README.md` (final shas); `docs/sims/evolution-readiness/INVENTORY.md`
  (the "Events", "State" and "Images" sections brought up to what was built).
- **Done when:** `index.html` references 24 before and 24 after images that exist, and one sheet per
  art group; `docs/sims/README.md` names the key, the two lock entries, the three patches, the shell,
  the art folder and what is absent (K11); gates.

### [x] ER10 — close (Fable 5.2, the orchestrator; the one full browser run)

- **Done when:** on the final commit, one queue run with `GROUP=1` of `er-shell`, `er-contract`,
  `er-boots`, `er-seeded`, `er-actions`, and UNEDITED `sim-boots`, `flood-boots`, `cbio-boots`,
  `lab-boots`, `upstream-contract` reports every spec passed; **no file in the bundle has a sha-256 in
  `upstream-images.sha256`** and every `images/…` string in the bundle's `.js` and `.css` files names a
  file `sprites.json` lists (`scripts/er-bundle.test.mjs`, written in ER6, run here with 0 skipped);
  gates A, C, D; the "other simulations
  untouched" diff; `docs/completion/022-FINAL.md` holds the summary file's lines, the patched HEAD
  sha, the bundle's file count and size, and the list of anything that failed honestly. **Nothing is
  merged into `main`.**

## 9. Browser runs (the repo's rules, restated; `tools/e2e/README.md` governs)

- **One Playwright run on the machine at a time.** Every run goes through
  `tools/e2e/run-queue.sh <label> <spec>…` from this worktree, which holds the machine-wide lock and
  waits for other runs and for load. Never start `playwright test` any other way. Port: `PORT=5381`
  for this worktree (if taken, the next free one, recorded in the note); never stop port 5173's server.
- **Hone in Node first.** jsdom and Node tests gate while building; the browser confirms.
- **Then in one live browser:** one page on the Vite dev server, taken through the same lock, for
  looking and adjusting (ER5 to ER8 mostly). One at a time; released when not in use.
- **Named specs once per unit, at the end**, only those the unit names. Budget: 8 unit runs (ER1 to
  ER8), 1 full run (ER10), 4 re-runs in all. A fifth re-run is a diagnosis in a note, not a retry.
- **Full-stack suites once**, at ER10.
- Specs import `test`/`expect` from `tools/e2e/fixtures.ts` (the network guard); wait on conditions,
  never fixed sleeps; press only what a student would; a spec that needs exact pixels declares
  software rendering. Hazbot and the family never operate a simulation.

## 10. Boundaries and bail-outs

**Do not:**
- Push, add a remote, deploy; open an issue, pull request or comment anywhere; run `gh` against
  `concord-consortium`; request any `concord.org` or `concordqa.org` host; contact Concord staff.
- Commit in `/Users/chaddorsey/Dropbox/dev/hazbot` or any worktree but this plan's; merge into `main`.
- Change wildfire, flood, Connected Bio or Lab: their patches, adapters, contracts tables, fixtures,
  specs (beyond P11's named lines); or `packages/stage`, `assets/hazbot`, `assets/family`,
  `apps/activity/src/engine`, `docs/design/family/`, `tools/e2e/`.
- Write a patch K6 does not name; patch `vendor.js`; change a trait, def, rule, season, barrier or
  message of the models.
- Build curriculum pages, statements, tours, facts, engine rules, reporting or defaults (section 6);
  saved runs or replay (K11).
- Edit a test's expected value outside the named edits of P11.
- Copy an image file from `upstream/` into the repo or the bundle (after ER7), or copy Connected Bio's.
- Call a model API from product code, or spend money.

**Bail out and report — do not decide:**
- The pinned commit cannot be cloned anonymously, or needs a login.
- A capability can only be met by a patch K6 does not name, by patching `vendor.js`, or by changing
  `packages/sim-host/src/bridge/`, `packages/contracts/src/sim.ts` or any shared module beyond the
  named lines.
- Gate C or the "other simulations untouched" diff can only pass by changing another simulation's
  bytes; or a spec of another simulation passes only by editing it.
- Gate D can only pass by changing `species.json` or `environments.json`: the art needs a model change.
- An incarnation cannot be kept as upstream has it (it must be dropped, merged or its behaviour fixed).
- Anything would cost money, contact Concord, or need the curriculum from a Concord host.
- The owner's answers in section 11, once given, contradict a unit already built.

Anything else that fails: diagnose it in the unit's note and continue with the units that do not depend
on it. An honest failure is a written reason with evidence, never a loosened metric.

## 11. Questions for the owner (the build proceeds on the recommendation)

| # | Question | Recommendation |
|---|---|---|
| Q1 | Which incarnations are in scope? | All 24 of section 1.1, including the three the upstream index omits (`dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown`); not the wrappers, the orphan model or the 2018 branch |
| Q2 | Which incarnations does the curriculum actually use, and in what order? This could not be read without a Concord host | Does not block this plan (all 24 are built). The parallel session needs it: the owner supplies the sequence export or page list into `docs/sims/evolution-readiness/inputs/` |
| Q3 | May the new art take Connected Bio's palette, button and icon style and chart look as its starting point (its repository is MIT, one licence, no separate statement on artwork)? | Yes for style; every drawing new; no image file copied from either upstream |
| Q4 | Keep the models' behaviour and student-facing messages exactly, defects included (K13)? | Yes; a list of the defects goes to the parallel session in `INVENTORY.md` |
| Q5 | The key and name: `evolution-readiness`? | Yes |
| Q6 | Do the original Java versions of these activities matter? None was found in what this work may read | No: the HTML5 models at the pin are the source |
| Q7 | Saved runs and exact replay for these simulations | Not in this plan; a later plan, on the seed and state hook built here |

## 12. Not verified

- **Nothing upstream was run in a browser.** Rendering, the timing of the models, the charts' use of
  their libraries and the message boxes are known from reading and compiling only. ER1 is the first run.
- That the shell can write an incarnation's scripts during parsing and have `window.onload` fire as
  the models expect (K5) — reasoned, not run. If it cannot, the fallback inside K5 is for the shell to
  call the model's own `window.onload` once its scripts have loaded; that is not a new decision.
- That pixi 2.2.9's loader refuses `.svg` (read, not run); the plan does not depend on it.
- That wrapping `Environment.prototype.step` and the input handlers captures every draw a run depends
  on (K9). ER3 measures it and has an honest-failure path.
- The curriculum: which activities embed which page, their order and their text.
- Who drew the upstream images and under what terms beyond the repository readme's statement (one
  file, `tallgrass.png`, carries a CC0 credit). The plan copies none of them.
- The licences of iframe-phone, LabGrapher and Shutterbug as bundled in `vendor.js` (no banner; they
  are Concord projects). `vendor.js` is served locally and never published.
- Whether port 5381 is free.

## 13. Corrections (each with its evidence; read the sections above in their light)

- **2026-12-09, after ER0 (orchestrator).** The count of incarnations with a graph is **19, not 20**
  (sections 7.3 E and ER8 say 20; section 1 says "LabGrapher (7 pages)"). Evidence: section 1.1's own
  table has 13 `bars` and 6 `line` rows; `incarnations.json` (checked against the Jade pages by
  `scripts/er-incarnations.test.mjs`) has `bars` 13, `line` 6, `none` 5; `grep -l LabGrapher
  upstream/evolution-readiness/interactives/models/*.coffee` finds 6 files. Seven pages load d3, but
  `hawk-rabbit-brown` draws a `ColumnChart`. ER8 is measured against 19. The image count stands at 131
  (two further files under `interactives/assets/images/` are `.DS_Store`).
- **2026-12-09, after ER1 (orchestrator).** ER1's bullet "after one press of `[data-testid="play"]`,
  `model.env.date > 0` within 10 s" cannot hold as worded for four incarnations, because upstream
  holds the date at 0 until the student acts (retained, K13): `three-sunlight.coffee` lines 158–166
  ("don't start counting days until a seed is planted"), `dam-plants.coffee` 171–173,
  `dam-plants-rabbits.coffee` 209–211 (`unless @damCreated … @env.date = 0`),
  `dam-plants-rabbits-reverse.coffee` 226–228 (`damRemoved`). For exactly these four, `er-shell`
  first does that one student act (plant one seed; press Build Dam; press Remove the Dam), then
  presses Play and requires the date to rise above 0 and above its value before the press. The other
  20 are checked exactly as worded. No behaviour was changed and nothing was dropped, so this is not
  a bail-out; it is recorded here because the metric's wording assumed something upstream does not
  do. Later units run this spec UNEDITED. Also from ER1: upstream's own resize script scales the page
  to the window (at 1280×800 six pages are clipped at an edge); ER5 owns the page chrome and decides
  what replaces it.
- **2026-12-09, found while drafting ER6 (orchestrator).** (a) Section 7.3's frame names
  `<animationName>-<i>` would collide: pixi 2.2.9 keeps frames in one global cache keyed by frame
  name (`PIXI.Texture.fromFrame`, `vendor.js` line 31465), so `walk-0` of `rabbit-white` and of
  `rabbit-brown` would be one texture. Atlas frames are named `<art id>-<animation>-<i>` and the
  species' `animationName` is `<art id>-<animation>`. (b) Section 7.1's "walk cycles can be added in
  the species files alone" is half true: `AgentView.rerender` (`vendor.js` near line 38210) calls
  `agent.getMovement()`, which exists only on `AnimatedAgent` and which nothing in the bundled
  library or the models ever sets. The shell supplies `getMovement` on the agent prototypes at load
  (derived from whether the agent moved since its last draw), the same "wrap at load" K9 and K10
  use; no patch beyond K6's, `vendor.js` untouched. (c) An animated art id's PNG is a strip of
  frames, so it cannot also be an add button's picture; ER6 adds static `button-*` ids for those
  buttons, beyond the 80 ids of 7.3 A and B (which stay exactly as listed).
- **2026-12-09, at ER2 (the owner's decision, through the orchestrator).** P11's list of tests that
  pin the key list was incomplete. Registering the fifth key failed three tests it does not name:
  `apps/activity/src/curricula/curricula.test.ts` ("the statements=1 card can mount on flood and the
  Lab model…" and "plan 019 A7 … on flood's curriculum, and on no other": both compare a map over
  `Object.keys(SIMS)`) and `apps/activity/src/curricula/parts.test.ts` ("accepts the three curricula
  and every adapter's curriculum": requires every adapter to have a `curriculum`, which ER2 must
  leave absent, K11). Measured: `cd apps/activity && npx vitest run --maxWorkers=3` at `8a6fba3` gave
  3 failed, 4187 passed, 23 skipped, those three and no others. ER2's agent stopped without editing
  them. **The owner was asked and answered "Yes, extend P11":** the three are named edits of ER2 —
  add `"evolution-readiness": null` and `"evolution-readiness": []` to the two maps, and make the
  `parts.test.ts` loop check only adapters that declare a curriculum — each marked `Plan 022, unit
  ER2 (named edit added by the owner 2026-12-09)` with its old value. No other line of those files
  may change. Also from ER2: the key is registered before `lab`, not last, because
  `sims/lab/adapter.test.ts` pins `SIM_KEYS.at(-1) === "lab"` and the Lab's files may not change.
- **2026-12-09, from the ER5 draft (the owner's decision, through the orchestrator).** Section 7.2
  and ER5's bar contradict each other: 7.2 fixes `--er-button-on` at `#d49600`, and ER5 requires the
  WCAG contrast of `--er-white` on `--er-button-on` to be ≥ 3; white on `#d49600` computes to 2.57
  (relative luminance 0.358; `(1.05)/(0.358+0.05)`), measured by `tokens.test.ts` on branch
  `er5-chrome` at `9878f9c` and checked by hand. **The owner was asked and answered "Darken the
  pressed colour":** `--er-button-on` is `#c08700` (old `#d49600`; contrast with white ≈ 3.13), white
  text and the ≥ 3 bar stay, and `--er-ground` stays `#d49600`. `tokens.test.ts` asserts the 13
  names with this one value changed. Two further findings of the draft, decided by the orchestrator
  inside 7.2's intent (legibility): the header title is drawn in `--er-label`, not white (white on
  `--er-header` `#ebb93e` is 1.82), and button glyphs are drawn in the button's text colour, not
  `--er-icon` (1.56 on `--er-button`).
- **2026-12-09, from the ER8 draft (orchestrator).** 7.2's "white rabbits grey" and ER8's "the
  validator reports no failure" conflict: a grey (`#868b93`, chroma 0.013) fails the `dataviz`
  validator's chroma floor of 0.10. The validator is the metric, so `--er-series-white-rabbits` is a
  blue-grey that passes it; the value and the validator's output go in `022-ER8.md`. The draft also
  added `scripts/er-chart-options.mjs` (the recorder of `chart-options.json`, with `--check`), which
  ER8's file list does not name; it is kept, because without it the fixture cannot be regenerated.
- **2026-12-09, after ER3 (orchestrator).** ER2 is ticked at `ab23756` (gate A re-run clean at
  `0d1f913`: activity 4210 passed, 0 failed). ER3's honest failure, as its Done-when allows: seven
  incarnations are `reproducible: false` in `incarnations.json` (`rabbit-controllable`,
  `rabbit-controllable-multi`, `hawk-controllable`, `grass-rabbits-variation`,
  `dam-plants-rabbits-reverse`, `hawk-rabbit-snow`, `hawk-rabbit-brown`): each model's
  `window.onload` → `model.run()` places its starting agents with draws K9 leaves to the browser's
  own `Math.random` (measured in jsdom: positions differ at tick 0 on two seed-7 loads). **Not done,
  left for the owner:** drawing from the model's generator while `window.onload` runs would very
  likely make them reproducible with no patch and no model change, but it is a fourth case added to
  K9's three, and K9 is a decision. Also: the `build` string still ends `022-ER2` (it lives in
  `log.js`); ER5, which edits the shell, bumps it.
- **2026-12-09, at ER5 (orchestrator).** (a) Corrects the note after ER3 above: the `build` string is
  **not** bumped by ER5. It is pinned in `shell/run.test.ts` and in the captured fixtures of ER2 and
  ER3 (`log-stream-*.jsonl`, `runs-*.jsonl`, `seeded-digests.json`), so changing it would edit
  expected values outside the named edits. It stays `er/867018e+1+022-ER2`. (b) Toolbar button ids
  have one owner, the shell's `TOOLBARS` table (`shell/markup.js`): `play`, `pause`, `reset`, `info`,
  `carry`, `add-<word>`, `remove-<word>`; ER4 appended them to `ER_ANCHORS`. (c) The plan's "one
  live browser" step has no tool in `tools/e2e/` (only `run-queue.sh`); looking is done through the
  unit's queue run with `HAZBOT_ER_SHOTS`, and a second look is one of the plan's four re-runs.
- **2026-12-09, at ER6, ER7 and ER8 (orchestrator).** (a) Corrects (a) of the ER5 note above in one
  respect: the `build` string's **patch count** does change. `shell/log.test.ts` (ER2's, unedited)
  requires `ErLog.PATCH_COUNT` to equal the number of `.patch` files in
  `patches/evolution-readiness/`, and `log.js` says "a unit that adds a patch changes PATCH_COUNT
  here"; with 0002 the test failed at 1 (measured in `evo-er6`: 1 failed of 4306). It is 2 after
  ER6 and 3 after ER7 (`er/867018e+3+022-ER2`). The fixtures captured by ER2 and ER3 keep `+1`:
  they are records written on request (`HAZBOT_ER_FIXTURE_DIR`) and no test compares them with a
  live build string (checked: `er-boots` asserts only `typeof build`, `er-seeded` writes it).
  (b) **Backgrounds are drawn at the environment's own size, columns × 10 by rows × 10, not "times
  2"** as ER7's Done-when says. The library shows the background at its natural size
  (`vendor.js`, `views/environment-view`: `new PIXI.Sprite(texture)` at 0,0 with no scale), so a
  picture twice the size would show its top-left quarter. `er-art.test.mjs` asserts 1×; the winter
  overlay is tiled by the library and exempt. (c) ER7 was built on ER6's branch (`er7-environments`
  on `er6-organisms`), each with its own worktree and its own browser run: both edit
  `scripts/build-sim.mjs`, `scripts/er-bundle.test.mjs` and `shell/log.js`. (d) **The series tokens
  live in `shell/charts-tokens.css`, not appended to `shell/tokens.css`** as ER8's file list says:
  ER5's `tokens.test.ts` holds `tokens.css` to exactly the 13 names of 7.2 and is not a named edit.
  `charts.js` links `charts-tokens.css` and `charts.css`. (e) `--er-series-white-rabbits` is
  `#6289c9` (the blue-grey of the ER8-draft note above). (f) Rejected: giving the hawk and the
  rabbits `AnimatedAgent` as their class to get the library's own animation: that is a change to a
  species' class (K6 forbids it) and `AnimatedAgent.getMovement` reads a `currentMovement` nothing
  sets. The shell's `motion.js` plays the sequences instead.
- **2026-12-10, after ER10 (the owner's instructions; `docs/completion/022-FOLLOWUP.md`).** (a) **K9
  has a fourth context, by the owner's decision:** a model's start-up, the callback its
  `window.onload` gives the library's preloader (`helpers.preload(sources, callback)`), draws from
  the model's generator. `shell/random.js` wraps `helpers.preload`; nothing is patched. The seven
  incarnations ER3 marked `reproducible: false` are `true`: `er-seeded-start.spec.ts` (new) measured,
  for each, the same starting organisms and equal digests at ticks 50 and 100 on two seed-7 loads,
  and different starting organisms with seed 8 (queue run `erfu`, 41 passed at `53e905fc`).
  Rejected: seeding the whole of `window.onload` (the start-up runs later, in the preloader's
  callback, after the pictures load; wrapping `onload` would seed nothing); a third generator for
  start-up (it would change `hazbotRandom.state()`'s shape, which the state hook and its fixtures
  hold to `{model, input}`). (b) **The two open-model pages' `#graph-legend` is empty and
  `hidden`:** its row of coloured words named the series a second time. The element stays because
  `domIds` in `incarnations.json` (upstream's page ids, checked by `markup.test.ts`) names it.
  (c) The side worktrees `evo-er5`, `evo-er6`, `evo-er7`, `evo-er8`, `evo-er8b` were removed; their
  branches are kept.
