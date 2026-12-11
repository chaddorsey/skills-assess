---
title: Evolution Readiness curriculum — activity pages and open exploration, by the wildfire and flood pattern
type: feat
status: DRAFT for the owner (planning only; nothing built)
date: 2026-12-09
---

# Plan 023 — the Evolution Readiness curriculum

**Goal, in one sentence:** the Evolution Readiness curriculum's activities run in Hazbot as wildfire's and
flood's do — curriculum pages with a central question and the notebook, and open exploration on the two open
models — with general statements, claims, the family's disputes and scaffolding authored for upper-elementary
readers, every word PROPOSED for the owner, and everything provable in Node proved in Node.

- Written 2026-12-09 by a planning agent (Claude Fable 5.2) on branch `evolution-readiness-curriculum`,
  worktree `/Users/chaddorsey/.hazbot-worktrees/evo-curr`, cut from `main` at `30e055d`. Docs only: no
  product code, no browser run.
- **This plan governs.** Where `docs/GOAL-EVOLUTION-READINESS-CURRICULUM.md` and this plan differ, this plan
  wins. Where this plan and plan 022 differ about a file plan 022 owns (section 6), plan 022 wins.
- This is the plan of what plan 022 calls "the parallel session"
  (`docs/plans/2026-12-09-022-feat-evolution-readiness-sims-plan.md`, section 6, on branch
  `evolution-readiness`).
- Evidence for every claim below: `docs/completion/023-PLANNING.md` (what was read, what was run, what was
  not determined) and `docs/sims/evolution-readiness/CURRICULUM-PATTERN.md` (how wildfire and flood were
  done). Claims about code were read at `30e055d` (and, for plan 022's files, at `ab23756`); nothing was run
  in a browser.

## The owner's words this plan answers (verbatim, 2026-12-09)

> The evolution readiness goal for the simulation is proceeding under another session. However, that session
> is leaving open the other side of the question. As with wildfire and floods, we wish to bring in and
> integrate the full evolution readiness curriculum activities into our new framework, leveraging the
> processes for inventorying, outfitting, and scaffolding with hazbot and the family. Based on a full
> inventory of how we have proceeded with this in these two other cases, make a plan and goal for bringing the
> evolution readiness curriculum into the framework with the same approach. The goal should be oriented such
> that the end result will echo the paired activity-pages / open exploration approach provided by the other
> two examples, adjusted as needed for the affordances of the evolution readiness curriculum and simulations,
> and should combine pages and activities as appropriate to support the type of general statements, claims,
> and scaffolding pursued in the floods and wildfires approaches. Design a goal such that you can proceed
> independently as much as possible, following and documenting your best guesses along the way, and employ
> multiple agents in parallel, including Fable agents and non-Fable agents as appropriate, in order to best
> accomplish this import and interpretation within the course of the next two Claude sessions. Maximize
> capability and efficiency, and work to make sure that browser-based testing doesn't become a roadblock to
> execution.

And, earlier the same day, through the coordinator: "We want to do this following the patterns we've used for
wildfire and flood, rather than get tied up in language of forks, etc."

So this plan uses the repo's own terms (section 1 of `CURRICULUM-PATTERN.md`): a curriculum, its members, the
authored stores and their generated tables, the `drafts` list, the situations table.

## Start here (reading order for an agent with no history)

1. This file, in full. Section 3 is what is decided, section 4 what is rejected, section 5 the best guesses
   the work proceeds on, section 8 the units.
2. `docs/sims/evolution-readiness/CURRICULUM-PATTERN.md` — the checklist from wildfire and flood, and the
   table of artefacts across the three curricula.
3. `docs/completion/023-PLANNING.md` — the evidence, the risks, the questions for the owner.
4. Plan 022, sections 1.1 (the 24 incarnations), 3 (K8 the events, K10 the state hook, K11 what is absent),
   6 (the line between the two plans) and its unit ticks; `docs/completion/022-PLANNING.md` appendix A
   ("Controls per page", "Graphs per page", "End conditions, timed events and messages": every control and
   every message string, quoted); `docs/sims/evolution-readiness/INVENTORY.md` (on branch
   `evolution-readiness`, on disk here after EC0's merge).
5. Plan 019 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`), sections 3.2 and 3.3
   (the two checklists) and "Gates (every unit)".
6. The nearest precedents in code: `apps/activity/src/curricula/geo-flood-678/index.ts` (a full curriculum),
   `apps/activity/src/curricula/geo-flood-678/lab.ts` (a curriculum whose members were PROPOSED, in
   `drafts`), `apps/activity/src/engine/external/situation-readers.ts` (a second situations reader),
   `apps/activity/src/claims/curriculum.ts` (`CLAIMS_READINGS`).
7. `tools/e2e/README.md` (browser rules; section 9 here restates them).
8. Before starting any unit: `docs/completion/023-EC*.md`, `docs/completion/023-QUEUE.md`, the ticks in
   section 8, and `git log --oneline` on `evolution-readiness-curriculum`. **Progress is read from disk,
   never from memory.** A unit is done when its box in section 8 is ticked and its note exists.

## 1. What is known (measured 2026-12-09)

### 1.1 The simulations (plan 022's, on branch `evolution-readiness`)

24 incarnations of one agent-based model, key `evolution-readiness`, page id = incarnation id, URL
`/sim/evolution-readiness/index.html?model=<id>[&seed=<n>]`. Head of `evolution-readiness` when this plan was
written: `ab23756` ("ER2 named edits the owner added"). Units ER0 and ER1 are ticked; ER2 is committed
(`8a6fba3`, `ab23756`) and its box was not yet ticked; ER3's files were in the working tree, uncommitted.
`git merge-tree --write-tree 30e055d ab23756` exits 0 (measured).

The interface plan 022 freezes at ER2's commit (its section 6), as it stands at `ab23756`:

| Item | Where | What the curriculum can rely on |
|---|---|---|
| Key and incarnation ids | `packages/contracts/src/sims/evolution-readiness.ts`: `ER_KEY`, `ER_INCARNATION_IDS` (24) | Stable ids for `params.model` |
| Events | `ER_EVENTS` (12): `ModelLoaded {model, seed, build}`, `ModelStarted`, `ModelStopped {by}`, `ModelReset`, `OrganismsAdded {species, count, button}`, `OrganismsRemoved {species}`, `ToolSelected {tool}`, `AgentInspected {species, properties}`, `AgentCarried {species, from, to}`, `ControlChanged {id, value}`, `MessageShown {text}`, `MessageClosed` | The record. `MessageShown.text` carries the model's own verdicts ("Great job! The mountains grew slowly enough so that the plants could evolve.", "You caught W white rabbits and B brown rabbits.") |
| Student acts | `ER_STUDENT_ACTS` (9) | Who acted |
| Anchors | `ER_ANCHORS` (24, by `data-testid`); per incarnation in `apps/activity/src/sims/evolution-readiness/layout.ts` | Pointing, tours, glosses |
| Regions, series (named, not yet built) | `ER_REGION_NAMES` (12), `ER_GRAPH_SERIES` (11) | Names to write against; readers arrive with ER4 |
| Pages | `apps/activity/src/sims/evolution-readiness/pages.json`: 24 pages. "The parallel session **adds** curriculum pages (`a<n>p<m>`) whose `params.model` names an incarnation; it does not remove the 24" | Where curriculum pages go |
| Fixtures | `fixtures/evolution-readiness/log-stream-{five-sunlight-one-plant,hawk-rabbit-evolution,dam-plants-rabbits}.jsonl`, `species.json`, `environments.json` | Real captured streams; species traits and environment grids as data |
| State hook (ER3, not committed) | `window.hazbotRun.modelState()`: `{model, date, season, running, counts: {<species>: {total, by: {<trait>: {<value>: n}}}}, settings}` (plan 022, K10) | The documented shape; how it enters the record is ER3's |

Absent from the adapter until plan 022 builds them: `runLifecycle`, `runData`, `runPhase`, `studentActs`
(ER3); `graphRead`, `regions` (ER4). Never in plan 022: saved runs, replay, graph control, highlight, camera.
Assigned by plan 022 to this plan: the adapter members `curriculum`, `facts`, `starterVocabulary`, `scripts`,
`predicates`, `engine`; statements, claims, wording, pedagogy, engine rules, reporting, defaults.

### 1.2 The curriculum's activity sequence — what is known, and how sure

**No export of the curriculum is on this machine**, and none may be fetched (requirement R1; plan 022
section 4, "Fetching the curriculum from a Concord host, or asking Concord" is rejected). What was found
without a Concord host:

| Source | What it gives | Strength |
|---|---|---|
| Horwitz, McIntyre, Lord, O'Dwyer, Staudt (2013), "Teaching 'Evolution readiness' to fourth graders", *Evolution: Education and Outreach* 6:21, open access, `https://link.springer.com/article/10.1186/1936-6434-6-21` (read through a web extraction on 2026-12-09; not yet saved to disk; quotations not checked against the PDF) | Ten activities, in order, with what students do in each; the project's 11 "big ideas"; grade 4; the offline classroom activities; the individual-versus-population point | High for the titles and order of activities 6 to 10 (numbered in the paper), high for 1 to 5 (order of presentation; "Activity 1 of 10" and "Activity 2 of 10" confirmed by catalogue snippets) |
| The models' own index, `interactives/index.jade` at pin `867018e` (in the clone `upstream/evolution-readiness/`) | 21 models numbered 1.1 to 4.7 | High for the order within each numbered group; it is a developer's harness, not the curriculum |
| The models' message strings (plan 022's `022-PLANNING.md`, appendix A) | "Take a Snapshot to help answer the question", "Take a picture of the graph. Then continue on." | Shows each model sat in a page that asked questions; the questions are not on this machine |
| `interactives/sepa.jade`, `mhe.jade` | `dam-plants` belongs to a "SEPA" page; `hawk-rabbit-snow` and `hawk-rabbit-brown` to an "MHE Grade 3 mockup" | These three are not in the fourth-grade sequence |

**Not known:** the page-by-page text and questions of each activity; which page of an activity embeds which
incarnation; the Teacher Edition; any Concord sequence number; whether a later web edition (a title
"Conflicting Selection Pressures" appears in one third-party catalogue) differs from the 2013 paper.

The ten activities, and the incarnation each most plausibly embeds (the mapping is **inferred** from the
paper's descriptions against each model's controls and messages; confidence in the last column):

| # | Activity (the paper's title) | What students do (the paper) | Incarnations | Confidence of the mapping |
|---|---|---|---|---|
| 1 | The Virtual Greenhouse | Test three seed types in five flowerboxes that differ in light; a bar graph counts flowering plants | `five-sunlight-one-plant`, `five-sunlight-three-plants`, `five-sunlight-three-plants-graph` | High |
| 2 | The Virtual Field | Plant in a field with a light gradient; winter kills, seeds regrow; then one plant makes six seeds, two slightly different, which can be moved to where they thrive | `field-three-plants-breed-true`, `three-sunlight` (its script makes six offspring of sizes 5,5,5,5,4,6) | High |
| 3 | Mystery Plant Adaptation | Plant one type; small inherited variation lets the population spread across the field | `field-one-plant-one-sunlight`, `field-one-plant-variation` | Medium |
| 4 | Changes in the Environment | Grow mountains gradually so the plants on each side survive | `mountain-sunlight-variation`, `mountain-sunlight-variation-chart` | High |
| 5 | Mystery Plant Mystery | Water and root type, roots hidden; buy seeds with virtual money | `five-water-three-plants`, `field-water-one-plant-variation` (its "Money remaining: $20") | High |
| 6 | The Virtual Ecosystem | Control one rabbit with arrow keys; other rabbits join | `rabbit-controllable`, `rabbit-controllable-multi` | High |
| 7 | Variations and Adaptations | Three grass varieties under different rainfall; match rabbit varieties to plants | `grass-variation`, `grass-rabbits-variation` | High |
| 8 | Natural Selection | Build a dam that dries one side; then remove it | `dam-plants-rabbits`, `dam-plants-rabbits-reverse` | High |
| 9 | Predators and Prey | Be a hawk hunting white and brown rabbits on snow; then watch the snow melt | `hawk-controllable`, `hawk-rabbit-evolution` | High |
| 10 | Experiment with Ecosystems | Form hypotheses and design experiments with grass, rabbits, hawks, foxes | `super-model-no-foxes`, `super-model-foxes-open` | High |

21 incarnations in 10 activities. Not in the sequence: `dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown`.

The project's 11 big ideas, as the paper lists them: basic needs of organisms; life cycle — birth and death;
organisms and their environments; classification of organisms; inter-specific differences; interactions
between species; intra-specific differences; adaptation/evolution; heritability of traits; reproduction;
descent with modification.

### 1.3 How wildfire and flood got their inputs, and what that means here

Both were anonymous reads of Concord's public authoring JSON in November 2026
(`CURRICULUM-PATTERN.md`, step 1). That route is closed by R1 as it stands. The owner's standing offer
(plan 006, owner's answers): "I can export for you if needed or requested." So:

- **The drop folder:** `docs/sims/evolution-readiness/inputs/`. **The file:** an Activity Player sequence
  export, `concord-sequence-<n>.json`, in the form of `docs/inputs/concord-sequence-830.json` and
  `docs/sims/flooding-model/inputs/concord-sequence-678.json` (one JSON with `activities[].pages[]` and their
  embeddables). Activity-level exports (`concord-activity-<n>.json`), a teacher guide as PDF or text, and
  saved pages are also read if present. EC0 writes `inputs/README.md` saying this.
- **"Inputs absent" is a measured precondition, not a stop.** EC0 records `ABSENT` or `PRESENT` in
  `docs/sims/evolution-readiness/inputs/STATE.json`. On `ABSENT` the work proceeds on the reconstruction of
  section 1.2, marked `PROVISIONAL` in every artefact (D11).
- **A later export is reconciled by a script, not by rework:** `scripts/er-curriculum-reconcile.mjs` (EC1)
  compares an export with `docs/sims/evolution-readiness/curriculum-provisional.json` and prints, per
  activity and page, what differs (D12).

### 1.4 What the framework needs from a third curriculum (measured)

A curriculum is data plus registrations (`CURRICULUM-PATTERN.md`, sections 1 and 2). The scheduler, the
statement card, the family's posers, the claims fold, the question, the notebook and the wording rules are
common code. What is **not** neutral, and so needs a named edit or a sibling module (section 7 lists every
place): the pedagogy scripts' per-curriculum maps; the claims machinery's reading sets; the situations
reader table; the reporting extractor tables; the tests that count keys and curricula.

Baseline gates at `30e055d` in this worktree, 2026-12-09 (load averages up to 122 while they ran):
`npx tsc --noEmit` exit 0 in all five workspaces; `npx vitest run` in `packages/contracts` 53 passed,
`packages/sim-host` 206, `packages/stage` 341; `packages/reporting` 155 passed and 1 timed out at 5 s under
load (`rules.test.ts`; 48 of 48 alone); `apps/activity` 4120 passed, 23 skipped, 1 timed out at 5 s under load
(`pa4-picker.test.ts`; 12 of 12 alone); `npm run -s test:scripts` exit 0 (310 tests, 308 pass, 2 skipped);
`node scripts/check-no-notify.mjs` exit 0; `node scripts/pedagogy-check.mjs` exit 0 (21 checks);
`node scripts/pedagogy-{surface,scaffold-wording,glosses,situations,affordances,dependencies,questions}.mjs
--check` exit 0 each.

## 2. The shape of the result

### 2.1 Pages, investigations, open exploration

Wildfire's and flood's shape is: a few simulation pages per activity, one central question per activity,
general statements that several pages bear on, and (flood) an open page where the student sets the question.
Evolution Readiness has ten short activities, each built round one or two models. Ten central questions for
fourth graders would cut the general statements into ten small pieces, and the statements worth arguing about
here are exactly those that hold **across** activities (a population changes when its place changes; an
individual does not). So the ten activities are kept as the **page sequence**, and combined into **four
investigations**, each with one central question, plus **open exploration** on the two open models:

| Investigation | Central question (PROPOSED wording, D8) | Pages (id → incarnation) | Source activities | Big ideas |
|---|---|---|---|---|
| **i1 Right plant, right place** | Why does a plant grow well in one place and not in another? | `a1p1` five-sunlight-one-plant · `a1p2` five-sunlight-three-plants · `a1p3` five-sunlight-three-plants-graph · `a5p1` five-water-three-plants | 1, 5 | needs; organisms and environments; inter-specific differences |
| **i2 Parents and young** | How can one kind of plant come to live all across a field? | `a2p1` field-three-plants-breed-true · `a2p2` three-sunlight · `a3p1` field-one-plant-one-sunlight · `a3p2` field-one-plant-variation · `a5p2` field-water-one-plant-variation | 2, 3, 5 | life cycle; reproduction; heritability; intra-specific differences; adaptation |
| **i3 Eat and be eaten** | What decides which animals and plants live and which die? | `a6p1` rabbit-controllable · `a6p2` rabbit-controllable-multi · `a7p1` grass-variation · `a7p2` grass-rabbits-variation · `a9p1` hawk-controllable | 6, 7, 9 | needs; interactions between species; intra-specific differences |
| **i4 When a place changes** | What happens to living things when the place they live in changes? | `a4p1` mountain-sunlight-variation · `a4p2` mountain-sunlight-variation-chart · `a8p1` dam-plants-rabbits · `a8p2` dam-plants-rabbits-reverse · `a9p2` hawk-rabbit-evolution | 4, 8, 9 | adaptation/evolution; descent with modification; interactions |
| **Open exploration** | The student writes it (the default), or chooses one of the four above | `a10p1` super-model-no-foxes · `a10p2` super-model-foxes-open | 10 | all |

- **Page ids follow the source activity** (`a<source activity>p<ordinal within it>`), not the investigation,
  so a later export changes a table of ordinals, not the ids' meaning. The ordinal is the model's position in
  the upstream index within that activity; it is **not** the activity's real page number, which is unknown.
- **`pageOrder` (K12, "Next page") is the paper's order**: a1p1, a1p2, a1p3, a2p1, a2p2, a3p1, a3p2, a4p1,
  a4p2, a5p1, a5p2, a6p1, a6p2, a7p1, a7p2, a8p1, a8p2, a9p1, a9p2. The two open pages are not in it (flood's
  rule: the open page stands alone, plan 021 OX-D11).
- **The investigation is what the question feature calls an activity** (`CurriculumQuestions.pages`: page →
  `i1` … `i4`; `rows`: four `CQ-E-i<n>`; `open`: `a10p1`, `a10p2`). So a student on `a4p1` and later on `a9p2`
  works under one question, and claims made with plants and with rabbits sit under it together. That is the
  adjustment this curriculum's simulations afford and flood's did not: the same general statement tested in
  two different living systems.
- **Open exploration is the curriculum's own last activity**, "Experiment with Ecosystems", in which students
  "form hypotheses" and "design experiments". The two open models are the open pages: no fixed question, the
  question written or chosen, variable chips (grass, rabbits, hawks, foxes, and removing each), statements
  offered by relevance to the question in force. No separate open page is built behind a switch, and `K13`
  `openPages` is not used (D7).
- **The three incarnations outside the sequence** stay plan 022's simulation pages and get no curriculum
  page (BG4).

### 2.2 General statements and claims

Ids `ST-E-<nnn>` (`IDEA_ID_PATTERN` in `packages/contracts/src/family.ts` already accepts the letter; C is
Connected Bio's and is not reused). Each statement is tied to one node: a knowledge node `K-LP-E-<C|P|R><n>`
(a learning point drawn from the 11 big ideas and from what a page's model can show) or a misconception node
`MC-E-<name>`. As in wildfire and flood, misconception statements are false claims posed like any other; the
student is never shown which is which, and the family's triads set a target claim against a rival.

What the bank must cover (the drafting brief for EC3; wording is the authors'):

| Strand | Kind | Example of the idea (not approved wording) | Incarnations that can test it | Evidence in the record |
|---|---|---|---|---|
| Needs and places | knowledge | A plant with big leaves makes flowers where there is little light | a1p2, a1p3, a2p1 | `OrganismsAdded` (which seed pack, where: `AgentCarried.to`, or the add's region once ER4 exists); series `flowers-by-leaf-size`; `MessageShown` on a1p1 |
| Needs and places | misconception (MN-06 "fitness means strength") | The biggest plant grows best everywhere | a1p2, a5p1 | the same; `AgentInspected.properties` |
| Roots and water | knowledge | What you cannot see (roots) can decide where a plant lives | a5p1, a5p2 | `ToolSelected info`, `AgentInspected`; `flowers-by-root-size` |
| Life cycle | knowledge | Plants die in winter; the kind lives on only through its seeds | a2p1, a3p1 | `MessageShown` (winter); `modelState().season`, counts |
| Heritability | knowledge | Young plants are mostly like their parent | a2p1, a2p2 | counts by `size` over seasons |
| Variation | knowledge | A few young are a little different from the parent | a2p2, a3p2 | `AgentInspected` (leaf size of the six); `MessageShown` ("Do all the plants have the same leaf size?") |
| Variation | misconception (MN-05 essentialism) | All plants of one kind are the same | a2p2, a3p2, a7p1 | the same |
| Population change | knowledge | Over many years the kinds of plants in a field can change | a3p2, a4p1 | `flowers-by-leaf-size` over time |
| Individual vs population | misconception (MN-02; the paper's own point) | A plant changes its leaves when the light changes | a3p2, a4p1, a2p2 | `AgentInspected` of one plant before and after; counts by size |
| Need-driven change | misconception (MN-01, MN-04) | Plants get different young because they need them | a4p1, a9p2 | variation present before the change: counts by trait before the first `ControlChanged mountains*` |
| Rate of change | knowledge | If a place changes slowly, living things there can keep up; if it changes fast, they can die out | a4p1, a4p2 | `ControlChanged mountains1…5` with times; `MessageShown` (extinct / "had time to evolve") |
| Food | knowledge | An animal that cannot find food dies | a6p1, a6p2 | `ControlChanged up/left/right/down`; `MessageShown` |
| Shared food | knowledge | More rabbits leave less grass for each | a6p2, a10p1 | series `plants`, `rabbits` |
| Fit to food and rain | knowledge | Which grass grows depends on the rain; which rabbit lives depends on the grass | a7p1, a7p2, a8p1 | `ControlChanged water-level-select`; counts by `roots`, `size` |
| Chain of effects | knowledge | Changing the water changes the grass, and that changes the rabbits | a8p1, a8p2 | `ControlChanged build-button` / `remove-button`; `by-size-top`, `by-size-bottom` |
| Being seen | knowledge | A rabbit that is hard to see is caught less often | a9p1, a9p2 | `MessageShown` ("You caught W white rabbits and B brown rabbits"); `white-rabbits`, `brown-rabbits` |
| Selection | knowledge | When the snow melts, more brown rabbits are left, because white ones get caught | a9p2 | the two series over time |
| Change in a lifetime | misconception (MN-02, MN-03) | The white rabbits turn brown when the snow melts | a9p2 | `AgentInspected`; no agent changes `color` |
| For the good of the kind | misconception (MN-08, MN-09) | Hawks eat only enough rabbits to keep things in balance | a9p2, a10p1, a10p2 | series over time; die-outs (`MessageShown`) |
| Webs | knowledge | Taking away one kind of living thing changes the others | a10p1, a10p2 | `OrganismsRemoved`; the four series |
| Inquiry (cross-cutting, existing `ST-X` nodes) | misconception (`MC-X-single-run`, `MC-X-confounded-comparison`) | One run is enough to be sure | every page with runs | runs per page |

A claim is true or false **in the model**, settled by evidence from the model's rules or behaviour, never
from outside knowledge (the repo's rule). Three properties of these models make that non-trivial and are
recorded per claim (BG9): `hawk-controllable` catches a brown rabbit always and a white one half the time by
a coin flip, not by anything drawn; `hawk-rabbit-evolution` silently tops up rabbits and hawks; mutation
rates are fixed constants. Where the model cannot show a claim, the record says `model-cannot-show`.

### 2.3 Reading level

Upper elementary (grade 4; the paper's cohorts). No reading check exists in the repo, so this plan adds one
and fixes its bar now from values on disk (D9): every statement, sign wording and central question is at
most **25 words** and **118 characters** (the maxima of `packages/contracts/src/statements/wildfire.ts` at
`30e055d`), and the **mean readability index of the Evolution Readiness statement table is at most 4.74**
(the mean of `packages/contracts/src/statements/flood.ts` at `30e055d`, the lower of the two; flood's words
were drafted "for grades 6–8"). The drafting brief (not a metric): one idea per sentence; the words a fourth
grader uses ("kind of plant", "young", "die out", "place") before the scientist's ("species", "offspring",
"extinct", "environment"), with the scientist's word introduced by a gloss, never assumed; no "evolve" or
"adapt" used of one plant or animal.

## 3. Decided (D-numbered; each with its reason)

**D1. Curriculum id `evolution-readiness-000`, folder `apps/activity/src/curricula/evolution-readiness/`.**
The convention is a name and Concord's sequence number (`wildfire-830`, `geo-flood-678`); the number is not
known. `000` says so. The id is one exported constant, `ER_CURRICULUM_ID`; the folder name carries no number,
so a later number is a one-line change.

**D2. Short name `evo` in the authored stores; statement letter `E`.** Files
`docs/pedagogy/store/authored/{lesson-evolution-readiness,misconceptions-evo,knowledge-edges-evo,
statements-evo,claims-evo,reveal-evo,dependencies-evo,gaps-evo,triads-evo,affordances-evo,questions-evo,
question-variables-evo,scaffold-wording-evo}.json`. Ids: `ST-E-nnn`, `SW-E-…`, `TR-E-…`, `MC-E-…`,
`LP-E-…`, `CQ-E-i<n>`.

**D3. Every content member is PROPOSED, by the repo's own mechanism.** The curriculum's `drafts` field lists
every content member (`statements`, `triads`, `claims`, `wording`, `starters`, `glosses`, `situations`,
`questions`, `context`), so nothing is shown to a student without `drafts=1` (plan 016 L5's precedent, the
Lab face). Authored files that carry a status carry `"status": "PROPOSED"` (the precedent of
`question-variables-flood.json`); wording rows carry `"status": "draft"`; claim, triad and dependency records
carry `"reviewed_by_owner": false`. The statement table is generated from
`docs/pedagogy/store/proposed-statements-evo.json`, whose rows have `decision: "proposed"` and a reviewer
that names the reviewing agent and model, **never the owner**. The owner's sheet
(`docs/pedagogy/review/evo-statements.md`) is generated with blank decision cells; when the owner fills it,
the existing reader (`scripts/pedagogy-review-read.mjs`) writes `approved-statements-evo.json` and a member
leaves `drafts`. No rework: the same rows, a different decision.

**D4. "Approved" without the owner means: reviewed by an independent agent, recorded, still PROPOSED.** EC4's
reviewer (Opus 5.5, which wrote none of it) marks every row against the rubric of section 8, EC4. A row the
reviewer rejects is rewritten by a Fable author and re-reviewed once; a row rejected twice is dropped with
its reason. The record is `docs/pedagogy/review/evo-statements-agent-review.md` and the `review` field of the
proposed-statements file. This is a quality step, not an approval: only the owner approves (plan 007
amendment 11: an agent's answers are "not treated as the owner's approval").

**D5. Scaffolding is the situations table with the common scheduler, not a causal engine.** The curriculum
names no `engine`; its `situations` member (K10) has rows of the kinds flood's and the Lab's have, read by a
reader of its own registered in `apps/activity/src/engine/external/situation-readers.ts` (the Lab's
precedent, plan 019 G2d). Reason: wildfire's causal engine is a hand-written policy over wildfire's facts;
flood's design rejected repeating it; the situations rows "apply to any claim".

**D6. A reading set of its own, `er-fold`, and a facts member in two layers.**
`apps/activity/src/claims/curriculum.ts` `CLAIMS_READINGS` gains `"er-fold"` (page-scoped, as the Lab's: a run
counts toward a claim only on a page of the claim's `availableOn`). The facts member
(`apps/activity/src/sims/evolution-readiness/facts/`) is a pure fold of the record:
- **Layer 1, from the events of the frozen interface (buildable now):** per page, the runs (a run opens at
  the first `ModelStarted` after a load or reset and closes at `ModelStopped {by:"model"}` or `ModelReset`;
  plan 022 K11's rule), the settings of each run (organisms added by species and button, controls changed
  with their values and order, tools used, organisms inspected and carried), and the **verdicts** read from
  `MessageShown.text` by a table of the model's own strings (EC1 extracts them from the pinned source).
- **Layer 2, from the model's state (built against plan 022 K10's documented shape; live only once ER3 is
  merged):** counts by species and trait at a pause and at a run's end; "seen enough" moments (a season
  passed, year 10 of the dam, the snow gone). One file, `facts/state-read.ts`, maps whatever record shape
  ER3 commits onto the fold's input, so a difference from K10's text is a change in one file.

**D7. Statements name the open pages directly; no `openPages` member.** A statement the open models can test
lists `a10p1` and/or `a10p2` in its `pages`. Flood needed K13 because one open page stood for three maps;
here each open page is one model.

**D8. Four central questions, one per investigation, PROPOSED** (section 2.1's wordings are the first draft;
EC3 may revise them within D9's bar; EC4 reviews them). The question feature is the common one
(`apps/activity/src/features/question.ts`); `scripts/pedagogy-questions.mjs` is generalised from flood's
constants (the recipe is in `docs/completion/020-CQ1.md`, "How wildfire and the Lab would add questions").

**D9. The reading check, with a bar fixed now.** `scripts/pedagogy-reading.mjs` (EC2) reads a list of
strings and reports, for each, words (split on whitespace) and characters, and for the list the mean of the
**readability index** `4.71 × (letters and digits ÷ words) + 0.5 × (words ÷ sentences) − 21.43`, a sentence
being a run ending in `.`, `!` or `?` followed by a space or the end (at least 1). It needs no syllable
counting, so two implementations agree. Measured with exactly this formula at `30e055d`:
`statements/wildfire.ts` 53 rows, mean 5.73, at most 25 words and 118 characters; `statements/flood.ts` 47
`words:` strings, mean 4.74, at most 23 words and 111 characters. The bar for Evolution Readiness: each
string ≤ 25 words and ≤ 118 characters; table mean ≤ 4.74. EC2's test asserts the two measured means from
the two files (so the formula is pinned to the numbers above).

**D10. Generated tables in files of their own; other curricula's bytes do not move.** Evolution Readiness
tables go to `packages/contracts/src/statements/evolution.ts`, `questions-evo.ts`,
`question-variables-evo.ts`, `claims/claim-map-evo.ts`, `claim-paths-evo.ts`, `claim-affordances-evo.ts`,
`sims/evolution-readiness-page-table.ts` (the Lab's precedent, `claim-map-lab.ts`). Shared stores that merge
every curriculum (`docs/pedagogy/store/{lesson,knowledge,misconceptions,statements,surface}.json`,
`authored/claim-kinds.json`, `packages/contracts/src/claims/claim-kinds.ts`,
`packages/reporting/src/claim-kinds.generated.ts`) may only **gain** Evolution Readiness records: gate O's
additive check (section 8) removes them and compares with the base. Reason: one added row once moved the
replay sha1, and `claim-map.ts` alone moves flood's H2 (`CURRICULUM-PATTERN.md`, lesson 4).

**D11. PROVISIONAL is written into every artefact that depends on the reconstruction.**
`curriculum-provisional.json` has `"status": "PROVISIONAL"` and, per activity and page, `evidence` and
`confidence`; `CURRICULUM.md` says so in its first paragraph; the page table's rows carry
`provisional: true`; the curriculum's title is "Evolution Readiness (PROVISIONAL sequence; no Concord
export)"; the owner's page (EC11) opens with it.

**D12. Reconciliation is a script.** `node scripts/er-curriculum-reconcile.mjs` reads
`docs/sims/evolution-readiness/inputs/` and `curriculum-provisional.json`. No export: prints `ABSENT`, exits
0. An export: for each activity and each page that embeds a model (found as `pedagogy-te.mjs` finds
simulation pages: an embed whose URL names one of the 24 incarnation ids), prints `same`, `moved`, `missing`
or `new` against the provisional table, writes `docs/sims/evolution-readiness/RECONCILE.md`, and exits 0 if
every row is `same`, 3 otherwise. What a `moved` page changes is one row of the page table and the `pages`
lists of the statements that name it; ids, statements and claims are untouched.

**D13. This plan's streams live outside `fixtures/`.** Synthetic and derived record streams for tests go in
`apps/activity/src/curricula/evolution-readiness/streams/*.jsonl`. Reason:
`apps/activity/src/evidence/stance-uncited.test.ts` counts every `fixtures/**/*.jsonl`, and plan 022 edits
that count in ER2 and ER3; a second writer would conflict on one number. Each stream uses only `ER_EVENTS`
names and the model's message strings verbatim, and is checked by this plan's own round-trip test.

**D14. The adapter is touched once, late (EC9).** Until EC9 this plan edits **no file plan 022 owns**. Tests
use `apps/activity/src/curricula/evolution-readiness/attached.ts`, which exports the registry's adapter with
this plan's members spread over it. EC9 then makes the attachment real (section 6.3), on the then-newest
merge of `evolution-readiness`. Reason: plan 022 edits `adapter.ts` and the test rows that pin the key's
capabilities in ER3 and ER4; attaching early would conflict at each of them.

**D15. No defaults profile.** `apps/activity/src/defaults.ts` gets no entry for `evolution-readiness`; the
review URL carries the switches and `drafts=1` (written out in the owner's page, EC11). Defaults are the
owner's product decision (plan 019 OD13), and `drafts=1` is in no profile by the owner's ruling (plan 020,
PA2).

**D16. Truth sources are saved inputs.** The model rules that settle a claim are quoted from
`docs/sims/evolution-readiness/inputs/model-rules/<incarnation>.md` (EC1: the relevant lines of the pinned
CoffeeScript, with file and line; the upstream licence is BSD/MIT/Apache, plan 022 section 1), and from
`fixtures/evolution-readiness/species.json` and `environments.json`. The published paper is saved as text
under `docs/inputs/papers/` with a row in `docs/pedagogy/fetch-log.tsv` (EC1; a non-Concord host).

## 4. Rejected (so it is not re-proposed)

| Rejected | Why |
|---|---|
| Fetching the sequence, the teacher guide or any page from a `concord.org` host, or asking Concord | Requirement R1; plan 022 section 4 |
| Waiting for the owner's export before starting | The owner asked for best guesses followed and documented; the reconstruction has a published source for all ten activities; D12 makes the later export a diff |
| Ten central questions, one per source activity | Section 2.1: ten small questions for fourth graders, and the general statements cut apart from the second system that tests them |
| One central question for the whole curriculum | The owner's ruling for flood is one per activity (plan 020, Q-A1); four investigations keep that grain |
| Page ids by investigation (`i1p1` …) | Plan 022's interface fixes `a<n>p<m>`; ids by source activity survive a regrouping |
| A separate open page behind a switch, and `openPages` (K13) | The curriculum already ends in two open models; D7 |
| Curriculum pages for `dam-plants`, `hawk-rabbit-snow`, `hawk-rabbit-brown` | Not in the fourth-grade sequence (section 1.2); `hawk-rabbit-brown`'s chart shows fixed numbers (plan 022 K13) |
| A causal engine for Evolution Readiness on wildfire's pattern | D5 |
| Entering statements as `approve` rows, or naming the owner as reviewer | Approval is the owner's alone (plan 007 amendment 11; plan 019 OD12) |
| A defaults profile, or `drafts=1` in one | D15 |
| Adding `evolution-readiness` to the Teacher Edition and guidance stores (`te-items.json`, `teacher-guidance.json`, `ct-evidence.json`) | They are built from a sequence JSON's Teacher Edition items; there is none. `pedagogy-check.mjs` hard-wires three modules for them; they stay three |
| Regenerating `claim-map.ts`, `claim-paths.ts` or any flood or wildfire table | D10 |
| Attaching the curriculum to the adapter at the start | D14 |
| Streams under `fixtures/` | D13 |
| Merging `flood-engine` into this branch to get plan 021's OX4 to OX9 | 69 commits of another session's unmerged work; merging into `main` is the owner's. The open pages use what `main` has (BG6) |
| Building the opening (K11), resource cards (K8), the wordless ladder (K9), the fade of pushed cards, saved runs | Each needs content or capabilities not available: no teacher resources on disk for cards; the ladder and the fade hold flood's names as constants (`engine/ladder/flood-targets.ts`, `engine/external/flood-fade.ts`); saved runs are not in plan 022. Listed as later work in EC11's note |
| Registering Evolution Readiness in the teacher dashboard (`reporting/dashboard/`) | A closed two-simulation list with key ternaries in `model.ts`; opening it is a change to shared reporting code beyond a named line. EC10 builds the extractor and proves it in Node |
| Running Playwright per unit, or waiting on the queue | Section 9 |
| Changing a model's message strings, or quoting them as our statements | Plan 022 K13 keeps them verbatim; they are the model's, and several use "evolve" of plants (BG8) |

## 5. Best guesses (the register; the work proceeds on each)

The owner is not asked. A guess is overruled by the owner writing an answer anywhere; the orchestrator then
records it verbatim in a section "Owner's answers" at the end of this plan and applies "What changes". New
guesses made during the work are appended here (BG13 onward), with the unit that made them.

| # | Guess | Why | Evidence | What changes if overruled |
|---|---|---|---|---|
| BG1 | The curriculum is the ten activities of the 2013 paper, in its order | The only published sequence found | Section 1.2 | D12's script reports the difference; `curriculum-provisional.json`, the page table and `pageOrder` change; statements keep their ids |
| BG2 | Each activity embeds the incarnations of section 1.2's table | Each paper description matches one or two models' controls and messages | `022-PLANNING.md` appendix A | Rows of the page table; `pages` lists of statements |
| BG3 | Ten activities are combined into four investigations and open exploration | Section 2.1 | Flood: 5 questions over 9 pages | `questions-evo.json` rows and its page map; no statement changes |
| BG4 | The three incarnations outside the sequence get no curriculum page | `sepa.jade`, `mhe.jade` | Section 1.2 | Rows appended to the page table |
| BG5 | Grade 4: the reading bar of D9 and the word choices of section 2.3 | The paper's cohorts | Section 2.3 | The bar's numbers in `pedagogy-reading.mjs`'s caller; rows re-drafted |
| BG6 | Base is `main` plus `evolution-readiness`; open exploration uses the question, the chips and relevance that `main` has (plan 021 OX2, OX3), not OX4 to OX9 | They are on `flood-engine` only | `git log main..flood-engine`: 69 commits | When `flood-engine` reaches `main`, a merge brings them; the curriculum's data is the same |
| BG7 | The published paper may be fetched anonymously from its publisher and saved as text | Plan 006's owner answer: "Anonymous reads are fine of pages"; the host is not Concord's; open access | Section 1.2 | The file is removed; learning points cite `023-PLANNING.md`'s quotation instead |
| BG8 | Our words never say one plant or animal "evolves" or "adapts", though the model's own messages do ("the plants could evolve") | The project's own central point (population, not individual) | Section 2.2 | Wording rows |
| BG9 | Claims are settled "in the model" even where the model fakes a mechanism (the hawk's coin flip for white rabbits; silent top-ups); such claims are flagged `model-mechanism-differs` in the claim record's `flags` and shown to the owner | The repo's rule: truth from the model, not outside knowledge | `022-PLANNING.md` appendix A | Flagged claims dropped or re-worded |
| BG10 | Review URLs, not a profile: the owner's page lists one URL per page with the switches and `drafts=1` | D15 | plan 020 PA2 | A `DEFAULTS_PROFILE` entry (one named edit) |
| BG11 | The offline classroom activities of the project (clip birds, the timeline, Fast Plants) are not represented | Not simulations; no text on disk | The paper | Resource cards in a later plan |
| BG12 | A test outside section 7's list that fails only because Evolution Readiness rows were added (its expected value differs from the received one by Evolution Readiness ids only, or by a count equal to the rows added) is edited as a named edit, marked `Plan 023, unit <id>` with its old value, and added to section 7 | Lists of pinning tests were incomplete twice (`CURRICULUM-PATTERN.md`, lesson 2); the owner's answer then was "Yes, extend" | `docs/completion/022-ER2.md` | The edit is reverted and the unit's registration with it |
| BG13 | (EC2) Lesson pages of Evolution Readiness are the keys of the authored lesson file's `pages` (page-table ids), not all 21 automatically; an empty file adds nothing to `lesson.json` | The additive test must pass with nothing added; P5 needs an inquiry and learning points per lesson page | `docs/completion/023-EC2.md` | One change in `tablePages`, `scripts/pedagogy-lesson.mjs` |
| BG14 | (EC2) Statement pages are written `lesson:E:<page id>` in the authored store; the generated table maps them to bare page ids | Flood's `lesson:F:` convention, needed by check P8 | `023-EC2.md` | Check E2 and `evoPageOf` |
| BG15 | (EC2) `drafts` lists all nine D3 content members from EC2 on, including members not yet present | A member a later unit adds is a draft from birth | `023-EC2.md` | `ER_DRAFT_MEMBERS` lists only present members |
| BG16 | (EC2) The `statements` member is attached in EC2 over the empty generated table; `questions` is wired later | The shared row type says `"approved"`; the member needs wording rows | `023-EC2.md` | — |
| BG17 | (EC2) A page's confidence copies its activity's confidence of section 1.2 | No finer evidence | `023-EC2.md` | Rows of the page table |
| BG18 | (orchestrator, after EC2) The `ST-E-` entries of `authored/claim-kinds.json` (and the regenerated `claim-kinds.ts`, `claim-kinds.generated.ts`, `docs/pedagogy/CT-EVIDENCE-MATRIX.md`) are brought forward from EC5 into EC3's merge step, with kinds the orchestrator assigns; EC4 removes the entries of dropped statements and EC5 may revise kinds | EC2 measured that with one `ST-E-` statement the existing check lines "C1 claim-kinds.json covers statements.json exactly" and "C1 ct-evidence.json" fail, so gate N would exit 1 from EC3 to EC5 | `023-EC2.md`, "Foreseeable failure at EC3" | The entries move back to EC5 and gate N between EC3 and EC5 is recorded as failing on those two lines only |
| BG19 | (orchestrator, after EC2) EC6 appends the export lines for `triads-evo.ts` and `sign-wordings-evo.ts` to `packages/contracts/src/index.ts` (section 7 named EC2, EC5, EC8 only) | The tables need an export; no unit owned it | `023-EC2.md` | EC8 appends them instead |
| BG20 | (orchestrator, after EC2) The curriculum's `questions` member is wired in EC8, which writes its wording rows; the rows are read through a cast or a new sibling type in a file of this plan's own, never by editing flood's generated type | BG16 | `023-EC2.md` | — |
| BG21 | (EC1) The paper could not be fetched anonymously (the publisher served a "Client Challenge" page); the file is absent, the failed row is in `docs/pedagogy/fetch-log.tsv`, and every learning point is `basis: "inferred"`, `inferred_from` citing `docs/completion/023-PLANNING.md` section 3 | Plan's own fallback (EC1 "Done when") | `docs/completion/023-EC1.md` | When the owner saves the paper's text, learning points are re-based `verbatim` |
| BG22 | (EC1) A model "message string" is a string literal passed to a message-box call (plus one conditional suffix in `five-sunlight-one-plant`); labels and axis titles are excluded; `mountain-sunlight-variation-chart` shares `mountain-sunlight-variation`'s model file and strings; the reconcile script matches by incarnation, activity and position | Needed to make `messages.json` and D12 checkable | `023-EC1.md` | `messages.json` and the verdict table gain rows |
| BG23 | (EC3) `scripts/pedagogy-gaps.mjs` gains the short name `E` and the group `evolution-readiness`, and `docs/pedagogy/GAPS.md` is regenerated (a named edit to a shared script that section 7 did not list) | Check P8 needs `tested_by` with `needs` while `surface.json` has no Evolution Readiness entry; check P12 then needs each marker listed once, and the generator listed three modules only | `docs/completion/023-EC3.md` | The edit is reverted and `surface.json` gains an `evolution-readiness` entry in EC3 instead |
| BG24 | (EC3) "Two statements on one node with the same relation" = same node and word overlap of at least 0.6, or the orchestrator's reading; a node may carry several statements when each is tested in a different living system | Section 2.1's point: the same general statement tested in two systems | `023-EC3.md`, `docs/completion/023-EC3/merge-parts.mjs` | Statements dropped; coverage re-checked |
| BG25 | (EC3) No learning point for "runs differ by chance" (`MC-X-single-run` serves it); "classification of organisms" is folded into `LP-E-C3`, `LP-E-C4`; need-driven change is `LP-E-C9`'s rival and is not listed on a9p2 | No page sorts organisms; rabbits on a9p2 have mutation 0 | `023-EC3.md` | Learning points and `pages` lists |
| BG26 | (EC3) Authors cite the pinned clone in `inferred_from` where `model-rules/` was thin; EC5 extends `model-rules/<id>.md` with the lines its claim records quote | D16 needs saved inputs for claim evidence; EC1's test checks every quotation against the clone | `023-EC3.md` | — |
| BG27 | (EC7) Plan 022's ER3 has not committed how model state enters the record; the fold reads it from any non-event entry that carries a K10 `state` field, and `stateOfEntry` in `facts/state-read.ts` is the one place to change. Streams hold events only; synthetic states sit in `.states.json` files beside them | D6's layer 2 | `docs/completion/023-EC7.md` | `stateOfEntry` |
| BG28 | (EC7) A paused run counts as closed (K11's paused/completed distinction is kept; a resume continues the same run) | The EC7 metric says the hawk fixture's run is "closed by the student" | `023-EC7.md` | 14 streams each gain a reset (listed in the note) |
| BG29 | (EC7) The starter vocabulary has 12 setting ids and 7 outcomes (the 27 verdicts grouped under 5, plus 2 state outcomes); verdict ids are one per distinct meaning, prompts and trailing parts of multi-part messages map to `none` | A starter names an outcome a student can say | `023-EC7.md` | EC8's starter rows |
| BG30 | (EC7) Streams quote `messages.json` strings verbatim, so `a9p1-hunt-twice` shows the "caught" message with its `#{…}` placeholders unfilled and `a6p2-more-rabbits` only the first part of a four-part message; the verdict matcher also reads the filled-in, joined text | The streams metric requires verbatim strings | `023-EC7.md` | Streams re-captured once ER3 is merged |
| BG31 | (EC7) `er-fold` has `facts: null` (as the Lab's set); one branch each was needed in `claims/runs.ts` (`erPage`), `claims/experiences.ts` (`ER_READERS`, `EXP-E-ran`) and `claims/state.ts` (graph display), each marked `Plan 023, unit EC7` | Section 7 allows exactly these | `023-EC7.md` | — |
| BG32 | (EC4; the reviewer's note calls it BG27) For a central question, rubric line 2 means "the model on its pages can answer it, with the rules named" | A question is not true or false | `docs/completion/023-EC4.md` | Questions re-reviewed |
| BG33 | (EC4; the note's BG28) A row fails rubric line 2 on a page where the model's hidden population controller makes a misconception true (`ST-E-047` on a9p2) or makes a knowledge claim false for organisms it keeps immortal (`ST-E-028` on a6p2); the fix is to remove that page from the row's `pages` | Truth is the model's, per page | `023-EC4.md` | Pages restored; the claim record flags the page instead |
| BG34 | (EC4; the note's BG29) `docs/pedagogy/review/central-questions-evo.md` is written by hand in the flood sheet's form (no generator writes it); `ST-E-041` was dropped by the author after round 1 and ids are not renumbered (49 statements, `ST-E-001` … `ST-E-050` without 041) | No generator; stable ids | `023-EC4.md` | — |
| BG35 | (orchestrator) EC8 and EC10 are started once their dependencies of section 11 are met (EC4 and EC7 for EC8; EC7 for EC10), beside EC5, on the session-2 merge `ccc32da4`; EC6 and EC9 wait for EC5. The "immediately before EC9" merge is made again only if `evolution-readiness` has moved past `1394bfd8` by then | Section 11's dependency graph; the owner's "maximize capability and efficiency" | `docs/completion/023-QUEUE.md` | — |
| BG36 | (EC10; the note's EC10-1 to EC10-6) The extractor uses only existing descriptors; completed runs follow plan 022's lifecycle and a run only paused is a pause item citable as a `runPoint`; setting dimensions are materials (organisms, seed type, rain), space (carrying, mountain, dam, steering), time (speed); no two statements compete (no node table with `competesWith`); the offer lists all 12 settings on every page; "the shared scorer" of the metric is `scorer.ts` (request builder and recorded scorer). `OFFERS` and `descriptors.ts` do not get the key (section 4), so an Evolution Readiness record can be extracted and scored but not weighed (`rate()` throws) or replayed (`replay()` stops at `OFFERS`); a test pins this | Section 4 and section 7 keep `descriptors.ts` and the dashboard closed | `docs/completion/023-EC10.md` | A later plan registers descriptors and offers; the pinning test then fails by design |
| BG37 | (EC5; its note lists twelve) The five procedure and representation statements (`ST-E-003`, `044`, `050`; `009`, `025`) are `about` entries, not claims, and their claim kinds moved to `unclassified` (`about: procedure` / `representation`); 44 claims, 28 true, 16 false, none unknown; evidence items are `{source, file, quote, clone, settles}` quoting `model-rules/*.md` (68 quotations added, BG26) or `messages.json`; `ST-E-031`, `040`, `048` are true by the rules alone; the BG9 flag is on `ST-E-028`, `042`, `043`, `045`, `046`, `047`; reveal entries are mostly `within-run`; 16 dependency edges, all inferred and order-only; Evolution Readiness checks are new functions and new check lines (the 21 old lines unchanged); one BG12 edit: `curricula/evolution-readiness/index.test.ts` (`curriculumOfClaimsSim("evolution-readiness")` was null, is the curriculum) | The claims member names the simulation's claims | `docs/completion/023-EC5.md` | Records revised; kinds restored |
| BG38 | (EC8; its note lists nine) "The common table supplies it" = `COMMON_SCAFFOLD_WORDS`, `NOTEBOOK_WORDS`, `CLAIM_CARD_WORDS`, so the `notebook` and `claimCards` lists are empty; one chip row per variable (12); **no gloss is written, because none of the eight scientist's words occurs in a statement, question or wording row**; the starter says "If I change …" with "go up / go down / stay the same"; five context decks (`er-i1` on a1p1, `er-i2` on a2p1, `er-i3` on a6p1, `er-i4` on a4p1, `er-open` on a10p1); `context.ts` and `glosses.ts` are generated; `questions.rows` is read through one cast in the curriculum's `index.ts`; `scripts/pedagogy-reading.mjs` reads all wording lists | The plan's "if and only if" gloss rule | `docs/completion/023-EC8.md` | Rows re-drafted |
| BG39 | (orchestrator, from EC8's GAP 1) `apps/activity/src/evidence/question.ts` accepts a question's activity only as `a<n>` (`/^a\d+$/`), so the investigation ids `i1` … `i4` of section 2.1 are refused by the evidence record and no question band mounts. That file is shared runtime code outside section 7 and is not edited. In the curriculum's `questions` member (this plan's own `index.ts`) the investigations are keyed `a101` … `a104` (rows' `activity` and the page map), while the stores, the page table and the ids `CQ-E-i<n>` keep `i<n>`; EC9 makes this mapping | A shared-code edit outside section 7 is a bail-out; a key in this plan's own file is not | `023-EC8.md`, "GAP 1" | The owner allows the one-line regex edit (`/^(a\d+|i\d+)$/`); the mapping is removed |
| BG40 | (orchestrator, from EC8's GAP 2) `apps/activity/src/features/question.ts` does not read the curriculum's `drafts`, so a PROPOSED question would show with `question=1` alone. That file is shared runtime code outside section 7 and is not edited. The curriculum's own `index.ts` leaves the `questions` member out unless the page URL carries `drafts=1` (decided once, at module load; present in Node, where there is no page), so no question text reaches a student without `drafts=1`; EC9 builds and tests this guard | The boundary "show content without `drafts=1`" must hold with no shared edit | `023-EC8.md`, "GAP 2" | The owner allows one `draftMembersRefusal` call in `mountQuestion`; the guard is removed |
| BG41 | (orchestrator) After the session-2 merge, `scripts/pedagogy-reveal.mjs` answers `@hazbot/sim-host/sims/evolution-readiness` with a stub while it loads plan 022's `layout.ts` for the anchors table (plain Node cannot resolve that import since ER4); EC5's check-list test finds its six lines by name, not by position (EC8 added line E8) | Both failed only on the merged tree | this plan's commit after EC5's merge | — |
| BG42 | (EC6; its note lists eleven) 26 triads `TR-E-01` … `TR-E-26` serve all 44 claims, `noTriad` empty; the third sign is `beside` in 24 and a second rival in `TR-E-05`, `TR-E-23`; **five sign wordings (`ST-E-030`, `035`, `036`, `039`, `043`) exist only because plan 008's metrics file has no width for capital G, E, L, B, so the fit check cannot measure those card wordings**; one proposal `PROP-E-R1` is the rival in `TR-E-07` (the bank has no rival for `ST-E-010`; the poser refuses a proposal sign, so that triad cannot be posed until the owner enters the statement); `ST-E-044` is `against` with truth `not-a-claim`; Evolution Readiness is not in `SIMS` of `pedagogy-triads.mjs` (own record and check line); small marked edits to `checkTriads`, `checkExperienceMapping`, `renderSheet`, `triadsOf` (an option only `buildEvoPaths` passes) and `pedagogy-reading.mjs`; EC5's paths-table test now expects 26 triads | The fit check throws on an uncaptured character; a browser capture is not a Node gate | `docs/completion/023-EC6.md` | Capture the four capitals in a browser and drop the five wordings; enter or drop `PROP-E-R1` |
| BG43 | (EC9; its note lists six, EC9-1 … EC9-6) One situations row `R-er-card`, flood's parameters; the reader raises one card each time a run closes and keeps "at most one per run" itself; claims are posed relevant-first, then in map order; 6 affordances and 21 wordless page tours (ring the page model's controls, point at the field); the `graph` affordance lists a4p1 only; `attached.ts` is kept as a re-export; `stateOfEntry` also reads ER3's `Reach` shape. **HONEST FAILURE, one "Done when" line of EC9 is NOT met and cannot be as written:** "on a10p1 with `variables: ["foxes"]` the first statement posed has foxes among its causes" — no claim in `EVO_CLAIM_MAP` has `foxes` among its causes, and a10p1's model (`super-model-no-foxes`) has no foxes. The mechanism is tested with a variable the map has: with `["removed"]` the first card is `ST-E-049` (causes include `removed`); with `["foxes"]` or none it is `ST-E-047`. The line is not loosened or reworded; EC9 is ticked on the goal statement's three metrics (45 pages, the reader test on 21 pages, five specs submitted) with this line recorded as failed. **Known gap for the browser:** the reader treats a pause as closing a run, the live statement card waits for ER3's "run completed"; on 14 of 24 streams the first card would be refused live, so `ec-statements.spec.ts` presses Pause, then Reset | The plan line was written before the claims existed | `docs/completion/023-EC9.md` | A claim with `foxes` as a cause is written for a page with foxes, or the line names `removed`; the owner decides when a run is over |
| BG44 | (orchestrator, at EC9's merge) The 21 page tours are PROPOSED, and `features/tour-mount.ts` (shared, not edited) plays a script with `tour=1` alone; `sims/evolution-readiness/scripts.ts` therefore holds the tours only when the address carries `drafts=1` (the same single read as BG40; present in Node). EC9 had followed the Lab's precedent (tours with `tour=1` alone) | The boundary "show content without `drafts=1`", read widely | `scripts.ts` | The owner approves the tours; the guard goes |

## 6. The interface with plan 022

### 6.1 Who owns what

**Plan 022 owns** (this plan does not edit, except section 6.3): `upstream.lock.json`, `patches/`,
`scripts/build-sim.mjs`, `scripts/er-*.mjs`, `tools/populations-build/`, `assets/evolution-readiness/`,
`packages/contracts/src/sims/evolution-readiness.ts`, `packages/sim-host/src/sims/evolution-readiness/`,
`fixtures/evolution-readiness/`, `apps/activity/e2e/er-*.spec.ts`,
`docs/sims/evolution-readiness/INVENTORY.md`, and in `apps/activity/src/sims/evolution-readiness/`:
`adapter.ts`, `adapter.test.ts`, `pages.json`, `layout.ts`, `incarnations.json`, `run-lifecycle.ts`,
`run-data.ts`, `run-phase.ts`, `shell/`.

**This plan owns:** `apps/activity/src/curricula/evolution-readiness/`; in
`apps/activity/src/sims/evolution-readiness/`: `facts/`, `reporting/`, `scripts.ts`, `starter-vocabulary.ts`,
`curriculum-members.ts`; `packages/contracts/src/sims/evolution-readiness-page-table.ts` and the generated
tables of D10; every `*-evo.json` and `lesson-evolution-readiness.json`; `docs/sims/evolution-readiness/
{CURRICULUM.md,CURRICULUM-PATTERN.md,curriculum-provisional.json,RECONCILE.md,inputs/}`;
`scripts/er-curriculum-reconcile.mjs`, `scripts/pedagogy-reading.mjs`, `scripts/er-additive.test.mjs`;
`apps/activity/e2e/ec-*.spec.ts`; `docs/completion/023-*`.

### 6.2 What it builds on, and how later plan 022 commits arrive

- **Base:** `evolution-readiness-curriculum` at `30e055d`, plus, in EC0, a merge of the commit of
  `evolution-readiness` chosen by this rule: the newest commit at or after `ab23756` on which gate N
  (section 8) exits 0 in this worktree after the merge; candidates are tried newest first, at most the five
  newest. If none of them passes, `ab23756` is merged and the failing tests are listed in
  `docs/completion/023-EC0.md` as "plan 022's at the base"; gate N for every later unit is then "no failing
  test outside that list". (`ab23756` holds the frozen contracts file; ER2's own note measured 3 failures at
  `8a6fba3`, which `ab23756`'s named edits address.)
- **Direction:** `evolution-readiness` → `evolution-readiness-curriculum`, only. This plan never commits on
  `evolution-readiness`, never merges into it, and never merges into `main`.
- **When:** at EC0; at the start of session 2; immediately before EC9; immediately before EC11. Only the
  orchestrator merges. A merge is kept only if gate N exits 0 on the merged tree (the same fallback rule:
  otherwise `git merge --abort`, stay on the previous merge, record the reason). Each merge is recorded in
  `docs/completion/023-QUEUE.md`'s header with both parents.
- **A conflict** can occur only in section 6.3's named lines and in `packages/contracts/src/index.ts`
  (both plans append exports). Rule: take plan 022's side of the file, re-apply this plan's named edit,
  record it.

### 6.3 The named edits to plan 022's files (EC9 only)

Plan 022 section 6 assigns these members and these page rows to this plan; each edit is marked
`Plan 023, unit EC9` in the file:

1. `apps/activity/src/sims/evolution-readiness/adapter.ts`: one import of `curriculum-members.ts` and one
   spread, `...erCurriculumMembers` (`curriculum`, `facts`, `starterVocabulary`, `scripts`), placed after
   plan 022's members.
2. `apps/activity/src/sims/evolution-readiness/pages.json`: 21 rows appended after the 24
   (`{id, title, sourceActivity, sourcePage: null, embedRef: null, params: {model}}`), none removed.
3. `apps/activity/src/sims/evolution-readiness/adapter.test.ts`: only the assertions that say `curriculum`,
   `facts`, `scripts` are absent and that there are 24 pages, each with its old value in a comment.

### 6.4 What can be done before which plan 022 unit, and what if plan 022 stalls

| Needs | Units | If it never arrives |
|---|---|---|
| Only the frozen interface at `ab23756` and the pinned clone | EC0 to EC8, EC10; EC9's Node parts; layer 1 of the facts | — |
| ER3 merged (`runLifecycle`, `runData`, the state hook's record shape) | The live path of statement cards on a run; `facts/state-read.ts`'s mapping from the real record; the queue specs that press Play | Layer 2 stays proved on the synthetic streams built from plan 022 K10's text; the specs that need a run are recorded `awaiting 022 ER3` in `023-QUEUE.md`; the unit still ticks on its Node gates |
| ER4 merged (`graphRead`, `regions`) | Tours and reveal conditions that point at a region or read a series | Affordances whose target is a region or series carry `"needs": "022 ER4"` and their tours are generated but not mounted; anchors-only tours are unaffected |
| ER5 to ER10 (art, charts, close) | Nothing | — |

Plan 022 not finishing does not fail this goal. What it leaves open is reported in `023-FINAL.md` by name.

## 7. Every place a third curriculum is registered (measured; the named edits to shared code)

No other shared file may be edited. Each edit is marked `Plan 023, unit <id>` with the old value.

**Runtime code**

| File | Edit | Unit |
|---|---|---|
| `apps/activity/src/curricula/registry.ts` | import; `CURRICULA` gains `erCurriculum` | EC2 |
| `packages/contracts/src/index.ts` | export lines for the tables of D10, appended | EC2, EC5, EC8 |
| `apps/activity/src/claims/curriculum.ts` | `CLAIMS_READINGS` gains `"er-fold"`; and, only where the fold's shape requires it, one branch each in `claims/runs.ts`, `claims/experiences.ts`, `claims/state.ts` (the Lab's `labPage` precedent) | EC7 |
| `apps/activity/src/engine/external/situation-readers.ts` | one row in `READERS` | EC9 |
| `apps/activity/src/sims/reporting-replay/replay.ts` | `EXTRACTORS` gains the key | EC10 |
| Plan 022's three files | Section 6.3 | EC9 |

**Scripts** (EC2, and EC5/EC8/EC9 for the generator each first uses): `scripts/pedagogy/lib.mjs`
(`MODULES` for the lesson and knowledge stores only), `scripts/pedagogy/ts-tables.mjs`,
`scripts/pedagogy-{lesson,graphs,surface,statements-table,statement-nodes-table,review-sheet,review-read,
sign-wordings-table,claims,reveal,claim-gaps,dependencies,triads,triads-table,claims-map-table,
claims-paths-table,affordances,questions,scaffold-wording,situations,glosses,check}.mjs`, their
`*.test.mjs`, and `scripts/index.js`. Rule for every one: the per-curriculum map or list gains an entry; the
`ST-F-` and `ST-[WX]-` tests gain `ST-E-`; nothing is removed; **the 21 lines `pedagogy-check.mjs --list`
prints today are printed unchanged and `ok`**, and new lines are added for the Evolution Readiness files.

**Added during the work (BG12, EC5):** `apps/activity/src/curricula/evolution-readiness/index.test.ts` is this plan's own; its `curriculumOfClaimsSim` assertion changed with the `claims` member.

**Added during the work (BG23, EC3):** `scripts/pedagogy-gaps.mjs` (`SHORT` and `groups` gain `evolution-readiness`) and the regenerated `docs/pedagogy/GAPS.md`, `docs/pedagogy/CT-EVIDENCE-MATRIX.md`.

**Tests that pin lists** (named edits, each only for its Evolution Readiness row or count):
`apps/activity/src/curricula/curricula.test.ts`, `parts.test.ts`, `capabilities.test.ts`,
`facts-member.test.ts`; `scripts/*.test.mjs` of the scripts above. Any other: BG12's rule.

**Not registered, by decision** (section 4): `defaults.ts`; `packages/contracts/src/opening.ts`; the
dashboard's `pipeline.ts`, `model.ts`, `view.ts`; `packages/reporting/src/descriptors.ts`;
`packages/contracts/src/claims/claim-moves.ts` (rule moves travel in the curriculum's `claims.ruleMoves`, the
Lab's precedent); `authored/ct-evidence.json`.

## 8. Units

Order: **EC0 → (EC1 · EC2) → (EC3 · EC7) → EC4 → EC5 → (EC6 · EC8) → (EC9 · EC10) → EC11.**

| Wave | Units | Worktrees | Session |
|---|---|---|---|
| 0 | EC0 | `/Users/chaddorsey/.hazbot-worktrees/evo-curr` (the integration worktree, branch `evolution-readiness-curriculum`) | 1 |
| 1 | EC1 · EC2 | `…/ec-1` (branch `ec1`), `…/ec-2` (`ec2`) | 1 |
| 2 | EC3 (four authors) · EC7 | `…/ec-3a`, `ec-3b`, `ec-3c`, `ec-3d` (branches `ec3a` … `ec3d`), `…/ec-7` (`ec7`) | 1 |
| 3 | EC4 | `…/ec-4` (`ec4`) | 1 |
| 4 | EC5 | `…/ec-5` (`ec5`) | 1 |
| 5 | EC6 · EC8 | `…/ec-6` (`ec6`), `…/ec-8` (`ec8`) | 2 |
| 6 | EC9 · EC10 | `…/ec-9` (`ec9`), `…/ec-10` (`ec10`) | 2 |
| 7 | EC11 | the integration worktree | 2 |

Each unit worktree is cut from `evolution-readiness-curriculum` at the previous wave's merge
(`git worktree add /Users/chaddorsey/.hazbot-worktrees/ec-<n> -b ec<n> evolution-readiness-curriculum`),
commits there, and is merged into `evolution-readiness-curriculum` **by the orchestrator, in unit-number
order within a wave**, only after the orchestrator has re-run the unit's Node gates itself on the unit's
branch; gate N is run again on the merged tree before the next wave is cut.

**Models.** Fable 5.2 orchestrates (EC0, EC11, every merge, every tick) and does the work where judgement
shows in what a student reads: EC3, EC6, EC8. Opus 5.5 builds pipeline, contracts, runtime and tests (EC2,
EC5, EC7, EC9, EC10) and is the independent reviewer (EC4). Sonnet 5.5 does extraction and mechanical tables
(EC1), and inside any unit the streams, sheets and bulk tests its lead hands it. Haiku 5.5 only for bulk
renames or counts. **Never raise a unit's model**: a unit that fails on its model is diagnosed in its note.
Several Fable authors at once is intended (EC3: four; EC6 and EC8 side by side).

**Every unit** writes `docs/completion/023-<unit>.md` (what was built; commands, exit codes, counts; every
pinned value changed, old and new; every best guess made, also appended to section 5; "Not verified"); ticks
its box here; commits by path (`git add -- <paths>`, never `-A`), never in
`/Users/chaddorsey/Dropbox/dev/hazbot`; message prefix `feat(023):` or `docs(023):`. **A subagent's report
is a claim: the orchestrator re-runs the unit's tests before ticking.**

**Gates (every unit; all are Node; none starts a browser):**

- **N.** `npx tsc --noEmit` exit 0 in `packages/contracts`, `packages/reporting`, `packages/sim-host`,
  `packages/stage`, `apps/activity`; `npx vitest run` exit 0 in `packages/contracts`, `packages/reporting`,
  `packages/sim-host`; `cd apps/activity && npx vitest run --maxWorkers=3` exit 0; `npm run -s test:scripts`
  exit 0; `node scripts/check-no-notify.mjs` exit 0; `node scripts/pedagogy-check.mjs` exit 0;
  `node scripts/pedagogy-{surface,scaffold-wording,glosses,situations,affordances,dependencies,questions}.mjs
  --check` exit 0 each. **Timeouts under load:** a test file whose only failures are `Test timed out` is run
  again alone (`npx vitest run <file>`), once; that result is the file's result, and both runs are recorded
  with `uptime`'s load averages.
- **F.** After `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3`:
  `git diff --exit-code -- fixtures/` (every key, plan 022's included).
- **O (others untouched).** With `B0` = EC0's merge commit and `B` = the newest merge of
  `evolution-readiness` into this branch (`B0` until a later one is made; plan 022's own changes arrive only
  by those merges): `git diff --exit-code B --
  docs/pedagogy/store/approved-statements.json docs/pedagogy/store/approved-statements-flood.json
  packages/contracts/src/statements/wildfire.ts packages/contracts/src/statements/flood.ts
  packages/contracts/src/statements/triads.ts packages/contracts/src/statements/sign-wordings.ts
  packages/contracts/src/statements/questions-flood.ts
  packages/contracts/src/statements/question-variables-flood.ts packages/contracts/src/claims/claim-map.ts
  packages/contracts/src/claims/claim-paths.ts packages/contracts/src/claims/claim-affordances.ts
  packages/contracts/src/claims/claim-prerequisites.ts packages/contracts/src/claims/claim-moves.ts
  packages/contracts/src/opening.ts apps/activity/src/curricula/wildfire-830
  apps/activity/src/curricula/geo-flood-678 apps/activity/src/curricula/connected-bio-573
  apps/activity/src/sims/wildfire-model apps/activity/src/sims/flooding-model
  apps/activity/src/sims/connected-bio-spaces apps/activity/src/sims/lab apps/activity/src/defaults.ts
  apps/activity/src/reporting packages/stage patches assets tools/e2e` is empty; the same for every authored
  file matching `docs/pedagogy/store/authored/*-{wildfire,flood,lab,bio}.json`,
  `*-{wildfire-model,flooding-model,connected-bio-spaces}.json`; the same for `apps/activity/src/engine`
  except `external/situation-readers.ts` (EC9) and new files; and, before EC9's merge, for the plan 022 files
  of section 6.1 against the plan 022 commit last merged. And `node --test scripts/er-additive.test.mjs`
  passes: for each shared store of D10, the current file with every record of Evolution Readiness removed
  (id beginning `ST-E-`, `MC-E-`, `LP-E-`, `K-LP-E-`, or `module`/`sim` equal to `evolution-readiness`) is
  deep-equal to `git show B0:<path>`.
- **P (the pins; EC0, EC5, EC9, EC11).** EC0 measures on `B0` and writes to `023-EC0.md`: the replay sha1
  (`cd apps/activity && REPLAY_OUT=<scratch>/replay.json npm run -s replay`, then `shasum`, as plan 018's "Gates" gives it), and flood's H2
  (the command of `docs/completion/020-CL1.md`, "Gates", into a fresh `ec0-root`) if
  `/Users/chaddorsey/hazbot-data/flood/analysis/` exists, else the words `H2 not measurable`. EC5, EC9 and
  EC11 measure again and the values **equal EC0's**. A difference is a bail-out (section 10).
- **R1.** `node scripts/check-no-notify.mjs` (in N), and `grep -rIl -E "concord(qa)?\.org" -- <every file
  the unit added or changed outside docs/>` prints nothing.

### [x] EC0 — base, inputs, baseline (Fable 5.2, the orchestrator; no browser)

- **Does:** merges `evolution-readiness` by section 6.2's rule; syncs the pinned clone
  (`npm run upstream:sync -- evolution-readiness`: an anonymous clone of a public github.com repository, push
  URL disabled; plan 022 ER0); measures gates N, F and P; writes
  `docs/sims/evolution-readiness/inputs/README.md` (section 1.3's drop-folder text) and `inputs/STATE.json`.
- **Done when:**
  - `git log -1 --format=%P` on `evolution-readiness-curriculum` names two parents, the second on
    `evolution-readiness` at or after `ab23756`; `B0` (this commit's sha) is written at the top of
    `docs/completion/023-EC0.md`.
  - `packages/contracts/src/sims/evolution-readiness.ts` exists and `ER_INCARNATION_IDS` has 24 entries
    (asserted by `node -e`, output in the note).
  - `upstream/evolution-readiness/interactives/index.jade` exists; `git -C upstream/evolution-readiness
    remote get-url --push origin` prints `DISABLED-no-push`.
  - `inputs/STATE.json` is `{"state": "ABSENT" | "PRESENT", "files": [...], "measured": "<date>"}`, `PRESENT`
    exactly when a file matching `concord-sequence-*.json` or `concord-activity-*.json` is in `inputs/`.
  - Gates N and F: exit codes and counts in the note (with the fallback list, if any, of section 6.2); gate
    P's two values in the note.

### [x] EC1 — sources and the curriculum inventory (Sonnet 5.5; no browser) · parallel with EC2

- **Files:** `docs/inputs/papers/horwitz-2013-evolution-readiness.txt` and a row in
  `docs/pedagogy/fetch-log.tsv`; `docs/sims/evolution-readiness/inputs/model-rules/<id>.md` (21);
  `docs/sims/evolution-readiness/inputs/messages.json`; `docs/sims/evolution-readiness/CURRICULUM.md`;
  `docs/sims/evolution-readiness/curriculum-provisional.json`; `scripts/er-curriculum-reconcile.mjs`,
  `scripts/er-curriculum-reconcile.test.mjs`, `scripts/index.js`.
- **Done when:**
  - `curriculum-provisional.json` has `"status": "PROVISIONAL"` (or `"FROM-EXPORT"` when
    `inputs/STATE.json` says `PRESENT`, in which case it is built from the export and section 2.1's table is
    reconciled by D12), exactly 10 activities numbered 1 to 10, and exactly 21 pages with the ids and
    incarnations of section 2.1, each incarnation one of `ER_INCARNATION_IDS`, each page with `evidence` (a
    path and locator) and `confidence` (`high` or `medium`).
  - `messages.json` lists, per incarnation, every message string of the pinned model source verbatim;
    `er-curriculum-reconcile.test.mjs` asserts each string occurs in
    `upstream/evolution-readiness/interactives/models/` after whitespace is normalised (the test skips,
    saying so, with no clone; this unit's run has 0 skipped).
  - Each `model-rules/<id>.md` exists for the 21 curriculum incarnations and every fenced quotation in it
    occurs in the clone at the path and line range it names (same test).
  - `CURRICULUM.md` has these headings: 0 What the curriculum is and how it was found; 1 Activities and
    pages; 1a Exact page URLs and what each model switches on; 2 Simulation pages; 3 How the experience
    progresses; 4 Simulation source and version; 5 Teacher materials; 6 Sources read, and what was not
    retrieved. Its first paragraph contains the word `PROVISIONAL`.
  - The paper's text file exists and contains the strings `Virtual Greenhouse` and
    `Experiment with Ecosystems`; or, if the publisher's page cannot be fetched anonymously, the file is
    absent, the fetch log has the failed row, and `CURRICULUM.md` section 6 says so (not a failure; learning
    points then cite `docs/completion/023-PLANNING.md` section 3).
  - `node scripts/er-curriculum-reconcile.mjs` exits 0 and prints `ABSENT` with an empty `inputs/`; the test
    feeds it a synthetic export (a fixture in the test file) that moves one page and asserts exit 3 and one
    `moved` line.
  - Gates N, O, R1.

### [x] EC2 — the pipeline takes a third curriculum (Opus 5.5; no browser) · parallel with EC1

- **Files:** section 7's scripts and their tests; `scripts/pedagogy-reading.mjs`,
  `scripts/pedagogy-reading.test.mjs`; `scripts/er-additive.test.mjs`;
  `packages/contracts/src/sims/evolution-readiness-page-table.ts`, `packages/contracts/src/index.ts`;
  `apps/activity/src/curricula/evolution-readiness/{index.ts,attached.ts,index.test.ts}`;
  `apps/activity/src/curricula/registry.ts`; the named test edits of section 7; empty-but-valid
  `authored/*-evo.json` and `lesson-evolution-readiness.json` (each `{"_about": …, "status": "PROPOSED",
  …empty lists}`).
- **Done when:**
  - `pedagogy-reading.test.mjs` passes: the mean index of the `words:` strings of
    `packages/contracts/src/statements/wildfire.ts` is 5.73 and of `flood.ts` 4.74 (two decimals), their
    maxima 25 words/118 characters and 23/111; `node scripts/pedagogy-reading.mjs --max-words 25 --max-chars
    118 --max-mean 4.74 <file>` exits 0 on a passing list and 1 on a list with one 26-word string.
  - `node scripts/pedagogy-check.mjs --list` prints the 21 lines of `30e055d` unchanged (compared with
    `git show 30e055d`'s run, saved in the note) and at least one new line naming `-evo.json`; every line
    `ok`.
  - The page table has 21 rows with section 2.1's ids, each `provisional: true`, `investigation` in
    `i1` … `i4` or `open`; `index.test.ts` asserts the ids, the 19-entry `pageOrder`, that every content
    member the curriculum has is in `drafts`, and `curriculumParts(erCurriculum)` does not throw.
  - `CURRICULA` holds five entries; `curriculumOf("evolution-readiness")` is still `null` (the adapter does
    not name it until EC9), asserted in `index.test.ts`.
  - Gates N, F, O (the additive test passes with nothing added), R1.

### [x] EC3 — learning points, misconceptions, statements, central questions (Fable 5.2, four authors; no browser) · parallel with EC7

- **Who:** one Fable author per investigation, each in its own worktree, each writing only its own part
  files `authored/parts/statements-evo-i<n>.json`, `misconceptions-evo-i<n>.json`; author **d** (i4) also
  writes the open pages' statements; author **a** (i1) also writes
  `lesson-evolution-readiness.json` (learning points `LP-E-…` from the 11 big ideas, each `basis:
  "verbatim"` against the saved paper or `"inferred"` with `inferred_from`) and `questions-evo.json` before
  the others start. The orchestrator then merges the parts into `statements-evo.json`,
  `misconceptions-evo.json`, `knowledge-edges-evo.json`, numbers the ids `ST-E-001…` in page order, removes
  duplicates across authors (two statements on one node with the same relation: keep the shorter), and runs
  the generators.
- **Brief each author gets:** this plan's sections 2 and 5; `CURRICULUM.md`; `messages.json` and the
  `model-rules/` of its pages; `docs/pedagogy/misconceptions/natural-selection.md` and `inheritance.md`;
  `statements-flood.json` and `triads-flood.json` as models of the form; D9's bar.
- **Done when:**
  - `statements-evo.json`: every record has `id` matching `/^ST-E-\d{3}$/`, exactly one of `knowledge`
    (`K-LP-E-…`, or an existing `K-LP-…` cross-cutting node) or `misconception` (`MC-E-…` or an existing
    `MC-X-…`), `pages` all within the 21 ids, `responses`, `poser`, `basis`, `source`, `inferred_from`.
  - Coverage, asserted by `apps/activity/src/curricula/evolution-readiness/coverage.test.ts`: each of the 21
    pages is in the `pages` of at least 2 statements; each `LP-E-` learning point has at least 1 statement;
    each `MC-E-` node has at least 1 statement and cites an entry id of
    `docs/pedagogy/misconceptions/natural-selection.md` or `inheritance.md` (or carries `basis: "inferred"`);
    at least 1 misconception statement on each investigation's pages; the count of statements is at most 56
    (the size of `statements-wildfire.json`).
  - `questions-evo.json`: 4 rows `CQ-E-i1` … `CQ-E-i4`, `"status": "PROPOSED"`, every one of the 19 ordered
    pages mapped to exactly one investigation, `open` = `["a10p1","a10p2"]`.
  - `node scripts/pedagogy-reading.mjs --max-words 25 --max-chars 118 --max-mean 4.74` exits 0 on the
    statements' texts, and with `--max-words 25 --max-chars 118` on the four questions.
  - No statement or question text matches `coverage.test.ts`'s `BANNED` list, which is exactly the one
    regex `/\b(it|the plant|the rabbit|the hawk|a plant|a rabbit) (evolves|evolved|adapts|adapted)\b/i`
    (BG8: one plant or animal does not evolve).
  - Gates N, O, R1 on the merged tree.

### [x] EC7 — the facts fold and the reading set (Opus 5.5; no browser) · parallel with EC3

- **Files:** `apps/activity/src/sims/evolution-readiness/facts/{fold.ts,runs.ts,settings.ts,verdicts.ts,
  state-read.ts,seen-enough.ts,index.ts}` and tests; `apps/activity/src/claims/curriculum.ts` (and section
  7's conditional branches); `apps/activity/src/curricula/evolution-readiness/streams/*.jsonl` and
  `streams.test.ts`; `apps/activity/src/sims/evolution-readiness/starter-vocabulary.ts` (the ids of the
  settings and outcomes the fold reads, which a sentence starter can name; S9); `curriculum-members.ts`
  (`facts`, `starterVocabulary`); the named test edit in `facts-member.test.ts`.
- **Done when:**
  - `streams.test.ts`: at least one stream per curriculum page (21 or more files); every entry's event name
    is in `ER_EVENTS`; every `MessageShown.text` in a stream is a string of `messages.json` for that page's
    incarnation; each stream round-trips `exportJsonl(parseJsonl(t)) === t`.
  - `fold.test.ts`: on plan 022's three captured fixtures (read from `fixtures/evolution-readiness/`,
    unedited) the fold gives, for `log-stream-hawk-rabbit-evolution.jsonl`, exactly 1 run, closed by the
    student; for `log-stream-five-sunlight-one-plant.jsonl`, 1 run with 1 `varied plants` added by `add-1`;
    for `log-stream-dam-plants-rabbits.jsonl`, 0 runs and the setting `build-button` changed once.
  - `verdicts.test.ts`: every string of `messages.json` maps to exactly one verdict id or to `none`, and
    the mapping table has no string that is not in `messages.json`.
  - `state-read.test.ts`: a synthetic `er-run/1` state of the shape of plan 022 K10 gives counts by `color`
    for `hawk-rabbit-evolution` and by `size` for `dam-plants-rabbits`; an input of another shape gives
    `null`, not a throw.
  - The facts member passes `engineFreeFacts` and `simParts` (`apps/activity/src/curricula/parts.ts`) on
    `attached.ts`'s adapter; `actions/import-graph.test.ts` passes UNEDITED (the fold reaches no page code).
  - `starter-vocabulary.ts` lists, as variables, exactly the setting ids `settings.ts` exports, and as
    outcomes exactly the outcome ids `verdicts.ts` and `state-read.ts` export (asserted by
    `starter-vocabulary.test.ts`).
  - `CLAIMS_READINGS["er-fold"]` exists; every existing test under `apps/activity/src/claims/` passes
    UNEDITED.
  - Gates N, F, O, R1.

### [x] EC4 — the independent review (Opus 5.5, reviewer; Fable 5.2 rewrites; no browser)

- **Rubric, per statement and per question** (the reviewer records `pass` or `fail` for each line, with a
  reason for a fail): (1) one idea, testable by something a student can do on a listed page; (2) true or
  false in the model as its node says, with the model rule or message that shows it named; (3) does not give
  away which it is; (4) a fourth grader's words (section 2.3), D9's bar met; (5) no first person; (6) not a
  restatement of another row; (7) names no organism or control the listed pages lack.
- **Files:** `docs/pedagogy/review/evo-statements-agent-review.md`;
  `docs/pedagogy/store/proposed-statements-evo.json`; revised `statements-evo.json`, `questions-evo.json`;
  `packages/contracts/src/statements/evolution.ts`, `questions-evo.ts` (generated);
  `docs/pedagogy/review/evo-statements.md`, `central-questions-evo.md` (the owner's sheets, generated,
  decision cells blank).
- **Done when:**
  - The agent-review file has one row per statement id and per question id of the stores, each with seven
    marks; every row in `proposed-statements-evo.json` has `decision: "proposed"`, a `reviewer` string that
    contains `Claude Opus 5.5` and does not contain the owner's name, and `review.marks` with no `fail`;
    every statement the reviewer failed twice is absent from the stores and listed in the note with its
    reason.
  - `evolution.ts` is what the generator writes (run twice, identical bytes; `--check` exits 0) and holds
    exactly the rows of `proposed-statements-evo.json`; its exported table is named
    `EVO_PROPOSED_STATEMENTS`.
  - EC3's coverage test and reading check pass UNEDITED on the revised stores.
  - `grep -c "approve" docs/pedagogy/store/proposed-statements-evo.json` is 0; no file
    `approved-statements-evo.json` exists.
  - Gates N, O, R1.

### [x] EC5 — claim records, reveal, dependencies, the map (Opus 5.5; no browser)

- **Files:** `authored/{claims-evo,reveal-evo,dependencies-evo,gaps-evo}.json`; `authored/claim-kinds.json`
  (gains the `ST-E-` entries); generated `claims/claim-map-evo.ts`, `claim-paths-evo.ts`,
  `claims/claim-kinds.ts`, `packages/reporting/src/claim-kinds.generated.ts`; the owner's sheets
  `docs/pedagogy/review/{claims-evo,reveal-evo,dependencies-evo,gaps-evo}.md`; the curriculum's `claims`
  member (`reading: "er-fold"`).
- **Done when:**
  - One claim record per statement of `EVO_PROPOSED_STATEMENTS` (or an `about` entry with its label);
    every `trueInModel` of `true` or `false` has an evidence item with `settles: "model"` whose `quote`
    occurs in a file under `docs/sims/evolution-readiness/inputs/` or `fixtures/evolution-readiness/`; every
    other is `"unknown"` with `settles: "model-cannot-show"`; `reviewed_by_owner` is `false` on every
    record; claims that rest on a mechanism the model fakes carry the flag `model-mechanism-differs` (BG9).
  - One reveal entry per claim; every page it names is one of the 21; every event it names is in
    `ER_EVENTS`, every control in `ER_ANCHORS`, every series in `ER_GRAPH_SERIES`, every region in
    `ER_REGION_NAMES` (asserted by the reveal script's check for `evo`); each entry says which facts layer it
    needs (`events` or `state`).
  - `pedagogy-check.mjs` exits 0 with its G1, G3, G2, G4, G6 and G8 lines naming the `-evo` files, `ok`.
  - `claim-map-evo.ts` and `claim-paths-evo.ts` are what the generators write (twice, identical bytes).
  - `apps/activity/src/curricula/evolution-readiness/paths.test.ts`: for each of the 21 pages, replaying
    that page's stream(s) through the claims fold with the `er-fold` set yields, for at least one claim of
    that page, a state other than its initial one (so no page is silent by construction;
    `CURRICULUM-PATTERN.md`, lesson 7).
  - Gates N, F, O, P, R1.

**Session 1 ends here** (or wherever the session's context ends: every unit above leaves the tree
self-consistent and ticked or not ticked). What is on disk then: the provisional curriculum, the registered
curriculum object with `pages`, `pageOrder`, `statements`, `questions`, `claims` in `drafts`, the facts
fold, all stores PROPOSED and checked. Session 2 starts from the goal statement and this file.

### [x] EC6 — the family: triads and sign wordings (Fable 5.2; no browser) · parallel with EC8

- **Files:** `authored/triads-evo.json`; generated `packages/contracts/src/statements/triads-evo.ts`,
  `sign-wordings-evo.ts`; `docs/pedagogy/review/triads-evo.md`; the curriculum's `triads` and
  `statements.signWordings`.
- **Done when:** every claim record is served by a triad or carries a `noTriad` reason (the G13 rule); each
  triad has a target, a rival and a companion with stances from `target`, `against`, `beside`,
  `untestable`; no sign wording contains a whole word `I`, `me`, `my`, `we`, `our`, `us`
  (`pedagogy-triads.mjs`'s `firstPersonIn`); every sign wording passes `pedagogy-reading.mjs --max-words 25
  --max-chars 118`; `pedagogy-check.mjs` exits 0 with G13 naming `triads-evo.json`;
  the fit check `apps/activity/src/features/sign-length.ts` exports reports a fit for every statement and
  sign wording in the `stagger` layout (a new test, `curricula/evolution-readiness/sign-fit.test.ts`;
  `sign-length.test.ts` UNEDITED); `"approved"` is `false` on every triad. Gates N, O, R1.

### [x] EC8 — the words of the scaffolding (Fable 5.2; no browser) · parallel with EC6

- **Files:** `authored/scaffold-wording-evo.json` (the row groups flood's file has that this curriculum
  uses: `questionWords`, `notebook`, `claimCards`, `prove`, `starters`, `context`, and the situations rows'
  words), `authored/question-variables-evo.json`, `authored/glosses-evo.json`; generated
  `packages/contracts/src/statements/{scaffold-words-evo,question-variables-evo}.ts`;
  `apps/activity/src/curricula/evolution-readiness/{glosses.ts,context.ts}`;
  `docs/pedagogy/review/{scaffold-wording-evo,glosses-evo,activity-context-evo}.md`.
- **Done when:** every row has `"status": "draft"`; for every row id of `scaffold-wording-flood.json` in the
  groups `questionWords`, `notebook`, `claimCards` and `prove` there is a row with the same id suffix here
  or the common table already supplies it (asserted by `wording-cover.test.ts`, which lists the ids from
  flood's file at `B0`); a starter row exists for every id of EC7's `starter-vocabulary.ts` and for no other id; `question-variables-evo.json` has `"status": "PROPOSED"`, one entry per starter variable, every
  stem matching `/^[a-z0-9]+( [a-z0-9]+)*$/`; one gloss per scientist's word the statements use
  (`wording-cover.test.ts` holds the list: species, offspring, extinct, environment, population, trait,
  predator, prey — each gloss present if and only if the word occurs in a statement, question or wording
  row); one context deck per investigation and one for the open pages; every student-facing string passes
  `pedagogy-reading.mjs --max-words 25 --max-chars 118`; `pedagogy-{scaffold-wording,glosses,questions}.mjs
  --check` exit 0. Gates N, O, R1.

### [x] EC9 — wiring: situations, starters, tours, attachment (Opus 5.5; specs written, not awaited) · parallel with EC10

- **Before it starts:** the orchestrator merges `evolution-readiness` (section 6.2).
- **Files:** `apps/activity/src/curricula/evolution-readiness/situations.ts`;
  `apps/activity/src/engine/external/er-situations-reader.ts` and its test; `situation-readers.ts` (one
  row); `apps/activity/src/sims/evolution-readiness/{scripts.ts,curriculum-members.ts}`;
  `authored/affordances-evo.json`, generated `claims/claim-affordances-evo.ts`,
  `docs/pedagogy/review/affordance-tours-evo.md`; section 6.3's three edits; the named rows of
  `curricula/capabilities.test.ts`, `curricula.test.ts`, `parts.test.ts`;
  `apps/activity/e2e/ec-{pages,question,statements,open,tours}.spec.ts`.
- **Done when:**
  - `curriculumOf("evolution-readiness")` is the curriculum; the adapter's page list has 45 pages (24 + 21);
    `capabilitiesOf(SIMS["evolution-readiness"])` is pinned row by row in `capabilities.test.ts`, each
    feature `on`, or `off` with a `missing` list that names only members section 4 leaves out or plan 022
    units not merged.
  - `er-situations-reader.test.ts`: for each of the 21 pages, driving the reader with that page's stream
    yields at least one statement posed after the stream's first closed run and none before it
    (`CURRICULUM-PATTERN.md`, lesson 8), never more than the row budget (`maxCards 1` per run), and only
    statements whose `pages` include the page; on `a10p1` with a `question-set` entry whose `variables` is
    `["foxes"]`, the first statement posed has `foxes` among its claim's `causes`.
  - Every affordance of `affordances-evo.json` has a wordless tour whose every target is in `ER_ANCHORS` (or
    is a region or series and carries `"needs": "022 ER4"` when the merged adapter has no `regions` or
    `graphRead`); `pedagogy-check.mjs` exits 0 with G14 naming it; one page tour per curriculum page in
    `scripts.ts`, each ending in `goHome`.
  - `no-key-tests.test.ts` passes UNEDITED.
  - The five `ec-*` specs exist, import from `tools/e2e/fixtures.ts`, and each `test` that needs a plan 022
    capability absent from the merged adapter is `test.skip` with the reason `awaiting 022 ER<n>`;
    `npx tsc --noEmit` covers them. **Queue submission Q1 is made (section 9) and not awaited.**
  - Gates N, F, O, P, R1.

### [x] EC10 — the reporting extractor (Opus 5.5; no browser) · parallel with EC9

- **Files:** `apps/activity/src/sims/evolution-readiness/reporting/{extractor.ts,dimensions.ts,offers.ts}`
  and tests; `apps/activity/src/sims/reporting-replay/replay.ts` (one entry) and its test's named row.
- **Done when:** the extractor satisfies `packages/reporting/src/interfaces.ts` (tsc); on each of the 21
  pages' streams extended with one `statement` entry and one stance, it yields at least one evidence item
  and the shared scorer (`packages/reporting`) runs without a throw; the existing reporting tests pass
  UNEDITED apart from the one named row; the dashboard's files are unchanged (gate O). Gates N, F, O, R1.

### [x] EC11 — the owner's page, the final queue run, close (Fable 5.2, the orchestrator)

- **Before it starts:** the orchestrator merges `evolution-readiness` (section 6.2).
- **Files:** `docs/completion/023-review/index.html` (one page for the owner: PROVISIONAL at the top; the
  page-and-investigation table; every statement with its node, pages, the reviewer's marks and a blank
  decision; the four questions; the triads; the flagged claims of BG9; section 5's best guesses with what
  each changes; one review URL per curriculum page with its switches and `drafts=1`; the questions of
  `023-PLANNING.md`); `docs/sims/README.md` (a section "State after plan 023");
  `docs/completion/023-FINAL.md`.
- **Done when:**
  - `index.html` contains every id of `EVO_PROPOSED_STATEMENTS`, the four `CQ-E-` ids and 21 URLs matching
    `sim=evolution-readiness&page=a\d+p\d&.*drafts=1` (asserted by `scripts/er-review-page.test.mjs`); it
    loads no external resource (no `http` in a `src` or `href`).
  - `node scripts/er-curriculum-reconcile.mjs` is run and its output is in `023-FINAL.md`.
  - Gates N, F, O, P, R1 on the final commit.
  - **Queue submission Q2 is made** (section 9). `023-FINAL.md` records `QUEUE: PASSED` with the summary
    file's lines, or `QUEUE: OPEN` with the summary and status files' contents as they stand and the list of
    specs not yet passed. **Either closes the goal.**
  - `023-FINAL.md` lists: every unit with its tick; every `awaiting 022 ER<n>` item; every best guess;
    what was left out by section 4; anything that failed honestly. **Nothing is merged into `main`.**

**After the close (2026-12-09):** `scripts/er-additive.test.mjs`, named in gate O and in sections 6.1 and 8, was
retired 2026-12-09 after the merge into `main`, at the owner's word: its job (proving plan 023 only added records to the shared stores) ended at the merge, and a fixed base commit fails on the next legitimate change to another curriculum's stores. Gate O's other half (no file of another curriculum differs) needs no test file.

## 9. Browser runs (`tools/e2e/README.md` governs; restated)

Browser testing cannot block this plan, by construction:

1. **Node gates tick a unit; queue gates never do.** Every "Done when" above is a Node check, except the
   two lines that say a queue submission "is made". No Node gate reads a queue result, so there is no order
   in which a wait can stall a unit.
2. **What is proved in Node:** tables and generators (byte identity); the facts fold on plan 022's captured
   streams and on this plan's synthetic ones; every page's path through the claims fold and the situations
   reader; the curriculum object against `curriculumParts`; wording, reading level, coverage; the extractor.
   jsdom tests (vitest) cover the question, the statement card and the notebook mounting with this
   curriculum's members (as `features/*.test.ts` do for flood).
3. **One live browser, optional, never waited for:** to look at a page, one tab on this worktree's Vite dev
   server (`PORT=5391`), only while `/tmp/hazbot-e2e.lock` is free and `pgrep -f "bin/playwright test"`
   finds nothing; if the lock is held, skip the look and go on. Looking is not a metric.
4. **Playwright only through `tools/e2e/run-queue.sh`, in exactly two batched submissions (N = 2):**
   - **Q1** at the end of EC9: `ec-pages ec-question ec-statements ec-open ec-tours`. (Nothing a browser
     could show exists before EC9 attaches the curriculum, D14; so session 1 submits nothing.)
   - **Q2** at EC11: the five `ec-*` specs with `GROUP=1`, plus UNEDITED `er-boots`, `sim-boots`,
     `flood-boots`, `lab-boots`.
   Each is submitted from the integration worktree as a background command
   (`cd apps/activity && PORT=5391 ../../tools/e2e/run-queue.sh ec-q<n> <specs>` with `run_in_background`),
   and the orchestrator goes on at once to the next unit. At most 2 re-submissions in the whole goal, each
   only after a diagnosed fix.
5. **The ledger:** `docs/completion/023-QUEUE.md`, one row per spec: `written`, `submitted <time>`,
   `passed`, `failed <reason>`, `awaiting queue`, `awaiting 022 ER<n>`. It is updated when a background
   command's notification arrives, and at the start of each wave from
   `/tmp/hazbot-e2e/e2e-ec-q<n>-summary.txt` and `-status.txt`. A spec that fails is diagnosed in the
   owning unit's note and fixed in Node first.
6. **If the queue never frees:** the runner gives up a spec after 4 h (`NOT RUN`). The rows stay
   `awaiting queue`, `023-FINAL.md` says `QUEUE: OPEN` with the files as evidence, and the goal is complete.
   The owner, or a later session, runs Q2's one command.
7. Specs import `test` and `expect` from `tools/e2e/fixtures.ts`; wait on conditions, never fixed sleeps;
   press only what a student would; every URL carries `drafts=1`. If the queue rewrites a committed
   screenshot, restore it with `git checkout -- <path>`.

## 10. Boundaries and bail-outs

**Do not:**
- Push, add a remote, deploy; open an issue, pull request or comment anywhere; run `gh` against
  `concord-consortium`; request any `concord.org` or `concordqa.org` host by any tool, test or agent
  (including a web-fetch agent); contact Concord staff. Put a Concord host name in any file under `apps/`,
  `packages/`, `scripts/`, `fixtures/` or `assets/`.
- Commit in `/Users/chaddorsey/Dropbox/dev/hazbot`; commit on or merge into `evolution-readiness`; merge
  into `main`; merge `flood-engine` or any branch but `evolution-readiness` and this plan's unit branches.
- Edit a file plan 022 owns (section 6.1) outside section 6.3; edit shared code or a pinned test outside
  section 7 and BG12.
- Change wildfire, flood, Connected Bio or the Lab: their authored stores, approved-statement files,
  generated tables, curricula, adapters, fixtures, specs, defaults; `packages/stage`, `assets/`,
  `apps/activity/src/engine` (but the one row of `situation-readers.ts` and new files), `tools/e2e/`.
- Mark anything approved by the owner: no `approve` or `edit` decision, no owner's name as reviewer, no
  `reviewed_by_owner: true`, no `"status": "APPROVED"`, no member left out of `drafts`.
- Add a defaults profile, or show any Evolution Readiness content without `drafts=1`.
- Change a model's behaviour or message strings; write a patch.
- Call a model API from product code; spend money.
- Run `playwright test` except through `tools/e2e/run-queue.sh`; wait idle on the queue.
- Ask the owner a question mid-flight: a decision the work needs is a best guess in section 5, or a
  bail-out below.

**Bail out and report — do not decide:**
- Gate P's replay sha1 or H2 differs from EC0's value, or gate O shows a changed byte in another
  curriculum's file, and the cause is not removed by reverting this plan's own last change.
- A unit can pass only by editing a file plan 022 owns outside section 6.3, or shared runtime code outside
  section 7 (a failing existing test that BG12's rule does not cover is **not** a bail-out: it is diagnosed
  and the registration that caused it is withdrawn).
- The work would change what wildfire, flood, Connected Bio or the Lab show a student, or their product
  shape.
- An owner's answer, once given, contradicts a unit already built in a way section 5's "What changes" does
  not cover.
- Anything would cost money, contact Concord, or need a Concord host.
- `evolution-readiness` at `ab23756` cannot be merged at all (the merge conflicts).

Anything else that fails: diagnose it in the unit's note and continue with the units that do not depend on
it. An honest failure is a written reason with evidence, never a loosened metric.

## 11. Two sessions

One goal statement covers both; it simply continues, because progress is read from disk.

| Session | Units | "Done" at its end |
|---|---|---|
| 1 | EC0, EC1, EC2, EC3, EC7, EC4, EC5 (no queue submission) | Ticked boxes for those units; `evolution-readiness-curriculum` holds the provisional curriculum, the pipeline registration, the PROPOSED and reviewed statement table, the claims map, the facts fold; gates N, F, O, P exit 0 on its head; no unit worktree holds unmerged work that is not named in a note |
| 2 | merge of `evolution-readiness`; EC6, EC8, EC9, EC10, EC11 (Q1, Q2) | Every box ticked or its failure written; `023-FINAL.md` with `QUEUE: PASSED` or `QUEUE: OPEN`; the owner's page |

A session that ends mid-unit leaves that unit's worktree with a `WIP` commit (`wip(023): <unit> …`) and a
line in its note saying what is done; the next session reads the note, re-runs the unit's gates, and
finishes or restarts the unit. The dependency graph: EC0 → EC1, EC2; EC2 → EC3, EC7; EC1 → EC3, EC7; EC3 →
EC4 → EC5; EC5 → EC6; EC4 → EC8; EC5, EC7, EC8 → EC9; EC7 → EC10; all → EC11.

## 12. Not verified

- **Nothing here was run in a browser**, and no Evolution Readiness page was looked at by this plan.
- The paper was read through a web extraction; its quotations (titles, big ideas) were not checked against
  the publisher's PDF. EC1 saves the text and the learning points are checked against it.
- That each pedagogy script can take a third entry without changing its output for the first two: read in
  code for `pedagogy-claims.mjs`, `-questions`, `-graphs`, `-statements-table`; not run. D10, gate O and the
  "21 lines unchanged" metric are the guard.
- That the common scheduler accepts rows from a reader other than flood's and the Lab's without change:
  the Lab's reader is the precedent (`situation-readers.ts`); not run for a third.
- That `CLAIMS_READINGS` can take a fourth set with no change to `claims/runs.ts`, `experiences.ts`,
  `state.ts`: section 7 allows one named branch each if not.
- The shape in which plan 022's ER3 writes model state into the record: only K10's text exists.
- Whether H2 can be measured on this machine by this session (it reads the owner's flood data outside the
  repo). Gate P handles both cases.
- Whether the mapping of activities to incarnations (BG2) matches the real pages. Only the owner's export
  can settle it.
