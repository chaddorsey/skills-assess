# Evolution Readiness curriculum: inventory (PROVISIONAL)

This inventory is **PROVISIONAL**: there is no export of the Evolution Readiness curriculum on this machine (`docs/sims/evolution-readiness/inputs/STATE.json` says `ABSENT`), and none may be fetched from a Concord host. Everything about the sequence below is a reconstruction from the published paper (as read through a web extraction on 2026-12-09, not saved to disk) and from the pinned model source; the machine-readable form is `curriculum-provisional.json`, and `node scripts/er-curriculum-reconcile.mjs` turns a later export into a per-page diff (plan 023, D12). **This note does not govern**: plan 023 does (`docs/plans/2026-12-09-023-feat-evolution-readiness-curriculum-plan.md`). Written by unit EC1.

## 0 What the curriculum is and how it was found

| Fact | Value | Source |
|---|---|---|
| Name | "Evolution readiness", a grade-4 unit of ten activities built round the Populations models | Horwitz, McIntyre, Lord, O'Dwyer, Staudt (2013), *Evolution: Education and Outreach* 6:21, doi 10.1186/1936-6434-6-21 |
| Activities | 10, in the paper's order (section 1 below) | same, read through a web extraction on 2026-12-09; titles of 6 to 10 are numbered in the paper, 1 to 5 are in its order of presentation |
| Big ideas | 11: basic needs of organisms; life cycle (birth and death); organisms and their environments; classification of organisms; inter-specific differences; interactions between species; intra-specific differences; adaptation/evolution; heritability of traits; reproduction; descent with modification | same |
| Models | 24 incarnations of one agent-based model (key `evolution-readiness`); 21 are in the 10 activities | `upstream/evolution-readiness/interactives/index.jade`; `packages/contracts/src/sims/evolution-readiness.ts` |
| Export | none (`ABSENT`) | `inputs/STATE.json` |
| Concord sequence number | not known | none found; the curriculum id is `evolution-readiness-000` (plan 023 D1) |

How it was found: no Concord host was asked. The paper is the one public source off Concord's hosts. The models' own index numbers 21 models 1.1 to 4.7; `sepa.jade` and `mhe.jade` place `dam-plants`, `hawk-rabbit-snow` and `hawk-rabbit-brown` outside it. Each model's message strings ("Take a Snapshot to help answer the question", "Take a picture of the graph. Then continue on.") show it sat in a page that asked questions; those questions are not on this machine.

## 1 Activities and pages

"Pages" are this repo's page ids, `a<source activity>p<ordinal>`. The ordinal is the model's position in the upstream index within that activity; it is **not** the activity's real page number, which is unknown. Confidence is that of the mapping of the paper's description to the incarnations (inferred from the description against each model's controls and messages).

| # | Activity (the paper's title) | What students do (the paper) | Pages | Mapping confidence |
|---|---|---|---|---|
| 1 | The Virtual Greenhouse | Test three seed types in five flowerboxes that differ in light; a bar graph counts flowering plants | `a1p1` five-sunlight-one-plant; `a1p2` five-sunlight-three-plants; `a1p3` five-sunlight-three-plants-graph | high |
| 2 | The Virtual Field | Plant in a field with a light gradient; winter kills, seeds regrow; then one plant makes six seeds, two slightly different, which can be moved to where they thrive | `a2p1` field-three-plants-breed-true; `a2p2` three-sunlight | high |
| 3 | Mystery Plant Adaptation | Plant one type; small inherited variation lets the population spread across the field | `a3p1` field-one-plant-one-sunlight; `a3p2` field-one-plant-variation | medium |
| 4 | Changes in the Environment | Grow mountains gradually so the plants on each side survive | `a4p1` mountain-sunlight-variation; `a4p2` mountain-sunlight-variation-chart | high |
| 5 | Mystery Plant Mystery | Water and root type, roots hidden; buy seeds with virtual money | `a5p1` five-water-three-plants; `a5p2` field-water-one-plant-variation | high |
| 6 | The Virtual Ecosystem | Control one rabbit with arrow keys; other rabbits join | `a6p1` rabbit-controllable; `a6p2` rabbit-controllable-multi | high |
| 7 | Variations and Adaptations | Three grass varieties under different rainfall; match rabbit varieties to plants | `a7p1` grass-variation; `a7p2` grass-rabbits-variation | high |
| 8 | Natural Selection | Build a dam that dries one side; then remove it | `a8p1` dam-plants-rabbits; `a8p2` dam-plants-rabbits-reverse | high |
| 9 | Predators and Prey | Be a hawk hunting white and brown rabbits on snow; then watch the snow melt | `a9p1` hawk-controllable; `a9p2` hawk-rabbit-evolution | high |
| 10 | Experiment with Ecosystems | Form hypotheses and design experiments with grass, rabbits, hawks, foxes | `a10p1` super-model-no-foxes; `a10p2` super-model-foxes-open | high |

21 pages in 10 activities. Not in the sequence: `dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown` (they stay plan 022's simulation pages). Page order for "Next page" is the paper's order, `a1p1` to `a9p2`; the two open pages `a10p1` and `a10p2` stand alone (plan 023 section 2.1).

### 1a Exact page URLs and what each model switches on

A page's frame is `/sim/evolution-readiness/index.html?model=<incarnation>[&seed=<n>]` (plan 022). The curriculum's authored embeds are not known (no export), so no authored URL parameter is recorded; the model is chosen by `model=`. Everything a model switches on is in code, not in a URL. The first bullet of each model's rules file is repeated here; the rules file quotes the source lines, checked by `scripts/er-curriculum-reconcile.test.mjs`.

| Page | URL | What the model switches on (first point) | Rules |
|---|---|---|---|
| `a1p1` | `/sim/evolution-readiness/index.html?model=five-sunlight-one-plant` | One add button: a seed pack of one plant type (`size` 1), limit 20; no tools, no speed slider. | [`five-sunlight-one-plant.md`](inputs/model-rules/five-sunlight-one-plant.md) |
| `a1p2` | `/sim/evolution-readiness/index.html?model=five-sunlight-three-plants` | Three seed packs (`size` 1, 5, 9; `root size` 5), limit 20 each; no tools; no graph; no messages. | [`five-sunlight-three-plants.md`](inputs/model-rules/five-sunlight-three-plants.md) |
| `a1p3` | `/sim/evolution-readiness/index.html?model=five-sunlight-three-plants-graph` | Same three seed packs and boxes as five-sunlight-three-plants, plus a "Make graph" button and a bar chart of flowering plants by leaf size (sizes 1, 5 and 9 only). | [`five-sunlight-three-plants-graph.md`](inputs/model-rules/five-sunlight-three-plants-graph.md) |
| `a2p1` | `/sim/evolution-readiness/index.html?model=field-three-plants-breed-true` | Three seed packs (`size` 5, 1, 9), no limit; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0: young are always the same as the parent. | [`field-three-plants-breed-true.md`](inputs/model-rules/field-three-plants-breed-true.md) |
| `a2p2` | `/sim/evolution-readiness/index.html?model=three-sunlight` | One seed pack (`size` 5, `root size` 5), limit 1; INFO and CARRY tools. `env.usingSeasons` true; `CAN_SEED` false: the script does the seeding. | [`three-sunlight.md`](inputs/model-rules/three-sunlight.md) |
| `a3p1` | `/sim/evolution-readiness/index.html?model=field-one-plant-one-sunlight` | One seed pack (`size` 5), limit 40; INFO tool; speed slider. Environment `sunlight-mountain`: uniform light 6, mountain barriers at the sides. | [`field-one-plant-one-sunlight.md`](inputs/model-rules/field-one-plant-one-sunlight.md) |
| `a3p2` | `/sim/evolution-readiness/index.html?model=field-one-plant-variation` | One seed pack (`size` 5, `root size` 5), no limit; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0.3; `root size` is not mutatable. | [`field-one-plant-variation.md`](inputs/model-rules/field-one-plant-variation.md) |
| `a4p1` | `/sim/evolution-readiness/index.html?model=mountain-sunlight-variation` | One seed pack (`size` 5), scatter 8, limit 40; INFO tool; speed slider. `CHANCE_OF_MUTATION` is 0.21; `root size` not mutatable. | [`mountain-sunlight-variation.md`](inputs/model-rules/mountain-sunlight-variation.md) |
| `a4p2` | `/sim/evolution-readiness/index.html?model=mountain-sunlight-variation-chart` | The same model file as mountain-sunlight-variation (`models/mountain-sunlight-variation.coffee`); only the page differs: the chart is always visible and there is no Show/Hide button (compare the two `.jade` pages). | [`mountain-sunlight-variation-chart.md`](inputs/model-rules/mountain-sunlight-variation-chart.md) |
| `a5p1` | `/sim/evolution-readiness/index.html?model=five-water-three-plants` | Three seed packs differing in `root size` (1, 5, 10; `size` 5), no limit; INFO and CARRY tools (the carry tool moves a plant to another box). | [`five-water-three-plants.md`](inputs/model-rules/five-water-three-plants.md) |
| `a5p2` | `/sim/evolution-readiness/index.html?model=field-water-one-plant-variation` | One seed pack (`size` 5, `root size` 1), limit 20; INFO tool; speed slider. `CHANCE_OF_MUTATION` 0.3; `size` not mutatable. | [`field-water-one-plant-variation.md`](inputs/model-rules/field-water-one-plant-variation.md) |
| `a6p1` | `/sim/evolution-readiness/index.html?model=rabbit-controllable` | No add buttons; an arrow keypad moves one rabbit 20 px (only while running); a hunger bar; "Time: N seconds"; a graph of plant count. | [`rabbit-controllable.md`](inputs/model-rules/rabbit-controllable.md) |
| `a6p2` | `/sim/evolution-readiness/index.html?model=rabbit-controllable-multi` | Same keypad, hunger bar, timer and graph as rabbit-controllable. A new immortal, non-breeding rabbit joins every 10 s. | [`rabbit-controllable-multi.md`](inputs/model-rules/rabbit-controllable-multi.md) |
| `a7p1` | `/sim/evolution-readiness/index.html?model=grass-variation` | One grass add button (`roots` random in 1, 2, 3; scatter 60, limit 60), disabled until a rain level is chosen in a modal (Most / Medium / Least; water 10 / 8.5 / 6.7 over the whole map). | [`grass-variation.md`](inputs/model-rules/grass-variation.md) |
| `a7p2` | `/sim/evolution-readiness/index.html?model=grass-rabbits-variation` | Three add buttons labelled A, B, C (grass of `roots` 1, 2, 3), no limit. Three immortal rabbits (sizes 1, 2, 3; `max offspring` 0) are added at load and reset, with a custom `chase()`. | [`grass-rabbits-variation.md`](inputs/model-rules/grass-rabbits-variation.md) |
| `a8p1` | `/sim/evolution-readiness/index.html?model=dam-plants-rabbits` | Grass add button (`population size modifier` 0.0, `roots` random 1 to 3; scatter 140, limit 140); rabbit button (`size` from the varied-rabbits species; scatter 40, limit 40); INFO tool. | [`dam-plants-rabbits.md`](inputs/model-rules/dam-plants-rabbits.md) |
| `a8p2` | `/sim/evolution-readiness/index.html?model=dam-plants-rabbits-reverse` | Like dam-plants-rabbits but with no add buttons (the dam is already built) and a "Remove the Dam" button; the water below rises over ten years (backgrounds `dam-rv-year{n}.png`). | [`dam-plants-rabbits-reverse.md`](inputs/model-rules/dam-plants-rabbits-reverse.md) |
| `a9p1` | `/sim/evolution-readiness/index.html?model=hawk-controllable` | No add buttons; the hawk follows the mouse and a click tries to eat the nearest rabbit. "Rabbits caught: N"; graph of white and brown rabbits. | [`hawk-controllable.md`](inputs/model-rules/hawk-controllable.md) |
| `a9p2` | `/sim/evolution-readiness/index.html?model=hawk-rabbit-evolution` | Grass (scatter 45, limit 180), rabbit (scatter 30, limit 30) and hawk (scatter 2, limit 2) add buttons; INFO tool; speed slider; graph of white and brown rabbits. | [`hawk-rabbit-evolution.md`](inputs/model-rules/hawk-rabbit-evolution.md) |
| `a10p1` | `/sim/evolution-readiness/index.html?model=super-model-no-foxes` | Add buttons for grass (limit 4000, scatter 400), rabbits (limit 150, scatter 50) and hawks (limit 15, scatter 5), each with a remove button; INFO tool; graph with a legend (grass, rabbits, hawks). | [`super-model-no-foxes.md`](inputs/model-rules/super-model-no-foxes.md) |
| `a10p2` | `/sim/evolution-readiness/index.html?model=super-model-foxes-open` | Add buttons for grass (limit 4000, scatter 400), rabbits (limit 700, scatter 70), hawks (limit 150, scatter 6) and foxes (limit 140, scatter 6), each with a remove button; INFO tool; four-series graph with a legend. | [`super-model-foxes-open.md`](inputs/model-rules/super-model-foxes-open.md) |

## 2 Simulation pages

All 21 pages are simulation pages. Which investigation each belongs to (plan 023 section 2.1; wording of the questions is PROPOSED there, not here):

| Page | Source activity | Investigation | Mapping confidence |
|---|---|---|---|
| `a1p1` | 1 | i1 | high |
| `a1p2` | 1 | i1 | high |
| `a1p3` | 1 | i1 | high |
| `a2p1` | 2 | i2 | high |
| `a2p2` | 2 | i2 | high |
| `a3p1` | 3 | i2 | medium |
| `a3p2` | 3 | i2 | medium |
| `a4p1` | 4 | i4 | high |
| `a4p2` | 4 | i4 | high |
| `a5p1` | 5 | i1 | high |
| `a5p2` | 5 | i2 | high |
| `a6p1` | 6 | i3 | high |
| `a6p2` | 6 | i3 | high |
| `a7p1` | 7 | i3 | high |
| `a7p2` | 7 | i3 | high |
| `a8p1` | 8 | i4 | high |
| `a8p2` | 8 | i4 | high |
| `a9p1` | 9 | i3 | high |
| `a9p2` | 9 | i4 | high |
| `a10p1` | 10 | open exploration | high |
| `a10p2` | 10 | open exploration | high |

The questions, prompts and notebook items on each page are **not known**. The messages a model itself shows are known and are in `inputs/messages.json`, verbatim, per incarnation. Examples that bear on general statements: `mountain-sunlight-variation` ends with "Great job! The mountains grew slowly enough so that the plants could evolve." (success) or one of five extinction messages; `hawk-controllable` ends with "You caught #{@whiteEaten} white rabbits and #{@brownEaten} brown rabbits."; `three-sunlight` asks "Do all the plants have the same leaf size?".

## 3 How the experience progresses

From the paper's descriptions (not from any export): plants first (activities 1 to 5), then animals (6 to 9), then the open experiments (10). Within plants: where a plant flowers depends on light (1) or water and roots (5); winter kills and seeds regrow (2); small inherited differences let a population spread (3); a slowly changing place lets a population keep up (4). Within animals: one rabbit finds food (6); rabbit varieties against grass varieties under rain (7); a dam dries one side and the varieties shift (8); a hawk hunts white and brown rabbits on snow as the snow melts (9). The last activity asks students to form hypotheses and design experiments (10). The paper makes the point that individual plants do not evolve; the population does.

Plan 023 folds the ten activities into four investigations and the open exploration (section 2.1 of the plan). That folding is this repo's design, not the curriculum's. **Not known:** how many pages each activity has, where a student is asked to take a snapshot, whether the sequence is gated, and what each question says.

## 4 Simulation source and version

- Source: `upstream/evolution-readiness/`, a clone of the public populations-models repository (`upstream.lock.json`, key `evolution-readiness`): pin `867018e` ("Update seed pack image for water field") plus plan 022's one patch `0001-no-own-logging.patch` (clone HEAD `918501b`, "dam models: no logging of their own"). The model sources are CoffeeScript in `interactives/models/`; pages are Jade in `interactives/`.
- Library: populations.js 0.0.8 (pixi.js 2.2.9) with hand patches, per `docs/completion/022-PLANNING.md` Appendix A.
- Licence: BSD/MIT/Apache per plan 022 section 1; quotation in `inputs/model-rules/` is of those sources.
- The orphan `models/hawk-rabbit-experiments.coffee` has no page and no incarnation; it is not listed.
- 24 incarnations; 23 model files (`mountain-sunlight-variation` and `mountain-sunlight-variation-chart` load the same file; they differ in the page, which shows the chart always or behind a button).
- Message strings: `inputs/messages.json` (every string literal passed to a message box in the model files, verbatim, with file and line). Model rules, with quotations and line ranges: `inputs/model-rules/<incarnation>.md` (21 files).

## 5 Teacher materials

None found. No Teacher Edition, teacher guide or answer key is on this machine, and none was fetched. The paper describes offline classroom activities (clip birds, a Lego tree of life, a timeline, Fast Plants, a yarn food web); they are not part of the simulation sequence and are not inventoried. Learning goals and misconceptions in plan 023 therefore come from the paper's own statements and from what the models can show, not from a teacher edition.

## 6 Sources read, and what was not retrieved

Read:

- The pinned model source and index (`upstream/evolution-readiness/interactives/`), by this unit, line by line for messages and for the lines quoted in `inputs/model-rules/`.
- `docs/completion/022-PLANNING.md` Appendix A (plan 022's reading agent: controls, graphs, end conditions per page).
- The paper, in an earlier planning session through a web extraction (`docs/completion/023-PLANNING.md` section 3). Its wording was not checked against the PDF.

Not retrieved:

- **The paper's text could not be fetched anonymously by this unit** (plan 023 BG7 fallback). `https://link.springer.com/article/10.1186/1936-6434-6-21` returned a 3038-byte "Client Challenge" page to a plain GET (twice, with a generic and with a browser-style user agent), and a fetch tool was redirected to an identity-provider authorize URL; neither was worked around. So `docs/inputs/papers/horwitz-2013-evolution-readiness.txt` is **not saved** (not retrieved), the failed row is in `docs/pedagogy/fetch-log.tsv`, and learning points cite `docs/completion/023-PLANNING.md` section 3 for the paper's content. The activity titles, their order and the 11 big ideas in sections 0 and 1 are as that note records them and are not re-verified here.
- Any Concord export, activity page, teacher edition or sequence number (R1: no Concord host was requested).
- A later web edition (a third-party catalogue lists a title "Conflicting Selection Pressures"); whether it differs from the 2013 paper is not known.
- Anything run: nothing was run in a browser; the model behaviour described is read from code and from plan 022's Appendix A, not observed.

When an export arrives: put it in `inputs/`, set `inputs/STATE.json` to `PRESENT`, run `node scripts/er-curriculum-reconcile.mjs`, and read `RECONCILE.md`.
