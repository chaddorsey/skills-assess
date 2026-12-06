# Our approach beside the Wildfire Scaffolding Matrix (WM-75)

Written 2026-12-05 by the orchestrator (Claude Fable 5.2) at the owner's request: "write up a brief document about how
this approach and findings compare to ours". Repository `/Users/chaddorsey/Dropbox/dev/hazbot`, branch `flood-chooser`.

**What was read.** Four files in `docs/scaffolding-matrices/` of the public repository
`concord-consortium/wildfire-model`, branch `WM-75-ai-scaffolding-matrix-for-wildfire-sim`, at commit `423cbad88be1`,
fetched unauthenticated on 2026-12-05: `skills-library.md` and `task-25.md` in full; `task-25-layout-B.md` and
`task-25-layout-C.md` skimmed (the same content regrouped by evidence stage, and by contributing factor). All four are
marked drafts. Nothing else on that branch was read, so this compares documents, not implementations.

**What "ours" means here.** The work in this repository: the claims map and menu (plan 012), the flood data analysis
and the engine design drafted from it (plan 015: `docs/analysis/flood-data/`, and
`docs/design/2026-12-05-flood-engine-and-scaffolding-design.md`), and the rulings in
`docs/pedagogy/SYSTEMS-REASONING-AND-PLAN-010.md`. A caution on "findings": the matrix is a design document for one
wildfire task; our measured findings are from 308 students on the flood module. Where the two meet, it is by analogy
between simulations, not a like-for-like comparison.

## In one paragraph

The two agree on the stance and differ in the unit of account. Both say the goal is inquiry and not compliance, both
take evidence from the simulation's logs together with what the student says, both send a student back to the model
rather than telling them they are wrong, and both treat what the model leaves out as something a student should come to
see. The matrix organises all of this around **skills a student has shown** (generic practice and crosscutting skills,
bound to a task, tracked across tasks by an AI that converses with the student). We organise it around **claims a
student holds and what stands behind each** (stance, evidence by tier of certainty, no verdict), with moves limited to
approved statements, questions and wordless pointing. Each has something the other lacks.

## Where the two agree

| Point | The matrix | Ours |
|---|---|---|
| Inquiry, not compliance | "The goal is inquiry, not compliance. Do not walk the student step by step to the 'correct' setup." Its design note 1 says the existing rule set 25's step-by-step set-up coaching "conflicts with this matrix's inquiry stance" | ruling S7 and plan 007 amendment 18: a set-up pattern never raises a statement about procedure by itself; the design has no situation that treats exploration as a fault |
| Order is not a script | "Prerequisites set the usual order for raising a skill. They are not a script. If a student brings up a later idea on their own, follow it" | concepts enter just in time from the student's own path; reach should rank, not gate (design sections 6, 6a) |
| Shown, not told | "A skill counts as shown when the evidence columns support it, not when the student has been told about it" | evidence tiers; nothing asserts a claim to the student |
| Two sources of evidence | a "model evidence" column (log events and outcomes) and a "behavior/actions evidence" column (answers, chat) for every skill | the record's facts, and stances and answers; joined per claim |
| Claims should rest on the student's own runs | `argue.claim_from_evidence`: "a claim made after qualifying evidence exists and consistent with it. Points to that evidence" | the evidence request ("Which run shows that?") and the attested tier |
| Send them back to the model | every alternative idea has a probing question that "sends them back to the model", "not to tell them it is wrong" | rival statements and triads; bringing a claim back beside a later run |
| The model's limits | `ccc.model_limits`: know which causes a model includes before using it as evidence; do not conclude the sun does not matter because the model lacks it | "a named limit of the model" in the systems profile; the proposed "about this model" note |
| Mechanism comes from outside the model | design note 3: the uphill effect is an empirical factor, "the mechanism has to come from the student and the matchstick video, not from the model" | the Flood Explorer does not model runoff of rain; mechanism claims are state-only there and go to the Lab water model (plan 016) |
| Reading the display is a skill | `model.read` is the foundation of every other row | twenty display-reading concepts with no on-screen explanation (`E1b-concept-map.md`) |
| What a snapshot showed matters | design note 2: send "the state of the model at the moment the snapshot is taken", which needs a new model event | saved runs and moments store the run and its state (plan 005); seen-enough moments read state, not a clock |

## Where they differ

**1. Skills shown, against claims held.** The matrix's row is a skill (`setup.fair_comparison`,
`evidence.separate_causes`, `ccc.interacting_causes`), defined once in a library and bound to each task, so that "a
student who separated two causes in Task 25 has shown `evidence.separate_causes`, and that counts when a later task
asks for it again". Our row is a claim about the phenomenon, with the student's stance and the evidence behind it. We
carry competence only in the reporting layer (plan 010), as evidence items against a rubric, never in the engine. The
matrix can therefore say what a student can do across tasks; we can say what a student thinks and why, claim by claim.

**2. How central fair comparison is.** In the matrix's practice strand the prerequisite chain runs through it:
`model.read` → `setup.fair_comparison` → `evidence.compare_outcomes` → `evidence.replicate` and
`evidence.separate_causes` → the argument skills. Each row has a "Not yet" description, several of them about set-ups
("two sparks in one zone", "a different vegetation or drought per zone with no stated reason", "changes several factors
at once and credits the result to one of them"). Our rulings go the other way on exactly this: evidence is credible
when it fits the kind of claim (S2), a fair test alone stops at Analyzing (S3), exploration is never negative evidence
and no descriptor is worded as a correct or incorrect set-up (S4). The matrix is not a checklist, and its crosscutting
strand (`ccc.multiple_causes`, `ccc.interacting_causes`) reaches toward the system; but the spine of its evidence is
the controlled comparison, and its "Not yet" column is the kind of descriptor we ruled out.

**3. What the AI may do.** The matrix is written to instruct a conversational AI (it calls it CogOS): there is chat,
the probing questions are text the AI would say or adapt, and alternative ideas are detected by reading what the
student writes. Ours has no chat; a move is an owner-approved statement to take a stance on, a question with no
verdict, or a wordless look, point or ring; no model reads student text until the owner sets terms (plan 010 K4). The
matrix gains reach (it can respond to anything a student says) and takes on the risk the systems document names
(content accuracy, and answers arriving by conversation). We give up reach for control.

**4. Certainty of evidence.** The matrix counts a log pattern as evidence that a skill was shown, sometimes with a
caution ("weak on its own, since it could be fiddling"; "student evidence is only as good as this difference"). We
split the same thing into tiers: exposed (it was on screen), attended (they did something that points at it), attested
(they said so), and treat raising the tier as the scaffolding's job. The matrix's two evidence columns hold the same
ingredients; it does not grade the join between them.

**5. Correct answers.** The matrix lists keyed answers and target mechanisms and reads a claim against the direction of
the student's own data. Our product holds no correctness at all (it appears only in the analysis); a rival idea is a
stance like any other.

**6. Scope and grain.** The matrix is one task on two pages, worked in depth: exact log conditions per skill (for
example opposite-signed `tpi` for the two sparks with equal vegetation and drought), a rubric for the open response,
nine alternative ideas with detection and probes. Ours is a whole module at a coarser grain per claim. The matrix is
the more usable document for one page; ours is the more general frame.

## What our flood data says about assumptions the matrix makes

By analogy only: different simulation, different module, students with no scaffolding.

- **"Watched it burn out" as evidence of reading the model.** The matrix takes a run that stops or ends by itself as
  the sign the student watched. In the flood logs 23% of runs end by themselves; half the cut runs were cut after the
  flood had peaked. Natural ends alone would read 1,071 of 4,586 runs where a state-based "seen enough" rule reads 2,453
  (`B0-converter.md`, `B1-replay.md`). If wildfire students behave similarly, that row under-counts.
- **"A claim made after qualifying evidence exists."** 173 of 308 flood students made the run that bears on an answer
  only after answering, and never went back; real revisions are 5% of answers (`D2-stalls.md`, `C3-revisions.md`).
  Unaided, this skill would read "not yet" for most students for a reason that is about revisiting, not arguing.
- **"Points to that evidence."** For one claim, 102 of 116 students who had seen the evidence and stated the claim did
  not point to it; 14% of students ever compare two conditions in writing (`D1-interactions-and-responses.md`,
  `C2-response-types.md`). The behaviour the matrix asks for is rare unprompted, which supports making the request for
  evidence an explicit move.
- **Changing a second factor "could be fiddling".** In the flood data interaction types follow the page, not the
  student; nobody is a consistent one-factor experimenter (`B2-interactions.md`). A skill "shown once" in one task may
  not travel, which bears on the library's own open question 1.
- **"Faster means bigger."** The matrix's last alternative idea has a flood twin: students answer about flooded area
  far better than about how long the flood lasts (71% against 46% on a paired item; `E1b-concept-map.md` citing
  `C1-keyed-items.md`).
- **Ideas taught on earlier pages.** The matrix names `fire.triangle` and `fire.wind_drives_spread` as taught earlier.
  Our inventory found that only 18 of 119 flood concepts come from exploring a simulation alone; 27 are outside and
  critical. An open environment has to supply what "the earlier page" supplied.

## What each could take from the other

**For us, from the matrix.**
- A generic, cross-task vocabulary for practices and crosscutting ideas. Plan 010's evidence items are close; the
  library's "evidence shape, in any model" column is a cleaner statement of the same thing and is worth aligning with.
- `model.read` as a first-class, foundational row. Our data arrives at the same place from the other side (displays
  not consulted, controls misread); the matrix simply starts there.
- The alternative-ideas table as a form: idea, how to detect it, which understanding it undermines, and a probe that
  uses the student's own runs. Our rival statements carry the idea; the matrix's probes are better at pointing back to
  what the student already has ("What did *your* graph say?").
- Its log-level precision for a single page, as a model for how a claim's seen-enough condition should be written.

**For the matrix, from us.**
- Evidence tiers, and "seen enough" read from the model's state rather than from a run ending.
- Evidence fitted to the kind of claim, so that a run changing two things is evidence for an interaction rather than a
  "not yet"; and no negative descriptors of set-ups.
- The revisit move: hold what the student said and raise it beside the run that bears on it.
- A prior inventory of what a task presupposes from outside the simulation.
- Measured base rates before thresholds: how often the evidence patterns occur unaided.

## Not verified

- The matrix was read from four draft files at one commit; its authors' intentions beyond the text, and anything built
  from it, are unknown to us.
- Layouts B and C were skimmed, not compared row by row.
- The flood figures are from unscaffolded students on a different simulation; coded figures rest on partial coding
  with agreement measured on six questions.
- Nothing in this document was discussed with the matrix's authors.
