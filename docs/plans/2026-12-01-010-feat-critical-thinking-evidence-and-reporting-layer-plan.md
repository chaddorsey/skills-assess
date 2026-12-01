---
title: "feat: a reporting and evidence-weighing layer for critical thinking, above any one activity or simulation — evidence packets, automatic levels, a sample teacher dashboard and learner card"
type: feat
status: draft for the owner's review; nothing executed; not approved
date: 2026-12-01
---

# feat: critical thinking evidence and a reporting layer above the activities

**This is a draft.** Written 2026-12-01 at the owner's request ("draft plan 010"), by the session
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

- [ ] **C0: The rubric as data.**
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
- [ ] **C1: What flood and Connected Bio can evidence, and one matrix for all three.**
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
- [ ] **C2: A first sketch of the dashboard and learner card.**
  - **What:** two static pages built from one hand-written example report (invented learners, clearly
    labelled as examples): a class view and a learner card, per K7. Published as a private review page
    with comment fields. It exists to get the owner's reaction before the data shapes harden.
  - **Done when:** the pages are generated by a script from `docs/pedagogy/review/ct-report-example.json`
    byte-identically on two runs; every rating on them shows at least one evidence item or one of the
    two no-rating states; the owner's comments are recorded in `docs/completion/C2.md`.
- [ ] **C3: The reporting package and its contracts.**
  - **What:** `packages/reporting` with the types of "Design": evidence item, packet, rating, report,
    rule set, extractor and scorer interfaces. Types and pure functions only.
  - **Done when:** `npx tsc --noEmit` exits 0 in five packages; a test fails if any file in
    `packages/reporting/src` imports from `apps/`; a test shows a report built from two records of
    different simulations lists both under one learner in time order.
- [ ] **C4: Wildfire extractors for the indicators that need no text.**
  - **What:** descriptors for 1.2, 1.3, 2.2, 3.1, 4.1 and the avoidance half of 4.2, from runs, facts,
    statement entries and sequence. For example: `tested-statement-before-answering` (a wonder answer,
    then a completed run, then an agree or disagree on the same posing);
    `cited-run-from-a-fair-pair`; `predicted-before-run-unaided`.
  - **Done when:** each descriptor has a test with a record fixture where it fires and one where it does
    not; running the extractors twice over `fixtures/wildfire-model/evidence-statement.jsonl` and the
    eight `fixtures/wildfire-model/engine/*.jsonl` gives identical bytes; no descriptor reads the text
    of a thinking entry or a prediction (a test over the extractor's inputs).
- [ ] **C5: Weighing and automatic levels.**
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
- [ ] **C6: The scorer for text indicators, recorded first.**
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
- [ ] **C8: Offline replay.**
  - **What:** a script that runs extractors and rule set 1 over a directory of records and reports, per
    descriptor and per indicator, how often each fires and how often each no-rating state occurs.
  - **Done when:** it runs over the repository's record fixtures twice with identical output; the counts
    are in `docs/completion/C8.md`; depends on K6 for anything beyond the repository's own records.
- [ ] **C9: The dashboard and learner card from real reports.**
  - **What:** C2's pages rebuilt on C3 to C5's output, revised by the owner's comments on C2.
  - **Done when:** an end-to-end test makes two records by driving wildfire pages, builds a report and a
    card from them, and finds each rating's evidence items linked to sequence numbers that exist in the
    records.
- [ ] **C10: Two changes to the activity that the rubric needs** (after plan 007 closes).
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
