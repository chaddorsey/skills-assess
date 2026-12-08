---
title: "feat: the Lab water model beside the Flood Explorer, linked: a mechanism tested in one model, its consequence in the other (adapter, stage and switching, recording, facts, claims, tours, scaffolding)"
type: feat
status: L0 done (merged to main 2026-12-06); O2 to O6 answered 2026-12-06 (section 7a); units L1 onward REWRITTEN on plan 019's common API at `ac9b84a` (section 6b, 2026-12-07), which supersedes the old L1 to L10 of section 6; this plan doc governs, not any goal statement
date: 2026-12-05
---

# Plan 016: the Lab water model beside the Flood Explorer, linked

**DRAFT, written 2026-12-05 by a planning agent (Claude Opus 5.5) for the orchestrator (Claude Fable 5.2), from
read-only research in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/claims-map`, branch
`flood-chooser`, HEAD `4989e27`. Nothing in it has been executed. It governs nothing until the owner approves it; after
that, where this document and a goal statement differ, this document wins, and where it and the code differ, the code
is the fact and the difference goes in a completion note.**

**The goal in one sentence:** let a student test a flood mechanism (saturation, runoff) in the module's Lab water
model, which shows it, and connect that observation to a Flood Explorer run that shows its consequence at town scale,
with both models on one stage, one record, and Hazbot and the family supporting the move between them without ever
operating either model.


**Where the Lab water model's source is (found 2026-12-05 by the orchestrator, after the owner wrote "*probably*
it's inside here: https://github.com/concord-consortium/lab").** Read from GitHub's public pages without signing in
(repository listings, three files, `git ls-remote`); nothing was cloned or built. It is three layers in three public
repositories of `concord-consortium`:

1. **The Lab framework**: `lab` (licence MIT; `master` and `production` both at `79ef76bbc0f8`, tag `v1.17.5`). It
   provides `embeddable.html` and the model type `iframe-model` (`src/lab/models/iframe`). It does NOT hold the water
   interactives (`src/interactives/` there has ten others).
2. **The interactive definitions**: `lab-interactives-site` (licence MIT per its `license.md`; `master` at
   `d1942de00d4b`, last pushed 2025-09-17): `src/interactives/water/water-table.json` and
   `src/interactives/water/water-permeability.json` (beside `water-1..8.json` and `water-master.json`). Both declare one
   model of type `iframe-model` whose `modelOptions.url` is
   `//models-resources.concord.org/agentscript/water/lab-embeddable.html#greenSoil=true`, with
   `rainProbability: 0.5`, `evapProbability: 0`, `controls: {wells, water, draw, remove: false}`, and `template`
   `state/low-res/water-table-low.json` (water-table) or `state/low-res/permeability.json` (water-permeability).
   Components: `followRainButton`, `rainSlider`, `playback`, and on water-table only `templatePulldown`: the same ids
   the logs hold (B4).
3. **The water model itself**: `agentscript-models` (`master` at `bf713f1392aa`, last pushed 2022-10-19), directory
   `water/`: `lab-embeddable.html`, `js/water-model.coffee`, `js/lab-integration.coffee`, `js/water-controls.coffee`,
   and `state/low-res/water-table-low.json`, `water-table-medium.json`, `water-table-high.json`, `permeability.json`.
   It is CoffeeScript on the AgentScript library, a git submodule (`lib/agentscript` →
   `concord-consortium/agentscript`, default branch `gh-pages`, **licence GPL-3.0**, last pushed 2014), with
   `lib/iframe-phone` as the channel to the Lab frame.

Not established: **`agentscript-models` shows no licence** (no licence file found at its root; GitHub reports none),
and its engine is GPL-3.0: the owner's call before it is pinned (decision O1). Which commits the production site and
the `branch/no-fingerprint` build of activity 3 were built from; whether `models-resources.concord.org` serves
`agentscript-models` at `bf713f1392aa`; whether the 2014 CoffeeScript toolchain still builds. Unit L0 measures these.
So L0 pins three repositories, not one, and the thing our record must read (water-table height, where water goes) is
in `water-model.coffee`, behind two nested frames (our page → Lab's `embeddable.html` → the AgentScript page), unless
we embed the AgentScript page directly and drive it over `iframe-phone` ourselves, which L0 should evaluate first: it
would drop two of the three layers.

**The owner's go-ahead for unit L0, 2026-12-05.** After the orchestrator reported the three repositories, that the
water model's repository shows no licence and its engine is GPL-3.0, and that embedding the AgentScript page directly
(skipping the Lab shell) might drop two of the three layers, the owner wrote, verbatim: "Are we done with browser work
on the rest of our integration? If the queue is open, then we might want to pugh forward with this lab model work.
We're fine to use the code for this work. Definitely investigate the direct embedding if that will save time/effort
and still meet our goals." So: decision O1 is answered for the purpose of this work (the code may be used; pin it
from the three public repositories); **unit L0 may start**, and its first task is to evaluate direct embedding of the
AgentScript water page against embedding Lab's `embeddable.html`, choosing direct embedding if it saves effort and
still meets the goals (the same controls a student had; our record can see what the student did and, if possible,
what the model showed; Hazbot can point at its controls). The other owner decisions (O2 to O6) are still open, so
units after L0 do not start. L0 runs in its own worktree `~/.hazbot-worktrees/lab-model`, branch `lab-model`, cut from
`flood-chooser`.

**Orchestrator's note, 2026-12-05 (Claude Fable 5.2), added when placing this draft.** The draft was written before
`docs/analysis/flood-data/B4-lab-model.md` existed (commit `0426a4e`); wherever the text below marks a use of B4 as
pending, read B4 first. Its measured facts that bear on this plan: the Lab model's controls as students used them are a
rain slider on both placements, a starting water level (low, medium, high) on a2p5 only, and "Follow water droplet" on
both, with no surface or permeability control (on a3p2 the farm and the pavement are both on screen); nothing the model
shows is logged; 247 of 257 students ran it on a2p5 and 244 of 245 on a3p2; on a2p5, 99 students compared two runs
differing in exactly one control, on a3p2 only 6, where 120 ran once and changed nothing (median 25 s); after the a3p2
Lab model, 105 students never ran the Flood Explorer page that shows the consequence. The draft has not been reviewed
line by line by the orchestrator.

## Start here (reading order for an agent with no history)

0. **For any unit after L0, start at section 6b** ("Units L1+ rewritten on plan 019's API"), which carries its own
   reading order. The old L1 to L10 in section 6 are superseded and kept only as a record.
1. This document, all of it. Then "Standing rules" and "Bail-outs" twice.
2. Plan 015, whole: `docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`, especially its sections
   "Owner's direction on evidence from unfinished runs" (evidence tiers exposed / attended / attested), "Owner's
   decision on how the product reads seen-enough evidence" (options 1 and 3), "Owner's answers on the five new claims"
   and "Owner's approval of the new statements, and the Lab water model". Stage E of plan 015 decides the flood
   engine's steps 3 and 4; this plan does not.
3. The analysis documents, aggregates only: `docs/analysis/flood-data/A0-profile.md` (section 4: the Lab water model's
   counts), `A1-questions-to-claims.md` (sections 1, 5, 6), `B1-replay.md`, `B2-interactions.md`, `B3-claims-map.md`,
   `C1-keyed-items.md` (item 22290). `B4-lab-model.md` does **not exist** at this plan's writing (its SQL is being written:
   `tools/flood-data/b4-vocab-keys.sql`, `b4-vocab-values.sql`, `b4-transitions.sql`, untracked); every use of it below
   is marked **pending B4**.
4. The precedent for adding a simulation: plan 004 (`docs/plans/2026-11-30-004-feat-sim-adapter-and-flood-plan.md`,
   K1 to K11 and units S0 to S13), `docs/GOAL-SIMS-S0-S13.md`, completion notes `docs/completion/S3.md`, `S11.md`,
   `M3b.md`; `docs/sims/README.md`; `patches/README.md`; `upstream.lock.json`.
5. The closest precedent for two frames at once: plan 005's replay viewer, `apps/activity/src/features/replay.ts`, and
   its measured costs in `docs/completion/V8.md` and `docs/completion/M4b.md`.
6. The newest completion note on the base branch for the current gate counts and the replay sha1 (at plan 014's E1 it
   was `12bd3575be05cb93bae6d8647ed61e31be975f00`, `docs/completion/014-E1.md`; read the newest, do not copy this).

## Why this plan exists

### The owner, 2026-12-05, verbatim

"approve all the seven drafted statements; use option 3 for now, but do the measuring and also draft a plan for
including and linking the Lab model to the flood explorer including design and integration of Hazbot and family
tour/supports/claims/scaffolding derived from what we know from the curriculum and logs and plans for how to integrate
comparison and switching into the UI."

### What "option 3 for now" settled, and what this plan adds

Recorded in plan 015, "Owner's approval of the new statements, and the Lab water model". The three choices put to the
owner were: (1) state only; (2) bring in the Lab water model as a second place to test, linked to a Flood Explorer run
that shows the effect; (3) use what the Flood Explorer already draws as a proxy. Settled for now: saturation (ST-F-034)
is read from the Flood Explorer's gauge cross-section water-table line ("it's intended as a proxy for that"); runoff on
pavement (ST-F-035) and a levee raising the bank (ST-F-036) are stateable and askable, never posed on a sign as
testable (the owner's TR-F-05 ruling, "Take out mechanism that can't be proven correct", applied through the
`mechanism` convention of `docs/pedagogy/store/authored/triads-flood.json`: "A true mechanism no run shows is on no
sign"). **This plan is option 2, as a design for the owner.** It does not replace option 3; it adds a place where
the mechanism itself is visible.

## Current state, with evidence

### What the module does with the Lab water model (read from the authoring)

The authoring copy is `docs/sims/flooding-model/inputs/concord-sequence-678.json`, identical to the data folder's
`authoring/sequence_678.json` (A1, "Sources"). Two pages embed a Lab interactive; neither has a Flood Explorer:

| Page | Interactive (`ref_id`) | URL | Page text and questions (authoring) |
|---|---|---|---|
| a2p5 "Water Model" | `103720-MwInteractive` | `https://lab.concord.org/embeddable.html#interactives/water/water-table.json` | "How does precipitation affect the water table in and around a river? Run the model below. Try different starting water levels." 22290 (MC, key "both near and in the river increases"); 22291 (image: snapshot "when the river floods", circle the water table); 22292 (OR: "explain why rain can no longer be absorbed into the ground when flooding occurs"; exemplar "the ground is already saturated with all the water it can hold, and the water table rises above the ground level"); 22293 (OR: how the water table's height contributes to flooding; exemplar "the ground will be able to absorb less of the water before it becomes saturated"). A static picture: "water fills the spaces between sediments in the land below the water table". |
| a3p2 "That's how we flow" | `103723-MwInteractive`, named "Water Model" | `https://lab.concord.org/branch/no-fingerprint/embeddable.html#interactives/water/water-permeability.json` | "The green surface represents a field or farm. The black surface represents a paved area like a parking lot. Run the model and follow several water droplets. Clicking the 'Follow water droplet' button will help you observe how droplets move on and below the two different surfaces." 22313 (image: draw a drop's path on farmland and on pavement); 22314 (MC, key "Paved area"; feedback "The drops that fall on the paved area run off the surface rather than sinking in."); 22312 (OR; exemplar "Water cannot move through the surface and pools on top ... cities would flood first"). |

Both embeds are 576 by 435 native size (`native_width`, `native_height`). Note the two URLs are **two different Lab
builds**: the production root (`embeddable.html`) and a branch build (`branch/no-fingerprint/`). The module's order is
mechanism first, consequence after: a2p5 then a2p6 (starting water level in the Flood Explorer); a3p2 then a3p4 (past
against present map). (A1 section 1.)

### What the logs say the Lab model can do (ORIENTATION section 6; A0 section 4)

Event vocabulary (`/Users/chaddorsey/hazbot-data/flood/ORIENTATION.md`, section 6, "Lab water model (103720, 103723)"):
`StartedModel`, `StoppedModel`, `ReloadedModel` (parameters `rainProbability`, `template` = the starting water table,
`state/low-res/water-table-{low,medium,high}.json`), `SliderChanged` (`id`, `property`, `startVal`, `endVal`,
`minVal`, `maxVal`, `time`), `PulldownChanged` (`label`, `selected`, `value`), `ButtonClicked` (`id`, `label`, for
example "Follow water droplet"). Also seen: `ReloadedInteractive`, `FullScreenStarted`, About and Credits dialogs.
"The simulation and model save no state to the answer system."

Counts (A0 section 4, denominator 307 students with logs; **measured**):

| Page | students with any event | `StartedModel` students (events) | `SliderChanged` | `PulldownChanged` | `ButtonClicked` | `ReloadedModel` | `StoppedModel` |
|---|---|---|---|---|---|---|---|
| a2p5 | 257 | 247 (576) | 231 (594) | 186 (344) | 98 (554) | 196 (422) | 106 (177) |
| a3p2 | 245 | 244 (350) | 125 (219) | none | 140 (1,061) | 29 (38) | 92 (140) |

Which slider is which, which pulldown sets the template, and which button the 1,061 a3p2 clicks pressed, are **pending
B4** (the vocabulary SQL exists; its result is not in the repository).

### What the repository holds about the Lab model, and what it does not

- **Mentions only.** `docs/sims/flooding-model/CURRICULUM.md` (rows A2P5, A3P2; "Other hosts in the module:
  `lab.concord.org`"; "not the target simulation"); `docs/pedagogy/flooding-model/PAGES.md` (the two embeds, lines
  881 and 1137); `docs/pedagogy/flooding-model/LESSON.md` (lines 66, 133, 172); `docs/pedagogy/SOURCES.md` rows U164
  and U165 ("fetched, not read; HTTP 200; status only; content not examined"; the HEAD requests are in
  `docs/pedagogy/fetch-log.tsv`, 2026-12-01); `gaps-flood.json` GAP-F-16 and GAP-F-17 notes; the A1, A0, B3 and C0
  analysis documents; `tools/flood-data/` SQL and rubrics (22290, 22293).
- **No source, no build, no interactive JSON.** `upstream.lock.json` pins four repositories (`wildfire-model`,
  `flooding-model`, `connected-bio-spaces`, `coachmarks`); the read-only clones under
  `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/` are exactly those four. No clone, bundle or copy of the Lab framework
  or of `water-table.json` / `water-permeability.json` exists locally. Connected Bio's curriculum also embeds a Lab
  interactive (`lab.concord.org/branch/cbio-amino-acids/embeddable-dev.html#...`, `docs/sims/connected-bio-spaces/CURRICULUM.md`
  line 130); plan 004 did not bring it in either.
- **What would have to be obtained (the owner's step):** the Lab framework's source at the commit(s) that serve the two
  URLs (or the built files the two URLs load), the two interactive JSON files and whatever they load
  (`state/low-res/water-table-low|medium|high.json` and any images), and the licence that covers them. Which
  repository holds the interactives (the framework's own or a separate interactives repository) is **not
  established**: no network was used for this plan.

### How a simulation enters our activity today (read in code)

- One page = one adapter, one frame, one LARA host, one record. `apps/activity/src/main.ts`: `bootSim` resolves `sim`
  and `page`, `createSurface` lays out the stage, `createSimFrame(surface.simSlot, params, key, title)` mounts **one**
  iframe, `createLaraHost({ iframe, interactiveName })` (`packages/sim-host/src/lara/host.ts`) turns iframe-phone `log`
  messages into `StreamEvent`s, and the record (`apps/activity/src/evidence/record.ts`, `settleStreamEvent`) appends each
  as a `student-event` and feeds **one** run tracker (the adapter's lifecycle).
- The adapter contract: `packages/contracts/src/sim.ts` (`SimAdapter`, `SimVocabulary`, `SimPages`, `SimRunLifecycle`,
  `SimRunData`, `SimRunPhases`; optional capabilities absent, not stubbed, plan 004 K7); the registry
  `apps/activity/src/sims/index.ts` (`SIMS`: wildfire, flood, Connected Bio); per-simulation vocabularies in
  `packages/contracts/src/sims/<key>.ts`; in-frame readers in `packages/sim-host/src/sims/<key>/`.
- Store per simulation key: `apps/activity/src/evidence/store.ts`, `evidencePrefix` (`hazbot.evidence.<key>.v1.`), so a
  Lab page as its own `sim` would have its **own** record, separate from flood's.
- Build and pin: `scripts/upstream-sync.mjs` (clone at the lock's commit, apply `patches/<key>/` with `git am` under a
  fixed identity, the same HEAD sha twice), `scripts/build-sim.mjs <key>` (per-key install and build options, added for
  Connected Bio in S11), bundle in `apps/activity/public/sim/<key>/`.
- The precedent's measured costs: flood page load 75 to 261 s and a whole run 821 to 930 s headless on a loaded
  machine (plan 014, "Flood today"; `apps/activity/e2e/flood-statement.spec.ts` `LOAD_MS = 900_000`,
  `RUN_MS = 2 * 930_000`); Connected Bio needed a build patch to build on current Node (S11: node-sass replaced) and a
  logging patch because it had no event stream (K10); its build took about 2 min 20 s (S11); `m3b.spec.ts` passed in
  33.5 and 49.1 min (M3b).
- **Two frames at once, measured:** the replay viewer (`replay.ts`, `createReplayFrame` in `apps/activity/src/sim-frame.ts`)
  is a modal `<dialog>` over the live frame's box with a second, `inert`, host-less wildfire frame. Loading it took
  25.2 to 33.9 s; while it played, the page drew 3 to 4 frames a second and a Close press took 2.7 to 7 s to land
  ("the replay frame shares the page's main thread"; V8); M4b measured frames every 233 to 333 ms at the median under
  headless software WebGL at load 17 to 40. Amendment 75 made the page "wait" while it is open (`viewerIntervals`: the
  engine's clock stands still).

### What Hazbot and the family need from a simulation (read in code and store)

Vocabulary of anchors and regions (`packages/contracts/src/sims/flooding-model.ts`, `FLOOD_ANCHORS`); a page table
(`packages/contracts/src/sims/flood-page-table.ts`); facts (`apps/activity/src/sims/flooding-model/facts/`, plan 011:
`fold.ts`, `consulted.ts` `floodConsultedEvents`, `snapshot.ts` `buildFloodSnapshot`); the claims map, reveal
conditions, experiences and dependencies (plan 012; `docs/pedagogy/store/authored/*-flood.json`); affordance tours
(`affordances-flood.json`, G14: wordless, "look, point, pulse, then clear and go home; no words, no hold, never
operating the simulation"); the flood card (`apps/activity/src/features/flood-statement.ts`, `mountFloodStatement`,
`floodPoseProblem`); the family (plan 008, `docs/plans/2026-12-01-008-feat-family-actions-plan.md`; triads in
`triads-flood.json`); flood triggers and the chooser (plan 014: `FLOOD_PROPOSAL_TRIGGERS` in
`packages/contracts/src/engine.ts`, `createFloodTriggerReader` in `apps/activity/src/engine/external/flood-triggers.ts`,
`createFloodExternal` in `flood.ts`); the menu (`apps/activity/src/claims/menu.ts`, `deriveTransitionMenu`; moves in
`packages/contracts/src/claims/claim-moves.ts`, `MOVES_NOT_BUILT`); saved runs and replay (plan 005: **wildfire only**;
`SAVED_ITEM_KINDS = ["run", "moment"]` in `packages/contracts/src/evidence.ts`; `docs/sims/README.md`, "Flood and
Connected Bio saved runs: none. Not built."); the critical-thinking evidence layer (plan 010, `packages/reporting/`,
`ct-rubric.json`, `ct-evidence.json`).

## 1. What the Lab water model is and what it can show

### 1.1 Controls and observables

Everything in this subsection that is not in the authoring or ORIENTATION is an **assumption for unit L0** (marked A).

| Control or display | Placement | Source | Logged as |
|---|---|---|---|
| Starting water table, low / medium / high | a2p5 (A: also a3p2?) | page text "Try different starting water levels"; `template` = `water-table-{low,medium,high}` | `PulldownChanged` (A: this pulldown), then `ReloadedModel` with `template` |
| Rain (probability of rain) | a2p5, a3p2 (A) | `rainProbability` parameter | `SliderChanged` (A: this slider; `property`, `startVal`, `endVal`) and on Start, Stop, Reload |
| Start / Stop / Reload | both | event names | `StartedModel`, `StoppedModel`, `ReloadedModel` |
| "Follow water droplet" | a3p2 (A: a2p5's 98 clicking students may be another button) | page text; ORIENTATION example | `ButtonClicked` (`id`, `label`) |
| The model view: river, ground, water table, surface water, droplets, farmland and pavement surfaces | a2p5 (river, water table); a3p2 (two surfaces) | page text, questions, TE exemplars | **nothing**: no outcome payload is logged (unlike flood's `outcome` on `SimulationStopped` and `SimulationEnded`) |

A (whole model, all for L0): the model has no natural end (runs until stopped), so a "run" is an observation span, not
a completed run; its rendering technology (SVG, canvas or WebGL) and its frame cost; whether it says hello and logs over
iframe-phone to our LARA host as it did to Concord's Activity Player (inferred from the events being in Concord's
Activity Player log with `interactive_id` 103720 and 103723); whether any model state (water-table height, model time,
droplet positions) is readable from the page without a patch; whether both interactive files load under one framework
build; whether the a3p2 model also has a starting water table; whether either model can show a levee (expected not).

### 1.2 Which of our claims it could reveal

Columns: what to vary, what to hold, what to read, and whether the model's **logged** events (as Concord logged them)
would let our record see it. "Setup only" means the record would know the settings and how long the model ran, but not
what it showed; a state reader (L0 finds out whether one is possible) would be needed for more.

| Claim | Vary | Hold | Read | Logged events let the record see it? |
|---|---|---|---|---|
| ST-F-034 saturation ("When the ground is already full of water, new rain cannot soak in, so it floods the land.") | starting water table: low against high | rain probability | the water table reaching the ground surface; water then standing on the land or the river overflowing | Setup only (template and rain at Start/Stop/Reload, model time between them); the reading needs a state reader (A) |
| ST-F-010 rival ("How wet the ground already is does not matter; only the size of the storm does.") | as ST-F-034 | as ST-F-034 | the same reading, low against high | Setup only |
| ST-F-011 effect ("When the water table starts high, even a smaller storm can flood the land.") | starting water table, and rain probability low against high | nothing else | whether the river overflows | Setup only. Shown at town scale by the Flood Explorer (its own reveal entry, `reveal-flood.json`); see section 2 for whether a Lab observation may count |
| MC-F-rain-only-in-river, MC-F-groundwater-lake (22290, 22291) | rain on against off (A) | starting table | the water table rising both in and beside the river; water filling the ground as one surface | Setup only |
| ST-F-035 runoff ("Rain soaks into farmland, but on pavement it cannot soak in, so it runs off.") | nothing: both surfaces are in one model (a within-run comparison of two zones) | rain | a droplet's path on each surface ("Follow water droplet"); water pooling on pavement | Partly: `ButtonClicked` "Follow water droplet" is an attention signal; the path is not logged |
| ST-F-014 effect ("Building on farmland and paving it can make floods bigger.") and ST-F-015 rival | (in the Lab model) nothing | rain | pooling on pavement before the farm (TE exemplar for 22312) | Setup only; town scale is the Flood Explorer's past against present (G3's ST-F-014 entry offers it "part" on every page because no page lets the period change) |
| "A flood can come from the river overflowing, or from rain that stays on the land." (owner-approved extra statement, to be entered by plan 015 A2c; id assigned there) | water table, rain (a2p5); surfaces (a3p2) | | river overflowing (a2p5) against rain standing on pavement (a3p2) | Setup only (A: that the a3p2 model draws standing water) |
| MC-F-sand-more-pore-space (22312, loose) | surfaces | rain | how fast water moves into each surface | Partly (droplet follows) |
| ST-F-036 levee raises the bank | not offered | | | No: neither model is known to show a levee (A). Stays state-only under option 3 |
| ST-F-011's permeability relatives in the Flood Explorer (ST-F-014 via the Permeability layer) | | | | Flood's, unchanged |

### 1.3 What the module's answers already say about the reading (measured)

22290 (a2p5, "Which of the following occurs when rain falls?"): 51.9% correct at the first saved version, 67.2% final,
of 308; final wrong answers concentrate on "in the river" only (14.9%) and "near the river" only (10.4%)
(`C1-keyed-items.md`, item 22290). So a third of the cohort ended the Lab page without the reading "the water table rises
both in and beside the river". Open responses 22292, 22293, 22312 are being coded under plan 015 C1; results **pending**.

## 2. The linking design: mechanism in one model, consequence in the other

### 2.1 The pairs

| Mechanism (Lab model) | Lab observation | Paired Flood Explorer claim | Flood Explorer run (from `reveal-flood.json`) | The link a student states |
|---|---|---|---|---|
| ST-F-034 saturation | low against high starting table, same rain: the table reaches the surface and water stands | ST-F-011 (and its rival ST-F-010) | ST-F-011: starting water level low against high with the rain varied, storm length held, read the flooded acres at the peak and gauge 1's flood-stage line (4 runs); ST-F-010: heavy long storm at low, medium, high (3 runs). Option 3's proxy: the gauge cross-section's water-table line in a high run | "The high-start run flooded more because the ground was already full" |
| ST-F-035 runoff | droplets sink into farmland, run off pavement | ST-F-014 (and its rival ST-F-015) | ST-F-014: past against present map, heavy long high, read flooded acres and the Permeability layer (2 runs; "part" on every guided page; in the open environment only if the period is offered) | "The paved map floods more because rain runs off pavement" |
| two ways to flood (extra statement) | river overflowing (a2p5) against water standing on pavement (a3p2) | ST-F-014, ST-F-001 | the developed map's flooded places away from the river (A: whether the Flood Explorer shows water standing on paved land away from the river is not established; GAP-F-17's note) | |
| ST-F-036 levee | none | ST-F-019 | | none: stays state-only |

The shared vocabulary is a gift: the Lab template's low / medium / high and the Flood Explorer's
`startingWaterLevel` low / medium / high are the same three words (A: same meaning; L0 records the Lab values).

### 2.2 What "linked evidence" means in the record

A **linked piece** is a student's claim-evidence act that cites a Lab-model observation and a Flood Explorer run
together, for a mechanism claim and its paired effect claim. It is not a new kind of entry. It is a fold over entries
that exist or that this plan adds without a new kind:

1. a Lab observation the student held or saved (unit L6: a `saved` entry, `itemKind: "moment"`, with the frame it came
   from; not reproducible, reason "no replay for this model"), and a Flood Explorer run or moment saved the same way;
2. both attached to one idea (plan 005's `attachment` entries tied to one `thinking` wording), or both cited on one
   statement card answer (plan 007's card; extended in L6 to cite saved items as well as run numbers);
3. the fold `linkedPieces(entries)` yields one piece per idea or card answer that holds at least one item from each
   model, naming the mechanism claim, the effect claim, both items and the tier of each side.

In plan 015's tiers (each side keeps its own tier; the link itself is a separate fact):

| Side | exposed | attended | attested |
|---|---|---|---|
| Lab (mechanism) | the Lab frame was in view while the model ran with the revealing set-up past its seen-enough moment (L4 defines it per claim; needs model time, and a state reader if one exists) | as exposed, plus "Follow water droplet", a pause, or a set-up change that makes the comparison | the student saved or held the observation and attached or cited it |
| Flood (effect) | plan 015's exposed tier (seen-enough cut or pause) | plan 015's attended signals | a cited or attached run |
| The link | never inferred from co-occurrence alone | | only attested: one idea or card answer carries both sides |

For the critical-thinking record (plan 010; plan 015's item 4), "mechanism and effect linked with attested evidence on
both sides" is a distinct entry from "mechanism attested, effect exposed" and from "linked in words with nothing behind
it". Which plan 010 evidence item it writes is unit L5's proposal to the owner.

### 2.3 How the claims map represents evidence from two models

- **Reveal entries.** A new authored file `docs/pedagogy/store/authored/reveal-lab.json` (`sim: "lab"`, the same schema
  as `reveal-flood.json`: `comparison`, `vary`, `hold`, `read`, `minimumRuns`, `availableOn`, `basis`), with entries for
  ST-F-034, ST-F-035, ST-F-010 and the two misconceptions, `availableOn` the Lab pages. `scripts/pedagogy-reveal.mjs`
  and its checks extended to a second file per claim (a claim may have a flood entry, a Lab entry, or both).
- **Dependencies.** The drafted edges stand (A2b review sheet: ST-F-034 requires ST-F-011, ST-F-035 requires ST-F-014,
  "conceptual, inferred", after plan 012's DE-W-25 "a mechanism requires its effect"). Note the module teaches the
  other order (mechanism page before effect page). Proposal for the owner in L5: an `anyOf` route group, as
  `ANY-F-028-routes` does in `dependencies-flood.json`, with routes "effect first" and "mechanism first", so reach is
  not closed to a student who meets the Lab model first.
- **Experiences.** New `EXP-F-*` entries (for example "watched the water table reach the surface in the Lab model",
  "followed a droplet on each surface"), `detectable: "today"` only where L3's recording and L4's facts make them so.
- **Reach and menu.** Reach gates already read produced evidence; B1 and B3 found reach rarely where the evidence is.
  L8's moves key on produced and attended evidence and on the seen-enough moment (plan 015), not on reach alone.

**Cross-model linking against plan 012 G3's cross-page ruling.** G3's ruling (owner, 2026-12-03,
`docs/completion/012-G3.md`): "Runs on two different flood pages do not count as revealing a map-comparison claim, but
as multiple pieces of evidence". That ruling is about two runs of **one** claim's comparison split across pages, where
the pages differ in more than the varied setting. Linking is different in kind: each model reveals **its own** claim
(the Lab the mechanism, the Flood Explorer the effect), each by a comparison within that model; the link is an
explanation that joins two separately revealed claims, not a comparison. The owner must still rule on two points
(decision O3): whether a Lab observation may ever count toward revealing a Flood Explorer effect claim (recommended:
no; kept as a separate piece of evidence bearing on it, the G3 pattern), and whether a mechanism claim revealed only in
the Lab model is "shown" for the family-sign rule (recommended: yes, since the Lab model shows the mechanism itself).

## 3. Comparison and switching in the interface

### 3.1 The options

| Option | What it is | Cost | Risk |
|---|---|---|---|
| (a) Two pages with a switch control and a carried "what I found there" strip | The Lab model and the Flood Explorer on separate pages; a page control switches; a strip carries the held observation | Lowest code: the page machinery exists (`?page=`, `page-change.ts`); one frame per page | A page change is a `rung` entry: plan 014's trigger reader resets at each `rung`; a flood page reload costs 75 to 261 s headless and the flood run in progress is lost; a Lab page as its own `sim` has its own store (`evidencePrefix`), so the two models' evidence lands in two records that cannot be linked by a fold |
| (b) Side-by-side frames on one page | Both frames visible | New layout; two live hosts | Halves the Flood Explorer's width: its layout was measured at 1440 by 900 (S3) and its side panel and bottom bar need it; two frames rendering at once (V8 and M4b: a second visible frame left the page at 3 to 4 frames a second under headless software WebGL); split attention against median active visits of 1 to 4 minutes (A0 2.5) |
| (c) Tabs within one stage | One stage slot, two frames, one visible at a time; a model switch above the stage; one record | New: a second frame with its own LARA host on one page, a second tracker in the record, a frame field on events, the switch | Whether a hidden frame keeps rendering (cost) or stops (a flood run would stall while hidden); both measured in L0 and L2 |
| (d) The Lab model in a dialog over the Flood Explorer (the replay viewer's pattern) | A modal dialog with a second frame over the live frame's box | Pattern exists (`replay.ts`) | The replay frame has no LARA host by design (its events reach no record), the dialog is modal and amendment 75 stops the engine's clock while it is open: Hazbot and the family could not support anything inside the Lab model; the Lab model would be a side trip, not a peer |

### 3.2 Recommendation: (c) tabs within one stage, with (a)'s carried strip as the comparison device

- **One stage, two models, one record.** The flood page keeps its frame and host. A **companion** Lab frame is created
  in the same stage slot on the student's first switch (lazy: no Lab cost for a student who never opens it), kept
  afterwards (its state survives switching back), and hidden when not in view. A model switch of two labelled tabs sits
  above the stage (labels are new student-facing words: drafted in L2 for the owner's wording review, for example
  "Town model" and "Water close-up"; none is shown before approval). Both frames get the full stage, the size the
  Flood Explorer's layout was measured at.
- **Switching while a run is going.** Recommended, from plan 005 amendment 75's precedent ("Replay ... disabled, with
  the reason shown, while the live run is RUNNING"): the switch is offered when the visible model is not running
  (paused, ended, idle); otherwise it is disabled with the reason shown. Reason: hiding a running Flood Explorer either
  wastes its run (the student misses the seen-enough moment) or, if hidden frames stop rendering, stalls it; and
  pausing it for the student would be operating the simulation, which is never done. The owner may prefer free
  switching (decision O2b); then the record marks time hidden as not exposed.
- **The carried strip ("what I found there").** Below or beside the stage, a strip shows the student's held items: a
  Lab observation or a Flood Explorer moment the student chose to hold (a picture, the settings, the model time), from
  either model, visible while the other model is in view. Holding is the student's act (a button on the stage, not
  in either model). Held items are plan 005's saved items extended to non-reproducible moments of flood and the Lab
  model (L6). An item in the strip can be attached to an idea or cited on the card; that is the linking act.
- **Attention.** The data says many students never run, and short visits are the rule (B2: 25.2% of student-pages "did
  not run, did not look", 17.3% "ran, but no outcome on record as seen"; A0 2.5); on the freest page, a2p1, the cohort
  split from 95 students with no set-up to 26 with six or more (B2 section 4). So the second model is one tap away and
  offered at a moment of need (section 5), never a forced detour.
- **Narrower screens.** At 1280 by 800 the stage already loses width to the thinking region on flood (`index.html`,
  `.surface[data-statements="flood"]`, `--home-width: 300px`); tabs keep each model at the stage's full size; the
  strip must fit inside the existing prompt row or the left column (L2 measures at 1440 by 900 and 1280 by 800).

### 3.3 Where Hazbot and the family stand, and how they say which model they mean

- Hazbot's home stays where it is (`.surface-home`, lower-left, off both models). The family enters and stands as
  today (plan 008); neither moves into a frame.
- Every pointing action names an anchor in **one** model's vocabulary. The page's vocabulary becomes the union of the
  flood vocabulary and the Lab vocabulary with the Lab's ids prefixed (`lab:rain-slider`), checked at registration as
  plan 004 K3 requires ("every id ... must exist in that simulation's own anchor table"). An action at an anchor of
  the hidden model is refused (`refused`, reason "that model is not in view"); there is no silent switch.
- To indicate the other model, Hazbot looks at, points at and pulses **the model tab** (a page control, ours), then
  goes home: a wordless tour step, never pressing the tab. Pressing the tab is the student's act.
- Family signs carry statements, which are model-free; a sign never names a model. Which model tests it is shown by
  Hazbot's tab tour and by the statement's reveal entries.

### 3.4 Recording design for switching and comparing

- **Lab events** enter the flood page's record as `student-event` entries with a new optional field `frame: "lab"`.
  Absence means the page's own simulation, so every existing record, fixture and replay keeps its bytes (the pattern of
  the `session` entry's optional `sim`, plan 004 K8). The record gains a second tracker for the companion's lifecycle,
  fed only `frame: "lab"` events; flood's `createFloodRunTracker` sees only flood's events.
- **Switches** are `student-event` entries named `ModelShown` with `frame` = the model now shown and data
  `{ from, to }`, written by the page when the student presses a tab (actor student; there is no Hazbot echo because
  Hazbot never presses it). Every existing fold ignores unknown event names, so nothing changes meaning.
- **Held items** reuse `saved` / `unsaved` / `attachment` (plan 005), with `itemKind: "moment"` and a new optional
  `frame` on `saved`.
- **No new evidence kind.** Rejected: a `view` kind for switches (it would change `EVIDENCE_KINDS`, the inspector,
  export and every exhaustive switch, for a fact a named event carries). The one cost accepted: `student-event`'s
  comment says the kind is "one event of the simulation's stream"; `ModelShown` is the page's own event. L3 amends the
  comment and states it. If the owner or plan 015 E1 prefers a kind, it is `view`, and only that.

## 4. Hazbot and the family with two models

### 4.1 Tours for the Lab model's affordances

A new `docs/pedagogy/store/authored/affordances-lab.json` on G14's pattern: one entry per control or display a Lab
reveal entry names (starting water table, rain, Start, "Follow water droplet", the water table and surfaces as regions
if L0 finds them locatable); each tour "look, point, pulse, then clear and go home; no words, no hold, never operating
the simulation"; `use` names the logged event; `noTour` with a reason where a target cannot be located. Plus one
cross-model tour, `tour:model-tab` (look at the tab, point, pulse, home). Generated sheet for the owner's review,
like `docs/pedagogy/review/affordance-tours.md`.

### 4.2 Supports at seen-enough moments in each model

- **Flood Explorer:** plan 015's seen-enough moment (fact and trigger, owner's "1 and 3 together") on an ST-F-011 or
  ST-F-014 run, or a pause past the peak (B1: "the cleanest moment to ask what did that run show?").
- **Lab model:** a Lab seen-enough moment, defined per claim in L4 (for ST-F-034: model time past the point where, at a
  high template, the water table reaches the surface, measured in L0; for ST-F-035: at least one droplet followed on
  each surface, if the logs or a reader can tell which surface). Without a state reader, the Lab moment is time-based
  on a measured constant per template, and is labelled so.
- At either moment the existing mechanisms raise the tier (plan 015 item 3): the card's Agree and Disagree cite
  evidence; a held item; the words box.

### 4.3 Statements and triads that become poseable

Under the `mechanism` convention of `triads-flood.json` (rule `"shown"` needs `shownBy` and a `read` naming a G3-style
read that shows the mechanism itself), a Lab reveal entry for ST-F-034 and one for ST-F-035, once approved, would let
them stand on a sign:

| Statement | Today | With this plan (after the owner approves L5's entries) |
|---|---|---|
| ST-F-034 saturation | stateable; "in part" through the water-table proxy (option 3) | poseable on a sign, rule `shown` by the Lab read (and the proxy) |
| ST-F-035 runoff | state-only | poseable on a sign, rule `shown` by the Lab read |
| ST-F-036 levee raises the bank | state-only | unchanged: no model shows it |
| the two-ways extra statement | state-only | poseable only if L0 shows standing water on pavement in the Lab model |

Approved triads are not edited (TR-F-06 targets ST-F-011; TR-F-07 targets ST-F-014; each already has three positions).
L5 drafts **new** triads, marked PROPOSED, NOT APPROVED, for example a saturation triad (ST-F-034 target, ST-F-010
against, ST-F-011 beside) and a runoff triad (ST-F-035 target, ST-F-015 against, ST-F-014 beside), with sign wordings
for the owner's review.

### 4.4 Scaffolding: "you saw X in the big model; where could you find out why?"

As menu moves and triggers, not hand-written rules (which step 3 and 4 of a flood engine are is plan 015 stage E's
decision). New entries in `packages/contracts/src/claims/claim-moves.ts`, each with `channels`, `where`, `switches`:

| Move | What it does | Offered when (menu conditions, read by `deriveTransitionMenu`) |
|---|---|---|
| `tour:model-tab` | Hazbot tours the model tab | the effect claim (ST-F-011 or ST-F-014) has exposed or better evidence in the Flood Explorer, its mechanism claim has none, and the companion is on the page |
| `tour:affordance` (Lab) | a Lab affordance tour | the Lab model is in view and the mechanism's reveal names an affordance not yet used |
| `pose:flood-card` with ST-F-034 or ST-F-035 | the card poses the mechanism statement | a Lab seen-enough moment for that claim, the Lab model in view and not running (the flood card's own no-run-open rule, `floodPoseProblem`, extended to the companion) |
| `ask:link` (new, drafted) | the card or words box asks which held item shows why (attaching an item is the answer) | both sides have evidence at exposed or better and no linked piece exists |
| `family:triad` (L5's new triads) | a sibling poses a mechanism sign | as `pose:flood-card`, and the family is on the page |

New flood triggers (added to `FLOOD_PROPOSAL_TRIGGERS` in L8): `model-shown` (a `ModelShown` entry), `lab-started`,
`lab-seen-enough`, `item-held`. What the engine concludes at each step:

| Step | Record shows | Engine concludes (tier) |
|---|---|---|
| 1 | effect run seen in the Flood Explorer | effect: exposed (or attended, attested as plan 015) |
| 2 | Hazbot's tab tour; the student switches | nothing about the claim; uptake of the support (plan 003's `uptake`) |
| 3 | Lab set-up that makes the comparison; seen-enough moment | mechanism: exposed |
| 4 | droplet followed, pause, second template | mechanism: attended |
| 5 | Lab item held and attached, or the card answered citing it | mechanism: attested |
| 6 | one idea or card answer carries both | link: attested (a linked piece) |
| none of 3 to 6 | | "mechanism stated without evidence" if the student states it (the plan 015 item 4 distinction) |

## 5. What the curriculum and the logs tell us to design for

| # | Constraint | Source | Strength |
|---|---|---|---|
| 1 | Most students start the Lab model when it is on the page (247 and 244 of 307), more than start several Flood Explorer placements (a3p4: 139; a5p4: 123): low entry cost; keep it | A0 sections 2.1, 4 | measured |
| 2 | On a2p5 most students change the setting the page names (pulldown 186, reloads 196): the starting water table is the variable to scaffold | A0 section 4; which control is which pending B4 | measured counts; mapping inferred |
| 3 | On a3p2 the button is pressed often by those who press it (1,061 by 140): following droplets is the attended signal for runoff | A0 section 4; pending B4 | measured counts; mapping inferred |
| 4 | Few students stop the Lab model (106, 92): seen-enough must not wait for a Stop | A0 section 4 | measured |
| 5 | A third of the cohort ended 22290 wrong ("only in" or "only near" the river): a Lab read of the table rising in and beside the river is a target | C1 22290 | measured (keyed) |
| 6 | Visits are short (median active 1 to 4 min per Flood Explorer placement) and many runs are cut: offer the second model at a moment of need, one tap away | A0 2.5; B0; B2 section 3 | measured |
| 7 | Free choice splits the cohort (a2p1: 95 with no set-up, 26 with six or more): expect some never to open the companion; do not design for exhaustive use | B2 section 4 | measured |
| 8 | Interaction types are page-driven, not traits: read Lab use per visit | B2 section 6 | measured, interpretation inferred |
| 9 | ST-F-011's first elicitation is on a2p5, outside our record; DE-F-19 is untestable partly for that reason: recording the Lab model makes such edges testable | A1 section 5 item 4; B3 section 3 | inferred from measured rows |
| 10 | Reach is rarely where the evidence is: key moves on produced and attended evidence and on seen-enough moments | B1 "What this means"; B3 | measured |
| 11 | A pause past the peak is the cleanest flood moment to ask what a run showed | B1, B2 | measured |
| 12 | The module goes mechanism then consequence (a2p5 to a2p6; a3p2 to a3p4): support both orders | A1 section 1 | read |
| 13 | Whether Lab-model use goes with better statements of saturation and runoff | plan 015 B4 after C1 | pending |

## 6. Units

Discipline carried from plans 004, 012, 014 and 015: the orchestrator verifies; a subagent's report is a claim. Each
unit writes `docs/completion/016-<unit>.md` with a "Not verified" section. Path-scoped `git add`. End-to-end: one
Playwright run at a time, `--workers=1`, `HAZBOT_PORT=<free port>`, never stop port 5173's server. Every unit also
passes: `tsc --noEmit` exit 0 in every package; vitest in `packages/contracts`, `packages/sim-host`, `packages/stage`,
`packages/reporting`, `apps/activity`; `npm run test:scripts`; `node scripts/check-no-notify.mjs`; gate C (wildfire
fixtures byte-identical, `git diff --exit-code -- fixtures/wildfire-model`); `git diff --exit-code -- fixtures/flooding-model`
unless the unit's Files list names a flood fixture; the replay sha1 of the newest completion note unchanged; the two
snapshot schema sha1s unchanged unless the unit names the schema. Models: Opus 5.5 for code touching contracts,
record, stage or shared modules; Sonnet 5.5 for fixtures, sheets and measuring scripts; Fable for L5's proposals and
the review gate.

### L0: obtain, pin, boot and measure the Lab water model (modelled on plan 004 S3 and S11)

- **Goal:** with the source the owner provides, pin it, build it, boot both interactives in our host as a stand-alone
  simulation key, and record what each control does and logs, before any adapter design is fixed.
- **Dependencies:** owner decision O1 (the source and licence). Nothing else.
- **Files:** `upstream.lock.json` (new key, name decided by O1, `lab` below); `patches/lab/` only if a build patch is
  needed and then named here by amendment first; `scripts/build-sim.mjs` (per-key options); `scripts/build-sim.test.mjs`;
  `docs/sims/lab/INVENTORY.md`, `docs/sims/lab/CURRICULUM.md`; `apps/activity/src/sims/lab/adapter.ts`, `pages.json`
  (two pages, a2p5 and a3p2, parameters as parsed pairs), `apps/activity/src/sims/index.ts`;
  `packages/contracts/src/sims/lab.ts` (empty vocabulary to start); `fixtures/lab/log-stream-a2p5.jsonl`,
  `log-stream-a3p2.jsonl` (captured from the local build); `apps/activity/e2e/lab-boots.spec.ts`.
- **Test scenarios:** `upstream:sync -- lab` twice gives one HEAD sha; build exits 0; `?sim=lab&page=a2p5` and
  `page=a3p2` load; pressing Start (by the test, as the student) adds a `student-event` `StartedModel` with
  `actor: "student"`; the network guard sees no request beyond localhost and Google Fonts.
- **Measurements recorded in `016-L0.md`** (each a number or a named value): load time per page (three loads each);
  whether the LARA handshake completes with `interactiveName`; the event name and payload for every control, compared
  with B4's vocabulary (or with ORIENTATION section 6 if B4 is not done); the rendering technology; layout rectangles of
  every control at 1440 by 900 and 1280 by 800; whether model time, the water-table height, droplet positions and the
  current template are readable from the page without a patch (and by what path); the model time at which, at the high
  template and the page's default rain, the water table first reaches the surface (three runs); whether the a3p2 model
  draws standing water on pavement; whether a hidden (`display: none` and `visibility: hidden`) Lab frame keeps
  advancing; frame rate with a Flood Explorer frame on the same page, visible and hidden (headless software WebGL,
  load stated).
- **Done when:** both happy paths of the sync and build pass; `lab-boots.spec.ts` passes; every measurement above has a
  value or a written reason it could not be taken; no file under `fixtures/flooding-model` or `fixtures/wildfire-model`
  changed.

> **SUPERSEDED 2026-12-07.** L1 to L10 below were written before plan 019's common API existed. They are replaced by
> section 6b, "Units L1+ rewritten on plan 019's API". Do not build from the text below; it is kept as the record of
> what was planned and why.

### L1: the Lab adapter, vocabulary and surface

- **Goal:** a `lab` adapter with its vocabulary (anchors and regions L0 found), page table, layout, and a lifecycle for
  observation spans (`StartedModel` opens, `StoppedModel` pauses, `ReloadedModel` and a template change reset).
- **Dependencies:** L0.
- **Files:** `apps/activity/src/sims/lab/{adapter,layout,run-lifecycle,run-data}.ts` and tests;
  `packages/contracts/src/sims/lab.ts`; `packages/sim-host/src/sims/lab/` only if L0 found a readable state path.
- **Test scenarios:** registry returns the Lab adapter for `lab`; every anchor resolves to one element on both pages
  (e2e, `lab-actions.spec.ts`: Hazbot points within 16 px, as `cbio-actions` measured); lifecycle over
  `fixtures/lab/log-stream-a2p5.jsonl` gives the spans counted by hand in the completion note; an action at an unknown
  Lab anchor is rejected `unknown-target`; Hazbot presses no Lab control (no Lab `student-event` with `actor: "hazbot"`).
- **Done when:** the tests pass; `adapter.test.ts` asserts the Lab adapter has no `engine`, `predicates`,
  `graphControl`; flood and wildfire specs named by the gate pass unedited.

### L2: the companion on the flood stage, and switching

- **Goal:** option (c): behind `companion=lab:<page>` (off by default; nothing of it exists without the switch), a
  second frame with its own LARA host in the stage slot, created on first switch, hidden when not shown; the model tabs;
  the switch rule of O2b; the union vocabulary with `lab:` ids.
- **Dependencies:** L1; owner decisions O2, O2b; the tab labels approved by the owner before any student sees them.
- **Files:** `apps/activity/src/main.ts`, `apps/activity/src/surface.ts`, `apps/activity/src/sim-frame.ts`
  (`createCompanionFrame`), `apps/activity/index.html` (stage CSS), new `apps/activity/src/features/companion.ts`,
  `apps/activity/src/actions/` validator construction (union vocabulary); e2e `companion.spec.ts`.
- **Test scenarios:** without `companion=` the flood page's DOM, record and requests are those of today (an existing
  flood spec passes unedited); with it, no Lab frame exists until the first switch; after switching, the flood frame is
  hidden and the Lab frame shown; switching is refused while the visible model runs (if O2b so rules) with the reason
  shown; a pointing action at a hidden model's anchor is rejected with "that model is not in view"; layout at 1440 by
  900 and 1280 by 800 recorded with pictures.
- **Done when:** `companion.spec.ts` passes once with `--workers=1` and the flood specs `flood-boots`, `flood-actions`
  pass unedited; frame rates with the companion hidden and shown are recorded.

### L3: recording (frame field, `ModelShown`, the second tracker)

- **Goal:** section 3.4: optional `frame` on `student-event` and `saved`; `ModelShown`; the record's second tracker;
  the inspector shows the frame.
- **Dependencies:** L2. Can be built in parallel with L2 against a fake host, merged after.
- **Files:** `packages/contracts/src/evidence.ts`, `apps/activity/src/evidence/record.ts`, `upgrade.ts`, `export.ts`
  (parser), `apps/activity/src/features/inspector/`; fixture `fixtures/claims-map/companion-synthetic.jsonl`.
- **Test scenarios:** a record with no companion serialises byte-identically to today's (every existing
  `fixtures/flooding-model/*.jsonl` round-trips unchanged); Lab events never open or close a flood run (flood tracker
  fed the synthetic fixture gives the same runs as with the Lab events removed); `ModelShown` carries `from`, `to`;
  `export.ts`'s parser loads the synthetic fixture without refusal.
- **Done when:** the tests pass; the replay sha1 and both snapshot schema sha1s are unchanged.

### L4: facts for the Lab model

- **Goal:** a Lab facts fold on plan 011's pattern (settings per span, model time, droplets followed, templates
  compared, time in view, the Lab seen-enough moment per claim with its basis named: state read or measured constant).
- **Dependencies:** L3. The seen-enough definitions follow plan 015 E1's shape for flood; if E1 is not written, L4
  writes Lab's in the same terms and marks them provisional.
- **Files:** `apps/activity/src/sims/lab/facts/` (fold, snapshot part, tests); `packages/contracts/src/sims/lab-facts.ts`.
- **Test scenarios:** synthetic records give exact facts (assertions per field); a record with no Lab events gives
  an empty Lab part; the flood facts of the synthetic fixture equal the flood facts of the same fixture with Lab events
  removed.
- **Done when:** the tests pass; `flood-facts` fixtures unchanged.

### L5: claims entries for the Lab model, and the linked-evidence representation (owner review)

- **Goal:** `reveal-lab.json`, `affordances-lab.json` (with L7), Lab experiences, the `anyOf` route proposal, new
  triads and sign wordings (PROPOSED), the `linkedPieces` fold, and the proposed plan 010 evidence item for a linked
  piece; a review sheet for the owner.
- **Dependencies:** L4; owner decision O3; plan 015 A2c (ST-F-034, ST-F-035 and the extra statements entered).
- **Files:** `docs/pedagogy/store/authored/reveal-lab.json`, `dependencies-flood.json` (additions only),
  `triads-flood.json` (new triads only), the generators `scripts/pedagogy-reveal.mjs` and the triads generator,
  `apps/activity/src/claims/linked.ts`, `docs/pedagogy/review/lab-link-2026-12-xx.md`.
- **Test scenarios:** the reveal check passes for both files; every Lab `read` names a display or region in
  `packages/contracts/src/sims/lab.ts`; no approved triad, statement or sign wording changed (byte comparison of their
  entries); `linkedPieces` over the synthetic fixture yields exactly the pieces listed in the test.
- **Done when:** checks pass; the owner's marks on the sheet are recorded verbatim in `016-L5.md`; nothing proposed is
  shown to a student.

### L6: holding and citing items from either model

- **Goal:** the carried strip; non-reproducible `moment` items for flood and the Lab model (picture, settings, model
  time or day, frame); attachment to an idea; citing an item on the flood card.
- **Dependencies:** L3; owner decision O2 (the strip's place). Shares nothing with wildfire's saved-runs code paths
  except the contracts types (`saved-runs.ts` is wildfire-bound: it reads `wildfireRunData`).
- **Files:** new `apps/activity/src/features/held-items.ts`; `apps/activity/src/evidence/saved.ts` (frame-aware folds);
  `apps/activity/src/features/flood-statement.ts` (cite items); e2e `held-items.spec.ts`.
- **Test scenarios:** a held Lab item is `reproducible: false` with its reason; attaching a Lab item and a flood item
  to one idea gives one linked piece; wildfire's `saved-runs` and `replay` specs pass unedited.
- **Done when:** the spec passes once with `--workers=1`; wildfire's saved-runs unit tests pass unedited.

### L7: tours for the Lab model's affordances and the model tab

- **Goal:** the tours of section 4.1, played by `?affordance=lab:<id>` as G14's switch does.
- **Dependencies:** L1, L2; the owner's review of the tours sheet.
- **Files:** `docs/pedagogy/store/authored/affordances-lab.json`, `scripts/pedagogy-affordances.mjs`, the generated
  `packages/contracts/src/claims/claim-affordances.ts`, `docs/pedagogy/review/affordance-tours-lab.md`; e2e extension
  of `affordance-tour.spec.ts` as a new spec file (the existing spec unedited).
- **Test scenarios:** each tour's actions validate against the union vocabulary; a tour stops at the student's first
  act; no tour action presses a control (no `operate`).
- **Done when:** the new spec passes; `affordance-tour.spec.ts` passes unedited; the owner's marks recorded.

### L8: the scaffolding moves and triggers

- **Goal:** section 4.4's moves in `claim-moves.ts` and triggers in `FLOOD_PROPOSAL_TRIGGERS`, offered through the
  menu and carried out through plan 014's flood external; recorded picks only (no model).
- **Dependencies:** L5, L6, L7; **plan 015 E1 and E3** (whether a flood ladder and policy exist, and the seen-enough
  trigger's shape); plan 014's chooser as built.
- **Files:** `packages/contracts/src/claims/claim-moves.ts`, `packages/contracts/src/engine.ts`,
  `apps/activity/src/engine/external/flood-triggers.ts`, `flood.ts`, `apps/activity/src/claims/menu.ts`; recorded
  proposals `fixtures/claims-map/proposals/flood-companion-*.json`.
- **Test scenarios:** each new trigger fires exactly on the synthetic entries listed in the test and on nothing in the
  existing flood fixtures; a recorded `tour:model-tab` pick is checked by `checkPick` and dispatched once; a pick for a
  hidden model's anchor is rejected with its code; `flood-chooser.spec.ts` passes unedited.
- **Done when:** the tests pass; `flood-chooser.spec.ts` passes unedited.

- **Owner's answer on the L5 review sheet, 2026-12-07 (verbatim):** "lab claims review is good as it stands now". Read as every row approved at its best
  guess; entering the marks in the files is unit L5m (`docs/completion/016-L5.md`, "Owner's marks").

### L9: the end-to-end milestone

- **Goal:** one scripted student path: a high-start Flood Explorer run seen past its peak; Hazbot's tab tour; the
  student switches; a low and a high template in the Lab model; a held Lab item; back to the Flood Explorer; ST-F-034
  posed and answered Agree citing the held item and run 1; the record yields one linked piece with tiers attested and
  attested.
- **Dependencies:** L2 to L8.
- **Files:** `apps/activity/e2e/m-lab.spec.ts`; `docs/completion/016-L9.md`.
- **Done when:** `m-lab.spec.ts` passes three counted times with `--workers=1`; the flood specs `flood-statement`,
  `flood-snapshot`, `flood-actions`, `claims-demo`, `affordance-tour`, `flood-words`, `flood-chooser` pass unedited.

### L10: REVIEW GATE (stop here)

The owner sees pictures of both models on the stage, the switch, the strip, Hazbot's tab tour, a linked piece in the
inspector, and the numbers (load times, frame rates, the browser queue). Nothing further is built until the owner
rules.

**Order:** O1 → L0 → L1 → (L2 · L3) → L4 → (L5 · L6 · L7) → L8 → L9 → L10. L8 waits on plan 015 E1/E3. L2, L5, L6, L7
wait on the owner as stated.

## 6b. Units L1+ rewritten on plan 019's API (written 2026-12-07 at `ac9b84a`; governs every unit after L0)

**Written 2026-12-07 by a planning agent (Claude Opus 5.5) for the orchestrator, documents only, in worktree
`/Users/chaddorsey/.hazbot-worktrees/p016`, branch `p016`, at `ac9b84a` (branch `flood-engine` with plan 019's U0 to
A7 retrofit merged at `6d051bc`, N1 at `53aff29`, N2 at `099f7a5`, N3 at `9edad0d`). Nothing here has been built or
run. This section replaces the old L1 to L10 of section 6, which stay above only as the record of what was planned
before plan 019; where they and this section differ, this section wins. Sections 1 to 5, 7 and 7a stand: the owner's
answers to O2 to O6 in section 7a are carried unchanged (summarised in 6b.1, never reworded). Where this section and
the code differ, the code is the fact and the difference goes in the unit's completion note.**

**Read before starting a unit (reading order for an agent with no history):** this section whole, then its 6b.9
(bail-outs) twice; section 7a of this plan; plan 019
(`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`) sections 3 (the API and its checklists S1
to S11, K1 to K14), 5 "Gates (every unit)", 6c (N2), 6d (N3) and 7; `docs/completion/016-L0.md` (what exists for the
Lab, with every measurement this section cites); `docs/sims/lab/INVENTORY.md`; `docs/completion/019-A7.md` (the
capability table as it stands); `docs/completion/019-N2.md` and `019-N3.md` (checkpoint and replay-view members);
plan 018 (`docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md`) amendment "Unit RR1".

### 6b.1 What stands from before, and what plan 019 changed

**Owner answers that govern (section 7a, 2026-12-06; recorded there verbatim):** O2 tabs within one stage plus a
carried strip; O2b no switching while the visible model runs; O3 as recommended (a Lab observation reveals mechanism
claims, never a Flood Explorer effect claim; a mechanism shown only in the Lab counts as "shown"; a linked piece is
its own entry, attested only); O4 the Lab model is the open flood page's companion, AND the module's own Lab pages
a2p5 and a3p2 are real guided pages of the flood curriculum, and no other guided flood page gains a Lab tab ("correct
on O4"); O5 one `lab` simulation with two page setups, each its own companion choice; O6 the Flood Explorer's
water-table proxy for ST-F-034 stays beside the Lab reveal. **Note on an older answer:**
`docs/completion/OWNER-ANSWERS-2026-12-05.md` row `l4-where` approved "stand-alone Lab pages for testing only"; the
later answer O4 in section 7a (2026-12-06) supersedes it: the stand-alone Lab pages are guided pages.

**What exists for the Lab at `ac9b84a` (with provenance):**

| Item | State | Where |
|---|---|---|
| S1 pin, build | `agentscript-models` `bf713f1`, three submodules; static copy, no build; one build patch | `upstream.lock.json` key `lab`; `patches/lab/0001-local-jquery.patch` (commit `00c0cc9`); `docs/completion/016-L0.md` "What is pinned" |
| S2 adapter, pages | key `lab`, pages a2p5 (`water-table`) and a3p2 (`water-permeability`), layout with no bar and no panel | `apps/activity/src/sims/lab/adapter.ts`, `pages.json` |
| S3 vocabulary | empty: `LAB_ANCHORS = {}`, no regions, no graph series | `packages/contracts/src/sims/lab.ts` (last lines); pinned empty by `apps/activity/src/sims/lab/adapter.test.ts` lines 75 to 86 |
| S4 events | six events (`StartedModel`, `StoppedModel`, `ReloadedModel`, `SliderChanged`, `PulldownChanged`, `ButtonClicked`), logged by our shell over the LARA host, every one `actor: "student"`, record key `hazbot.evidence.lab.v1.` | `apps/activity/src/sims/lab/shell/shell.js` lines 200 to 275; `016-L0.md` "Build and boot" |
| S5, S6, S7, S8, S9, S10 | all absent | `adapter.ts` header comment |
| S11 curriculum | names flood's `floodCurriculum` (`geo-flood-678`), which reaches none of the Lab's pages because its K1 page table is flood's nine pages | `adapter.ts` last member (commit `73f0fae`); `apps/activity/src/curricula/index.ts` `reaches` lines 15 to 19; `geo-flood-678/index.ts` line 49 |
| Capability row | on-capable: bridge, hazbot, family; part: actions ("vocabulary.anchors"), inspector ("engine"); every other row "no" | `apps/activity/src/curricula/capabilities.test.ts`, `afterRetrofit.lab` |
| Model state readable without a patch | model time, template, rain, every water agent, the followed droplet, through two same-origin `contentWindow`s to the water page's `window.APP` | `016-L0.md` "What is readable without a patch" |
| Randomness | unseeded: `WaterModel.random(n)` is `Math.floor(Math.random()*n)`, used for rain's x (5 drops a tick), percolation, direction choice, evaporation, heading; `@rain.oneOf()` picks a droplet to follow; AgentScript's library calls `Math.random` in 7 places | pinned `water/js/water-model.coffee` lines 261, 313 to 314, 387, 406, 415, 434, 537 and `lib/agentscript/agentscript.js` (read in the built copy `/Users/chaddorsey/.hazbot-worktrees/w1/apps/activity/public/sim/lab/`, which `build-sim` copies verbatim from the pin); plan 018 "Unit RR1": "its random rain is unseeded" |
| Fixtures | `fixtures/lab/log-stream-a2p5.jsonl` (9 events), `log-stream-a3p2.jsonl` (3) | written by run `lab1` (`016-L0.md`) |

**What plan 019 makes unnecessary in the old units (each closed here, so a fresh agent does not rebuild it):**

1. Old L6's `features/held-items.ts` and non-reproducible "held" Lab and flood moments: replaced by the common saved
   runs (plan 018 RR1, `features/saved-runs.ts`, `features/run-record.ts` `runRecordOf`) plus a Lab `runRecord` member
   with real replay (6b.3 L6). Plan 018's RR1 amendment already recorded "Plan 016 L6 ... is superseded for flood".
2. Old L1's assertion that the Lab adapter has no `engine`, `predicates`, `graphControl`: the capability table
   (`capabilities.test.ts`) pins every member's absence and what it costs.
3. Old L4's Lab "snapshot part" in contracts: replaced by the facts member `SimFacts` (`packages/contracts/src/sim.ts`
   lines 259 to 267), read by every facts consumer.
4. Old L8's dependency on plan 015 E1 and E3 and new entries in `FLOOD_PROPOSAL_TRIGGERS`: replaced by the situations
   member (K10, `curricula/geo-flood-678/situations.ts`) and plan 018's S1 scheduler, which already exist.
5. The conditional `patches/lab/0001-expose-model.patch` (section 8 Boundaries): not needed, state is readable
   (`016-L0.md` "Plan boundaries"); number 0001 is the build patch.
6. Any per-feature key test for `"lab"`: features read members only (plan 019 A7, `curricula/no-key-tests.test.ts`).
7. Old L7's `?affordance=lab:<id>` prefix on the Lab's own pages: on a guided Lab page the generic `affordance=<id>`
   reads the Lab's curriculum face (6b.2). The `lab:` prefix survives only for the companion (L2).

### 6b.2 Two API additions the Lab needs (proposed here; plan 019's API has neither)

Plan 019 section 3.1 says "Two simulations may name one curriculum (flood and Lab both name `geo-flood-678`)", but
its reach rule is whole-curriculum: `reaches(curriculum, adapter)` (`curricula/index.ts` lines 15 to 19) makes EVERY
member reach a simulation once one of its pages is in K1. Two facts make that wrong for the Lab: (a) flood's members
are flood-shaped: the gloss, resource, ladder and situations tables name flood events and flood anchors
(`geo-flood-678/index.ts` lines 61 to 64), and the claims member's reading set is `"flood-fold"` (line 72;
`claims/curriculum.ts` `CLAIMS_READINGS`), which reads flood settings; (b) `claims/runs.ts` line 60 `pagesOf` returns
the curriculum's K1 ids, so adding a2p5 and a3p2 to flood's K1 would change what the flood claims fold reads (a risk to
H2 `49b21b12…`).

**Addition 1: one curriculum, one face per simulation.** A curriculum shared by several simulations is one id with
one `Curriculum` object per simulation (a "face"). Each face carries only the members that apply to that
simulation's pages, and shares content with the other faces BY REFERENCE (the same statement table object, the same
wording rows), so a word approved once is approved for both. The flood adapter keeps naming `floodCurriculum`
unchanged; the Lab adapter names a new `labFace` (`apps/activity/src/curricula/geo-flood-678/lab.ts`), with `id:
"geo-flood-678"`, its own K1 `pages: { ids: ["a2p5", "a3p2"] }`, and members added unit by unit (6b.3). No type
changes: `Curriculum` already allows it. The claims registry (`curricula/registry.ts` `CURRICULA`, found by
`claims.map.sim`) lists the face once it has a claims map whose `sim` is `"lab"` (L5).
*Rejected:* adding a2p5 and a3p2 to flood's K1 (every flood member reaches the Lab, and `pagesOf("flooding-model")`
changes); a per-member simulation filter on the `Curriculum` type (a type change on all fourteen members for one case,
which the face does with none); a second curriculum id such as `geo-flood-678-lab` (one Concord sequence would look
like two curricula, and plan 019 OD12's guess is that the Lab "gets flood's curriculum").

**Addition 2: K15 `companions`, a page hosting a second simulation.** The owner's O2 and O4 put the Lab on the open
flood page as a second frame. Plan 019 has one adapter per page. Proposed: a new optional curriculum member
`companions: { readonly [hostPageId: string]: readonly { readonly sim: string; readonly page: string }[] }` (contracts
`curriculum.ts`, `CURRICULUM_MEMBERS` gains `"companions"` last, `CURRICULUM_SHAPES` gains its check), read by one
common feature `features/companion.ts` that can host any simulation in any other simulation's page. Flood's
`floodCurriculum` declares `companions: { open: [{ sim: "lab", page: "a2p5" }, { sim: "lab", page: "a3p2" }] }` (O4:
the open page only; O5: each setup its own choice). The companion's events enter the host page's ONE record with
`frame: <sim key>` (section 3.4's design, unchanged), and every per-simulation reader of the companion (its
lifecycle, run data, facts, run record) is given `frameView(entries, "lab")`, the host record filtered to that frame,
so the Lab's members read the same way on a guided Lab page (its own record) and as a companion (6b.3 L3).
**As built (unit L2, 2026-12-07, accepted by the orchestrator):** K15 is `{ pages: {[hostPageId]: [{sim, page}]},
wording: {prefix: "W-CO-", rows} }`: the tab labels and the switching reason are draft rows under a `companions` key of
the authored flood wording file (as F1's `starters`), so flood's 88-row K5 table is unchanged.
*Rejected:* a flat `companion` member on the flood adapter (which companions a page offers is curriculum content,
O4); a second record per frame (section 8 "Rejected options": linking needs one ordered record).

### 6b.3 The units

Every unit: worktree and branch named by the orchestrator, cut from `flood-engine` at or after `ac9b84a`; commits on
that branch only, `git commit -- <paths>`; never `git stash` (`HANDOFF-2026-12-05.md`: refs/stash is shared by
worktrees); writes `docs/completion/016-<unit>.md` with a "Not verified" section. **Standard gates** are plan 019
section 5 "Gates (every unit)", restated: `npx tsc --noEmit` exit 0 in `packages/contracts`, `packages/sim-host`,
`packages/stage`, `packages/reporting`, `apps/activity`; vitest in the four packages and `apps/activity
--maxWorkers=3`; `npm run -s test:scripts`; `node scripts/check-no-notify.mjs`; `node scripts/pedagogy-check.mjs`;
`node scripts/pedagogy-surface.mjs --check`; gate C (`HAZBOT_WRITE_FIXTURES=1`, then `git diff --exit-code --
fixtures/wildfire-model fixtures/flooding-model fixtures/claims-map` unless the unit's Files name a fixture); replay
sha1 **`2ffbf03f03320221154b8e06492be1657bc37c1d`** unchanged; H2 `e2-aggregates.json` sha1
**`49b21b124590002e4793c5cac5ae95dcadf5c4a8`** unchanged (run as `docs/completion/018-DF1.md` records it); every
`*.schema.json` unchanged unless the unit names it; test counts = the unit's base count (recorded in its note before
any change) + exactly the `it(`/`test(` cases its diff adds. Browser specs only through `tools/e2e/run-queue.sh`,
`--workers=1`. "The flood specs" and "the wildfire specs" mean plan 019 section 5's two lists, UNEDITED.

**Named expected-value edits.** Five existing tests pin the Lab's present emptiness on purpose. A unit below may edit
exactly the expectation it names, to the exact value it names, and no other; this is the plan's change, not a
weakened check: `sims/lab/adapter.test.ts` lines 75 to 85, the list of absent members and of capability refusals (L1, L7); `curricula/curricula.test.ts` "the Lab
model's curriculum (flood's) reaches none of its pages" (L1) and the `statementCurriculum` table's `lab: null` (L5);
`curricula/capabilities.test.ts` `afterRetrofit.lab` and, for K15, "lists the 26 features" (L1, L2, L4, L5, L6, L7,
L8); `curricula/parts.test.ts` `MALFORMED` gains one entry `companions` (L2: an added case). **Added 2026-12-07 (owner):** `curricula/parts.test.ts` "the flood adapter and the Lab adapter name one curriculum,
geo-flood-678": `SIMS["lab"].curriculum` toBe `labFace`, and its `id` toBe `floodCurriculum.id` (L1). This list had
missed it; the L1 agent stopped on it, and the owner, asked, said "yes - make it".

#### L1: the Lab's simulation members and its curriculum face (S3, S5, S6 regions, S11 face, K1, K5). Replaces plan 019 F7 for the Lab

- **Depends on:** nothing unbuilt (plan 019 A1 to A7 merged at `6d051bc`).
- **The Lab declares:** S3 anchors, by CSS as Connected Bio's are (`016-L0.md` "Proposed amendments", L1):
  `template-pulldown` `#templatePulldown select` (a2p5 only), `rain-slider` `#rainSlider input`, `reset` `#playback
  .reset`, `start-pause` `#playback .play-pause`, `follow-droplet` `#followRainButton button`, `model-view`
  `#model-container`; S6 `regions` locating by name from the template coordinates in `INVENTORY.md` section 5:
  a2p5 `river` (x -60 to 80), `left-bank`, `right-bank`; a3p2 `farm` (x -167 to 3), `pavement` (x 4 to 153); S5
  `runLifecycle` (observation spans: `StartedModel` opens, or resumes the span a `StoppedModel` paused;
  `StoppedModel` pauses; `ReloadedModel` closes the open span as `completed`; a `session` entry abandons it), `runData`
  (setup `{rainProbability, template | null}`; outcome none at L1), `runPhase` (running, paused, ended; the save window
  as `SimRunPhase` defines it, `sim.ts` lines 141 to 191). S11: `curriculum: labFace` with K1 `{ ids: ["a2p5",
  "a3p2"] }` and K5 `wording: floodCurriculum.wording` by reference.
- **Free from plan 019:** Hazbot can look, point and pulse at every Lab control (actions on-capable); the generic Runs
  tab in the inspector (`renderGenericRuns`); the no-card-mid-run rule wherever a feature reads `runPhase`; the wording
  feature's draft rendering.
- **Lab-specific, and why:** the span semantics (the model has no end, `016-L0.md` "Does the model end on its own:
  no"); the regions' coordinate mapping (the water page's patch grid, 2 px a patch on a 800 x 260 canvas scaled into
  `#iframe-model`), in `packages/sim-host/src/sims/lab/regions.ts`, reaching `APP` through two `contentWindow`s.
- **Files:** `packages/contracts/src/sims/lab.ts`; `apps/activity/src/sims/lab/{adapter,layout,run-lifecycle,run-data,run-phase}.ts`
  and tests; `packages/sim-host/src/sims/lab/{index,regions}.ts` and tests; new
  `apps/activity/src/curricula/geo-flood-678/lab.ts`; `apps/activity/src/sims/lab/adapter.test.ts`,
  `curricula/curricula.test.ts`, `curricula/capabilities.test.ts` (named edits only); new
  `apps/activity/e2e/lab-actions.spec.ts`; `docs/completion/016-L1.md`.
- **Done when:**
  1. Feeding `fixtures/lab/log-stream-a2p5.jsonl` with seq = line number to `runLifecycle` gives exactly two completed
     spans, `{startedSeq: 1, endedSeq: 5}` and `{startedSeq: 8, endedSeq: 9}`, and `openSeq` null at the end;
     `log-stream-a3p2.jsonl` gives zero completed spans and `openSeq` 1; `runPhase` after a3p2's line 3 is `paused`.
  2. `capabilitiesOf(labAdapter)` equals `afterRetrofit.lab` with exactly these changes: `actions` ON;
     `opening`, `affordance-tour`, `claims` `no("curriculum.opening")` / `no("curriculum.claims")` /
     `no("curriculum.claims")` (CP gone because the face reaches); `wording` ON; `statement-card` `no("curriculum.statements",
     "facts")`; `resources`, `glosses`, `wordless-ladder` `no("curriculum.<member>", "facts")`; `situations`
     `no("curriculum.situations", "curriculum.claims", "facts")`; `saved-runs` `no("runRecord")`; every other row
     unchanged. `afterRetrofit` for wildfire, flood and Connected Bio passes UNEDITED.
  3. `curricula.test.ts`: `curriculumOf("lab")!.id` is `"geo-flood-678"`, `curriculumOf("lab")!.pages!.ids` equals
     `["a2p5", "a3p2"]`, and `curriculumOf("lab")!.wording` is `floodCurriculum.wording` (`toBe`); every other test in
     the file passes UNEDITED (OPENINGS, A7's member table with `lab: []`).
  4. `lab-actions.spec.ts`: on a2p5 Hazbot points at each of the 6 anchors and on a3p2 each of 5, each within 16 px of
     the element's centre (as `cbio-actions` measured); no `student-event` with `actor: "hazbot"`; an action at an
     unknown Lab anchor is rejected `unknown-target`. `lab-boots.spec.ts` passes UNEDITED.
  5. Standard gates; no fixture under `fixtures/flooding-model`, `fixtures/wildfire-model`, `fixtures/claims-map` changes.
- **Bail-outs (bail out and report — do not decide):** an anchor cannot be located without changing the shell's
  controls as a student sees them; any flood or wildfire capability row changes; a region needs a patch.

#### L2: the companion on the open flood page, and switching (K15, common `features/companion.ts`)

- **Depends on:** L1. Plan 019 F5 is NOT required (the companion mounts on page `open` whether or not
  `open-statements=1` is on).
- **Declares:** K15 on `floodCurriculum` (6b.2 Addition 2). The Lab declares nothing new: the companion reads the
  Lab's S2, S3, S5 members from L1.
- **Free from plan 019 and this unit for any future simulation:** a companion of any simulation on any page whose
  curriculum declares one; the union vocabulary with prefixed ids (`lab:rain-slider`), checked at registration (plan
  004 K3); the refusal "that model is not in view" for an action at a hidden frame's anchor; the O2b rule read from each
  frame's `runPhase` (no tab press while the visible frame's phase is `running`, the reason shown).
- **Lab-specific:** nothing beyond L1's members.
- **Behaviour:** switch `companion=lab:<page>` (off by default; refused with a stated reason when the host page's
  curriculum does not declare it). With it, a tab row above the stage: the host simulation and one tab per declared
  companion; the Lab frame is created on the first press of its tab (no cost for a student who never opens it), then
  kept and hidden when not shown (L0: hidden frames keep running, so the O2b rule is what protects a run). Tab labels
  are draft wording rows (6b.6 OL4), shown only with `drafts=1`; without approved labels and without `drafts=1` the
  switch is refused, so no unapproved word reaches a student.
- **Files:** `packages/contracts/src/curriculum.ts` (K15 type, `CURRICULUM_MEMBERS`), `curricula/parts.ts`
  (`CURRICULUM_SHAPES.companions`), `curricula/parts.test.ts` (one added `MALFORMED` case), `curricula/geo-flood-678/index.ts`,
  `curricula/capabilities.ts` and test (row 27 `companion`; "lists the 26 features" becomes 27: named edit),
  `apps/activity/src/main.ts`, `surface.ts`, `sim-frame.ts` (`createCompanionFrame`, URL
  `/sim/lab/index.html?interactive=<name>` per `016-L0.md`), `index.html` (stage CSS), new `features/companion.ts`,
  `apps/activity/src/actions/` validator construction (union vocabulary), `docs/pedagogy/store/authored/scaffold-wording-flood.json`
  (draft rows for the tabs and the refusal reason, through the generator), new `apps/activity/e2e/companion.spec.ts`.
- **Done when:** without `companion=` the flood specs and `flood-open.spec.ts` pass UNEDITED and H2 is unchanged;
  `companion.spec.ts` (with `drafts=1`) on `page=open&open=1&companion=lab:a2p5`: no Lab iframe exists before the first
  tab press; after it, exactly one Lab iframe is visible and the flood iframe has `display: none`; with the flood run
  `running`, the Lab tab is `disabled` and its reason element is visible; a point at `lab:rain-slider` while the
  flood frame is shown is rejected with the code for "that model is not in view"; `companion=lab:a2p5` on page `a2p6`
  is refused (`window.__hazbot.companionRefused` set). Capability row `companion`: flood `on-capable`, the other three
  `no("curriculum.companions")`. Pictures at 1440 x 900 and 1280 x 800 to `docs/completion/016-L2-shots/`.
- **Bail-outs:** a switch would need pressing a control in either model; a flood spec passes only edited; two frames
  push a flood spec past its `RUN_MS` bound (31 min) on the runner.

#### L3: one record for two frames (`frame`, `ModelShown`, `frameView`)

- **Depends on:** L2 (may be built beside it against a fake host, merged after). Conflict to plan for: plan 019 F1 also
  edits `packages/contracts/src/evidence.ts` (optional `starter` on `thinking`); whichever lands second re-reads the
  other's completion note and takes its pinned counts as its base.
- **Declares:** nothing per simulation. Common: optional `frame` on `student-event` and `saved` (absence = the page's
  own simulation, so every existing record keeps its bytes, the pattern of `session.sim`, plan 004 K8);
  `ModelShown` as a `student-event` named by the page (section 3.4, unchanged: no new evidence kind);
  `frameView(entries, frame)` in new `apps/activity/src/evidence/frames.ts`; one run tracker per frame in
  `evidence/record.ts`; the inspector's Record tab shows the frame.
- **Free:** every per-simulation member (lifecycle, run data, run phase, facts, run record) reads a companion exactly as
  it reads its own page, through `frameView`.
- **Files:** `packages/contracts/src/evidence.ts`, `apps/activity/src/evidence/{record,upgrade,export,frames}.ts`,
  `features/inspector/` (Record tab only; plan 019 F8 edits the Ideas tab: merge order either way),
  `features/companion.ts`; new fixture `fixtures/claims-map/companion-synthetic.jsonl` (named).
- **Done when:** every existing `fixtures/flooding-model/*.jsonl` and `fixtures/wildfire-model/*.jsonl` round-trips
  through the parser and serialiser byte-identically; flood's tracker fed `companion-synthetic.jsonl` gives the same runs
  as the same file with every `frame: "lab"` entry removed; the Lab tracker fed `frameView(entries, "lab")` gives the
  spans L1's done-when 1 names for the a2p5 stream embedded in it; `ModelShown` carries `{from, to}`; `export.ts` loads
  the synthetic fixture with no refusal; both snapshot schema sha1s and `engine/external/snapshot.schema.json` unchanged.
- **Bail-outs:** any existing fixture's bytes change; a snapshot schema changes.
- **Amended 2026-12-07 by the orchestrator after L3's bail-out** (`docs/completion/016-L3.md`, branch `l3` commit
  `e0dd2b1`; a plan gap, decided under the owner's standing direction "make your best guesses as well"):
  1. Named edit: `apps/activity/src/evidence/stance-uncited.test.ts` line 37, `toHaveLength(31)` becomes
     `toHaveLength(32)`, title amended "+ 1 companion fixture at L3" (the precedent: L0's merge `ba59c42`, 29 to 31).
     *Rejected:* filtering the fixture out of that test (it would lose the round-trip check L3's done-when needs);
     a file other than the named `.jsonl` (the done-when loads it from disk).
  2. Files gain `apps/activity/src/evidence/saved.ts`: it refuses a `frame` on `saved` today (record and parse);
     L3 accepts the optional field. The saved Lab span's run link stays L6's.
  3. Adopted from the L3 agent's findings: `frameView` assigns an `abandoned` entry to the frame of the entry its
     `startedSeq` names (no new field); `ModelShown` back to the host leaves `frame` absent (one spelling for the
     host); `companion.ts` `feedHost` passes the host only entries with no `frame`; `frame` is omitted, not
     `undefined`, when not given (`record.test.ts` line 154 pins key order). Echo matching by name and
     `deriveRunCores` across frames are recorded in L3's note as not changed here; callers filter through `frameView`.
  4. Named edit (after L3's second bail-out, 2026-12-07): `apps/activity/e2e/companion.spec.ts` lines 198 to 199, L2's
     placeholder "L3 is not built" (no Lab `StartedModel`/`StoppedModel` in the record) becomes: exactly one
     `StartedModel` then one `StoppedModel`, each with `frame: "lab"`. *Rejected:* deleting the assertion; filtering
     the record to the host frame (a workaround).

#### L4: the Lab facts member (S8), its state reading, its seen-enough moments; the Lab's starters (S9) after plan 019 F1

- **Depends on:** L1 (guided pages); L3 for the companion test only.
- **Declares:** `facts: labFacts` (`SimFacts`: `fold(entries, page)`, `runOpen`, `seenEnough`, `series` = the in-frame
  reader; no `pausedPastPeak`, the Lab has no peak). The reading enters the record as a `time-course` entry variant
  with `sim: "lab"` and its own keys (`LAB_TIME_COURSE_FORMAT`: per read point, model ticks, saturated bank columns,
  river top y, standing water on the farm and on the pavement), written by the activity (`actor: "activity"`) at a
  Stop (`readAt: "pause"`), at a Reset (`"cut"`), and at the first read at which a seen-enough condition holds
  (`"moment"`; few students stop, section 5 row 4). Flood's branch of `evidence/time-course.ts` is unchanged.
- **Seen-enough conditions (best guess, OL6; proceed):** ST-F-034: at the `water-table-high` template, the first read
  with standing water on a bank column (L0 run `lab5`: ticks 1,037 to 1,098, model months 17 to 18); ST-F-035: on
  a3p2 in a rain season, a read with standing water on the pavement greater than on the farm (L0 `lab3`: 170 against
  33 at tick 295). Shape copied from plan 018 F2 (`{claim, condition, run, at, how}`), `how` naming `"state-read"`.
- **Free:** `facts=1` tiers, the words box, revisit and "Why?" wherever their other members are present (they need
  K2 to K4 from L5 before they say anything on a Lab page), the situations scheduler's moments (L8).
- **Lab-specific:** the reading method (`READ_SATURATION` in `apps/activity/e2e/lab-measure.spec.ts`, moved into
  `packages/sim-host/src/sims/lab/read.ts`), the conditions.
- **Starters (only after plan 019 F1 is merged; OD3's pattern):** `starterVocabulary` variables
  `starting-water-level` (setting `template`) and `rain` (setting `rainProbability`); outcomes `water-table`,
  `standing-water`; directions as wildfire's. Words are draft rows `W-ST-lab-*`, owner's alone (OL5).
- **Files:** `packages/contracts/src/sims/lab-facts.ts`, `packages/contracts/src/evidence.ts` (the variant's type),
  `apps/activity/src/evidence/time-course.ts` (Lab branch), `apps/activity/src/sims/lab/facts/` (fold, seen-enough,
  index, tests), `packages/sim-host/src/sims/lab/read.ts` and test, `features/flood-facts.ts` only if it must read
  `adapter.facts.series` generically (stated in the note), `sims/lab/adapter.ts`, the three named tests; new
  `apps/activity/e2e/lab-facts.spec.ts`.
- **Done when:** a unit test over a synthetic world (patch grid and agent list built in the test) gives exact counts
  for each read field (each asserted by value); `fold` over the a2p5 fixture gives settings `{rainProbability: 0.5,
  template: "state/low-res/water-table-low.json"}` for span 1 and `{1, ...high.json}` for span 2; a record with no Lab
  events gives an empty fold; flood's facts of `companion-synthetic.jsonl` equal flood's facts of the same file without
  Lab entries; every `fixtures/flooding-model` time-course entry validates unchanged; `lab-facts.spec.ts` on a3p2,
  advancing the model by `APP.anim.step()` 295 times as L0 did, finds a `time-course` entry with `sim: "lab"` whose
  pavement standing count is greater than its farm standing count, and `window.__hazbot` reports the ST-F-035 moment;
  `facts=1` on `?sim=lab&page=a2p5` mounts with no `pageerror` in the spec (or the note states the refusal the feature
  gives and the row is pinned `part` with it); capability rows `facts-tiers` and `words-box` become ON for `lab` (named
  edit) and nothing else changes; standard gates.
- **Bail-outs:** the `time-course` type cannot take a `sim: "lab"` variant without changing a schema sha1 or a flood
  fixture; a reading needs a patch.
- **Amended 2026-12-07 by the orchestrator after L4's bail-out** (`docs/completion/016-L4.md`): two more named edits,
  each a direct consequence of the Lab gaining `facts` and `starterVocabulary`: (1) `capabilities.test.ts` `afterL4.lab`
  drops `"facts"` from the missing lists of `statement-card`, `resources`, `glosses`, `wordless-ladder`, `situations`
  (statuses stay `no`); (2) `facts-member.test.ts` `has("facts")` becomes `["flooding-model","lab"]` and
  `has("starterVocabulary")` `["wildfire-model","flooding-model","lab"]`, title amended. Also accepted: the Lab's
  starter rows under their own key `labStarters` (L2's `companions` precedent); flood readers skip entries with
  `sim: "lab"` (guard `sim !== "lab"`, because `e2-offline.test.ts` injects `time-course` entries with no `sim`: the
  guard `sim === "flooding-model"` moved H2 to `90805c15…`, recorded in the note).

#### L5: the Lab's claims content on its face (K2, K3, K4), linked pieces, the owner's review

- **Depends on:** L4; the owner's marks on the review sheet before anything is shown (plan 016's L5 owner review
  stands unchanged).
- **Declares on `labFace`:** K2 `statements`: the approved flood statement objects the Lab reveals (ST-F-034, ST-F-035,
  ST-F-010, and the two misconceptions' statements if approved), shared by reference with `pages` remapped to the Lab
  pages their Lab reveal entries name (words byte-equal: asserted); K3 `triads`: only triads the owner approves on the
  sheet (new triads PROPOSED, never an edit of an approved triad); K4 `claims`: `LAB_CLAIM_MAP` (`sim: "lab"`) and paths
  generated from `claims-flood.json` (claims shared) + new `reveal-lab.json` + the dependency proposals, `reading:
  "lab-fold"` (a new set in `claims/curriculum.ts` `CLAIMS_READINGS`: one value per span, `fixedPerPage: []`, `facts:
  labFacts`), `affordances` and `claimAffordances` from L7's `affordances-lab.json` (empty lists until L7).
- **Free:** the claims part and menu, the statements=1 card, single signs and triads (posers), ask and "Why?", revisit,
  tiers by claim, the inspector's Ideas tab after plan 019 F8, all on the guided Lab pages.
- **Lab-specific:** `reveal-lab.json` entries (section 2.3); `linkedPieces(entries)` in `apps/activity/src/claims/linked.ts`,
  written generically as "items from two frames or two simulations on one idea or card answer, for a claim pair joined
  by a dependency edge"; the proposed plan 010 evidence item for a linked piece (O3 (iv)).
- **Files:** `docs/pedagogy/store/authored/reveal-lab.json`, `dependencies-flood.json` (additions only),
  `triads-flood.json` (new triads only), the generators (`scripts/pedagogy-reveal.mjs`,
  `scripts/pedagogy-claims-map-table.mjs`, the triads generator) and tests, generated contracts tables,
  `claims/curriculum.ts`, `curricula/registry.ts`, `curricula/geo-flood-678/lab.ts`, `claims/linked.ts`,
  `docs/pedagogy/review/lab-link-<date>.md`, the named tests.
- **Done when:** the generated `FLOOD_CLAIM_MAP`, `FLOOD_CLAIM_PATHS`, `FLOOD_STATEMENTS`, `FLOOD_TRIADS` are
  byte-identical to `ac9b84a`'s (`git diff --exit-code` on their files); every Lab `read` names an anchor or region in
  `packages/contracts/src/sims/lab.ts`; `linkedPieces` over `companion-synthetic.jsonl` yields exactly the pieces the test
  lists; `statementCurriculum({key: "lab"})?.id` is `"geo-flood-678"` (named edit); capability rows `statement-card`,
  `claims`, `affordance-tour` ON for `lab` (named edit), no other row changes; the owner's marks are recorded
  verbatim in `016-L5.md`; nothing PROPOSED is shown without `drafts=1`; standard gates.
- **Bail-outs:** a generator change alters a flood or wildfire generated table; an approved statement, triad or sign
  wording would change; a finding contradicts G3's cross-page ruling, TR-F-05's mechanism rule or O3.
- **Amended 2026-12-07 by the orchestrator after L5's bail-out** (`docs/completion/016-L5.md`): named edit
  `capabilities.test.ts` `afterL5.lab.situations` becomes `no("curriculum.situations")` (was `no("curriculum.situations",
  "curriculum.claims")`; the Lab gained claims). Departures accepted (reasons in the note): `lab-fold` with `facts: null`
  (Lab tiers by claim not built; the facts boundary forbids sim-host under `claims/`); the reading flag `pageScoped`
  (Lab only; flood and wildfire false, H2 and replay unchanged); Lab tables in separate generated files; no plan 010
  descriptor yet (it would move the replay sha1: review sheet row 14, the owner's).

#### L6: Lab saved runs, replay, checkpoints and replay views (S7), and the companion's shelf as the carried strip

- **Depends on:** L1 (runPhase). L6b below also needs L3.
- **L6a, the Lab's run-record member, guided pages:**
  - **Seeding:** `patches/lab/0002-seeded-draws.patch` (pinned `water/lab-embeddable.html` only): before any model
    script, reads `seed` from the page's URL and replaces the water page's `Math.random` with a seeded generator whose
    state is readable and restorable; the droplet to follow (`@rain.oneOf()`, `water-model.coffee` line 537) draws from
    a SEPARATE generator, so following a droplet (live or in a replay) never changes the model. The shell picks a seed
    per span and logs it in `StartedModel`'s data as `seed` (an added field: Lab's logs had none; noted).
  - **Run hook, in our shell, not a patch:** `window.hazbotRun` / `window.hazbotReplay` in
    `apps/activity/src/sims/lab/shell/` (`load`, `advanceTo`, `modelState`, `read`, `checkpoint`, `restore`), on the
    contract sim-host's `isRunHook` checks (`packages/sim-host/src/bridge/run.ts`); the record of a span is the seed,
    the template, and every input with the model tick it landed on (rain slider changes mid-span). A replay steps the
    model with `APP.anim.step()` (L0's method) and applies each input at its tick.
  - **Checkpoint (N2's members):** the water agents' positions, model ticks, rain probability and both generators'
    states; digest over the agents' positions and ticks.
  - **Replay view (N3's member):** `replayMode=true` in the shell's URL disables Start/Pause, Reset, the rain slider and
    the template pulldown (`runChanging`); "Follow water droplet" stays usable (`viewing`). Display state: controls
    shown per page (a3p2 hides the pulldown).
  - **Card (`SimRunCard`):** setup lines from `StartedModel` data; no outcome line at L6a. The lines' words are draft
    rows (OL7).
- **L6b, the carried strip:** on the companion page, the common shelf shows items from both frames; each card is built by
  the member of its item's `frame`; the statement card's evidence choices list saved items of both frames (plan 018
  I1/I2's picker). Decided here (best guess, OL3b): the carried strip of O2 IS the common shelf, not a second
  component. N1's run notes come free.
- **Free:** shelf, Replay, notes (N1), checkpoints (N2), the replay as the simulation (N3), the "exact" check.
- **Files:** `patches/lab/0002-seeded-draws.patch`, `patches/README.md`, `apps/activity/src/sims/lab/shell/*`,
  `apps/activity/src/sims/lab/{run-record,replay-view}.ts` and tests, `sims/lab/adapter.ts`, `features/saved-runs.ts`
  and `features/replay.ts` (frame-aware member lookup only, L6b), `features/statement-mount.ts` (L6b), named tests;
  new `apps/activity/e2e/lab-saved-runs.spec.ts`, `lab-replay-views.spec.ts`.
- **Done when:** `npm run upstream:sync -- lab` twice gives one HEAD sha (recorded) and `build-sim lab` exits 0;
  with a fixed seed, two runs of 1,098 steps at High and rain 0.5 give identical digests (unit test in the shell's
  test or a spec, stated); a backward seek from tick 1,098 to 549 gives the digest of a seek from tick 0 to 549;
  `lab-saved-runs.spec.ts`: save a span, Reset, run another, Replay the first to its last tick with the digest equal;
  `lab-replay-views.spec.ts`: in the replay the four run-changing controls are `disabled` and following a droplet
  leaves the digest unchanged; `saved-runs`, `replay`, `replay-exact`, `saved-probe`, `flood-saved-runs`, `run-notes`,
  `replay-views` pass UNEDITED; capability `saved-runs` ON for `lab` (named edit); standard gates (replay
  `2ffbf03f…` and H2 `49b21b12…` unchanged).
- **Bail-outs:** a seeded replay does not reproduce the digest (report the first differing tick); the seeding patch
  needs to touch more than `lab-embeddable.html`; an approved wording would change.
- **Amended 2026-12-07 by the orchestrator after L6's bail-out** (`docs/completion/016-L6.md`): three named edits, each
  a direct consequence of L6a: `e2e/lab-boots.spec.ts` line 189 `["rainProbability"]` becomes
  `["rainProbability","seed"]`; `features/saved-runs-flood.test.ts` line 82 `runRecordOf({key:"lab"})` toBeNull
  becomes toBe(`labRunRecord`); `scripts/upstream-sync.test.mjs` line 230 the Lab patch list gains
  `0002-seeded-draws.patch`. Accepted: `evidence/saved.ts` `itemOf` accepts the Lab's `StartedModel`/`StoppedModel`;
  the first-tick `readyAtStart` flag. **L6b split:** what L6 built (a saved item's card from its frame's member) is
  merged; the rest becomes unit **L6c**, on the orchestrator's best guesses (owner's standing direction): the shelf on
  the companion page takes one source per frame (phase, run port, capture), saved entries carry `frame`; the
  statement card's evidence choices list completed runs of both frames, one choice per run, recorded by item id, as
  flood's picker does for flood runs.

#### L7: tours for the Lab's affordances, its page tours, and the model tab (K4 affordances, S10)

- **Depends on:** L1, L2, L5; the owner's review of the tours sheet.
- **Declares:** `affordances-lab.json` (G14's pattern: look, point, pulse, then clear and go home; no words, no hold,
  never operating), generated into a `LAB_AFFORDANCES` table that `labFace.claims.affordances` names; S10 page tours
  `tour-a2p5`, `tour-a3p2` (wordless scripts from those tours, plan 019 OD11's pattern); `tour:model-tab` (a page
  control of ours, L2) as a common tour of `features/companion.ts`.
- **Free:** `affordance=<id>` and `tour=1` on the guided Lab pages; the wordless ladder once K9 is given (L8).
- **Lab-specific:** "Follow water droplet" is disabled until the model runs (`016-L0.md` "Proposed amendments", L5 and
  L7): its tour points, never waits for it to enable.
- **Files:** `docs/pedagogy/store/authored/affordances-lab.json`, `scripts/pedagogy-affordances.mjs`, the generated
  `packages/contracts/src/claims/claim-affordances.ts`, `docs/pedagogy/review/affordance-tours-lab.md`,
  `apps/activity/src/sims/lab/scripts.ts`, `sims/lab/adapter.ts`, `sims/lab/adapter.test.ts` and
  `curricula/capabilities.test.ts` (named edits), new `apps/activity/e2e/lab-tours.spec.ts`.
- **Done when:** `WILDFIRE_AFFORDANCES` and `FLOOD_AFFORDANCES` byte-identical; each Lab tour's actions validate
  against the Lab vocabulary; `lab-tours.spec.ts` plays each tour and no `student-event` with `actor: "hazbot"`
  exists; `affordance-tour.spec.ts`, `wordless-tour.spec.ts` pass UNEDITED; capability rows `page-tour`, `scripts` ON
  for `lab` (named edit); the owner's marks recorded in `016-L7.md`.
- **Bail-outs:** a tour needs a pressed control or words.
- **Owner's answers, 2026-12-07 (verbatim):** asked (1) how Lab tours may start, since `bridge.ready()` needs
  `window.sim` and a camera the Lab lacks (A: the bridge treats a simulation with no camera as ready once its document
  has loaded, recommended; B: a per-adapter ready member; C: the tour mount skips the check), (2) whether a Lab run cited
  as evidence points to the saved item, (3) a short draft label for Lab runs, and with the Lab claims review sheet
  (`docs/pedagogy/review/lab-link-2026-12-07.md`) outstanding, the owner: "approve the best guesses 1) your
  recommendation; yes on evidence as pointing to saved item (this will include annotated snapshots from runs among
  other things), and short draft label for Lab runs to differentiate, yes -- will review claims later but proceed in
  draft for now". Settled: (1) A, built by the orchestrator in `packages/sim-host/src/bridge/index.ts` (a simulation
  whose region locator declares `project` is ready once its document is reachable; others unchanged) with
  `bridge/planar-ready.test.ts`; (2) and (3) go to unit L6c part (b): a new evidence reference `{kind: "item", item}`
  naming a saved item (the owner: it "will include annotated snapshots from runs among other things"), flood's run
  references unchanged, and a short draft label for Lab run choices; (4) the Lab claims content (L5 sheet) and the Lab
  tours (L7 sheet) stay PROPOSED, built on and shown only with `drafts=1`, until the owner reviews them.

#### L8: the scaffolding: situations rows and moves for the Lab and the companion (K9, K10)

- **Depends on:** L5, L6, L7; plan 019 F5 for posing on the open page (OD2's `open-statements=1`); plan 018 S1/T1 as
  built (situations table and scheduler).
- **Declares:** `labFace.situations` (rows for the guided Lab pages: a seen-enough moment → card for ST-F-034 or
  ST-F-035; a Lab affordance not yet used → its tour) and `labFace.ladder` (wordless targets from L7); on the companion,
  rows on the flood face that read both frames: `tour:model-tab` when an effect claim (ST-F-011 or ST-F-014) is exposed
  or better and its mechanism claim has nothing; `ask:link` (new, words draft, OL9) when both sides are exposed or
  better and no linked piece exists. New moves in `packages/contracts/src/claims/claim-moves.ts`.
- **Free:** the scheduler's budget, quiet interval and held cards; the wordless ladder; recorded-pick checks
  (`checkPick`).
- **Files:** `curricula/geo-flood-678/{lab,situations}.ts`, `packages/contracts/src/claims/claim-moves.ts`, the
  situations source, `claims/menu.ts` if a move needs a condition; recorded picks
  `fixtures/claims-map/proposals/lab-*.json` (named).
- **Done when:** H2 `49b21b12…` unchanged (flood's rows untouched when no `frame: "lab"` entry exists); each new row fires
  exactly on the synthetic entries its test lists and on nothing in `fixtures/flooding-model`; `flood-situations.spec.ts`,
  `m-flood-scaffold.spec.ts` pass UNEDITED; capability rows `situations`, `wordless-ladder` ON for `lab` (named edit).
- **Bail-outs:** a flood row's firing changes; a move needs an action type, target kind, rejection code or hold.
- **Amended 2026-12-07 by the orchestrator after L8's bail-out** (`docs/completion/016-L8.md`): named edit
  `curricula/curricula.test.ts` line 80 `lab: []` becomes `lab: ["ladder", "situations"]`. `labFace.drafts` is left as
  L5 set it: every reader of the new members also reads the claims member, which is in `drafts`, so nothing runs
  without `drafts=1`. Accepted: the companion rows on `labFace.situations.hosted` (machinery until plan 019 F5); no page
  mounts the Lab rows yet (the flood scheduler is not generalised here, to keep H2 and flood rows safe); L9 states
  what it needs of a live mount.

#### L9: the end-to-end milestone (`m-lab.spec.ts`), and L10: REVIEW GATE

L9's path as before (section 6), on the API: a high-start Flood Explorer run on page `open` seen past its peak;
Hazbot's tab tour; the student opens the Lab tab; low and high templates (model advanced by its own step); a saved Lab
span; back to the Flood Explorer; ST-F-034 posed and answered Agree citing the saved Lab item and run 1; the record
yields one linked piece, attested on both sides. Done when `m-lab.spec.ts` passes three counted times and the flood
specs pass UNEDITED. L10 is a stop for the owner as before (pictures, numbers, the capability table's Lab row); it
may be shown in the same sitting as plan 019's G2 if both are ready, but neither waits for the other.

### 6b.4 Order and dependencies against plan 019's remaining units

```
L1 ─┬─► L2 ─► L3 ─┬─► L6b
    ├─► L4 ───────┤
    ├─► L6a ──────┤
    └───────────► L5 ─► L7 ─► L8 ─► L9 ─► L10
```

- **F7 (Lab and Connected Bio declared):** L1 replaces F7's Lab half (its done-when "the Lab row gains exactly the
  features whose members L1 supplies, and `lab-boots.spec.ts` passes UNEDITED" is L1's done-when 2 and 4). F7 keeps
  Connected Bio only.
- **F1 (sentence starters):** L4's starter part waits for F1. F1 and L3 both edit `packages/contracts/src/evidence.ts`:
  serialise them.
- **F5 (open flood page):** L2 does not need it; L8's posing on page `open` does.
- **F6 (page order, flood):** independent. A "Next page" that crosses into a Lab page (a2p1 → a2p5 → a2p6) is OL8,
  not built in L-units.
- **F8 (inspector reads members):** L3 edits the Record tab, F8 the Ideas tab; either order.
- **F2, F3, F4, R2:** independent of every L-unit (wildfire).
- **DF3 (defaults):** the Lab gets a defaults entry only by OL10, after L9.
- **G2:** does not wait for the L-units; the capability table it shows includes the Lab row as it stands then.
- **`main.ts`:** L2 and plan 019 units that edit `main.ts` (F1, F5) run one at a time.

### 6b.5 Saved runs and replay for the Lab: rejected options

- **Leaving the Lab unseeded and saving non-reproducible moments only** (old L6): the owner wants saved runs and replay
  "across different models including the lab model in flood" (plan 018 amendment "(owner: saved runs and replay on
  flood)"); a moment without replay is less than every other simulation gets.
- **Seeding from the shell by injecting into the water page after it loads:** a race with the model's own scripts,
  which compile CoffeeScript in the browser (`016-L0.md`, "Toolchain"); a two-line patch in `lab-embeddable.html` runs
  first by construction.
- **One generator for the model and the followed droplet:** following a droplet would change the run, and a replay
  where the student follows a different droplet would not be the same run.
- **Putting the run hook in a patch:** the shell is our code (`apps/activity/src/sims/lab/shell/`), so it carries the
  hook with no upstream change.

### 6b.6 Owner decisions, each with a best guess

Student-facing words and claims stay the owner's alone (built as drafts, shown only with `drafts=1`).

| Id | Decision | Best guess | Proceed on the guess? |
|---|---|---|---|
| OL1 | One curriculum, one face per simulation (6b.2 Addition 1) | as designed | yes (an API shape under plan 019 OD1) |
| OL2 | K15 `companions` and a common `features/companion.ts` (Addition 2) | as designed | yes |
| OL3 | The open page offers both Lab setups as two tabs | yes (O5: "each its own companion choice") | yes, machinery |
| OL3b | The carried strip is the common shelf | yes | yes; the owner sees it at L10 |
| OL4 | Tab labels | "Town model", "Water close-up: water table", "Water close-up: farm and pavement" | **owner's alone** |
| OL5 | Lab starter words | "the starting water level", "how much it rains"; "the water table", "water standing on the ground" | **owner's alone** |
| OL6 | Lab seen-enough conditions (L4) | as stated in L4 | yes (not student-facing; owner may revise) |
| OL6b | Span semantics: Reset closes a span as completed | yes | yes |
| OL7 | Lab card lines | the interactive's own labels ("Starting Water Level: High", the rain slider's value) | **owner's alone** |
| OL8 | "Next page" across into Lab pages (module order a2p1, a2p5, a2p6; a3p2, a3p4) | yes, later, after F6, as a cross-simulation page change | no: not built until the owner says |
| OL9 | `ask:link` words | a draft row asking which saved item shows why | **owner's alone** |
| OL10 | A Lab defaults profile entry (DF3's kind) | `family=1` and the switches the Lab is capable of after L9, internal testing | yes after L9; the owner may say no |
| OL11 | Glosses, resource cards, an opening for the Lab | none now | yes (none built) |
| OL12 | A guided Lab page's record joins flood's | no: record per simulation key (`evidence/store.ts` `evidencePrefix`, line 47) | yes |
| OL13 | Lab claims content: reveal entries, new triads, sign wordings, the anyOf route, the plan 010 item | as section 2 and 4 propose | **owner's alone** (L5 and L7 sheets) |

Standing, not reopened: ST-F-040 stays on hold until the owner says (`OWNER-ANSWERS-2026-12-05.md` row `f2-st040`);
ST-F-032 Draft B waits for the Lab (plan 018); plan 019's boundary "Put ST-F-040 anywhere" applies to every L-unit.

### 6b.7 Boundaries (do not), in addition to section 8's and plan 019 section 7's

- Edit any expected value except the named edits in 6b.3.
- Change `floodCurriculum`'s existing members, flood's K1, or any flood or wildfire generated table.
- Write a Lab patch other than `0002-seeded-draws.patch`.
- Show a draft word to a student, or turn on `companion=` in a defaults profile.
- Spend, use the network (beyond `upstream:sync` of the pinned repository, as L0 did), or call a model.

### 6b.8 Not verified (this section)

- Every claim about the code was read at `ac9b84a`; nothing was run. Test counts were not re-run: the last recorded on
  `flood-engine` are activity 3427 passed, 6 skipped and sim-host 184 (`HANDOFF-2026-12-05.md`, "Current (2026-12-07)").
- The water model's random calls were read in a built copy in worktree `w1`, which `build-sim` copies from the pin,
  not in the pinned clone itself.
- That a seeded `Math.random` makes the model deterministic: the order of draws depends on AgentScript's iteration
  order, which is assumed stable; L6a measures it.
- That `features/flood-facts.ts` can display a non-flood fold without change (L4 states it).
- Whether the region coordinates of L1 match what the student sees at both stage sizes (L1 measures).

### 6b.9 Bail-outs (bail out and report — do not decide)

Each unit's own, plus: the replay sha1 differs from `2ffbf03f03320221154b8e06492be1657bc37c1d` or H2 from
`49b21b124590002e4793c5cac5ae95dcadf5c4a8`; a wildfire or flood spec passes only edited; a unit needs a student-facing
string not drafted as a wording row, an unapproved statement, or a change to a decision recorded as the owner's; any
spending, network use beyond the pinned sync, login, or student data. An honest failure is a completion note saying
what was tried, what happened and the measurement; it blocks only the units that depend on it.

## 7. Owner decisions needed first (each with a recommendation)

- **O1. The Lab model's source.** Whether it may be obtained, from where, under what licence, and pinned how.
  Recommended: the owner obtains (or authorises an agent to clone) the Lab framework repository and the repository that
  holds `interactives/water/`, at the commits that serve the two URLs, and checks the licence; pin as other simulations
  are pinned (`upstream.lock.json`, a clone under `upstream/`, patches under `patches/lab/`). Alternative if the source
  will not build on current tools: pin the built files the two URLs load, by checksum, as the bundle, with no build
  step (a deviation from plan 004's rule that bundles are built from a pinned source; needs the owner's word).
- **O2. The interface option.** Recommended: (c) tabs within one stage with the carried strip (section 3.2).
  **O2b.** Whether switching is allowed while the visible model runs. Recommended: not while running (amendment 75's
  precedent).
- **O3. The cross-model evidence ruling.** Recommended: (i) a Lab observation reveals the mechanism claims (ST-F-034,
  ST-F-035, and refutes ST-F-010's mechanism side) and the two misconceptions; (ii) it never counts as revealing a
  Flood Explorer effect claim (ST-F-011, ST-F-014), but is kept as a separate piece of evidence bearing on it (the G3
  pattern); (iii) a mechanism shown only in the Lab model counts as "shown" for the family-sign rule; (iv) a linked
  piece is its own entry in the critical-thinking record, attested only.
- **O4. Where the Lab model appears.** Recommended: in our open environment, as the flood page's companion; the guided
  Lab pages (`?sim=lab&page=a2p5|a3p2`) exist as stand-alone pages for measuring and testing only; guided flood pages
  keep no companion unless the owner asks.
- **O5. Scope.** Recommended: both placements' configurations as two pages of one `lab` adapter, each its own companion
  choice; rejected for now: one Lab model with both sets of controls unified (it means authoring a new Lab interactive,
  changing the model the curriculum uses).
- **O6. Option 3 alongside.** Recommended: keep the water-table proxy for ST-F-034 in the Flood Explorer; the Lab
  reveal is a second, direct route.

## 7a. The owner's answers, 2026-12-06 (verbatim; recorded by the orchestrator, Claude Opus 5.5)

Put to the owner as the five open decisions with this plan's recommendations (O2 and O2b in one item: "one stage with
tabs to switch between flood and lab, plus a strip for items carried between them. O2b: no switching while the
visible model is running"). The owner: "O2) yes; 03) agreed; O4) true except where the corresponding activity page had
one; O5) yes, I think? Explain; O6) yes".

- **O2 and O2b:** accepted as recommended (tabs in one stage, the carried strip; no switch while the visible model
  runs).
- **O3:** accepted as recommended.
- **O4:** accepted with the owner's exception: the Lab model is the open flood page's companion, AND a guided page has
  it where the corresponding page of the module had the Lab model. Orchestrator's reading (confirmed by the owner, below):
  the module's own Lab pages, a2p5 ("Water Model", the water-table interactive) and a3p2 ("That's how we flow", the
  permeability interactive), become real guided pages of the flood curriculum, not testing-only; no other guided flood
  page gains a Lab tab.
- **O5:** "yes, I think? Explain". Explained (2026-12-06): one model, two setups (a2p5 water table: Starting Water
  Level menu, rain slider, play/reset, follow droplet; a3p2 permeability: rain slider, play/reset, follow droplet; same
  model, different interactive definition); recommended = one `lab` simulation with two page setups, each its own
  companion choice; rejected = a new combined interactive (students would not see the curriculum's model). The owner:
  "yes on that description of O5." **Accepted as recommended.**
- **O4 confirmed:** asked whether the reading above is right, the owner: "correct on O4."
- **O6:** accepted as recommended.

## 8. Standing rules, boundaries, bail-outs, rejected options, open questions, risks

### Standing rules (carried)

Hazbot and the family never operate a simulation (no press of any Lab or Flood Explorer control, and no press of the
model tab on the student's behalf); no push, no remote, no deployment, no model API, no spending; generated stores
change only through `docs/pedagogy/store/authored/` and the generators; owner-approved wording is never altered (new
words are drafts for review: tab labels, sign wordings, card prompts); student data never enters the repository (plan
015's handling rules; aggregates only, no cell under 5); every unit writes a completion note with "Not verified"; flags
default off.

### Boundaries (do not)

- Obtain the Lab source, fetch anything from `lab.concord.org`, or log in anywhere: the owner's step (O1).
- Write a Lab patch this plan does not name; the only one it names, conditionally, is `patches/lab/0001-expose-model.patch`
  (publish model time, water-table height and droplet state on `window`), to be written only if L0 finds no readable
  path and the owner agrees, as plan 005 named `0006-frame-capture.patch` conditionally.
- Change any flood or wildfire patch, pin or fixture, or the flood adapter's `engine`, `predicates`, `graphControl`
  absences.
- Edit an approved triad, statement, sign wording or tour; edit `packages/stage/`, `docs/design/family/`,
  `assets/hazbot/`.
- Build a flood ladder or policy (plan 015 stage E).
- Change plan 014's wildfire paths or bytes.

### Bail-outs (bail out and report; do not decide)

- The source cannot be obtained without spend, a login, or contacting Concord; the licence is unclear.
- The Lab framework does not build on current tools with at most one named build patch.
- The Lab model does not complete our LARA handshake or log over iframe-phone, so a host change beyond passing a name
  would be needed.
- A needed reading of the model requires an unnamed patch.
- Switching or a tour would require pressing a control in either model.
- Two frames on one page push a flood spec past its `RUN_MS` bound (31 min) on the runner.
- Any existing fixture, the replay sha1, a snapshot schema sha1, or an approved wording would change.
- A finding contradicts an owner ruling (G3's cross-page ruling, TR-F-05's mechanism rule, plan 015's tiers).

### Rejected options, and why

- **(a) two pages as the primary design:** two records (one store per key) that no fold can link; a page change resets
  flood's trigger reader and reloads the Flood Explorer (75 to 261 s headless), losing the run in progress.
- **(b) side by side:** halves the Flood Explorer below its measured layout; two frames rendering at once (V8, M4b);
  split attention on short visits.
- **(d) the dialog:** host-less by design, modal, and the engine waits while it is open (amendment 75), so no support
  could act inside the Lab model.
- **Patching the Flood Explorer to draw soaking-in and runoff:** a large change to a pinned model; `patches/README.md`
  says no second flood patch is planned; the Lab model already shows it.
- **Videos or pictures instead of a model:** they let a student state a mechanism, not test it, which is what option 3
  already gives.
- **A separate record per model, joined later:** the inspector refuses a file whose simulation differs from the page's
  (plan 004 K8); linking needs one ordered record.
- **A new evidence kind for Lab events or switches:** a field and a named event carry it (section 3.4).
- **Counting a Lab observation plus a Flood Explorer run as one revealing comparison for ST-F-011:** pending O3;
  recommended no.
- **Pausing the Flood Explorer automatically on switch:** that is operating the simulation.

### Open questions (not blocking the draft)

- Which Lab build the a3p2 branch URL serves, and whether one pin can serve both interactives.
- Whether hidden frames advance (L0): this decides whether O2b's rule protects runs or only attention.
- Whether the Flood Explorer shows water standing on paved land away from the river (GAP-F-17's note).
- B4's result: which controls students used, and (after C1) whether Lab use goes with better statements.

### Risks

- **The Lab framework's age and build.** Unknown toolchain; Connected Bio's precedent needed a build patch (S11).
- **Performance.** A second WebGL or canvas frame on the runner's headless software rendering (V8, M4b); flood specs
  already take about 16 to 17 minutes each (plan 014 E1).
- **Scope growth.** Two models double the affordances, facts and tours; held items for flood are new (saved runs exist
  for wildfire only). The review gate L10 exists to stop growth.
- **The `student-event` meaning stretch** (`ModelShown` is the page's event): mitigated by the comment change and the
  fact that every fold ignores unknown names.

## 9. Size estimate

Units: 11 (L0 to L10), plus the owner's O1 to O6 and four review sheets (tab labels, L5, L7, L10). Agent time is
dominated by L0 (unknown toolchain) and L2/L3 (the first two-host page).

Browser time, one spec at a time, on plan 014's actuals (flood specs about 16 to 17 minutes each; E1's queue of three
counted runs plus six unedited specs ran from 02:19 to after 04:08, about two hours; `docs/completion/014-E1.md`):

| Unit | Browser work | Estimate |
|---|---|---|
| L0 | `lab-boots` (Lab load time unknown) plus measurements, one flood plus Lab co-load | 1 to 2 h |
| L1 | `lab-actions` | 20 to 40 min |
| L2 | `companion` (loads flood, one run) plus `flood-boots`, `flood-actions` unedited | 1 to 1.5 h |
| L3, L4, L5 | unit tests only | 0 |
| L6 | `held-items` (one flood run) plus wildfire `saved-runs`, `replay` unedited | 1 to 1.5 h |
| L7 | new tour spec plus `affordance-tour` unedited | 30 to 45 min |
| L8 | `flood-chooser` unedited | 20 to 35 min |
| L9 | `m-lab` three counted (each a flood run plus Lab work, about 20 to 25 min) plus seven flood specs unedited | 2.5 to 3 h |
| **Total** | | **about 7 to 10 hours of serial browser time** |

## Not verified / assumptions

**Read (from files, in this worktree at `4989e27` or the data folder's allowed files):** the two embeds, their URLs,
page texts, questions, keys, exemplars and native sizes (authoring JSON); the Lab event vocabulary (ORIENTATION
section 6); the Lab counts (A0 section 4); 22290's distribution (C1); the absence of any Lab source, bundle or
interactive JSON locally (`upstream.lock.json`, `upstream/` listing, repository search); the host, record, adapter,
store, replay and flood symbols named above (read in code); plan 014's and plan 004's measured costs; the G3 ruling;
the triads' mechanism convention; that `B4-lab-model.md` does not exist.

**Inferred or assumed (each for L0 or a later unit to settle):** that the Lab embeddable speaks iframe-phone `log` to
our LARA host; which slider, pulldown and button the logged events belong to (B4); that the a2p5 pulldown is the
starting water table; that the Lab model has no natural end; its rendering technology and frame cost; whether model
state is readable without a patch; that the Lab template's low / medium / high mean what the Flood Explorer's starting
levels mean; that the a3p2 model draws standing water on pavement; that neither model shows a levee; that one framework
pin can serve both interactives; the Lab's licence; where its interactives live; whether hidden frames keep rendering;
the browser-time estimates for anything Lab-specific; every design choice in sections 2 to 4 (ours, for the owner).
