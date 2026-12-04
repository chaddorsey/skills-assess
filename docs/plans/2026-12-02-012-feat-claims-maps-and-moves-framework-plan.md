---
title: "feat: claims maps for wildfire and flood (claims, what reveals them, dependencies, systems reasoning), per-claim states, and a framework of monitoring, moves and nudges"
type: feat
status: approved by the owner on 2026-12-02 with every recommendation in "Owner decisions" taken; execution started the same day
date: 2026-12-02
---

# feat: claims maps and a moves framework, wildfire and flood

**Draft, written 2026-12-02 by the session orchestrating plans 005, 010 and 011 (Fable 5.2), in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, worktree `~/.hazbot-worktrees/reporting`, branch `reporting`.
It governs nothing until the owner approves it and answers "Owner decisions". Nothing in it has been
executed.**

**The goal in one sentence:** for wildfire and for flood, write down as reviewed data the claims a
student should come to hold, what in the simulation reveals each, what each depends on, and how each
relates to systems reasoning; derive from the record which of those a student has approached by
their own work; and define, as data, the moves by which Hazbot and the family can help a student
get from one state to another, as a menu that a script or a model chooses from.

## Approval (2026-12-02)

The orchestrator put the ten decisions D1 to D10 to the owner with a recommendation on each and said
that "go with your recommendations" would approve the plan. The owner answered: "plan 012: yes on
the 10 as you recommend." So the plan is approved, and each of D1 to D10 is decided as its
recommendation reads in "Owner decisions needed first" below (the first option stated in each):

- D1: a map entry is an approved statement that states a claim, with its true counterpart as the
  target. D2: a gap sheet first; only what the owner marks is authored. D3: the four headings
  (predicted; produced runs that could reveal it; consulted what shows it; stated or agreed), never
  merged. D4: "requires" edges gate, order-only edges never do, alternative routes are "any of", and
  no inferred edge gates anything before the owner has reviewed it. D5: plan 010's systems frame as
  it stands; gaps are listed, not filled. D6: no baseline chooser. D7: a wildfire page table for its
  other simulation pages, reviewed as a sheet. D8: non-simulation pages out of scope. D9: the outside
  knowledge graph deferred, ids kept plain. D10: its own worktree.
- **Where the work happens:** worktree `~/.hazbot-worktrees/claims-map`, branch `claims-map`, created
  from `reporting` at the commit that records this approval.
- The owner still reviews each sheet (G1, G2, G3, G4, G9 and D7's page table) before the unit that
  depends on it.
- **D7's page table was reviewed on 2026-12-02** (`docs/completion/012-D7.md`, "The owner's review").
  Two things follow for later units: a page's targets are the table's `targets` together with its
  `extraTargets` (fire line and helitack are targets where the page has the student use them); and
  unit G5b (a measurement probe) is added before G6.
- The words "Draft" and "governs nothing until the owner approves it" in the header are superseded
  by this section.

## Addition (2026-12-03): family dispute triads, unit G13

The owner, 2026-12-03, verbatim:

"Ultimately, we will want to identify a student's position among the knowledge nodes and the
potential claims they are prepared/suited to identify and test, then use different mechanisms
including especially the family to 'provoke' or nudge an appropriate next claim based on a
combination of what the student indicates/states they're interested in or wondering about and what
we know are the potential pathways to investigating that claim. In a clear example, a student may
know something about floods and rain intensity, but not have looked at the combination of intensity
and length -- if that student states a wondering or interest in length (perhaps by varying it or
responding to a prompt asking what they're thinking about now), we should, for example, be ready to
invoke a family dispute that results in a series of claims around the interaction of intensity and
rain length, then encourage the user to choose one to bolster or refute. (Note: Another option may
be that the user has to respond that they can do neither because the 'claim' in question is an
opinion -- we might at times force a choice to evoke this consideration as part of our probing for
critical thinking).

In order to do any of the above, we'd like to stock a series of family-dispute-triad statements that
can be invoked at the different nodes in our graph -- these definitely need to be triads that lead
to reinforcing the desired node either through confirmation or refutation, and there may be multiple
triads at times, depending upon the user's past experience and knowledge. Can we make a run at
mapping these for flood and wildfire?"

This adds a unit to part C, started the same day as a first mapping run:

- [x] **G13: A bank of family dispute triads, mapped to the claims.** For each simulation, authored
  data: triads of statements, one per sibling, that a family dispute can put up at a claim, such
  that choosing any one of the three and then bolstering or refuting it with runs leads back to the
  target claim. Each triad names its target claim; its three statements with the role of each (the
  target or a true claim, a rival misconception, and a third: a condition, an interaction, a
  different factor, or a statement of opinion that no run can settle); what the student's choice of
  each leads to; when the triad fits (what the student has shown interest in: a setting varied, a
  wonder, an answer to "what are you thinking about now"; what they already hold or have seen: G4's
  dependencies and experiences; where the simulation can show it: G3's reveal conditions); and which
  other triads serve the same claim for a student with different prior experience. The first run
  builds triads from APPROVED statements wherever three fit, and for the rest lists what wording
  would have to be written, as proposals that are shown to no student until the owner has approved
  them through the same review as the statement tables. Opinion statements are proposals by
  definition: none is approved today.
  **Done when:** each claim record of both simulations has at least one triad or a stated reason it
  has none; every statement id in a triad exists in the approved table or is marked proposed; a test
  finds no triad whose three statements all sit on the same side (three true or three false, so a
  dispute would have nothing to settle) unless it is marked as an opinion triad; the sheets are
  printed and the owner's marks are recorded.
  **Not in this unit:** invoking a triad on the page; a rule choosing one; a new answer on the
  statement card for "this cannot be tested, it is an opinion" (that changes the card and the record
  and is put to the owner as a question by this unit).

## Additions (2026-12-03): just-in-time tours (G14) and a fourth answer on the card (G15)

The owner, 2026-12-03, verbatim, on tours: "(Note also that for open-mode cases in which the user's
next claim may need to invoke tools they haven't used, for example, or may require attention to
affordances such as graph output they are not familiar with, we should be prepared to run a
just-in-time Hazbot tour to nudge or point out the needed attention aspect -- these
features/buttons/affordance tours should be mapped to node-paths as well, so we can support the user
in pursuing claims.)"

And on the questions the dispute-triad unit had raised: "yes, we'll need a 'Can't test -- this
statement is an opinion.' option; triads don't absolutely have to include the claim, but often
should so we don't cause overt confusion as students gain confidence; not sure about detectable
signals of interest or flood statements -- we'll need to test as we go."

- [x] **G14: Affordance tours mapped to claim paths.** *(Ticked 2026-12-04: owner approved 27 of 27 tour rows; the visibility follow-up is settled, `docs/completion/012-G14.md` "Visibility follow-up" and the orchestrator's confirmation.)* For each simulation, a table of affordances
  (each tool, control and display a reveal condition names in unit G3: for example the fire line
  tool, helitack, the wind control, the graph and its area line, a gauge tab, the time slider, a map
  layer, the levee tool), and for each a short wordless Hazbot tour on the pattern of plan 009's
  page tours (look, point, pulse; no words, no hold, never operating the simulation), with the
  anchors it points at and the pages where they exist. A derived table from each claim to the
  affordances its path needs (from G3's `vary`, `hold` and `read`), and a fact for each affordance
  saying whether the record shows the student has used or consulted it (wildfire's view facts and
  tool events; flood's displays-consulted fold from plan 011). G10's menu offers the tour for an
  affordance a within-reach claim needs and the student has not yet used. Nothing fires a tour by
  rule; it is a menu entry.
  **Done when:** every affordance named by any reveal condition has a tour or a stated reason it
  cannot be pointed at (no anchor); each tour uses only wordless actions on targets that exist on its
  pages (tested as plan 009's tours are); the claim-to-affordance table is derived, not authored, and
  a test checks it against G3; an end-to-end test plays one tour on each simulation and finds no
  words in the record or the prompt area; the owner has reviewed a sheet of what each tour points
  at.
  **Amended 2026-12-04 (plan 012 R1, `docs/completion/012-R1-review-answers.md`):** the owner reviewed the sheet
  (`docs/pedagogy/review/affordance-tours.md`): 27 of 27 rows approved, the authored affordance files are marked
  APPROVED with the review record and the two notes verbatim. G14 stays unticked: the visibility follow-up in
  `docs/completion/012-G14.md` is open. The owner's note on the flood `map` row asks for a plan to enable
  pointing on the flood map; that plan is not written.
- [x] **G15: "Can't test -- this statement is an opinion."** *(Ticked 2026-12-04, `docs/completion/012-G15.md`: built in `68346be`, owner ruling 10 carried out in `cad0e7e`; `statement-opinion.spec.ts` 2 passed and `statement.spec.ts` 1 passed unedited on `0a362cb`. Open with the owner: whether all 19 statements or only the two untestable ones offer it.)* A fourth answer on the statement card
  beside Agree, Disagree and Wonder, with the owner's wording. It adds a value to the `statement`
  entry's response (a change to plan 007's record shape, made on the owner's instruction above),
  cites no run, and is recorded like the other answers; the idea state carries it as its own
  polarity, never as agree or disagree; no verdict is attached to choosing it or not choosing it.
  Which statements offer it follows each statement's `responses` list in the table.
  **Done when:** an end-to-end test chooses it and the record holds the answer with no evidence
  list; existing records, fixtures and the replay output are unchanged; the statement spec passes
  unedited; a statement whose `responses` does not include it does not show the button.
- **For unit G13** (the owner's answers): a triad need not include the target claim, but usually
  should, "so we don't cause overt confusion as students gain confidence"; which signals of interest
  the record can detect, and whether flood's statements fit a sign, are to be found out by testing
  as the work proceeds, not settled on paper.
- **Unit G3 was reviewed by the owner on 2026-12-03** (`docs/completion/012-G3.md`). One ruling
  changes a later unit: runs on two different flood pages are never a revealing comparison for the
  map claims, but are kept as multiple pieces of evidence (G6).
- **Unit G2's sheets were marked by the owner on 2026-12-03** (`docs/completion/012-G2.md`): four
  statements are to be authored and reviewed; the rest are left out or deferred as recommended.

## Addition (2026-12-03): the system-first route by asking (unit G16)

Unit G4 kept on record a second route to flood's whole-system claim, "connections first" (the teacher
edition has students explain how the four factors connect before investigating each), and noted that
the record can never detect it. The owner, 2026-12-03, verbatim: "the system-first pass could very
well be provided for by simply asking that same question of students at the beginning of their open
exploration; the model should be able to take in their responses and parse them into multi-claim
statements and react/nudge from there as well as ask for individual relationship discoveries and
break-downs as they explore."

- [x] *(Ticked 2026-12-04, `docs/completion/012-G16.md`, commit `1ec6ec5`: built with recorded replies only; no model has read any answer; the question's wording is a draft awaiting the owner; the further asks are not built.)* **G16: Ask for the system view at the start of open exploration, and read the answer into
  claims.** At the start of open exploration the student is asked how the factors connect (wording
  for the owner's approval; the pre-simulation opening of plan 010 C11 already asks open questions
  and records answers as their own kind of entry, and is the natural place). A model reads the answer
  and returns which claims of the map it states, in whole or in part: several claims from one answer
  where the student relates several factors. Those become "stated" evidence under each claim (unit
  G6), marked as given in answer to an open question and before any run, so the connections-first
  route becomes detectable; what is within reach (G8) and the menu (G10) then start from what the
  student said. As the student explores, the same reading applies to further asks: for a single
  relationship they have found, or for a breakdown of a connection they stated into its parts.
  What can be built before a model is available: the question and its record entry; the request a
  model would be sent and the reply it must give (a closed list of claim ids with the quoted words
  each rests on, on the pattern of plan 010's recorded scorer, with unit C14's name redactor applied
  to what is sent); a recorded reader that returns canned replies; and the fold from a reply into
  per-claim evidence. Calling a real model waits on the owner's API (plan 010 K4) and its terms.
  **Done when:** with recorded replies, an answer that relates two factors yields "stated" evidence
  under two claims and under the interaction claim only if the reply names it; a reply naming a
  claim id not in the map is refused; the request holds no session id and nothing but the answer's
  text and the claim list; no network request is made; nothing is posed or nudged by rule.
  **Depends on:** G6 (per-claim state), G8, G10; the open-exploration page itself is still a later
  plan.

## Why this plan exists (the owner, 2026-12-02)

- "Is part of the fold/pedagogical work extracting the learning goals/acknowledgments/claims we
  expect a student to make if successfully completing the full range of activities? Ultimately we
  will want a 'non-activity mode' in which the student is able to explore more broadly, but in which
  our goal is to nudge them to ultimately uncover all or as many of these relationships/claims as
  feasible via their own experimentation and discovery path."
- "And for wildfire as well -- we want both maps and then want to develop a framework of pedagogical
  monitoring, moves, and nudges (including with hazbot and the family) that we can use to encourage
  the user to progress from any given state to another given state. We may ultimately consider
  mappings such as the knowledge graph from the Learning Commons in doing this, but can probably (?)
  start with what we already have in the units and teacher guides and surface gaps for ourselves as
  we go."
- "This map should also involve any dependency mapping needed--i.e., what claims or experiences are
  necessary in order to understand or approach other claims or understandings--as well as any
  mappings to systems reasoning aspects or elements that are relevant/applicable."

## What we start from

A read-only inventory was taken the same day and is saved whole at
`docs/REPORT-2026-12-02-claims-map-inventory.md` (the delegated agent's report; it marks what is in
the data and what is its own reading; the orchestrator checked one of its findings against the store
and did not re-verify the rest line by line). Its findings that shape this plan:

1. **The claims exist only as approved statements.** The mined learning points are coarse: one
   wildfire learning point says the factors "are drought, vegetation type, topography, wind strength
   and direction"; four approved statements sit on it, one per factor. Per simulation the store
   holds 20 (wildfire) and 19 (flood) learning points, 23 and 26 misconception nodes, and 53 and 31
   approved statements.
2. **Half the statements are misconceptions**, false claims for the student to weigh (wildfire 31 of
   53; flood 12 of 31). The true claim behind several of them is stated nowhere as its own
   statement.
3. **Coverage has holes both ways.** Learning points with no statement (wildfire W-C2, W-C3, W-P1,
   W-P4, W-P5, W-P6, and no true statement for W-C1, W-P3, W-R3; flood F-P2, F-P4, F-C1, F-C6,
   F-P1). Every statement traces to a node.
4. **What reveals a claim is written only as free text** (`tested_by.experiment` in
   `docs/pedagogy/store/misconceptions.json`), per simulation, tied to pages. The "shown by" data is
   a detector of a misconception in a student's behaviour, not a condition under which a
   relationship shows; 3 of wildfire's 33 such edges can be evaluated from the record.
5. **Flood's node data is in the store** (26 flood misconception nodes, each with `tested_by`; 32
   `competes-with` and 26 `shown-by` edges; checked by the orchestrator on 2026-12-02). What flood
   lacks is the generated code table and predicates. **This corrects plan 011's finding 5**, which
   said flood has no such data.
6. **State is kept per node, not per claim.** Several statements share a node, so the idea state
   cannot tell a claim about wind from one about slope. The record can tell: posed, answered, runs
   cited, a prediction. It cannot tell: that a student's own runs revealed a relationship with no
   statement posed; that they looked at what shows it (wildfire: the graph only; flood: nothing
   until plan 011's fold); or what their own words say.
7. **Dependencies are thin.** The store has 45 `requires` and `part-of` edges between learning points
   (wildfire 20, flood 25), all inferred by an earlier agent and unreviewed. Nothing relates
   statements to each other, and nothing records an experience as a prerequisite. The teacher
   editions state the main route (each factor alone, then together: wildfire TE lines 602 and 835,
   flood TE line 113) and one alternative (flood TE line 135: ask how the four factors connect
   *before* investigating each).
8. **Systems reasoning is tagged only by claim kind**, unreviewed by the owner (plan 010 ruling S6
   still open). Wildfire has no `whole` claim and one true mechanism claim; flood has one of each.
   Interactions: wildfire 2 (both about wind and dryness), flood 3. Change over time: one statement
   each, and flood's record cannot show it. Nothing on feedback, scale, or stocks and flows in
   either bank.
9. **The moves exist.** The closed action vocabulary, the six-rung ladder, eight policy rows on two
   wildfire pages, the family's signs and picks, the wordless tour, statement posing, the opening.
   Concord's teacher guidance is already typed in the store: 861 entries against 14 kinds of move
   with controlled triggers.
10. **Only simulation pages are mapped** (wildfire 11, flood 9). Over half the teacher guidance is on
    pages with no simulation, and no claim is mapped there.

## What this plan does not do

- It does not decide, by a rule of ours, which nudge to give when. It produces a tested menu of
  candidate moves for a state; a script or a model chooses (as the owner directed for model-driven
  action). A baseline chooser is an owner decision (D6).
- It does not build the open-exploration page itself ("non-activity mode"): which controls, presets
  and displays such a page offers is a product decision and a later plan. This plan makes the maps
  and states page-independent so that mode can use them.
- It does not bring in an outside knowledge graph. The owner named the Learning Commons graph as a
  possible later mapping; the map's ids and edge types are kept plain so such a mapping can be
  added without reshaping (see "Rejected and deferred").
- No rating, level or score of a student; no verdict; no change to plan 010's rule sets.
- Nothing that operates a simulation; no new action in the vocabulary; no wording shown to a
  student that the owner has not approved.
- No claims for non-simulation pages, and nothing for Connected Bio.

## Units

Models as in plans 007 to 011: Opus 5.5 for code that changes contracts, the record or shared
modules; Sonnet 5.5 for generated tables and sheets; the orchestrator (Fable 5.2) verifies every
claim by running the tests, and keeps amendments and bail-outs. Each unit writes
`docs/completion/012-G<n>.md` with a "Not verified" section. Authored data goes in
`docs/pedagogy/store/authored/` and generated stores are regenerated, never edited (the standing
rule).

### Part A: the two maps (authored data, each reviewed by the owner as a sheet)

- [x] **G1: Claim records.** One record per approved statement that states a claim, per simulation:
  the relation (which variables, which direction, under what condition), whether it is true in the
  model, its rival or rivals, its claim kind, the dimensions it touches (materials, space, time) and
  the systems-profile entries it can evidence (S1 to S6). Drafted from the store (node, page, claim
  kind, `competes-with`); the owner reviews it, which also settles plan 010's open ruling S6 on
  claim kinds. Statements that are about inquiry or the model's limits are kept in a separate list.
  **Done when:** every approved statement is in exactly one of the two lists; a test fails if a
  record names a variable the simulation's settings do not have; the sheet for each simulation is
  printed and the owner's answers are recorded.
- [x] **G2: The gap sheet.** For each simulation: learning points with no statement; relationships
  that exist only as a false statement; systems aspects with no claim behind them (a wildfire whole
  claim, true mechanisms, interactions among three factors, change over time, the model's limits).
  The owner marks each: author a statement, leave out, or later. Statements to author go through
  the same wording review as the approved tables; none is shown before approval.
  **Done when:** the sheet is printed, the owner's marks are recorded, and any newly approved
  statement is in the generated table by the existing generator with its tests passing.
- [x] **G3: What reveals each claim, free of pages.** For each claim record: the settings to vary and
  to hold, the display to read, the presets or pages on which the simulation offers that, and what
  the model cannot show (taken from `tested_by` and the page tables: wildfire's
  `apps/activity/src/engine/facts/pages.ts`, flood's `flood-page-table.ts`). Typed, so code can test
  "these runs could reveal claim X".
  **Done when:** every true claim has reveal conditions or a stated reason it cannot be shown; a
  test checks each condition's settings and displays exist on at least one named page; the owner
  has reviewed the sheet.
  **Amended 2026-12-03 (the owner's rulings on G6's readings, `docs/completion/012-G10b.md`):** asked
  the six readings of `012-G6.md` and `012-G7.md` with a recommendation on each, the owner answered
  "Go with your recommendations on 1-6 above." Three change G3's entries in
  `docs/pedagogy/store/authored/reveal-wildfire.json` (each entry says so, with those words): (1)
  ST-W-041 and ST-W-044 mark the helitack item `either` instead of `together`, so a run that used a
  fire line, a helitack drop or both is on the used side and one tool alone produces evidence
  (ST-W-045 follows ST-W-044); (2) every entry with conditions that names no tool (ST-W-001, 006, 008,
  010, 011, 016, 018, 021, 024, 027, 028, 049) holds `fireline-button` and `helitack-button` at "not
  used", where before tools not named were free; (3) ST-W-001 compares the four drought levels as
  four groups marked `anyTwo`, so any two different levels (Mild against Medium) are a comparison,
  where before it was No Drought against any drier level. `minimumRuns` and every `availableOn` are
  unchanged. (4) Accepted, no change: the produced heading cannot be derived for ST-W-036, ST-F-020
  and ST-F-023. The rulings are in `owner_rulings` of both reveal files.
- [x] **G4: Dependencies.** A typed edge list per simulation: from a claim to another claim, to an
  experience (for example "has compared two runs", "has seen a run flood", "has read a gauge"), or
  to a display or skill; each edge with its kind (conceptual prerequisite, needs an experience,
  needs a display or skill, curricular order only), its basis (stated by a source with the quote,
  implied by page order, or inferred), and "any of" groups for alternative routes. Starts from the
  45 existing edges and the teacher editions' statements on sequence. An experience vocabulary,
  each entry marked as detectable from the record today, after plan 011, or not at all.
  **Done when:** a test finds no cycle among "requires" edges; every edge's two ends exist; every
  inferred edge is flagged on the sheet; the owner has reviewed the sheet.
  **Amended 2026-12-03 (`docs/completion/012-G10b.md`):** (a) DE-W-26 (ST-W-050 requires ST-W-006,
  inferred), which the G4 review did not cover and which therefore gated nothing (D4), is dropped:
  asked after G8, the owner answered "from G8-G10, 1) drop it; 2) keep; 3) Create and I'll review."
  The edge is removed from `dependencies-wildfire.json` as DE-W-25 was (a dated sentence in its
  conventions; `review.applied` says it was dropped), and `AWAITING_REVIEW` in
  `scripts/pedagogy-claims-paths-table.mjs` is empty. (b) On the same day's answer to G6's and G7's
  readings ("Go with your recommendations on 1-6 above."): EXP-F-saw-flood-after-rain stays not
  observable until a short probe measures the rain's start and stop hour on each flood page (not
  run; not part of G10b), and EXP-W-fair-test is read as one setting changed, on every page; both
  are recorded as notes on the experiences, nothing else changed. (c) Answer 3 above: a mapping from
  the triads' experience names to G4's experience ids is authored as PROPOSED data
  (`experienceMapping` in `triads-wildfire.json` and `triads-flood.json`), checked by
  `scripts/pedagogy-triads.mjs` and printed for the owner as
  `docs/pedagogy/review/triad-experience-mapping.md`; no code reads it until the owner approves it.
- [x] **G5: Flood's node table in code.** Generate flood's rivals and tests from the store, as
  wildfire's `wildfire-nodes.ts` is generated, so the page and the reports can tell which flood
  statements compete. Corrects plan 011's finding 5 in that plan's text.
  **Done when:** the generator run twice gives identical bytes; the reporting descriptor for
  answering competing statements can fire on a flood record in a test; no existing expected value
  changes other than those that say flood has no such table.

- [x] **G5b: Measure wildfire's pages in the running simulation** (added 2026-12-02 on the owner's
  answer "9) measure" in the review of the wildfire page table, `docs/completion/012-D7.md`). A
  probe, not product code, on the pattern of plan 005's V0 and plan 011's F6: for each of the eleven
  wildfire simulation pages, read from the running simulation what it offers the student (the values
  of each setting, the tools, the displays, the towns) and compare with the page table row; and on
  a4p1, a4p4 and a4p6 establish whether the preset sparks can be dragged before Start. The spec may
  act as the student; our code presses nothing.
  **Done when:** `012-G5b.md` gives a table of measured against recorded for every page, with each
  difference named; the spark question is answered for the three pages; the changes the page table
  needs are listed and then made, with its tests passing.

### Part B: where a student stands (derived from the record)

- [x] **G6: Per-claim state.** A pure fold giving, for each claim record, the evidence under each of
  these headings, kept apart and never combined: predicted about it; produced runs that could
  reveal it (G3's conditions over the runs); consulted what shows it; stated or agreed to it (and
  disagreed, wondered), with the assistance state of each piece of evidence. "Not observed" is an
  empty list. Wildfire needs its page table extended to its other nine simulation pages; flood needs
  plan 011's fold (F3) and, for claims about what a run showed, its time course (F7).
  **Done when:** literal expected states for fixtures of both simulations; a no-score test covers
  the type; with no claim table supplied nothing changes in existing output.
  **Amended 2026-12-03 (the owner's ruling on repeats, `docs/completion/012-G5c.md`):** repeats of a
  comparison rank higher as evidence toward the appropriate critical-thinking level. The owner,
  asked how many runs a comparison needs after eight runs of one unchanged a4p1 set-up burned 7,260
  to 49,133 acres in Zone 2 (`docs/completion/012-G5b.md` section 4), answered: "accept the noise but
  multiple ranks higher as evidence toward the appropriate critical thinking level". So one run per
  condition still counts as able to reveal a claim (no `minimumRuns` in G3 changed), and G6's
  "produced runs that could reveal it" keeps every such run, so that repeats of the same comparison
  can be told from a single run; the record of the ruling is `repeatedRuns` and `owner_rulings` in
  `docs/pedagogy/store/authored/reveal-wildfire.json`. **How much higher is not yet decided**: no unit
  of this plan weighs, scores or thresholds evidence by repeats, and plan 010's critical-thinking
  evidence (`docs/pedagogy/store/authored/ct-evidence.json`) and the reports are unchanged. A repeat
  ranks the evidence, not the student; the boundary "rank, rate or score a student" stands.
  **Amended 2026-12-03 (the owner's rulings on this unit's readings, `docs/completion/012-G10b.md`):**
  the owner answered "Go with your recommendations on 1-6 above." G6's "produced runs that could
  reveal it" now reads G3's amended data: an `either` item joins the tool factor before it, and a
  side is in an arm when every tool it used is in that arm's group (or, having used none, when "not
  used" is), two sides in the same arm having used the same tools
  (`apps/activity/src/claims/reveal.ts`); tools are no longer free for a claim that names none, because G3 now holds them at
  "not used"; ST-W-001's engine fair test (Mild against Medium, fixture `fair-test-drought`) is now
  a piece. Accepted with no change: ST-W-036, ST-F-020 and ST-F-023 have no derivable produced
  heading. Plan 012's own expected files under `fixtures/claims-map/` were regenerated; which
  claims changed on which fixtures is in `012-G10b.md`.
- [x] **G7: Experiences.** Facts for the experiences in G4's vocabulary that the record can show,
  each marked not observable, with the reason, where it cannot.
  **Done when:** each detectable experience has a test on a fixture; the others are listed with
  their reason and the plan or capture that would make them detectable.
- [x] **G8: What is within reach.** A pure function from the map and a student's state to the claims
  not yet evidenced whose dependencies are met (or met by an alternative route) and whose reveal
  conditions are available where the student is. Returns a list with reasons, in a fixed order that
  is not a ranking of the student.
  **Done when:** tests on fixtures give literal expected lists; a claim with an unmet dependency is
  never returned; an "any of" group is satisfied by either route.

### Part C: monitoring, moves and nudges (a framework as data, using existing moves only)

- [x] **G9: The moves, typed.** One table of every move Hazbot and the family can make today: who
  performs it, what it must know to be used, which change of state it aims at (for example from
  "produced runs" to "consulted what shows it"), the least help it gives (its ladder rung), and its
  limits. Concord's 14 kinds of teacher move are mapped onto it, with those the avatar cannot make
  (whole-class moves) marked.
  **Done when:** every action type, ladder rung, policy row and family action appears; every row
  names a transition from G6's headings or says it aims at none; the owner has reviewed the sheet.
- [x] **G10: The transition menu.** A pure function from a student's state and a claim within reach
  to the candidate moves, least help first, with the guard rules that already bind every move
  (never operates the simulation, no hold, approved wording only, not while a run is open, the
  page's budget). It returns a menu and never a choice.
  **Done when:** tests give literal menus for fixture states; no candidate is of tier `operate`; no
  candidate carries words outside the approved tables.
  **Amended 2026-12-03 (`docs/completion/012-G10b.md`):** the owner kept the menu's order, least help
  first ("2) keep"); nothing changed. The triads' experience names stay listed under
  `experiencesNotEvaluated` until the proposed mapping (G4's amendment of this date) is approved; a
  test pins that the menu does not read it.
  **Amended 2026-12-04 (plan 012 R1, `docs/completion/012-R1-review-answers.md`):** the owner approved the
  mapping (15 of 16 rows; `placed-levees` changed by ruling 9 of `docs/completion/OWNER-RULINGS-2026-12-04.md`,
  "Yes, require a completed run with a levee in place", to a new G4 experience `EXP-F-ran-with-levee`). It is
  wired: the generated paths carry it (`experienceMapping`), and the menu, given G7's facts, lists each triad
  name under `holdsExperiences` / `notYetExperiences` (observed or not observed); a name stays under
  `experiencesNotEvaluated` only when no facts are given or a target cannot be observed and none is observed.
- [x] **G11: The snapshot carries it.** The claim states, what is within reach and the menu are added
  to what a script or a model is shown (wildfire's snapshot when a claim table is supplied; flood's
  snapshot from plan 011 F4), with no typed student text.
  **Done when:** schemas regenerate to identical bytes twice; wildfire's existing snapshot bytes are
  unchanged when no claim table is supplied; a recorded proposal that picks from the menu is
  carried out in a test and one that picks outside it is rejected.
- [x] **G12: A worked demonstration.** A recorded sitting on one wildfire page and one flood page in
  which a script picks from the menu at three moments, shown end to end in a test and described in
  the note in plain words, for the owner to react to.
  **Done when:** the end-to-end test passes three times, one at a time; the note walks through each
  moment: the state, the menu, the pick, what the student saw.

**Order:** owner decisions → G1 → G2 · G3 · G5 → G4 → G6 · G7 → G8 → G9 → G10 → G11 → G12. Part A can
be reviewed and stopped at on its own. Part B's flood half waits on plan 011 (F3, and F7 for
outcomes).

## Owner decisions needed first

Each has the orchestrator's recommendation first.

- **D1. What is one entry of the map?** Recommended: an approved statement that states a claim, with
  its true counterpart as the target; learning points stay as the groups above them. Alternative:
  author a new, separate list of relationships and link statements to it.
- **D2. Author the missing statements now (G2), or map only what is approved?** Recommended: print
  the gap sheet first and let the owner mark each gap; author only what is marked.
- **D3. The headings a claim's evidence is kept under (G6).** Recommended: predicted; produced runs
  that could reveal it; consulted what shows it; stated or agreed. Never merged into one status.
- **D4. Dependencies: how strict?** Recommended: "requires" edges gate what G8 returns; "curricular
  order only" edges never gate; alternative routes are allowed as "any of". Every inferred edge is
  reviewed by the owner before it gates anything.
- **D5. Systems reasoning tags.** Recommended: use plan 010's frame as it is (claim kinds;
  materials, space, time; S1 to S6), reviewed per claim in G1; list the aspects with no claim (G2)
  rather than invent claims for them.
- **D6. A baseline chooser?** Recommended: none in this plan; the menu is the product, and a script
  or the model the owner is providing chooses. Alternative: a simple deterministic rule (least help
  first, oldest unmet claim first) for demonstrations only.
- **D7. Wildfire's other nine simulation pages.** G6 needs to know what each asks. Recommended: a
  wildfire page table like flood's (plan 011 F1), drafted from the mined curriculum and reviewed as
  a sheet.
- **D8. Non-simulation pages.** Recommended: out of scope here; recorded as a gap.
- **D9. The outside knowledge graph.** Recommended: deferred; keep ids and edge types plain so a
  mapping can be added.
- **D10. Where this runs.** Recommended: its own worktree and branch from `reporting`, merged later.

## Completion metrics (checkable without judgement)

- Gate A as plan 010 runs it (five packages), counts not below the last completion note on the base
  branch when the plan starts; `npm run test:scripts`, `node scripts/check-no-notify.mjs` and
  `node scripts/pedagogy-check.mjs` exit 0.
- Every generator in this plan, run twice, leaves identical bytes.
- `git diff --exit-code -- fixtures/wildfire-model apps/activity/src/engine/external/snapshot.schema.json`
  exits 0 on the final commit, and the C8 replay's default output is byte-identical.
  **Amended 2026-12-03:** `snapshot.schema.json` is taken out of this check. Its list of idea
  targets is the list of approved wildfire statements, and the owner approved three new ones in unit
  G2 (ST-W-048, 049, 050), so its bytes changed on purpose (sha1 `e5d4a62d29e2…` to
  `92da849dbc33…`; `docs/completion/012-G2b.md`; then to `73fa543106a1…` when ST-W-048 was withdrawn
  the same day, `docs/completion/012-G13b.md`: the schema now differs from the original by exactly
  ST-W-049 and ST-W-050). The check that remains: `git diff --exit-code --
  fixtures/wildfire-model` exits 0, the schema regenerates to identical bytes on two runs, and the
  replay's default output is byte-identical.
- No field in any new type is a score, level, percentage or average (a no-score test per type).
- Every sheet the owner reviews has the owner's answers recorded in its unit's completion note.
- Each new end-to-end spec passes three times, one at a time.

## Boundaries — do not

- Show a student wording the owner has not approved; reword an approved statement.
- Add a rule that fires a move, or rank, rate or score a student.
- Operate a simulation; add a hold or a cover; add an action to the vocabulary.
- Treat an inferred dependency as settled before the owner has reviewed it.
- Invent a claim for a systems aspect the sources do not cover; list the gap instead.
- Change plan 010's rule sets or what a report says.
- Copy student data in; call a model; spend money.

**Bail out and report — do not decide:**
- a claim's reveal conditions cannot be written without asserting what the model does beyond what
  the sources or a measurement show;
- the "requires" edges contain a cycle that only a judgement about pedagogy can break;
- a state cannot be derived without a rule about what the student should have done;
- an existing test passes only with a changed expected value (other than G5's, as described);
- any spending.

An honest failure is a completion note that says what was tried and what happened.

## Rejected and deferred

- **Use the learning points as the map's entries.** Rejected: they are too coarse (finding 1); one
  node stands for several distinct relationships.
- **Keep state per node, as the idea state does.** Rejected for the map: it cannot tell claims on
  the same node apart (finding 6). The idea state is left as it is; the per-claim fold is beside it.
- **Read "shown by" as what reveals a claim.** Rejected: it detects a misconception in behaviour
  (finding 4).
- **Build the nudging policy as engine rules.** Rejected for now: the owner has said a model will
  drive language and actions, and which nudge to give is a judgement about the student. The menu is
  built so either a model or a later rule can use it.
- **Map to the Learning Commons knowledge graph first.** Deferred by the owner's own suggestion to
  start from the units and teacher guides. Nothing in the repository holds that graph today.
- **Derive dependencies from a dataset of earlier student sessions.** Deferred: the owner raised
  such a dataset on 2026-12-02; its contents are not known to this session. If made available, an
  in-place aggregate reading could test the edges (do students who state an interaction claim show
  the single-factor ones first?).

## Risks

- **Most of part A is authored pedagogy.** Its quality depends on the owner's review of four or
  five sheets; that is the plan's real pace.
- **Flood's half of part B waits on plan 011**, and claims about what a run showed wait on its
  untried time-course probe (F6).
- **Wildfire's facts cover two pages today.** Extending them to the other nine is real work hidden
  inside G6; if it grows, it becomes its own unit by amendment.
- **Three branches are in flight** (`reporting`, `saved-runs`, `flood-facts`). This plan adds a
  fourth unless it waits for one of them to merge.
