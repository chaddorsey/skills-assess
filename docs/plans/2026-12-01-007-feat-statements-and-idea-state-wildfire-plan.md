---
title: "feat: statements students can agree with, refute or test, and idea-level learner state — wildfire first"
type: feat
status: draft for the owner's review; nothing executed; not approved
date: 2026-12-01
---

# feat: statements and idea-level learner state, wildfire first

**This is a draft.** It was written on 2026-12-01 at the owner's request, in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main` (after merge `f0a272b` brought in plan 006's
outputs). It governs nothing until the owner approves it and answers the decisions in "Owner decisions
needed first". Plans 001–006 and their amendments stay in force.

**The goal in one sentence:** on the wildfire page, let the page pose a short statement drawn from plan
006's statement bank, let the student agree and support it, disagree and refute it, or wonder and test
it, record that response with its cited run and assistance state, and derive per-idea learner state from
the record, with no score and no verdict.

**What this plan does not do.**
- It does not touch flood or Connected Bio. `docs/pedagogy/FRAMEWORK.md` part 4 ("Scope") shows the
  framework is realisable today only on wildfire.
- It builds no family behaviour: the family's signs are plan 002's and live on branch `family`.
- It calls no model API.
- It never operates the simulation (owner decision 4).

## Start here

Read in this order:

1. This file: "What already exists" and "Owner decisions needed first".
2. `docs/pedagogy/FRAMEWORK.md`, parts 3 (the ladder), 5 (the three responses), 6 (tracking) and 7
   (choosing what to pose).
3. `docs/pedagogy/GAPS.md` §1 ("All three simulations", "Wildfire") and §3 (the unit order this plan
   refines).
4. `docs/pedagogy/wildfire-model/SCAFFOLDS.md`: the eleven cards, their statements and the gaps per page.
5. `docs/pedagogy/store/statements.json` (the `ST-W-…` and `ST-X-…` statements),
   `store/misconceptions.json` (`MC-W-…`, `MC-X-…`, their `tested_by`) and `store/knowledge.json`
   (`K-LP-W-…`).
6. `packages/contracts/src/engine.ts` (`LearnerState`, `INTENT_NAMES`, `ENGINE_TARGET_KINDS`,
   `ASSISTANCE_STATES`) and `packages/contracts/src/evidence.ts` (`ThinkingEntry`, `ElicitationEntry`,
   `EvidenceRef`).
7. `docs/pedagogy/store/authored/family-signs-read.md`: what the family can do today, and where.

## What already exists (state on 2026-12-01, `main` at `f0a272b`)

| Need (from plan 006) | What exists | Where |
|---|---|---|
| A student claim that cites a run | The thinking box: `ThinkingEntry` versions with `evidence: EvidenceRef[]` (`run`, `runPoint`, `graph`, `snapshot` kinds), `assistance`, `ideaSource`, `kept` | `packages/contracts/src/evidence.ts`; `apps/activity/src/features/thinking.ts`; mounted only with `engine=causal` (`apps/activity/src/main.ts` line 93) |
| A question asked and its answer, append-only | `ElicitationEntry`: one entry when asked, a second when answered, sharing `questionId` | `evidence.ts` |
| A learner state derived from the record | `LearnerState` (process, reasoning, claim, noticing, help, evidence), merged across pages, with a no-score test | `apps/activity/src/engine/state/`, `state/no-score.test.ts` |
| An intent to surface a rival idea | `rival` is in `INTENT_NAMES` | `engine.ts` |
| A target that is an idea | `idea` is an `ENGINE_TARGET_KIND`; "No target of kind `idea` exists yet" | `engine.ts` |
| The ladder, budget, fading, assistance states | Rungs 0–7, `LADDER_RUNGS`, budget, quiet interval, episode, fade | `apps/activity/src/engine/ladder/` |
| Statements, nodes and tests | 135 statements; 64 knowledge and 84 misconception nodes; `tested_by` per simulation; every one `inferred` wording, unreviewed | `docs/pedagogy/store/` |
| Family signs with words | A debug handle on branch `family` (`bb9585f`), not dispatcher actions, not on `main` | `family-signs-read.md` |
| Saved runs | Plan 005: approved, **not executed** | `docs/plans/2026-11-30-005-…` |

So "run as a target" (GAPS.md §3, unit 2) is not needed for this plan: a response cites a run the way the
thinking box already does, through an `EvidenceRef`. Hazbot pointing at a run is a later need.

## Owner decisions needed first

These are the owner's. No unit that depends on one starts until it is answered and recorded here, dated.

- **E1. Wording gate.** Every statement shown to a student, and every card's ask or tell wording, is
  plan 006's own and unreviewed (`statements.json` `_about`; GAPS.md §4 Q6). Proposed: the owner and one
  teacher review the wildfire set (47 `ST-W` and 6 `ST-X` statements) in a review sheet produced by unit
  T0. Only approved wording enters the code. Agree, or name another reviewer?
- **E2. Question capture.** Should the Hazbot page host the curriculum's questions (GAPS.md §3 unit 0)?
  This plan proceeds **without** them: wildfire's `shown-by` triggers then come only from simulation
  set-up and outcome patterns (engine facts), not from answer choices. Confirm, or ask for a question-capture
  unit first.
- **E3. Who shows the words until the family is on `main`.** Proposed: the page shows the statement in the
  prompt area. A family member holds it on a sign once plan 002's sign actions are dispatcher actions on
  `main` (unit T6 is that switch). Confirm, or wait for the family?
- **E4. Which pages first.** Proposed: **A2P5 (slope)**, then A2P4 (wind) and A2P3 (drought).
  - A2P5 has the Task 25 codebook counts (gravity 15, oxygen at the top 22, fuel at the top 88, of 500
    coded responses).
  - Its `tested_by` experiment (a spark at the base and at the top) works with existing actions.
  - Three of four think-aloud students did not understand slope.

  Confirm, or choose others?
- **E5. Does posing a statement use the `rival` intent**, or a new intent `pose`? Proposed: `rival` for
  misconception statements, and `compare` for knowledge statements set beside a rival. No new intent unless
  the owner asks.
- **E6. Tells.** May a rung-7 `tell` state content? This plan's ladder for statements stops at `ask`,
  which needs no decision. Recorded because GAPS.md §4 Q5 asks it.

## Units

Model and orchestration follow plan 004's convention. The orchestrator verifies each unit's claims before
the box is ticked, and each unit writes `docs/completion/T<n>.md` with a "Not verified" section.

- [ ] **T0: Wording review sheet.**
  - **What:** a script generates `docs/pedagogy/review/wildfire-statements.md` from `statements.json` and
    `scaffolds.json`. For each wildfire statement it gives the id, words, node, pages, the responses it
    supports and the card's leads-to text, plus each card's ask wording. It adds an empty "decision" column
    (approve / edit to … / drop).
  - **Owner work:** the owner and teacher fill it in.
  - **Script work:** a second script reads the filled sheet and writes
    `docs/pedagogy/store/approved-statements.json` with each decision, the new wording if edited, the
    reviewer and the date.
  - **Done when:** the generator is byte-stable on two runs, and the reader rejects a sheet whose decision
    cell is blank.
  - **Depends on:** E1.
- [ ] **T1: Statements as engine targets of kind `idea`.**
  - **What:** a generated contracts table, `packages/contracts/src/statements/wildfire.ts`, holding
    **approved** statements only (id, words, node id, node kind, pages, responses). Generated by a script
    from `approved-statements.json`. Contracts holds types and tables only (K4). `ENGINE_TARGET_IDS` gains
    an `idea` id per approved statement.
  - **Done when:**
    - the table regenerates byte-identically;
    - `npx tsc --noEmit` exits 0 in `packages/contracts`;
    - a test fails if a statement in the table is not `approve` or `edit` in `approved-statements.json`.
- [ ] **T2: The statement entry in the record.**
  - **What:** a new entry kind `statement`, modelled on `ElicitationEntry`: one entry when posed
    (`statementId`, presenter, `supportSeq`) and one when answered. The answer has `response` (`agree`,
    `disagree` or `wonder`), `evidence: EvidenceRef[]` (required for agree and disagree), `prediction` (text
    and frame, required for wonder before any run), and `assistance`. Old records still read (the
    `upgrade.ts` pattern).
  - **Done when:**
    - contract tests for each shape pass;
    - a fixture with one statement posed and answered three ways replays to identical record bytes;
    - existing fixtures under `fixtures/wildfire-model/` are unchanged with `HAZBOT_WRITE_FIXTURES=1`
      (`git diff --exit-code`).
- [ ] **T3: The statement card on the wildfire page.**
  - **What:** a card in the prompt area (presenter `activity`; the page asks, owner decision 15) shows the
    approved words and three buttons.
    - Agree or Disagree opens the thinking box's evidence-slot picker; the student must cite a completed
      run. With no completed run, the card says so and offers Wonder.
    - Wonder opens a prediction frame ("If I ____, then ____ will ____ because ____") and records it before
      the next run starts.
    - Nothing presses a simulation control.
  - **Done when:** an e2e spec on A2P5 shows these and the record holds them:
    - posing ST-W for "fire spreads faster downhill" (or its approved successor);
    - answering Wonder, running base and top, and answering Disagree with that run cited;
    - the expected `statement` entries in order;
    - no `action-dispatched` of tier `operate`.
- [ ] **T4: Idea-level learner state.**
  - **What:** `LearnerState` gains `ideas`: per node referenced by an approved statement, the list of
    evidence items. Each item has seq, page, assistance and polarity (supports, refutes, prediction,
    neither). It is derived from the record by a pure function, like the rest of the state.
  - **Rules:**
    - no number on a node;
    - an unobserved node is `not observed`, not empty-and-low;
    - agreeing with a misconception statement is evidence of the response, never a diagnosis;
    - a single set-up pattern (T5) adds an item of polarity `neither` and kind `shown-by`, never a diagnosis.
  - **Done when:**
    - the no-score test is extended to `ideas` and passes;
    - replaying T3's fixture yields the expected `ideas` (a test with the literal expected value);
    - merging across pages keeps the list (a test).
- [ ] **T5: Shown-by from engine facts, and the choice of what to pose.**
  - **What, first part:** plan 006's wildfire `shown-by` edges whose observable is a set-up or outcome
    pattern (for example, two sparks in the same zone, or sparks only at the top) become predicates over
    engine facts.
  - **What, second part:** a policy row in `apps/activity/src/engine/policy/` poses a statement (intent
    `rival` or `compare`, E5). It follows FRAMEWORK.md part 7:
    - only a statement whose node has a usable `tested_by` on this page;
    - prefer a knowledge–misconception pair joined by `competes-with`;
    - at most one per page visit;
    - never during a run;
    - inside the existing budget and quiet interval.
  - **Done when:**
    - replaying the E9 replay fixture (`docs/completion/E9-replay.json` style) twice chooses the same
      statements at the same seqs;
    - a test shows no statement is posed while a run is open;
    - a test shows a statement whose `tested_by` is `none_possible` here is never chosen.
- [ ] **T6: Family holds the sign (gated on plan 002).**
  - **What:** when the family's sign calls are dispatcher actions on `main`, the poser of an approved
    statement switches from the page to a family member holding a sign with the words (owner decision D6:
    signs carry words). A student's pick of a sign, `family.signPicked`, is recorded as the statement
    response's opening.
  - **Gate:** this unit does not start until plan 002's integration has landed those actions on `main`. If
    it has not by the time T5 is done, the unit is recorded as not started and the plan closes without it.
  - **Done when:** the T3 spec passes with the family as poser and the record names the sibling.
- [ ] **T7: Teacher-visible summary (read-only).**
  - **What:** the inspector (`apps/activity/src/features/inspector/`) gains a tab listing, per idea node, its
    evidence items with assistance states, and the statements posed and answered. It is read-only, with no
    score and no verdict; it is plan 006's FRAMEWORK part 8 ("what stays with the teacher") in its smallest
    form.
  - **Done when:** the inspector spec shows the T3 fixture's ideas with their seqs.

## Order and parallelism

E1–E5 → T0 (sheet) → owner review → T1 → T2 → (T3 · T4) → T5 → T7, and T6 when its gate opens. T0 can
start as soon as E1 is answered; T2's contract work can be drafted in parallel with the review, but no
statement words enter the code before the review is done.

## Completion metrics (checkable without judgement)

- Gates A, B and C as plan 004 defines them pass, on the final commit:
  - `npx tsc --noEmit` in four packages;
  - Vitest in four packages;
  - `node --test scripts/*.test.mjs`;
  - `node scripts/check-no-notify.mjs`;
  - the fixture tests with `git diff --exit-code -- fixtures/wildfire-model`.
- `node scripts/pedagogy-check.mjs` exits 0 (plan 006's stores are not broken by this plan).
- Every statement in `packages/contracts/src/statements/wildfire.ts` is `approve` or `edit` in
  `approved-statements.json` (T1's test).
- The T3 e2e spec passes three times in a row on A2P5.
- The no-score test covers `ideas` and passes.
- No `action-dispatched` entry of tier `operate` in any fixture or spec record (a test over the fixtures).

## Boundaries — do not

- Put any statement or card wording on screen that is not `approve` or `edit` in
  `approved-statements.json`.
- Mark any response right or wrong, show a verdict, or compute a score for a node.
- Operate the simulation, or let a response, a policy row or the family press a control.
- Change flood or Connected Bio behaviour; touch `packages/stage/`, `docs/design/family/`, the family
  worktrees, or branch `family`.
- Call a model API, spend money, or send records anywhere.
- Change plan 006's stores by hand. They are regenerated by their scripts; any change goes into the authored
  files with a note.

**Bail out and report, do not decide:**
- the review (E1) rejects more than half of the A2P5 statements;
- a statement response cannot cite a run without changing the thinking box's recorded shape for
  existing entries;
- a unit would need Hazbot to operate the simulation;
- a fixture's bytes change for a reason not in this plan.

An honest failure is a completion note that says what was tried and what happened.

## Rejected options

- **A separate overlay store for idea state** (plan 006 GAPS.md §3 unit 3 as first written). Rejected:
  the engine already derives `LearnerState` from the record as a pure function. A second store would be a
  second source of truth. Idea state is a new element of `LearnerState` instead (T4).
- **Flood or Connected Bio first.** Rejected: neither can realise the ladder above indicate, flood derives
  no facts, and Connected Bio derives no runs (FRAMEWORK.md part 4). They need GAPS.md's flood and
  Connected Bio units first, which belong to a later plan.
- **Wait for the family before posing any statement.** Rejected as the default (E3): the page can pose
  statements now, and the family takes over in T6 when its actions land. The owner may choose to wait.
- **A "run as a target" unit before statements.** Rejected: a response cites a run through the existing
  `EvidenceRef`; Hazbot pointing at a run is a separate, later need (GAPS.md marker
  `saved-run comparison (plan 005)`).
- **Statements phrased by a model at run time.** Rejected for this plan: model use is governed by the
  requirements document §4.6, and the wording gate (E1) requires fixed, reviewed words.
- **Posing every statement a page has.** Rejected: FRAMEWORK.md part 7 says pose rarely, and the HASBot
  finding is that repeated statements irritate (`docs/research/pedagogy/3-publications.md`).

## Risks

- **The review may change much of the wording.** T1 reads only approved words, so later units are
  insulated; the A2P5 bail-out covers the extreme.
- **The thinking box's evidence picker may not suit a statement card.** T3 then records the gap. It does
  not reshape existing entries (bail-out).
- **The family's integration may slip.** T6 is gated and optional, so the plan closes without it.
- **Few statements may be posed** once the part 7 rules apply (usable tests, one per visit). That is
  intended. T5's replay shows the actual rate, which is a finding for the owner.
