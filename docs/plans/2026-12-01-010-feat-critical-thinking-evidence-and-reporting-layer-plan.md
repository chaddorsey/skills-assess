---
title: "feat: a reporting and evidence-weighing layer for critical thinking, above any one activity or simulation — evidence packets, automatic levels, a sample teacher dashboard and learner card"
type: feat
status: approved by the owner on 2026-12-01 with the rulings in "Approval and rulings", which change the draft's design and units; nothing executed
date: 2026-12-01
---

# feat: critical thinking evidence and a reporting layer above the activities

**Approved by the owner on 2026-12-01; "Approval and rulings" below wins wherever it differs from the older text.** Written as a draft 2026-12-01 at the owner's request ("draft plan 010"), by the session
orchestrating plan 007 (Fable 5.2), in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, worktree
`~/.hazbot-worktrees/statements`, branch `statements`. It governs nothing until the owner approves it
and answers "Owner decisions needed first". Plans 001 to 009 and their amendments stay in force.

**The goal in one sentence:** build a layer that sits above any one activity or simulation, reads their
records, gathers the evidence bearing on each indicator of the Carnegie–ETS critical thinking
progression, weighs it into an automatically assigned level with its evidence attached, and shows a
teacher that level, its evidence and its change over time on a sample dashboard and learner card.

**What this plan does not do.**
- It shows nothing to a student.
- It does not change the learner state or plan 007's no-score rule (see K1).
- It does not design free-answer questions with a basis and a certainty; the owner said that "will take
  some brainstorming and iteration" (see "Left for brainstorming").
- It does not do human coding or measure reliability; the owner deferred that, and the evidence packets
  are built to be the way in when it is taken up.
- It makes no live call to a model and spends nothing until decision K4 is answered.
- It builds no new run or fact derivation for flood or Connected Bio; it inventories what they can
  evidence (unit C1) and builds extractors only for what their records already hold.

## Approval and rulings (2026-12-01)

**How the approval was given.** After the draft was written the owner shared a conversation of
2026-11-24 with Amy Pallant about how inquiry with an Earth-science simulation should play out and be
measured. The orchestrator collated it, set it against the system, and proposed five moves and 21
rulings on a private review page. The owner ruled on all 21 and then told the session "ruled on the
rulings page now". The full account, the proposal and the rulings table are in
`docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md`; the answers as stored are in
`docs/pedagogy/review/answers-2026-12-01-systems/`. **Read that document before any unit.** The
rulings, quoted:

| Ruling | The owner's choice | The owner's note |
|---|---|---|
| S1. What are the measures for? | "Something else (say in the note)" | We want to measure both -- critical thinking is important to establish as a crosscutting measurement goal. Also, we are interested in concepts such as reasoning within a system. For these, we should have both held up as end metrics; but fair tests are definitely not the only metric for students' progress or their critical thinking, yes. |
| S2. What makes evidence credible? (Move 1) | "Adopt fit between evidence and claim" (recommended) |  |
| S3. How high can a fair test alone take a student? (Move 2) | "Adopt: fair testing alone stops at Analyzing" (recommended) |  |
| S4. Can exploration count against a student? (Move 3) | "Adopt all four" (recommended) |  |
| S5. An Earth-systems reasoning profile in plan 010? (Move 4) | "Include it as evidence only, with no levels" (recommended) |  |
| S6. Who shapes the systems lens and flood's statements? | "You review both; involve Amy later" |  |
| S7. May the engine answer a set-up with a statement about procedure? (Move 5, plan 007 unit T5, running now) | "Leave T5 as planned" | This is intended more as a lean toward the evidence-only recording, but with a caveat: if a student has clearly noted a desire to test a claim or provide evidence toward or against something in particular, it may behoove us to make statements about procedure; that's a different prospect than doing it out of the blue or as a matter of course, though. Please modify accordingly or ask more questions. |
| S8. Preconceptions before the first run? | "Lift it everywhere" | Let's play out what this looks like — we may need to have a pre-simulation introduction or overlay; we will want to experiment with this as a switch, and link it to our understanding of what the student knows as an input to our later responses and measurements. |
| S9. Help by consent | "Note it for a later plan; not in plan 010" (recommended) |  |
| S10. Where does plan 010 build first? | "Both: wildfire as drafted, and flood designed from the systems lens, rated on the same rubric and rule set" (recommended) | Meaning that both get both — wildfire and flood both get critical thinking and systems reasoning. |
| S11. Flood's statements | "Put flood's statements on a review page for approval, as wildfire's were" (recommended) |  |
| S12. Record this in the repository? | "Record sections 1 to 7 and these rulings in docs/pedagogy/, as on this page" (recommended) |  |
| S13. Units 16 and 17 | "Confirmed" (recommended) |  |
| K1. Where ratings live | "Confirmed" (recommended) |  |
| K2. The rubric's text | "Store and show them verbatim, for internal use" (recommended) |  |
| K3. Who approves the weighing rules | "Confirmed" (recommended) |  |
| K4. The hosted model | "Yes, with a different provider or cap (say in the note)" | I'll be providing an API for a model that will be able to help with this |
| K5. Who the learner is | "A mapping file from session id to an anonymised learner id, supplied from outside the repository" (recommended) |  |
| K6. Replay on earlier student sessions | "Yes, in place, aggregate counts only" (recommended) |  |
| K7. What a teacher sees on the sample | "Confirmed" (recommended) |  |
| Approve plan 010? | "Approve: fold these rulings in as amendments and start" (recommended) |  |

### What the rulings change in this plan

**The goal, restated.** Two end metrics, on every simulation the layer reads: critical thinking against
the Carnegie–ETS progression (with levels), and reasoning within a system (a profile of evidence, no
levels). The owner on S1: "we should have both held up as end metrics; but fair tests are definitely
not the only metric for students' progress or their critical thinking". On S10: "wildfire and flood
both get critical thinking and systems reasoning."

**Design rules added** (each is a ruling above; `SYSTEMS-REASONING-AND-PLAN-010.md` section 5 has the
reasoning):

1. **Frameworks are data.** The layer holds more than one framework. An indicator belongs to a
   framework; `critical-thinking` has levels, `systems-reasoning` has none. Reports and pages show both
   side by side and never merge them into one figure.
2. **Evidence is credible when it bears on the kind of claim made** (S2). Claims are sorted into five
   kinds: an effect, a condition, an interaction, a mechanism, the whole. Every statement in a
   statement table is given a kind as authored data, reviewed by the owner (S6). An evidence item
   records the kind of the claim it was offered for and whether it bears on it. No run is correct or
   incorrect in itself; "fair test" is not a descriptor of credibility.
3. **The level cues** (S3): a fair pair on one variable is evidence at Analyzing and no higher;
   Integrating needs relationships (an effect checked under different conditions, two factors
   considered together, or a part tied back to the phenomenon); Extending needs the whole brought
   together, or a named limit of what the model can show. The cues are ours and are a separate file;
   the progression's descriptors are stored verbatim (K2) and are not changed.
4. **Exploration is never negative evidence** (S4). A rating rests on a learner's best evidence, never
   an average. No descriptor, rule or teacher-facing phrase says a set-up was correct or incorrect; a
   test over the descriptor names and the pages' strings enforces a short list of forbidden words
   (`correct`, `incorrect`, `wrong`, `failed`, `mistake`, `properly`). Breadth of exploration counts
   toward indicator 1.2.
5. **The systems profile** (S5): which of materials, space and time the learner's reasoning touched;
   whether they reasoned across conditions, about interactions, over time and not only from end states,
   and from parts to the whole; whether they met and named a limit of the model. Evidence items only.
6. **The model** (K4): the owner will provide an API for a model. Until the owner gives its address,
   what may be sent and a spending cap, only the recorded scorer runs. C7 stays gated on that.
7. **K1, K2, K3, K5, K6, K7** are confirmed as proposed. K2: the progression's descriptors are stored
   and shown verbatim, for internal use. K6: the replay may run in place on the earlier student
   sessions, outside the repository, bringing back aggregate counts only.
8. **Who reviews** (S6): the owner reviews the systems lens and flood's statement wording; Amy is
   involved later.

**Units changed.**

- **C1** now covers wildfire, flood and Connected Bio against *both* frameworks, and adds the claim kind
  of every statement in `docs/pedagogy/store/statements.json` as authored data
  (`docs/pedagogy/store/authored/statement-kinds.json`, which plan 007 amendment 18 also reads). Its
  matrix is 3 simulations by (9 critical thinking indicators plus the systems profile's entries).
- **C2**'s sketch shows both frameworks for each invented learner, and at least one flood activity
  beside a wildfire one.
- **C3**'s contracts carry a framework id on every indicator, and a claim kind and a "bears on it" flag
  on evidence items offered for a claim.
- **C4** becomes extractors for wildfire **and flood**, for both frameworks. Wildfire's use its
  existing run and fact derivation, read through design rule 2 (a pair of runs is described by what
  differs between them, not as fair or confounded). Flood's are designed from the systems lens first
  and use only what flood's record holds; if C1 finds flood's record cannot support them, the bail-out
  on flood applies.
- **C5**'s rule set 1 implements design rules 3 and 4, and its tests gain: a packet holding only fair
  pairs on one variable is never rated above Analyzing on any indicator; adding a confounded or
  repeated run to a packet never lowers any rating.
- **C9** shows both frameworks and both simulations.

**Units added.**

- [x] **C11: A pre-simulation opening, as a switch** (S8).
  - **What:** first a sketch, for the owner's reaction: what a student sees before the simulation (an
    introduction or overlay that sets the phenomenon and poses one or two statements about it), how
    their answers are recorded, and how those answers reach later choices of what to pose and the
    evidence packets ("link it to our understanding of what the student knows as an input to our later
    responses and measurements"). Then, after the owner's comments, the opening itself behind a URL
    switch, on wildfire and flood. With the switch off nothing changes (plan 007 amendment 19).
  - **Done when:** the sketch is published as a private review page and the owner's comments are in
    `docs/completion/C11.md`; then: with the switch off, plan 007's `statement.spec.ts` passes
    unedited; with it on, an end-to-end test answers an opening statement before any run and the
    record holds the posing and the answer with a later first run; an evidence item made from an
    opening answer is marked as given before any run.
- [x] **C14: A name redactor for student text** (the owner, 2026-12-02: "we should build in a name
  redacter anyway").
  - **What:** a pure function in `packages/reporting` that withholds likely personal names from a
    student's typed text before it could go to a scorer, replacing C6's statement that names are not
    detected. No model and no network: a bundled list of given names and surnames, the cues around a
    name ("my name is", "I am", "my friend", a capitalised word that is not the first of a sentence and
    not in the activity's own vocabulary), and the C6 patterns. It errs towards withholding. Its
    limits are stated in the request (`redaction.note`) exactly as C6 states its own. Local records
    are not altered: redaction applies only to what a scorer request carries.
  - **Done when:** tests over a hand-written set of invented sentences show each listed cue withheld
    and the activity's own vocabulary (for example "Drought", "Zone", "Wind") never withheld; the
    scorer request for a packet whose excerpt holds a listed name carries the withheld marker and not
    the name; the request is still byte-identical on two builds; no network request is made; the
    note says what it does not catch. It does not unlock C7: sending text to a hosted model still
    needs the owner's K4 answers.
- [x] **C12: Flood's statements reviewed** (S11).
  *(Ticked 2026-12-01. The owner reviewed all 49 flood rows the same day (31 statements approved, one
  ask wording edited). The orchestrator filled the sheet, ran the reader (exit 0, 49 rows in
  `docs/pedagogy/store/approved-statements-flood.json`), and reran the checks after the table was
  generated: `packages/contracts/src/statements/flood.ts` is `29b7bc4d…` on a rerun with 31 rows;
  contracts `tsc` exits 0 and Vitest passes 42; `npm run test:scripts` passes 75; wildfire's table,
  sheet and approved file are byte-identical to before. Evidence: `docs/completion/C12.md`.)*
  - **What:** the 31 `ST-F` statements and flood's ask wordings on a review page like wildfire's, each
    with its claim kind shown; the reader writes them into `approved-statements.json` beside
    wildfire's; a generated `packages/contracts/src/statements/flood.ts`.
  - **Done when:** the reader exits 0 on the filled sheet; the flood table regenerates byte-identically;
    a test fails if a flood statement in the table is not `approve` or `edit`.
- [x] **C13: Posing and answering statements on flood.**
  - **What:** plan 007's card, record entries and idea state on flood pages, using C12's table. Flood
    has no thinking box and no engine today (`docs/pedagogy/FRAMEWORK.md` part 4), so this unit begins
    by establishing what the card needs there and what a student can cite as evidence on flood (a run,
    as its record holds runs). It does not build fact derivation for flood.
  - **Done when:** an end-to-end test on a flood page poses an approved flood statement, answers it
    citing a flood run, and the record holds the entries; gate B's flood specs pass unchanged.

**Order, replacing the draft's.** C0 · C1 · C2 · C11's sketch · C12's review page in parallel → the
owner reviews C1's matrix and claim kinds, comments on C2 and C11's sketches, and fills in C12's sheet →
C3 → C4 → C5 → (C6 · C8) → C9; C13 after C12 and plan 007's Goal B; C11's build after its sketch is
commented on and plan 007's Goal B; C7 when the owner provides the model's API; C10 after plan 007's
Goal B. Two goals with the owner's review between them: goal one is the five parallel items.

**Bail-outs added:** a design rule above cannot be met without changing a Carnegie–ETS descriptor; flood
cannot evidence the systems profile at all from what its record holds; posing on flood would need the
causal engine ported to flood.

**Noted, outside this plan** (S13 and S9): annotation and storyboards are required content of the plan
for avatar-plan units 16 and 17, which is not yet written; help offered by consent ("do you want a
hint?") is noted for a later plan.

**Goal one is complete** (2026-12-01, `527bf3c`). C0, C1, C2 and C12 are ticked; C11's sketch is
published and commented on (its build half is not started). The orchestrator ran goal one's
final-commit checks on `527bf3c`: `tsc --noEmit` exits 0 in four packages; Vitest passes contracts 42,
stage 29, sim-host 109, activity 1211 with 2 skipped; `npm run test:scripts` passes 75;
`node scripts/check-no-notify.mjs` and `node scripts/pedagogy-check.mjs` (13 checks) exit 0;
`git diff e152aa7 -- fixtures packages/stage apps/activity/e2e` is empty. Not yet done by the owner:
a review of C1's matrix and of the wildfire and Connected Bio claim kinds (the owner approved flood's
statements with their kinds shown and questioned none). The goal statement for goal two is
`docs/GOAL-REPORTING-C3-C9.md`; its unit C4 does not start until that review is recorded in
`docs/completion/C1.md` under a heading "The owner's review".

**The owner's comments on the three sketches** (2026-12-01; verbatim in `docs/completion/C2.md` and
`docs/completion/C11.md`, each with what it changes).
- *Dashboard and learner card.* C9 follows `docs/completion/C2.md`, "What they change for C9": the
  class view filtered per simulation with a per-activity view inside it; a rating per simulation as
  well as per activity; the systems profile on its own page, normalised by opportunity; no overall
  figures yet; no "draft rules" in cells.
- *The opening (C11).* The owner redirected the sketch: the opening is a short captioned video clip
  followed by two open questions ("What do you know about floods and what causes them?" and "What are
  some things you wonder about or would like to know about floods?", and their equivalents for other
  scenarios), not statements with stances. Both forms (a modal over the simulation with an always-live
  "Start Exploring", and beside the simulation), behind a switch settable per activity and layout; the
  opening first, the wordless tour after it is dismissed; on the first page of each simulation's first
  activity; an opening answer is its own kind of record entry. **C11's "Done when" is replaced by:**
  with the switch off, plan 007's `statement.spec.ts` passes unedited; with it on, an end-to-end test
  on wildfire's and on flood's first page sees the opening, types an answer to each question,
  dismisses it, and finds two opening entries in the record before any run and the simulation usable;
  dismissing without answering records nothing and blocks nothing; existing record fixtures still
  read. Four things must be settled before that build starts, listed in `docs/completion/C11.md`: the
  video's source, how free-text answers are read, wildfire's wording, and privacy of open answers.

**Two rulings from C1** (the owner, 2026-12-01, asked in one dialog after C1 reported).
- *The 48 statements that fit none of the five claim kinds.* Owner: "A second axis (Recommended)". The
  five kinds stay as kinds of claim about how the system behaves. The 48 get no claim kind; each has
  an "about" label of its own (procedure, variation, definition or structure, risk and consequence,
  representation, model limits, certainty and decision, outside the model), which is the
  `unclassified` section of `docs/pedagogy/store/authored/claim-kinds.json` as C1 wrote it. Design
  rule 2 ("evidence is credible when it bears on the kind of claim made") applies to the 87 classified
  statements. What counts as evidence for each "about" label is written separately, as authored data
  reviewed by the owner, before any extractor or rule uses a statement that has one; until then an
  answer to such a statement yields evidence items with no "bears on it" flag. Rejected: extending the
  five kinds to about twelve ("claim kind" would stop meaning a claim about the system); forcing the
  48 into the five (C1 judged they do not fit).
- *Flood and Connected Bio evidence one indicator each today.* Owner: "Flood now, Connected Bio later
  (Recommended)". Flood proceeds through C12 and C13. Connected Bio stays inventoried only in this
  plan: recording its model state and outcomes and giving it a card is its own later plan. So in this
  plan "every simulation the layer reads" means wildfire and flood; C4's extractors, C5's rules and
  C9's pages cover those two; the layer's contracts must still not assume two (C3's test builds a
  report from records of different simulations).

**The rubric's shape, corrected** (2026-12-01, from unit C0; the orchestrator checked the image of page
23 itself). The draft and `CRITICAL-THINKING-EVIDENCE.md` said the progression has 18 parts and 66
level cells and that six "B" parts lack an Analyzing descriptor. Both were the orchestrator's errors,
made from extracted text positions before any page could be rendered. As printed on pages 23, 25 and
26: there are **17 parts** (indicator 3.2 has an A part only) and **62 cells**; and in the six
three-cell parts (1.1B, 1.3B, 2.2B, 3.1B, 4.1B, 4.2B) the level with no cell of its own is
**Exploring**: one Exploring cell spans the A and B rows of the indicator, and each B part has its own
Analyzing, Integrating and Extending descriptors. So every descriptor the earlier documents filed
under a B part's "Exploring" is in fact its Analyzing descriptor. `docs/pedagogy/CT-RUBRIC.md` and
`docs/pedagogy/store/authored/ct-rubric.json` are right; where they differ from
`CRITICAL-THINKING-EVIDENCE.md` they win. Read C0's "66 cells" and "18 parts" below as 62 and 17. This
plan's bail-out "C0's check finds a cell assigned to the wrong level in
`CRITICAL-THINKING-EVIDENCE.md`" fired; it is a correction of fact, with nothing for the owner to
choose, and is reported to the owner as such.

**Where this plan is executed, and two names fixed** (the orchestrator, 2026-12-01). Plan 010 runs on
branch `reporting`, in worktree `~/.hazbot-worktrees/reporting`, created from branch `statements` at
`e152aa7`; plan 007 continues on `statements` and is merged into `reporting` when it closes a unit this
plan needs. The claim kind of each statement is authored in
`docs/pedagogy/store/authored/claim-kinds.json` (not `statement-kinds.json`, which plan 007 amendment
18 creates on `statements` for its list of procedure nodes; one file per plan avoids a merge
conflict). The goal statement for goal one is `docs/GOAL-REPORTING-C0-C12.md`.

**The owner approved C10's three review items on 2026-12-02** ("Go with your recommendations on all
three review items."), after the orchestrator listed them: (1) the picker wording "A second run, if
you want to use two", "No second run", "Use these runs"; (2) the certainty wording and scale "How
sure are you?", "You can skip this.", "Not sure", "A little sure", "Fairly sure", "Very sure"; (3) the
record amendment below. All three stand as built, and the amendment below is approved, whatever its
heading says. The switch `certainty=1` stays, off by default: the plan lets a page suppress the
question, and the owner has not said to turn it on anywhere.

**C10's amendment: the optional `certainty` field (ORCHESTRATOR'S DRAFT, 2026-12-02, NOT YET
APPROVED BY THE OWNER).** This is the "own amendment" the Boundaries allow ("Change plan 007's record
shapes, except the certainty field in C10 under its own amendment"); it is written by unit C10's
agent for the orchestrator to put to the owner, and it governs nothing the owner has not approved.
Evidence and tests: `docs/completion/C10.md`.
- *What the field is.* One optional key, `certainty`, on a `statement` ANSWER entry (agree, disagree
  or wonder; never on a posing), `packages/contracts/src/evidence.ts` (`StatementAnswerBase`). It
  is the student's own report of how sure they are, asked with the answer it qualifies: beside the
  Wonder prediction (before a run) and beside an Agree or Disagree answer (after a run).
- *Its values.* A closed set of four, least sure first: `not-sure`, `a-little-sure`, `fairly-sure`,
  `very-sure` (`CERTAINTIES`, `packages/contracts/src/engine.ts`). The runtime check
  (`apps/activity/src/evidence/statement.ts`) refuses any other value, `null`, and the key on a
  posing. When present it is written last, after `supportSeq`.
- *Optional, and absent when the switch is off.* The question is shown only with the page switch
  `certainty=1` (off by default, in the style of `tour=1` and `inspect=1`). The key is absent when
  the switch is off, when the question was not asked, and when the student skipped it (no option
  chosen). It never blocks saving an answer: there is no hold.
- *Existing records and fixtures read unchanged.* No existing key changes; a record written without
  the switch is byte-identical to one written before C10. Every fixture under `fixtures/` parses and
  yields the same derived state (`HAZBOT_WRITE_FIXTURES=1` rerun, then
  `git diff --exit-code -- fixtures` exits 0), and the C8 replay's output is unchanged (sha1
  `2a61529c5f1c…`).
- *No verdict.* Nothing in the page, the engine or the reporting layer compares a certainty with what
  a run showed; no value is better than another; no score. The idea state does not carry it; the
  reporting extractor puts it on no item; no rule reads it.
- *The wording is unreviewed.* The question "How sure are you?", the line "You can skip this.", the
  four options "Not sure", "A little sure", "Fairly sure", "Very sure", their scale and their
  placement are the agent's draft, kept apart from the reviewed card strings in
  `apps/activity/src/features/statement-words.ts` (`STATEMENT_CARD_WORDS_UNREVIEWED`), and must be
  reviewed by the owner before the switch is turned on for students.
- *No other record shape changes.* Citing two runs needs no shape change: `evidence` was already a
  list. (Its three new picker strings are in the same unreviewed table.)

The text below is the draft as written. Where it says wildfire only, fair pair, or one framework, this
section wins.

## Start here

Read in this order:

1. `docs/pedagogy/CRITICAL-THINKING-EVIDENCE.md`, all of it. Section 2 is the translation of the rubric
   into simulation terms, section 4 the alignment by indicator, section 8 the owner's comments of
   2026-12-01, quoted.
2. This file: "The owner's direction", "Design", then "Owner decisions needed first".
3. The two sources, if the rubric's wording is in question: *Skills Progressions, Vol. 1* (Carnegie
   Foundation and ETS, 2026), pages 22 to 26; and Peczuh, Ashok Kumar, Baker and others, "Toward
   LLM-supported Automated Assessment of Critical Thinking Subskills", EDM 2026. Neither is in the
   repository. The owner shared them as Google Drive files on 2026-12-01; ask the owner for them.
4. `packages/contracts/src/evidence.ts` (the record's entry kinds, including `statement`),
   `apps/activity/src/evidence/runs.ts` and `apps/activity/src/engine/facts/` (run and fact derivation,
   wildfire only), `packages/contracts/src/engine.ts` (`ASSISTANCE_STATES`, `StatementRow`).
5. `docs/plans/2026-12-01-007-feat-statements-and-idea-state-wildfire-plan.md` and its completion notes
   `docs/completion/T0.md` to `T7.md`: what statements, answers and idea state actually are.
6. `docs/pedagogy/store/` (plan 006's stores: `lesson.json`, `surface.json`, `scaffolds.json`,
   `statements.json`, `misconceptions.json`, `knowledge.json`) and `docs/pedagogy/GAPS.md`, for unit C1.

## The owner's direction (2026-12-01)

Given in two places and quoted here so this plan stands without them.

From the comments on the critical thinking document (`CRITICAL-THINKING-EVIDENCE.md`, section 8):

- Purpose: "This is feedback to teachers as formative assessment first and foremost"; also evaluation
  and research while the tool is developed; later, "portraits of graduates, learner cards, and portable
  learning records". "We will want a sample 'dashboard' and 'learning card' early on".
- Levels: assigned "for research and evaluation; they won't be shown to a student at present, but will
  be made available for evaluators and teachers". And: "we want to make a run at assigning
  automatically".
- Evidence: "we *always* want rich, inspectable evidence underlying our assignment of a student to a
  rubric level."
- Scope: all three simulations; "Middle and high school"; "We're sticking to critical thinking for
  now"; "push ourselves toward more coverage rather than less".
- The rubric: "We can rewrite level cues if needed, but shouldn't rewrite rubrics from Carnegie or the
  LAK paper." (The paper read was from EDM 2026.)
- Wanted: the assistance state as the support dimension, evidence packets, true statements beside
  misconceptions, two-run citation ("a must"), a certainty question ("we may occasionally suppress it
  to avoid fatigue, but we can't measure what we don't collect"), an offline replay.

From the instruction to draft this plan:

1. On where ratings live: "We can design a place for this rule, or may decide that the learner state
   should contain ratings, but let's start by designing a reporting and evidence-weighing layer that
   can float above any one activity or simulation so we can compare ratings and evolution from activity
   to activity and simulation to simulation."
2. On the dashboard and card: "We should begin to sketch this early yes."
3. On free questions: "This will take some brainstorming and iteration, I'm sure."
4. On a model: "We will be introducing a model before long -- make that assumption for language and
   for driving avatar and family actions as you create the next levels of plans."
5. On flood and Connected Bio: "Let's inventory these along with the takeaways from our recent scan, to
   identify a similar matrix aligning them with the critical thinking rubric."
6. On human coding: "This is still deferred, but the evidence packets provide the inroad when we decide
   to get to them."

## Design

Five parts. Each is a pure function of the one before it, so every rating can be traced to record
entries and recomputed.

```
records (one per learner per activity, any simulation)
   -> evidence items      per-simulation extractors; deterministic; no text is interpreted
   -> evidence packets    items grouped by rubric indicator, per learner, per activity
   -> ratings             a versioned rule set weighs a packet into a level, with its basis
   -> report              ratings per indicator over activities and time, for one learner or a class
   -> dashboard and card  read-only pages generated from a report
```

- **A new package, `packages/reporting`.** It imports types from `packages/contracts` and nothing from
  `apps/activity`. It has no DOM and no network. It reads records as data (the exported JSONL). This is
  what "float above any one activity or simulation" means in code.
- **Extractors are per simulation; everything after them is not.** An extractor turns one record into
  evidence items. Wildfire's can use run and fact derivation; flood's and Connected Bio's use what
  their records hold (unit C1 finds out what that is).
- **An evidence item** names its learner, activity (simulation and page), the record sequence numbers
  it rests on, its kind (the E1 to E9 kinds of `CRITICAL-THINKING-EVIDENCE.md` section 3, as extended by
  C1), a descriptor id (for example `tested-statement-before-answering`), the assistance state it was
  produced under, and its time. It carries no level and no number.
- **A rating** is: indicator, one of the four levels as the progression names them (Exploring,
  Analyzing, Integrating, Extending), or `no-opportunity`, or `not-enough-evidence`; the ids of the
  items it rests on; the rule that fired; and the rule set's version. `no-opportunity` is kept apart
  from the lowest level, because the EDM paper found 91% of essays could not be rated on one subskill
  for lack of opportunity.
- **Weighing is declared, not learned.** A rule set is a data file: for each indicator, which descriptors
  count toward which level, how assistance moves it (the progression's first level says "with coaching"
  or "with support", its second "independently"), how many items and how recent. It has a version, so
  ratings made under different rule sets are never compared as if alike.
- **Indicators that need text.** Four indicators need a student's words read
  (`CRITICAL-THINKING-EVIDENCE.md`, section 4 summary). They go through one scorer interface: packet and
  rubric text in, level and a justification out. The first implementation is a recorded scorer
  (fixtures, no network). A hosted-model scorer is the second (K4). The paper found a justification
  and the rubric text both necessary for anything the model was not trained on.
- **The rubric is data and is not rewritten.** The progression's subskills, indicators and level
  descriptors are stored verbatim with their page numbers. Our own level cues (how a descriptor reads
  in a simulation) are a separate file that may be revised.
- **Nothing here touches the learner state.** Ratings live in the reporting layer's output. Plan 007's
  no-score rule and its test stay as they are.

## What already exists (2026-12-01, branch `statements`)

| Need | What exists | Where |
|---|---|---|
| A record per learner per page, exportable | Yes: JSONL export and load | `apps/activity/src/evidence/export.ts`; the inspector |
| Runs, fair tests, confounded runs, values tried | Wildfire only | `apps/activity/src/evidence/runs.ts`, `engine/facts/` |
| Statement posed, answered, cited run, prediction | Record shape built; the card is in progress | plan 007 T2 (done), T3 (running) |
| Assistance state on every student entry | Yes | `packages/contracts/src/engine.ts` `ASSISTANCE_STATES` |
| The thinking box's text and versions | Yes; stored, never interpreted | `apps/activity/src/features/thinking.ts` |
| An identifier for the learner | **No.** A record has a session id, not a learner | `SessionEntry` in `evidence.ts`; see K5 |
| A record from flood or Connected Bio with runs or facts | Flood derives runs but no facts; Connected Bio derives neither | `docs/pedagogy/FRAMEWORK.md` part 4 |
| The rubric as data | No | unit C0 |
| Any dashboard | No; the inspector is a developer view of one live record | `apps/activity/src/features/inspector/` |

## Owner decisions needed first

- **K1. Where ratings live.** The owner's direction: start with a layer above the activities. Proposed
  and built here: ratings exist only in `packages/reporting`'s output; the learner state, the engine and
  the page never hold one; plan 007's no-score rule is unchanged. Whether the learner state should one
  day contain ratings is left open, as the owner left it. Confirm.
- **K2. The rubric's text in the repository.** The progression is "©2026 Carnegie Foundation for the
  Advancement of Teaching and ETS. All Rights Reserved." This plan stores its critical thinking
  descriptors verbatim in the repository (which has no remote) and shows them on the sample dashboard.
  Is that acceptable, or should the repository hold only indicator numbers and our own cues until
  permission is clear?
- **K3. Who writes and approves the weighing rules.** Proposed: the orchestrator drafts rule set 1 from
  the progression's descriptors and `CRITICAL-THINKING-EVIDENCE.md` section 4; the owner reviews it in a
  review page, as the statement wording was reviewed; only an approved rule set is used for anything a
  teacher sees. Until then ratings are marked `draft rules`.
- **K4. The hosted model.** The owner's direction: "We will be introducing a model before long" and "We
  will do tests with hosted models". Before the first live call this needs: which provider and model;
  exactly what is sent (proposed: the packet's text excerpts and the rubric, an anonymised learner id,
  never a name, never a whole record); how a name typed into a text box is kept out (plan 003 amendment
  55 records that this is not detected today); and a spending cap in dollars. Until K4 is answered the
  recorded scorer is the only one that runs. Proposed default for the first tests: a Claude model
  through the Anthropic API.
- **K5. Who the learner is.** A record has no learner identifier. The owner said "We will use anonymized
  student IDs". Proposed: the report takes a mapping file from session id to an anonymised learner id,
  supplied from outside the repository; the layer never sees a name. Where the ids come from in a real
  class (the Activity Player's host, a roster) is not decided here.
- **K6. Real sessions.** The offline replay (unit C8) runs on the repository's fixtures and on records
  made by its own end-to-end tests. The standing rule forbids copying student data in from
  `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis`. May the replay be run *in place* on those
  sessions, outside the repository, with only aggregate counts brought back? Or not at all for now?
- **K7. What a teacher sees.** Proposed for the sample: per learner, per indicator, the level or
  `no-opportunity` or `not-enough-evidence`; the evidence items under it in plain words, each with its
  assistance state and a way to open the underlying record entries; and the same indicator across
  activities in time order. No class ranking, no single overall score. Confirm or change.

## Units

Models as in plan 007 amendment 7's pattern: Opus 5.5 for contracts, the rule engine and anything that
decides a level; Sonnet 5.5 for inventories, generators and pages; the orchestrator (Fable 5.2)
verifies every claim by running the tests, reads every diff that can change a rating, and keeps
amendments and bail-outs. Each unit writes `docs/completion/C<n>.md` with a "Not verified" section.

- [x] **C0: The rubric as data.**
  *(Ticked 2026-12-01 with the correction above. The orchestrator reran the generator (hashes
  `ccba8938…` for the contracts table and `9e12b3ea…` for `CT-RUBRIC.md`, the same on a rerun), its 5
  tests, and `tsc` and Vitest in `packages/contracts` (38); counted 4 subskills, 9 indicators and 17
  parts in the stored file; and compared indicator 1.1's and 1.3's rows with the rendered image of
  page 23. The other pages' cells were checked by the C0 agent against images, not by the
  orchestrator. Evidence: `docs/completion/C0.md`.)*
  - **What:** `docs/pedagogy/store/authored/ct-rubric.json`: the four subskills, nine indicators with
    their A and B parts, and each level's descriptor, verbatim, with page numbers; six "B" parts have
    no Analyzing descriptor and are stored so. A generator writes a contracts table
    (`packages/contracts/src/rubrics/critical-thinking.ts`) and a readable
    `docs/pedagogy/CT-RUBRIC.md`. The pages are rendered to images and each cell's level is checked
    against the image (on 2026-12-01 the levels were recovered from text positions only, because the
    machine's PDF renderer was broken; PyMuPDF can render them).
  - **Done when:** the table regenerates byte-identically; a test counts 4 subskills, 9 indicators and
    30 descriptor rows' worth of cells (12 parts with four levels, 6 with three: 66 cells); the
    completion note lists each of the 66 cells as checked against its page image; depends on K2.
- [x] **C1: What flood and Connected Bio can evidence, and one matrix for all three.**
  *(Built and committed 2026-12-01, NOT ticked: two bail-outs are with the owner. The orchestrator
  reran `npm run test:scripts` (65 pass), `node scripts/pedagogy-check.mjs` (13 checks pass) and the
  generator (`b24d75ce…`, the same on a rerun). (1) **48 of the 135 statements fit none of the five
  claim kinds:** 15 about procedure, 8 about variation between runs, 7 definitions, 6 about risk and
  consequence, 5 about a representation, 4 about the model's limits, 2 about certainty and decisions,
  1 outside the model. The other 87 are classified. (2) **Flood and Connected Bio each evidence one of
  the nine critical thinking indicators today** (1.2), which meets the draft's bail-out "cannot
  evidence more than two indicators without new derivation": flood's route to more is a statement
  card and a place for words (units C12 and C13, not derivation); Connected Bio's is recording its
  model state and outcomes, plus a card. Details and the agent's findings: `docs/completion/C1.md`
  and `docs/pedagogy/CT-EVIDENCE-MATRIX.md`. **Both were ruled on by the owner the same day (below,
  "Two rulings from C1") and the box is ticked on that basis.**)*
  - **What:** from plan 006's stores and each simulation's adapter and record, an inventory of evidence
    kinds per simulation, in the form of `CRITICAL-THINKING-EVIDENCE.md` section 3, and a matrix of
    simulation by indicator: fit, the record entries that would evidence it, whether it is automatic,
    needs text, or needs something the record does not hold. The owner's framing is the starting
    point: "a flood run is evidence and reflection on it is reasoning"; for Connected Bio "the state
    of a … model holds evidence and observations, tests, and cited states/pages potentially with
    commentary". Output: `docs/pedagogy/store/authored/ct-evidence.json` and a generated
    `docs/pedagogy/CT-EVIDENCE-MATRIX.md`.
  - **Done when:** `node scripts/pedagogy-check.mjs` exits 0 with a new check that every matrix cell
    names record entry kinds that exist in `packages/contracts/src/evidence.ts` or is marked `needs`
    with what is missing; the matrix has 3 simulations by 9 indicators with no empty cell; every
    `needs` marker appears once in a list at the end of the generated file.
- [x] **C2: A first sketch of the dashboard and learner card.**
  *(Built and published 2026-12-01; not ticked until the owner's comments are recorded, which is part
  of its "Done when". Links and the orchestrator's check are in `docs/completion/C2.md`. **The owner
  commented on all 17 questions the same day; they are recorded there with what they change for C9.
  Ticked.**)*
  - **What:** two static pages built from one hand-written example report (invented learners, clearly
    labelled as examples): a class view and a learner card, per K7. Published as a private review page
    with comment fields. It exists to get the owner's reaction before the data shapes harden.
  - **Done when:** the pages are generated by a script from `docs/pedagogy/review/ct-report-example.json`
    byte-identically on two runs; every rating on them shows at least one evidence item or one of the
    two no-rating states; the owner's comments are recorded in `docs/completion/C2.md`.
- [x] **C3: The reporting package and its contracts.**
  *(Ticked 2026-12-01. The orchestrator read the rating and rule-set types and reran, in
  `packages/reporting`, `tsc --noEmit` (exit 0) and Vitest (29 passed); the package's source imports
  only `@hazbot/contracts`, Node's standard library in tests, and its own files. Not rerun by the
  orchestrator, to keep the machine quiet for plan 007's end-to-end gate: `tsc` in the four existing
  packages and `npm run test:scripts`, which the C3 agent reported as exit 0 and 75 passing; C3
  changed no file in those packages. `package-lock.json` gained the workspace's entry without a
  network install; `node_modules/@hazbot/reporting` is not linked yet and the first unit that imports
  the package runs `npm install --offline` first. Evidence: `docs/completion/C3.md`.)*
  - **What:** `packages/reporting` with the types of "Design": evidence item, packet, rating, report,
    rule set, extractor and scorer interfaces. Types and pure functions only.
  - **Done when:** `npx tsc --noEmit` exits 0 in five packages; a test fails if any file in
    `packages/reporting/src` imports from `apps/`; a test shows a report built from two records of
    different simulations lists both under one learner in time order.
- [x] **C4: Wildfire extractors for the indicators that need no text.**
  *(Ticked 2026-12-02, as changed by "Approval and rulings": extractors for wildfire and flood, for
  both frameworks. The owner's review of the matrix is recorded in `docs/completion/C1.md`. The
  orchestrator read the rule for when evidence bears on a kind of claim
  (`packages/reporting/src/runsets.ts`), confirmed no extractor or helper reads a `.text` field, and
  reran `tsc` and Vitest in `packages/reporting` (37 passed) and the four reporting test files in
  `apps/activity` (62 passed); 39 descriptors, ids unique, none with a word design rule 4 forbids. Not
  rerun by the orchestrator, to keep the machine quiet for plan 007's end-to-end gate: the full
  `apps/activity` suite (the C4 agent reported 1273 passed, 2 skipped) and `npm run test:scripts` (78).
  Limits to know: an effect claim is checked as "a pair differing in one setting", not "in the setting
  the statement is about", because no store says which setting a statement is about; flood's fixtures
  each hold at most one completed run, so its pair and across-conditions descriptors are exercised
  only on records built in tests; wind speed has no dimension until the owner names one. C3's
  `EvidenceItem` gained an optional `facets` list of names. Evidence: `docs/completion/C4.md`.)*
  - **What:** descriptors for 1.2, 1.3, 2.2, 3.1, 4.1 and the avoidance half of 4.2, from runs, facts,
    statement entries and sequence. For example: `tested-statement-before-answering` (a wonder answer,
    then a completed run, then an agree or disagree on the same posing);
    `cited-run-from-a-fair-pair`; `predicted-before-run-unaided`.
  - **Done when:** each descriptor has a test with a record fixture where it fires and one where it does
    not; running the extractors twice over `fixtures/wildfire-model/evidence-statement.jsonl` and the
    eight `fixtures/wildfire-model/engine/*.jsonl` gives identical bytes; no descriptor reads the text
    of a thinking entry or a prediction (a test over the extractor's inputs).
- [x] **C5: Weighing and automatic levels.**
  *(Ticked 2026-12-02 as built to its metrics; rule set 1 is a DRAFT until the owner reviews it (K3).
  The orchestrator read the 18 rules and reran `tsc` and Vitest in `packages/reporting` (69 passed)
  and the rules document's generator (`59affa85…`, the same on a rerun). Not rerun, to keep the machine
  quiet: `npm run test:scripts` (the C5 agent reported 81). **A consequence the owner must rule on:**
  plan 007's card stamps every statement answer `prompted-content`, and this goal's metric caps a
  packet whose items are all prompted at the first level. Together they mean that on today's records
  every indicator evidenced through statement answers (1.1, 1.3, 2.2, 3.1, 4.1, 4.2) can only be rated
  Exploring; only 1.2 (to Integrating) and 3.2 (to Analyzing) can go higher. The cap is the
  orchestrator's metric, written from the dashboard sketch and the rubric's "with coaching" wording;
  no rubric cell states it as a blanket rule. It is put to the owner with rule set 1's review. Also for
  that review: every rule needs "at least one" piece of evidence because the progression gives no
  counts; nine indicator levels have no rule (listed in the rule set's `notRuled`); no rule reaches
  Extending. Evidence: `docs/completion/C5.md`, `docs/pedagogy/CT-RULES-1.md`.)*
  - **What:** rule set 1 as data (`packages/reporting/rules/ct-rules-1.json`), and the function that
    applies a rule set to a packet. Assistance moves a level as the progression's wording does.
    `no-opportunity` when the activity never offered the indicator (decided from the activity's
    statement table and pages, not from the learner's behaviour); `not-enough-evidence` when it was
    offered and fewer items exist than the rule requires.
  - **Done when:** every rating in every test output names at least one item id and a rule id; a test
    shows the same packet under rule sets 1 and a test rule set 2 yields ratings stamped with different
    versions that the report refuses to place on one timeline; a test shows a packet whose every item
    is `prompted` or `told` is never rated above the first level by rule set 1; depends on K3 for
    anything shown as other than `draft rules`.
- [x] **C6: The scorer for text indicators, recorded first.**
  - **What:** the scorer interface and a recorded scorer reading fixtures. The request it would send is
    built and written to disk even in recorded mode, so what a hosted model would receive can be read
    before any is called: rubric text for one indicator, the packet's text excerpts, an anonymised
    learner id.
  - **Done when:** a test shows the built request contains no session id, no record entry other than
    the excerpts the packet names, and no text from an entry the packet does not cite; a test shows a
    scorer result without a justification is rejected; no network request is made (asserted).
- [ ] **C7: The hosted-model scorer** (gated on K4; not started without it).
  - **What:** the second scorer implementation, behind the same interface, with the spending cap
    enforced in code and every request and response written to a local log.
  - **Done when:** with the cap set to zero it makes no call and reports so; a run over the repository's
    fixtures stays under the cap K4 names and the log's total is written in the completion note.
- [x] **C8: Offline replay.**
  - **What:** a script that runs extractors and rule set 1 over a directory of records and reports, per
    descriptor and per indicator, how often each fires and how often each no-rating state occurs.
  - **Done when:** it runs over the repository's record fixtures twice with identical output; the counts
    are in `docs/completion/C8.md`; depends on K6 for anything beyond the repository's own records.
- [x] **C9: The dashboard and learner card from real reports.**
  - **What:** C2's pages rebuilt on C3 to C5's output, revised by the owner's comments on C2.
  - **Done when:** an end-to-end test makes two records by driving wildfire pages, builds a report and a
    card from them, and finds each rating's evidence items linked to sequence numbers that exist in the
    records.
- [x] **C10: Two changes to the activity that the rubric needs** (after plan 007 closes).
  - **What:** citing two runs in one answer (the owner: "a must"; the `statement` entry's `evidence` is
    already a list, so this is the card and the picker); and a certainty question before and after a
    run, which the page may suppress (this adds a field to the record and needs its own amendment
    under plan 007's bail-out on record shape).
  - **Done when:** an end-to-end test cites two runs in one disagree and the record holds both; a
    certainty answer is recorded with the entry it qualifies; existing record fixtures still read.

## Order

K1 to K7 → C0 · C1 · C2 in parallel → the owner comments on C2 and reviews C1's matrix → C3 → C4 → C5 →
(C6 · C8) → C9; C7 when K4 is answered; C10 after plan 007's Goal B closes. As plan 007 did, this runs
as two goals with the owner's review between them: goal one is C0, C1 and C2; goal two is the rest.

## Completion metrics (checkable without judgement)

- Gate A as plan 007 amendments 6 and 8 define it, with `packages/reporting` added as a fifth package,
  and Vitest counts not below plan 007's last completion note.
- Gate C: `git diff --exit-code -- fixtures/wildfire-model` exits 0.
- Plan 007's no-score test passes unedited.
- `node scripts/pedagogy-check.mjs` exits 0.
- Every rating in every fixture and test output has a non-empty basis and a rule set version.
- No file under `packages/reporting/src` imports from `apps/`.
- No network request in any test except C7's, and C7's stay under K4's cap.

## Boundaries — do not

- Show a level, a rating or the dashboard to a student, or put a rating in the learner state, the
  record, the engine or the page.
- Change the wording of a Carnegie–ETS descriptor. Our level cues are the place for our words.
- Call a model, spend money or send any record anywhere before K4 is answered; after it, send only what
  C6's built request contains.
- Copy student data into the repository, or put a name or a real learner's id in any file.
- Change plan 007's record shapes, except the certainty field in C10 under its own amendment.
- Build run or fact derivation for flood or Connected Bio under this plan.

**Bail out and report, do not decide:**
- a rating cannot be traced to record entries;
- an indicator can only be rated by reading text, and it is not one of the four this plan names;
- C1 finds that flood or Connected Bio cannot evidence more than two indicators without new derivation;
- a rule in rule set 1 would need a threshold the progression's wording does not give;
- C0's check finds a cell assigned to the wrong level in `CRITICAL-THINKING-EVIDENCE.md`;
- any spending beyond K4's cap.

An honest failure is a completion note that says what was tried and what happened.

## Left for brainstorming, not planned here

- **Free questions with a basis and a certainty.** The owner: "There should be questions that students
  answer freely and contain qualifications of basis, asking whether it's their opinion or based on
  something, and how certain they are. These may appear without runs at times we deem valuable." And,
  on question capture: "ensure it does not become a glorified worksheet". This overlaps avatar-plan
  unit 17, which the owner ruled is its own plan. C10's certainty question is the one small piece
  taken now.
- **Whether the learner state should hold ratings** (K1).
- **Human coding and reliability.** Deferred by the owner. A packet is already what a coder would read;
  teacher verification of sampled ratings is one route the owner named.

## An assumption carried into the plans that follow this one

The owner, 2026-12-01: "We will be introducing a model before long -- make that assumption for language
and for driving avatar and family actions as you create the next levels of plans." So later plans
should be written expecting a hosted model as a source of words and of actions, through the interfaces
that already exist for it: the external proposer (`apps/activity/src/engine/external/`), source `model`
in the action vocabulary, and plan 008's rule that a model picks an approved statement and the engine
shows it. This plan's part of that assumption is C6 and C7. Every plan that introduces a live call
still has to say what is sent, to whom and at what cost; the assumption is about design, not leave to
spend.

## Rejected options

- **Put ratings in the learner state now.** Rejected for this plan on the owner's direction ("let's
  start by designing a reporting and evidence-weighing layer"). It would also break plan 007's no-score
  test, which exists to keep the engine from acting on a judgement of the student.
- **Levels assigned by people first, a model later** (`CRITICAL-THINKING-EVIDENCE.md` section 6 as first
  written). Rejected by the owner: "we want to make a run at assigning automatically".
- **One model reads the whole record and returns levels.** Rejected: five indicators need no reading at
  all and can be rated by rules a teacher can inspect; the EDM paper's best scorer agreed with people at
  0.61 overall and 0.23 on evidence strength; and it would send whole records out.
- **A learned weighting.** Rejected: there is no coded data to learn from, and a declared rule set can
  be read, reviewed and versioned.
- **Rewrite the rubric for simulations.** Rejected by the owner. The translation lives in our cues.
- **Wildfire only.** Rejected by the owner ("We want to use all of these"). C1 inventories the other
  two; extractors for them follow what their records hold.
- **Build the dashboard last.** Rejected by the owner ("begin to sketch this early"): C2 comes before
  the data shapes are fixed.

## Risks

- **Automatic levels will look more certain than they are.** The paper's figures are the warning. The
  mitigations here are the visible basis under every rating, the two no-rating states, the rule set's
  version and the `draft rules` mark; none of them is a measure of validity, which stays deferred.
- **Too little evidence per learner.** One page visit may yield one or two items for an indicator. C8's
  replay shows the real rate before a teacher sees anything.
- **Flood and Connected Bio may evidence little** until they derive runs and facts. C1 says how little;
  the bail-out covers the extreme.
- **Rubric text and licence** (K2).
- **The learner id** (K5) decides whether "evolution from activity to activity" can be shown at all;
  without it the report is per session.
