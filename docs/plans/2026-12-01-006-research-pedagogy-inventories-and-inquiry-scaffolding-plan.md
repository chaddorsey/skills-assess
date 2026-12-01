---
title: "research: pedagogy inventories, teacher guidance, misconceptions, and a general inquiry-scaffolding framework for three simulations"
type: research
status: approved by the owner on 2026-12-01 ("Plan approved."); nothing executed
date: 2026-12-01
---

# research: pedagogy inventories, teacher guidance, misconceptions, and a general inquiry-scaffolding framework

**This document governs units P0–P12.** The owner approved it on 2026-12-01. A goal
statement written from it (`docs/GOAL-PEDAGOGY-P0-P12.md`) is a pointer; where the two
differ, this document wins. It was written on
2026-12-01 in repo `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`, at the owner's
request. Nothing in it has been executed. Plans 001–005 and their amendments stay in force.

**The goal in one sentence:** for the wildfire, flood and Connected Bio modules, put on
disk (1) what each lesson is meant to teach and what evidence students produce, (2) what
teachers are told or implied to do, as a separate store, (3) what students are known to get
wrong, from an independent literature pass, and (4) one framework that turns all three into
scaffolds tied to named interface targets and named Hazbot and family actions.

**What this plan does not do.** It builds no engine code, no knowledge-tracing code and no
family behaviour. Its outputs are documents and data files with a schema and a checking
script. A later build plan (called "plan 007" here, not written) consumes them.

## Start here

Read in this order:

1. This file, sections "What is already known" and "Owner decisions needed first".
2. `docs/research/pedagogy/README.md` — the wildfire source catalog and the owner's
   decisions 1–16 of 2026-11-20.
3. `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md` — sections 4 (the
   engine's architecture), 5 (the support ladder), 7.1 (the family as holders of rival
   ideas) and 7.2 (the "Right now, I think" box).
4. `docs/sims/flooding-model/CURRICULUM.md` and
   `docs/sims/connected-bio-spaces/CURRICULUM.md` — sections 5 and 6 of each say what
   teacher material exists and what was not retrieved.
5. `docs/design/family/group/SIGNS.md` and `SCENARIOS.md` — how the family shows an idea.
6. `docs/completion/M3a.md` and `docs/completion/M3b.md` (written at the end of plan 004)
   — what Hazbot can actually do on flood and Connected Bio.

## What is already known (state on 2026-12-01)

The three modules are at very different depths. The table is the answer to "have we done
this analysis for flood and Connected Bio?": no, only an inventory.

| | Wildfire (sequence 830) | Flood (sequence 678) | Connected Bio, Deer Mouse (sequence 573) |
|---|---|---|---|
| Sequence JSON on disk | `docs/inputs/concord-sequence-830.json` | `docs/sims/flooding-model/inputs/concord-sequence-678.json` | `docs/sims/connected-bio-spaces/inputs/concord-sequence-573.json` |
| Pages, prompts, questions catalogued | All, verbatim: `docs/research/pedagogy/4-activity-sequence.md` | Nine simulation pages only: `CURRICULUM.md` §2 | Simulation pages only: `CURRICULUM.md` §2 |
| Teacher Edition items in the JSON | 31 window-shade tips, 178 question wrappers (47 unattached) | 195: 152 question wrappers, 43 window-shade tips | 163: 86 question wrappers, 77 window-shade tips |
| Teacher Edition text read | All, verbatim, in file 4 | Only tips on simulation pages | Only tips on simulation pages |
| Content learning goals | W1–W8 with "students will be able to" statements (`5-original-module-background.md` §3.1) | **None on disk.** The GeoHazard table F1–F8 exists, but the copy found has wildfire's goals in the flood column (file 5, §3.1) | **None on disk.** The module page links "Lesson Overview" and "NGSS Standards Alignment"; neither was fetched |
| Teacher resources outside the sequence | "Quick Guide to the Wildfire Module with Hazbot" (Google Doc `1jg-adtjRhgZvJjuh-OhaWDhN1SyhyPgp97q_jDTL5GM`): linked, not confirmed read | Class Dashboard instructions (Google Doc `1C_6hiZzdSF_p6edhJeY_q_SvulFEPlawo7OKSaF7E88`), print view, quick-start guides: not fetched | Lesson Overview, NGSS alignment, Student Field Notebook (five unit PDFs), worksheets for Lessons 3.2 and 4.2, Quick Start Guide, extension lessons, tutorials: not fetched |
| Inquiry typing of tasks | Settled: seven causal, one forecasting, three mitigation | Not done | Not done |
| Student-performance evidence | Aggregate findings from ISLAND (N = 852 on Task 23; N = 1,443 log subset) and publications | None | None |
| Published research read | `3-publications.md` (several abstract-only) | None | None |
| Misconceptions | Four families named in the Task 25 codebook (gravity pulls fire downhill; more oxygen, fuel or sun at the top; wind not slope). No literature pass | None | None |
| Reasoning frames | Lee's inquiry map; Pallant's geoscience frame; durable skills; NGSS practices (files 6, 8–11) | Not applied | Not applied; a biology frame (levels of organisation) is not written |
| What Hazbot can do there | Full engine with `engine=causal`: facts, learner state, policy, ladder | Record, run derivation, look, point, ring; no facts, no policy, read-only camera, no highlight | Record of five student actions, look, point, ring at five anchors; no run except in the population space |

Things already decided that this plan builds on (all in
`docs/research/pedagogy/README.md`, "Owner decisions, 2026-11-20"): the page asks, not
Hazbot (15); ask before telling and capture a prediction before a run (5); the ladder
glance, indicate, emphasise, reveal, focus, ask, tell is a general framework (10); the
family holds signs for rival ideas (12); every evidence item carries an assistance state
(5); `operate` stays off (4).

Findings that already constrain the framework: no misconception is modelled today
(`1-upstream-hazbot-code.md`, line 3200); "do not diagnose a misconception from one trace"
and "not observed" is distinct from "low" (`6-durable-skills.md`); teachers asked for short
feedback, no correct/incorrect verdicts, and always pointing back to the model
(`5-original-module-background.md`).

## Owner decisions needed first

These are the owner's; the plan does not start a unit that depends on one until it is
answered. Each is recorded here, dated, when answered.

- **D1. Network reads of Concord hosts.** The goal statement for plan 004 forbade any
  request to `concord.org`. The curriculum inventories of 2026-11-30 used 30 anonymous
  GET/HEAD requests to `learn.concord.org`, `authoring.concord.org`, `connectedbio.org`
  and `short.concord.org`. P2 needs more of the same kind (public pages and public
  sequence JSON only, no login, no cookies, generic User-Agent). Allowed, or does the owner
  supply the files?
- **D2. Google Drive and Docs.** Read-only access through `/usr/local/bin/gws` was used on
  2026-11-20. P2 would read the three teacher documents named in the table above and any
  folder the owner names. Allowed? Which folders?
- **D3. Material behind a teacher login** (portal teacher resources, the Class Dashboard,
  Connected Bio's supplemental materials). This plan never logs in. The owner exports
  what matters into `docs/inputs/teacher/<module>/`, or it is recorded as not available.
- **D4. Student work.** No student data is copied in. Aggregate findings already in
  `docs/research/pedagogy/` may be cited. Is there aggregate (not per-student) evidence
  for flood or Connected Bio the owner can point to?
- **D5. Which Connected Bio units are in scope.** The module has five units and other
  lessons (extension, stand-alone, the Peas module). Default: the Deer Mouse sequence 573
  only.
- **D6. Words on signs.** `docs/design/family/group/SIGNS.md` says no sign carries a word
  or a number. Statements a student can agree with, refute or test need words. Default
  proposed in P10: the page shows the statement's words; the family member's sign carries
  its pictogram; the two are tied by position. The owner confirms or changes this.
- **D7. Paid or blocked papers.** `3-publications.md` records publisher blocks. The
  misconception pass will hit the same. Default: abstract plus any open-access version,
  marked as such; the owner may supply PDFs to `docs/inputs/papers/`.

### Answers recorded 2026-12-01 (the owner, in session)

The owner's words: "Anonymous reads are fine of pages and Google Docs. Links to other
files and folders on public materials are fair game. I can export for you if needed or
requested. Deer mouse yes. The signs are word-capable now."

- **D1: answered.** Anonymous reads of public pages are allowed, including Concord hosts.
  Links found on public materials, to other files and folders, may be followed. Still no
  login, no cookies, a generic User-Agent, and nothing written to any host.
- **D2: answered for anonymous reads.** Google Docs and Drive files and folders that
  open without signing in may be read. Reading through `/usr/local/bin/gws`, which is
  signed in as the owner, is **not** covered by this answer: a document that needs it is
  listed as "owner to export" (the planning session's reading of "anonymous"; the owner
  may widen it).
- **D3: answered.** The owner will export login-only material on request. P2 collects
  the requests into one list in `docs/pedagogy/SOURCES.md`, section "Owner to export".
- **D5: answered.** Connected Bio scope is the Deer Mouse sequence (573).
- **D6: answered, and it changes the default above.** The family's signs can now carry
  words. `docs/design/family/group/SIGNS.md` as read on 2026-12-01 still says no sign
  carries a word; P10 and P11 treat that sentence as out of date, read the family
  session's current sign specification before writing any statement placement, and
  record which file and date they read.
- **D4: answered for this pass** (the owner, 2026-12-01: "I'll work on student evidence
  but this pass will need to run without for now"). This plan runs with no student
  evidence for flood or Connected Bio. Every store entry that would rest on it (how
  common a misconception is among these modules' students, which page states occur) is
  marked `no student evidence yet`, so a later pass can find and fill them. Wildfire's
  aggregate findings in `docs/research/pedagogy/` are still cited.
- **D7: not answered; the default applies** — abstract plus any open-access version,
  marked as such.

## Outputs, and where they live

A new directory, `docs/pedagogy/`, separate from `docs/research/pedagogy/` (which stays as
the wildfire source catalog and is not rewritten).

| Path | Holds |
|---|---|
| `docs/pedagogy/SOURCES.md` | The register of every source for all three modules: what it is, where it is on disk, how it was obtained, how much was read, what was not retrieved |
| `docs/pedagogy/<module>/TEACHER-EDITION.md` | Verbatim Teacher Edition text for every page (flood, Connected Bio); wildfire points to file 4 |
| `docs/pedagogy/<module>/LESSON.md` | Key learning points, background a student needs, scaffolds in the student-facing text, student-generated evidence, per page |
| `docs/pedagogy/store/lesson.json` | The same as data: learning points, pages, prompts, evidence items |
| `docs/pedagogy/store/teacher-guidance.json` | **The separate store** of teacher-suggested and teacher-implied guidance |
| `docs/pedagogy/misconceptions/<topic>.md` | The literature pass, one file per topic |
| `docs/pedagogy/store/knowledge.json` | The knowledge graph: what we expect students to know |
| `docs/pedagogy/store/misconceptions.json` | The misconception graph |
| `docs/pedagogy/store/statements.json` | Statements a student can agree with, disagree with, or wonder about |
| `docs/pedagogy/store/surface.json` | Per simulation: every interface target and every action that exists today |
| `docs/pedagogy/FRAMING.md` | Pedagogical framing per module |
| `docs/pedagogy/<module>/SCAFFOLDS.md` | Scaffolding specifics per page |
| `docs/pedagogy/FRAMEWORK.md` | The general framework |
| `docs/pedagogy/GAPS.md` | What the framework needs that the code cannot do yet |
| `scripts/pedagogy-check.mjs` and its test | Schema and cross-reference checks on the stores |

`<module>` is `wildfire-model`, `flooding-model` or `connected-bio-spaces`, the simulation
keys in `upstream.lock.json`.

**Three rules for every store entry.**

1. **Provenance.** Each entry names its source (a file path and an item id or line, or a
   citation), and is marked `verbatim`, `paraphrase` or `inferred`. An inferred entry says
   what it was inferred from and by which unit.
2. **Explicit and inferred are never mixed.** Teacher guidance the source states is
   `stated`; guidance read between the lines is `implied` and carries the sentence it was
   implied from. The owner asked for both; a reader must be able to tell them apart.
3. **Reading depth is recorded.** "Full text read", "abstract only", "extracted by script",
   "not read line by line". This is the convention of `docs/research/pedagogy/README.md`.

## Units

Model names follow plan 004's convention; the orchestrator verifies each unit's claims
against its sources before the box is ticked. Each unit writes `docs/completion/P<n>.md`.

### Part 1 — Inventories

- [ ] **P0: Source register.** Write `docs/pedagogy/SOURCES.md` from what is on disk: the
  wildfire catalog's twelve files, the two `CURRICULUM.md` files and their `inputs/`, the
  three sequence JSON files. For each module list every teacher-facing source the
  sequence JSON, the module page and the tips refer to (every Google Doc id, every PDF
  link, every short link), with its state: on disk, linked and not fetched, behind login.
  No network. *Done when* every link found by script in the three sequence JSON files and
  the saved module pages appears in the register with a state.

- [ ] **P1: Teacher Edition, complete, for flood and Connected Bio.** From the JSON
  already on disk, generate `TEACHER-EDITION.md` for both modules by script: every
  window-shade tip with its type (framing, theoryAndBackground, teacherTip,
  discussionPoints, diggingDeeper, howToUse, offline) and every question wrapper's
  `correctExplanation`, `distractorsExplanation`, `exemplar`, `teacherTip`, bound to its
  page and question. Same method and same cautions as `4-activity-sequence.md` (unattached
  wrappers reproduced and marked; hidden items marked). Also complete the page catalogue
  for the non-simulation pages. No network. *Done when* the counts match `CURRICULUM.md`
  §5 (flood 152 + 43; Connected Bio 86 + 77) or the difference is explained.

- [ ] **P2: Teacher resources outside the sequence.** Depends on D1, D2, D3. Fetch or
  receive, save under `docs/inputs/teacher/<module>/`, and catalogue: the wildfire Quick
  Guide; flood's dashboard instructions and quick-start guides; Connected Bio's Lesson
  Overview, NGSS alignment, Student Field Notebook, worksheets, Quick Start Guide; the
  GeoHazard learning-goal tables (a correct flood table F1–F8 is needed: the copy found
  carries wildfire's goals); any project documents the owner names. Images and video are
  listed, and described only where they carry instruction (wildfire's hint cartoons were
  never read). *Done when* every register entry from P0 is "read", "not available" with a
  reason, or "owner to supply".

- [ ] **P3: Published research for flood and Connected Bio.** The counterpart of
  `3-publications.md`: papers and reports on the GeoHazard flood module and on Connected
  Biology (the Concord Consortium and Michigan State University project), with documented
  student difficulties, rubrics and findings on the simulations. Each item marked "full
  text read" or "abstract only". Public web, read-only. *Done when* each module has a file
  under `docs/pedagogy/<module>/PUBLICATIONS.md` and a list of what was sought and not
  found.

- [ ] **P4: Surface inventory.** Write `store/surface.json` from the code as plan 004
  leaves it, not from memory: per simulation, every anchor and region
  (`packages/contracts/src/sims/`), every capability present or refused
  (`apps/activity/src/features/actions.ts`, `CAPABILITY_NEEDS`), every recorded student
  event, every derived fact (wildfire only today), every action in the action vocabulary
  with whether it works there. This is what a scaffold may name as a target or an action.
  *Done when* `scripts/pedagogy-check.mjs` confirms every id in `surface.json` exists in
  the contracts tables.

### Part 2 — Extraction

- [ ] **P5: Lesson store.** For each module, from P1–P3 and the wildfire catalog, write
  `LESSON.md` and `store/lesson.json`:
  - **Key learning points** — content (wildfire W1–W8; the flood and Connected Bio
    equivalents from P2), practice (NGSS practices as in `11-science-practices.md`), and
    reasoning (the frames in files 6 and 8–10; for Connected Bio, reasoning across levels:
    population, organism, cell, protein, DNA).
  - **Background** the lesson supplies or assumes before each simulation page.
  - **Scaffolds in the student-facing material** — numbered steps, hints, sentence
    frames, worked examples, and how they fade across the sequence (wildfire fades from
    six numbered click-steps to "Place one spark anywhere you want").
  - **Student-generated evidence** — for every page, what the student produces: answers,
    open responses, snapshots, simulation state saved, events logged, runs. Each is tied
    to what our record captures today (`surface.json`) and what it does not.
  - **Inquiry type of every simulation task** — causal, forecasting or mitigation — for
    flood and Connected Bio, with the reason. Connected Bio may need a type wildfire does
    not have (observe-and-sample across levels; breeding as a designed cross); P5 proposes
    it and marks it as a proposal.

- [ ] **P6: Teacher-guidance store.** Separate from P5 by design, because it describes
  what an adult does beside the student, which is the role Hazbot and the family partly
  take. One entry per piece of guidance in `store/teacher-guidance.json`:

  | Field | Meaning |
  |---|---|
  | `module`, `page`, `source`, `quote` | Where it is and the exact words |
  | `status` | `stated` or `implied` (with the sentence it is implied from) |
  | `move` | What the teacher does: frame, elicit a prediction, ask for evidence, redirect to the model, prompt comparison, prompt control of variables, press for reasoning, surface a rival idea, connect to background, discuss as a class, check understanding, extend |
  | `trigger` | When: before a run, on a named wrong answer, on a named student behaviour, at a question, at the end of a page |
  | `target` | What it points at, as a `surface.json` id where one exists |
  | `learning_points` | Which P5 learning points it serves |
  | `expects` | What a good student response looks like (from `exemplar`) and what the distractors signal (from `distractorsExplanation`) |
  | `generalises_to` | Filled in P9: the framework move it is an instance of |

  The list of moves starts as above and is revised from the data; each revision is
  recorded with the entries that forced it. Class-level moves (discussion, dashboard) are
  kept and marked `class`, because the avatar cannot do them and a teacher view might.

- [ ] **P7: Misconception literature pass — independent.** Run by agents that are **not**
  given the outputs of P5 or P6, only the topic list below and the grade band (default
  grades 6–12, owner to confirm), so that the literature is not read through the lessons'
  own framing. One file per topic in `docs/pedagogy/misconceptions/`:
  - wildfire behaviour and spread (slope, wind, fuel, moisture; the fire triangle);
  - flooding and watershed hydrology (rainfall and runoff, infiltration and permeability,
    the water table, river stage, levees and where the water goes, the meaning of a
    "100-year" flood);
  - risk, probability and uncertainty in natural hazards; climate change and extreme
    events;
  - natural selection and population change (teleology and need-based change, change
    within a lifetime, variation, fitness, chance);
  - inheritance and genotype to phenotype (alleles, dominance, crosses);
  - gene to protein to trait, and reasoning across biological levels;
  - cross-cutting: control of variables and fair tests, reading graphs (height against
    slope — three of four think-aloud students did not understand slope), reasoning from a
    simulation (taking the model for the world, single-run conclusions, randomness).

  Each misconception entry: the claim in a student's words; the correct idea it competes
  with; the source and how much of it was read; age range and how common, where reported;
  how it is detected (a diagnostic item, an explanation pattern); what the literature says
  dislodges it. Candidate starting points, named from the planning session's memory and
  **not verified**: the AAAS Project 2061 assessment site's misconception lists; Driver
  and colleagues, *Making Sense of Secondary Science*; concept inventories for natural
  selection and genetics; the geoscience-education misconception literature indexed by
  SERC; work on control-of-variables instruction. P7 confirms or drops each.
  After P7 is written, a **second step** maps its entries to P5's learning points and to
  the four wildfire misconception families already in the Task 25 codebook, and lists
  lesson-specific misconceptions the literature does not cover.

- [ ] **P8: Knowledge graph, misconception graph, statement bank.** Three stores and
  their schema.
  - `knowledge.json` — nodes are ideas a student is expected to hold (from P5), typed
    content, practice or reasoning, each with the pages where it can be shown and the
    evidence that would show it. Edges: `requires`, `part-of`, `generalises` (the same
    idea in another module — "risk = uncertainty × impact" is shared by wildfire and
    flood).
  - `misconceptions.json` — nodes from P7 and the codebook. Edges: `competes-with` (a
    knowledge node), `often-with` (another misconception), `shown-by` (an observable:
    an answer choice, a setup pattern, an explanation phrase), `tested-by` (an experiment
    in a named simulation that tells it apart from the correct idea — or "none
    possible in this simulation", which matters as much).
  - `statements.json` — short statements in a student's register. Each is tied to one
    knowledge node or one misconception node, to the pages where it can be posed, and
    to which of the three responses below it supports. No statement is marked right or
    wrong on its face to the student.

  *Done when* `scripts/pedagogy-check.mjs` passes: every edge ends on an existing node;
  every statement, misconception and guidance entry has provenance; every `tested-by`
  names actions and targets that exist in `surface.json` or is marked `needs` with the
  missing capability.

### Part 3 — Framing, scaffolds, framework

- [ ] **P9: Pedagogical framing per module** (`FRAMING.md`). For each module: the
  progression of ideas across activities; the inquiry types and what success means for
  each; which reasoning frame applies (wildfire: Lee's inquiry map against Pallant's
  geoscience frame, the reconciliation in `8-geoscience-reasoning-frame.md`; flood: the
  same hazard construct, with mitigation by levee and a forecasting strand; Connected Bio:
  a levels-of-organisation frame to be written); what the teacher's role is assumed to be
  (from P6); where independence is the stated end state (wildfire's Activity 5 has no
  Hazbot on purpose). Fill `generalises_to` in the teacher-guidance store.

- [ ] **P10: Scaffolding specifics per page** (`<module>/SCAFFOLDS.md`). One card per
  simulation page (wildfire eleven, flood nine, Connected Bio's simulation pages):

  | Card field | Content |
  |---|---|
  | Goal | The learning points in play (P5) |
  | Likely states | What the student may have done or believe: the nine wildfire student states where they apply; the misconceptions with a `shown-by` on this page |
  | Evidence available | What the record shows here and what it cannot |
  | Teacher guidance | The P6 entries for this page |
  | Scaffolds | A ladder of supports from least to most, each with: the rung (glance, indicate, emphasise, reveal, focus, ask, tell); the interface target (a `surface.json` id); the action (`lookAt`, `pointAt`, `pulse`, `highlight`, `openGraph`, `say`, `setPrompt`, a family sign); the wording; what would withdraw it |
  | Statements | Which statements may be posed here, by whom, and what each response would lead to |
  | Not possible yet | Scaffolds the page needs that no action supports (to `GAPS.md`) |

  A scaffold is never written against a target or action that `surface.json` does not
  have without being marked `needs`. On flood and Connected Bio nearly every
  evidence-dependent scaffold will be marked `needs`; that list is the point.

- [ ] **P11: The general framework** (`FRAMEWORK.md`). Built upward from P6, P8 and P10,
  not designed first and filled in. It states:
  1. **Inquiry phases** a scaffold can attach to: orient; wonder and predict; plan a test;
     run and observe; compare; explain with evidence; revise; extend. Mapped to the three
     (or four) inquiry types.
  2. **Scaffold moves**, each the generalisation of teacher-guidance entries, with the
     count of entries per module behind it. A move with entries from one module only is
     marked module-specific.
  3. **The ladder** as the intensity axis, with its fading rule, the assistance state
     recorded on every evidence item, and the rule that an elicitation comes before any
     telling.
  4. **The interface axis**: target kinds (a control, a region of the model, a graph
     series or point, a run, a saved run under plan 005, the student's own claim, a
     prompt) and, per kind, the actions that exist per simulation.
  5. **The three responses to a statement**, and what each requires and records:

     | The student | Must supply | The page and avatars do | Recorded as |
     |---|---|---|---|
     | Agrees and supports | Evidence: a run, a point in a run, a graph reading | A family member holds the idea; Hazbot indicates the cited evidence | Support for a knowledge or misconception node, with assistance state |
     | Disagrees and refutes | Countering evidence | The holder's stance drops from confident to unsure when the evidence bears on it | Refutation of a node |
     | Wonders and tests | An experiment that would tell | The avatars indicate the controls involved; nothing is pressed for the student | A prediction captured before the run, then its outcome |

     These are the "adopt", "contradict" and "distinguish" interactions of the
     requirements document §7.1, with "wonder" added as a first-class response; the other
     five interactions there (match, rank, repair, combine, and so on) are mapped or
     left out with a reason.
  6. **Tracking what the student knows.** An overlay on both graphs: per node, a list of
     evidence items, each with its source event, its page, its assistance state
     (spontaneous, elicited, scaffolded, later unaided) and its polarity. Rules carried
     from `6-durable-skills.md`: narrow task-local claims, never a trait score; "not
     observed" is not "low"; no misconception is asserted from one trace — a single
     `shown-by` raises a statement to pose, not a diagnosis. Agreeing with a misconception
     statement is itself evidence, and is handled as an invitation to test, not an error.
  7. **Choosing what to pose next**: from the overlay, prefer a statement whose test is
     possible on the current page; prefer distinguishing two live ideas over confirming
     one; never pose a misconception statement the simulation cannot test without saying
     so in `GAPS.md`.
  8. **What stays with the teacher**: class discussion, dashboard use, grading.

- [ ] **P12: Gaps and the hand-off to a build plan** (`GAPS.md`). Per simulation, what the
  framework needs that does not exist: derived facts and run comparison on flood;
  any run evidence outside Connected Bio's population space; highlighting on flood; a
  statement surface on the page; a store for the overlay; family behaviours (the family
  rig is plan 002's and is a separate session's work — this plan reads
  `docs/design/family/` and does not change it). Ends with a proposed unit list for plan
  007 and the open questions for the owner. Review: `FRAMEWORK.md` and the three stores go
  through the document-review personas before the owner reads them.

## Completion metrics (checkable without judgment)

`node scripts/pedagogy-check.mjs` is written in P4 and grows with each store. It exits 0
only when every check for the stores that exist passes; `node --test scripts/` covers it.
Every unit: its `docs/completion/P<n>.md` exists and has a "Not verified" section.

| Unit | Metric |
|---|---|
| P0 | Every URL a script finds in the three sequence JSON files and the saved module pages is a row in `SOURCES.md` with one of the states `on disk`, `not fetched`, `behind login` |
| P1 | The two `TEACHER-EDITION.md` files are regenerated byte for byte by their script; item counts equal flood 152 + 43 and Connected Bio 86 + 77, or `P1.md` gives the counted difference |
| P2 | No `SOURCES.md` row is left `not fetched`: each is `read`, `not available` with the HTTP status, or `owner to export`; every fetch is in a request log with URL and status |
| P3 | A `PUBLICATIONS.md` for flood and for Connected Bio; every item carries `full text read` or `abstract only` |
| P4 | The check confirms every id in `surface.json` exists in `packages/contracts/src/sims/` |
| P5 | `lesson.json` has an entry for every simulation page (wildfire 11, flood 9, Connected Bio as counted in P1); every entry has provenance and one of `verbatim`, `paraphrase`, `inferred` |
| P6 | Every Teacher Edition item from P1 and from `4-activity-sequence.md` is either an entry in `teacher-guidance.json` or in a listed exclusion with a reason; every entry has `status` `stated` or `implied` |
| P7 | Seven topic files; every misconception entry has a citation and a reading depth; `P7.md` states that the agents were not given P5 or P6 output and lists their prompts |
| P8 | The check passes: no dangling edge; every statement ties to exactly one node; every `tested-by` names ids in `surface.json` or is marked `needs` |
| P9 | `FRAMING.md` has a section per module; no `teacher-guidance.json` entry has an empty `generalises_to` |
| P10 | One card per simulation page, counts as P5; the check finds no target or action outside `surface.json` that is not marked `needs` |
| P11 | `FRAMEWORK.md` has the eight numbered parts; every scaffold move cites its entry count per module |
| P12 | `GAPS.md` lists every `needs` marker found by the check, each once |

## Order and parallelism

P0 → (P1 · P4) → (P2 · P3 · P7) → P5 → P6 → P8 → P9 → P10 → P11 → P12.
P7 runs in parallel with the extraction and must not read it. P1 and P4 need no network
and no owner decision, so they can start as soon as plan 004 closes.

## Boundaries — do not

- Log in to any Concord host, the portal, or a dashboard; fetch anything D1–D3 has not
  allowed; contact Concord staff or authors.
- Copy student data in, from `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis` or
  anywhere else. Cite aggregate findings only.
- Put the owner's name, email or project name in a request to an outside service.
- Change engine code, `packages/stage/`, `docs/design/family/`, or the wildfire source
  catalog in `docs/research/pedagogy/` (corrections to it go in a new file that says which
  claim it corrects).
- Present an inferred learning goal, an implied teacher move or an unverified citation as
  if it were stated in a source.
- Spend money.

**Bail out and report — do not decide:** a source needed for a module's learning goals
exists only behind a login; a paper central to a misconception topic cannot be read at
all; the literature and the lesson's own answer key disagree on what is correct; the
framework would require Hazbot to operate a simulation.

An honest failure is a store entry marked "not found" or "not read", with what was tried.

## Rejected options

- **Design the framework first, then fill it from the lessons.** Rejected: the owner asked
  for teacher guidance to be extracted and then generalised, and plan 003's history shows
  frames written ahead of the data needed correcting (`8-geoscience-reasoning-frame.md`,
  its own section 8).
- **One store for learning points and teacher guidance.** Rejected: the owner asked for a
  separate store; the two answer different questions (what is to be learned; what a
  helper does) and the second is what generalises to the avatars.
- **Run the misconception pass after extraction, seeded by it.** Rejected: the owner asked
  for an independent pass; seeded searches find what the lessons already name.
- **Build knowledge tracing now.** Rejected for this plan: flood and Connected Bio have no
  derived facts, so there is nothing to trace against yet. The stores come first.
- **Free-text model diagnosis of misconceptions.** Not considered here; model use is
  governed by the requirements document §4.6 and no model API is called by this plan.

## Risks

- Teacher Edition text is not fully trustworthy: wildfire's has 15 authoring
  inconsistencies and 47 unattached wrappers (`4-activity-sequence.md` §8). Expect the
  same in the other two; record, do not repair.
- The flood and Connected Bio learning goals may exist only in documents this session
  cannot reach. Then P5's learning points for those modules are inferred from the pages
  and tips, and say so.
- A misconception from the literature may not be testable in the simulation at hand. That
  is a finding for `GAPS.md`, not a reason to drop it.
- Statement wording is ours, not a source's; it is marked `inferred` and needs the owner's
  and a teacher's eye before any student sees it.

### Answer recorded 2026-12-01, later in the session (the owner, in session)

- **D2, widened for one document.** P5 bailed out (`docs/completion/P5-BAILOUT.md`): the flood
  learning goals F1–F8 are only in "Copy of hazard construct-learning goals"
  (`14dIfrUHXBwWvAWofq6ssUlcpM7zCWAFM6tE1PI4IiUA`), and the anonymous export returned HTTP 401. Asked
  how to proceed, the owner chose "Allow one gws read": that one document may be read through
  `/usr/local/bin/gws` (read-only), saved under `docs/inputs/teacher/flooding-model/`, and cited
  verbatim. This widens D2 for that document only.

### Correction recorded 2026-12-01 (P12 review)

The table in "What is already known", row "What Hazbot can do there", says of Connected Bio: "no run except
in the population space". On `main` as plan 004 left it, Connected Bio's adapter has no `runLifecycle` and no
`runData` (`docs/pedagogy/store/surface.json`, `sims["connected-bio-spaces"].capabilities`), so **no run is
derived anywhere in Connected Bio**. `M3b.md` agrees ("Connected Bio has no run outside its population space,
and no derived facts"; its test reports run count 0). The cell is left as written; this note corrects it.

### Answer recorded 2026-12-01, at the close of P12 (the owner, in session)

- **Orchestrator model.** The goal's discipline says "Fable 5.2 orchestrates". P0–P12 were orchestrated by
  Claude Opus 5.5, which every completion note discloses (`docs/completion/P0.md` onward). Asked whether to
  accept that, have Fable re-verify, or leave the goal open, the owner chose "Accept as done": the deviation
  is accepted, and the goal is closed with P0–P12 complete. The open questions in `docs/pedagogy/GAPS.md` §4
  remain the owner's, for later.
