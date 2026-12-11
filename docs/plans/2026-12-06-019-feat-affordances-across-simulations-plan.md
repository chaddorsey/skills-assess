---
title: "feat: one common framework for every page affordance, across simulations and curricula (a generalized simulation-and-curriculum API; wildfire and flood retrofitted onto it; then sentence starters, the interface's evidence request and \"Why?\", brought-back claims, glosses, resource cards with a wildfire resource inventory, the open flood page, and the Lab model and Connected Bio declared)"
type: feat
status: APPROVED by the owner 2026-12-06 with the answers in section 6a. Nothing in it has been started yet.
date: 2026-12-06
---

# Plan 019: affordances across simulations, on one common framework

**DRAFT, written 2026-12-06 by a planning agent (Claude Opus 5.5) for the orchestrator and the owner, from read-only
research in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `/Users/chaddorsey/.hazbot-worktrees/plan019`,
branch `plan019`, which starts from branch `flood-engine` at `6f647c5`. Nothing in it has been built. Once the owner
approves it, this document governs: where it and a goal statement differ, this document wins; where it and the code
differ, the code is the fact and the difference goes in a completion note.**

**The goal in one sentence:** define one generalized API (what a simulation supplies, and what a curriculum supplies)
through which every page affordance runs, retrofit wildfire and flood onto it with their behaviour byte-identical, and
then mirror the affordances that today run on only one simulation onto every simulation whose content allows it, with
every student-facing word and every statement still the owner's to approve.

## The owner's words this plan answers (verbatim; all recorded in plan 018)

1. Plan 018, amendment "(owner: wildfire claims on by default; affordances mirrored across simulations)": "yes, turn
   wildfire claims on by default -- and we want to mirror the affordances across all of the simulations, again by
   leveraging a common framework as much as possible."
2. Plan 018, amendment "(owner: saved runs and replay on flood)", on saved runs: "If we can lean on common architecture
   or a common engine in some way that would be great, as we want this across different models including the lab model
   in flood."
3. Plan 018 at commit `2be4b55` (branch `flood-engine`), on this plan's inventory naming wildfire's sentence frames as
   wildfire-only: "Yes -- we'll want sentence starters in flood too, good point. And you'll likely need to inventory
   wildfire for resources the way we did flood."
4. Plan 018 at commit `cb5a77a` (branch `flood-engine`), on this plan's direction: "Common framework as much as we can,
   so we can later pull another simulation/curriculum in, create a generalized API to run things, etc. Suggest things
   for me to approve when needed, but make your best guesses as well."

Consequences taken here: (a) section 3 defines the generalized API as a checklist for an N-th simulation and an N-th
curriculum, with worked examples; (b) every owner decision in section 6 carries a best guess and says whether work may
proceed on it (decisions on approved wording or student-facing content stay the owner's alone); (c) the units in
section 5 build the API first, retrofit wildfire and flood onto it, and only then add features.

## Start here (reading order for an agent with no history)

1. This document, all of it; then "Standing rules", "Boundaries" and "Bail-outs" (section 7) twice; then the unit you
   are given and every unit named under its **Depends on**.
2. Plan 018, `docs/plans/2026-12-05-018-feat-flood-engine-and-scaffolding-build-plan.md` (read the copy on branch
   `flood-engine`, which is newer than this branch's): its "Standing rules", "Boundaries", "Bail-outs", "Gates (every
   unit)", and the 2026-12-06 amendments "Unit RR1" (the pattern this plan generalises), "(unit DF1: defaults on)",
   "(DF1 review)" and "(owner: wildfire claims on by default; affordances mirrored across simulations)", plus the two
   owner amendments at `2be4b55` and `cb5a77a`.
3. `docs/completion/HANDOFF-2026-12-05.md`, section "START HERE" (state of the branches; how browser runs are queued).
4. Plan 016, `docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md`: section "How a
   simulation enters our activity today", section 4 and section 6 (units L1 to L10). The owner's answers l1 to l6
   (`docs/completion/OWNER-ANSWERS-2026-12-05.md`, rows `l1-interface` to `l6-fidelity`) settle its interface.
5. `docs/completion/018-P2.md` (the open flood page; its "Not verified" says facts and claims on page `open` are
   untested and probably empty).
6. Code, in this order: `apps/activity/src/main.ts`, `apps/activity/src/defaults.ts`,
   `apps/activity/src/sims/index.ts`, the four adapters `apps/activity/src/sims/{wildfire-model,flooding-model,
   connected-bio-spaces,lab}/adapter.ts`, `packages/contracts/src/sim.ts` (`SimAdapter`, `SimParts`),
   `packages/sim-host/src/bridge/index.ts` (`bridgeParts`, `bridgeRunHook`: the checking pattern), then each feature
   file named in section 1.
7. Progress is read from `docs/completion/019-<unit>.md` notes and the tests they name, never from memory of a session.

There is no `CLAUDE.md` in this repository. Plan 018's "Standing rules" and "Boundaries" apply to every unit here,
with the additions in section 7.

---

## 1. Inventory: every feature `main.ts` mounts, and the engine pieces they rely on (read in code at `6f647c5`)

Method: every `mount*` and `register*` call in `apps/activity/src/main.ts` was followed to its file; each file's
imports were listed (`grep "from \""`), and every place it tests the simulation's key (`ctx.sim.key`, the strings
`"flooding-model"` and `"wildfire-model"`, `FLOOD_KEY`, `PAGE_CHANGE_SIM`) was read. Counts of content were taken from
the generated tables in `packages/contracts/src/` and the authored files in `docs/pedagogy/store/authored/`. Where
something was not followed to the end it says **not verified**.

Simulation keys: `wildfire-model` (W), `flooding-model` (F), `connected-bio-spaces` (C), `lab` (L, plan 016 L0).

### 1.1 Summary table (features against simulations)

"yes" = runs there today (behind its switch); "no" = refused or never mounted there; "part" = mounts, but with a
reduced or empty effect, as stated in 1.2.

| # | Feature (file) | W | F | C | L | What ties it to one simulation (short; detail in 1.2) |
|---|---|---|---|---|---|---|
| 1 | Bridge (`packages/sim-host/src/bridge/index.ts`) | yes | yes | yes | yes | nothing: adapter members via `bridgeParts` |
| 2 | Hazbot on the stage (`features/hazbot.ts`) | yes | yes | yes | yes | nothing |
| 3 | Actions and the single gate (`features/actions.ts`) | yes | yes | yes | part | nothing (capability refusals by adapter member); Lab has no anchors (`LAB_ANCHORS = {}`) |
| 4 | Family (`features/family.ts`, `family-port.ts`) | yes | yes | yes | yes | nothing; the defaults profile turns it on for W and F only |
| 5 | Scripts (`features/script.ts`) | yes | yes | yes | no | adapter `scripts` and `predicates`; Lab has none |
| 6 | Opening (`features/opening.ts`) | yes | yes | no | no | table `OPENINGS` keyed by sim key in `packages/contracts/src/opening.ts` (W a2p3, F a1p7) |
| 7 | Page tour, `tour=1` (`features/tour-mount.ts`, `tour.ts`) | yes | no | no | no | adapter `scripts` named `tour-<page>`: only W has them (`tour-a2p3`, `tour-a2p4`, `tour-a2p5`) |
| 8 | Affordance tour, `affordance=<id>` (`features/affordance-tour.ts`) | yes | yes | no | no | table `TABLES` keyed by sim key in the feature file |
| 9 | Causal engine, `engine=causal` (`features/engine.ts` `mountEngine`, `engine/`) | yes | no | no | no | adapter `engine` member (W only); policy, facts, state and ladder tables are wildfire's |
| 10 | Thinking box with sentence frames (`features/thinking.ts`) | yes | no | no | no | mounted only with the engine; frame lists `FRAME_*` and type `ThinkingFrame` are wildfire's |
| 11 | Wildfire statement card (`features/statement.ts` `mountStatement`) | yes | no | no | no | mounted only with the engine; `WILDFIRE_STATEMENTS`; run choices from wildfire's `deriveRuns` |
| 12 | Saved runs and replay (`features/saved-runs.ts`, `replay.ts`) | yes | no | no | no | **unit RR1 of plan 018 is making this common now; this plan does not touch it** |
| 13 | Page change, "Next page" (`features/page-change.ts`) | yes | no | no | no | `PAGE_CHANGE_SIM = "wildfire-model"`, `WILDFIRE_PAGE_ORDER` |
| 14 | Flood statement card, `statements=1`, with `ask=1`, `revisit=1`, `signs=1`, `triads=1` (`features/flood-statement.ts`) | no | yes | no | no | refuses other keys; flood tables, lifecycle, run data, facts |
| 15 | Wildfire triads and signs (inside `statement.ts`, `statement-family.ts`) | yes | — | no | no | `WILDFIRE_TRIADS`, `WILDFIRE_SIGN_WORDINGS` passed by the wildfire mount |
| 16 | Resource tray, cards, note, risk dispute, `resources=1` (`features/resources.ts`) | no | yes | no | no | refuses other keys; `FLOOD_RESOURCES` in the feature file; flood wording rows |
| 17 | Flood chooser, situations and scheduler, `claims=1` + `situations=1` or `model=recorded:` (`features/engine.ts` `mountFloodChooser`, `engine/external/flood*.ts`) | no | yes | no | no | key test in `mountFloodChooser`; every table flood's |
| 18 | Wordless flood ladder, `flood-ladder=1` (`engine/ladder/flood-targets.ts`, via the chooser) | no | yes | no | no | flood target table; generic ladder underneath |
| 19 | Facts, tiers, time course, `facts=1`, `tiers=1` (`features/flood-facts.ts`, `sims/flooding-model/facts/`) | no | yes | no | no | refuses other keys; flood fold and in-frame reader |
| 20 | Flood words box, under `facts=1` (`features/flood-words.ts`) | no | yes | no | no | returns on other keys; flood run choices |
| 21 | Glosses and keys, `glosses=1` (`features/glosses.ts`) | no | yes | no | no | refuses other keys; `FLOOD_GLOSSES` in the feature file; flood rows |
| 22 | Claims maps and the menu, `claims=1` (`apps/activity/src/claims/*.ts`) | yes | yes | no | no | two-way ternaries on the key; `ClaimMapSim = "wildfire-model" \| "flooding-model"` |
| 23 | Wording table and drafts, `drafts=1` (`features/scaffold-words.ts`) | no | yes | no | no | reads `FLOOD_SCAFFOLD_WORDS` only |
| 24 | Open page, `page=open&open=1` (`sims/flooding-model/open-page.json`; `SimPages.behindSwitch`) | no | part | no | no | flood only; the mechanism `behindSwitch` is generic; no facts, claims or statements reach page `open` |
| 25 | Inspector, `inspect=1` (`features/inspector/`) | yes | part | part | part | Record tab and generic Runs tab for all; Runs, Learner, Policy, Ladder, Ideas tabs need the engine; Ideas reads `WILDFIRE_STATEMENTS` |
| 26 | Defaults profile (`apps/activity/src/defaults.ts`) | yes | yes | no | no | `DEFAULTS_PROFILE` keyed by sim; only W and F listed |

### 1.2 Per feature: where it runs, what ties it to one simulation, what is already generic

Each entry: **Runs on**; **Tied by** (imports, tables, authored stores, wording rows, patches); **Already generic**.

1. **Bridge.** Runs on all four. Tied by nothing: `createBridge(frame, adapter)` takes `bridgeParts(sim)` (anchors,
   `graphRead`, `regions`, `camera`) and `bridgeRunHook(sim)` (`runCapture`), each checked and throwing with the
   simulation's key and the member's name when present and of the wrong shape (`packages/sim-host/src/bridge/index.ts`
   lines 221 to 252). In-frame readers live per simulation under `packages/sim-host/src/sims/<key>/`; patches under
   `patches/<key>/` (wildfire 0004 seeding and 0005 run hook; flood 0001 camera; Connected Bio 0002 logging; Lab: none
   named in its adapter). **This is the pattern the whole plan follows.**
2. **Hazbot** (`features/hazbot.ts`): generic.
3. **Actions** (`features/actions.ts`): generic. `surfaceTables(adapter)` checks every anchor the layout names against
   the vocabulary (a stated start-up error otherwise); `capabilityRefusals` refuses an action needing an absent member,
   naming it; the record store is keyed `hazbot.evidence.<key>.v1.` (`evidence/store.ts`). Lab: the vocabulary has no
   anchors, so every pointing action is refused there (`packages/contracts/src/sims/lab.ts`, `LAB_ANCHORS = {}`).
4. **Family**: generic (`features/family.ts` imports only `@hazbot/stage` and contracts' family types); on every
   simulation page when `family=` is given (plan 003 amendment 68). DF1's profile adds `family=1` for W and F only.
5. **Scripts**: generic over `adapter.scripts` and `adapter.predicates`. W: `fixture-cross`, `family-demo`,
   `next-page`, `tour-a2p3/4/5`, `first-run-reward` (`sims/wildfire-model/scripts.ts`); F: `tour`, `claims-demo`
   (`sims/flooding-model/scripts.ts`); C: `population-tour`; L: none.
6. **Opening**: the feature is generic; the content table `OPENINGS` (`packages/contracts/src/opening.ts` line 182) is
   keyed by sim key: `WILDFIRE_OPENING` (page a2p3) and `FLOOD_OPENING` (page a1p7), plus
   `OPENING_SCENARIO_CAPTIONS` (`flood-opening` → wording row `W7-caption`, flood only). Plan 018 I3 added a caption
   only (`docs/completion/018-I3.md`).
7. **Page tour**: generic; content is the adapter's `tour-<page>` scripts, which only wildfire has. Flood's `tour`
   script does not carry the prefix, so `tour=1` is refused on flood (`tour-mount.ts` line 35).
8. **Affordance tour**: generic machinery; content table chosen by key in the feature file (`affordance-tour.ts` lines
   42 to 45): `WILDFIRE_AFFORDANCES` (12 entries) and `FLOOD_AFFORDANCES` (12), generated in
   `packages/contracts/src/claims/claim-affordances.ts` from `docs/pedagogy/store/authored/affordances-<sim>.json`.
9. **Causal engine**: wildfire only, by the adapter's `engine: { name: "causal" }` (`chooseEngine` refuses a simulation
   without it). Its pieces: `engine/index.ts` (imports `WILDFIRE_SIGN_WORDINGS`), `engine/policy/causal.ts`
   (`WILDFIRE_STATEMENT_POLICY`, `WILDFIRE_IDEA_NODES`, `WILDFIRE_STATEMENTS`), `engine/facts/` (`compare.ts` uses
   `FRAME_VARIABLES`; `supports.ts` uses `ENGINE_TARGET_IDS`), `engine/state/` (`index.ts` uses `WILDFIRE_IDEA_NODES`),
   `engine/external/propose.ts` and `snapshot*.ts` (`ENGINE_TARGET_IDS`, `IDEA_TARGET_IDS`, `WILDFIRE_CLAIM_MAP`),
   `engine/external/library.ts` (`RECORDED_PROPOSALS`), `engine/ladder/` (generic since plan 018 L1: `createLadder`
   takes `targets`, defaulting to `WILDFIRE_LADDER_TARGET_TABLE`). With `claims=1` the external snapshot gains the
   claims part (`features/engine.ts` line 307). DF2 (branch `df2`, `6fda726`, not in this branch's base) puts `claims=1`
   into wildfire's defaults. Plan 018's Boundaries forbid adding an `engine` or `predicates` member to the flood adapter.
10. **Thinking box with sentence frames** (`features/thinking.ts`): wildfire only (mounted inside `startEngine`'s
    `thinking`). Tied by: the frame "If I increase VARIABLE, then OUTCOME will DIRECTION" with lists `FRAME_VARIABLES`
    (drought, wind-speed, wind-direction, terrain, vegetation, spark-position), `FRAME_OUTCOMES` (spread, burned-area,
    intensity), `FRAME_DIRECTIONS` (increase, decrease, stay-the-same) in `packages/contracts/src/engine.ts` lines 289
    to 310; the record's `ThinkingFrame` type is built from those lists, so the `thinking` entry's `frame` field is
    wildfire-shaped; labels `VARIABLE_LABELS`, `OUTCOME_LABELS`, `DIRECTION_LABELS` in `thinking.ts` (lines 63 to 84);
    run choices from `sims/wildfire-model/run-data` `deriveRuns`; attachments and the shelf from `features/saved-runs.ts`
    (`SAVED_RUNS_WORDS`, `cardModel`). Whether the frame labels were owner-reviewed: **not verified**.
11. **Wildfire statement card** (`mountStatement`, `features/statement.ts` line 980): the card itself
    (`createStatementCard`) is generic, taking a table and options (`evidenceChoices`, `askWhy`, `revisit`,
    `bearsOnRuns`); the wildfire mount passes `WILDFIRE_STATEMENTS`, wildfire run choices (`runChoices` from
    `thinking.ts`) and approved strings `STATEMENT_CARD_WORDS` (`features/statement-words.ts`).
12. **Saved runs and replay**: wildfire only; `saved-runs.ts` and `replay.ts` import `packRun`, `replayQuery`,
    `unpackRun` from `@hazbot/sim-host/sims/wildfire-model` and `wildfireRunData`, `deriveRuns`; mounted only with the
    engine (`main.ts` line 200). **Plan 018 unit RR1** (worktree `/Users/chaddorsey/.hazbot-worktrees/rr1`, branch
    `rr1`) gives the adapter a run-record member and mounts the shelf on any simulation that declares it. This plan does
    not touch `saved-runs.ts`, `replay.ts`, or the run-record member; it lists the member in the API (section 3) as RR1
    defines it.
13. **Page change**: wildfire only, by `PAGE_CHANGE_SIM` and `WILDFIRE_PAGE_ORDER = ["a2p3", "a2p4", "a2p5"]`
    (`features/page-change.ts` lines 68 to 69, 366); mounted only with the engine; words `PAGE_CHANGE_WORDS` not
    reviewed. The reload uses the generic `sim.pages.query` and `simUrl`.
14. **Flood statement card**: flood only (`flood-statement.ts` line 287 refuses other keys). Tied by `FLOOD_CLAIM_MAP`,
    `FLOOD_STATEMENTS`, `FLOOD_SIGN_WORDINGS`, `FLOOD_TRIAD_STATEMENTS`, `FLOOD_TRIADS` (contracts),
    `floodRunData`, `floodRunLifecycle`, `floodPausedPastPeak`, `deriveRevisits` / `revisitBasis`
    (`sims/flooding-model/`), and the page rules `floodPoseProblem` (statement of this page, no run open, amendment 11
    unless an opening is on, D8's pause past the peak). Generic underneath: `createStatementCard`, the posers
    `createFamilyPoser` and `createTriadPoser` (`statement-family.ts`, every option defaulting to wildfire's),
    `deriveRunCores` (`evidence/runs.ts`), `ideaState`.
15. **Triads and family signs**: the posers are generic; content per simulation: `WILDFIRE_TRIADS` (21 rows),
    `FLOOD_TRIADS` (17) in `packages/contracts/src/statements/triads.ts`; sign wordings `WILDFIRE_SIGN_WORDINGS` (12),
    `FLOOD_SIGN_WORDINGS` (7) in `sign-wordings.ts`, all generated from `triads-<sim>.json`. Single signs (`signs=1`)
    are a test switch on both (owner, 2026-12-06); triads are the product path on both (`triads=1` in DF1's profile).
16. **Resources**: flood only (`resources.ts` line 586). Tied by `FLOOD_RESOURCES` (in the feature file: row ids,
    triggers, licence notes), wording rows W5 (cards), W6 (the "about this model" note), W11 (factor names), W13 (the
    family's claims) in `scaffold-wording-flood.json`, `FLOOD_STATEMENTS` (the risk dispute ST-F-013 against ST-F-012
    and ST-F-016), `floodRunLifecycle`, `buildFloodSnapshot`, `floodBearsOnRuns`. Generic underneath: the tray DOM,
    Hazbot's usher (`lookAt`, `moveTo`, `pointAt` with the surface id `tray-card`), the once-per-student rule.
17. **Flood chooser, situations, scheduler**: flood only (`features/engine.ts` lines 473 to 474). Tied by
    `engine/external/flood.ts` (`FLOOD_CLAIM_MAP`, `FLOOD_RULE_MOVES`, `FLOOD_POSING_MOVE`, `FLOOD_LADDER_*`, flood
    lifecycle and pause rule), `flood-situations.ts` (`FLOOD_SITUATION_ROWS`, `FLOOD_SCAFFOLD_DEFAULTS`,
    `FLOOD_ROUTE_TRIADS`, `FLOOD_LOAD_TABS`, `FLOOD_RESOURCES`, `FLOOD_TRIADS`), `flood-scheduler.ts`,
    `flood-situations-source.ts` (`FLOOD_FIRST_RUN_TARGET`), `flood-triggers.ts` (`FLOOD_PROPOSAL_TRIGGERS`,
    `FLOOD_SCAFFOLD_TRIGGERS`, `FLOOD_SEEN_ENOUGH_CONDITIONS`), `flood-library.ts`. **What is already generic in
    substance**: the rows are about claims and evidence ("applying to any claim", answer e3) and the scheduler's budget,
    priority, quiet interval and held cards name no simulation; the menu (`deriveTransitionMenu`) and the pick check
    (`checkPick`) take a claim map. **What is flood's**: the inputs (flood facts, seen-enough conditions A to E and
    water-table-at-surface, the pause past the peak), the anchors pointed at (Start, the time slider, displays), and
    the constants (`FLOOD_SCAFFOLD_DEFAULTS`).
18. **Wordless flood ladder**: the ladder (`engine/ladder/index.ts`) is generic since plan 018 L1; the flood table
    `FLOOD_LADDER_TARGET_TABLE` (`engine/ladder/flood-targets.ts`: `FLOOD_AFFORDANCES`, `FLOOD_BAR_ANCHORS`,
    `FLOOD_LADDER_CEILING`) is flood's content. Wildfire's own ladder (with a card rung that has words) is part of the
    causal engine.
19. **Facts and tiers**: flood only (`flood-facts.ts` line 156). Tied by `sims/flooding-model/facts/` (`fold.ts`,
    `seen-enough.ts`, `snapshot.ts`, `time-course.ts`, `consulted.ts`, `settings.ts`), the in-frame reader
    `readFloodTimeCourse` (`@hazbot/sim-host/sims/flooding-model`), contracts `flood-facts.ts`, `flood-seen-enough.ts`,
    `flood-snapshot.ts`, `flood-claim-tiers.ts`; `claims/tiers.ts`, `claims/stances.ts`, `claims/path-position.ts`,
    `claims/seen-enough-moments.ts` import flood modules directly. Wildfire's facts are a different fold
    (`engine/facts/index.ts` `deriveFacts`) with no seen-enough moment and no tiers.
20. **Flood words box**: flood only; a frame-free box (plan 011 F8: "a free-text box with NO sentence frame"), one
    `thinking` entry per saved version with `frame: null` and an optional run citation; reuses `thinking.ts`'s pure
    `planSave`, `latestVersions`, `runLabel`; run choices from `floodRunChoices`.
21. **Glosses**: flood only (`glosses.ts` line 374). Tied by `FLOOD_GLOSSES` (in the feature file: each a logged flood
    event → wording rows W4, W10, W12 → an anchor), `buildFloodSnapshot` (the "floodplain" gloss waits for a
    seen-enough moment with flooded area), `FLOOD_TIME_COURSE_FORMAT`. Generic underneath: placement (`placeGloss`, no
    overlap with any anchor), the ring's polling, once per visit.
22. **Claims machinery** (`apps/activity/src/claims/`): runs on W and F. Tied by two-way ternaries on the key:
    `affordances.ts` line 31, `pick.ts` lines 102 and 219, `menu.ts` lines 145, 179, 194, 244, 281, 319, and direct
    flood imports in `tiers.ts`, `stances.ts`, `state.ts`, `experiences.ts`, `runs.ts`, `reveal.ts` (flood levee banks),
    `snapshot-part.ts`; the union type `ClaimMapSim` (`packages/contracts/src/claims/claim-state.ts` line 29). Generic:
    `reach.ts` (`deriveClaimsWithinReach`, except one flood test at line 95), `menu.ts`'s `deriveTransitionMenu`
    signature (it takes the map and paths). Content: `WILDFIRE_CLAIM_MAP`, `FLOOD_CLAIM_MAP` (`claim-map.ts`),
    `WILDFIRE_CLAIM_PATHS`, `FLOOD_CLAIM_PATHS` (`claim-paths.ts`), generated from `claims-<sim>.json` (28 W, 26 F),
    `reveal-<sim>.json`, `dependencies-<sim>.json`.
23. **Wording table** (`features/scaffold-words.ts`): reads `FLOOD_SCAFFOLD_WORDS` only (generated from
    `docs/pedagogy/store/authored/scaffold-wording-flood.json`: 88 rows, 76 `draft`, 10 `approved-reuse`, 2
    `withdrawn`, none `approved`). The status rules (`shownAs`: approved shown; draft shown marked only with
    `drafts=1`; withdrawn never) name no simulation. Wildfire has no such table: its strings are constants in feature
    files (`STATEMENT_CARD_WORDS` approved; `PAGE_CHANGE_WORDS`, `SAVED_RUNS_WORDS`, `OPENING_WORDS` partly reviewed).
24. **Open page**: `?sim=flooding-model&page=open&open=1`. The mechanism is generic (`SimPages.behindSwitch` in
    `packages/contracts/src/sim.ts`, `resolveFrame` in `sim-frame.ts`); the page is flood's (`open-page.json`,
    `FLOOD_OPEN_PAGE_ROW`). Page `open` is not in `FLOOD_PAGE_IDS`, the claims maps' `availableOn`, nor any
    statement's `pages`, so `floodPoseProblem` refuses every statement there and the facts fold's `isPageId` rejects
    the page (018-P2 "Not verified": "facts and claims on page `open` are untested and probably empty"). With DF1's
    profile on, the open page therefore has Hazbot, the family, the tray's note, glosses that name no seen-enough
    moment, and no statements. **Not verified in a browser.**
25. **Inspector**: the Record tab and the generic Runs tab (`renderGenericRuns`, from the adapter's lifecycle and run
    data) run everywhere; the Runs, Learner, Policy, Ladder and Ideas tabs need the engine; Ideas reads
    `WILDFIRE_STATEMENTS` (`inspector/mount.ts` line 435). The flood chooser adds a header note.
26. **Defaults profile**: `DEFAULTS_PROFILE` keyed by sim key (`defaults.ts` lines 24 to 46); C and L get nothing.

### 1.3 Shared utilities (already generic; no change planned)

`features/ring.ts`, `bar-spot.ts`, `stand-aside.ts`, `home-watch.ts`, `squabble.ts`, `sign-length.ts`;
`evidence/record.ts`, `content.ts`, `digest.ts`, `runs.ts` (`deriveRunCores` with a lifecycle; but `createRunTracker`'s
default and `deriveRuns` are wildfire's: `evidence/runs.ts` imports `sims/wildfire-model/run-data` and
`run-lifecycle`), `upgrade.ts`, `export.ts`; `engine/ladder/budget.ts`, `episode.ts`, `fade.ts`.

---

## 2. Engine against content: what is common code and what each simulation or curriculum must author

### 2.1 Common code (one copy, reads only declared members)

The statement card; the family posers (single sign, triad); the claims fold, reach, menu and pick check; the evidence
tiers and stance folds once they read a facts member; the situations rows and the scheduler once they read a facts
member and a parameters member; the ladder; gloss placement and the once-per-visit rule; the resource tray, the usher
and the once-per-student rule; the wording status rules (`shownAs`); the opening; page and affordance tours; the page
change control; the words box with optional sentence starters; the inspector's tabs; the defaults merge.

### 2.2 Authored per curriculum (the owner writes or approves every student-facing item)

| Content | Store today | W | F | C | L |
|---|---|---|---|---|---|
| Approved statements | `statements-<sim>.json` → `packages/contracts/src/statements/<sim>.ts` | 53 ids | 41 ids | 51 authored, all `basis: "inferred"`, none approved, none generated | none (uses flood's ST-F-034, ST-F-035 after plan 016 L5) |
| Claims map, reveal, dependencies, paths | `claims-`, `reveal-`, `dependencies-<sim>.json` → `claim-map.ts`, `claim-paths.ts` | yes | yes | none | none (plan 016 L5: `reveal-lab.json`) |
| Triads and sign wordings | `triads-<sim>.json` → `triads.ts`, `sign-wordings.ts` | 21, 12 | 17, 7 | none | none (plan 016 L5 drafts) |
| Affordances and tours | `affordances-<sim>.json` → `claim-affordances.ts` | 12 | 12 | none | none (plan 016 L7) |
| Wording rows (interface words) | `scaffold-wording-<sim>.json` | **none** (constants in feature files) | 88 rows, none approved | none | none |
| Glosses (event → row → anchor) | `FLOOD_GLOSSES` in `features/glosses.ts` | **none** | yes (rows draft) | none | none |
| Resource cards and the "about this model" note | `FLOOD_RESOURCES` in `features/resources.ts`; W5, W6 rows | **none; no inventory** | yes (rows draft) | none | none |
| Ladder targets (wordless) | `FLOOD_LADDER_TARGET_TABLE`; wildfire `LADDER_TARGETS` | yes (worded engine ladder) | yes | none | none (no anchors) |
| Situations parameters | `FLOOD_SCAFFOLD_DEFAULTS`, `FLOOD_FIRST_RUN_TARGET` | none | yes | none | none |
| Seen-enough definitions | `flood-seen-enough.ts` | **none** | yes | none | plan 016 L4 |
| Sentence-starter lists | `FRAME_*` in contracts `engine.ts` | yes | **none** | none | none |
| Opening | `OPENINGS` in contracts `opening.ts` | a2p3 | a1p7 | none | none |
| Page order for "Next page" | `WILDFIRE_PAGE_ORDER` | a2p3 → a2p5 | **none** | none | none |
| Page tours (wordless scripts) | adapter `scripts` `tour-<page>` | 3 | **none** | none | none |

### 2.3 Where the owner must write or approve content (each blocks only what a student sees)

1. **Flood sentence-starter lists** (variables, outcomes, directions as the student reads them). Unit F1 drafts them
   as wording rows; the owner approves them.
2. **Wildfire wording rows** for every interface string mirrored onto wildfire (the evidence request's two choices,
   "Why?", the revisit lines W3, glosses, cards, the note). Unit A5 moves the rows that name no simulation into a
   common table (status unchanged); anything wildfire-specific is drafted in a new `scaffold-wording-wildfire.json`.
3. **Wildfire glosses** (which events, which words). Unit F3 drafts; the owner approves.
4. **Wildfire resource cards and its "about this model" note**, from the inventory of unit R0; owner review in R1
   before any card reaches a student.
5. **Statements on the open flood page** (decision OD2): no new statements, but a new place for approved ones.
6. **Flood page order** for "Next page" (OD10) and **flood page tours** (OD11; wordless, but what Hazbot shows).
7. **Connected Bio statements** (51 inferred, none approved) before any statement, claim or triad runs there (OD12).
8. **Lab content** comes from plan 016 L4, L5, L7 (owner reviews named there).
9. **Wildfire seen-enough definitions** (OD9) are engine definitions, not words: proceed on the guess, owner may revise.

---

## 3. The generalized API: what a simulation, and a curriculum, supply to get every common feature

### 3.1 The design (and why it extends RR1's pattern rather than replacing it)

RR1's pattern (plan 018, "Unit RR1"): one per-simulation member the adapter declares, checked like `bridgeParts`
(absent: the feature is off there; present and malformed: a stated start-up error naming the simulation and member),
with the common feature reading only that member. This plan keeps exactly that discipline and adds one distinction the
owner's "another simulation/curriculum" asks for: **a simulation is not a curriculum**. The Lab water model is a
second simulation inside flood's curriculum (sequence 678, pages a2p5 and a3p2); a new curriculum could reuse the
Flood Explorer with other pages and statements. So:

- **Simulation members** stay on `SimAdapter` (`packages/contracts/src/sim.ts`): how to load, see, read and record
  the simulation. Checked by `bridgeParts`, `bridgeRunHook`, RR1's run-record check, and a new `simParts` check for
  the new members (`facts`, `starterVocabulary`).
- **Curriculum members** live in one object the adapter names: `adapter.curriculum` (a `Curriculum` from
  `apps/activity/src/curricula/<id>/index.ts`), whose members are each optional and each checked by a new
  `curriculumParts(curriculum, sim)` in `apps/activity/src/curricula/parts.ts`, written exactly as `bridgeParts` is.
  Two simulations may name one curriculum (flood and Lab both name `geo-flood-678`).
- **Every common feature reads only the members it needs**, and is mounted on a page when its switch is on AND the
  members are declared; otherwise it refuses with a stated reason on `window.__hazbot.<feature>Refused`, as `facts=1`
  does today. No feature tests the simulation's key once retrofitted (checked by a test, unit A1).
- **The page knows which features it can run**: `capabilitiesOf(adapter)` returns, per feature, `on-capable` or the
  list of missing members; a test pins the table for all four simulations (unit A1), so adding a simulation shows at
  once what it gets.

*Rejected:* members flat on `SimAdapter` (Lab would duplicate flood's content, and a new curriculum on an existing
simulation would need a second adapter); keeping tables keyed by sim key in feature files (today's `OPENINGS`,
affordance `TABLES`, the claims ternaries: a third simulation needs an edit in every feature); one big "pedagogy"
member (it would be the `engine` member plan 018 forbids on flood under another name, and could not be checked
member by member).

### 3.2 Checklist for an N-th simulation

| # | Item | Where | Gives | Exists today as |
|---|---|---|---|---|
| S1 | Pinned source, build, patches | `upstream.lock.json`; `patches/<key>/`; `scripts/build-sim.mjs` | the bundle | W, F, C, L |
| S2 | Adapter with `key`, `title`, `interactiveName`, `pages` (`list`, `query`, optional `behindSwitch`), `layout` | `apps/activity/src/sims/<key>/adapter.ts`; registry `sims/index.ts` | the page boots | W, F, C, L |
| S3 | `vocabulary` (anchors, regions, graph series) | `packages/contracts/src/sims/<key>.ts` | Hazbot can look, point, ring; tours; glosses; ladder | W, F, C (5 anchors); L empty |
| S4 | Event stream into the record (LARA `log`) | patch or shell | the record | W, F, C (patch 0002), L (shell) |
| S5 | `runLifecycle`, `runData`, `runPhase` | `sims/<key>/run-lifecycle.ts`, `run-data.ts` | runs, run choices, "no card mid-run" | W, F (no `runPhase` on F); C none (no runs); L none (plan 016 L1) |
| S6 | `graphRead`, `regions`, `camera`, `graphControl`, `highlight` (optional) | `packages/sim-host/src/sims/<key>/`, `layout.ts` | graph and region pointing | W all; F graphRead, regions, read-only camera |
| S7 | Run record and replay (RR1's member; name as RR1 defines it) | adapter; in-frame hook by patch | saved runs, shelf, replay | W (`runCapture`, patch 0005); F after RR1 (patch 0002) |
| S8 | **`facts`** (new): `fold(entries, page)` giving settings per run, visits, `runOpen`, the run's state at a pause, seen-enough moments with their condition; optional in-frame series reader | `sims/<key>/facts/` | tiers, revisit, situations, glosses at moments, resources by path | F only (to be wrapped, unit A6) |
| S9 | **`starterVocabulary`** (new): ids of the settings and outcomes a starter can name, each tied to a setting id the facts read | adapter | sentence starters (labels come from the curriculum's wording) | W (`FRAME_*`, wrapped in A6) |
| S10 | `scripts`, `predicates` (optional) | `sims/<key>/scripts.ts` | scripts, page tours | W, F, C |
| S11 | `curriculum` (names one curriculum) | adapter | everything in 3.3 | none yet (unit A1 creates them) |

### 3.3 Checklist for an N-th curriculum

| # | Member (all optional) | Authored store → generated table | Gives | W | F | C | L (shares F) |
|---|---|---|---|---|---|---|---|
| K1 | `pages`: page table (ids, offered settings, what each page reveals) | `packages/contracts/src/sims/<sim>-page-table.ts` | claims reach, visits, page rules | yes | yes | ids only | 2 pages |
| K2 | `statements`: approved table, kinds, `pages` per statement, sign wordings | `statements-<c>.json`, `triads-<c>.json` | statement card, single signs, opinion answer | yes | yes | not approved | via F |
| K3 | `triads` | `triads-<c>.json` | family disputes | yes | yes | no | plan 016 L5 |
| K4 | `claims`: map, paths, affordances, claim affordances | `claims-`, `reveal-`, `dependencies-`, `affordances-<c>.json` | claims part, menu, pick check, affordance tours | yes | yes | no | plan 016 L5, L7 |
| K5 | `wording`: interface rows with status | `scaffold-wording-<c>.json` (+ the common table, unit A5) | every new interface string | no | yes | no | via F |
| K6 | `starters`: labels for the simulation's starter vocabulary | wording rows `ST-<c>-*` | sentence starters | constants (wrapped) | no | no | no |
| K7 | `glosses`: event → rows → anchor | `glosses-<c>.json` (moved out of `glosses.ts`) | glosses | no | yes | no | no |
| K8 | `resources`: cards, note, disputes, triggers, licences | `resources-<c>.json` (moved out of `resources.ts`) | the tray | no | yes | no | no |
| K9 | `ladder`: wordless ladder targets | `ladder-<c>.json` or the existing table | the wordless ladder | engine's own | yes | no | no |
| K10 | `situations`: parameters (defaults, first-run anchor, slider anchor, which rows run) | `situations-<c>.json` | the situations scheduler | no | yes | no | no |
| K11 | `opening` | contracts `opening.ts` | the opening | yes | yes | no | no |
| K12 | `pageOrder` | `pages-order-<c>.json` | "Next page" | yes | no | no | no |
| K13 | `openPages`: pages behind a switch and the rule that maps one to curriculum pages | `open-pages-<c>.json` | the open page's statements and moments | no | no (OD2) | no | no |
| K14 | Reporting extractor | `sims/<key>/reporting/extractor.ts` | the critical-thinking record | yes | yes | no | no |

### 3.4 Worked example: the Lab water model against the checklists (state at `6f647c5`)

- S1 to S4: present (plan 016 L0: `lab` key, shell, six events, two pages). S3: no anchors (`LAB_ANCHORS = {}`), so
  no pointing, tour, gloss or ladder can run until plan 016 L1 finds anchors.
- S5: absent (plan 016 L1 adds spans). S7: absent; RR1 says the Lab model's rain is unseeded and needs a seeding
  patch first. S8: absent (plan 016 L4). S9: none.
- S11: unit A1 points it at flood's curriculum (`geo-flood-678`), giving it K1 for its two pages; K2 to K4 reach it
  only through plan 016 L5's Lab reveal entries (ST-F-034, ST-F-035), approved by the owner.
- So today the capability table (unit A1) must show for `lab`: family, Hazbot, record, inspector Record tab; every
  other feature "missing: vocabulary anchors / runLifecycle / facts / curriculum.statements for this page".

The flood worked example (what A2 to A7 produce): S1 to S8 present (S8 wrapped from `sims/flooding-model/facts/`), S9
drafted in F1; K1 to K5, K7 to K11 present after retrofit; K6 drafted (owner); K12 absent (OD10); K13 open (OD2).

---

## 4. Common-framework design per feature family

Each family: the member(s); what moves where; the pattern. All checks are written as `bridgeParts` is: absent →
`null`; present and malformed → throw `the simulation "<key>" has a <member> member that is not <shape>` (or
`the curriculum "<id>" ...`).

1. **Keyed tables already outside the adapter** (opening, affordance tours, page order, page tours, defaults):
   `curriculum.opening`, `curriculum.claims.affordances`, `curriculum.pageOrder`; page tours stay adapter `scripts`
   (already the pattern); `DEFAULTS_PROFILE` stays keyed by sim key (it is configuration, not content) but gains a
   test that every key it names is in `SIMS`.
2. **Claims** (`curriculum.claims`: map, paths, affordances, claim affordances): the ternaries in `claims/*.ts` take the
   member; `ClaimMapSim` widens to `string`. The direct flood imports in `tiers.ts`, `stances.ts`, `path-position.ts`,
   `seen-enough-moments.ts`, `state.ts` move behind the facts member (family 4).
3. **Statements, signs, triads** (`curriculum.statements`, `curriculum.triads`): one mount, `mountStatementCard`, used
   by both today's mounts; the page rule (`floodPoseProblem`) becomes a generic rule over the facts member's `runOpen`
   and pause read plus the statement's `pages`; wildfire's engine path keeps calling the same card.
4. **Facts** (`adapter.facts`): an interface `SimFacts` in contracts with `fold`, `visits`, `runOpen`,
   `pausedPastPeak` (optional), `seenEnough` (optional), `series` (optional in-frame reader). Flood's member wraps
   `sims/flooding-model/facts/` unchanged. Wildfire's member (unit F2) wraps `engine/facts` reads for runs and
   settings and adds seen-enough by OD9's guess; it never changes `engine/facts` (the replay sha1 is the check).
5. **Wording** (`curriculum.wording` plus the common table): `scaffoldWords(id, search)` gains the table; a row id
   prefix `C-` marks a common row (names no simulation); `shownAs` is unchanged.
6. **Interface affordances** (ask and "Why?", revisit, glosses, resources, the wordless ladder): each reads statements,
   facts, wording and its own curriculum member; the feature file loses its key test.
7. **Situations** (`curriculum.situations` + facts + claims): `createSituationsSource` takes the parameters; flood's
   rows and constants are flood's member; the H2 product run is the regression check.
8. **Sentence starters** (`adapter.starterVocabulary` + `curriculum.starters`): one words box (`features/words-box.ts`)
   with an optional starter: free text always allowed; the starter fills the text (as wildfire's frame does). Wildfire's
   `thinking.ts` keeps its own frame and record shape unchanged (`frame` of type `ThinkingFrame`); other simulations
   record the starter in a new optional field `starter: { variable, outcome, direction }` of string ids on the
   `thinking` entry (contracts `evidence.ts` / `engine.ts`), validated against the declared vocabulary. *Rejected:*
   widening `ThinkingFrame` to strings (it is in the engine snapshot schema; wildfire's bytes would change); a second
   entry kind (the reporting extractor reads `thinking`).
9. **Open pages** (`curriculum.openPages`): a rule mapping the open page, at each moment, to the curriculum pages
   whose map matches the map in view (flood: `activeTimePeriod`, read from the latest `TimePeriodChanged` or the
   page's `preset`); statements, claims reach and situations then read the union of those pages. Off by default behind
   its own switch until OD2 is answered.

---

## 5. Units, in order (the API first, then the retrofit, then the features)

### Order and dependencies

```
U0 ─► A1 ─► A2 ─► A3 ─► A4 ─► A5 ─► A6 ─► A7 ─► (retrofit done: G-A review)
                                              ├─► F1 sentence starters (needs A5, A6; OD3, OD4)
                                              ├─► F2 wildfire facts + ask/Why + revisit (needs A4, A5, A6; OD7, OD8, OD9)
                                              ├─► F3 wildfire glosses (needs F2; owner content)
                                              ├─► R0 wildfire resource inventory ─► R1 owner review ─► R2 wildfire cards (needs A7)
                                              ├─► F4 situations on wildfire (needs F2; OD6: not on the guess)
                                              ├─► F5 the open flood page (needs A7; OD2)
                                              ├─► F6 page order and page tours on flood (needs A2; OD10, OD11)
                                              ├─► F7 Lab and Connected Bio declarations (needs A1; plan 016 L1 for anchors)
                                              └─► F8 inspector reads the members (needs A4, A6)
then DF3 (defaults, OD13) ─► G2 REVIEW GATE
```

R0 needs nothing built and may start at once, in parallel with U0. A1 to A7 change files many features share, so they
run one at a time in one worktree. **Every unit that edits `apps/activity/src/main.ts` starts after RR1 is merged into
`flood-engine`** (RR1 changes `main.ts`'s saved-runs mount); before that, U0, A1 (no `main.ts` change) and R0 may run.

### Gates (every unit; plan 018's "Gates (every unit)", restated)

`npx tsc --noEmit` exit 0 in `packages/contracts`, `packages/sim-host`, `packages/stage`, `packages/reporting`,
`apps/activity`; `npx vitest run` in the four packages and `cd apps/activity && npx vitest run --maxWorkers=3`;
`npm run -s test:scripts`; `node scripts/check-no-notify.mjs`; `node scripts/pedagogy-check.mjs`;
`node scripts/pedagogy-surface.mjs --check`; gate C (`cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run
--maxWorkers=3`, then `git diff --exit-code -- fixtures/wildfire-model fixtures/flooding-model fixtures/claims-map`,
unless the unit's Files list names a fixture); the replay (`cd apps/activity && REPLAY_OUT=<scratch>/replay.json npm
run -s replay`, then `shasum`) equals `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18` (Unit G2c (owner, 2026-12-07, 'all
recommendations' item 1; was 2ffbf03f03320221154b8e06492be1657bc37c1d): the sole difference is the added descriptor
row, `docs/completion/019-G2c.md`); the H2 product run
(`HAZBOT_E2_PRODUCT=1 HAZBOT_E2_FIXES=all,D8-strict`, run as `docs/completion/018-DF1.md` records it) gives
`e2-aggregates.json` sha1 `49b21b124590002e4793c5cac5ae95dcadf5c4a8`; every `*.schema.json` unchanged unless the unit
names it. **Test counts:** activity passed = U0's count + exactly the number of `it(` / `test(` cases the unit's diff
adds (counted by `git diff <base> -- 'apps/activity/src/**/*.test.ts' | grep -cE '^\+\s*(it|test)\('`), skipped = U0's
count; the four packages and test:scripts likewise. Recorded at `ba59c42` (code identical to `6f647c5`, whose later
commits touch only two documents): activity 3337 passed, 6 skipped; contracts 53, sim-host 167, stage 341, reporting
148; test:scripts 256 pass, 0 fail; pedagogy-check 21. **U0 re-reads them; do not copy these.** Browser specs run
only through `tools/e2e/run-queue.sh` (`tools/e2e/README.md`), profile OFF unless a spec passes `defaults=on`.

"The wildfire specs" below means, UNEDITED: `statement.spec.ts`, `statement-family.spec.ts`, `statement-opinion.spec.ts`,
`statement-two-runs.spec.ts`, `thinking.spec.ts`, `ft2-triads.spec.ts`, `engine-smoke.spec.ts`, `page-change.spec.ts`,
`opening.spec.ts`, `affordance-tour.spec.ts`, `wordless-tour.spec.ts`, `saved-runs.spec.ts`, `replay.spec.ts`,
`wildfire-claims-probe.spec.ts`. "The flood specs": `flood-statement.spec.ts`, `flood-ask.spec.ts`,
`flood-revisit.spec.ts`, `flood-triads.spec.ts`, `flood-signs.spec.ts`, `flood-situations.spec.ts`,
`flood-glosses.spec.ts`, `flood-resources.spec.ts`, `flood-resources-tray.spec.ts`, `flood-ladder.spec.ts`,
`flood-words.spec.ts`, `flood-open.spec.ts`, `claims-demo.spec.ts`, `m-flood-scaffold.spec.ts`, `opening-caption.spec.ts`,
`defaults-on.spec.ts`. All in `apps/activity/e2e/`.

### U0: baselines

- **Files:** `docs/completion/019-U0.md` only.
- **Done when:** the note records every gate's number at the unit's base commit, the replay sha1 and H2 sha1 (each
  equal to the values above, or bail out), and the base commit's hash; `git status` clean afterwards.
- **Bail-outs:** the replay or H2 sha1 differs at the base → bail out and report — do not decide.

### A1: the API types, the checks, the curricula, the capability table (no behaviour change)

- **Files:** `packages/contracts/src/sim.ts` (`SimAdapter.curriculum?`, `facts?`, `starterVocabulary?`; types
  `SimFacts`, `StarterVocabulary`), new `packages/contracts/src/curriculum.ts` (`Curriculum` and its member types,
  all optional), new `apps/activity/src/curricula/parts.ts` (`curriculumParts`, `simParts`), new
  `apps/activity/src/curricula/{wildfire-830,geo-flood-678,connected-bio-573}/index.ts` (each exporting a curriculum
  whose members are all absent at this unit), the four adapters (one `curriculum:` line each; Lab names
  `geo-flood-678`), new `apps/activity/src/curricula/capabilities.ts` (`capabilitiesOf`) and
  `capabilities.test.ts`; `docs/completion/019-A1.md`.
- **Done when:** `capabilities.test.ts` pins, for each of the four keys, the feature list of section 1.1 with "on-
  capable" exactly where 1.1 says "yes" today (keyed features still decide by key in A1; the table states the target
  after A7 in a second pinned table marked `afterRetrofit`); `curriculumParts` tests throw the stated message for each
  member given a malformed value (one test per member); gates hold with no fixture, replay, H2 or schema change; the
  wildfire specs and flood specs are not required (no runtime change: `main.ts` untouched).
- **Bail-outs:** a member's type cannot be expressed without importing app code into contracts → bail out and report
  — do not decide.

### A2: keyed tables onto members (opening, affordance tours, page order)

- **Depends on:** A1; RR1 merged.
- **Files:** `packages/contracts/src/opening.ts` (keep `OPENINGS` exported, now built from the curricula),
  `features/opening.ts`, `features/affordance-tour.ts`, `features/page-change.ts` (read `curriculum.pageOrder`;
  `PAGE_CHANGE_SIM` removed), the three curricula; tests beside them.
- **Done when:** a new test (`apps/activity/src/curricula/no-key-tests.test.ts`) asserts that none of
  `features/opening.ts`, `features/affordance-tour.ts`, `features/page-change.ts` contains the string
  `"wildfire-model"` or `"flooding-model"` (A7 widens the list); `opening.spec.ts`, `opening-caption.spec.ts`,
  `affordance-tour.spec.ts`, `page-change.spec.ts`, `wordless-tour.spec.ts` pass UNEDITED; standard gates.
- **Bail-outs:** a wildfire spec needs an edited expected value → bail out and report — do not decide.

### A3: the claims member

- **Depends on:** A2.
- **Files:** `apps/activity/src/claims/{affordances,pick,menu,reach,experiences,runs,reveal,snapshot-part}.ts`,
  `packages/contracts/src/claims/claim-state.ts` (`ClaimMapSim` → `string`), the curricula, `features/engine.ts`
  (wildfire's claims part reads the member).
- **Done when:** `grep -nE "sim === \"(wildfire|flooding)-model\"" apps/activity/src/claims/*.ts` (non-test) prints
  nothing; every claims test passes UNEDITED; gate C clean for `fixtures/claims-map`; `claims-demo.spec.ts`,
  `wildfire-claims-probe.spec.ts`, `flood-situations.spec.ts` pass UNEDITED; replay and H2 unchanged.
- **Bail-outs:** a generated claims fixture changes → bail out and report — do not decide.

### A4: the statements and triads members, one card mount

- **Depends on:** A3.
- **Files:** `features/statement.ts`, `features/flood-statement.ts`, `features/statement-family.ts`, new
  `features/statement-mount.ts` (`mountStatementCard`), `main.ts`, the curricula.
- **Done when:** both mounts call `mountStatementCard`; `flood-statement.ts` has no key test; the wildfire specs and
  the flood specs pass UNEDITED (one queued pass each); replay and H2 unchanged.
- **Bail-outs:** a posing entry's bytes differ in any fixture → bail out and report — do not decide.

### A5: the wording member and the common table

- **Depends on:** A4.
- **Files:** `docs/pedagogy/store/authored/scaffold-wording-flood.json` (rows that name no simulation MOVE, unchanged
  in status and text, to a new `scaffold-wording-common.json` with ids kept), `scripts/pedagogy-scaffold-wording.mjs`
  (reads both, emits `packages/contracts/src/statements/scaffold-wording-common.ts` and the flood table), its test,
  `features/scaffold-words.ts` (the table from the curriculum, then the common table).
- **Done when:** a test asserts each moved row's `text`, `parts` and `status` are byte-equal to its flood row at the
  base commit (read with `git show <base>:docs/pedagogy/store/authored/scaffold-wording-flood.json`); the union of the
  two generated tables has 88 rows; the flood specs pass UNEDITED; the owner's filled review sheets are untouched
  (`git diff --exit-code -- docs/pedagogy/review/`).
- **Bail-outs:** any row's status or text would change → bail out and report — do not decide. Which rows "name no
  simulation" is the agent's reading; the list goes in the note for the owner (not a gate).

- **A5 bail-out resolved by the orchestrator (2026-12-06, best guess under the owner's standing direction; the owner may
  overrule):** option (b) of `docs/completion/019-A5.md`. A move breaks four pins that predate plan 019: the 88-row and
  76/10/2 counts in `scripts/pedagogy-scaffold-wording.test.mjs`, `FLOOD_SCAFFOLD_WORDS` length 88 in
  `features/scaffold-words.test.ts`, the owner's review sheet generated from the flood document, and the W1 marks in
  `018-W1-marks.md`, which name rows of one file. So **no row moves.** `scaffold-wording-flood.json` keeps all 88 rows
  and stays the one place their words and statuses change. The new `scaffold-wording-common.json` is an authored list
  of the ids that name no simulation (ids only, no words). The generator emits `scaffold-wording-common.ts` from that
  list, reading each row's words from the flood document. `features/scaffold-words.ts` looks a row up in the
  curriculum's table, then in the common table. Rejected: (a) rewriting the pinned counts over the union and
  rendering the review sheet from two files, because it edits tests' expected values and the owner's sheet's
  source for no gain until a second simulation has scaffold words; (c) waiting for the W1 marks, because under (b) the
  marks apply to one file whatever the order. **Done when, under (b):** the common table's rows are byte-equal to
  their flood rows (the same test as before); every existing pin passes UNEDITED; `git diff --exit-code --
  docs/pedagogy/review/`; the flood specs pass UNEDITED. When a second simulation gets scaffold words, a real move is
  planned then, with the owner.

### A6: the facts member and the starter vocabulary

- **Depends on:** A5.
- **Files:** `sims/flooding-model/facts/index.ts` (new: flood's `SimFacts`), `sims/flooding-model/adapter.ts`,
  `features/flood-facts.ts` (reads the member; key test removed), `claims/{tiers,stances,path-position,
  seen-enough-moments,state}.ts` (read the member), `sims/wildfire-model/adapter.ts` (`starterVocabulary` wrapping
  `FRAME_VARIABLES`, `FRAME_OUTCOMES`, `FRAME_DIRECTIONS` unchanged).
- **Done when:** `flood-facts*.test.ts` pass UNEDITED; both snapshot schemas unchanged; H2 unchanged; the flood specs
  pass UNEDITED; `thinking.spec.ts` passes UNEDITED.
- **Bail-outs:** a facts snapshot schema changes → bail out and report — do not decide.

### A7: glosses, resources, ladder targets, situations parameters onto the curriculum (flood only)

- **Depends on:** A6.
- **Files:** `features/glosses.ts`, `features/resources.ts`, `engine/ladder/flood-targets.ts`,
  `engine/external/flood-situations*.ts`, `flood-scheduler.ts`, `features/engine.ts` (`mountFloodChooser` → a
  `mountSituations` with no key test), new authored `glosses-flood.json`, `resources-flood.json` with a generator each
  (or the tables moved verbatim into `curricula/geo-flood-678/`; the agent picks and records why), the flood
  curriculum.
- **Done when:** `capabilities.test.ts`'s `afterRetrofit` table is now the live table (the test passes with the first
  table replaced by it); no feature file contains a key string (the A2 test widened to every file under `features/`
  except `inspector/`); the flood specs pass UNEDITED; H2 `49b21b12…` and replay `2ffbf03f…` unchanged.
- **Bail-outs:** H2 differs → bail out and report the first differing table cell — do not decide.

### G-A: retrofit review (orchestrator; not a stop for the owner)

The orchestrator reruns every gate and one queued pass of every spec (profile OFF) and records it in plan 019.

### F1: sentence starters on every simulation that declares them

- **Depends on:** A5, A6; OD3, OD4 (proceeds on the guesses for the machinery; the lists are owner content).
- **Files:** new `features/words-box.ts` (the box with an optional starter; `flood-words.ts` becomes its flood mount),
  `packages/contracts/src/evidence.ts` (optional `starter` on `thinking`), `evidence/upgrade.ts` if needed,
  `sims/flooding-model/adapter.ts` (`starterVocabulary`: draft ids rain-amount, storm-length,
  starting-water-level, levees, time-period; outcomes flooded-area, river-stage; directions as wildfire's), flood
  wording rows `W-ST-*` (draft) in `scaffold-wording-flood.json`, a switch `starters=1`; new
  `apps/activity/e2e/flood-starters.spec.ts`.
- **Done when:** without `starters=1` the flood words box's DOM equals today's (the flood specs pass UNEDITED, in
  particular `flood-words.spec.ts`); with it and `drafts=1`, the spec fills a starter, saves, and the record holds one
  `thinking` entry whose `starter` ids are in the declared vocabulary and whose text equals the starter's sentence;
  free text alone still saves (`starter` absent); wildfire's `thinking.spec.ts` passes UNEDITED and wildfire fixtures
  are byte-identical (gate C); the reporting extractor test for flood passes UNEDITED.
- **Bail-outs:** the engine snapshot schema must change → bail out and report — do not decide. Showing any starter
  words to students before the owner approves them: never (they are draft rows).

### F2: wildfire facts, then the evidence request, "Why?" and revisit on wildfire

- **Depends on:** A4, A5, A6; OD7, OD8, OD9 (all proceed on the guesses).
- **Files:** new `sims/wildfire-model/facts/index.ts` (wildfire's `SimFacts`: runs and settings through the existing
  `deriveRuns`; seen-enough per OD9's guess; no pause-past-peak), `sims/wildfire-model/adapter.ts`, the wildfire
  curriculum (`ask` and `revisit` enabled), `features/statement-mount.ts`; tests; new
  `apps/activity/e2e/wildfire-ask.spec.ts`.
- **Done when:** with `ask=1&revisit=1&drafts=1&engine=causal` on a2p5 the spec answers a posed statement citing
  "None of these", writes one `rationale` entry after "Why?", and after a second run meeting the moment brings the
  claim back with one revisit link in `deriveRevisits`; without `ask=1` and `revisit=1` the wildfire specs pass
  UNEDITED; replay `2ffbf03f…` unchanged (the replay runner never sets the new switches).
- **Bail-outs:** wildfire's engine, policy or facts module needs a change → bail out and report — do not decide.

- **Amended 2026-12-07 (orchestrator, after F2's report, `docs/completion/019-F2.md`):** departure accepted. Wildfire's
  facts (`sims/wildfire-model/facts/index.ts`, OD9 PROVISIONAL) are NOT on `adapter.facts`; `features/statement.ts`
  (wildfire's engine card) imports `wildfireFacts` directly. Measured reason: adding `facts: wildfireFacts` to the
  wildfire adapter failed 10 existing tests, and more than pins: every flood-switch feature that tests `adapter.facts`
  (flood-facts, flood-statement, flood-words, words-box, flood-chooser, facts-time-course) would mount on wildfire,
  and `flood-facts.ts` casts the member to flood's shape. Follow-up, named here so it is not lost (common framework):
  guard those features by the facts member's shape, not by its presence, then move wildfire's facts onto the adapter
  with the named edits (`facts-member.test.ts` has("facts") gains wildfire; `capabilities.test.ts` wildfire rows drop
  "facts" from missing lists; the five "on wildfire ... refused" tests become shape-guard tests). Best place: F8 or
  a small unit before DF3. Also open: OD9's moment is read as "natural end, or a pause with something burned and a
  zero last hourly burn rate in every zone"; the zero-rate reading is the agent's interpretation.

- **F2b built 2026-12-07 (`docs/completion/019-F2b.md`); orchestrator rulings:** (1) in `capabilities.test.ts` the
  wildfire rows' "facts" is REPLACED by "statements no engine poses", not dropped (dropping would mark statement-card,
  facts-tiers and words-box on-capable on wildfire, which refuses them); accepted. (2) The guard
  `engineFreeFacts(adapter)` (`curricula/parts.ts`) checks the curriculum's `claims.engine`, not a new facts-member
  declaration (no shape separates wildfire's facts from flood's and the Lab's); shape is checked where read
  (`isFloodFoldFacts`, `isMomentFacts`); accepted. (3) The words box and the chooser log no refusal reason on wildfire
  (their unedited tests require an empty debug handle); accepted. Consequence for F4: `mountSituations` refuses any
  curriculum whose engine poses its statements, so F4 must change that guard for situations on wildfire (a named edit
  there, with old value).

### F3: glosses on wildfire

- **Depends on:** F2; owner content (wildfire gloss rows, drafted here).
- **Files:** `glosses-wildfire.json` (draft rows: which logged wildfire events, which anchor), wildfire wording rows,
  the wildfire curriculum; `apps/activity/e2e/wildfire-glosses.spec.ts`.
- **Done when:** without `drafts=1` no gloss element exists on a2p3 with `glosses=1` (rows are drafts); with it, the
  first drought change shows exactly one box marked "[draft]" beside the drought control, never over an anchor (the
  geometry check `placeGloss` asserts no overlap); the wildfire specs pass UNEDITED.
- **Bail-outs:** an event the gloss needs is not logged by wildfire → bail out and report — do not decide.

- **Amended 2026-12-07 (orchestrator-named edits after F3's bail-out, `docs/completion/019-F3.md`):** three pinned
  values that change because wildfire's curriculum now declares `glosses`; old values kept in comments:
  (1) `curricula/capabilities.test.ts` gains `afterF3` (= `afterF6` with wildfire `glosses` ON; was
  `no("curriculum.glosses","facts")`) and `pinsToday` compares against it; (2) `curricula/curricula.test.ts` wildfire
  members `["glosses","resources"]` (was `["resources"]`); (3) `features/glosses.test.ts` "refused on another
  simulation" stub key `connected-bio-spaces` (was `wildfire-model`, which now has the member). Owner content waiting:
  `docs/pedagogy/review/glosses-wildfire.md` (7 rows, PROPOSED, words under the `glosses` key of
  `scaffold-wording-wildfire.json`). To check, not decided: R2's "warming" trigger in `curricula/wildfire-830/resources.ts`
  reads `ZoneUpdated.droughtLevel`; F3 reports the live simulation logs `moisture`, but `droughtLevel` appears in
  `fixtures/wildfire-model/evidence-two-runs.jsonl` and `log-stream-rung1.jsonl`, so which key the current build logs
  must be measured in a browser before changing the trigger.

### R0: the wildfire resource inventory, made as flood's was (no product change)

- **How flood's was made (traced):** the teacher materials were catalogued in
  `docs/pedagogy/flooding-model/TEACHER-RESOURCES.md`, `TEACHER-EDITION.md`, publications in `PUBLICATIONS.md` with
  every quotation checked in `publications-quote-check.tsv`; the module's pages in `PAGES.md`; plan 015 unit E1b built
  the concept map (`docs/analysis/flood-data/E1b-concept-map.md`, machine form `tools/flood-data/concept-map.json` by
  `tools/flood-data/build-concept-map.mjs`), classing 27 concepts as outside-critical and giving each a channel; the
  owner's answers c3, c4, c7, d1, d3, d5 chose cards; plan 018 W0 drafted the card rows W5 and the note rows W6 in
  `scaffold-wording-flood.json`, each with a `source` cell citing `PAGES.md` lines or the simulation's code; plan 018 P4
  built `FLOOD_RESOURCES` naming those rows, triggers and licence notes (`docs/completion/018-P4.md`); RC1 and RC2 moved
  them into the tray. **Not traced:** which of the teacher-resource or publication items reached a W5 row directly
  (the W5 `source` cells read cite `PAGES.md` and E1b, not the publications).
- **Wildfire sources that exist:** `docs/pedagogy/wildfire-model/{LESSON,PAGES,SCAFFOLDS,TEACHER-EDITION,
  TEACHER-RESOURCES}.md`; the activity sequence `docs/inputs/concord-sequence-830.json` and
  `docs/research/pedagogy/4-activity-sequence.md`; publications `docs/research/pedagogy/3-publications.md` and
  `5-original-module-background.md`; teacher inputs `docs/inputs/teacher/wildfire-model/` (four Google Doc texts, one
  FEMA PDF and its text); misconceptions `docs/pedagogy/misconceptions/wildfire-behaviour.md`; the wildfire store
  (`claims-`, `reveal-`, `triads-`, `affordances-wildfire.json`, `lesson-`, `guidance-`, `scaffolds-wildfire-model.json`).
- **Gaps (each to be closed or stated in R0's note):** no `docs/pedagogy/wildfire-model/PUBLICATIONS.md` (the
  publications are in `docs/research/pedagogy/3-publications.md`, written 2026-11-20 to another method); no wildfire
  `publications-quote-check.tsv`; no wildfire concept map (no E1b analogue, no `tools/wildfire-data/`); no
  `scaffold-wording-wildfire.json`; the module's pictures are not in the repository (as for flood) and their licences
  are not established; wildfire has no student-data analysis of the kind flood's A0 to D2 gave (none is needed for an
  inventory; none may be made without the owner).
- **Files:** new `docs/pedagogy/wildfire-model/PUBLICATIONS.md` (from `3-publications.md`, re-checked, no network
  unless the owner allows), `docs/pedagogy/wildfire-model/publications-quote-check.tsv`, new
  `docs/analysis/wildfire/R0-concept-map.md`, `tools/wildfire-data/concept-map.json` and
  `tools/wildfire-data/build-concept-map.mjs` (on the flood script's pattern), `docs/pedagogy/review/wildfire-resources.md`
  (the owner's review sheet: each proposed card and note line with its source, licence status and channel);
  `docs/completion/019-R0.md`.
- **Done when:** `node tools/wildfire-data/build-concept-map.mjs --check` exits 0; every quotation in the new
  `PUBLICATIONS.md` has a row in the quote-check file whose `result` is `found` or states why not (a check script
  exits 0); every proposed card in the review sheet cites a file and line under `docs/`; every picture is marked
  "licence not established" unless a source states one; `git diff --name-only <base>` lists only the files above.
- **Bail-outs:** any network fetch, login, or spending → bail out and report — do not decide.

### R1: the owner reviews the wildfire resources (a stop for the owner)

The owner marks `docs/pedagogy/review/wildfire-resources.md` (or a private review page with answer buttons, as plan
018's G1 used). The marks are recorded verbatim in `docs/completion/019-R1.md`. Nothing in R2 is shown to a student
before this.

### R2: wildfire cards and note in the tray

- **Depends on:** R1, A7.
- **Files:** `resources-wildfire.json`, wildfire wording rows W5-W and W6-W, the wildfire curriculum;
  `apps/activity/e2e/wildfire-resources.spec.ts`.
- **Done when:** only rows the owner approved have status `approved`; without `drafts=1` exactly the approved cards
  render; the spec opens one card by a click and finds its approved text; the wildfire specs pass UNEDITED.
- **Bail-outs:** a card needs a picture whose licence is not established → bail out and report — do not decide.

### F4: the situations scheduler on wildfire (only if the owner says so: OD6)

- **Depends on:** F2; OD6 answered "yes". On the guess ("no") this unit is not built.
- **Done when (if built):** behind `situations=1` only; without it, replay and the wildfire specs unchanged.

- **Built 2026-12-07 (`docs/completion/019-F4.md`); orchestrator review:** no bail-out; replay `2ffbf03f…` and H2
  unchanged with the switch off. Coexistence built on option A (the agent's, from the `model=` precedent): with
  `situations=1` (+ `engine=causal`, `claims=1`) the table is the page's only chooser and the engine's policy is off
  (its prompts, hints and questions too, not only its posings); each card still goes through `engine.startStatement`
  (source `rules`), so wildfire's rules, budget and quiet interval decide. The narrower option (suppress only the
  engine's posings) needs a new `engine/index.ts` option, which section 7 forbids: option B on
  `docs/pedagogy/review/situations-wildfire.md`, for the owner. Accepted provisionally because it is switch-gated;
  `situations=1` is NOT in wildfire's defaults (OD13 does not name it), so DF3 does not add it. Named edits: the
  `mountSituations` guard, `afterF4` (wildfire situations ON), wildfire members gain "situations". Correction to the
  brief: flood's situations rows are not generated (A7 moved them verbatim into `geo-flood-678/situations.ts`);
  wildfire's are generated by the new `scripts/pedagogy-situations.mjs`.

- **F4b (2026-12-07, after the owner's engine ruling in section 7 Boundaries):** build option B of
  `docs/pedagogy/review/situations-wildfire.md`'s coexistence question: with `situations=1` the engine keeps its
  prompts, hints and questions and yields only its statement posings to the common scheduler, through a general
  engine option (orchestrator's best guess; the owner may still choose another option on the sheet).

- **F4b built 2026-12-07 (`docs/completion/019-F4b.md`); orchestrator review:** accepted. `EngineOptions.statementPosing:
  "policy" | "external"` (general; names no simulation); with `situations=1` wildfire's engine keeps rows 1 to 8, the
  ladder, budget and quiet interval and poses statements only through `startStatement`. Replay and H2 unchanged; the
  one spec edit (the proposer line) keeps its old value. Known gaps, named for F4c: (1) a card due within the engine's
  20 s quiet interval after the engine's own prompt is refused and never retried (unit-measured: prompt ends 48.3 s,
  table fires 53 s, ST-W-012..015 refused); F4c holds a quiet-interval refusal until its `until` (as plan 018 SC1
  holds recorded proposals), opt-in on the common scheduler so flood is unchanged. (2) With "external" the policy's
  triad rule is off too, so `triads=1` with `situations=1` poses no triads on wildfire; F4c reports whether the table
  should carry triads, without building it.

- **F4c built 2026-12-07 (`docs/completion/019-F4c.md`); orchestrator review:** accepted. Common scheduler option
  `holdOnQuiet` (+ `holdRecheck`), opt-in; wildfire on, flood off; one card held (the first refused in a delivery, the
  one the scheduler's order would have posed), offered at its `retryAt`; replay, H2, gate C unchanged; no engine edit
  (the engine already returned `until`; `carryRule` now passes it on). Named next as **F4d** (general engine edits under
  the owner's ruling, switch-gated): (1) the `episode-open` refusal carries the open episode's latest end as `until`,
  so the same hold covers a card due while the engine's prompt is open (browser-measured: ask at spark+20.5 s, episode
  closed 50.5 s, table fired 50.0 s, ST-W-012..015 lost); (2) triads with `situations=1`: option B of the F4c report,
  when the engine runs with `statementPosing: "external"` and a triads UI, the public `startStatement` applies FT2's
  triad rule (`decideTriad`), so the table picks when and which statement and FT2 picks triad or card.

### F5: the open flood page

- **Depends on:** A7; OD2 (machinery proceeds on the guess behind a new switch `open-statements=1`, off in DF1's
  profile until the owner answers).
- **Files:** `curricula/geo-flood-678/open-pages.json` (open → curriculum pages by map: past a1p7, a2p1, a2p6; present
  a3p4, a4p5, a4p7, a5p2; future a5p4, a5p5, from `pages.json`'s `preset`), the facts member (page `open` folded
  with the map in view), `features/statement-mount.ts` (statements of the mapped pages), the situations source (the
  moments a2p1 uses); `apps/activity/e2e/flood-open-statements.spec.ts`.
- **Done when:** the spec on `page=open&open=1&open-statements=1` runs past on Heavy rain 3 days past hour 96, pauses,
  and a card or triad is posed whose statement's `pages` include a past page; after a switch to future and a run, a
  posed statement's `pages` include a future page; `flood-open.spec.ts` passes UNEDITED; nothing changes on the nine
  curriculum pages (the flood specs pass UNEDITED; H2 unchanged).
- **Bail-outs:** the record must carry the open page's map at a run for the fold and no existing entry does → bail
  out and report — do not decide.

### F6: page order and page tours on flood

- **Depends on:** A2; OD10, OD11 (proceed on the guesses behind switches off by default).
- **Done when:** `page-change.spec.ts` UNEDITED; a new spec moves a1p7 → a2p1 between runs on flood with the record
  carrying on (one `rung` entry), refused while a run is open.
- **Amended 2026-12-07 (orchestrator-named edits, direct consequences of F6):** F6 bailed out on four expected values
  that pinned "flood has no page order and no page tours". Edited by the orchestrator, old values kept in comments:
  (1) `curricula/capabilities.test.ts` gains `afterF6` (= `afterL8` with flood's `page-tour` and `page-change` ON;
  were `no("scripts tour-<page>")`, `no("curriculum.pageOrder")`) and `pinsToday` compares against it;
  (2) `curricula/curricula.test.ts` pins flood's `pageOrder` to a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4, a5p5
  (was undefined); (3) `sims/flooding-model/surface.test.ts` known-scripts list and (4) `claims/moves.test.ts` flood
  script keys gain the nine `tour-<page>` names (were `tour, claims-demo`). Open, not decided: whether flood's page
  tours get `tour:<page>` moves in contracts' `claim-moves.ts` as wildfire's do.
- **Open before DF3 turns `nextpage=1` on (F6 report, 2026-12-07):** after "Next page" on flood the record and frame
  move to the next page, but statements, situations, facts, glosses, resources and the open view keep the page they
  loaded on, so an a1p7 statement could be posed on a2p1. Orchestrator's best guess: make flood's page change a full
  page navigation (the record persists), rather than teaching every feature to read the record's current page.
  Not verified in a browser by F6: the statement card blocking the button, the unsaved-run line, tours on pages
  other than a1p7, a tour after "Next page", a tour alongside the chooser, resources or glosses.

- **Closed 2026-12-07 by F6b (`docs/completion/019-F6b.md`):** on flood with a persisted record, "Next page" writes
  its one `rung` entry, sets the address (`replaceState`, every switch kept) and reloads the document; a sessionStorage
  arrival mark (`features/page-arrival.ts`) stops the new load writing a second `rung`. Every feature mounts fresh on
  the new page (browser: a1p7-only statements refused on a2p1 with "not a statement of this page (a2p1)"; `tour-a2p1`
  plays after the change). Orchestrator accepted: an in-memory record keeps F6's in-place change (a reload would lose
  it); no history entry (Back does not return); wildfire unchanged.

### F7: the Lab model and Connected Bio declared

- **Orchestrator note (2026-12-07):** the Lab half of F7 is taken by plan 016 section 6b, unit L1 (rewritten on this
  plan's API at `ac9b84a`, merged at the commit after `63c52ac`). F7 keeps Connected Bio only. Plan 016 6b.2 proposes
  two API additions this plan does not have: one curriculum with a face per simulation (`labFace`, so reach is not
  all-or-nothing; `curricula/index.ts` `reaches()`), and a K15 `companions` member for a page hosting a second
  simulation. Both proceed on the orchestrator's best guess; the owner may overrule.

- **Depends on:** A1; for the Lab, plan 016 L1 (anchors, lifecycle).
- **Done when:** `capabilities.test.ts` pins Lab's and Connected Bio's rows as section 3.4 states; with plan 016 L1
  merged, the Lab row gains exactly the features whose members L1 supplies, and `lab-boots.spec.ts` passes UNEDITED.

### F8: the inspector reads the members

- **Done when:** on flood the Ideas tab lists flood statements (a test with a flood fixture); `inspector.spec.ts`,
  `inspector-ideas.spec.ts`, `inspector-family.spec.ts` pass UNEDITED.

- **Amended 2026-12-07 (orchestrator, merging F8 after plan 016 L5m):** F8 (built at `36961d5`) gave the Lab no Ideas
  tab because its face listed `statements` in `drafts`, and bailed out on what the Lab should show. L5m (merged first)
  entered the owner's approval ("lab claims review is good as it stands now"), so `statements` left `labFace.drafts`
  and F8's own rule now gives the Lab an Ideas tab with its face's table. Named merge edit in
  `features/inspector/ideas-members.test.ts` (old values kept in comments): Lab `drafts` not.toContain("statements")
  (was toContain), `ideasTable(labAdapter)` is the face's table (was null), `tabAvailable("ideas", lab, …)` true (was
  false). The bail-out's question (drafts shown in the inspector with `drafts=1`) no longer arises for the Lab's
  statements; it stays open for any future curriculum whose statements are drafts (best guess: `drafts=1` shows them
  marked as drafts).

### DF3: the defaults profile (OD13)

- **Done when:** `DEFAULTS_PROFILE` gains the new switches named in OD13's answer; `defaults.test.ts` passes with only
  added cases; `defaults-on.spec.ts` passes UNEDITED.

- **DF3 built 2026-12-07 (`docs/completion/019-DF3.md`); orchestrator review:** the done-when ("`defaults.test.ts`
  only added cases", "`defaults-on.spec.ts` UNEDITED") could not hold: both pin DF1/DF2's profile word for word.
  Orchestrator-named edits (direct consequences), applied from the agent's patch
  `docs/completion/019-DF3-proposed-pin-edits.patch`, old values in comments: `defaults.test.ts` wildfire's merged
  search string, the profile-contents pin, wildfire `draftsOn` true (was false); `defaults-on.spec.ts` the three
  `added` lists, test 1 expects flood a2p1's `openStatementsRefused` ("page a2p1 is not an open page of this
  simulation's curriculum"; option (a), kept over a silent null, which would change `open-statements.test.ts:156`),
  test 2 wildfire tray count 1 (was 0; `resources=1` and R2's cards). Profile: flood + `starters`, `open-statements`,
  `nextpage`; wildfire + `ask`, `revisit`, `glosses`, `resources`, `starters`, `drafts`; Lab entry (OL10) `claims`,
  `statements`, `facts`, `tiers`, `flood-ladder`, `drafts`, `family`; Connected Bio none. Left out with questions: Lab
  `situations` (no page mount), `triads` (flood's triad set), `ask`/`revisit`/`starters` (browser check first).
  Capability `open-page` row now `needs([member("openPages")])`; `afterDF3`. Save at 1440x900 now in view
  (`index.html`, `.surface-left` rules only); the owner has not seen the new Save position. Open: wildfire's thinking
  region overflows at 1440x900 (724 vs 584 px; its button stays visible).

### G2: REVIEW GATE (stop here for the owner)

Pictures of each mirrored affordance on wildfire and flood, the capability table for all four simulations, the list of
draft rows awaiting approval, and every gate's numbers. Nothing further is built until the owner rules.


- **G2 reached 2026-12-07 (`docs/completion/019-G2-review.md`). The owner, after reading that G2 was reached
  (verbatim): "continue".** Read by the orchestrator as: continue with work that needs no new owner ruling; the ten
  G2 items stay open and nothing is approved by building. Scope taken: (1) unit **G2a**, entering approved but unbuilt
  Lab claims rows (plan 016 L5 sheet rows 7, 8: TR-F-L1/L2 posed on the open flood page; row 12: route groups
  ANY-F-034/035), bailing out if H2 or the replay moves; (2) unit **G2b**, the open faults in the G2 review (wildfire's
  thinking region at 1440x900, the "warming" trigger key, the queue's silent wait, the `claims/linked.ts` idea path for
  a Lab span saved on page `open`, two Lab setups sharing frame key `lab`). Not taken: the linked-piece descriptor
  (moves the replay: a re-pin is the owner's), any draft wording, any default switch not already in the profile.
- **The owner's G2 answers, 2026-12-07, verbatim** in `docs/completion/019-G2-review.md` ("Owner's answers"), with what
  each letter means and the units that enter them (M1, M2, G2a, G2b). Summary: every best guess except spark B, graph
  B (glosses) and 3a B (page tours show only what is new since the page before).
- **The owner, 2026-12-07 (verbatim):** "if there are questions, make your best guesses and proceed as much as
  possible; I'll be away and want you to finish so I can review the full product and tweak from there." Read by the
  orchestrator as: decide every open question on its best guess (recorded with alternatives) and carry the work to a
  finished, reviewable product; still never: move the replay sha1 or H2 without the owner (bail-outs stand), approve
  new student-facing words (draft them, marked), push, publish or spend. Remaining sequence: M1, M2 → G2a, G2b → a
  full browser pass of every spec → handoff → merge `flood-engine` into `main` locally (as at G1-16) → a review guide
  for the owner.
- **The owner, 2026-12-07 (verbatim): "all recommendations"**, answering the orchestrator's four-item explanation
  (recorded in full in `docs/completion/019-G2-review.md`, "Owner's later answers"). Meaning: (1) item 8a is now
  **build** the descriptor `linked-mechanism-and-effect-with-evidence` (rubric 3.2, counted toward no level) **and
  re-pin the replay only if the sole difference is the added descriptor row**; anything more is a bail-out. This
  supersedes G2 8a=A ("not yet") and agrees with Lab sheet row 14. (2) item 8b: both misconception statements are
  **approved as drafted**. (3) W15: wildfire's run picker says **hours**, both lines approved. (4) W1: **build** the four
  marks W4-graph-peak, W4-relief, W4-permeability-key, W4-read-graph (B) behind the existing switches. Units: G2a enters
  (2); G2b enters (3); new unit **W1m** builds (4); new unit **G2c** builds (1) after G2a and G2b merge, so the replay
  difference it measures is its own.
- **G2c built 2026-12-07** (`docs/completion/019-G2c.md`): the descriptor, rubric 3.2, no rule names it. Replay
  re-pinned `2ffbf03f…` → `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18` (one added row, `0 | 0`; nothing else moved); H2
  `49b21b12…` unchanged. Held for the orchestrator or owner: `docs/completion/019-G2c-wiring.patch`, which lets
  `floodExtractor` read plan 016's fold (one line in `claims/unchanged.test.ts`'s pinned list, as R1's was); replay
  with it applied is the same `2ba4fae3…`.
---

## 6. Owner decisions, each with a best guess

"Proceed on the guess" means the build goes ahead on the guess unless the owner says otherwise. Decisions on approved
wording or student-facing content are the owner's alone: the machinery may be built behind a switch, with draft rows
(shown only with `drafts=1`, marked "[draft]"), but nothing reaches a student before the owner approves it.

1. **OD1. The API's shape:** simulation members on the adapter, curriculum members in one curriculum object the adapter
   names (section 3). **Best guess:** as designed. **Proceed on the guess: yes.**
2. **OD2. The open flood page: what Hazbot, the family and statements do there.** **Best guess (the orchestrator's
   recommendation):** the curriculum pages' statements for the map in view, at a2p1's moments. Read here as: the
   statements whose `pages` include a curriculum page on the map in view (past: a1p7, a2p1, a2p6; present: a3p4,
   a4p5, a4p7, a5p2; future: a5p4, a5p5), posed at the same situations (seen-enough moments, pauses past the peak) the
   table raises on a2p1; the family raises the triads whose target is among them; Hazbot does on the open page what it
   does on a curriculum page (wordless ladder, ushering cards; glosses are the interface's). *Alternatives:* (b) no
   statements on the open page, exploration with the wordless ladder, glosses and tray only; (c) every flood statement
   at any time. **Proceed on the guess: machinery only, behind `open-statements=1`, off by default;** turning it on is
   the owner's (it is where approved statements appear to students). "At a2p1's moments" is this agent's reading of
   the orchestrator's phrase; confirm it.
3. **OD3. Flood's sentence-starter lists** (what the student reads). **Best guess:** variables "the amount of rain",
   "how long the storm lasts", "the starting water level", "levees", "the time period"; outcomes "the flooded area",
   "how high the river gets"; directions as wildfire's. **Owner's alone** (student-facing words); built as draft rows.
4. **OD4. Does flood keep a frame-free option?** **Best guess:** yes. One box, free text always allowed, the starter
   optional and filling the text, as wildfire's box already allows (`thinking.ts`: "Free text is always allowed"); the
   frame-free design of plan 011 F8 is kept by making the starter optional, not by a second box. **Proceed on the
   guess: yes** (behind `starters=1`; no student sees starter words before OD3).
5. **OD5. Wildfire resource cards and note.** **Best guess:** the inventory (R0) proposes cards for the wildfire
   concepts outside the model the way E1b did for flood. **Owner's alone** for every card (R1).
6. **OD6. The situations scheduler on wildfire.** **Best guess:** no; wildfire keeps its causal engine and policy
   (pinned by the replay sha1; plan 014 D-A rejected bundling situations into `propose.ts`); wildfire gets the
   interface affordances (F2, F3, R2) without the scheduler. **Proceed on the guess: yes** (F4 not built).
7. **OD7. Does answer e1 ("The interface asks -- the robot is a wordless guide and encourager.") apply to what is
   added to wildfire?** **Best guess:** yes for every added affordance; wildfire's existing engine unchanged.
   **Proceed on the guess: yes.**
8. **OD8. Wildfire's evidence-request and "Why?" words.** **Best guess:** reuse flood's rows (they name no
   simulation; moved to the common table in A5, statuses unchanged). **Owner's alone** to approve; until then draft.
9. **OD9. A wildfire seen-enough moment** (needed for revisit and moment-timed glosses). **Best guess:** a run's
   natural end, or a pause at which the fire has stopped spreading, on a page whose claims map offers the claim
   (provisional, labelled so in code). **Proceed on the guess: yes** (not student-facing; the owner may revise).
10. **OD10. "Next page" on flood.** **Best guess:** Concord's order a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4,
    a5p5, between runs only, behind `nextpage=1` off by default; button words are the existing unreviewed
    `PAGE_CHANGE_WORDS`. **Proceed on the guess: machinery yes; default-on and the words are the owner's.**
11. **OD11. Wordless page tours on flood** (`tour-<page>` scripts). **Best guess:** one per page from the flood
    affordance tours of that page's controls. **Proceed on the guess: yes, behind `tour=1`** (wordless, no new words).
12. **OD12. Connected Bio and the Lab model.** **Best guess:** Connected Bio gets only what needs no content (family,
    Hazbot, record) until the owner approves its statements (51 inferred); the Lab model gets flood's curriculum
    through plan 016's units. **Proceed on the guess: yes**; approving Connected Bio's statements is the owner's alone.
13. **OD13. Defaults for the new switches.** **Best guess:** add `ask=1`, `revisit=1`, `glosses=1`, `resources=1`,
    `starters=1`, `drafts=1` to wildfire's profile and `starters=1` to flood's, for internal testing (as G1-1: "nothing
    goes to students anyway"); `open-statements`, `nextpage`, `situations` on wildfire stay off. **Proceed on the
    guess: yes for internal testing;** the owner may say no.
14. **OD14. One statement-card mount on wildfire too** (`statements=1` mounting the card without `engine=causal`).
    **Best guess:** yes, the card mounts wherever the curriculum declares statements and the switch is on; with the
    engine on, the engine poses through the same card. **Proceed on the guess: yes.**
15. **OD15. The inspector's Ideas tab on flood.** **Best guess:** yes. **Proceed on the guess: yes.**

---

## 6a. The owner's answers (2026-12-06, verbatim) and what they settle

Put to the owner by the orchestrator: (1) "Wildfire's engine: should it eventually move onto the same offer-rules
framework as flood? My guess is yes, as a later unit: it changes wildfire's behaviour, and the fixed replay value
would need re-pinning with your approval." (2) "Open page: offer the statements of the curriculum pages that use the
map in view, at the same moments a2p1 uses (seen-enough moments, pauses past the peak)." And the orchestrator's two
changes to this draft: put `open-statements=1` and `nextpage=1` in the defaults for internal testing; and the
two-engine question above. The owner: "yes on your recommendation for plan 019 questions."

- **OD6 reversed:** wildfire moves onto the common situations framework (unit F4 is built), as a later unit after the
  retrofit; it changes wildfire's behaviour, so its replay sha1 changes and the re-pin goes to the owner as a bail-out
  ("bail out and report — do not decide") with the old and new values and the first differing entry.
- **OD2 confirmed** as read in item 2 above ("at a2p1's moments" = the situations the table raises on a2p1).
- **OD13 amended:** `open-statements=1` and `nextpage=1` join flood's defaults profile for internal testing (DF3).
- **Status of this plan:** approved as drafted with these answers; no longer a draft. Student-facing content (OD3,
  OD5, OD8, the words of OD10) still waits for the owner's approval, as section 6 says.

## 6b. Feature N1: notes on run cards (the owner, 2026-12-06)

The owner, while trying the merged page: "First feature that's obvious: The student should be able to annotate run
cards with a brief text note (Prompt them to add a note on saving, allow the note to be edited once created, and add a
text "Add a note" link to the bottom of a card that doesn't yet have a note."

### N1: a brief note on every saved item, on the common saved-runs feature (build now, in parallel with A4 to A7)

- **Where:** `features/saved-runs.ts` (the common shelf since RR1), so every simulation with the saved-runs member gets
  it (wildfire and flood now; Lab later). Worktree `/Users/chaddorsey/.hazbot-worktrees/n1`, branch `n1`, from
  `flood-engine`; merged after the A-units, conflicts resolved by the orchestrator.
- **Behaviour (the owner's three points):** (1) on saving, the new card opens a short note field with a prompt, which
  the student may fill or skip; (2) a note, once written, shows on the card and can be edited; (3) a card with no note
  shows a text link "Add a note" at its bottom (the owner's words, used as given).
- **Best guesses (proceed; the owner may change):** brief = one line, at most 140 characters, plain text; saved on
  blur, on Enter, or on a Save button; an empty note removes it; the prompt's words are draft rows ("A note about this
  run?" placeholder "What did you try, or what did you see?"), shown only with `drafts=1` until the owner approves
  them, while "Add a note" is the owner's own wording and shows always. Nothing reacts to a note (Hazbot and the
  family never read or answer it); it is the student's own record. In the record, each note change is one entry the
  inspector and export show; the shape is chosen to change no existing fixture, replay sha1 or H2 (an optional field
  or a new entry kind, decided by the unit and stated in its note; a new evidence kind is a contracts change and must
  keep `rationale` last, as the existing test requires).
- **Owner ruling on the words (2026-12-06, after N1 merged at `53aff29`):** "approve note prompt". Recorded as: the
  prompt "A note about this run?" is approved and shows always, unmarked; the placeholder "What did you try, or what did
  you see?" stays a draft (shown only with `drafts=1`) until the owner rules on it, since "note prompt" names the prompt
  only. Applied on `flood-engine` in `features/saved-runs.ts` `RUN_NOTE_WORDS`, with the unit test and `run-notes.spec.ts`
  expectations moved from draft to approved (an owner approval, not a weakened check).
- **Owner ruling on the placeholder (2026-12-06):** asked whether to approve "What did you try, or what did you see?" or
  leave the field without a hint, the owner: "No hint". The placeholder row is withdrawn; the field has no placeholder
  on any page, with or without `drafts=1`.
- **Done when:** unit tests for prompt, edit, empty-removes, the "Add a note" link and the record entries; a spec
  `apps/activity/e2e/run-notes.spec.ts` on flood (with `defaults=on`) and wildfire: save a run, write a note at the
  prompt, see it on the card, edit it, save a second run and skip the prompt, then use "Add a note" on it; pictures to
  `docs/completion/019-N1-shots/`; `saved-runs`, `replay`, `replay-exact`, `saved-probe`, `flood-saved-runs` pass
  UNEDITED; the standard gates; replay `2ffbf03f…` and H2 `49b21b12…` unchanged.

## 6c. Feature N2: replay checkpoints, fast scrubbing both ways (the owner, 2026-12-06)

Asked "How does wildfire save runs? Can they easily be scrubbed back and forth without re-running the simulation?",
the owner was told: a saved item holds a recipe (seeds, start cells, tick lengths, inputs, a picture, a model-state
digest), Replay recomputes it in a second frame, a forward seek advances, a backward seek "loads the record again and
advances from the first tick" (`features/replay.ts`, K13), so a backward seek near a long run's end recomputes almost
all of it; flood's model already keeps `simulation.snapshot()` every 6 model hours (`snapshots-manager.ts`). Recommended:
checkpoints on the common replay viewer. The owner: "yes, add checkpoints after the notes feature".

### N2 (after N1 is merged)

- **Design:** the per-simulation replay member (RR1) gains optional `checkpoint()` / `restore(checkpoint)` on the
  replay instance; the common viewer keeps checkpoints as a replay advances (every K ticks, a memory cap stated) and a
  backward seek restores the nearest earlier checkpoint and advances from there; with no member, today's behaviour.
  Flood: its own snapshots (`snapshot()` / `restoreSnapshot()`, plus the engine state a snapshot does not hold, found
  and stated by the unit). Wildfire: a patch `patches/wildfire-model/0006-replay-checkpoints.patch` capturing what a
  tick depends on (cells, the seeded draws' position, time), on 0005's pattern. Lab: later, with its seeding patch.
- **Done when:** a backward seek to any tick gives the same model-state digest as a seek from tick 0 (unit test per
  simulation, and in a spec at three points of one run on each simulation); the "exact" check at the last tick still
  passes; `replay`, `replay-exact`, `saved-runs`, `saved-probe`, `flood-saved-runs`, `run-notes` pass UNEDITED; a
  measured time for a backward seek from the end to the middle, before and after, written in the note; standard gates;
  replay sha1 and H2 unchanged. **Bail-out:** a restored checkpoint does not reproduce the digest → report the first
  differing tick, do not decide.

## 6d. Feature N3: the replay is the simulation, with its own tabs to flip (the owner, 2026-12-06)

The owner: "For flood, we should also be saving and allowing access to the individual gauge graphs for each run so the
student cal flip through." Read first by the orchestrator as graphs on the saved card; **corrected by the owner:** "I
mean flip between them on the replay screen, like you can in the running simulation. So the replay is as similar to
the simulation as possible." (The card-graph reading is withdrawn.)

### N3 (after N1 is merged; may run alongside N2, with which it shares `features/replay.ts`)

- **Today:** the replay frame is a full second instance of the simulation, but `inert` (`sim-frame.ts`
  `createReplayFrame`: `iframe.inert = true`, `tabIndex = -1`, plan 005 R14), so the student can look but not click:
  no tab can be changed, no gauge opened. It loads the page's query, so it shows the page's own tabs.
- **Build (best guesses; proceed):** the replay frame accepts the student's clicks on the simulation's **viewing**
  controls (its tabs: Maps, Graph, Gauge 1..3 on flood, Graph on wildfire; map zoom and pan; opening a gauge by its map
  marker) exactly as in the live simulation, while every control that would change the run (Start, Restart, Reload,
  sliders, menus, levees, the Time slider, sparks, zones) is disabled in the replay instance by a small patch per
  simulation (`replayMode` in the URL the replay frame already loads; flood patch 0003, wildfire patch 0006 or 0007 as
  N2 numbers them), so the replay can never be altered and its digest check stays exact. The graphs and gauges show
  the run up to the scrubbed tick (the simulation's own datasets fill as the replay advances; a backward seek rebuilds
  them: from tick 0 today, from N2's checkpoint after N2, which must then restore the datasets too). On flood the
  replay frame offers all three gauge tabs, as the open page does, even where the original page hid some (best guess;
  the owner may prefer the page's own tabs). **The owner:** "all three gauges is fine for now, but save the state of what was visible (tabs/controls) and
not visible during a run as metadata so we can change that later." So each saved item also stores, as metadata, the
live page's display state during the run: which tabs and controls the page showed and which it hid (from the page's
params, e.g. flood's `tabs=`, and the simulation's own availability flags such as wildfire's `helitackAvailable`,
`fireLineAvailable`, `showBurnIndex`), plus which tab was open at save; a common optional field on the saved item,
filled by each simulation's member; the replay ignores it for now (all three gauges), and a later change can restrict
the replay to it. Unit test: the stored state equals the page's params for one flood and one wildfire page. Events from the replay frame still reach no record (R14); one `replay`
  entry per tab change is added only if the inspector needs it (stated by the unit).
- **Done when:** a spec `replay-views.spec.ts` (flood with `defaults=on`, and wildfire): open Replay on a saved run,
  click each tab of the simulation inside the viewer and see its graph or gauge for that run; scrub back and forth and
  the open graph matches the scrubbed tick; every run-changing control is disabled; the "exact" check still passes;
  pictures to `docs/completion/019-N3-shots/`; `replay`, `replay-exact`, `saved-runs`, `flood-saved-runs`, `run-notes`
  pass UNEDITED; standard gates; replay sha1 and H2 unchanged.

## 6e. The owner's "go" (2026-12-07, verbatim) and what it settles

Put to the owner by the orchestrator (Claude Opus 5.5), with a recommendation on each: "(1) Next order: sentence
starters on every simulation (F1), then the picture cards (R2 and flood), then the Lab units? (2) The four wording
marks that need new behaviour (the peak point, the Maps-tab point, the permeability key kept visible, the key under
the graph): build them as a small unit now, or wait? (3) Any objection to the Lab design guesses in plan 016 section
6b.6, including the two common-API additions (a per-simulation face of a curriculum, and a page hosting two
simulations)? (4) Does 'day {d} of {length}' suit wildfire? If you just say 'go', I'll take my recommendation on each:
F1 next, the four marks wait, the Lab guesses stand, and the day wording stays as is for now." The owner: "go".

- **Order:** F1 next, then R2 and flood's picture cards, then plan 016 L1 to L10 (plan 016 section 6b), then F2 to F8,
  DF3, G2.
- **The four W1 behaviour marks** (W4-graph-peak, W4-relief, W4-permeability-key, W4-read-graph B as a key under the
  graph; `docs/completion/018-W1.md`): wait. Not built until the owner raises them again.
- **Plan 016 section 6b.6 guesses** (OL1 to OL3b, OL6, OL6b, OL10 to OL12, `labFace`, K15 `companions`): stand.
  OL4, OL5, OL7, OL8, OL9 and OL13 remain the owner's alone.
- **W15 "day {d} of {length}" on wildfire** (`docs/completion/019-A5.md`): unchanged for now; the owner may revisit.

- **W5-W-risk-words** (2026-12-07): asked "You chose B, but B offers two forms joined by 'Or': three separate cards,
  one per word, the way flood does it; or the single card plus the line 'A wildfire becomes a hazard when it comes near
  people.' My guess is the three cards", the owner: "go with three cards and we'll see how that looks". Settled: three
  approved cards, one per word, in flood's W9 form ("Hazard: ...", "Impact: ...", "Risk: ..."), with B's words; the
  wildland-fire line is not used; no pictures. The owner will look at them and may revise.

## 7. Standing rules, boundaries, bail-outs

### Standing rules (carried from plan 018, unchanged)

Hazbot and the family never operate a simulation; one action gate; only owner-approved statements are posed; only
owner-approved wording is shown to a student (drafts only with `drafts=1`, marked); no verdict, score or level
anywhere a student or the record can see; "Why?" replies are never judged; exploration is never negative evidence;
the interface asks, Hazbot is wordless (e1); generated stores change only through `docs/pedagogy/store/authored/` and
their generators; filled review sheets are never regenerated or edited; student data never in the repository; no push,
no remote, no deployment, no model API, no spending, no network from the page; path-scoped `git add` and
`git commit -- <paths>` only; commits on the unit's branch only; each unit writes `docs/completion/019-<unit>.md` with a
"Not verified" section.

### Boundaries (do not)

- Touch `features/saved-runs.ts`, `features/replay.ts`, RR1's run-record member or its patch (plan 018 RR1 owns them).
- Change wildfire's behaviour: the causal engine, its policy, facts, state, ladder, `PROPOSAL_TRIGGERS`,
  `ENGINE_TARGET_IDS`, `IDEA_TARGET_IDS`, wildfire's recorded files, or `ThinkingFrame`.
  **Amended 2026-12-07 by the owner (verbatim):** "It's okay to modify the engine if it's increasing the scaffoldig for inuiry in the direction of the pedagogy we want to encourage and helps generalizability overall." Read by the orchestrator as: an engine change is
  allowed when it (a) adds scaffolding for inquiry in the plan's pedagogy and (b) is general (an option any engine or
  simulation can use, not a wildfire special case). It stays behind a switch, wildfire's behaviour with the switch off
  is unchanged, and the replay sha1 `2ba4fae3…` (Unit G2c (owner, 2026-12-07, 'all recommendations' item 1; was
  2ffbf03f…)) must not move with switches off; if it would, bail out (re-pin is the
  owner's). Wildfire's recorded files and `ThinkingFrame` stay untouched.
- Add an `engine` or `predicates` member to the flood adapter (plan 018); add an action type, target kind, rejection
  code or hold.
- Edit `STATEMENT_CARD_WORDS`, `STATEMENT_CARD_WORDS_UNREVIEWED`, `STATEMENT_CARD_WORDS_G15`, `FLOOD_OPENING`'s
  captions and questions, any approved statement, sign wording or triad; change a wording row's status or text.
- Put ST-F-040 anywhere; read students' free text.
- Turn on by default any switch the owner has not approved (OD13 governs the profile).
- Edit a test's expected value to make it pass.

### Bail-outs (bail out and report — do not decide)

- The replay sha1 differs from `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18` (Unit G2c (owner, 2026-12-07, 'all
  recommendations' item 1; was 2ffbf03f…)), or H2 from
  `49b21b124590002e4793c5cac5ae95dcadf5c4a8`, after a unit not named as changing it.
- A wildfire or flood spec passes only with an edited expected value; gate C's wildfire diff is non-empty; a schema
  changes in a unit that does not name it.
- A unit needs a new student-facing string not drafted as a wording row, a change to an approved string, or a
  statement not approved.
- A unit needs to change a decision recorded as the owner's (a G1 answer, an OD answer).
- Any spending, network use, model call, login, or need for student data.

An honest failure is a completion note saying what was tried, what happened and the measurement; it does not block a
later unit that does not depend on it.

---

## 8. Rejected options (with reasons)

- **Members flat on `SimAdapter`:** the Lab model and the Flood Explorer share one curriculum; flat members would copy
  flood's content into the Lab adapter, and a new curriculum on an existing simulation would need a second adapter.
- **Tables keyed by sim key inside feature files** (today's `OPENINGS`, the affordance-tour `TABLES`, the claims
  ternaries): a third simulation edits every feature; the RR1 owner ruling asked for one common architecture.
- **One "pedagogy" member:** it is the flood `engine` member plan 018 forbids, under another name, and cannot be
  checked member by member.
- **Replacing wildfire's causal engine by the situations table:** wildfire's most pinned module; plan 014 D-A rejected
  bundling situations into `propose.ts`; the replay sha1 would move (OD6 keeps it unless the owner says otherwise).
- **Widening `ThinkingFrame` to string ids:** changes the engine snapshot schema and wildfire's bytes.
- **A second words box for starters on flood:** two boxes for one act; the frame-free choice is kept by an optional
  starter in one box (OD4).
- **Making the open page a tenth entry of `pages.json`:** measured in 018-P2 (23 pedagogy-check problems, 5
  test:scripts failures); the open page's mapping lives in its own curriculum file.
- **Building wildfire cards straight from `PAGES.md`:** flood's cards rest on a concept map and the owner's answers; a
  wildfire card without the same inventory and review would be content the owner has not seen.
- **Starting feature units before the retrofit:** each would add another key-tested copy that A2 to A7 then undo.

## 9. Not verified

- Every claim in section 1 was read in code at `6f647c5`; none was run in a browser. In particular, what the open
  flood page shows with the profile on (1.2 item 24) is inferred from code and 018-P2's note.
- Whether wildfire's frame labels (`VARIABLE_LABELS` etc.) were owner-reviewed.
- Whether `docs/research/pedagogy/3-publications.md`'s quotations were ever quote-checked (no quote-check file found).
- Which teacher-resource or publication items fed flood's W5 rows directly (the `source` cells read cite `PAGES.md` and
  E1b).
- RR1's final member name and shape (not built when this was written); section 3.2 row S7 follows whatever RR1 lands.
- Branch `df2` (`6fda726`, wildfire `claims=1` in the profile) is not in this branch's base; whether it is merged into
  `flood-engine` when this plan starts.
- That `SimFacts` can wrap flood's facts without changing the facts snapshot schema (A6 bails out if not).
- That a wildfire seen-enough moment (OD9) can be read from logged events without a new patch.
- The test counts quoted in section 5 were recorded at `ba59c42` by the orchestrator, not re-run for this plan.
- The test counted by A2's "no key strings" check must exclude `inspector/` and test files; the exact list of
  remaining key strings (for example `sims/index.ts`, adapters, `defaults.ts`) is the unit's to state.

## Amendment (the owner, 2026-12-11): the "About this model" modals

The owner, verbatim: "Also, the About this model modals can be smaller but they need images."

- **What it is.** The "About this model" note and the resource cards of each curriculum (`features/resources.ts`; flood's and wildfire's tables under `apps/activity/src/curricula/*/resources.ts`), opened from the resource tray.
- **Pictures are cleared for product use.** The owner, 2026-12-08: the module's pictures may be committed and shown; extra pictures must be openly licensed. Until then they showed only with `pictures=1` and were kept out of the repo and the build.
- **Unit AM1** (flood and wildfire): the modal is smaller, and it shows images.
- Evolution Readiness's resources are PROPOSED by another session (plan 028). The same change there is that session's.

## The owner's answers on AM1 (2026-12-11, verbatim)

> The alt texts are fine and the re-encoded matchstick video is okay to use. Cards can shrink to their content. And
> find a picture for the risk word.

- **Alt texts approved** (`docs/completion/019-AM1.md`):
  - Wildfire's new row `W6-W-picture-alt`: "The model's mountain land seen from above. A fire has burned a black patch, and its red edge is spreading up the slope."
  - Flood's reuse of `W-CX-a2p1-4-alt` on the About this model note: the place is confirmed.
- **The re-encoded matchstick video stays** in the repo and is shown.
- **Resource cards shrink to their content,** as the About this model note does. This replaces the large fixed card size of RC2's answer 5.
- **Flood's `risk-word` card gets a picture.**
  - The module's own picture for it was never downloaded.
  - The orchestrator's first candidates are the module pictures already held and unused: `Elkader10yr.png` and `Elkader500yr.png` in `~/hazbot-data/flood-media`, the 10-year and 500-year flood maps.
  - Unit AM2 chooses, and lists its choice and its alt text for the owner.
- **Unit AM2.**

## The owner's answer on AM2 (2026-12-11, verbatim)

> Great. But the About this model cards should only show the image when opened -- otherwise they should be the same
> text chip as before so they're not distracting.

- **A tray item is its words only**, for every card and for the note. The pictures show only in the opened view.
- **What was there.** The note's tray item already had no picture. The cards' tray items had a thumbnail (R2), which became visible by default when AM1 put `pictures=1` in the profiles. The orchestrator reads "the About this model cards" as the cards in that tray, since those are what changed from "the same text chip as before".
- **Built by the orchestrator:** `features/resources.ts`, with named edits in three unit test files and one spec.
