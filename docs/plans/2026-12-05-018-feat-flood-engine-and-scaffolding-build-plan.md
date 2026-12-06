---
title: "feat: the flood engine and scaffolding, built behind switches (facts and tiers, the stance surface's evidence request and \"Why?\", brought-back claims, the situations table with fixes for E2's nine misfires, ring and walk, the wordless ladder, the open environment's supply, both lenses, offline regression, browser specs, a review gate)"
type: feat
status: active (the owner approved starting the build on 2026-12-05; see "Owner's answers, 2026-12-05")
date: 2026-12-05
---

# Plan 018: build the flood engine and scaffolding (plan 015, unit E3)

**DRAFT, written 2026-12-05 by a planning agent (Claude Opus 5.5) for the orchestrator (Claude Fable 5.2) and the
owner, from read-only research in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree
`/Users/chaddorsey/.hazbot-worktrees/claims-map`, branch `flood-chooser`, HEAD `7644a58`. Nothing in it has been
started. It governs nothing until the owner approves it; after that, where this document and a goal statement differ,
this document wins, and where it and the code differ, the code is the fact and the difference goes in a completion
note.** It is plan 015's unit E3 ("a build plan ... the flood engine as its own plan, in units like wildfire's E0 to
E10"). Plan 017 (the model behind Hazbot and the family) is ON HOLD by the owner: nothing here calls a model, and
section "Doors kept open for plan 017" says what is kept readable for it.

**The goal in one sentence:** build, behind switches that default off, the flood engine and scaffolding that plan 015's
design specifies and the owner approved on 2026-12-05 (evidence tiers from what the simulation showed, a stance
surface that asks "Which run is your evidence?" and "Why?" and never judges, claims brought back beside later runs, a
situations table over the claims menu with a fix for each of the offline check's nine misfires, a wordless flood ladder
that rings and walks, and the open environment's glosses, cards, note, opening, map switching and prerequisite layer),
recording every act to both the critical-thinking rubric and the systems profile, then stop at a review gate before
anything is on by default.

## Start here (reading order for an agent with no history)

1. This document, all of it. Then "Standing rules", "Boundaries" and "Bail-outs" twice. Then the unit you are given,
   and every unit it names under **Depends on**.
2. Plan 015, `docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`: its "Handling rules" and every
   section headed "Owner's …" (they hold the rulings this plan rests on, verbatim: evidence tiers; options 1 and 3 for
   seen-enough; the new claims; the hold on ST-F-040; coding held part-way).
3. `docs/completion/OWNER-ANSWERS-2026-12-05.md`: the owner's 38 answers. **e1** ("The interface asks -- the robot is
   a wordless guide and encourager.") and **e2** ("Make sure we're asking \"Why?\" in all these cases including the
   beginning. We want to hear at least something from students about rationale.") change the design; e3, e6, e7, e10,
   c1 to c9, d1 to d5, f1 to f7, k3, l1 to l6, m1 to m4, p1 approve recommendations.
4. The design, `docs/design/2026-12-05-flood-engine-and-scaffolding-design.md` (revised by unit E1c): sections 2, 2a, 4
   to 11, 14 (its list of product changes, which this plan turns into units), 15 (what is still open) and 17 (wordings
   W1 to W14, all DRAFT).
5. The offline check: `docs/analysis/flood-data/E2-offline-check.md` (misfires M1 to M9, tables E2.0 to E2.7) and
   `docs/completion/015-E2.md`.
6. `docs/analysis/flood-data/E1b-concept-map.md` Part 4 and Part 5 (P1 to P4); `docs/completion/015-F1.md` (f4 to f7
   and the ST-F-032 finding); `docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md` section 8 (rulings S1 to S9).
7. Code, in this order: `apps/activity/src/engine/external/flood.ts` (`createFloodExternal`), `flood-triggers.ts`
   (`createFloodTriggerReader`), `recorded.ts` (`createRecordedProposer`, `parseRecordedFile`), `flood-library.ts`;
   `apps/activity/src/claims/reach.ts` (`deriveClaimsWithinReach`), `menu.ts` (`deriveTransitionMenu`), `pick.ts`
   (`checkPick`), `snapshot-part.ts` (`buildClaimsPart`, `PAGE_SWITCHES`), `reveal.ts`, `state.ts`, `affordances.ts`;
   `apps/activity/src/features/flood-statement.ts` (`floodRunChoices`, `floodRunOpen`, `floodPoseProblem`,
   `mountFloodStatement`), `statement.ts` (`createStatementCard`, `citedDraft`), `statement-words.ts`, `opening.ts`,
   `engine.ts` (`mountFloodChooser`, `knownSwitches`), `flood-facts.ts`, `ring.ts`, `bar-spot.ts`;
   `apps/activity/src/engine/ladder/` (`index.ts`, `targets.ts`, `budget.ts`, `fade.ts`, `assist.ts`);
   `packages/contracts/src/engine.ts` (`FLOOD_PROPOSAL_TRIGGERS`, `LADDER_RUNGS`, `ENGINE_BUDGET`, `EvidenceRef`),
   `evidence.ts` (`StatementCitedEntry`, `OpeningAnswerEntry`, `TimeCourseEntry`), `actions.ts` (`SOURCES`,
   `ACTION_SPECS`), `opening.ts` (`FLOOD_OPENING`), `claims/claim-moves.ts` (`MOVES`, `MOVES_NOT_BUILT`);
   `packages/reporting/src/frameworks.ts` (`FRAMEWORKS`, `EVIDENCE_ITEM_KINDS`);
   `apps/activity/src/sims/flooding-model/reporting/extractor.ts`;
   `apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts` (the E2 harness).
8. Plans 014 (`docs/plans/2026-12-04-014-feat-flood-chooser-plan.md`; its "Step 3 without step 4" section is the
   ladder analysis this plan's L1 and L2 build on) and 016 (`docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md`;
   read only section 6 "Units" for the dependency map below; do not re-plan it).
9. `tools/e2e/README.md` before any browser run.
10. Progress is read from `docs/completion/018-<unit>.md` notes and the tests they name, never from memory of a session.

## Why this plan exists

Plan 015 asked for "an engine and scaffolding framing that echoes and ideally reuses our existing architecture in order
to a) monitor student interactions with the simulation, b) elicit, solicit and monitor student claims, and c) monitor
their claims in response to their interactions in a manner that ultimately scaffolds them into useful testing of claims
in ways that are supported by evidence from runs -- ALL WHILE at the same time capturing students' interactions and
choices in a way that provides ongoing evidence toward a running record of their critical thinking" (the owner,
2026-12-05, verbatim in plan 015). Stage E designed it (E1, revised E1c), checked it offline (E2) and the owner
answered the design's open decisions (OWNER-ANSWERS-2026-12-05). This plan is the build, in one-agent units, with the
nine misfires E2 found fixed before any of it is on.

## Current state, with evidence (read in code at HEAD `7644a58` unless marked)

### What exists and is reused

- **Flood facts** (plan 011): `apps/activity/src/sims/flooding-model/facts/` (`fold.ts`, `consulted.ts`,
  `difference.ts`, `time-course.ts`, `thinking.ts`, `snapshot.ts`, `snapshot.schema.json`), behind `facts=1`
  (`features/flood-facts.ts`).
- **Claims map** (plan 012): claim state `claims/state.ts` `deriveClaimStates`, reveal `claims/reveal.ts`, experiences
  `claims/experiences.ts`, reach `claims/reach.ts` `deriveClaimsWithinReach`, menu `claims/menu.ts`
  `deriveTransitionMenu`, pick check `claims/pick.ts` `checkPick`, snapshot part `claims/snapshot-part.ts`
  `buildClaimsPart`.
- **Flood chooser** (plan 014): `FLOOD_PROPOSAL_TRIGGERS` in `packages/contracts/src/engine.ts` (run-started, run-ended,
  setting-changed, graph-shown, tab-shown, map-layer-shown, levee-added, thinking-saved); `createFloodTriggerReader` in
  `engine/external/flood-triggers.ts`; `createFloodExternal` in `engine/external/flood.ts` (every pick held to the menu
  through `checkPick`, carried out through the single gate `dispatch({ source: "model" })`, a posing writes one
  `support` and one `uptake`); `mountFloodChooser` in `features/engine.ts` behind `claims=1` with
  `model=recorded:<name>`; `pose:flood-card` with the `proposal` channel only when `floodProposals` is set
  (`claims/menu.ts` line 258 filters `rule` always and `proposal` unless `floodProposals`).
- **The flood card** (plan 010 C13): `features/flood-statement.ts` `mountFloodStatement` behind `statements=1`, using
  plan 007's card `features/statement.ts` `createStatementCard`.
- **The opening** (plan 010 C11): `packages/contracts/src/opening.ts` `FLOOD_OPENING` (page a1p7; questions `know`,
  `wonder`; `OPENING_QUESTION_IDS` also has `connect`, the system-view question of plan 012 G16), shown with
  `opening=modal|beside`.
- **The ring** (`features/ring.ts`, plan 004 S8) and the bar standing spot (`features/bar-spot.ts`, plan 012 FP,
  owner ruling 17 of 2026-12-04).
- **The ladder** (wildfire only): `engine/ladder/` with `LADDER_RUNGS` (rungs 1 to 5 wordless; 6 and 7 worded) and
  `ENGINE_BUDGET` (6 per page visit, 20 s quiet, nothing above rung 2 during a run).
- **Both lenses** (plan 010): `packages/reporting/src/frameworks.ts` `FRAMEWORKS = [CRITICAL_THINKING,
  SYSTEMS_REASONING]` (systems indicators S1 to S6, no levels), `EVIDENCE_ITEM_KINDS` E1 to E15; flood's extractor
  `apps/activity/src/sims/flooding-model/reporting/extractor.ts`.
- **The E2 harness** `apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts` (skipped unless
  `HAZBOT_FLOOD_DATA` is set; writes only `/Users/chaddorsey/hazbot-data/flood/analysis/e2-out/`), its renderer
  `tools/flood-data/e2-render.mjs`. Its output `e2-aggregates.json` on the data side has sha1
  `a59e7b5b68977675ebf53bdad7c181985a6d39ac` (read 2026-12-05 by this agent with `shasum`; the E2 report gives the
  prefix `a59e7b5b…`).

### Corrections to the design, with their evidence (read the design's matching passages with these in mind)

- **C1. Our record holds the time course only for runs that ended by themselves.** The design (section 4, first
  paragraph) says "Our own record, unlike Concord's logs, holds the time course (plan 011 F7), so none of the analysis
  harness's reconstruction is needed." In code, `features/flood-facts.ts` (header, plan 011 F7) appends a `time-course`
  entry only in its handler of `SimulationEnded` with reason `ByItself`; `TimeCourseEntry` in
  `packages/contracts/src/evidence.ts` says the same ("Written only ... at most one per run, tied to the run's end
  entry"). `docs/completion/011-F6.md` section 4 measured that right after Restart the dataset's `points` has length 0.
  A cut run's outcome at the cut is in the record (the fixture `fixtures/flooding-model/runs-start-restart.jsonl` has
  `SimulationEnded` `{reason: "SimulationRestarted", outcome: {timeInHours, floodAreaAcres, ...gauge readings}}`), and a
  pause's outcome is in `SimulationStopped` `{outcome: {timeInHours, floodAreaAcres, ...}}` (same fixtures), but
  neither says where the peak was. Condition A ("past the flood's peak") therefore cannot be read live at a cut or a
  pause from what is recorded today. Unit M0 measures whether the series can be read at a pause and at the cut message
  before the reset; unit F2 is written for either answer.
- **C2. The evidence request already half-exists, and the card cannot record a stance with nothing behind it.** The
  design (section 5) calls the evidence request "new". In code the card already asks, after Agree or Disagree,
  `pickRun: "Which run is your evidence?"` (`features/statement-words.ts`, `STATEMENT_CARD_WORDS`, approved by the owner
  2026-12-01, plan 007 amendment 20), and an Agree or Disagree cannot be saved without a completed run:
  `StatementCitedEntry.evidence` is typed `readonly [EvidenceRef, ...EvidenceRef[]]` (`evidence.ts`), `citedDraft` throws
  "an agree or disagree cites at least one run" (`statement.ts`), and with no completed run the card says `noRunYet`
  ("No run has finished yet, so there is no run to point to. You can wonder instead."). The picker offers completed
  runs only (`floodRunChoices`, through `deriveRunCores(entries, floodRunLifecycle)`). So what e1 adds is: the two
  extra choices ("None of these", "I haven't seen it yet"), a stance recordable without a run, and (if the owner
  approves) unfinished runs that met a seen-enough moment as citable. W2's draft "Which run shows that?" duplicates an
  approved string; decision D1 recommends reusing the approved one.
- **C3. ST-F-032's card wording is already the observation alone.** The design's W8 asks for a rewording. Unit 015-F1
  found (`docs/completion/015-F1.md`, "c9-032") that the card wording already is "A flood can keep going after the rain
  stops.", confirmed by the owner 2026-12-03; the owed item is only the separate reason claim, on the sheet
  `docs/pedagogy/review/flood-st-f-032-rewording-2026-12-05.md`.
- **C4. A paused run is still a run in progress, so the card cannot be posed at a pause.** `run-lifecycle.ts` (header:
  "SimulationStopped (a pause ...)" changes no run) and `flood-statement.ts` `floodRunOpen` (open = started, not ended
  or reset) mean `floodPoseProblem` refuses "a run is in progress" during a pause. E2's M6 proposal ("let
  `paused-past-peak` carry the card") therefore changes one of the page's own posing rules: decision D8.
- **C5. "Interface prompts recorded as a `support` with presenter `activity`" (design section 7) has no source to
  use.** `SOURCES` in `packages/contracts/src/actions.ts` is `["script", "rules", "model"]`; a prompt that follows the
  student's own act is chosen by none of them. The precedent for a question the activity asks that names no content is
  the opening: its answers are stamped `prompted-neutral` with `supportSeq: null` and no support entry
  (`OpeningAnswerEntry`, `evidence.ts`). This plan follows the precedent (technical decision TD3 below).
- **C6. A menu can be derived only for a claim within reach, and reach excludes a claim already evidenced.**
  `deriveTransitionMenu` throws "is not within reach" for such a claim (`claims/menu.ts`), and
  `deriveClaimsWithinReach` adds the out-of-reach reason `evidenced` when the claim has produced or stated pieces
  (`claims/reach.ts`). This is the mechanism behind E2's M1.

## Technical decisions taken in this plan (each with the option rejected and why)

- **TD1. Every addition is a separate layer or part behind an option, so that with the option off every pinned fixture
  and both snapshot schemas keep their bytes.** Tiers are a layer beside claim state (`claims/tiers.ts`), not a new
  field on today's pieces; seen-enough moments are their own fact list. *Rejected:* a `tier` field on every produced
  piece (the design's wording, section 4.2): it would change every flood claims fixture under
  `fixtures/claims-map/` and both schemas at once, and plan 015's owner decision (options 1 and 3) asks that "nothing
  already built changes meaning". Where a unit must change a schema, it names the schema in its Files list and records
  old and new sha1.
- **TD2. A stance with no run is a new answer variant, not two entries.** `StatementUncitedEntry` (response agree or
  disagree, `evidence: []`, `noEvidence: "not-seen-yet" | "none-of-these" | "cannot-show"`) beside the unchanged
  `StatementCitedEntry`. *Rejected:* a separate `stance` entry followed by an `evidence-pick` entry: every reader of
  statement answers (`engine/state/ideas.ts` `ideaState`, `claims/state.ts`, the reporting `statementDrafts`) would
  have to join two entries, and an unanswered request would leave a stance with no outcome.
- **TD3. "Why?" replies are their own entry kind, `rationale`, stamped `prompted-neutral`, `supportSeq: null`, no
  support entry** (the opening's precedent, C5). Fields modelled on `OpeningAnswerEntry`: `stanceSeq` (the answer or
  opening entry it follows), `question` (the words shown, frozen), `text`, `version`, `previousSeq`. A skip writes
  nothing (design 5a: "skipping is recorded as no reply"). *Rejected:* a field on the stance entry (the record is
  append-only and the reply comes after the stance is saved); a `support` per prompt (C5).
- **TD4. One switch per feature, all off by default; new switch names are proposals, final in the unit that adds
  them**, added to `PAGE_SWITCHES` in `claims/snapshot-part.ts` only by the unit that needs the menu to know them
  (that changes both snapshot schemas: named in that unit). Proposed: `tiers=1` (needs `facts=1`), `ask=1` (the
  evidence request's choices and "Why?" on the card; needs `statements=1`), `why-opening=1`, `revisit=1`,
  `situations=1` (needs `claims=1` and `statements=1`; replaces the recorded file as the chooser's source),
  `flood-ladder=1`, `glosses=1`, `resources=1`, `open=1` (the open flood page), and `drafts=1` (shows not-approved
  wording, marked, for tests and the owner's review only).
- **TD5. Not-approved wording is never rendered without `drafts=1`.** Every new student-facing string is a row of one
  generated table with a status; `scaffoldWords(id, search)` returns the text only when the row is approved or
  `drafts=1` is on, and a surface that gets null renders nothing for that element (so a feature whose wording is not
  approved is invisible, not half-shown). Under `drafts=1` the element carries `data-wording="draft"` and a visible
  "[draft]" mark. *Rejected:* shipping placeholders like "[W2]" to students; holding the build until approval (the
  owner's approval would then be the last blocker).
- **TD6. Moves at a seen-enough moment are checked by a moment check, not by reach** (if the owner chooses option (a)
  of D3). `checkMomentPick(part, pick, moment)` accepts a pick whose claim is the moment's own claim (or its
  counterpart, M4), whose page can reveal it (`ReachPageFact.reveals` of `in-full`, `in-part-only` or
  `separate-page-piece`), whose move is on a menu derived for it with a new option `atMoment: true` (the menu's
  within-reach assertion skipped for that claim only), with the channel and `notNow` rules unchanged. Everything else
  keeps `checkPick`. *Rejected:* widening reach itself (option (b) of D3) as this plan's default, because reach's rule
  is the owner's (G4 answer 2, "produced or stated pieces") and changing it re-pins every reach fixture.
- **TD7. The S4 suppression and the attended tier read the current tab differently, on purpose.** For deciding
  whether to point (S4, fix M5) a display already showing counts as attention; for the attended tier it does not,
  because the owner's tier definition is that the student "did something that points at it" (plan 015, "Owner's
  direction on evidence from unfinished runs", item 2) and the graph tab is open on load on every flood page
  (`pages.json`: `activeTab: graph` on all nine).
- **TD8. M7 and M9 are structural, not product choices.** S9 is a subset of S9b with the same move, and S6 leads to the
  same interface prompt as any stance; folding them changes no move a student sees (M7). Live stances come from
  single-statement cards, so S2 is narrowed to the claim of the last card answer, which is what M9 proposes (the
  stand-ins' multi-claim answers do not exist live). Both are decided here and listed for the orchestrator's review.

## The situations table, and the fix for each E2 misfire

The table is the chooser's rules over the menu (answer e3, "Approve": "A situations table over the menu whose rows are
about claims and evidence, applying to any claim, every move an approved statement or a wordless point"). Rows after
the fixes (situation ids are the design's, section 7):

| Row | Situation (facts and claim state) | Trigger | Move (menu move) | Narrowing |
|---|---|---|---|---|
| R-revisit | S9b (and S9 folded in, M7): seen-enough moment for a claim with an earlier stance | `seen-enough` | `revisit-stance` (new; the card poses it with W3, then "Why?") | once per claim per visit; priority 1 (M2) |
| R-card | S7: seen-enough moment, no stance on the claim or its counterpart (M4) | `seen-enough` | `pose:flood-card` | one card per claim pair per moment (M4); priority 2 |
| R-suggest | S2: run ended or cut with no seen-enough moment for the claim of the last card answer (M9) | `run-ended`, `run-cut` | `suggest-comparison` (new; a rival statement as a card) | once per claim per visit; priority 3 |
| R-display | S4: seen-enough moment, no attention signal, the claim's display not already showing (M5) | `seen-enough` | `attend:hazbot` (point at the display; ladder rungs 1 to 3 when `flood-ladder=1`) | priority 4 |
| R-slider | S1: run cut before any condition | `run-cut` (no condition met); `returned` after a run left open | `attend:hazbot` (point at the time slider) | priority 5 |
| R-first-run | P0: no run yet on the page at the student's first act | first student act | `offer-first-run` (new; point at Start) | priority 6; D9 |
| (none) | S3: several settings moved together | (fact only) | none (ruling S4, S7) | |
| (interface) | S8, S5, S6 (folded, M7): a stance | `stance-given` | not an engine move: the stance surface's evidence request (D1, D6) and "Why?" | not counted against the budget if D4 is approved |

The budget (design section 7; numbers E2 tested; decision D4): at most two engine moves per page visit, at most one a
card, no card while a run is running (paused: D8), 20 s with no student act before any move, a wordless point dropped
if the student does the thing first.

For each misfire: the rule change, the alternative and why it is not recommended, the E2 number it must move, and the
regression check (run by H1 on the harness's own copy of the rule, and by H2 on the product's code; "baseline" is the
E2 table cell named).

| # | Rule change proposed | Alternative considered, and why not recommended | E2 baseline | Regression check (exact) | Owner decision? |
|---|---|---|---|---|---|
| M1 | Picks made at a seen-enough moment about that moment's claim are checked by TD6's moment check (page can reveal it; move on its menu; usable now), not by reach | (b) a reach reading "evidenced, not attested": changes the owner's reach rule and every reach fixture; (c) leave reach and drop these moves: removes the moves the data argues for most | E2.4 (L3): `point-display-S4` accepted 0 of 527, all 527 refused "claim already evidenced"; `pose-card-S7` accepted fewer than 5 of 120 (105 refused evidenced); `revisit-S9b` "withheld" evidenced | In the E2.4 tables (L1 and L3) the column "refused: claim already evidenced" is 0 for `revisit-S9b`, `pose-card-S7`, `point-display-S4`; `point-display-S4` accepted under L3 is greater than 0 | **D3** |
| M2 | The budget admits candidates in priority order revisit, S7 card, S2, S4, S1, P0 (the order E2 tested) instead of first come first served | a reserved slot for a revisit: not measured by E2, so its effect is unknown; first come first served: 62 of 504 revisits | E2.3: `revisit-S9b` delivered 62 of 504; with priority 348 | With M2 alone switched on, E2.3's "delivered" column equals E2.3's "delivered with priority order" column exactly: 348, 188, 532, 416, 115, 433 | **D5** |
| M3 | The evidence request is asked only after a stance on a claim a Flood Explorer run can bear on (`FLOOD_CLAIM_MAP` reveal not `cannot-show`, and a statement with a claim record); for the rest "Why?" stands alone, and the card offers no run picker | (b) ask it with a third choice "the model can't show this" (would be a new student string and a choice that names the answer); (c) ask it always: 33% of requests (fully coded) have no right answer | E2.6: asked 3,793 (fully), 1,254 about a claim no run can show; 2,210 (partly), 1,122 | ~~With M3 on: "about a claim no Flood Explorer run can show" = 0 on both rows; "asked" = 2,539 (fully) and 1,088 (partly)~~ (superseded by Amendment 2026-12-05 (H1): those cells were the harness's reading, which counts ST-F-034 as no-run-can-show; the product rule keeps ST-F-034's request). **Corrected:** with M3 on, "about a claim no Flood Explorer run can show" **excluding ST-F-034** = 0 on both rows (ST-F-034 reported as its own column); "asked" = 2,739 (fully) and 1,106 (partly); the "Why?" table's "answers with a stance" unchanged at 3,073 and 1,536 | **D6** |
| M4 | A claim and its counterpart (`reveal.kind === "see-counterpart"` in `FLOOD_CLAIM_MAP`) are one target for S7 and S4: at most one card and one point per pair per moment; the card poses the knowledge side when both are poseable on the page | pose only the misconception side (the rival): S7's purpose is a claim the student has not stated, and the counterpart is in the table only through see-counterpart | E2.5: `ST-F-002` is the commonest S7 card, 52 of 120; S7 candidates 1,170 | With M4 on: no visit has an S7 card (or S4 point) for both members of a pair at one moment (count 0); S7 candidates strictly fewer than 1,170 | **D7** (which side) |
| M5 | For S4, a display already showing counts as attention (the trigger reader's current tab, `flood-triggers.ts`) | leave as proposed: S4 points at the graph while the graph is showing (the tab is open on load) | E2.2: S4 480 visits (14.1%), 1,809 moments; refined 307 (9.0%), 833 | With M5 on: S4 = 307 visits and 833 moments (E2.2's refined line) | no (TD7) |
| M6 | A card held by a running run may be shown at a pause past the peak (`paused-past-peak`); a card still held when the student leaves is offered at the next entry (`returned`) | at return only: E2 gives no count for returns of held cards, and the moment's state is gone by then | E2.3: 456 cards held until the student left (S7 123, revisit 61, S2 272); 1,659 pauses past the peak in 821 visits | With M6 on: the sum of "a run in progress until the student left" over the three card rows is strictly below 456; cards delivered while a run was running and not paused = 0 | **D8** (changes `floodPoseProblem` for paused runs, C4) |
| M7 | S9 folded into S9b, S6 into the stance's interface prompts; both kept as recorded facts | keep them as rows: under 5% of visits each, and their moves are the same as S9b's and the stance's | E2.2: S9 0.5% of visits (30 fires), S6 2.3% (102 fires) | With M7 on: no delivered move names S9 or S6 as its situation; the fact counts stay 30 and 102; `revisit-S9b` candidates stay 504 | no (TD8) |
| M8 | P0 kept as proposed: a wordless point at Start at the first act with no run, after the quiet interval | only at `returned` with no run: fewer offers, but students who never run on a first visit (25% of visits, design section 4.4) would get nothing on it | E2.3: 1,730 candidates, 1,185 overtaken by the student's own Start, 503 delivered | With every fix off except M8's chosen form: `offer-first-run-P0` delivered = 503 (kept) | **D9** |
| M9 | S2 fires only after a single-statement stance (a card answer), about that statement's claim; **and (Amendment 2026-12-05 (H1)) only for a claim that passes reach's page test as reach has it today** (`in-full` or `separate-page-piece`; `in-part-only` and `instruction-cannot-reveal` pages give no S2 candidate; reach's rule unchanged) | keep "the claim last stanced on" over multi-claim stances: picks one claim of several crudely | E2.4: S2 cards about a claim the page cannot reveal: 41 (L1), 39 (L3) | ~~With M9 on (stand-ins restricted to answers coded with exactly one claim): "refused: page cannot reveal the claim" for `suggest-S2` = 0 under L1 and L3~~ (superseded by Amendment 2026-12-05 (H1): the narrowing alone gave 72 (L1) and 66 (L3); the refusals come from reach's page reason, not from claim choice). **Corrected:** with M9 on (narrowing and page test), "refused: page cannot reveal the claim" for `suggest-S2` = 0 under L1 and L3, and S2 candidates fall by exactly the number previously refused for that reason plus those removed by the single-claim narrowing (both components reported; see the amendment for how this was measured) | no (TD8) |

Every number above is from `docs/analysis/flood-data/E2-offline-check.md` as committed (tables E2.2 to E2.6). The
"withheld" and "fewer than 5" cells stay suppressed in every report this plan writes (counts 1 to 4 never printed).

## Units

Every unit: writes `docs/completion/018-<unit>.md` with commands run, exit codes, counts, pinned values changed (old
and new) and a "Not verified" section; stages with `git add --pathspec-from-file=<file>` (never `git add -A` or `.`);
commits only on the plan's branch; runs **the gates** (section "Gates"). Models: **Opus** builds anything touching
contracts, the record, the engine, the card or shared modules; **Sonnet** for generators, fixtures, sheets, measuring
scripts and specs written to a stated scenario; **Fable** (the orchestrator) drafts wording and reviews every unit; a
subagent's report is a claim until the orchestrator has checked it.

### U0: baselines and the E2 anchor

- **Goal:** record every baseline the later units compare against, and show the E2 harness still reproduces E2.
- **Depends on:** nothing. Model: Sonnet.
- **Files:** `docs/completion/018-U0.md` only.
- **Rules:** run each gate at the base commit and record: tsc exit codes (contracts, sim-host, stage, reporting,
  activity); vitest counts in each of the five (activity with `--maxWorkers=3`); `npm run -s test:scripts` counts;
  `node scripts/check-no-notify.mjs`; `node scripts/pedagogy-check.mjs` count; gate C; replay sha1; sha1 of
  `apps/activity/src/engine/external/snapshot.schema.json` and `apps/activity/src/sims/flooding-model/facts/snapshot.schema.json`.
  Then run the E2 harness exactly as `E2-offline-check.md` "How to rerun" says, into a copy directory (set the
  harness's output by copying `analysis/e2-out/` to `analysis/e2-anchor/` first; never overwrite E2's own files).
- **Done when:** every value above is in the note; replay sha1 equals `12bd3575be05cb93bae6d8647ed61e31be975f00`; the
  harness's new `e2-aggregates.json` has sha1 `a59e7b5b68977675ebf53bdad7c181985a6d39ac` (met at `9beaf01`; **from commit
  `7008ba8` on the no-fix value is `43a2ba1dc2f04df87e27096f2c8db1bccd79f583`**: that commit added the line
  `"ST-F-042": "mechanism"` to the output's `claimKinds`, and no count differs; **from P1's commit `870a48f` on it is
  `f3988c8d378b8cc3e095995b42bc891bef81a076`**, P1's gate removal moving only the chooser's reach results; Amendment
  2026-12-05 (H1)). If it differs, bail out and
  report both sha1s and the commits between `2f29b4a` and HEAD that touch `apps/activity/src/claims/` or
  `apps/activity/src/sims/flooding-model/` — do not decide which is right.

### W0: the wording table, its guard, and the owner's review sheet (EARLY: start with U0)

- **Goal:** every student-facing string this plan needs exists as a draft row with a status, a generated sheet the
  owner can mark, and a guard so no draft reaches a student.
- **Depends on:** nothing. Models: Fable drafts the text; Sonnet writes the generator and sheet; Opus the guard.
- **Files:** new `docs/pedagogy/store/authored/scaffold-wording-flood.json` (rows `W1` to `W15`, each `{ id, where,
  text | null, status: "draft", source }`); new generator `scripts/pedagogy-scaffold-wording.mjs` and its
  `.test.mjs`, writing `packages/contracts/src/statements/scaffold-wording-flood.ts` (`FLOOD_SCAFFOLD_WORDS`) and the
  sheet `docs/pedagogy/review/flood-scaffold-wording-2026-12-xx.md` (date of the run); new
  `apps/activity/src/features/scaffold-words.ts` (`scaffoldWords(id, search)`, TD5) and its test.
- **Rows** (the design's section 17, plus W15): W1 "Why?" prompt, reply hint, skip control; W2 the evidence request's
  two new choices ("None of these", "I haven't seen it yet"; the request itself reuses the approved `pickRun` if D1 is
  approved); W3 the brought-back claim; W4 glosses and keys (one row per gloss, about fourteen; candidates from E1b
  Part 4); W5 resource cards, one row per card (text, picture, licence status); W6 the "about this model" note; W7 the
  opening's scenario caption; W8 the reason claim separated from ST-F-032 (C3: points at the existing sheet
  `flood-st-f-032-rewording-2026-12-05.md`, not a new draft); W9 the risk words; W10 "floodplain"; W11 the four factor
  names as labels; W12 "permeability"; W13 sibling sign wordings (risk, vulnerability, recurrence); W14 the
  map-switching labels; W15 the label for an unfinished run in the picker (only if D2 is approved).
- **Rules:** no statement wording (statements come only from `FLOOD_STATEMENTS`); nothing says right or wrong; no
  forbidden word of plan 010 design rule 4 (the existing check in `features/sign-wording-length.test.ts` and
  `claims/no-score.test.ts` are the patterns). The sheet is generated, never hand-edited; the owner's filled copy is
  never regenerated.
- **Done when:** the generator run twice gives identical bytes for both outputs; `scaffoldWords` returns null for
  every row with status `draft` without `drafts=1` and the row's text with it (a test over every row id); a test
  fails if any row has status `approved` without an `approvedBy` field naming the sheet and answer; pedagogy-check
  passes; the sheet lists every row with its where, its draft and a blank for the owner.

### W1: read the owner's marks back (whenever the owner returns the sheet; never blocks a build unit)

- **Goal:** approved or edited rows become `approved`, verbatim, through the authored file and the generator.
- **Depends on:** W0, and the owner's filled sheet. Model: Sonnet.
- **Files:** `scaffold-wording-flood.json`, the generated table, `docs/completion/018-W1.md` (the owner's marks quoted
  verbatim, per row).
- **Done when:** every row the owner marked is `approved` with the owner's exact text (byte comparison against the
  sheet's answer cell) and `approvedBy`; unmarked rows stay `draft`; no other row changed (diff of the JSON limited to
  the marked rows). A mark that is not "approve" or an edit (a question, a "maybe") stays `draft` and is listed for the
  orchestrator — do not interpret it.

### M0: measure the live reads the facts need (browser)

- **Goal:** settle C1 by measurement, and measure what the open page (P2) needs.
- **Depends on:** U0. Model: Opus. Browser through `tools/e2e/run-queue.sh`, one run at a time.
- **Files:** new `apps/activity/e2e/flood-live-reads-probe.spec.ts` (opt-in: runs only with `FLOOD_LIVE_PROBE=1`, as
  `flood-dataset-probe.spec.ts` is a probe), `docs/completion/018-M0.md`, data under `docs/completion/018-M0-data/`
  (model readings only; no student data exists in a browser run).
- **Measurements** (each a value or a stated reason it could not be taken), on a2p1 with Heavy rain and storm 3 days
  (B1's key `a2p1, heavy, 3, medium`: peak hour 95, rain stops hour 96):
  (1) at a pause after hour 100: the length of `points` and whether it is a prefix of the natural-end series of the
  same settings; (2) in the bridge's handler of `SimulationEnded` with reason `SimulationRestarted`: the length of
  `points` (before the reset or after); (3) the same at a `SimulationReloaded`; (4) whether a scrub during a pause
  changes `points` (011-F6 measured it only after a natural end); (5) for P2: whether the simulation can switch map
  preset (past, present, future) without a frame reload, and if only by reload, what the record holds across it
  (events, run state); (6) the hour at which the water-table line reaches the ground's top at the gauge on a2p6 High,
  Heavy, Medium (the design quotes "hour 39", measured 2026-12-05; re-measure three times).
- **Done when:** the probe ran with exit 0 once per measurement group (each run's start time, load and result in the
  note); each measurement has a value or a reason. **Branch rule for F2, fixed now:** if (1) gives a prefix series,
  F2 reads the series at pauses; if (2) gives the series before the reset, F2 reads it at cuts; for whichever is not
  readable, F2 uses the recorded outcome only (conditions B, C, E without A's peak, "flooded" and "rain stopped" are
  readable from `timeInHours`, `floodAreaAcres` and the gauges) and marks A unavailable for that path. If neither (1)
  nor (2) is readable, bail out and report — do not decide (a generated peak table from our own runs is the obvious
  alternative and costs many browser hours; that is the owner's call).

### H1: the E2 harness with the nine fixes as switches (analysis only)

- **Goal:** the offline check can run each fix alone and all together, and states each fix's numbers before any
  product code is written.
- **Depends on:** U0. Model: Opus. No browser; data side only; no student text read.
- **Files:** `apps/activity/src/sims/flooding-model/data-replay/e2-offline.test.ts` (an environment variable
  `HAZBOT_E2_FIXES`, a comma list of `M1`..`M9`, `all`, or empty; output to `analysis/e3-out/<fixes>/`, never to
  `e2-out/`); `tools/flood-data/e2-render.mjs` (a `--dir` option); new `docs/analysis/flood-data/E3-fixes.md`
  (aggregates only); `tools/flood-data/README.md` (one row).
- **Rules:** with `HAZBOT_E2_FIXES` empty, the harness's code path is unchanged; each fix is the rule written in the
  table above, nothing more; no threshold is chosen from the output.
- **Done when:** with no fixes, `e2-aggregates.json` sha1 = `a59e7b5b68977675ebf53bdad7c181985a6d39ac` on the `9b4fe3f`
  inputs, where every exact cell is judged (`43a2ba1d…` after `7008ba8`, `f3988c8d…` after P1's `870a48f`; see
  Amendment 2026-12-05 (H1)); each fix alone
  meets its "Regression check" cell in the table above (for M2: the six exact values; for M3, as corrected by
  Amendment 2026-12-05 (H1): 0 excluding ST-F-034, 2,739, 1,106 and the unchanged 3,073 and 1,536; for M5: 307 and 833; for M7: 30, 102, 504; for M8: 503); `all` runs twice with identical
  bytes; `E3-fixes.md` gives, for `all`, the E2.2 to E2.6 tables; `node tools/flood-data/check-no-ids.mjs
  /Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json docs/analysis/flood-data/E3-fixes.md` exits 0.
  A fix that cannot meet its exact cell: bail out and report both values — do not edit the expected number.

### F1: seen-enough conditions as store data

- **Goal:** each flood claim's seen-enough condition lives in the authored store and reaches the generated claim map.
- **Depends on:** U0. Model: Opus (generator), Sonnet may enter the rows.
- **Files:** `docs/pedagogy/store/authored/reveal-flood.json` (a `seenEnough` field per entry: one of `A`..`E` as
  defined in the design's section 4.1, or `water-table-at-surface` for ST-F-034, or absent), `scripts/pedagogy-reveal.mjs`
  and its test, `scripts/pedagogy-claims-map-table.mjs`, the generated `packages/contracts/src/claims/claim-map.ts`
  (both schemas if `claim-map.ts` types feed them: named here).
- **Rules:** the values are exactly the harness's `CLAIM_SEEN` (`e2-offline.test.ts`, the constant after "Seen-enough
  groups") for its 22 claims, plus ST-F-034; each entry carries `awaitingReview: "plan 018 D13"` until the owner
  answers D13 (the field exists on dependency edges, `reach.ts` reads `e.awaitingReview`).
- **Done when:** a test asserts the generated table's `seenEnough` equals `CLAIM_SEEN` for the 22 claims; pedagogy-check
  passes; with no reader of the new field, every fixture under `fixtures/` is byte-identical (gate C diff empty).

### F2: live facts: seen-enough moments, visits, open runs, one visit rule

- **Goal:** design section 4 items 1, 4, 5, 6 (and item 2's moment, without the tier: that is F3), as facts.
- **Depends on:** M0, F1. Model: Opus.
- **Files:** new `apps/activity/src/sims/flooding-model/facts/seen-enough.ts` and test; `features/flood-facts.ts`
  (series read at a pause and/or cut, per M0's branch rule, written as a `time-course` entry with a new optional
  `at: "pause" | "cut"` field, absent meaning natural end so existing entries keep their bytes); `packages/contracts/src/evidence.ts`
  (that optional field); `facts/snapshot.ts` (a `seenEnough` part only with the option `tiers: true`) and the facts
  schema (named); `engine/external/flood-triggers.ts` (the visit rule, item 6); new synthetic fixtures
  `fixtures/flooding-model/facts-synthetic-a2p1-cut-past-peak.jsonl` and `facts-synthetic-a2p6-water-table.jsonl`
  with `.facts.json` expectations.
- **Rules:** one moment per claim per run, at its first meeting; a pair claim only when both runs met it; time-period
  claims only when every arm is met (f5, as `reveal.ts` does); a moment's `how` is `cut`, `pause` or `natural end`;
  never from elapsed time alone. Item 6: the triggers adopt the facts' rule for a leave-and-return.
- **Done when:** the new fixtures give the literal moments written in the test (claim, condition, run, seq, how);
  every existing `fixtures/flooding-model/*.facts.json` and `fixtures/claims-map/` file is byte-identical with the option
  off; plan 014's `engine/external/flood-triggers.test.ts` passes UNEDITED (if item 6 changes any of its literal
  counts, bail out and report the fixture, old and new count — do not edit the table); facts schema sha1 old and new
  recorded.

### F3: evidence tiers

- **Goal:** design section 2 and 4.2 to 4.3: per claim, exposed, attended and attested pieces, kept side by side, and
  the mismatch "cited does not match exposed".
- **Depends on:** F2, I1. Model: Opus.
- **Files:** new `apps/activity/src/claims/tiers.ts` (`deriveClaimTiers(entries, map, facts)`), test, synthetic fixture
  `fixtures/claims-map/tiers-a2p1.jsonl` with `tiers-a2p1.expected.json`.
- **Rules:** exposed = today's produced pieces plus seen-enough moments (each with its condition and `how`); attended
  = an exposed piece with an attention signal in its run or before the next run (`tab-shown`, `map-layer-shown`,
  `TimeSliderChanged` after the run, a pause while the condition holds; never a tab showing on load, TD7); attested =
  a cited answer (`StatementCitedEntry`) whose cited run holds an exposed piece of the statement's claim; a cited run
  with no such piece is a `mismatch` entry; an uncited answer (`StatementUncitedEntry`) is `stated-nothing-behind`.
  Every piece keeps its assistance stamp. No score, no level.
- **Done when:** the fixture's expected file is met literally; `claims/no-score.test.ts` and `reach-no-score.test.ts`
  pass UNEDITED and are extended to the new module's output (a new test, the old ones unedited); every pinned claims
  fixture is byte-identical.

### F4: stance history, path positions, and the snapshot part

- **Goal:** design sections 6 and 9: per claim the stance history (with rationale links), the path position P0 to P6
  or "stated, nothing behind it", and the claim kind; all in the flood snapshot under `tiers: true`.
- **Depends on:** F3, I1. Model: Opus.
- **Files:** new `apps/activity/src/claims/stances.ts`, `claims/path-position.ts`, tests; the claim kinds reach the
  activity through a generated contracts table (new output of `scripts/reporting-claim-kinds-table.mjs`, or a new
  generator; `docs/pedagogy/store/authored/claim-kinds.json` is the source); `claims/snapshot-part.ts` (the part under
  an option) and both schemas (named); fixture expectations for `tiers-a2p1`.
- **Rules:** positions exactly as the design's section 6 table and as E2's method defines them (P3 = several settings
  moved together with no one-factor pair; P6 = a stance linked to evidence that fits the claim's kind); an across-period
  claim with one arm is P2 (f5). A rival stance is recorded as the stance it is, no label of error.
- **Done when:** literal positions per claim on the fixture; the activity does not import `@hazbot/reporting` (the
  boundary test `sims/reporting-boundary.test.ts` passes UNEDITED; if the kinds can reach the activity only through
  reporting, bail out and report); both schema sha1s recorded old and new; every pinned fixture byte-identical with the
  option off.

### I1: record contracts: the uncited stance and the rationale entry

- **Goal:** TD2 and TD3 in `packages/contracts`, the record, its upgrade and its parser.
- **Depends on:** U0; D1 for the uncited variant (the rationale entry does not wait for D1). Model: Opus.
- **Files:** `packages/contracts/src/evidence.ts`, `apps/activity/src/evidence/record.ts`, `upgrade.ts`, `export.ts`
  (parser), `engine/state/ideas.ts` (an uncited answer is a stance like any other), `claims/state.ts` (an uncited
  answer is a stated piece with no run), tests, `fixtures/claims-map/stance-uncited-synthetic.jsonl`.
- **Done when:** every existing `fixtures/**/*.jsonl` round-trips through the parser byte-identically; the synthetic
  fixture loads without refusal; `deriveFloodFacts` on it equals the same record with the new entries removed; the
  replay sha1 and both schema sha1s are unchanged unless named; the parser refuses a `rationale` entry whose
  `stanceSeq` names no stance or opening answer.

### I2: the card: the evidence request's choices and "Why?"

- **Goal:** answers e1 and e2 on the flood card: after Agree or Disagree the approved picker with "None of these" and
  "I haven't seen it yet" added (D1), unfinished runs that met a moment if D2 is approved, no picker for a claim no run
  can show (M3, D6), and "Why?" after every answer (Agree, Disagree, Wonder, the opinion answer), never required.
- **Depends on:** I1, W0, F2 (for D2's runs). Model: Opus.
- **Files:** `features/statement.ts` (`createStatementCard` options: `evidenceChoices`, `askWhy`), `statement-words.ts`
  (unchanged: the approved table is not edited; new strings come only through `scaffoldWords`), `features/flood-statement.ts`
  (behind `ask=1`), tests; e2e `apps/activity/e2e/flood-ask.spec.ts` (with `drafts=1`).
- **Rules:** wildfire's card behaviour unchanged (its specs pass unedited); without `ask=1` the flood card is exactly
  today's; Hazbot says nothing (no `say`; e1); a skipped "Why?" writes nothing; a reply is never shown back with any
  judgement.
- **Done when:** unit tests: each answer kind followed by a `rationale` only when the student writes one; "I haven't
  seen it yet" writes one `StatementUncitedEntry` with `noEvidence: "not-seen-yet"` and `assistance:
  "prompted-content"`; for a statement whose claim is `cannot-show`, no picker; with every W row `draft` and no
  `drafts=1`, the card renders exactly today's DOM (snapshot test). `flood-ask.spec.ts` passes once through
  `tools/e2e/run-queue.sh 018-I2 flood-ask`; `statement.spec.ts`, `statement-two-runs.spec.ts`,
  `statement-opinion.spec.ts`, `flood-statement.spec.ts` pass UNEDITED, one queued run each.

### I3: the opening: its scenario caption and "Why?"

- **Goal:** answer c5 (the opening names the river town and the coming storm) and e2 at the beginning ("including the
  beginning"), and "Why?" after the system-view question where a page asks it.
- **Depends on:** I1, W0. Model: Opus (contracts), Sonnet for the spec.
- **Files:** `packages/contracts/src/opening.ts` (an optional scenario caption id, text only through `scaffoldWords`
  W7), `features/opening.ts` (behind `why-opening=1`), tests; e2e extension as a new file
  `apps/activity/e2e/opening-why.spec.ts`.
- **Rules:** `FLOOD_OPENING`'s approved captions and questions are not edited; where "Why?" is asked at the opening is
  decision D16 (default built: after `know` only, switchable to after each).
- **Done when:** `opening.test.ts` and `opening.spec.ts` pass UNEDITED; with the switch on and `drafts=1`, the record
  gains one `rationale` per reply with `stanceSeq` = the answer's seq; with W7 `draft` and no `drafts=1` no caption
  element exists.

### I4: bringing a claim back beside a later run

- **Goal:** design section 5, "Bringing a claim back": the card shows the student's earlier stance beside the new run
  (W3), then the evidence request and "Why?"; the reply is a new stance linked to the earlier one.
- **Depends on:** F2, F4, I2. Model: Opus.
- **Files:** `features/statement.ts` (a `revisit` view: earlier stance, the new run), `features/flood-statement.ts`
  (`revisit(id, runRef, supportSeq)` behind `revisit=1`), `claims/stances.ts` (the link), tests; e2e
  `apps/activity/e2e/flood-revisit.spec.ts`.
- **Rules:** posed only through the flood external (S2 of this plan) or the debug handle, under `floodPoseProblem` (as
  changed by D8 if approved); Hazbot may ring the card (a `pulse` on a page anchor, if the vocabulary allows a page
  anchor; else nothing) and never speaks.
- **Done when:** a unit test on a synthetic record (stance, later seen-enough moment, revisit, new answer) gives the
  literal linked pair in `stances.ts`'s output; `flood-revisit.spec.ts` passes once queued.

### T1: the new triggers

- **Goal:** design section 7's triggers as a second flood trigger list.
- **Depends on:** F2; D11 for the names (built with E2's names; a rename is a one-line change). Model: Opus.
- **Files:** `packages/contracts/src/engine.ts` (`FLOOD_SCAFFOLD_TRIGGERS`: `seen-enough`, `run-cut`,
  `paused-past-peak`, `stance-given`, `page-entered`, `page-left`, `returned`; `FLOOD_PROPOSAL_TRIGGERS` unchanged),
  `engine/external/flood-triggers.ts` (a reader option `scaffold: true`), tests.
- **Rules:** `run-ended` stays (design section 7); a natural end that meets a condition fires `run-ended` then
  `seen-enough` with `how: "natural end"`. `page-entered` acts on nothing visible before the simulation is drawn (plan
  014 D-B rejected it as a pointing moment for that reason): it is for facts and for `returned`.
- **Done when:** plan 014's `flood-triggers.test.ts` passes UNEDITED; the new triggers' counts on the F2 fixtures are
  literal in the test; `parseRecordedFile(json, FLOOD_PROPOSAL_TRIGGERS)` still rejects the new names (recorded files
  are unchanged).

### S1: the situations table, the scheduler and the moment check (pure)

- **Goal:** the table in section "The situations table" with every fix, as data plus two pure modules.
- **Depends on:** F4, T1, H1; D3, D4, D5, D6, D7, D8, D9, D10 answered (each built as an option whose default is the
  recommendation and whose other value is the alternative, so an answer different from the recommendation is a
  configuration change, not a rebuild). Model: Opus.
- **Files:** new `apps/activity/src/engine/external/flood-situations.ts` (rows), `flood-scheduler.ts` (budget, priority,
  quiet, held cards, drop when done unaided), `claims/pick.ts` (`checkMomentPick`, TD6), `claims/menu.ts` (option
  `atMoment`), `packages/contracts/src/claims/claim-moves.ts` (rows `revisit-stance`, `suggest-comparison`,
  `offer-first-run`, channels `["rule"]` on flood, behind D10), `claims/menu.ts` (`floodRules` option: keep `rule` on
  flood only with it), tests.
- **Rules:** pure (no DOM, no clock: time comes in as entries' `at`); every move is an approved statement or a
  wordless point; the interface prompts are not moves; nothing here writes words.
- **Done when:** unit tests reproduce, on synthetic records, one case per row and per fix (the case named after the
  misfire, e.g. "M4: one card per pair"); with `floodRules` absent every menu fixture is byte-identical;
  `claims/moves.test.ts`, `menu.test.ts`, `pick.test.ts`, `flood-proposals.test.ts` pass UNEDITED, or the only edits
  are enumerations of moves, each listed old and new in the note.

### S2: on the page: the situations drive the flood chooser

- **Goal:** behind `situations=1` (with `claims=1` and `statements=1`), the flood external takes its picks from S1 at
  T1's triggers instead of a recorded file, records each pick's situation, and carries it out through the single gate.
- **Depends on:** S1, I2, I4. Model: Opus.
- **Files:** `features/engine.ts` (`mountFloodChooser` accepts a situations source), `engine/external/flood.ts`
  (supports from a situation carry `source: "rules"`, `decisionKey: "<row>:<triggerSeq>"` as wildfire's policy does),
  `features/inspector/mount.ts` (header names the source), tests; e2e `apps/activity/e2e/flood-situations.spec.ts`.
- **Rules:** a pick that fails `checkPick` or `checkMomentPick` is one `action-rejected`, as today; no pick carries
  words; every dispatched action is below the `operate` tier; nothing presses a simulation control.
- **Done when:** with `situations=1` absent, `flood-chooser.test.ts`, `flood-chooser.spec.ts` and `claims-demo.spec.ts`
  pass UNEDITED; `flood-situations.spec.ts` on a2p1: a Heavy, 3-day run watched past hour 96, paused: within 25 s the
  record gains exactly one `support` with `source: "rules"` and a `decisionKey` naming R-card or R-display (the test
  names which, from the synthetic expectation), and no `action-dispatched` has tier `operate`.

### L1: generalise the ladder (no wildfire change)

- **Goal:** plan 014's "Step 3 without step 4", L1, now approved by answer e7: `createLadder` takes an optional target
  table and run lifecycle, defaults wildfire's.
- **Depends on:** U0. Model: Opus. Can run in parallel with everything before S2.
- **Files:** `apps/activity/src/engine/ladder/index.ts`, `targets.ts`, `budget.ts` (only if the lifecycle reaches it).
- **Done when:** `engine/ladder/ladder.test.ts`, `targets.test.ts`, `idea-target.test.ts` and every
  `engine/*.test.ts` pass UNEDITED; gate C diff empty; replay sha1 and both schema sha1s unchanged.

### L2: the wordless flood ladder, ring and walk

- **Goal:** answers e6 and e7: rungs 1 to 3 on the nine flood affordances with an anchor (plan 014's L2 list),
  uptake read from the approved affordance table, help-following acts stamped `cued`; every pointing move rings; a walk
  to the standing spot where one exists (D14).
- **Depends on:** L1, S2; D14. Model: Opus.
- **Files:** new `engine/ladder/flood-targets.ts`; `packages/contracts/src/engine.ts` (`FLOOD_LADDER_TARGET_IDS`,
  separate from `ENGINE_TARGET_IDS`); `evidence.ts` (`SupportEntry.target` widened, type only);
  `claims/claim-moves.ts` (`ladder:flood-<affordance>` rows, `where` flood, behind D10);
  `engine/external/flood.ts` (route those picks to the ladder; bind its `assist` only when `flood-ladder=1`); tests;
  e2e `apps/activity/e2e/flood-ladder.spec.ts`.
- **Done when:** plan 014's L2 "Done when" list, verbatim in scope (rung 1 climbs to 3 and times out with one `uptake`
  per `support`; a student `StormDurationUpdated` during rung 2 ends it `taken` and is stamped `cued` with that
  support's seq; the next episode starts at rung 1; a refused seventh start; rung 3 refused during an open run);
  every pointing action in the record is accompanied by a `pulse` on the same anchor; with D14's walk, Hazbot's foot
  is at the `bar-spot.ts` position for bar controls (the existing bar-spot tests' tolerance); `flood-ladder.spec.ts`
  passes three counted times, queued; screenshots of each rung to `docs/completion/018-L2-shots/`.

### P1: the store: the prerequisite layer, and the three gates removed (answer c8)

- **Goal:** E1b Part 5 P1's `K-F-PRE-<name>` nodes and `needs-idea` / `needs-reading` edges, never gating; and the three
  gates E1b P4 names removed (ST-F-011 requiring ST-F-008 becomes order-only, with the two readings as `needs-*`
  edges; ST-F-028 requiring `EXP-F-met-flood-diamond` removed from gating; ST-F-027 requiring
  `EXP-F-changed-one-setting` replaced by `needs-reading` of the period maps).
- **Depends on:** U0. Models: Sonnet enters rows from `tools/flood-data/concept-map.json`; Opus changes the
  generators and `reach.ts` if an edge kind needs reading.
- **Files:** `docs/pedagogy/store/authored/dependencies-flood.json` and/or `knowledge-edges-flood.json` (whichever
  holds edges of this kind: decided by reading `scripts/pedagogy-dependencies.mjs` first, stated in the note), the
  generators, generated `claim-paths.ts`, `claims/reach.ts` (a `needs-*` edge never enters `requires`), the reach
  fixtures that legitimately change (each listed with the claim and the change).
- **Done when:** a test asserts no `needs-*` edge has `gates: true`; on every reach fixture, the only changes are the
  three claims' `requires` lists and their consequences (in or out of reach, menus), each listed; pedagogy-check passes.

### P2: the open flood page and map switching (answers c2, c6)

- **Goal:** one open page for our own environment (decision D15), its "to start" set, and switching between the three
  maps.
- **Depends on:** M0 (measurement 5), D15. Model: Opus.
- **Files:** `apps/activity/src/sims/flooding-model/pages.json` (one new page, behind `open=1`; its params from D15),
  `packages/contracts/src/sims/flood-page-table.ts`, the map switch control in our page's column (labels W14), tests;
  e2e `apps/activity/e2e/flood-open.spec.ts`.
- **Rules:** the nine module pages are unchanged; a switch is refused while a run is running (as l2 for the Lab
  model); each run's arm (its period) is recorded as today (f5).
- **Done when:** `page-table.test.ts` passes with the new page listed; `flood-open.spec.ts` switches past to future
  and back with a run on each, and the record yields two runs with different `activeTimePeriod`; `flood-boots.spec.ts`
  passes UNEDITED. If M0 found switching possible only by a frame reload that loses the record's run state, bail out
  and report — do not decide.

### P3: glosses and keys at first use (answers c1, d2, d3, d4)

- **Goal:** the first use of a control or display brings its gloss or key, once (design 6a's rule); "floodplain" only
  after flooding was seen there (d2); the factor names as labels only (d3); "permeability" on the map key (d4).
- **Depends on:** W0, F2, P2. Model: Opus.
- **Files:** new `apps/activity/src/features/glosses.ts` (behind `glosses=1`; a small caption beside the anchor,
  positioned as `ring.ts` polls the bridge's anchor lookup, never over a control), tests; e2e
  `apps/activity/e2e/flood-glosses.spec.ts` (with `drafts=1`).
- **Done when:** a unit test: each gloss shows at the first matching student event and never again on the page visit;
  "floodplain" never before a seen-enough moment with flooded area; with W4 rows `draft` and no `drafts=1` nothing
  renders; the spec passes queued; no gloss element overlaps any anchor's rectangle (measured in the spec).

### P4: resource cards, the "about this model" note, recurrence with a data card (answers c3, c4, c7, d1, d5)

- **Goal:** cards and the note in our page's column, brought up by the family (a sibling looks or points at the card's
  place) when the student's path reaches the idea or a stance needs an outside idea; recurrence and risk raised as
  sibling claims with their rivals (ST-F-037 against ST-F-038; ST-F-013 against ST-F-012 and ST-F-016), never as
  testable by a run.
- **Depends on:** W0, P1, F4. Model: Opus.
- **Files:** new `apps/activity/src/features/resources.ts` (behind `resources=1`), the content table (generated from
  the W5 and W6 rows), triads only through `docs/pedagogy/store/authored/triads-flood.json` and its generator (new
  triads only; approved ones unchanged), tests; e2e `apps/activity/e2e/flood-resources.spec.ts`.
- **Rules:** never Hazbot, never as a correction; a card whose picture's licence is not established (E1b P3) is not
  built.
- **Done when:** unit tests on synthetic records: the card is offered only after its trigger and at most once per visit;
  no card is offered as a reply to a stance it contradicts (a test with a rival stance); the spec passes queued. If a
  sibling cannot point at an element of our page without a new action type or target kind, bail out and report (an
  action is never added in this plan).

### R1: recording to both lenses

- **Goal:** design section 10's items, written by flood's extractor, each to the critical-thinking rubric and the
  systems profile where it bears on both, unscored, never negative.
- **Depends on:** I1, F3, F4. Model: Opus.
- **Files:** `apps/activity/src/sims/flooding-model/reporting/extractor.ts` and its tests, `packages/reporting/src/`
  only for new item facets (no new framework, no new indicator: `FRAMEWORKS` unchanged), fixtures
  `fixtures/claims-map/tiers-a2p1.jsonl` reused.
- **Rules:** a skipped "Why?" is not an item (ruling S4); a reply is an item of kind E5 "Written reasoning", recorded
  only; the uncited "I haven't seen it yet" followed by the testing run is E4 with the run `cued`; a linked stance pair
  is E6 "Revision"; "a named limit of the model" (S6) for "I haven't seen it yet" on a claim no run can show.
- **Done when:** literal items per fixture in the test; `packages/reporting` tests and `boundaries.test.ts` pass
  UNEDITED; `ct-report.spec.ts` passes UNEDITED, queued.

### H2: offline regression through the product's code

- **Goal:** the E2 harness, with every fix on, using the product's `flood-situations.ts`, `flood-scheduler.ts` and
  `checkMomentPick` in place of its own copies; then the same E2 tables re-run.
- **Depends on:** S1, H1, F2, F3, F4. Model: Opus.
- **Files:** `e2-offline.test.ts` (a switch `HAZBOT_E2_PRODUCT=1`), `docs/analysis/flood-data/E3-regression.md`.
- **Done when:** at one commit, `HAZBOT_E2_FIXES=all,D8-strict` (the harness with the product's pause rule; Amendment
  2026-12-05 (H1)) with and without `HAZBOT_E2_PRODUCT=1` give byte-identical `e2-aggregates.json`, and its values equal
  `E3-fixes.md` table E3.2's HEAD column (`all + D8-strict` rows) and that run's chooser tables, i.e. the harness's
  `all,D8-strict` aggregates at the H2 commit (at `bbd6dfe`: sha1 `e675bb9a9c460ef51f11f6cc20d1eb9a94a099f9`; rerun the
  harness at H2's commit if the store has changed since, and list what moved); every "Regression check" cell of the fixes table holds; two runs identical; `check-no-ids.mjs`
  exits 0 on the new document. A difference between the harness's copy and the product: bail out and report the first
  differing table cell — do not change either to match.

### X1: the milestone spec and the unedited suite

- **Goal:** one scripted student path on a2p1 with every switch on and `drafts=1`: a Heavy 3-day run watched past the
  peak and paused; the card posed by R-card; Agree citing run 1; a "Why?" reply; a second run cut early; Hazbot's
  slider point with a ring; "I haven't seen it yet" on a second card; the run it names; the claim brought back; the
  record's tiers and items as the synthetic expectation says.
- **Depends on:** S2, I2, I3, I4, L2, P3, P4, R1. Model: Sonnet writes the spec to this scenario; Opus fixes product
  defects it finds (each a separate commit, named in the note).
- **Files:** `apps/activity/e2e/m-flood-scaffold.spec.ts`, `docs/completion/018-X1.md`, pictures to
  `docs/completion/018-X1-shots/`.
- **Done when:** the spec passes three counted times through `tools/e2e/run-queue.sh 018-X1 m-flood-scaffold`; then,
  one queued run each, these pass UNEDITED: `flood-statement`, `flood-snapshot`, `flood-actions` (its known failing bar
  test, `docs/completion/S9.md` 94(f), excepted as before), `flood-chooser`, `claims-demo`, `affordance-tour`,
  `flood-words`, `opening`, `statement`, `statement-two-runs`, `statement-opinion`, `ct-report`, `inspector`.

### G1: REVIEW GATE (stop here)

- **Goal:** the owner sees what was built before anything is on by default.
- **Depends on:** X1, H2, W1 (whatever wording is approved by then). Model: Fable.
- **Files:** `docs/completion/018-G1.md`: per switch, what it does, the URL to see it, pictures (X1, L2), the E3
  regression tables, the wording rows still draft, and the owner decisions still open.
- **Done when:** the note exists. **Then stop and report.** Nothing becomes default-on, no switch is removed, and no
  student sees anything, until the owner's words are recorded in this plan.

## Order, parallelism and models

| Wave | Units (parallel within a wave unless noted) | Waits on the owner |
|---|---|---|
| 1 | U0, W0, H1 (after U0's anchor), L1, P1, M0 (browser, queued) | none (W0's sheet goes to the owner at once) |
| 2 | F1, I1 (rationale part at once; uncited part after D1) | D1 |
| 3 | F2 (after M0, F1), T1 (after F2) | D11 (names; built with E2's) |
| 4 | F3, then F4; I2 and I3 (after I1, W0) | D2, D6, D16 |
| 5 | S1 (after F4, T1, H1); P2 (after M0) | D3 to D10, D15 |
| 6 | I4, S2, L2 (after L1, S2), P3, P4, R1 | D14 |
| 7 | H2, X1 (one browser run at a time) | none |
| 8 | G1 | the owner |

Opus: M0, H1, F1 to F4, I1 to I4, T1, S1, S2, L1, L2, P1 (generators), P2 to P4, R1, H2. Sonnet: U0, W0 (generator and
sheet), W1, P1 (rows), X1 (spec). Fable: W0's drafts, review of every unit, G1. Browser units (M0, I2, I3, I4, S2,
L2, P2, P3, P4, R1, X1) queue through `tools/e2e/run-queue.sh`; never two Playwright runs at once on the machine.

## Plan 016 (the Lab water model): what each unit here depends on or unblocks

Plan 016's units are referenced, not re-planned (its section 6).

- **Unblocks 016 L4** (Lab facts "follow plan 015 E1's shape for flood"): F2 fixes the shape of a seen-enough moment
  (`{claim, condition, run, at, how}`), which L4 copies for Lab state.
- **Unblocks 016 L6** (holding and citing items from either model): I1's uncited variant and I2's picker options are
  where a Lab item is cited; the Lab strip's stance gets "Why?" through the same `rationale` entry (answer l1 and e2).
- **Unblocks 016 L8** (scaffolding moves and triggers, which waits on "plan 015 E1 and E3"): T1's trigger list and S1's
  situations table and scheduler are what L8's moves join, under the same budget.
- **Depends on 016 L2 and L5** for the design's "effect → mechanism opens the Lab model" route (section 6a) and for
  testing ST-F-035 and ST-F-036: P4 offers the Lab model only when `companion=lab:<page>` exists; until then the route
  is a resource card or the "about this model" note.
- **Conflict:** 016 L3 changes `packages/contracts/src/evidence.ts`, `evidence/record.ts`, `upgrade.ts` and `export.ts`,
  as I1 does. Whichever runs second re-reads the other's completion note first and takes its pinned values as the
  baseline.

## Doors kept open for plan 017 (on hold; nothing here calls a model)

- The facts, tiers, stances, positions and situations are plain JSON in the flood snapshot, so a proposer of any kind
  reads the same facts.
- Every engine move goes through `createFloodExternal`'s `propose` and `checkPick` / `checkMomentPick`, so a later
  `source: "model"` proposer is held to the same table; `source: "rules"` is not made the only source.
- `rationale` replies are kept, unread, with their stance; a reader of free text (if the owner sets terms, plan 010
  K4) could later count a reply under "answered about it in words that match" without a new entry kind.

## Gates (every unit)

`npx tsc --noEmit` exit 0 in `packages/contracts`, `packages/sim-host`, `packages/stage`, `packages/reporting`,
`apps/activity`; `npx vitest run` in the four packages and `cd apps/activity && npx vitest run --maxWorkers=3`, counts
not below U0's; `npm run -s test:scripts`; `node scripts/check-no-notify.mjs`; `node scripts/pedagogy-check.mjs`; gate
C: `cd apps/activity && HAZBOT_WRITE_FIXTURES=1 npx vitest run --maxWorkers=3` then `git diff --exit-code --
fixtures/wildfire-model` (and `fixtures/flooding-model fixtures/claims-map` unless the unit's Files list names a
fixture there, each change then listed); `cd apps/activity && REPLAY_OUT=<scratch>/replay.json npm run -s replay` then
`shasum` equals `12bd3575be05cb93bae6d8647ed61e31be975f00` (from unit R1's commit on, `2ffbf03f03320221154b8e06492be1657bc37c1d`:
"Amendment 2026-12-05 (R1 bail-out)", "Re-pinned by R1"); both snapshot schemas unchanged unless the unit names them.
Baselines at the time of writing (re-read in U0; do not copy): activity 2653 passed, 6 skipped; test:scripts 230
(228 pass, 2 skip); pedagogy-check 21 checks (`docs/completion/015-F1.md`, `015-E2.md`).

## Standing rules (carried)

- Hazbot and the family never operate a simulation: no action of tier `operate`; nothing presses, drags or sets
  anything in the Flood Explorer (or the Lab model); no tab is opened to make anything possible.
- One action gate: every action through `dispatch`, as today.
- Only owner-approved statements are posed; only owner-approved wording is shown to a student (TD5).
- No verdict, score, level or right-or-wrong mark anywhere a student or the record can see; a "Why?" reply is never
  judged; exploration is never negative evidence (S4); a set-up pattern never raises a procedure statement (S7, plan
  007 amendment 18).
- The interface asks; Hazbot is a wordless guide and encourager (e1): no `say`, no `setPrompt`, no words in any entry
  the flood external writes.
- Generated stores change only through `docs/pedagogy/store/authored/` and their generators; filled review sheets
  (`docs/pedagogy/review/answers-*` and the owner's filled copies) are never regenerated or edited.
- Student data never in the repository: fixtures are synthetic; analysis outputs stay under
  `/Users/chaddorsey/hazbot-data/flood/analysis/`; documents carry aggregates only, no count from 1 to 4.
- No push, no remote, no deployment, no model API, no spending, no network from the page.
- Path-scoped `git add` only; commits on the plan's branch only.

## Boundaries (do not)

- Turn any switch on by default, or remove one, before G1's owner answer.
- Change wildfire's behaviour, `PROPOSAL_TRIGGERS`, `FLOOD_PROPOSAL_TRIGGERS`, `ENGINE_TARGET_IDS`, `IDEA_TARGET_IDS`,
  wildfire's recorded files or their pinned lists, or the wildfire ladder's behaviour.
- Edit `STATEMENT_CARD_WORDS`, `STATEMENT_CARD_WORDS_UNREVIEWED`, `STATEMENT_CARD_WORDS_G15`, `FLOOD_OPENING`'s
  captions and questions, any approved statement, sign or triad.
- Add an action type, a target kind, a rejection code or a hold; add a `predicates` or `engine` member to the flood
  adapter.
- Change reach's rule (beyond P1's three approved gates and `needs-*` edges) or rank reach by position (decision D17).
- Put ST-F-040 anywhere (held, answer f2); pose runoff or the levee-as-bank as testable by a run.
- Read students' free text in any unit (no unit here needs it); write anything student-level into the repository.
- Edit a test's expected value to make it pass, other than the enumerations a unit's Done-when allows.

## Bail-outs (bail out and report — do not decide)

- U0's E2 anchor sha1 differs from `a59e7b5b68977675ebf53bdad7c181985a6d39ac`.
- M0 finds neither a pause nor a cut read possible (F2 then has no condition A live).
- A fix's exact regression value cannot be reproduced (H1), or the product and harness differ (H2).
- An existing test or spec passes only with a changed expected value (other than allowed enumerations); gate C's
  wildfire diff is non-empty; the replay sha1 changes; a schema changes in a unit that does not name it.
- Plan 014's trigger counts change (F2's visit rule, T1).
- A unit needs a new student-facing string not in W0's table, a change to an approved string, or a statement not
  approved.
- A unit needs a new action, target kind or rejection code (P4's sibling pointing, I4's ring on the card).
- A move can be carried out only by a rule outside the situations table (a timer, a fallback).
- An owner decision a unit depends on is unanswered when the unit is reached and the unit cannot be built with the
  recommendation as a switchable default.
- Map switching needs a frame reload that loses the record's run state (P2).
- Any spending, any model call, any need for more data or a `cc-data` login.

An honest failure is a completion note that says what was tried, what happened and the measurement; it does not block
a later unit that does not depend on it.

## Owner's answers, 2026-12-05 (recorded by the orchestrator, Claude Fable 5.2)

All of D1 to D16 were put to the owner and answered the same day; the full table with the owner's verbatim notes is in
`docs/completion/OWNER-ANSWERS-2026-12-05.md`, "Second round". In short: D1, D2, D3 (a), D4, D5, D6, D8, D9, D10, D11,
D12, D13, D14, D15 are **approved as recommended**, and the owner chose **"Start the build"**. Three differ:

- **D16: no "Why?" at the opening** (owner: "If we already have three questions in the opening, we don't need a
  \"Why?\" there."). Unit I3 builds the scenario caption only; the `why-opening` switch is not built.
- **D7: not decided.** The owner's note states a principle about family signs (a variety of views, one supportable and
  one compelling but not). Reading taken, built as one named rule: the pair is one target; the science side on a card;
  where an approved sibling sign pair exists for the claim on that page, the signs are preferred over the card. The
  second half goes back to the owner at G1.
- **The ST-F-032 reason claim: Draft A approved**; Draft B waits for the Lab model (plan 016).

D17 (reach questions) stays held until after G1, as recommended. D18 (the wording sheet) is with the owner on a
separate review page; no unit waits on it (TD5).

## Amendment 2026-12-05 (H1), by the orchestrator

Recorded by the H1 agent (Claude Opus 5.5) on the orchestrator's (Claude Fable 5.2) rulings of 2026-12-05 on H1's two
bail-outs. Evidence: `docs/analysis/flood-data/E3-fixes.md` (tables E3.0 to E3.3) and `docs/completion/018-H1.md`; runs on the
inputs of commits `9b4fe3f` (judged), `4493aff` and `bbd6dfe` (HEAD), with identical counts below except where the last
bullet says.

- **M3. The product rule stands as written** (reveal not `cannot-show`, with a claim record): ST-F-034 keeps the
  evidence request, because the owner ruled the gauge cross-section's water-table line counts as showing saturation
  (plan 015, "Owner's answers on the five new claims (unit A2b)", (2)). The first cells (2,539, 1,088, 0) were the
  harness's own reading (`CLAIM_SEEN`, which has no group for ST-F-034), not the product's. Measured with M3 on: asked
  2,739 (fully) and 1,106 (partly); "no run can show" 200 and 18, **all of them about ST-F-034** (the harness now counts
  them per claim); excluding ST-F-034, 0 on both rows; "Why?" 3,073 and 1,536. The fixes table's M3 cell is corrected.
- **M9. Restated.** The first reading (narrowing to single-claim answers) left 72 (L1) and 66 (L3) refusals of the kind
  "page cannot reveal the claim", all from reach's page reason (`in-part-only`, and fewer than 5
  `instruction-cannot-reveal`), none from claim choice. M9 is now the narrowing plus reach's page test (no change to
  reach). Measured with M9 on: those refusals 0 under L1 and L3; S2 candidates 1,376 (E2) − 288 removed + 296 added by
  the narrowing (it changes which answer's claim is picked) − 315 removed by the page test (313 `in-part-only`) =
  1,069, exactly as counted. **The second check as the orchestrator phrased it ("fall by exactly the number previously
  refused for that reason") does not hold literally:** the 72 and 66 refusals are delivered moves, the page test
  removes 315 candidates; the candidate-level identity above holds. Left for the orchestrator. **Rejected alternative:**
  letting S2 fire on `in-part-only` pages; it changes what "within reach" means, which is owner decision D17 (held until
  after G1); added to D17 with its count.
- **Every H1 number on two inputs** (orchestrator's addition). (1) The `9b4fe3f` snapshot, comparable with E2's
  committed cells: the exact-cell checks are judged here. (2) Current HEAD `bbd6dfe`, after 015-F2 (`7008ba8`), P1
  (`870a48f`) and L1 (`40b4db7`): its `all,D8-strict` run gives H2's regression values. A middle set at `4493aff` (after
  `7008ba8`, before P1) separates the two causes. Every field of every switch list's aggregates was compared:

  | Between | What moved | Moved by |
  |---|---|---|
  | `9b4fe3f` → `4493aff` | only the line `"ST-F-042": "mechanism"` in `claimKinds` (no count) | ST-F-042 (`7008ba8`) |
  | `4493aff` → `bbd6dfe` | only the chooser's reach results (E2.4): e.g. with no fix, L1, `suggest-S2` within reach 345 → 427 and "gating prerequisite unmet" 264 → 182; S4 accepted 102 → 108; with every fix on, L1, `suggest-S2` within reach 252 → 311, unmet 102 → 43 (full list: `E3-fixes.md` E3.4) | P1's gate removal (`870a48f`) |

  No situation, candidate, delivery, budget, prompt, position or sign count moved; every E3.0 check reads the same on
  both inputs.
- **The E2 anchor.** The no-fix sha1 is `a59e7b5b…` on inputs before `7008ba8`; `43a2ba1dc2f04df87e27096f2c8db1bccd79f583`
  from `7008ba8` (a `claimKinds` line); `f3988c8d378b8cc3e095995b42bc891bef81a076` from P1's `870a48f` (reach results).
  U0 and H1's Done-when are annotated.
- **H2's expected values come from the product's pause rule.** E2's harness treats every pause, and a run left open, as
  "not running": with E2's rules 56 cards were delivered at a pause not past the peak, with every fix on 68 (76 in the
  first version, before M9 was restated). A switch `D8-strict` (a card waits while the run is open unless paused past
  the peak, C4 with D8) was added; with `all,D8-strict` that count is 0, moves delivered 1,698 (1,756 without), cards
  held until the student left 455 (identical on both inputs). H2's regression values are the HEAD `all,D8-strict` run
  (`E3-fixes.md` E3.2 and its chooser tables; sha1 `e675bb9a…` at `bbd6dfe`); H2's Done-when is amended to say so.
- **D7, second half, an input to G1.** With every fix on, an approved sibling sign pair exists on the page for 84 of the
  190 delivered S7 cards (545 of 937 candidates). `pose:sibling-sign` is offered only on wildfire's causal pages today
  (`claim-moves.ts`, `where: [CAUSAL]`), so preferring signs on a flood page needs that row widened (S1, D10) first.

## Amendment 2026-12-05 (W0), by the orchestrator

Recorded by the build agent (Claude Opus 5.5) on the orchestrator's (Claude Fable 5.2) review of unit W0
(`docs/completion/018-W0.md`, "Amendment 2026-12-05 (W0)").

- **An `approved-reuse` row is treated as a draft until its new place is confirmed.** Its words are approved wording
  (W1-skip-line, W1-save-button, W1-saved, and the seven W13 sign rows that name approved statements), but its use in
  the new place is not. Until the authored row (`docs/pedagogy/store/authored/scaffold-wording-flood.json`) carries
  `placeConfirmedBy` (the owner, the date, and the source verbatim), `scaffoldWords` returns null for it without
  `drafts=1`, exactly as for a draft, and shows it marked as a draft with `drafts=1`; with `placeConfirmedBy`, it is
  shown. `node scripts/pedagogy-scaffold-wording.mjs --check` rejects `placeConfirmedBy` without an owner, a date or a
  source, or on a row that is not `approved-reuse`. The W13 statement-id rows follow the same rule. Unit W1 sets
  `placeConfirmedBy` when the owner confirms a place. *Rejected:* showing approved-reuse words without `drafts=1` (W0 as
  first built), because the owner had approved the words, not their new place.

## Amendment 2026-12-05 (F1), by the orchestrator

Recorded by the build agent (Claude Opus 5.5) on the orchestrator's (Claude Fable 5.2) review of unit F1
(`docs/completion/018-F1.md`). **ST-F-042** (ST-F-032's reason, entered by unit 015-F2 after the offline harness's
table was made) **gets ST-F-032's seen-enough condition, C** (flooded after the rain stopped), because its reveal
reads the same flooded-acres line after the rain ends. F1's rule becomes "the harness's `CLAIM_SEEN` plus ST-F-034
(water-table-at-surface) plus ST-F-042 (= ST-F-032's)", entered through `reveal-flood.json` and the generator, and
F1's test asserts it. The harness's own `CLAIM_SEEN` (`e2-offline.test.ts`) is not changed: the converted records
hold no ST-F-042 stances.

## Owner decisions needed (each with a recommendation)

- **D1. A stance with no run.** Let Agree and Disagree be saved with "None of these" or "I haven't seen it yet" (a new
  answer variant, TD2), reusing the approved "Which run is your evidence?" as the request. This changes plan 007's rule
  that an Agree or Disagree cites a run (C2). *Recommended: yes*; it is what e1's design needs, and today a student with
  no run can only Wonder.
- **D2. Unfinished runs as evidence in the picker.** A run cut or paused after a seen-enough moment for the statement's
  claim may be cited, labelled differently (W15), recorded with the reserved `EvidenceRef` kind `runPoint` (contracts
  `engine.ts`: "reserved ... whichever unit first fills one defines them"). *Recommended: yes*; most of what students
  see is in cut runs (B0: 23% of runs end by themselves), and the owner asked to capture it "in the most true and
  informative way". Alternative: completed runs only (the exposed tier then can never become attested for cut runs).
- **D3. M1: how picks at a seen-enough moment are checked.** (a) TD6's moment check; (b) reach keeps a claim "evidenced,
  not attested" within reach; (c) leave reach and drop these moves. *Recommended: (a).*
- **D4. The budget, and whether the interface's prompts count against it.** Two engine moves a visit, one card, none
  while running, 20 s quiet (as E2 tested). *Recommended:* approve those numbers; the evidence request and "Why?" do
  **not** count (they follow the student's own act, never interrupt). Alternative: they count, which on E2's numbers
  (about 16 "Why?" per student against 7 engine moves) would leave the engine almost no moves.
- **D5. M2: priority order** revisit, S7 card, S2, S4, S1, P0. *Recommended: yes* (E2: revisits 62 to 348).
- **D6. M3: claims no run can show.** *Recommended:* no evidence request for them; "Why?" alone; "I haven't seen it
  yet" is not offered for them either; the "about this model" note is reachable from the card. Alternatives in the fixes
  table.
- **D7. M4: which side of a pair the card poses.** *Recommended:* the knowledge claim when both are poseable on the page.
- **D8. M6: cards at a pause.** Allow the card while the run is paused past the peak (a change to `floodPoseProblem`,
  C4), and offer a card still held at leave on the next entry. *Recommended: yes to both.*
- **D9. M8: the first-run offer.** *Recommended:* keep as proposed (503 delivered in E2); alternative: only on a
  return with no run.
- **D10. New rows in the moves table you reviewed (G9):** `revisit-stance`, `suggest-comparison`, `offer-first-run`,
  `ladder:flood-<affordance>`, and the `rule` channel on flood behind `situations=1`. *Recommended: approve.*
- **D11. Trigger names** `seen-enough`, `run-cut`, `paused-past-peak`, `stance-given`, `page-entered`, `page-left`,
  `returned`, and `run-ended` kept beside `seen-enough` (design 15.8). *Recommended: approve as named.*
- **D12. The readings of e1 and e2** recorded in `OWNER-ANSWERS-2026-12-05.md` "to be checked": the request is part of
  the surface where the stance was taken; "Why?" follows every stance; a reply feeds no tier until a reader exists.
  *Recommended: confirm.*
- **D13. The per-claim seen-enough conditions as product rules** (F1: A to E per claim, as B1 section 2 and E2 used,
  and the water-table line for ST-F-034). *Recommended: approve.*
- **D14. The ladder's rungs with ring and walk** (e6, e7). *Recommended:* rung 1 look; rung 2 point with a ring from
  where Hazbot stands; rung 3 walk to the standing spot (`bar-spot.ts` for bar controls) and point with a ring, or,
  where there is no standing spot, rung 2 again with an encouraging `emote`.
- **D15. The open flood page.** *Recommended:* one page, present map at start, rain, storm length and starting water
  level free, levees available (`maxLevees` as a4p5's 10), the graph and three gauges, map switching among past,
  present and future when no run is running.
- **D16. Where "Why?" is asked at the opening.** *Recommended:* once, after "What do you know about floods and what
  causes them?"; alternative: after each question.
- **D17. Reach, still open from the design (section 15.5):** accepting stated evidence on prerequisite routes; B3's three
  contradicted edges as order-only; ranking by position; and (added by Amendment 2026-12-05 (H1)) whether S2's
  `suggest-comparison` may fire on a page that reveals the claim only in part (`in-part-only`): on E2's data that would
  add 313 S2 candidates (and, with every fix on, 546 S2 deliveries instead of 382; `E3-fixes.md` table E3.3). *Recommended:* hold until after G1; no unit here needs them.
- **D18. The wording sheet** (W0): W1 to W15, row by row.
- **D19 (for the review gate G1; added 2026-12-05 by the orchestrator after unit P1). ST-F-028 without the factor
  claims.** With DE-F-06 order-only (answer c8), the route connections-first of ANY-F-028-routes has no gating edge, so
  it is complete at once, and because either route is enough (owner answer 5 on G4), ST-F-028 (the whole-system claim)
  is within reach without any of the four factor claims (ST-F-001, 008, 011, 014). Measured (`docs/completion/018-P1.md`,
  "Fixtures"): on the eight flood fixtures ST-F-028 loses the reason `any-of ANY-F-028-routes` everywhere and comes
  within reach on a5p2 (`flood-facts-synthetic-a5p2-unknown-days-open-run`, with a new menu: attend:hazbot,
  attend:sibling, pose:flood-card, tour:affordance); elsewhere the page (`not-offered`) or its own evidence keeps it
  out. Options: **(a)** accept it (it follows from c8 and from "exploration is never gated"); **(b)** keep the
  factor-claims route (each-factor-first) as the only route, dropping connections-first; **(c)** rank rather than gate
  (ties to D17). *Recommended: (a).* Nothing is changed until the owner answers.

## Amendment 2026-12-05 (M0 and F2), by the orchestrator

Unit M0 is done on branch `flood-map` (worktree `/Users/chaddorsey/.hazbot-worktrees/flood-map`, commits `86303e7`,
`3ae34c5`; note `docs/completion/018-M0.md`, data `docs/completion/018-M0-data/`). **That branch must be merged into
`flood-engine` before F2 or P2 starts** (it also carries plan 013; regenerate fixtures and `surface.json`, never
hand-merge them). What M0 measured, on page a2p1 unless said, and what it changes here:

1. **At a pause the whole series is readable** through the product's own `readFloodTimeCourse` (4 of 4; 113 to 114
   points; under 0.2 ms). F2 reads the series at pauses, as pre-fixed.
2. **At a cut (Restart, Reload) the series is already empty when our handler runs** (9 of 9; emptied 1.6 to 1.8 ms
   before the end message for Restart, 134.7 to 137.7 ms for Reload). The pre-fixed fallback was "recorded outcome
   only at cuts, condition A unavailable". **That fallback is replaced:** the owner asked that what a student saw in
   an unfinished run be captured, and most runs are cut (plan 015, "Owner's direction on evidence from unfinished
   runs"; B0: 23% of runs end by themselves).
3. **F2 keeps the series by a read-only periodic read while a run is running ("option C").** Once a second, the page
   reads only the points added since its last read (the "incremental" reader of the probe) and keeps them until the
   next start; at a cut, condition A and the other seen-enough conditions are judged on the kept series. Nothing is
   operated: the read is the same read `readFloodTimeCourse` makes. Measured over 36 cuts (12 per pass, 3 passes, all
   taken at machine load 9.6 or more): the kept series was 0 / 4 / 14 simulated hours stale (min / median / max);
   "past the peak" was right in 36 of 36 (24 past, 12 not past), never falsely "past"; a read cost under 0.1 ms at
   the median and 0.1 ms at p95; frames per second, simulated hours per second and run duration were
   indistinguishable from unpolled runs (low-load runs only, 2 to 4 per reader), and all 36 natural-end series were
   identical to the reference.
   *Rejected:* a full read every second (same accuracy, no benefit); every 2 s or 5 s (3 and 10 of 24 "past" cuts
   missed); the latest point with a running maximum (one miss on a tie, and it never holds the true peak); reading at
   the cut itself (item 2); reading in the click's capture phase (the series is whole there, but it means listening
   inside the simulation's frame for the student's click, a wider reach than a read).
4. **A kept series can only under-claim.** It may be up to about 14 hours stale, so a cut within that distance after
   the peak can be read as "not past". This was not measured directly (no probe cut fell 0 to 10 hours after the
   peak). F2 records, with every seen-enough moment taken at a cut, how stale the kept series was (hours between its
   last point and the cut's recorded hour), and F2's tests include a cut 1, 5 and 10 hours after the peak with the
   expected result stated as "past only if the kept series reaches the peak".
5. **F2's completion metrics gain:** with the periodic read on and a run left to end by itself, the kept series
   equals the `time-course` entry's series for that run exactly; with it off, every existing fixture and the facts
   schema keep their bytes; a browser spec cuts a run at least 20 simulated hours after the peak by Restart and by
   Reload and finds the seen-enough moment for condition A in the record both times, and cuts a run before the peak
   and finds none.
6. **The cut's recorded outcome is not a point of the series.** A cut's `floodAreaAcres` is the live value between
   hour ticks (326.838 at hour 113 against 355.643 in the hourly series), and after a scrub the outcome pairs the
   scrubbed hour with the paused hour's area. F2 never mixes the recorded outcome into the kept series.
7. **The peak hour.** In the simulation's series for a2p1 (Heavy, 3 days) the peak is at hour 96; this plan and B1
   quote hour 95. F2 takes the peak from the series it reads, never from a constant; the 95 in B1 is from the
   converted logs' reconstruction and is left as that document's figure.
8. **Water-table hour 39** (3 of 3 on a2p6): F1's condition for ST-F-034 stands.
9. **Map switching (P2 proceeds as written).** The period switches inside the frame with no reload (12 of 12
   switches; ready in 1.3 to 1.7 s), keeps rain, storm length, map layer and tab, restarts the hour and series, is
   refused once a run has started (12 of 12), logs `TimePeriodChanged`, and Reload returns to the URL's period. A
   run's period must be read from `activeTimePeriod`, not `presetName`. No existing page shows the period buttons
   (every page's preset sets `timePeriodButtons: false`), so the open page must not use a named preset that hides
   them, or must set `timePeriodButtons=true`. **Not measured, and so P2's first task:** the host and record side of
   a switch (measured only on the simulation alone), and what happens to levees and the starting water level.

## Amendment 2026-12-05 (P2), by the orchestrator (Claude Opus 5.5)

Unit P2 is built on branch `flood-open` (commit `0ad6d8a`, note `docs/completion/018-P2.md`, data
`docs/completion/018-P2-data/open-switch.json`). The orchestrator reran the activity suite there: 2822 passed,
6 skipped (`d39e038`: 2813). What changes in this plan:

1. **Map switching uses the simulation's own Time Period buttons** (the page sets `timePeriodButtons=true`), not a
   control in our page's column. *Rejected:* a column control. It works only while the simulation's Maps tab is
   shown, so it would mean opening that tab for the student (standing rule: "no tab is opened to make anything
   possible") and adding a third press function to `reach-in.ts`. Every W14 row is also still draft. The W14 labels
   are therefore unused for now. Listed for the owner at G1.
2. **The open page lives in `apps/activity/src/sims/flooding-model/open-page.json` and `FLOOD_OPEN_PAGE_ROW`**, not in
   `pages.json` and not as a tenth row of `FLOOD_PAGE_TABLE`. It is found through `SimPages.behindSwitch` with
   `open=1`. Evidence: adding it to `pages.json` made `pedagogy-check` exit 1 (23 reveal-store problems) and
   `test:scripts` fail 5 tests, because those read every page as a curriculum page. Params:
   `preset=present`, `timePeriodButtons=true`, tabs maps, graph and three gauges.
3. **A switch is refused from Start until Restart or Reload** (4 of 4 refused: 3 while running, 1 after a natural end
   before Restart), which is stricter than D15's "only when no run is running". Accepted as the simulation's
   behaviour.
4. **A switch clears every levee without logging `LeveeRemoved`** (measured on present to past: the record kept 2
   `LeveeAdded` and 0 `LeveeRemoved`; the next run's `SimulationStarted.levees` was `[]`). Rule for any unit that
   turns facts, claims or statements on for the open page (F2's facts, `claims/fold.ts`, P3, P4, R1): a
   `TimePeriodChanged` entry clears the levee state, and a run's levees come from its `SimulationStarted.levees`,
   never from counting added and removed events. Not verified on future to present or present to future.
5. **Not yet supported:** the open page with `facts=1`, `claims=1` or `statements=1`. `fold.ts` and the claims maps
   know only the nine page ids. Whichever later unit first needs the open page with these switches adds it and
   applies item 4. Not one of P2's Done-when metrics.
6. For G1: "rain free" was built as every rain amount and storm length, including Extreme and Very Long. The owner has
   not seen that reading.

## Amendment 2026-12-05 (F2 review), by the orchestrator (Claude Opus 5.5)

Unit F2 is committed on `flood-engine` (`51ad921`, note `docs/completion/018-F2.md`), with a review fix `4a87090`. P2's
branch `flood-open` is merged (`02c361c`). The orchestrator reran every gate on `02c361c`: tsc 0 in all five packages;
vitest contracts 53, sim-host 167, stage 336, reporting 148; activity 2869 passed, 6 skipped; test:scripts 245 (243
pass, 2 skipped); check-no-notify 0; pedagogy-check 21; `pedagogy-surface --check` 0; gate C fixture diff empty;
replay sha1 `12bd3575be05cb93bae6d8647ed61e31be975f00`. Accepted, with these departures from F2's text (each forced by
a test that must pass unedited, or by the M0 amendment):

1. The new `time-course` field is **`readAt`** (`"pause" | "cut"`, absent meaning natural end), not `at`: `at` is
   already every entry's timestamp.
2. The new fixtures are `fixtures/flooding-model/facts-synthetic-a2p1-cut-past-peak.entries.json` and
   `facts-synthetic-a2p6-water-table.entries.json`, and their expectations are `.seen-enough.json`, not `.jsonl` and
   `.facts.json`: existing tests pin the number of `.jsonl` fixtures (29) and of `facts-*.facts.json` files (6).
3. The facts schema `snapshot.schema.json` keeps its bytes (sha1 `e1e16651f7f4b272f9c89321a2c46a3f71e98062`, M0
   amendment item 5). The `seenEnough` part is only in `facts/snapshot.tiers.schema.json`, generated by
   `buildFloodSnapshotSchema({ tiers: true })` (`HAZBOT_WRITE_SCHEMA=1`). Review fix `4a87090` gave it its own `$id`
   `hazbot-flood-snapshot.tiers.schema.json`, so its sha1 is `4c98852a9f794e8bb31ee15ba5dd6d0dfb29efc1` (F2's commit:
   `681c233d…`, which shared the facts schema's `$id`). F3 and F4 extend the tiers schema, not the facts schema.
4. Moment logic lives in `apps/activity/src/claims/seen-enough-moments.ts` (with
   `sims/flooding-model/facts/seen-enough.ts` for the series reads), to stay within the import list pinned by
   `claims/unchanged.test.ts`.
5. **ST-F-034 `water-table-at-surface` is read as the area's first flooded hour.** The time course holds no
   saturation. M0 found the water table at the surface and the first flooding at the same hour (39, 3 of 3 runs on
   a2p6), so the stand-in can be late but never early. Accepted: it only under-claims, as the kept series does.
6. **Item 6, the visit rule, is always on** (not behind `tiers=1`): `createFloodTriggerReader` keeps one run lifecycle
   per page across visits, as the facts fold does. Accepted because the plan's F2 text applies item 6 to the triggers
   without a switch, the flood chooser that reads them is itself behind its own switches, and plan 014's
   `flood-triggers.test.ts` passes unedited (25 of 25) because each of its visits is a first visit.
7. Not verified in a browser: a cut 1 to 14 hours after the peak (unit cases only), the pause path, a leave and a
   return. Levee changes during a run are not read into its settings (see the P2 amendment, item 4).

## Amendment 2026-12-05 (T1 and F3 reviews), by the orchestrator (Claude Opus 5.5)

T1 (`4d206f6`, branch `flood-t1`, note `docs/completion/018-T1.md`) and F3 (`ab30d84`, note `018-F3.md`) are accepted;
`flood-t1` is merged into `flood-engine`. The orchestrator reran every gate on the merge: tsc 0 in all five packages;
vitest 53 / 167 / 336 / 148; activity 2914 passed, 6 skipped (2869 + 20 F3 + 25 T1); test:scripts 243 pass, 0 fail;
check-no-notify 0; pedagogy-check 21; surface check 0; gate C fixture diff empty; replay `12bd3575…`; facts schema
`e1e16651…` and tiers schema `4c98852a…` unchanged.

**T1, what later units must know:**
1. `createFloodTriggerReader({ scaffold: true })` adds `readAll(e)`, which returns every trigger an entry fires, with
   its payload. One pause can fire several `seen-enough` moments and `paused-past-peak`. `read(e)` returns only the
   first one's name. S1 and S2 use `readAll`.
2. `paused-past-peak` = a pause whose read meets condition A (as E2's harness counted it).
3. **`run-cut` fires on the cut entry, before the cut's kept series is written.** What a cut run showed arrives next as
   `seen-enough` with how `cut`. **S1's "run cut before any condition" row must look at the triggers that follow the
   cut in the same run, not at `run-cut`'s `conditionsMet` alone.**
4. A moment's `run` is null until the run's number is known; visit numbers count from the first entry the reader is
   shown (the recorded proposer replays from the last page entry).
5. Cost (measured by the orchestrator): the reader rebuilds the snapshot at time-course, page-entry and cut entries.
   On a synthetic 1,300-entry record (the a2p1 cut fixture repeated 50 times) the worst single entry took 4.1 ms and
   the whole record 0.9 s (10 copies: 1.3 ms and 75 ms). Acceptable for live use. If H2's offline regression over the
   student records is slow, make the reader incremental there; do not change its output.

**F3, departures and rulings:**
1. The fixture is `fixtures/claims-map/tiers-a2p1.entries.json` (not `.jsonl`: `stance-uncited.test.ts` pins 29
   `.jsonl` files); the expectation keeps the name `tiers-a2p1.expected.json`. F3 adds no snapshot part (that is F4).
2. **"Attended", as built:** only the student's own events, on the run's page; a run's window is from its Start to
   the first reset (Restart, Reload, cut), or to the leave once the run has closed. *Rejected:* B1's window to the
   next Start, because after a reset the screen no longer shows the run. A tab or map layer counts only if the claim's
   reveal reads that display. TD7: the page's load tab (`pages.json`, "graph") is showing at each visit, so naming it
   is not attention. The time slider counts only after the run's end state was reached, never after a cut. A pause
   counts at or after the condition's first hour in that run's series. Undoing TD7 or the reset rule fails 7 of 14
   tests in `tiers.test.ts`.
3. Not covered by a fixture: claims no run can show, runs across time periods, runs left open across a leave and
   return; a map layer chosen at load is not matched to `pages.json`'s layer names. No browser check (none required).

## Amendment 2026-12-05 (F4 and P3 reviews), by the orchestrator (Claude Opus 5.5)

F4 (`42ad3f0`, note `docs/completion/018-F4.md`) and P3 (`432503b`, branch `flood-p3`, note `018-P3.md`) are
accepted; `flood-p3` is merged into `flood-engine`. The orchestrator reran every gate on the merge: tsc 0 in all five
packages; vitest 53 / 167 / 336 / 148; activity 2955 passed, 6 skipped; test:scripts 247 (245 pass, 2 skipped);
check-no-notify 0; pedagogy-check 21; surface check 0; gate C fixture diff empty; replay `12bd3575…`; facts schema
`e1e16651…`, tiers schema `4c98852a…`, new claim-tiers schema `a66afffe…`.

**F4, rulings:**
1. **The stance, position and kind part sits behind its own snapshot option `claimTiers: true`**, with its own schema
   `apps/activity/src/sims/flooding-model/facts/snapshot.claim-tiers.schema.json` (sha1 `a66afffe…`), not under
   `tiers: true`. *Rejected:* putting it under `tiers`, because two tests in F2's `seen-enough.test.ts` pin that
   `tiers: true` adds only `seenEnough`, and they would need edited expected values. A consumer that needs positions
   (S1, S2, I4, P4, R1, H2) asks for both options. T1's trigger reader asks only for `tiers` and does not pay for
   positions.
2. Claim kinds reach the activity through a generated `packages/contracts/src/claims/claim-kinds.ts` (no
   `@hazbot/reporting` import; `reporting-boundary.test.ts` unedited).
3. **Positions as built:** P1 and P2 use E2's coded rule (condition A, or a natural end), not the design's "any
   condition", so that H2 compares like with like. P3 is E2's `severalTogether`, copied. f5: an across-period claim
   with one arm is P2, checked before P0 and P3. **P6 = a stance F3 counts as attested; for mechanism claims the cited
   piece must also be attended** (the design's kinds table, "state reached and attended"). This is the orchestrator's
   reading, listed for the owner at G1. Agree and disagree both count. "Stated, nothing behind it" = a stance on any
   page with nothing exposed anywhere, kept beside the underlying path. Positions are per page.
4. Not built in F4: the rule for ST-F-028 (the whole-system claim, D19 at G1), and the link to what prompted a revision
   (I4 builds the link in `claims/stances.ts`). Cost measured only on the 38-entry fixture (2.3 ms warm).

**P3, rulings:**
1. Eleven glosses behind `glosses=1`, each at its first matching student event and once per visit; W10-floodplain only
   after a seen-enough moment with flooded area (d2); W12-permeability beside the Maps tab (d4); W11 is P4's card
   (d3). The bottom bar and top strip are no-go areas besides every anchor's rectangle (0 overlaps in 12 of 12
   captions, smallest gap 4 px, at 1440×900).
2. **A gloss writes nothing to the record and does not stamp later acts `cued`:** it explains what the student has just
   used and asks for nothing. Whether the record should note that a gloss was shown (for reading a student's later
   words, such as their use of "floodplain") is **R1's to decide**, and is recorded in R1's note either way.
3. Not verified: overlap with Hazbot or the siblings; glosses on the open page (no moments exist there until the claims
   maps know that page, P2 amendment item 5); gauge2 and gauge3; other viewports.

## Amendment 2026-12-05 (R1 bail-out), by the orchestrator (Claude Opus 5.5)

Unit R1 bailed out correctly (branch `flood-r1`: `e1bbc86` built two facets, `9957d99` reverts them, `3d2698b` is the
note `docs/completion/018-R1.md`; the branch's code equals `eb0191e`). **R1 is blocked on the owner.** Evidence, from
R1's throwaway probes and checked by the orchestrator in `apps/activity/src/sims/reporting-replay/replay.ts` (the
"descriptors" table prints every row of `DESCRIPTORS`, including rows that fired zero times):

1. An item's kind and what it bears on come only from its descriptor. No descriptor exists for E5 (other than the
   opening answer), E6, a cued E4 or the S6 case R1 names, so each needs a new descriptor.
2. A new row in `DESCRIPTORS`, even one that never fires, adds a row to the replay's descriptor table: the replay sha1
   went from `12bd3575…` to `52e017cc…` (a bail-out in this plan; the replay is pinned and the rule set `ct-rules@2`
   is marked reviewed).
3. A new row in `RECORDED_DESCRIPTORS` fails `packages/reporting`'s `opening.test.ts` line 33, which pins that list
   (reporting tests must pass unedited), and such items reach neither lens.
4. Nothing stamps a testing run `cued` after "I haven't seen it yet" (only the ladder writes that stamp). **Orchestrator
   ruling:** whichever option the owner picks, the extractor derives that stamp from the record (an uncited answer,
   then the next run that bears on the claim); no live writer is added.
5. The S6 case ("I haven't seen it yet" on a claim no run can show) does not arise live: I2 offers no picker there (D6).
6. Two traps for the next attempt: the extractor must not import `facts/snapshot` (its imports reach `pages.json`,
   and Playwright's loader refuses the JSON import, so `ct-report.spec.ts` finds no tests); and any new facet changes
   the systems profile's "distinct pieces" count (not its ratings).
7. **R1's gloss ruling, accepted:** the record does not note that a gloss was shown. When a gloss fell due can be
   worked out from the record (`glossesDue`); an entry could be misread as help given; and it would need a new entry
   kind.

**Owner question (asked 2026-12-05):** (a) add the descriptors to `DESCRIPTORS` and re-pin the replay sha1, accepted
only if the replay's diff is new descriptor rows alone and every indicator and profile rating is unchanged (otherwise
bail out again); (b) add them to `RECORDED_DESCRIPTORS`, extend the pinned list in `opening.test.ts`, and accept that
the items reach neither lens; (c) a third descriptor list outside the rule inputs; or hold R1 until G1. Recommended:
(a). R1 does not block S2, L2 or P4; H2 and X1 run without R1's items until it is answered.

**The owner's answer, 2026-12-05 (verbatim):** "I'm fine with changing the rules if we're just adding a row in a way
that comports with our goals". **Applied as option (a):** R1 adds its descriptors to `DESCRIPTORS` and re-pins the
replay sha1 (and any other pin that lists descriptors), only under these conditions, each checked and recorded in
R1's note: (1) the diff of the replay output, old against new, consists only of new descriptor rows and, if a new
descriptor fires on a flood fixture, that row's counts; (2) every critical-thinking indicator row and every systems
profile rating in the replay output is byte-identical; (3) no wildfire item changes; (4) the new descriptors are
unscored and never negative (S4), a skipped "Why?" is no item, and no reply text is read. If any condition fails,
bail out and report — do not decide. Every re-pinned value is listed old and new in R1's note and here.

**Re-pinned by R1 (second attempt, branch `flood-r1`, commit `7dc22f5`; a claim until the orchestrator has checked it):**
the replay sha1, `12bd3575be05cb93bae6d8647ed61e31be975f00` → `2ffbf03f03320221154b8e06492be1657bc37c1d`. The diff
of the replay output is four added rows of the descriptor table, each `0 | 0` (no flood replay fixture holds a
statement entry); nothing else moved (full diff in `docs/completion/018-R1.md`). No other pin lists descriptors: the
replay test (`replay.test.ts`) pins only descriptors that fired, `packages/reporting`'s tests are unedited, and no
script reads `descriptors.ts`. The flood schemas are unchanged.

## Amendment 2026-12-05 (S1 and I4 reviews), by the orchestrator (Claude Opus 5.5)

S1 (`1f98606`, note `docs/completion/018-S1.md`) and I4 (`38bd499`, branch `flood-i4`, note `018-I4.md`, picture
`docs/completion/018-I4-shots/revisit-card.png`) are accepted; `flood-i4` is merged into `flood-engine`. The
orchestrator reran every gate on the merge: tsc 0 in all five packages; vitest 53 / 167 / 336 / 148; activity 3016
passed, 6 skipped (2955 + 41 S1 + 20 I4); test:scripts 247 (245 pass, 2 skipped); check-no-notify 0; pedagogy-check
21; surface check 0; gate C fixture diff empty; replay `12bd3575…`; schemas facts `e1e16651…`, tiers `4c98852a…`,
claim-tiers `a66afffe…` unchanged.

**S1, what S2 and G1 must know:**
1. Rows R-revisit, R-card, R-suggest, R-display, R-slider, R-first-run in
   `apps/activity/src/engine/external/flood-situations.ts`; the scheduler in `flood-scheduler.ts`; decisions D3 to D10
   as options in `FLOOD_SCAFFOLD_DEFAULTS` (defaults: D3 `"moment"`, the owner's (a); D4 2 moves, 1 card, 20 s quiet,
   interface prompts not counted; D5 `"priority"`; D6 `"run-can-bear"`; D7 knowledge side with signs preferred; D8
   paused past peak, held to the next entry; D9 `"first-act"`; D10 `"approved"` with the menu option `floodRules`).
   D3 (b) is not built because it would change reach's rule.
2. **The new moves are in a separate table `FLOOD_RULE_MOVES`**, not in `MOVES`, because the snapshot schemas list
   `MOVES`. S2 adds them to whichever schema its snapshot needs, and records each sha1 old and new.
3. **The scheduler's quiet interval:** a moment inside the 20 s quiet interval is held, not refused. It acts once 20 s
   pass with no student act (each act restarts the wait), and is dropped only if the budget is spent, the student
   does the thing unaided, or the student leaves. This is the scheduler's rule for its own situations. The open
   question about a recorded or model proposer's proposal refused inside the interval (handoff, "Open faults") is
   not decided by it.
4. **D7's sign preference is inert on flood** until `pose:sibling-sign` is offered on flood pages and a flood sign
   poser exists. Listed for G1 with D7.
5. **D6 in S1 is a predicate only.** The live card follows I2's `floodBearsOnRuns`. S2 checks the two agree on every
   flood fixture (a test), or reports where they differ.
6. Likely differences from E2's harness, for H2: priority orders only candidates due at the same moment (the harness
   sorted a whole visit with hindsight), and S2's "no moment yet" check cannot look ahead.

**I4, rulings:**
1. The link is `deriveRevisits(entries, map)` in `apps/activity/src/claims/stances.ts`:
   `{claim, earlierSeq, seq, posedSeq, startedSeq, run, momentSeq, condition, how}`. **The record does not mark a
   posing as a revisit, and the link is derived:** a plain posing made in the same situation is linked too. Accepted:
   it changes no record contract. Once S2 is in, a revisit posed by the rules carries its situation in the support's
   `decisionKey` (row R-revisit).
2. The link is not in the `claimTiers` snapshot part (its schema is unchanged). R1's E6 is built to match
   `deriveRevisits`.
3. D8 strict, as the opt-in `pausedPastPeak`: a paused open run whose pause meets condition A does not block a
   revisit. A plain posing keeps the old rule.
4. No ring: `pulse` takes only simulation anchors, and the card is on our own surface, so nothing is dispatched (the
   plan's "else nothing").
5. Not verified: D8's pause path in a browser; a cut or open run has no number, so the card shows no new-run line for
   it; after a reload an unanswered revisit returns as a plain card.

## Amendment 2026-12-05 (S2, R1, P4 reviews and the JSON-import fix), by the orchestrator (Claude Opus 5.5)

S2 (`960250b`, `59bf6c9`, note `docs/completion/018-S2.md`), R1 (branch `flood-r1`: `7dc22f5`, `94d8c7f`, and the
orchestrator's merge `65df6b6` wiring E6) and P4 (branch `flood-p4`: `b147e47`, note `018-P4.md`) are accepted and on
`flood-engine` (`7339b77`, `d0d9100`). The orchestrator reran every gate on `d0d9100`: tsc 0 in all five packages;
vitest 53 / 167 / 336 / 148; activity 3086 passed, 6 skipped; test:scripts 245 pass, 0 fail; check-no-notify 0;
pedagogy-check 21; surface check 0; gate C fixture diff empty; schemas facts `e1e16651…`, tiers `4c98852a…`,
claim-tiers `a66afffe…`. **The replay baseline is now `2ffbf03f03320221154b8e06492be1657bc37c1d`** (R1's re-pin under
the owner's answer; the old `12bd3575…` is no longer the gate value).

**A regression found by S2, and fixed (`32736d1`).** `claims-demo.spec.ts` found no tests ("pages.json needs an import
attribute of type: json") from F4 onward: `claims/snapshot-part.ts` → `claims/tiers.ts` (F4) → `pages.json` (F3).
S2 reproduced it on `6698b8f`'s source (queued run `018-S2base`). S1's `flood-situations.ts` imported `pages.json` the
same way. Both read only each page's load tab; they now read `FLOOD_LOAD_TABS`
(`apps/activity/src/sims/flooding-model/load-tabs.ts`), kept equal to `pages.json` by `load-tabs.test.ts`. **Rule from
now on: no module under `apps/activity/src/claims/`, `engine/` or a simulation's `reporting/` imports a JSON file**
(Playwright loads them). The unit gates did not catch this; X1's full browser run is the check.

**S2, rulings:**
1. Switches: `situations=1` needs `claims=1`, `statements=1`, `facts=1` and `tiers=1`; if one is missing, or `model=`
   is given, nothing mounts and the reason is on `floodChooserRefused`. `revisit=1` and `ask=1` are optional.
2. **A refused pick does not use the visit's budget** (accepted: nothing reached the student). S1's counting is kept as
   the option `refusedUsesBudget: true`.
3. `flood-situations.spec.ts`, `flood-ask` and `flood-revisit` use `opening=beside`, because plan 007 amendment 11
   refuses any card before a completed run. Whether D8 should lift that rule: **for the owner at G1.**
4. R-display can never fire at a pause, because S1 counts a pause as attention. For G1 and H2.
5. A pointing move writes no support, so its situation is derived (debug handle, or re-derived from the record).
   Card supports and refusals carry `decisionKey` (`R-card:<seq>`, `R-revisit:<seq>`).
6. D6: S1's predicate and I2's `floodBearsOnRuns` agree on every flood fixture holding statements and on every id in
   the statement and claim tables.

**R1, rulings:**
1. Four rows at the end of `DESCRIPTORS`, all flood-only and unscored: `gave-a-reason-for-a-stance` (E5, CT 3.2),
   `ran-after-saying-not-seen-yet` (E4, 1.1 and 1.3, stamped `cued` by the extractor), `revised-a-stance-after-a-run`
   (E6, 1.3), `said-not-seen-yet-on-a-claim-no-run-can-show` (E3, S6). The owner's four conditions were met on the
   replay (four added `0 | 0` rows; every rating line byte-identical; no wildfire change; no reply text read).
2. **The owner allowed `extractor.ts -> claims/stances`** ("adding that line is ok", 2026-12-05). The default
   `floodExtractor` takes I4's `deriveRevisits`, and `claims/unchanged.test.ts`'s pinned list gained that one line.
3. **For the owner at G1:** with the statement card on (`statements=1`), CT 3.2 reads "not-enough-evidence" instead of
   "no-opportunity" on a2p1 and a4p5 when a student gives no reason, and S6 gains an opportunity on a4p5. This is a
   change of rating state beyond the replay. It is behind switches that stay off until G1.
4. Not checked: whether the E4 testing run exposes the claim (F3's tiers are out of the extractor's reach).

**P4, rulings:**
1. Behind `resources=1`. Text-only cards (water table, levees, factor names with W11, recurrence), the "about this
   model" note, and two disputes on signs (ST-F-013 against ST-F-012, plus ST-F-016 on its pages; ST-F-037 against
   ST-F-038). Not built: impacts and warming cards and the three risk words (picture licences not established),
   upstream, vulnerability, the levees card's stance trigger, the Lab route, the note link on the statement card. No
   triads added (the generator needs a claim record, and ST-F-013 and ST-F-037 have none).
2. **The family looks at the column (`siblingLookAt`, target `surface: thinking`), not at the card:** measured 150 px
   above the water-table card. Accepted as a look toward the column; aiming at a card needs a new surface id in the
   vocabulary. **For the owner at G1.**
3. Readings for G1: resource offers do not count against S1's budget; the recurrence trigger is the first answer on a
   risk card; cards appear when there is no family.

**Browser check of the merge (queued run `018-wave6-merge`, tree `06985da`, 2026-12-05 21:58 to 22:19; summary
`/tmp/hazbot-e2e/e2e-018-wave6-merge-summary.txt`):** `claims-demo` 3 passed (5.5 min; it loads again after the JSON
fix, and its intermittent wildfire test passed this time); `flood-chooser` 2 passed; `flood-situations` 1 passed;
`flood-revisit` 1 passed; `flood-resources` 2 passed; `ct-report` 1 passed. Every spec unedited by this check.

## Amendment 2026-12-05 (H2 bail-out), by the orchestrator (Claude Opus 5.5)

H2 bailed out correctly (`ff68907`, `86dfabb`; note `docs/completion/018-H2.md`; aggregates-only document
`docs/analysis/flood-data/E3-regression.md`, check-no-ids exit 0, rerun by the orchestrator). **H2's Done-when is not
met, and the decision is the owner's, at G1.**

1. With `HAZBOT_E2_FIXES=all,D8-strict`: the harness's own copy gives `e2-aggregates.json` sha1
   `e675bb9a9c460ef51f11f6cc20d1eb9a94a099f9` (exactly H1's value: the store's changes since `bbd6dfe` moved nothing);
   the product's code (`HAZBOT_E2_PRODUCT=1`) gives `2f3153e4b8ae390248531c3874e4b4982b82894d`. Each was identical on
   two runs.
2. **First differing cell:** table E2.3, row `revisit-S9b`, column "delivered": 342 (harness) against 286 (product).
   Tables E2.0 to E2.2, E2.6 and E2.7 are identical. Moves delivered, all kinds: 1,698 against 1,731, over 3,400
   visits.
3. **Causes, from H2's diagnostics (`E3-regression.md` H2.3):** not the moment check (`checkMomentPick` agrees with the
   harness on all 696 delivered moment picks per lens). Priority without hindsight (S1 predicted it): first-run offers
   delivered 457 → 503, and the revisit row's "two moves already" 0 → 83, so revisits lose budget to earlier
   first-run offers. Held cards: the product holds a blocked card at every leave (554 against the harness's 88, which
   knew who returned), and offers 94 again on a later entry. Smaller shifts: S2 candidates 1,105 → 1,129 (no
   look-ahead), S1 663 → 682 (the "left open" reading at a return), S4 462 → 473 (not traced).
4. Regression checks on the product run: M1, M3, M4, M5, M6 hold; M7 and M9 hold where readable with every fix on; M2
   and M8 need a single-fix run the product cannot make.
5. Adapter risk: the converted records hold no time-course or statement entries, so H2 injected synthetic ones from the
   harness's own facts, with each statement answer moved to the next run end (placed at its own time, the product
   counts an answer as a student act and 250 false first-run offers appeared). How far the adapter matches a live
   page is not verified.
6. **Owner question for G1, with the orchestrator's recommendation.** The harness decided with hindsight that no live
   page has, so its numbers cannot be reached exactly. Recommended: take the product's run (`2f3153e4…`) as E3's
   regression reference, with the harness's figures kept beside it, and judge the one behavioural difference that
   matters, **about 16% fewer revisits delivered (286 against 342) because first-run offers take the budget first**. If
   revisits should win, that is a configuration change to D5's priority option in `FLOOD_SCAFFOLD_DEFAULTS`, not a
   rebuild. *Rejected without the owner:* changing the harness or the product to match; choosing a priority order.
7. Data written, all under `/Users/chaddorsey/hazbot-data/flood/analysis/`: `h2-out/` (a copy of `e3-out`, with
   `all+D8-strict/`, `none/` and `all+D8-strict+product/`) and `h2-root/` (a shadow root). `e3-out/` is untouched.
8. Housekeeping found during H2: `claims-demo.spec.ts` and `flood-chooser.spec.ts` overwrite committed pictures in
   `docs/completion/012-G12-shots/` and `014-E1-shots/` on every run. The orchestrator restored them with
   `git checkout`. For G1: point those specs at a scratch directory.

**The owner's answer, 2026-12-05 (verbatim):** "use the product's run as the reference for H2". **Applied:** E3's
regression reference is the product's run, `HAZBOT_E2_FIXES=all,D8-strict` with `HAZBOT_E2_PRODUCT=1`,
`e2-aggregates.json` sha1 `2f3153e4b8ae390248531c3874e4b4982b82894d` (data side:
`/Users/chaddorsey/hazbot-data/flood/analysis/h2-out/all+D8-strict+product/`). The harness's own figures
(`e675bb9a…`) are kept beside it in `docs/analysis/flood-data/E3-regression.md` as the hindsight comparison. **H2 is
done on this basis.** A later change to the situations, scheduler or moment check reruns the product run and compares
with `2f3153e4…`; a difference is reported, not absorbed. The owner did not change D5's priority option: revisits
delivered stay at 286 against the harness's 342, and D5 stays at the recommendation unless the owner says otherwise at
G1.

**Re-pinned by GF1 (owner's yes to G1-14, 2026-12-06):** the reference is now
`5952831609515132622ed80854351798e275e767` (was `2f3153e4b8ae390248531c3874e4b4982b82894d`), the same product run
after the X1 reload fix `e5fd730`; reproduced by GF1 at `529f4ec`, identical on two runs (data side:
`/Users/chaddorsey/hazbot-data/flood/analysis/gf1-out/ref-59528316-e2-aggregates.json`). Later changes compare with
`59528316…`. Evidence: `docs/completion/018-GF1.md`, step 1.

**The owner's answer on D5, 2026-12-05 (verbatim):** "keep D5 as is; revisits don't need to win". D5 stays
`"priority"` as built in `FLOOD_SCAFFOLD_DEFAULTS`; the 286 revisits delivered (against the harness's 342) are
accepted. D5 is settled and comes off the G1 list.

## Amendment 2026-12-05 (L2 review), by the orchestrator (Claude Opus 5.5)

L2 (branch `flood-l2`: `df2878b`, `099453e`, `6e5c4cf`; note `docs/completion/018-L2.md`; pictures
`docs/completion/018-L2-shots/`) is accepted from its report, the orchestrator's reading of the rung-3 picture, and the
agent's gate numbers (activity 3147 passed, 6 skipped; every other gate at baseline; replay `2ffbf03f…`). The
orchestrator reruns the gates when `flood-l2` is merged into `flood-engine`. X1 is built on branch `flood-x1`, cut from
`flood-l2` at `6e5c4cf` in worktree `/Users/chaddorsey/.hazbot-worktrees/open`, because H2 is working on `flood-engine`
and adds only analysis files.

1. Behind `flood-ladder=1`. Ten targets, not nine (plan 014's list names ten): rain-amount, storm-length,
   starting-water-level, levees, graph, gauges 1 to 3, maps, time-slider. Time-period and map have no anchor and are
   left out. The five bar controls walk at rung 3; tabs get `emote react-positive` instead.
2. `flood-ladder.spec.ts` passed three counted times (`018-L2b`, `L2c`, `L2d`, 1 passed each). Hazbot's foot was
   {1003.3, 737} in each, the bar-spot rule's position. At rung 3 the record order is `moveTo, pulse, pointAt`: the
   pulse runs on its own channel while Hazbot walks, and its anchor matches the point's.
3. Readings accepted: ladder refusals reuse the existing code `refused`; `goHome` after an episode, as wildfire; the
   offer-first-run point at Start now rings.
4. **For the owner at G1 (pictures):** at rung 3 Hazbot stands over the lower left of the graph, and his arm points
   level to the right, not down at the slider.
5. Not verified: plan 014's recorded-file browser path (a third recorded file would edit the pinned
   `FLOOD_RECORDED_PROPOSALS` keys), so the model path is unit-tested only; in the browser only the time slider was
   driven (the other nine targets, refusals, fade, `taken`, R-display and the tabs' emote are unit-only).

## Amendment 2026-12-06 (family signs and triads on flood: units FS1, FT1, FT2), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "We need to activate sibling signs/triads on flood in
general; what's needed to make that happen?" and then "Let's do both now, yes -- we want these triads enabled as part of
the scaffolding; do we also have disputes tied into the engine yet? What discussion is needed there?" On the G1 review
page (`answers/G1-5`, read 2026-12-06 11:32Z): choice `other`, note "Implement siblings on flood across the board -- in
discussion separately". The G1 page was still being answered when this was written (5 of 17); the other answers are
recorded verbatim, in their own amendment, once the owner says the page is done, and nothing here acts on them. G1-5
is settled by this amendment: FS1 replaces "a small unit to offer signs".

**State found (read in code at `fa34ba6`):**
- The family loads on any page whose URL has `family=` (`apps/activity/src/main.ts:109`), flood included (P4 uses it).
- The one-sign poser `createFamilyPoser` (`features/statement-family.ts`) is used only by wildfire's `mountStatement`
  (`features/statement.ts:974`, `engine=causal`). Flood's card (`features/flood-statement.ts:244`) is built on the same
  `createStatementCard` but is given no family; `signRequest` defaults to `WILDFIRE_SIGN_WORDINGS`.
  `FLOOD_SIGN_WORDINGS` (7 approved sign wordings, SW-F-002, 007, 018, 021, 024, 025, 029) is generated and unused.
- `pose:sibling-sign` (`packages/contracts/src/claims/claim-moves.ts:391`) has `where: [CAUSAL]` (wildfire a2p3, a2p5)
  and switches `engine=causal`, `family`. S1's D7 (`engine/external/flood-situations.ts:463`) turns an R-card into
  `pose:sibling-sign` only where `signPoseable(page)`, which defaults to never.
- **Disputes are not tied into the engine.** `MOVES_NOT_BUILT` "dispute-triad" (`claim-moves.ts:1078`): nothing invokes
  a triad. The 17 flood triads (`docs/pedagogy/store/authored/triads-flood.json`, owner-reviewed 2026-12-03) and 21
  wildfire triads are read by no code but `scripts/pedagogy-triads.mjs` (the review printout). The only multi-sign
  family display is P4's two fixed resource disputes (`features/resources.ts`: risk ST-F-013 against ST-F-012 and
  ST-F-016; recurrence ST-F-037 against ST-F-038), raised at P4's own triggers, outside the situations table and the
  budget, opening no card (by design: not testable by a run).
- Triad contents: 10 triads whose three signs are all approved statements (TR-F-02, 03, 05, 06, 07, 09, 12, 14, 15,
  16); 6 opinion triads needing the "Can't test: this statement is an opinion" answer (G15; offered today on ST-F-024
  only) and an opinion proposal sign PROP-F-O1, O2 or O3 (TR-F-01, 04, 17, 08, 10; TR-F-11 uses ST-F-024); TR-F-13
  needs PROP-F-R1. All four proposals' words are owner-approved (2026-12-03) and in no statement table. Every flood
  sign's fit on the stage is "unmeasured". Four mechanism claims have no triad (`noTriad`: ST-F-034, 035, 036, 042).

### FS1: sibling signs on flood (build now)

Goal: with `signs=1` and `family=` on a flood page, every flood statement the page poses (situations table, recorded
proposal, debug handle) is posed by a sibling holding a sign, exactly as wildfire's family path poses: the sign comes up
through the dispatcher (source `rules`), picking it opens the flood card for that statement, and the answer is recorded
as today with `presenter: "sibling"`. Without `signs=1` (or without `family=`) the flood page is byte-for-byte as before.
- The poser takes the sim's statement table and sign wordings (flood: `FLOOD_STATEMENTS`, `FLOOD_SIGN_WORDINGS`);
  wildfire's calls keep their defaults and bytes.
- `pose:sibling-sign`'s row is widened to flood (`where` gains `ALL_FLOOD` or the pages `pose:flood-card` covers;
  switches gain `signs=1`), through whatever generator owns the moves table; a pinned test that must be EDITED (not
  regenerated) to pass is a bail-out. The owner's G1-5 note authorises the widening.
- `signPoseable(page)` is true on a flood page with `signs=1` and at least one sibling; the move recorded for a card
  posed through a sibling is `pose:sibling-sign`; S1's `signPair` is recorded as before.
- Nothing is posed during a run (as wildfire). A sign whose statement has no approved sign wording shows the table's
  words (`signWordsFor`, unchanged rule).
- Done when: unit tests (the poser with the flood table; the switch off gives the old bytes; the move label); one new
  browser spec `apps/activity/e2e/flood-signs.spec.ts` (a flood statement posed by a sibling, its sign picked, the card
  answered, the record's posing has `presenter: "sibling"`; pictures to `docs/completion/018-FS1-shots/`); the
  standard gates (section "Gates (every unit)") with replay sha1 `2ffbf03f03320221154b8e06492be1657bc37c1d` unchanged
  and gate C's fixture diff empty; `flood-statement`, `flood-situations`, `family` and `statement` specs pass UNEDITED.

### FT1: the triad poser (build now; no rule chooses a triad yet)

Goal: a sim-neutral way to put a triad on the stage, invoked only by the debug handle until FT2.
- A generated contracts table of triads (from `triads-flood.json` and `triads-wildfire.json`, by a second output of
  `scripts/pedagogy-triads.mjs` or a sibling generator; no JSON import under `claims/`, `engine/` or `reporting/`),
  carrying per triad its id, kind, target statement and its signs in order. A sign whose statement is not in the sim's
  statement table (a proposal) is carried as such and is not posable until FT2 answer T4.
- With `triads=1` and `family=`: `__hazbot.triads.pose(id)` enters one sibling per sign (up to the family's size;
  with fewer siblings than signs, the target and the first rivals, in order), shows all signs in one `showSigns`
  (stagger layout, each sign's approved sign wording or table words), and on a pick opens the card for the picked
  statement; the other signs come down when the card opens. Picks are recorded by the existing sign-pick path; which
  triad was shown is recorded beside the posing (prefer an existing entry's optional field; any contracts addition is
  option-gated with its schema id recorded old and new, R1's rule).
- Moves table: a `pose:triad` row replaces `MOVES_NOT_BUILT` "dispute-triad", channels `debug-handle` only.
- P4's two resource disputes are not changed (FT2 answer T6).
- Done when: unit tests (table equals the authored stores; pose with 3, 2 and 1 siblings; a proposal sign is refused;
  switch off gives the old bytes); browser spec `apps/activity/e2e/flood-triads.spec.ts` (TR-F-03 posed by the handle on
  a flood page that poses ST-F-008, three signs up, a rival picked, its card answered, the record names the triad;
  pictures to `docs/completion/018-FT1-shots/`, which also serve as the first sign-fit check); gates as FS1; FS1's spec
  and the unedited specs above pass.

### FT2: the rule that chooses a triad (waits for the owner's answers T1 to T10)

Built after the owner answers the questions below; each answer recorded verbatim here first. Recommendations are the
orchestrator's.
- **T1 When a triad comes up.** (a) In place of a card when the card's claim is a triad's target and the student is at
  P2 or P3 for it (design section 11: "the natural form of `suggest-comparison` and the rival moves"); (b) on a stall
  (no act and nothing in reach; "stall" is not yet defined); (c) at the design's route steps (effect attested, then its
  condition; two factors attested, then the interaction TR-F-03 and the whole TR-F-16). Recommended: (a) and (c) now,
  (b) once a stall is defined.
- **T2 Precedence.** When a triad, a sign pair and a plain card all fit one moment: recommended triad, then the sign
  pair (D7), then the card; each triad at most once per student, except when brought back beside a later run (I4).
- **T3 The pick.** Recommended: one pick per showing opens that statement's card (choices, evidence request and "Why?"
  as today); the other signs come down; if nothing is picked, the signs come down at the next Start.
- **T4 Opinion triads and proposals.** Recommended: add PROP-F-O1, O2, O3 and PROP-F-R1 to the flood statement table
  through `authored/` with their approved words unchanged, the opinion answer offered on the three opinion statements,
  so all 17 triads are posable. Alternative: hold the 6 opinion triads and TR-F-13.
- **T5 Page fit (B3).** Recommended: a triad may come up wherever all its statements can be posed; where a triad assumes
  an experience the student lacks, the triad is the prompt for it (the design's second option).
- **T6 P4's two disputes.** Recommended: keep them as P4 built them (claims about risk and recurrence, no card, no run),
  sharing only FT1's poser; do not put them in the situations table.
- **T7 A small family.** Recommended: three siblings for a three-sign triad; with two, target and first rival; with one,
  the single sign (FS1).
- **T8 Budget.** Recommended: a triad counts as one card against the budget, waits out the 20 s quiet interval, and is
  never raised during a run.
- **T9 Wildfire.** Recommended: the mechanism is sim-neutral; switch it on for flood now and wildfire later.
- **T10 What the pick means.** Recommended: the pick is recorded but is not a stance; the card's answer is the stance
  (siblings never ask "Why?": answer e1).

**Order:** FS1 then FT1, one Opus build agent, sequentially in the new worktree
`/Users/chaddorsey/.hazbot-worktrees/fam-signs` (branch `fam-signs` from `flood-engine` at this amendment), because
both units change `features/statement-family.ts`. Each unit has its own completion note and commits; the orchestrator
reviews and merges each into `flood-engine`. FT2 waits for T1 to T10. Nothing becomes default-on here; G1-1's answer
decides defaults.

## Amendment 2026-12-06 (resource cards: who presents them), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "Can we have the interface present resource cards, and
have Hazbot usher them in / point to them as they appear to draw attention? Signs and things directly presented by
family should be claim statements to be considered or debated. I'm envisioning the resource cards as appearing in a
different way, either on the other side of the screen or as larger modals -- what had we been planning for them so far?"

**What this changes (the orchestrator's reading, to be confirmed with the placement answer):** the family presents
only claim statements (signs, triads, P4's risk and recurrence disputes). Resource cards and the "about this model"
note are presented by the interface, and Hazbot, without words, ushers them in and points at them. This reverses P4's
rule "never Hazbot" for these two offers only (P4 read the design's "never by Hazbot as a correction" as never
Hazbot at all); "never as a correction" stands. **What was planned until now:** answer c3 "Approve the form" ("small
resource cards ... brought up by the family"); P4 built them as small openable boxes in our page's column
(`surface.thinking`), with a sibling looking at the column's centre (G1-9), text only (no picture's licence
established). **Open, for the owner:** where they appear (the other side of the simulation, or a larger modal), and
whether they count against the card budget (G1-10). Nothing is built until the placement is answered; the unit
(RC1) will be written then.

## Amendment 2026-12-06 (resource cards: placement and budget; unit RC1), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "Go with option 3, and yes, count them I believe, as long
as that won't limit what we want to do in problematic ways." Option 3, as offered: "Both: the card arrives in the
tray as a title (and a thumbnail where there is a picture), Hazbot points at it; clicking opens the larger view, closed
to return. Nothing covers the simulation unless the student asks." This also confirms the previous amendment's
reading (interface presents, Hazbot ushers wordlessly, the family presents claims only).

**Budget, and why not the card limit as it stands:** the budget allows one card per page visit (D4: `maxMoves` 2,
`maxCards` 1). The water-table card's trigger is the first gauge tab or Starting Water Level change (018-P4, its
table), commonly early in a visit before any seen-enough moment; sharing `maxCards` would let it take the visit's only
card and suppress the R-card at the first moment, the move the data argues for most (design 5). That is the
"problematic" limit the owner excluded. So, the orchestrator's reading of "count them": a resource offer that Hazbot
ushers in is an engine move (counts against `maxMoves`, waits out `quietMs`, never during a run, at most one per
visit), under its own limit `maxResources` 1, not `maxCards`; when a statement card and a resource offer are due at
once, the statement card goes first. RC1 measures what this costs (below), and the owner can change it by option.

### RC1: resource cards presented by the interface, ushered by Hazbot (build now)

- **Placement (option 3):** a tray on the side of the simulation opposite our column. A card arrives in the tray as a
  title (and a thumbnail when a picture exists; none does today, no licence established, P4); clicking it opens a
  larger view over the simulation, closed by the student to return to the tray. Never opened over the simulation by
  anything but the student. The "about this model" note lives in the tray too, openable from the start.
- **Hazbot:** when a card arrives (and when the note is relevant, P4's trigger), Hazbot points at or rings the card in
  the tray, wordless (L2's point and ring). A target for one card in the tray is added to the actions vocabulary
  (one target, or one surface id per tray card; the owner allowed vocabulary rows that comport with the goals, and
  this direction asks for it). A new ACTION TYPE is a bail-out (bail out and report — do not decide).
- **The family:** no longer looks at cards or the note. P4's two disputes (claims on signs) stay as built; the
  recurrence dispute's data card is offered through the tray like any card.
- **Scheduler:** resource offers become candidates of the flood scheduler (`engine/external/flood-scheduler.ts`) under
  the budget above, behind `resources=1` (and `situations=1` for the scheduling; without `situations=1`, P4's own
  timing stands but the interface presents and Hazbot ushers). "Never as a correction" (P4's `contradicts`) stands.
- **Words:** only through the wording table; any new interface string (for example the larger view's close label) is
  a new DRAFT row in `docs/pedagogy/store/authored/scaffold-wording-flood.json` through its generator, never approved
  wording altered.
- **Done when:** unit tests (the tray, the larger view opened only by a student click, Hazbot's point dispatched on
  arrival, the family dispatches nothing for cards or the note, the budget: a resource offer never takes `maxCards`,
  counts against `maxMoves`, a statement card first when both are due; the switch off gives the old bytes); P4's spec
  `apps/activity/e2e/flood-resources.spec.ts` updated only where P4's family behaviour is replaced (record each change
  and why) and a new spec showing arrival, Hazbot's point, the larger view and closing (pictures to
  `docs/completion/018-RC1-shots/`); standard gates with replay sha1 `2ffbf03f03320221154b8e06492be1657bc37c1d`
  unchanged and gate C's fixture diff empty. **The measure (reported, not a gate):** H2's offline replay on the product
  path with resource offers included (aggregates only, the repository's data rules), giving the number of statement
  cards delivered with and without resource offers counted, and the number of resource offers suppressed by the
  budget, so the owner can judge the limit.
- **Worktree:** `/Users/chaddorsey/.hazbot-worktrees/resource-cards`, branch `resource-cards` from `flood-engine` at
  this amendment; it runs beside FS1 and FT1 (`fam-signs`), whose files it shares only in `main.ts` and the situations
  module; the orchestrator merges.

## Owner's answers at G1, 2026-12-06 (recorded verbatim by the orchestrator, Claude Opus 5.5)

Read from the G1 review page's database (artifact slug `7a9c4b1a-4372-4a5f-9aa2-91de56e03635`, collection `answers`)
on 2026-12-06 after the owner said the page was answered; 17 of 17. `yes` means "Take the recommendation" as written in
`docs/completion/018-G1.md`, "Owner decisions open at G1".

| Item | Choice | Note (verbatim) |
|---|---|---|
| G1-1 | `other` | "Turn them all on -- we'll check the wording by testing this -- nothing goes to students anyway; we're only testing internally now" |
| G1-2 | `yes` | (none) |
| G1-3 | `yes` | (none) |
| G1-4 | `yes` | (none) |
| G1-5 | `other` | "Implement siblings on flood across the board -- in discussion separately" |
| G1-6 | `yes` | (none) |
| G1-7 | `yes` | (none) |
| G1-8 | `yes` | (none) |
| G1-9 | `yes` | (none) |
| G1-10 | `yes` | "This is in separate discussion too" |
| G1-11 | `yes` | (none) |
| G1-12 | `yes` | (none) |
| G1-13 | `yes` | (none) |
| G1-14 | `yes` | (none) |
| G1-15 | `yes` | (none) |
| G1-16 | `yes` | (none) |
| G1-17 | `yes` | (none) |

**Readings (the orchestrator's; each to be confirmed where it acts):**
- **G1-1:** every scaffold switch becomes default-on for internal testing, with draft wording visible (the note: "we'll
  check the wording by testing this"; "nothing goes to students"). So `drafts=1`'s effect is on by default too, still
  marked "[draft]". The wording page (https://claude.ai/artifact/THpmfwPgJqz6RWcEZQKRPs) is no longer a precondition
  for defaults. Done as its own unit (DF1) after FS1, FT1 and RC1 merge, so the new switches are included.
- **G1-5:** settled by the amendment "(family signs and triads on flood: units FS1, FT1, FT2)".
- **G1-9:** one target per card. RC1 adds the tray card's target; the statement card's target is added in DF1 or
  its own small unit, whichever comes first after RC1 merges.
- **G1-10:** superseded in its detail by the later conversation answer recorded in "(resource cards: placement and
  budget; unit RC1)": resource offers count as moves under their own limit, not `maxCards`.
- **G1-6, G1-13:** scheduler changes; built after RC1 merges (RC1 changes the scheduler).
- **G1-14, G1-15:** re-pin the H2 reference to `5952831609515132622ed80854351798e275e767`, then the fix unit for a run
  left open at a reload (GF1), reported against the new reference. Started now; touches the run lifecycle only.
- **G1-16:** after the units above: merge `lab-model`, run the full browser gate once, merge to `main` (owner's yes;
  no push).

## Amendment 2026-12-06 (owner's triad answers T1-T10; FT2 restated), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "Triad answers -- 1) your suggestions, yes; 2) Triads /
disputes are the family mode for statements -- they don't degrade to two or one card -- the interface presents claims
to accept otherwise; 3) yes; 4) Approve the wordings and the opinion answer -- we can move ahead with these; 5) yes;
6) sure; 7) right now, we only offer sibling signs for triad disputes -- later soon we will offer a different
single-sibling "debate me" option, but not yet; 8) yes; 9) if we're equipped, let's switch it on for both so we can
test and tweak unless there's a good reason not to; 10) yes."

**What changes:**
- **The family presents statements only as triads (disputes).** Answers 2 and 7 replace T2's "triad, then the sign pair
  (D7), then the card" with **triad, else the interface's card**, and replace T7. A triad is posed only with at least
  as many siblings as it has signs; otherwise the claim is presented on the interface's card. No single sibling sign is
  a product path: FS1's one-sign posing stays behind `signs=1` as a test switch, never default-on; D7's sign
  preference (`signs: "preferred"`) stays inert. A single-sibling "debate me" move is future work, not planned here.
  Instruction sent to the FS1/FT1 agent on 2026-12-06 before its report.
- **P4's recurrence dispute** (two signs, ST-F-037 against ST-F-038, answer d5 "siblings hold the two readings") is
  kept as built (answer 6, "sure"); it is a dispute by design, not a degraded triad.
- **Answer 4:** PROP-F-O1, O2, O3 and PROP-F-R1 enter the flood statement table through `authored/` with their approved
  words unchanged; the opinion answer ("Can't test: this statement is an opinion") is offered on the three opinion
  statements. All 17 flood triads become posable. Done in FT2.
- **Answer 9 (both sims):** the poser is sim-neutral (FT1 makes the debug handle work on wildfire). A rule on wildfire
  needs its own trigger: wildfire has no situations table (its engine is `engine=causal`, the statement row policy).
  FT1's note states what that needs; FT2 builds flood's rule and, if FT1 shows wildfire is equipped, a wildfire rule
  behind the same switch; otherwise FT2 reports what is missing.
- **Open (asked of the owner 2026-12-06):** wildfire with `family=` already poses every statement on a single sibling
  sign (plan 007 T6). Whether answer 7 retires that too.

### FT2 (restated; after FT1 and RC1 merge, since both change files it needs)

- The rule (T1 (a) and (c)): a triad replaces the R-card when the card's claim is a triad's target and the student is
  at P2 or P3 for it; and at the route steps (an effect attested, then a triad on its condition; two factor claims
  attested, then TR-F-03 and TR-F-16). Stall (T1 (b)) waits for a definition.
- Precedence: triad, else the interface's card; each triad once per student, except brought back beside a later run
  (I4). Pick: one per showing opens that statement's card; the other signs come down; with no pick, the signs come
  down at the next Start (T3). Pages: wherever all its statements can be posed (T5). Budget: one card, quiet interval,
  never during a run (T8). The pick is recorded but is not a stance (T10). Siblings never ask "Why?" (e1).
- Store: the four proposals into the statement table, and the opinion answer on the opinion statements (answer 4).
- Switch `triads=1` (default-on comes with DF1, G1-1). Done when: unit tests per rule; a browser spec where a triad
  comes up from the rule on a flood page and its pick opens a card; H2's product path rerun with triads on (aggregates:
  triads raised, cards replaced), reported, not a gate; standard gates.

## Amendment 2026-12-06 (wildfire single signs retired; family on by default; recurrence questioned), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "yes retire it, and yes family on by default -- I don't
understand the recurrence, though: what's that? I think we shouldn't have it. And all on means family by default, yes."
"It" is wildfire's single-sign posing (plan 007 T6: with `family=`, every engine statement posed by one sibling on a
sign), asked in the previous amendment's "Open" item.

- **Wildfire single signs retired.** With the family on a wildfire page, statements are presented on the interface's
  card unless a triad is posed. Done in FT2 together with the wildfire triad rule (or, if FT1 shows wildfire is not
  equipped for a rule, the card alone), with the specs that assert a sibling's single sign (`statement` family cases,
  family specs) changed in the open: each changed assertion listed in FT2's note with this ruling as its reason.
- **Family on by default, both sims** (G1-1 "all on" includes `family=`). Done in DF1.
- **Recurrence: the owner's earlier answers were c7 "Keep as recommended" and d5 "Split, as recommended" (2026-12-05).**
  The owner now says "I think we shouldn't have it", after asking what it is. The orchestrator explained it on
  2026-12-06 and asked to confirm removal before anything changes (P4's `recurrence-claims` dispute and `recurrence`
  card behind `resources=1`; ST-F-037, 038, 039, 041 stay in the store unposed either way). Recorded here when
  answered.

## Amendment 2026-12-06 (GF1 review), by the orchestrator (Claude Opus 5.5)

GF1 (`docs/completion/018-GF1.md`) accepted and merged into `flood-engine` (`842e18f`). Checked by the orchestrator:
the diff (14 files); `run-lifecycle.ts`'s `observeSession` now returns `reset()` (a load abandons an open run, as
Restart does) and `record.ts` appends an `abandoned` entry after the load's `session` entry; the affected suites rerun
in the worktree (`run-open-at-reload.test.ts`, `flood-ladder.test.ts`, `src/claims`, `src/sims/flooding-model`): 52
files, 843 passed, 4 skipped.
- **Ruling on departure 1:** the two `flood-ladder.test.ts` cases changed their setup only (a fixture Start now arrives
  after the load, `startAfterLoad`); no expected value changed. Accepted: the old setup encoded the defect (a run
  stored before a load counted as still open).
- **H2:** reference re-pinned to `59528316…` (G1-14). After GF1 the product run is `49b21b124590002e4793c5cac5ae95dcadf5c4a8`
  (first differing cell E2.1 run-cut "a condition met" fires 1,413 → 1,411; seen-enough fires 2,884 → 3,069;
  revisits delivered 286 → 314; all moves 1,739 → 1,732), because 455 runs open at a load no longer swallow a later
  Start (runs started 3,348 → 3,735; completed 933 unchanged). Re-pinning to `49b21b12…` is the owner's call (asked
  2026-12-06).
- **Found, not caused by GF1:** the harness-only (hindsight) run has moved off H1's `e675bb9a…` since X1's fix
  (`9eb4d9c6…` at `529f4ec`; `f57baece…` after GF1), because the harness takes claim states from the product's readers.
  X1's note did not report it. Recorded; it is a comparison column, not a pinned value.

## Amendment 2026-12-06 (RC1 review), by the orchestrator (Claude Opus 5.5)

RC1 (`docs/completion/018-RC1.md`) accepted and merged into `flood-engine` after GF1. Checked by the orchestrator on
the merged tree: contracts vitest 53 passed; activity tsc exit 0; activity vitest (`--maxWorkers=3`) 186 files, 3199
passed, 6 skipped (3156 + GF1's 9 + RC1's 34); pictures 2 and 3 of `docs/completion/018-RC1-shots/` viewed.
- **Pinned edit accepted:** `SURFACE_IDS` gains `tray-card` (`packages/contracts/src/contracts.test.ts`'s whole-list
  assertion edited, as unit E4 did for `thinking`), with the two generated lists regenerated. Authorised by the owner's
  direction (Hazbot points at resource cards) and G1-9 (a target per card).
- **No close label:** the larger view closes by its title, Escape or a click outside; no new wording row.
- **Seen in the pictures, for the owner:** Hazbot points from its home at the lower left, so its arm reads as pointing
  into the simulation, not at the tray (a walk to the tray is not built); no ring (`pulse` takes only a simulation
  anchor). The larger view is a dialog about 560 px wide over the simulation, not a large modal.
- **The measure (`docs/analysis/flood-data/RC1-resources-measure.md`, aggregates, 306 records, 3,400 visits, on the
  pre-GF1 product path):** statement cards delivered 848 without resource offers, 767 with (-81, 9.6%; revisits 286 →
  264, cards 178 → 154, suggestions 384 → 349), every loss to the two-move limit; display points 237 → 200; resource
  offers 2,641 candidates, 1,071 delivered. This is the kind of limit the owner excluded ("as long as that won't limit
  what we want to do in problematic ways"); asked of the owner 2026-12-06, with the orchestrator's recommendation that
  resource offers not count against `maxMoves` (keep their own limit, the quiet interval and never during a run).
- **Note for later briefs:** there is no `CLAUDE.md` in this repository (both GF1 and RC1 found none); the standing
  rules are this plan's sections "Standing rules (carried)", "Boundaries" and "Bail-outs".

## Amendment 2026-12-06 (FS1 and FT1 review), by the orchestrator (Claude Opus 5.5)

FS1 (`docs/completion/018-FS1.md`) and FT1 (`docs/completion/018-FT1.md`) accepted and merged into `flood-engine`
(`584a0bc`, after RC1; two conflicts in `features/engine.ts` and `engine/external/flood-situations-source.ts`, both
additive, resolved keeping both sides). Gates rerun by the orchestrator on the merged tree: tsc exit 0 in all five;
vitest contracts 53, sim-host 167, stage 341, reporting 148; activity 188 files, 3225 passed, 6 skipped (3156 + GF1 9 +
RC1 34 + FS1 15 + FT1 11); test:scripts 251, 249 pass, 0 fail, 2 skipped; check-no-notify ok; pedagogy-check 21;
pedagogy-surface --check 0; gate C fixture diff empty; replay sha1 `2ffbf03f03320221154b8e06492be1657bc37c1d`.
Picture `018-FT1-shots/01-flood-three-signs.png` viewed: three signs readable, not overlapping.
- **The owner's rulings applied:** FS1's one-sign posing is behind `signs=1` only (a test switch, never default-on);
  a triad poses only with as many siblings as signs, else refuses `family-too-small`; proposal signs refused
  (`proposal-sign`) until FT2; the handle works on wildfire (`engine=causal`).
- **Departures accepted:** `pose:triad` sits beside `MOVES_NOT_BUILT`'s "dispute-triad" rather than replacing it
  (replacing changes four schemas' enums, 19 reach fixtures and a pinned menu test; cleanup deferred to FT2 with the
  re-pins listed); the triad is recorded in the existing `support.decisionKey` as `"<triad>:<showSigns seq>"`.
- **Limit found, for FT2 and the owner:** each sign must open a card, so each sign's statement must be poseable on the
  page. With the statement tables' pages as they are, only four flood triads share a page (TR-F-02 a1p7, TR-F-03 a2p1,
  TR-F-05 a5p2, TR-F-06 a2p6); seven share none. On wildfire only TR-W-04 is on a page with a card. Asked of the owner
  2026-12-06, with the orchestrator's recommendation: a triad may come up on any page where its TARGET statement can be
  posed, and its rival signs' cards may open there too (a triad-scoped exception to the statements' page lists, not a
  change to them).

## Amendment 2026-12-06 (owner's answers on triad pages, budget, re-pin, recurrence, tray polish; units FT2, RC2), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "Go with your recommendation on the FT2 limit; 1) Yes;
2) Yes; 3) Yes; 4) Yes; 5) Yes." The questions, as asked: (1) a triad may come up on any page where its target
statement can be posed, its rival signs' cards opening there too (a triad-scoped exception, the statements' page lists
unchanged); (2) resource offers stop counting against `maxMoves` (keeping `maxResources` 1, the quiet interval, never
during a run); (3) re-pin the H2 reference to `49b21b124590002e4793c5cac5ae95dcadf5c4a8` (the product run after GF1);
(4) remove recurrence: P4's `recurrence-claims` dispute and the `recurrence` (Elkader) card; ST-F-037, 038, 039, 041
stay in the store, unposed; (5) Hazbot walks to the tray when it ushers a card, and the larger view is made larger.

**Re-pin (3):** done by the orchestrator after reproducing `49b21b12…` on the merged tree (recorded in
`docs/analysis/flood-data/E3-regression.md`, "Re-pin (owner, 2026-12-06, after GF1)").

### FT2 (final scope; build now, worktree `/Users/chaddorsey/.hazbot-worktrees/ft2`, branch `ft2`)

As "FT2 (restated)" in the amendment "(owner's triad answers T1-T10; FT2 restated)", plus:
- **Page rule (answer 1):** a triad may come up wherever its target statement can be posed; a pick of a rival sign
  opens that rival's card on that page even when the rival's own `pages` exclude it (only through a triad). The
  statement tables' pages are not changed.
- **Proposals and the opinion answer (T4):** PROP-F-O1, O2, O3 and PROP-F-R1 into the flood statement table through
  `authored/` and the generators, words unchanged; the opinion answer on the three opinion statements.
- **Wildfire:** single-sign posing retired (amendment "(wildfire single signs retired ...)"): with the family on a
  wildfire page, statements go on the interface's card unless a triad is posed; a wildfire rule choosing triads in
  `engine/policy/causal.ts` as FT1's note describes, behind `triads=1`; specs asserting the single sign changed in the
  open, each listed with this ruling as the reason.
- **Cleanup:** `MOVES_NOT_BUILT` "dispute-triad" removed and `pose:triad` in MOVES with the `rule` channel; the
  schema enums, reach fixtures and the pinned menu test re-pinned, each listed with old and new values.
- Done when: as restated, with H2's product path (triads on) reported against `49b21b12…`.

### RC2 (build now, worktree `/Users/chaddorsey/.hazbot-worktrees/rc2`, branch `rc2`)

- **Budget (answer 2):** resource offers do not count against `maxMoves`; `maxResources` 1 per visit, `quietMs`, never
  during a run, a statement card first when both are due. The RC1 measure rerun (`HAZBOT_E2_RESOURCES=1`) shows the
  statement cards delivered equal to the run without resource offers (on the `49b21b12…` reference).
- **Recurrence removed (answer 4):** the `recurrence-claims` dispute and the `recurrence` card leave `FLOOD_RESOURCES`
  (kept in `NOT_BUILT` with the owner's ruling as the reason); their W5 and W13 rows stay in the wording store,
  unused. The "about this model" note is unchanged.
- **Tray polish (answer 5):** Hazbot walks to stand beside the tray (the existing walk action, as L2's rung 3 walks)
  before pointing at the arrived card, and returns home after; the larger view is a large modal (at least 70% of the
  viewport's width and height at 1440×900, its picture or text scaled to fill), still opened only by the student.
- Done when: unit tests; `flood-resources-tray.spec.ts` and `flood-resources.spec.ts` updated in the open; pictures in
  `docs/completion/018-RC2-shots/`; standard gates.

**Then:** G1-6 and G1-13 (scheduler), after FT2 and RC2 merge; then DF1 (defaults on, family included, draft words
visible); then G1-16.

## Amendment 2026-12-06 (RC2 rulings: standing spot; once per student), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "lower the standing spot." (Hazbot beside the tray
covered the "Gauge 3" tab and the About link, `018-RC2-shots/2-hazbot-beside-tray-points.png`.) And "yes to once per
student and then remain in the tray": each resource card arrives, ushered by Hazbot, once per student (not once per
page visit, P4's rule); afterwards it stays in the tray, openable on every page where the tray shows, with no usher;
Hazbot points out the "about this model" note once per student. Also from the orchestrator's review (not the owner's):
the large modal's text set at a reading size (title about 32 px, body 22-24 px), not scaled to fill. All three sent to
the RC2 agent before merge, with a rerun of the measure giving the per-student distribution of deliveries.

**Why it was asked:** under the per-visit rule, 1,259 resource deliveries over 306 students and 3,400 visits (water
table 806, levees 334, the note 119; `docs/analysis/flood-data/RC2-resources-measure.md`); a student opening a gauge
tab on five pages got the water-table card five times.

## Amendment 2026-12-06 (RC2 review), by the orchestrator (Claude Opus 5.5)

RC2 (`docs/completion/018-RC2.md`) accepted and merged into `flood-engine`. Checked by the orchestrator on the merged
tree: activity tsc exit 0, vitest 188 files, 3247 passed, 6 skipped; contracts, test:scripts, pedagogy checks, gate C
and replay as recorded in the merge's gate run; pictures `2-hazbot-beside-tray-points.png` and `3-large-modal.png`
viewed (after the lower spot: Hazbot clear of the tabs and Share/About, its arm level with the tray just below the
card, covering the cross-section's right edge for up to 10 s; modal 80% × 80%, title 32 px, body 23 px).
- **Measure (`docs/analysis/flood-data/RC2-resources-measure.md`, 306 students):** statement moves byte-identical to the
  reference `49b21b12…` (864 statement cards). Resource deliveries per student, once per student: mean 1.94, median 2,
  maximum 3 (the flood-diamond card is never due in the harness); 0: 67 (21.9%), 1: 31, 2: 62, 3: 146 (47.7%). Per
  visit (the old rule) mean 4.11, maximum 13. Deliveries: water table 217, levees 200, the note 176 (593 in all).
- **Accepted departures:** RC1's rule kept as option `resourcesUseMoves` (default false); Hazbot goes home at the
  student's tray click, next act, or 10 s; "once per student" is read from Hazbot's ushers in the record (no new entry
  kind), which can re-usher if a look was rejected or the page has no gate (noted, not fixed); two P4 tests read a
  test-local copy of the removed recurrence rows (assertions unchanged); `main.ts`'s comment about recurrence is stale
  (fixed in DF1).

## Amendment 2026-12-06 (FT2 review), by the orchestrator (Claude Opus 5.5)

FT2 (`docs/completion/018-FT2.md`) accepted and merged into `flood-engine` (`cf1af5c`, after RC2; two conflicts, a
comment in `flood-scheduler.ts` and the output-directory line of `e2-offline.test.ts`, resolved keeping both).
The agent stalled once (no progress for 600 s) after three commits and was resumed from the worktree's state.
Gates rerun by the orchestrator on the merged tree: tsc exit 0 in all five; vitest 53 / 167 / 341 / 148; activity 190
files, 3273 passed, 6 skipped (RC2's 3247 + FT2's 26); test:scripts 249 pass, 0 fail; check-no-notify ok;
pedagogy-check 21; pedagogy-surface 0; gate C clean (FT2's 19 reach fixtures already committed); replay sha1
`2ffbf03f…`; H2 product path with every switch off reproduces the reference `49b21b12…` (orch-root). Picture
`018-FT2-shots/01-flood-rule-three-signs.png` viewed (TR-F-01 from the rule, PROP-F-O1 on a sign).
- **Re-pins accepted (FT2's cleanup scope):** four snapshot schemas (wildfire external `eacb8269…` → `1f5a21a5…`, flood
  facts `e1e16651…` → `4930049f…`, tiers `4c98852a…` → `e4a3b3a1…`, claim-tiers `a66afffe…` → `40185c21…`), from
  removing "dispute-triad" from the not-built enum; 19 reach fixtures; `menu.test.ts` 4 assertions; the `idea`
  pattern admits `PROP-*`. Proposals live in `FLOOD_PROPOSAL_STATEMENTS`, not `FLOOD_STATEMENTS` (departure 1).
- **The finding (asked of the owner 2026-12-06):** with triads on, over 306 students and 3,400 visits, 357 triads are
  raised (354 in place of a card) but only 29 delivered: 129 lose the visit's one card to another claim's card
  delivered at a pause past the peak (a triad waits for the run to close, FT2's reading of T8), 118 are held because
  the student left with a run open, 69 hit the two-move limit, 12 had no quiet moment. Cards plus triads delivered:
  181 against the reference's 188 cards. The orchestrator recommends that a triad may come at a pause past the peak,
  as a card may (G1-6, D8 strict), reading T8's "during a run" as while running; and that a triad ranks ahead of a
  card for the visit's one card slot when both are due.
- **Not verified (FT2's note):** a route-step triad in a browser; `triads=1` with `resources=1` on one page; a small
  flood family in a browser; the reporting lenses on a triad's support; whether a real student's click on a storm menu
  option after a Restart works on a1p7 (the spec had to use Playwright's click).

## Amendment 2026-12-06 (triad timing; unit SC1: triad timing, G1-6, G1-13), by the orchestrator (Claude Opus 5.5)

**The owner's words, verbatim (conversation of 2026-12-06):** "yes, make both changes". The changes, as asked: (1) a
triad may come at a pause past the peak, as a card may (G1-6, D8 strict), reading T8's "never during a run" as never
while the run is playing; (2) a triad goes ahead of a plain card when both are due for the visit's one card slot.

### SC1 (build now; worktree `/Users/chaddorsey/.hazbot-worktrees/sc1`, branch `sc1`)

Three scheduler changes, each its own commit and each measured on H2's product path against `49b21b12…`
(aggregates; switches as each needs):
1. **Triad timing (the owner's two changes above).** R-triad is due at a pause past the peak exactly as an R-card is
   (D8 `pausedPastPeak`); the poser's refusal of an open run is relaxed for a paused-past-peak run only; when an
   R-triad and an R-card are both pending and due for the visit's one card, the triad goes first. Measure with
   `HAZBOT_E2_TRIADS=1`: triads raised and delivered, cards plus triads delivered, against FT2's 29 of 357 and 181.
2. **G1-6 (owner: yes):** with `situations=1`, D8's strict reading (a run paused past the peak) lifts plan 007
   amendment 11's refusal of any card before the first completed run; without `situations=1` amendment 11 stands.
   The specs that pass `opening=beside` to get past amendment 11 keep it (unedited).
3. **G1-13 (owner: yes):** a recorded or model proposer's proposal arriving inside the 20 s quiet interval is held
   until the interval ends (as the scheduler's own situations wait), not refused and lost; still subject to the
   budget and the run rules when it is released.
Done when: unit tests per change (each failing before it); the standard gates; `ft2-triads`, `flood-triads`,
`flood-situations`, `flood-chooser`, `m-flood-scaffold` pass (edited only where a change is the reason, listed); the
three measures in `docs/completion/018-SC1.md`. With every switch off, H2's product run stays `49b21b12…` (G1-6 and
G1-13 act only with `situations=1` or a recorded or model proposer, neither of which H2's default run uses; if it
moves, report why and do not re-pin).

**Then:** DF1 (defaults on, family included, draft words visible), then G1-16.

## Amendment 2026-12-06 (SC1 review), by the orchestrator (Claude Opus 5.5)

SC1 (`docs/completion/018-SC1.md`) accepted and merged into `flood-engine` (`f36d7da`, no conflicts). Gates rerun by
the orchestrator on the merged tree: tsc exit 0 in all five; vitest 53 / 167 / 341 / 148; activity 3303 passed, 6
skipped (FT2's 3273 + 30); gate C clean; test:scripts 249 pass, 0 fail; pedagogy-check 21; pedagogy-surface 0;
check-no-notify ok; replay sha1 `2ffbf03f…`; H2 product path with every switch off `49b21b12…` (orch-root).
- **Triad timing measured (`HAZBOT_E2_TRIADS=1`, 306 records):** triads delivered 29 → 116; R-card delivered 152 → 72;
  cards plus triads 181 → 188 (the reference's 188 cards); all moves 1,732 (reference 1,732). Lost to "one card
  already" 129 → 94; held at a leave 118 → 35. FT2's timing kept as option `triadWaitsForClose` (default false).
- **G1-6 sized (opt-in tally `HAZBOT_E2_FIRSTRUN=1`, counts only):** of 864 cards delivered (no triads), 88 come before
  any completed run while a run is paused past the peak (now posed with `situations=1`); 63 come with no run open
  (amendment 11 still refuses them).
- **Departures accepted:** (1) G1-13's hold is also wired on wildfire's recorded proposer (`model=recorded:`): G1-13
  names "a recorded or model proposer" and the owner said yes; it acts only under `model=recorded:`. (2)
  `flood-situations-chooser.test.ts`'s amendment-11 case changed its expected values (old: no support, two
  `action-rejected`; new: ST-F-042's support, one `action-rejected`), the exact reversal G1-6 asks for; the old values
  kept in a comment. (3) FT2's three T8 budget tests run under `triadWaitsForClose: true`, no expected value changed.
- **Not verified in a browser:** a triad delivered at a pause past the peak; a card before any completed run without
  `opening=`; a held proposal released. `claims-demo` and `inspector` queued by the orchestrator after the merge.

## Amendment 2026-12-06 (unit DF1: defaults on), by the orchestrator (Claude Opus 5.5)

Carries out G1-1 ("Turn them all on -- we'll check the wording by testing this -- nothing goes to students anyway;
we're only testing internally now") with the later rulings: "all on means family by default, yes" (both sims), single
signs retired (`signs=1` stays a test switch, OFF), recurrence removed, triads on both sims ("let's switch it on for
both so we can test and tweak").

### DF1 (build now; worktree `/Users/chaddorsey/.hazbot-worktrees/df1`, branch `df1`)

- **One defaults profile**, a single table in code (for example `apps/activity/src/defaults.ts`), merged into the page's
  URL parameters at boot (`main.ts`) BEFORE any feature reads them: a parameter the URL gives wins; a parameter the URL
  omits takes the profile's value. Every feature then reads the merged parameters (no feature reads
  `window.location.search` directly any more; each such read is listed). The parse functions are unchanged, so unit
  tests keep their explicit search strings.
- **The profile (on):** flood: `claims=1 statements=1 facts=1 tiers=1 situations=1 ask=1 revisit=1 glosses=1
  resources=1 flood-ladder=1 triads=1 drafts=1` and `open=1`; both sims: `family=` (the default family, `family=1`);
  wildfire: `engine=causal` and `triads=1` (the orchestrator's reading: wildfire's triads and statement card need
  `engine=causal`; the owner can say no). OFF: `signs=1`, `model=`, `script=`, `opening=` (unchanged behaviour).
- **Turning it off:** `defaults=off` in the URL gives exactly today's page (no profile). A build-time setting (a Vite
  env value) picks the profile when the URL says nothing: ON for the dev server and any build, OFF in the Playwright
  configuration, so the existing 77 specs run unedited against today's behaviour. A new spec passes `defaults=on`.
- Done when: unit tests (merge precedence; `defaults=off` byte-identical parameters; every listed switch reads the
  merged value); the standard gates; the full browser suite passes UNEDITED with the profile OFF (one queued pass of
  every spec; this is also G1-16's browser gate before merging); a new spec `apps/activity/e2e/defaults-on.spec.ts`
  boots a flood page (a2p1) and a wildfire page (a2p5) with the profile ON and no other parameter, checks that the
  family is present, the tray and the column render, no page error and no `action-rejected` at boot, and takes
  pictures to `docs/completion/018-DF1-shots/`; a list of every switch with its default in `docs/completion/018-DF1.md`.

## Amendment 2026-12-06 (DF1 review), by the orchestrator (Claude Opus 5.5)

DF1 (`docs/completion/018-DF1.md`, branch `df1` at `cc403b1`) accepted and merged into `flood-engine` (`3147cd6`, no
conflicts). Gates rerun by the orchestrator on the merged tree: tsc exit 0 in all five; vitest 53 / 167 / 341 / 148;
activity 3319 passed, 6 skipped (SC1's 3303 + 16 in `defaults.test.ts`); gate C fixture diff empty; test:scripts 249
pass, 0 fail; pedagogy-check 21; pedagogy-surface 0; check-no-notify ok; replay sha1 `2ffbf03f…`; H2 `49b21b12…`
(orch-root). Neither the replay runner nor H2 imports `main.ts` or `defaults.ts`.
- **Browser (G1-16's gate):** every spec, profile OFF, unedited, on `ed2cbd0`: 76 of 76 passed, in two queued runs
  (`/tmp/hazbot-e2e/e2e-df1-full-summary.txt`, 37 specs, before the owner's pause; `e2e-df1-rest-summary.txt`, 39
  specs, after). `defaults-on.spec.ts`: 3 of 3 (flood a2p1 and wildfire a2p5 with only `defaults=on`; a URL family
  wins over the profile's). Not one single run of all specs: the pause split it in two, on the same commit.
- **Read by the orchestrator:** no feature reads `window.location.search` after the merge in `main.ts` (the remaining
  reads: `defaults.ts`'s fallback before the merge is set, `page-change.ts` writing `page=`); the profile is keyed by
  simulation as the DF1 section lists it (wildfire gets no `claims=` or `drafts=`, as specified); Playwright and the
  warm server set `VITE_HAZBOT_DEFAULTS=off`. Pictures `018-DF1-shots/` viewed: flood shows the free-text column and
  the tray's "About this model [draft]"; wildfire shows the statement column and saved runs. Neither picture shows the
  family (it appears when it speaks; the spec asserts it is mounted once).
- **Departures accepted:** (1) queue port 5207 (5197 held by another worktree's server, left alone); (2) 76 specs,
  not 77 (one file is `design-shots.skip.ts`); (3) the profile keyed by simulation (a flat list would give flood
  `engine=causal`, which flood refuses); (4) `tools/e2e/warm-server.sh` changed so `WARM=1` keeps the profile off.
- **Caution, recorded:** `HAZBOT_REUSE_SERVER=1` pointed at a dev server started without `VITE_HAZBOT_DEFAULTS=off`
  runs every spec with the profile ON.
- **Not verified:** a `vite build` served; every switch driven together with the profile on (boot only); console
  errors collected by the new spec are not asserted. G1-9 (one surface id per card) is not part of DF1.
- **Still open with the owner:** whether wildfire's `engine=causal` belongs in the defaults (DF1 includes it).

## Amendment 2026-12-06 (owner: wildfire engine=causal in the defaults), by the orchestrator (Claude Opus 5.5)

The owner, asked whether wildfire's `engine=causal` belongs in the defaults profile (DF1 includes it): "the causal is
okay." Closed: `DEFAULTS_PROFILE["wildfire-model"]` keeps `engine=causal`.

## Amendment 2026-12-06 (owner: saved runs and replay on flood), by the orchestrator (Claude Opus 5.5)

While demoing the merged tree, the owner: "I expected to be able to see the runs I had made and reload them for
examination. Should I be able to? Where? Or is that not available?" Saved runs, the shelf and the replay viewer
(plan 005, V2 and V8) are mounted only with the engine (`engine=causal`, wildfire); flood never mounts them. Told so,
the owner: "Check that -- we definitely want it." Feasibility check first (orchestrator); a build unit follows,
with its scope put to the owner.

### Feasibility of saved runs and replay on flood (orchestrator, read from `upstream/flooding-model` at `ceaccef`)

- **A flood run is reproducible from its inputs.** `src/models` has no `Math.random`; each tick advances
  `time += config.timeStep` a fixed `speedMult` times (`simulation.ts` `tick()`), so wall-clock time sets only the
  speed, not the result (unlike wildfire, whose patch 0005 had to record tick lengths and seeds). The CPU engine is the
  default (`config.ts`, `useGPU: false`). Rain, storm length and starting water level are disabled while a run is
  started (`components/bottom-bar.tsx`), so a run's inputs are its settings at Start, the time period (map), any levees
  (`leveesCount`, `maxLevees`), and the state it started from (fresh after Restart, or a resumed run).
- **The model already keeps snapshots of the current run.** `snapshots-manager.ts` stores `simulation.snapshot()`
  every 6 model hours and `restoreSnapshot(day)` backs the sim's own Time (days) slider: the student can scrub the
  latest run, but earlier runs are dropped at Restart and nothing survives a reload.
- **What is missing:** flood has only patch 0001 (camera). Wildfire's saved-runs and replay (`saved-runs.ts`,
  `replay.ts`) need the bridge's `run` hook and replayer (wildfire patch 0005) and read `wildfireRunData`; they mount
  only with the engine. Flood needs a small patch exposing its run record (settings, period, levees, start state) and a
  replay entry point that recomputes a run in the second frame, plus a flood mount of the shelf and viewer.
- Plan 016 L6 ("held items": non-reproducible flood moments, a picture and the settings) is superseded for flood by
  this finding, if the owner approves real replay.

The owner, on reading that flood needs its own patch and mount: "If we can lean on common architecture or a common
engine in some way that would be great, as we want this across different models including the lab model in flood."

### Unit RR1: saved runs and replay on one common architecture; flood first (build now)

Worktree `/Users/chaddorsey/.hazbot-worktrees/rr1`, branch `rr1`, from `flood-engine`.

- **Why common:** the owner wants saved runs and replay "across different models including the lab model in flood".
  Already generic: the bridge's `Replayer` (`packages/sim-host/src/bridge/index.ts`: `load`, `advanceTo`,
  `modelState`, `read`), the `saved` / `unsaved` / `replay` entries (contracts), the content store
  (`evidence/content.ts`), the digest (`evidence/digest.ts`), `createReplayFrame` (`sim-frame.ts`). Wildfire-bound:
  `features/saved-runs.ts` and `features/replay.ts` import `packRun`, `replayQuery`, `unpackRun`
  (`@hazbot/sim-host/sims/wildfire-model`) and `wildfireRunData` / `deriveRuns`; and `main.ts` mounts them only under
  the engine.
- **Build:** (1) one per-simulation member, declared by the adapter as the camera and graph reader are (for example
  `runRecord`: pack, unpack, the replay frame's query, run data for the shelf's cards), checked by `bridgeParts`;
  wildfire's member wraps today's functions unchanged. (2) `saved-runs.ts` and `replay.ts` read only that member.
  (3) mount the shelf on any page whose simulation declares the member, not only under the engine; flood's shelf in our
  column below the thinking box as on wildfire (picture for the owner). (4) flood: a patch
  `patches/flooding-model/0002-run-record-and-replay.patch` exposing `window.hazbotRun` and `window.hazbotReplay` as
  wildfire's 0005 does, recording what a flood run depends on (settings at Start, time period, levees, the state it
  started from) and replaying by recomputation (the model is deterministic: see the feasibility section above); the
  flood adapter's member.
- **The lab model is not built here**; its random rain is unseeded (`docs/sims/lab/INVENTORY.md`, section 5: drops "at
  random x"), so it needs a seeding patch like wildfire's 0004 before replay; the member is designed so plan 016 can
  add it. Plan 016 L6 builds on this member.
- **Done when:** wildfire's `saved-runs`, `replay`, `replay-exact`, `saved-probe` specs and the saved-runs and replay
  unit tests pass UNEDITED; a new spec `flood-saved-runs.spec.ts` (with the defaults profile ON via `defaults=on`):
  run a flood scenario, save it, Restart, run a different one, open Replay on the first, reach its last tick with the
  digest equal (`replay` checked entry exact), pictures to `docs/completion/018-RR1-shots/`; the standard gates; replay
  sha1 `2ffbf03f…` and H2 `49b21b12…` unchanged, or bail out and report.
- **Bail-outs:** the flood model does not reproduce a run exactly (report the first differing tick); a change to an
  approved wording; any network use (the flood mirror with `node_modules` is at
  `/Users/chaddorsey/Dropbox/dev/hazbot/upstream/flooding-model`; clone it locally, never fetch).

## Amendment 2026-12-06 (owner: wildfire claims on by default; affordances mirrored across simulations)

Told that wildfire's claim table (`claims=1`) is not in the DF1 profile, the owner: "yes, turn wildfire claims on by
default -- and we want to mirror the affordances across all of the simulations, again by leveraging a common framework
as much as possible."
- **Unit DF2 (build now, orchestrator):** `DEFAULTS_PROFILE["wildfire-model"]` gains `claims=1`; branch `df2`.
- **Mirroring affordances:** a plan of its own (plan 019, draft, for the owner), starting from an inventory of every
  feature's coupling to one simulation (flood-only: situations and scheduler, facts and tiers, ask, revisit, glosses,
  resource tray, wordless ladder, open page; wildfire-only: the thinking box's sentence frames, saved runs and replay
  until RR1) and a common framework for each, as RR1 does for saved runs. The open page question (asked of the owner
  2026-12-06: what Hazbot, the family and statements do on flood's open page; recommended: the curriculum pages'
  statements for the map in view) folds into it.

The owner, on the plan 019 inventory naming wildfire's sentence frames as wildfire-only: "Yes -- we'll want sentence
starters in flood too, good point. And you'll likely need to inventory wildfire for resources the way we did flood."
Both go into plan 019: sentence starters on flood (and every simulation), and a wildfire resource inventory made as
flood's was.

The owner, on plan 019's direction: "Common framework as much as we can, so we can later pull another
simulation/curriculum in, create a generalized API to run things, etc. Suggest things for me to approve when needed,
but make your best guesses as well." Plan 019 therefore designs for an N-th simulation and curriculum (a generalized
API for adding one), and carries the orchestrator's best guess beside every owner decision, so work can proceed on the
guess where the decision is not one only the owner can make (approved wording and student-facing content stay the
owner's).

## Amendment 2026-12-06 (owner: plan 019 answered; flood's saved-runs shelf placement)

Plan 019 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`, branch `plan019`) answered, the
owner: "yes on your recommendation for plan 019 questions" (recorded in plan 019, section 6a). On RR1's shelf, put to
the owner as "a 124-pixel strip squeezed between Hazbot and the simulation ... My suggestion is to put it under 'What
I think' in the left column, which has empty space", the owner: "Shelf should go where you suggest." Unit RR1b moves
flood's shelf under the thinking region in our column (picture to `docs/completion/018-RR1-shots/`).

## Amendment 2026-12-06 (owner: flood's module pictures for internal testing; the held flood cards built)

After the wildfire pictures (plan 019, `docs/completion/019-R1.md` on branch `r0`), the owner: "Are we doing the same
for floods?" Told that flood's cards are text only and that W5-impacts, W9-hazard, W9-impact, W9-risk and W5-warming
were not built for want of pictures (`docs/completion/018-P4.md`, "Not built"), and recommended the same download,
pictures on the existing cards, and building the held cards, the owner: "yes"; asked whether to build flood's warming
card or leave it out, the owner: "build it".
- **Downloaded by the orchestrator, 2026-12-06:** the 12 content items the flood wording rows cite, from the module's
  S3 folder `https://has-production.s3.amazonaws.com/resources/geohazard-flood/<file>` (only `flood-diamond.png`'s URL
  is written in `docs/pedagogy/flooding-model/PAGES.md`; the others follow its folder). 11 of 12 HTTP 200;
  `CI-a5p1-22373` (`d41f25015441468794a22fc8de0e1a16-Global_Air_Temp_Anomaly.png`) answered 403 and is not held.
  Into `/Users/chaddorsey/hazbot-data/flood-media/` with `manifest.tsv`; outside the repository, never committed
  (licences not established, except `CI-a2p5-22294`, established); internal testing only, marked so in code.
- **To build** (with plan 019's R2, on one common resource-picture mechanism for both simulations, after plan 019's
  A7 puts resources on the curriculum member): pictures on the existing flood cards; W5-impacts as a small gallery
  (E1b); W9-hazard, W9-impact, W9-risk with a picture each (d1). **W5-warming: not built** (the owner, on the
  wording page and confirmed: "don't build the warming card"; `docs/completion/018-W1-marks.md`). Every flood wording row is still draft, so these show only with `drafts=1`, marked "[draft]".

## Amendment 2026-12-06 (G1-16 done: merged to main; DF2, RR1, RR1b, plan 019 and R0/R1 merged into flood-engine)

- **Browser gate:** all 79 specs passed in one queued run (`/tmp/hazbot-e2e/e2e-g1-16-full-summary.txt`, PORT 5190),
  on code identical to `ba59c42` (every later commit in the run's span is under `docs/`). **`main` merged**
  (`45318ed`, local, no push); `main` and `flood-engine` were then identical.
- **Then merged into `flood-engine`:** `df2` (wildfire `claims=1` default; `defaults-on` 3 of 3), `rr1` (RR1 and RR1b,
  reviewed: shelf under the thinking region, pictures `018-RR1-shots/` viewed; flood replay exact), `r0` (plan 019 and
  its R0 inventory, R1 marks). Merge `11ab2da`, no conflicts. The flood build served by the engine worktree is RR1's
  (`apps/activity/public/sim/flooding-model`, patch 0002, gitignored; copied from the rr1 worktree).
- **Gates on `11ab2da`:** tsc 0 x5; vitest 53 / 174 / 341 / 148; activity 3348 passed, 6 skipped; test:scripts 256
  pass, 0 fail, 2 skipped; pedagogy-check 21; surface 0; no-notify ok; wildfire concept map `--check` ok; gate C
  clean; replay `2ffbf03f…`; H2 `49b21b12…`.

## Rejected options (with reasons)

- **A hand-written flood policy on wildfire's pattern:** rejected by answer e3 (a situations table over the menu).
- **Hazbot asking the evidence request:** rejected by the owner (e1, "The interface asks").
- **The family asking it:** the siblings stay a source of claims, never of checks (design section 11).
- **"Why?" only when a stance changes; a required reply:** rejected in design 5a (the owner asked for it "in all these
  cases including the beginning"; a required box would turn rationale into a gate).
- **Reading a seen-enough cut as a run (option 2 of plan 015's seen-enough decision):** rejected by the owner ("agreed
  on 1 and 3 together"); it would erase the tiers.
- **A `tier` field on existing pieces; a two-entry stance; a support per interface prompt:** TD1, TD2, TD3.
- **Widening reach for moment moves as the default:** TD6.
- **Building the open environment's supply after approval of its wording:** TD5 (placeholders hidden instead).
- **A generated peak table from our own runs as the default for condition A:** many browser hours; only if M0 bails
  out and the owner chooses it.
- **Bundling the situations into wildfire's `propose.ts`:** rejected in plan 014 D-A (risk to wildfire's most pinned
  module); the flood external stays separate.

## Not verified / assumptions

**Read in code at `7644a58`:** everything in "Current state" and the corrections C1 to C6, with the files and symbols
named there; `ENGINE_BUDGET`, `LADDER_RUNGS`, `SOURCES`, `EVIDENCE_REF_KINDS`, `PAGE_SWITCHES`, `FLOOD_OPENING`,
`MOVES_NOT_BUILT` entries; `FRAMEWORKS` and `EVIDENCE_ITEM_KINDS`; the E2 harness's `CLAIM_SEEN` and budget constants;
the data side's `e2-aggregates.json` sha1 (only `shasum` was run on it; no student file was read).

**Corrected by Amendment 2026-12-05 (H1):** the E2 anchor sha1 changed with commit `7008ba8` (`43a2ba1d…`, a
`claimKinds` line only) and again with P1's `870a48f` (`f3988c8d…`, reach results only); E2's harness treats pauses as "not running", so H2 compares against the `D8-strict` run;
M3's and M9's regression cells (see the amendment).

**Assumed, not checked:**
- That `readFloodTimeCourse` can be called at a pause or at a cut before the reset (M0 measures it; 011-F6 measured
  only a natural end, a scrub after it, and after Restart).
- That the Flood Explorer can change its map preset without reloading the frame (M0 (5)); `preset` is a URL parameter
  in `pages.json`.
- That a sibling can look or point at an element of our own page with the existing `siblingLookAt` /
  `siblingPointAt` and target kinds (P4 and I4 bail out if not).
- That `scripts/reporting-claim-kinds-table.mjs` can also emit a contracts copy without crossing the reporting boundary
  (F4 bails out if not).
- That the harness can take the product's scheduler and moment check unchanged in H2 (it currently implements its own
  copies of the budget and of plan 014's check).
- That `deriveRunCores` gives no run number to a cut run (so D2 needs `runPoint`, not `run`); not traced.
- That E2's numbers for M2 and M5 are reproducible exactly by switches in the harness (H1 checks; its anchor U0 first).
- Flood e2e timing: `docs/completion/E2E-SPEED-2026-12-05.md` gives `flood-statement` at 0.6 min with native Chrome;
  specs that watch a whole run (X1, S2, L2) were not timed.
- The order of wave 2 to 6 assumes the owner answers D1 to D16 together after reading this plan; any answer different
  from the recommendation is built as the switchable alternative named in S1, not by re-planning.
- Plan 013 (flood-map pointing) may change the flood menu and its pinned fixtures before or during this plan; whichever
  runs second re-reads the other's notes and re-pins.
- Two specs (`apps/activity/e2e/flood-actions.spec.ts`, `m2.spec.ts`) had uncommitted edits by another agent in this
  worktree when this plan was written; "passes UNEDITED" refers to their committed state at the unit's base commit.
