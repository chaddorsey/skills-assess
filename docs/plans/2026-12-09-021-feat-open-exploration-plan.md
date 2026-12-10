# Plan 021 — open exploration: the student sets the agenda (DRAFT, for the owner)

Status: **DRAFT**, written 2026-12-09 by plan 020's unit OX1 (Claude Opus 5.5, a design agent). Nothing here is approved
or built. Every "best guess" is open until the owner answers it. Units start only after the owner's answers are
recorded in this file, in a section "Owner's answers", verbatim. Docs only: OX1 changed no product code.

- Written on branch `ox1`, worktree `/Users/chaddorsey/.hazbot-worktrees/ox1`, cut from `flood-engine` at `9826b09`.
- Every claim about the code below was **read in code at `9826b09`**. OX1 ran no test and no browser. The claims that
  need a measurement say so ("read, not run").
- **This plan governs the open-exploration build.** Where a goal statement and this plan differ, this plan wins. Where
  this plan and plan 020 differ, plan 020's "Owner's ..." sections win, because they are the owner's rulings.

## Start here (reading order for an agent with no history)

1. This file, in full. Section 7 lists the owner's decisions and section 8 the units.
2. `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md`, every section headed "Owner's ..." (binding
   rulings) and "Waves for 2026-12-09".
3. Completion notes for what the open page reuses: `docs/completion/020-CQ1.md` (question), `020-NB1.md` (notebook),
   `020-CL1.md` (claim cards, sub-questions, attaching), `020-RN1.md` (run cards, sort and filter), `020-PW1.md`
   ("Prove me wrong"), `020-PA1.md` (per-run budget), `020-PA2.md`, `020-PA4.md`, `020-CX1.md` (context decks),
   `020-PA0-path-audit.md` (its "open" rows).
4. Plan 019 (`docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md`): section 1.2 item 24, F5, OD2
   and section 6a; `docs/completion/019-F5.md`, `019-G2e.md` (the open page's offer), `019-G4.md` (statements hosted
   on the Lab tab), `019-G6.md` and `019-G8.md` (dashboard), `019-G7.md` (the `thinking` switch).
5. Plan 016 (`docs/plans/2026-12-05-016-feat-lab-water-model-linked-to-flood-explorer-plan.md`), sections 3.2, 4.4,
   6b.2 Addition 2 and L8: the Lab companion.
6. Plan 010 (`docs/plans/2026-12-01-010-feat-critical-thinking-evidence-and-reporting-layer-plan.md`), K3, K4 and
   "Boundaries — do not".
7. The code named in section 2's table.

The wave-1 units running beside OX1 (plan 020, "Waves for 2026-12-09"), whose results this plan consumes and must not
duplicate: **FD1** (fade pushed cards as the student makes matching claims), **RP1** (reporting proposals for the new
evidence), **CG1** (content-gap drafts), **CC1** (claim-card placement and sparkles), **CX2** (the owner's slide notes).
Their completion notes will be `docs/completion/020-<unit>.md`. When this plan was written none had committed anything
(`git diff flood-engine...fd1` and `...rp1`, `...cg1` were empty).

## 1. The owner's words that govern this plan (verbatim)

- Plan 020, the owner's request: "First of all, the open exploration is our key target, but we're going to start by
  working through the activity pages." And: "For activities, this will often be a question that the activity page
  itself poses. In open exploration, the user will likely pose it. When the activity provides the question (or also
  when the user creates it), there will be claims posed underneath the question."
- Plan 020, waves: "We can put the open exploration design in this phase, yes."
- Central-questions sheet (`docs/pedagogy/review/central-questions-flood-2026-12-08.md`, last section): "And yes, on
  the open page, we should supply questions for the student to choose from." Then: "They should also be able to write
  their own -- that should be the default we urge them to "What question are you exploring?" with a link to "Not sure?
  Choose a question to investigate" that expands a list of question buttons to click."
- Plan 020, "Owner's answers": "Claims are the student's to adopt and support with evidence -- only claims the student
  attaches will show under the question"; students "can add sub-questions as well as claims, and can optionally attach
  claims to sub-questions if they exist".
- Plan 020, "Owner's direction on posing claims and Prove me wrong": "We should continue to push cards -- providing a
  list of claims to sort through becomes either overwhelming or an invitation to cherry-pick. Ideally we will encourage
  the student to begin to make claims themselves in ways that obviate the pushes increasingly. The claims the student
  makes and supports should focus on the current relevant question ... The student should not see which claims are
  misconceptions -- they should be engaged in both proving and disproving claims." And: counterclaims are posed "at a
  point where the student has sufficient evidence or experience", in a card "that we will eventually turn into a
  family-supported feature".
- Plan 020, CL1: "I should be able to say "Still investigating" on a claim I don't have a run for yet and have it turn
  into an "I think" statement -- claims should be "I claim" statements." And: "There should be a Make this a Claim
  button as soon as evidence is attached, so it's a conscious act."
- Plan 020, PA0 fixes: "one card per run yes"; after PA1: "yes -- per run and four".
- Plan 019 section 6a (OD2 confirmed): on the open page, "the statements of the curriculum pages that use the map in
  view, at the same moments a2p1 uses".
- Plan 016, O4: the Lab water model is the open flood page's companion (open page only).

## 2. What the open page has today (read in code at `9826b09`)

The page: `?sim=flooding-model&page=open` with `open=1` (in flood's defaults profile, `apps/activity/src/defaults.ts`).
Its frame is `apps/activity/src/sims/flooding-model/open-page.json`: preset `present`, `timePeriodButtons=true`, tabs
`[maps,graph,gauge1,gauge2,gauge3]`, levees allowed. Page `open` is not in `FLOOD_PAGE_IDS` and not in
`FLOOD_PAGE_ORDER` (`curricula/geo-flood-678/index.ts` line 59), so "Next page" never leads to it.

| Piece | Switch | In flood's profile? | On the open page | Source |
|---|---|---|---|---|
| Central question | `question=1` | yes (PA2) | The written field (W-CQ-write), the choose link (W-CQ-choose-link) and five buttons; "Change question"; a `question-set` entry with `source: written` (text, max 140 chars) or `chosen` (activity) | `features/question.ts`, `question-switch.ts`, 020-CQ1 |
| Notebook | `notebook=1` | **no** | "My claims" / "My runs" tabs, wide view | `features/notebook.ts`, 020-NB1 |
| Claim cards, "I think" / "I claim", sub-questions, attach | `notebook=1` + `question=1` | notebook **no** | Work as on activity pages. The open page is its own activity group ("a page with none, such as `open` ... is its own", 020-CL1 item 7), so every activity's claims sit in the read-only "Past activities" | `features/claim-cards.ts`, `evidence/claims.ts` |
| Run cards, sort and filter (incl. a Map filter) | `notebook=1` | no | Work; the Map chip and filter separate past / present / future | `features/run-cards.ts`, `sims/flooding-model/run-card-face.ts` |
| Pushed statement cards | `statements=1`, `situations=1`, `open-statements=1` | yes | Each map is a **view page** `open:past`, `open:present`, `open:future`, standing for the curriculum pages that use that map (`curricula/geo-flood-678/open-pages.ts`). PA0 offline: fresh student gets one card per map visit (ST-F-042, its revisit, triad TR-F-08) | `features/open-statements.ts`, `sims/flooding-model/open-view.ts` |
| Per-run budget | (scheduler) | yes | One card per run, at most 4 moves per page visit (PA1). A map switch is read as entering a new view page (`open-view.ts`: a `TimePeriodChanged` becomes a `rung` entry in the view), so **each map switch starts a new visit** | `engine/external/flood-scheduler.ts`, 020-PA1 |
| Claim priority | (scheduler) | yes | `floodClaimOrder` gives 0 to every claim on `open:<map>` (020-PA1: "no reordering there") | `engine/external/flood-situations.ts` |
| "Prove me wrong" | `prove=1` | **no** | **Never fires** (read, not run): `mountProve` is given the host page `open`; `floodCounterable("open")` is empty, because `poseableOnPage` uses `onPage`, which expands only a view page `open:<map>`, and no statement's `pages` names `open`. 020-PW1 lists "every other page, the open page included: none" | `features/prove.ts` line 528, `engine/external/flood-situations.ts` lines 305–327 and 425 |
| The family | `family=1`, `triads=1` | yes | Triads whose target is on the view page; TR-F-07, TR-F-08, TR-F-16 are "open exploration only" triads (`docs/pedagogy/review/triads-flood.md`) | `features/statement-family.ts` |
| Lab tab (two setups) | `companion=lab:a2p5,lab:a3p2` | **never** in a profile (plan 016 6b.7) | Lazy Lab frame, no switching while a model runs (O2b), Hazbot's model-tab tour (`tour=model-tab`), statements ST-F-043/044 hosted on the Lab tab (019-G4), companion situation rows R-co-model-tab and R-co-link APPROVED. Tab labels approved (4 rows `approved`) | `features/companion.ts`, `curricula/geo-flood-678/index.ts` `companions` |
| Context deck `flood-open` | `context=1` | **no** | Three slides, all draft words (74 draft rows in the `context` key); shown only when no activity deck was dismissed; CX2 is applying the owner's note "open-3: Use this text on the previous slide" | `features/context.ts`, `docs/pedagogy/review/activity-context-flood-2026-12-08.md` "The open page" |
| Page tour | `tour=1` | no | **None**: flood has nine `tour-<page>` scripts, none for `open` | plan 019 F6 |
| Reporting offer | (reports) | — | `floodOffer("open")`: runs, all five settings, gauges, levees, thinking box true, companions `["lab"]`, statements the union over maps (with `statements: true`) | `sims/flooding-model/reporting/offers.ts`, 019-G2e |
| Dashboard | `dashboard.html?sim=flooding-model` | — | Rates `open` like any page with an offer. Reads no `question-set`, `sub-question`, `claim-attached` or `claim-detached` entry (no extractor or descriptor names them; `grep` at `9826b09`) | `reporting/dashboard/*`, `packages/reporting/src/descriptors.ts` |

## 3. The student's journey on the open page

Each step: what the student does, what the built pieces do, and the gaps (G-ids, used again in sections 7 and 8).

### 3.1 Arriving: orientation slides

- **Built.** CX1's `flood-open` deck (one place at three times; what you can change; what the model leaves out), only
  for a student whose record has no dismissed activity deck. It hands off to the question field. A student who did the
  activities sees no deck.
- **Gaps.**
  - **G1, switches.** `notebook=1`, `prove=1`, `context=1` and `companion=` are not in any profile, so "the open page"
    as designed is a URL of six typed switches today. Which switches make the student's open page is the owner's
    (D1).
  - **G2, arrival route.** No page links to `open` (not in `FLOOD_PAGE_ORDER`). How a student gets there is product
    shape (D11).
  - **G3, no tour.** There is no wordless `tour-open`. The question field, the time-period buttons, the notebook and
    the Lab tab are introduced by nothing but the deck. A wordless tour needs no new words (plan 019 OD11's rule).

### 3.2 Posing or choosing a question

- **Built.** Writing is the default (W-CQ-write), choosing is behind W-CQ-choose-link; "Change question" appends a new
  `question-set`. The question shows top centre, plain font. A reload restores the question in force.
- **Gaps.**
  - **G4, a question changed under attached claims.** CL1's `claim-attached` has `target: "question"`, which names no
    particular question. After "Change question", every claim attached to the old question shows under the new one.
    Sub-questions likewise stay listed under whatever question is now in force.
  - **G5, running without a question.** Nothing invites a question if the student just runs. Gating runs on a question
    is a product choice (D2).
  - **G6, no reading of a written question.** Nothing turns the student's words into what Hazbot should pay attention
    to (section 4.3).

### 3.3 Forming "I think" statements

- **Built.** The words box ("What I think", starters "If I increase {variable}, then {outcome} will {direction}.",
  approved words). Save makes an "I claim" card; "Still investigating" turns a claim with no evidence into a pinned,
  tilted "I think" card. FD1 (wave 1) matches starter-made claims to claim-map claims so that pushes fade.
- **Gaps.**
  - **G7, the student's own past claims.** Claims from activities sit read-only in "Past activities". On the open page,
    where all three maps can be compared, a student cannot carry an earlier claim into the new question (D8).

### 3.4 Running

- **Built.** Three maps on one page (Time Period buttons; a switch is refused from Start until Restart, so no run spans
  a switch, 018-P2). Each run carries `activeTimePeriod`. Run cards (RN1) show graph and peak map, the Map chip, the
  wide view's sort and filter. The Lab tab runs the water model beside it.
- **Gaps.**
  - **G8, evidence from activity pages.** The saved-runs shelf is per page (PA0 section 7), so runs saved on activity
    pages cannot be attached on the open page (D9).

### 3.5 Making claims with evidence

- **Built.** A card's run slot (completed runs) and attach control (saved runs and moments); "Make this a Claim" as a
  conscious act; attach to the question only with evidence; a claim losing all evidence is detached automatically
  (owner, 2026-12-09, item 1).
- **Gaps.** None specific to the open page beyond G4, G7, G8. A claim about a map comparison (ST-F-014: the time period
  changes the flood) can cite runs on two maps, because both are open-page runs; that is the open page's distinctive
  evidence.

### 3.6 Meeting counterclaims ("Prove me wrong")

- **Built.** The card, its rules (always a disagree; Save needs a run; once per student; never during a run; never
  before the first completed run), its own budget of one per page visit.
- **Gaps.**
  - **G9, never fires on the open page** (section 2, read, not run).
  - **G10, unrelated to the question.** Once wired, counterclaims would follow the map in view, not the student's
    question (D7).

### 3.7 Pushed cards and the family while the student works

- **Built.** One card per run, view page by map, triads for the open page's own rivals.
- **Gaps.**
  - **G11, no relevance.** Every claim of the map in view has equal priority; the scheduler never asks what the student
    is investigating (section 4.3, D5).
  - **G12, the visit cap resets on every map switch.** A student who flips maps gets a fresh 4-move cap each time
    (section 2). PA1's cap was meant per page visit; a flip is not a pedagogical event (D6).

### 3.8 Attaching claims to the question and sub-questions

- **Built.** "Attach to the question" / "Attach to" a sub-question; chips under the band (three, then "+n").
- **Gap.** G4 (which question).

### 3.9 Revising

- **Built.** Edit in place (a new version of the same claim); "I think" ↔ "I claim"; Detach; the revisit card after at
  least one other run (PA1); answering a counterclaim.
- **Gap.**
  - **G13, revision is not visible as inquiry.** The record holds every version, but nothing shows the student or the
    dashboard "this claim changed after that run". Reporting has `revised-a-stance-after-a-run` for statement answers
    only (`packages/reporting/src/descriptors.ts`). RP1 owns the proposal; section 6 says what the open page needs.

### 3.10 Leaving

- **Built.** Nothing marks an end. The record persists in the browser; a reload restores the question, cards and runs.
- **Gap.** **G14, no close.** No summary and no "my answer" (D12). Best guess: nothing new now.

## 4. Hazbot's role when the student sets the agenda

### 4.1 The per-run budget

- Keep PA1's rule unchanged: one card per run (`maxCards: 1`, `maxMoves: 2`, `per: "run"`), quiet 20 s, never during a
  run except D8's pause past the peak, and the 4-move cap.
- Change only what the open page adds (D6, best guess (c)): on the open page the 4-move cap counts **per question in
  force within a visit of the host page `open`**. A map switch does not reset it. A new `question-set` does, because a
  new question is the student's new agenda.
- Lab runs: whether a Lab span counts as a "run" for the per-run budget is **not known** (the page's own run phase is
  fed only entries with no `frame`, `features/companion.ts` header). Unit OX5 measures it and states it; it is not a
  decision unless it changes a flood row's firing (then a bail-out).

### 4.2 Pushed cards, fading

- The owner's ruling stands: cards are pushed; no claim list. On the open page a push chooses its claim by relevance
  (4.3) first, then by today's order.
- **Fading is FD1's.** FD1 builds the matching (a starter-made claim names a variable and a direction; matched to a
  claim-map claim without a model; the push for that claim is suppressed). OX4 applies FD1's module on the open page's
  view pages and asserts it there. **OX must not write a second matcher.** If FD1's module is named differently from
  what this plan expects, use FD1's.
- Increasingly, the open page should make the student's own claims the main act. Concretely: a claim the student
  attaches to the question suppresses pushes of the claims FD1 matches to it, and a pushed card that the student has
  already answered is not re-pushed on another map (today's once-keys already hold this per claim).

### 4.3 Which claims are relevant to the student's question (no model)

No model is available (plan 010 K4 unanswered; no spending). The mapping is deterministic and built from approved data:

1. **Chosen question.** The question names an activity (`question-set` `source: chosen`, `activity: a<n>`). Relevant
   claims = the statements whose `pages` include any page of that activity (`FLOOD_QUESTION_PAGES` /
   `questions-flood.json` `pages`; e.g. a2 → a2p1, a2p6). Exact, no guessing.
2. **Written question: variables.** The claim map gives each flood claim `causes` (ids `rain-amount`, `storm-length`,
   `starting-water-level`, `time-period`, `levees`) and an `outcome` (`flood-area` or null). Those ids are exactly the
   starter vocabulary's variable ids (`W-ST-variable-*`, approved words "the amount of rain", "how long the storm
   lasts", "the starting water level", "levees", "the time period"). So a written question maps to a **set of variable
   ids**, and relevant claims are those whose `causes` meet the set. Two sources for the set:
   - (a) a keyword table, `docs/pedagogy/store/authored/question-variables-flood.json` (new; PROPOSED; not shown to a
     student), e.g. rain/storm/downpour → `rain-amount`; long/days/hours → `storm-length`; ground/soak/water table/wet
     → `starting-water-level`; grow/pavement/roofs/past/future/100 years → `time-period`; levee/wall/protect →
     `levees`. Lower-cased word-stem match, no fuzzy matching;
   - (b) **the student says** (D4 best guess): after Save, a one-line row of chips "the amount of rain", "how long the
     storm lasts", ... (the approved W-ST-variable words, in a new place, so approved-reuse rows needing the owner's
     confirmation of the place) under a new draft prompt row, pre-selected from (a). The student's selection is the
     set. Recorded as an optional field `variables: string[]` on the `question-set` entry (a record change: D4).
3. **The student's own claims widen it.** The variables of starter-made claims attached to the question (FD1's
   reading) join the set.
4. **Fallback.** An empty set (no question, or a question matching nothing and no chip chosen) → today's behaviour:
   every claim of the map in view.
5. **Outcome ids.** The starter's outcome ids (`flooded-area`, `river-stage`) differ from the claim map's
   (`flood-area`); relevance uses causes only. If FD1 maps outcomes, OX reuses FD1's table.

**Where a model would be needed later** (K4; each listed so it is not built by keyword guesswork):
- whether a written question is investigable in this model and well posed (CT 1.1 above Exploring);
- a written question or claim that uses none of the variables' words ("What do people do in a flood?");
- free-text claims written without a starter (FD1 matches starter-made claims only);
- whether a sub-question is relevant to the question;
- reading the reason typed in "Prove me wrong" or a claim's text as evidence of reasoning;
- choosing which of several relevant claims would best move this student's inquiry.

### 4.4 The family

- Today the family raises triads whose target is on the view page; TR-F-07, TR-F-08 and TR-F-16 exist for open
  exploration. Relevance orders triads as it orders cards (they share the per-run card slot).
- "Prove me wrong" is to become family-supported ("we will eventually turn into a family-supported feature"). The seam
  exists (`ProveFrame`, `"card"` only; `"sibling"` designed, not built, 020-PW1). **Not in this plan's units**: the
  family version is a later unit; the open page uses the card.

### 4.5 The Lab tab

- The Lab is the open page's companion by the owner's O4. Its tab row costs nothing until pressed (frame created on
  first press). Hazbot's model-tab tour (R-co-model-tab) fires when an effect claim (ST-F-011 or ST-F-014) has evidence
  and its mechanism claim has none; R-co-link asks for a link when both sides have evidence.
- Relevance adds one rule: when the question's variable set includes `starting-water-level` or `time-period` (the
  mechanisms the Lab shows: water table, permeability), the companion rows are in scope; otherwise they wait for their
  own conditions as today. No new row; the relevance set is one more condition read by the rows' existing gate.
- Default on or typed is D10.

## 5. What the open page needs that the activity pages do not

### 5.1 All three maps

- One page, three maps; each map a view page for posing (F5). Cross-map comparisons are possible only here (the triads
  sheet's flags: "No single page offers what the paths need (open exploration only)").
- Needed: the cap per question, not per map (G12, D6); counterclaims by view page (G9); the run cards' Map chip and
  filter are enough to line runs up by map (RN1, built).

### 5.2 Question-driven relevance

Section 4.3. On activity pages the activity's question is fixed and the page's claims are its own (PA1's own-first
priority). On the open page the question is the student's, so the priority must come from the question.

### 5.3 The claim bank, and how open exploration avoids it

The owner rejected a claim bank for activity pages as "overwhelming or an invitation to cherry-pick". The open page
might seem to need one, because the student sets the agenda. It does not, and this plan builds none:
- **No list of system claims anywhere.** Claims reach the student only as pushed cards (one per run), counterclaims
  (one per visit, once per student) and triads. The five choosable **questions** are questions, not claims, and name no
  answer (they passed the sheet's rule against naming a factor).
- **The sentence starter is a generator, not a bank.** It gives a grammar ("If I increase ... then ... will ...") with
  the model's variables and no direction pre-chosen, so the student composes a claim and commits to a direction.
- **Relevance narrows what is pushed, it is never displayed.** The student never sees "claims relevant to your
  question".
- **The student's own past claims** may be brought into the open page (D8). They are the student's own words, not the
  system's; the owner asked for past claims to stay available ("Past claims should be available in a collapsed
  expandable section").
- **Misconceptions stay unlabelled.** Nothing shows which claims are misconceptions (unit tests already forbid the
  words on the PW1 card).

## 6. Assessment

### 6.1 What the dashboard can rate on the open page today

`floodOffer("open")` makes every open-page record ratable under `ct-rules-2` (reviewed rules, not approved by the
owner). With the built pieces, the open page gives opportunities and items for:
- 3.2 (rely on evidence): `cited-a-run-in-the-thinking-box` (a claim card's version with a completed run in its slot),
  `linked-mechanism-and-effect-with-evidence` (Lab item and flood run on one claim);
- 4.2 (fallacies): `disagreed-with-a-misconception-citing-a-run` — a "Prove me wrong" Save is a cited disagree on a
  misconception statement, so it already counts once G9 is fixed (read, not run: the item needs the counterclaim's
  statement in the offer's union, which holds every counterable claim of every page);
- 1.x, 2.x through runs and settings (pairs differing in one variable, repeated set-ups, the time period varied).

### 6.2 New evidence that matters on the open page

Each is recorded today or by this plan; **none is read by any descriptor yet**. Proposing descriptors and rules is
RP1's; approving them is the owner's (plan 010 K3). This plan names the record sources so RP1's sheet can cite them:

| Evidence | Record source | Indicator it would bear on (RP1 to propose) | Ratable without a model? |
|---|---|---|---|
| Wrote a question | `question-set` `source: written` on `open` | 1.1 (formulate relevant questions) | presence only; quality needs a model (K4) |
| Chose a question | `question-set` `source: chosen` | none (an opportunity taken, not formulated) | — |
| Changed the question after runs | successive `question-set` entries with runs between | 1.1 | presence and order only |
| Posed a sub-question | `sub-question` | 1.1 | presence only |
| Attached a claim with evidence to the question | `claim-attached` (`runs`, `items` with stance) | 3.2, 2.1 when two or more claims with different runs are attached | yes (counts, evidence present) |
| Attached claims to sub-questions | `claim-attached` with `target: subq-<n>` | 2.1 (synthesis) | structure only |
| Refuted a counterclaim | "Prove me wrong" Save (a cited `statement` disagree) | 3.1, 4.2 | yes |
| Revised a claim after a run | a claim's later version, or an "I claim" → "I think" / detach, after a run that followed the earlier version | 1.3 | order only |
| Cross-map evidence | a claim or answer citing runs on two maps (`activeTimePeriod` differs) | 2.1 | yes |

### 6.3 What the dashboard shows that it cannot rate

Best guess: a read-only **"Inquiry" section** on the dashboard for the open page (unit OX7): the questions in order
(text through `redactNames`), each with its sub-questions and the claims attached under it with their evidence chips,
and each claim's versions. No level, no colour ramp (as the systems band, ruling S5). It counts nothing toward a level
until an approved descriptor does.

## 7. Decisions the owner must make

Each: options, best guess, and the reason. "OX-Dn" ids are used in section 8.

- **OX-D1. Which switches make the student's open page.**
  (a) add `notebook=1` and `prove=1` to flood's profile (every flood page), and `companion=lab:a2p5,lab:a3p2` read only
  on the open page (silent elsewhere, as PA2 did for `open-statements`) and in the profile; `context=1` waits for its
  slides' approval; (b) a page-scoped profile (switches on only when `page=open`); (c) keep them typed.
  *Best guess (a).* Notebook and "Prove me wrong" are built for every flood page and their words are approved; a
  page-scoped profile is a new mechanism in `defaults.ts` for no gain.
- **OX-D2. Must a question be set before running?** (a) gate Start; (b) one wordless point by Hazbot at the question
  field when the first run starts with no question in force (a move; it counts against the cap); (c) nothing.
  *Best guess (b).* The owner's e1 ("the robot is a wordless guide") and "urge them": a nudge, never a hold.
- **OX-D3. Attached claims when the question changes.** (a) derived: each attachment and sub-question belongs to the
  question in force at its seq (the latest `question-set` before it on that page); the band shows only the current
  question's claims; earlier questions, with their claims and sub-questions, sit in a collapsed "Earlier questions"
  section (one new draft word row); no record change; (b) write `claim-detached` entries automatically on a change;
  (c) carry attachments over to the new question.
  *Best guess (a).* Exact from the record's order, no new kind or field, and it keeps the student's inquiry history.
- **OX-D4. Relevance from a written question.** (a) keyword table only; (b) the student confirms variable chips
  (approved starter words, new place) pre-selected by the table, recorded as optional `variables` on `question-set`;
  (c) no relevance for written questions (map in view only, today).
  *Best guess (b).* Keyword matching alone mis-reads students' words; the chips make the student name what they will
  vary, which is itself the inquiry move, and need no model. Costs: one draft prompt row, five approved-reuse rows, one
  optional record field.
- **OX-D5. What relevance does to pushes.** (a) relevant claims first; an unrelated claim only when no relevant claim
  is due at that run; (b) relevant only (unrelated never pushed while a question is set); (c) nothing.
  *Best guess (a).* Follows "focus on the current relevant question" while not starving a student whose question maps
  poorly.
- **OX-D6. The 4-move cap on the open page.** (a) per visit of the host page `open` (map switches do not reset);
  (b) per map view visit (today); (c) per question in force within a host visit.
  *Best guess (c).* A map flip is not a new agenda; a new question is.
- **OX-D7. "Prove me wrong" on the open page.** (a) the view page's counterables (the union of its map's pages'
  counterables), PW1's rules unchanged; (b) as (a), restricted to claims relevant to the question in force when a
  question is set; (c) none on the open page.
  *Best guess (b).* A counterclaim should be on the student's agenda; once-per-student means claims already met on
  activity pages do not return.
- **OX-D8. The student's own past claims.** (a) read-only in "Past activities" (today); (b) "Bring here" copies a past
  claim into the open page as a new "I think" with no evidence (version 1 gains an optional `from: claim-<n>`; one new
  draft word row); (c) attach a past claim directly.
  *Best guess (b).* The open page is where a claim can be tested across maps; (c) would mix another page's evidence.
- **OX-D9. Runs from activity pages as evidence.** (a) no (today); (b) shown read-only in "My runs" under a filter;
  (c) attachable.
  *Best guess (a).* The owner's G3 ruling 3 keeps runs on two pages as separate evidence, never joined; the open page
  lets the student re-run any set-up.
- **OX-D10. The Lab tab on the open page.** (a) on by default (both setups); (b) typed (today); (c) shown when
  relevance names `starting-water-level` or `time-period`, or when R-co-model-tab fires.
  *Best guess (a)* (via OX-D1 (a)). Labels are approved; the frame is lazy; (c) hides a tool the student should be able
  to find.
- **OX-D11. Arrival.** (a) a5p5's "Next page" leads to `open`, and `open` has no Next page; (b) the open page stands
  alone, reached by a link the teacher gives (today).
  *Best guess (a).* It makes the open page the module's culmination, as the owner's "key target". It changes
  `FLOOD_PAGE_ORDER`, so it is the owner's.
- **OX-D12. A close.** (a) none: the question band with its attached claims is the student's answer (today); (b) a
  "My answer" claim attached to the question as a culminating act (new words, new form); (c) a summary in the wide
  notebook.
  *Best guess (a) now; (c) later*, after the owner has used the open page.
- **OX-D13. Adopting a pushed statement as one's own claim** ("make this my claim" on an answered card). (a) no; (b)
  yes, as a new card in the student's words. *Best guess (a).* Approved statement words are never copied into the
  record (CQ1's rule), and the owner wants the student to make claims themselves.
- **OX-D14. A wordless open-page tour (`tour-open`)**: the question field, the time-period buttons, the notebook, the
  Lab tab. (a) yes, behind `tour=1`; (b) no. *Best guess (a)*: no new words (OD11's rule).
- **OX-D15. The dashboard's "Inquiry" section** (6.3). (a) yes, display only; (b) wait for RP1's descriptors.
  *Best guess (a).*

## 8. Units

Rules for every unit (plan 020, "Rules for every unit"): unit and jsdom tests gate while building; **browser specs
run once per unit, at the end, and only those named**; no more than 2 units in the browser queue at once
(`tools/e2e/run-queue.sh`, its lock). Each unit works in its own worktree cut from `flood-engine`, writes
`docs/completion/021-<unit>.md`, and is merged under the owner's standing "merge each as it finishes" once green.

**Pins (every unit):** replay sha1 `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`; H2
`2e0a44345d75a0e30c66e09d50363f484d166b5e` (command as in `docs/completion/020-CL1.md`, "Gates", into a fresh
`<unit>-root`; `final-root` untouched). A unit that moves either bails out.

**Common gates (every unit):** `node scripts/pedagogy-{surface,scaffold-wording,glosses,situations,affordances,dependencies,questions}.mjs --check`
exit 0 each; tsc `--noEmit` exit 0 in `packages/contracts`, `packages/reporting`, `packages/sim-host`,
`packages/stage`, `apps/activity`; vitest passes in all five with no existing test edited except named, listed edits;
`npm run -s test:scripts` 0 failures.

### OX2 — the question in force (D3)
- **Depends on:** OX-D3. Nothing unbuilt.
- **Files:** `apps/activity/src/evidence/question.ts` (a pure `questionInForceAt(entries, page, seq)`), 
  `apps/activity/src/evidence/claims.ts` (folds read it), `apps/activity/src/features/claim-cards.ts` (`underQuestion`
  filters by the question in force; an "Earlier questions" `details`), the wording row in
  `docs/pedagogy/store/authored/scaffold-wording-flood.json` (draft).
- **Done when:**
  - new `apps/activity/src/evidence/question-binding.test.ts`: on a synthetic `open` record — written "Why does the city
    flood more?", claim-1 attached to the question, Change question → chosen `a3`, claim-2 attached — `claims.status()`
    gives `underQuestion` deep-equal `["claim-2"]` and `earlierQuestions` deep-equal
    `[{source: "written", text: "Why does the city flood more?", claims: ["claim-1"], subQuestions: []}]`;
  - on activity pages nothing changes: `evidence/claims.test.ts`, `features/claim-cards.test.ts`,
    `features/question.test.ts` pass UNEDITED;
  - `EVIDENCE_KINDS` length equals its value at the unit's base (no new kind; no new field on any entry);
  - browser (once): new `e2e/ox2-question-history.spec.ts` passes; `cq1-question`, `cl1-claims` pass UNEDITED.

### OX3 — relevance (D4, D5's input)
- **Depends on:** OX-D4. Reads FD1's matcher if merged (for claim variables); else claim-map `causes` only.
- **Files:** new pure `apps/activity/src/features/open-relevance.ts` and test; new authored
  `docs/pedagogy/store/authored/question-variables-flood.json` (PROPOSED) and its generator check in
  `scripts/pedagogy-questions.mjs`; with D4 (b): the chips in `features/question.ts`, the optional `variables` field
  on `question-set` (contracts `evidence.ts`, checked on append and import), rows `W-CQ-vars-*`.
- **Done when:**
  - `relevantClaims` for each chosen question equals exactly the statements whose `pages` meet that activity's pages
    (test asserts the five lists, computed from `FLOOD_STATEMENTS` and `FLOOD_QUESTION_PAGES` in the test);
  - a fixture table in the test of at least 10 written questions with their exact expected variable sets (e.g.
    "Do levees make floods worse downstream?" → `["levees"]`; "What do people do in a flood?" → `[]`), all passing;
  - an empty set gives `null` (the caller's fallback), asserted;
  - a record with no `variables` field reads exactly as today (`features/question.test.ts` UNEDITED);
  - two runs of the generator give identical bytes;
  - browser (once): new `e2e/ox3-relevance.spec.ts` (write a question, see the chips pre-selected, confirm, the entry
    holds `variables`); `cq1-question` UNEDITED.

### OX4 — Hazbot on the open page (D2, D5, D6, D7)
- **Depends on:** OX3; FD1 merged; OX-D2, D5, D6, D7.
- **Files:** `engine/external/flood-situations.ts` (`floodClaimOrder` on `open:<map>` reads relevance),
  `engine/external/flood-scheduler.ts` (the cap's counting unit on the open page), `features/prove.ts` and `main.ts`
  (mount "Prove me wrong" with the open view's page), a situations row for D2's point (wordless), FD1's fade read on
  view pages.
- **Done when:**
  - `floodCounterable("open:past")`, `floodCounterable("open:present")` and `floodCounterable("open:future")`
    deep-equal the sorted unions of 020-PW1's per-page table over each map's pages: past
    `["ST-F-002","ST-F-005","ST-F-006","ST-F-009","ST-F-010"]`, present `["ST-F-009","ST-F-015","ST-F-020"]`, future
    `["ST-F-015","ST-F-029"]` (a difference is a bail-out, section 10; PW1's rule is not changed);
    **Correction (2026-12-09, after OX4; accepted by the coordinator):** the lists above predate unit CG2 (merged at
    `95cced2`), which added the misconception claim records ST-F-012 (a2p6), ST-F-016 (a3p4, a5p4) and ST-F-017 (a3p4,
    a5p2) to PW1's per-page table (named edit in `engine/external/flood-prove.test.ts`). The union rule is unchanged;
    measured on the merged tree (`engine/external/open-hazbot.test.ts`): past
    `["ST-F-002","ST-F-005","ST-F-006","ST-F-009","ST-F-010","ST-F-012"]`, present
    `["ST-F-009","ST-F-015","ST-F-016","ST-F-017","ST-F-020"]`, future `["ST-F-015","ST-F-016","ST-F-029"]`
    (`docs/completion/021-OX4.md`). These are the lists in force;
  - `tools/audit/paths-offline.audit.ts` rerun: the a1p7…a5p5 rows of `tools/audit/out/paths-offline.json` are
    byte-identical to the base's; the open rows are reported in the note;
  - unit tests on synthetic open records (stated for the best guesses; a different answer changes only the expected
    counts, which the note records with the answer): with a written question whose variables are `["levees"]`, the
    run's card is a levees claim when one is due; flipping maps three times with no new question delivers at most 4
    moves in the host visit (D6 (c)); a new `question-set` restarts the count; a run started with no question in force
    produces one point at the question field, and only one per visit (D2 (b));
  - every existing flood scheduler, situations and prove test passes UNEDITED except named edits listed in the note;
  - browser (once): `open-posing`, `flood-open-statements`, `pw1-prove`, `pa1-budget` UNEDITED; new
    `e2e/ox4-open-hazbot.spec.ts` (a counterclaim posed on `open:past` after a completed run).

### OX5 — the switches and the Lab tab (D1, D10, D14)
- **Depends on:** OX-D1, D10, D14.
- **Files:** `apps/activity/src/defaults.ts`, `features/companion.ts` (silent off the open page), a `tour-open` script
  (wordless), `defaults.test.ts` (named edits).
- **Done when:** `/?sim=flooding-model&page=open` with the dev server's profile shows the notebook, the question field
  and the Lab tab row, with no `*Refused` key in `window.__hazbot`; on a2p1 the profile gives no `companionRefused`;
  the Lab-span-as-run question (4.1) is measured and stated; browser (once): `defaults-on`, `companion`, `m-lab`,
  `flood-open`, `nb1-notebook` UNEDITED (or named edits for profile counts only).

### OX6 — the student's past claims (D8)
- **Depends on:** OX2, OX-D8.
- **Done when:** "Bring here" on a past claim appends version 1 of a new claim on `open` in the `think` form with
  `from: "claim-<n>"`, no evidence; the original is unchanged; a record without `from` reads as before
  (`evidence/claims.test.ts` UNEDITED); browser (once): `cl1-claims` UNEDITED plus new `e2e/ox6-bring-here.spec.ts`.

### OX7 — the dashboard's Inquiry section, and the approved descriptors (D15; RP1)
- **Depends on:** OX2; RP1's sheet answered by the owner (descriptors are built only once approved).
- **Done when:** on a synthetic open-page fixture the section lists the questions in record order with their claims
  and sub-questions (exact text asserted after `redactNames`); no level or ramp colour appears in it (asserted as G8's
  systems band); each approved descriptor fires exactly on its listed synthetic entries; `ct-report` and
  `g2e-linked-report` UNEDITED; the replay pin unchanged; browser (once): `g6-dashboard`, `g8-dashboard` UNEDITED plus
  the section's spec.

### OX8 — arrival and the journey milestone (D11)
- **Depends on:** OX2–OX6 merged; OX-D11.
- **Done when:** new `e2e/ox-open-journey.spec.ts` passes on the profile, once: a5p5 → Next page → `open` (if D11
  (a)); the deck (for a fresh record); a written question with chips; a run on present and one on past; an "I think",
  evidence, "Make this a Claim", attach to the question; a pushed card answered; a "Prove me wrong" Save citing a run;
  Change question, and the first question with its claim in "Earlier questions"; no page error; `page-change` and
  `flood-open` UNEDITED (or a named edit to `FLOOD_PAGE_ORDER`'s pinned list under D11).

**Order and parallelism:** OX2, OX3 and OX5 can start at once (after their decisions). OX4 follows OX3 and FD1. OX6
follows OX2. OX7 follows OX2 and the owner's answers on RP1. OX8 is last.

**Browser budget:** 8 queue runs in all, one per unit at its end (OX2–OX8, plus one re-run allowance for the
milestone); 6 new specs (`ox2-question-history`, `ox3-relevance`, `ox4-open-hazbot`, `ox6-bring-here`, OX7's, 
`ox-open-journey`); at most 2 units in the queue at once. Plan 020's wave 3 then runs one consolidated browser pass.

## 9. Boundaries — do not

- Build a claim bank, a list of claims to choose from, or any display of "claims relevant to your question".
- Label a claim as a misconception anywhere a student can see.
- Show a level, a rating or the dashboard to a student (plan 010).
- Call a model, send a record anywhere, or spend money (K4 unanswered).
- Change approved wording; every new student-facing word is a draft row for the owner, and approved words in a new
  place are approved-reuse rows awaiting the owner's confirmation of the place.
- Copy approved statement words into the record or into a student's claim.
- Change a rule on activity pages: everything here is scoped to `page=open` unless a decision says otherwise.
- Write a second claim matcher beside FD1's.
- Move replay or H2; re-pin anything.
- Download anything, push, or touch `final-root`.

## 10. Bail-outs (bail out and report — do not decide)

- Replay or H2 moves: bail out and report — do not decide.
- A change meant for the open page changes any activity page's pushes, counterclaims or offers (the audit's
  a1p7…a5p5 rows differ): bail out and report — do not decide.
- Relevance needs a judgement no approved table or the student's own choice gives (e.g. ranking among relevant
  claims by content): bail out and report — do not decide.
- A decision needs a new entry kind not named in section 7: bail out and report — do not decide.
- Any nonzero spend, or a model call: bail out and report — do not decide.
- FD1's matching contradicts section 4.2's use of it (e.g. it fades by page, not by claim): bail out and report — do
  not decide.
- `floodCounterable` on a view page differs from the union in OX4's metric: bail out and report — do not decide.

Everything else that fails fails with an honest diagnosis in the unit's note and does not block the next unit.

## 11. Rejected options (so they are not re-proposed)

- **A claim bank on the open page** — the owner's ruling ("overwhelming or an invitation to cherry-pick").
- **A model reading the written question now** — K4 unanswered; no spending.
- **Fuzzy or embedding text matching for relevance** — not checkable without judgement, and a model in disguise.
- **Gating runs on a question** (D2 (a)) — a hold; the owner wants the student urged, not stopped.
- **A new `question` field on `claim-attached`** (for G4) — the question in force is exact from the record's order.
- **Auto-detaching on a question change** (D3 (b)) — writes entries the student did not make.
- **Counting the cap per map view** (today) — a map flip is not an agenda.
- **Joining runs from activity pages with open-page runs as one comparison** — the owner's G3 ruling 3.
- **A page-scoped defaults profile** (D1 (b)) — a new mechanism for what silent-elsewhere already gives.
- **Making `open` a tenth entry of `pages.json`** — measured in 018-P2 (23 pedagogy-check problems); plan 019 rejected it.
- **The family "Prove me wrong" in this plan** — a separate unit after the owner sees the card on the open page.
- **Adopting pushed statements as the student's claims** (D13 (b)) — copies approved words; the student should write.

## 12. Not verified

- Nothing here was run. G9 ("Prove me wrong" never fires on `open`) and G12 (the cap resets per map) are read from code
  (`features/prove.ts` line 528, `engine/external/flood-situations.ts` 305–327 and 425; `sims/flooding-model/open-view.ts`
  header; 020-PA1 "each map is a separate view page, so a separate visit").
- Whether a Lab span counts toward the per-run budget (4.1).
- The open page with `notebook=1` and the Lab companion together was never run (020-NB1 "Not verified").
- The question band beside the Lab tab row at 1280×800 was never pictured.
- FD1, RP1, CG1 and CC1 had committed nothing when this was written; section 4.2 assumes FD1's described scope.

## 13. Draft goal statement for the build (governed by this plan; ≤ 3,900 characters)

```
# GOAL — OX2 → OX3 → OX5 → OX4 → OX6 → OX7 → OX8

Build the open flood page so the student sets the agenda — their question, their claims, their evidence — with Hazbot's pushes and counterclaims following that question, per plan 021.

Repo hazbot, branch flood-engine (one worktree per unit). Venue: ?sim=flooding-model&page=open. Preconditions: replay 2ba4fae3a1b1…, H2 2e0a44345d75…; FD1 merged before OX4; the owner's answers to OX-D1…D15 recorded in plan 021.

**Read before starting:** docs/plans/2026-12-09-021-feat-open-exploration-plan.md, "Start here". The plan governs; where this statement and the plan differ, the plan wins.

Discipline: unit and jsdom tests gate while building; browser specs once per unit at the end, only those named; ≤2 units in the browser queue; completion note per unit; named edits only; merge each as it finishes.

Completion metrics: per unit, plan 021 section 8 "Done when", verbatim. Every unit: replay and H2 equal their pins; pedagogy checks, tsc, vitest, test:scripts green.

Boundaries: plan 021 section 9.

Bail-outs: plan 021 section 10 — bail out and report — do not decide.

An honest failure is a completion note that says what was tried, what was measured, and where it stopped.
```

## Owner's answers (2026-12-09, verbatim, from the decisions review page)

> Decisions review: answers (untouched items = best guess)
> OX-D7: best guess "The map's counterable claims, limited to the question's relevant claims" — NOTE: But also open to previously tested/substantiated claims that are in some way (can be tangentially) associated with the current claims/question. These are for testing the student's understanding and ability to wield evidence -- revisiting former claims can reinforce understanding and make the proving /contesting process easier.
> OX-D11: CHANGED to "Stands alone, reached by a teacher's link (today)"
> OX-D13: CHANGED to "Yes, as a new card in the student's words" — NOTE: Pushed cards should be able to be testable as well -- a student may wonder or not know about a pushed claim and want/need to test it out.

**All other OX decisions take their best guess.** That covers OX-D1 to D6, D8 to D10, D12, D14 and D15.

How the orchestrator reads the three answers:
- **OX-D7 (b), widened.** The counterclaims considered on the open page are of two kinds:
  - claims relevant to the question in force;
  - claims the student has already tested or substantiated (a stance with evidence, or an attached claim) that are associated, even tangentially, with the current question or claims. "Associated" means sharing a variable or outcome in the claim map, or a counterpart pair.
  - Purpose: test the student's understanding and use of evidence; revisiting reinforces it.
  - This belongs to OX4.
- **OX-D11 (b).** The open page stands alone. `FLOOD_PAGE_ORDER` is unchanged, and OX8 drops the "Next page → open" part.
- **OX-D13 (b), widened.** A pushed card can be turned into the student's own card in their own words. It must also be *testable*: a student who answered Wonder, or doesn't know, can take it up as an "I think" to investigate.
  - Best guess: a "Test this" control on an answered pushed card creates an "I think" card with an empty text box, prompted to put the idea in their own words. It is linked by an optional `from: <statement id>`.
  - Approved statement words are never copied into the record (CQ1's rule).
  - The new label is a draft row.
  - The record's new optional field is checked.
  - This belongs to a new unit, OX9, which applies on activity pages too.
