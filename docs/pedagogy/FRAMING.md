# Pedagogical framing per module (plan 006, unit P9)

Written 2026-12-01 by the orchestrating session (Claude Opus 5.5; the goal names Fable 5.2),
worktree `~/.hazbot-worktrees/pedagogy`, branch `pedagogy`. Built from the stores, not the other way round:
`store/lesson.json` (P5), `store/teacher-guidance.json` (P6), `store/misconceptions.json` (P8) and the
wildfire catalogue in `docs/research/pedagogy/`. Counts are computed from the stores at commit time;
reasoning that is ours is said to be ours.

## 0. What the three modules share, and how guidance generalises

**One inquiry-phase vocabulary** (the plan's, P11 part 1): orient; wonder and predict; plan a test; run and
observe; compare; explain with evidence; revise; extend.

**Every teacher-guidance entry now has `generalises_to`** (`node scripts/pedagogy-generalise.mjs`). It holds
one framework move and one phase, set by two rule tables in that script. The tables are P9's inference;
`teacher-guidance.json` marks every value `inferred` and quotes the rule that produced it.

| Teacher move (P6) | Framework move |
|---|---|
| frame; connect to background; orient to the interface | orient |
| teacher background | teacher (stays with the teacher; no move toward the student) |
| elicit a prediction | elicit |
| surface a rival idea | rival |
| ask for evidence; redirect to the model | evidence |
| prompt comparison; prompt control of variables | compare |
| press for reasoning | reason |
| check understanding | check |
| extend | extend |
| discuss as a class | class |

Phase comes from the move where the move fixes it: elicit → wonder and predict; compare → compare;
extend → extend; teacher → orient. **Exception** (added after the P12 review): a compare, evidence or
reason move triggered before a run is planning the test, so its phase is "plan a test". Orient and teacher
moves keep phase "orient" whatever their trigger: 18 "orient to the interface" entries and 1 "frame" entry
are triggered before a run, and they stay orient. Otherwise the phase comes from the trigger:

| Trigger | Phase |
|---|---|
| start of page, before the activity | orient |
| before a run | plan a test |
| during a run, a named behaviour | run and observe |
| after a run | compare |
| at a question | explain with evidence |
| a named wrong answer, end of page, after the activity | revise |

**What the Teacher Edition asks of the adult, across 861 entries** (W / F / C):

| Framework move | Wildfire | Flood | Connected Bio |
|---|---|---|---|
| check | 156 | 139 | 56 |
| orient | 43 | 31 | 98 |
| teacher | 32 | 15 | 30 |
| class | 14 | 29 | 42 |
| evidence | 11 | 4 | 20 |
| compare | 10 | 3 | 21 |
| reason | 6 | 9 | 19 |
| extend | 8 | 12 | 16 |
| rival | 6 | 4 | 15 |
| elicit | 1 | 2 | 9 |

By phase over all three: explain with evidence 431, orient 175, revise 84, run and observe 68, compare 47,
extend 36, wonder and predict 12, plan a test 8.

Reading (ours): the written teacher role concentrates on two moments, before the work (orient) and at the
questions afterwards (check). Little is addressed to the moment a student decides what to run: 8 entries
plan a test and 12 elicit a prediction, out of 861. A first version of this file said 0 for "plan a test";
that was an artefact of the rule table, corrected after the P12 review. The
owner's engine decisions put an elicitation and a captured prediction exactly there ("ask before telling";
"capture a prediction before a run", README decision 5). That is new support, not a translation of
existing teacher guidance, and FRAMEWORK.md says so.

## 1. Wildfire (sequence 830, 11 simulation pages)

**Progression of ideas.** The content goals W1–W8 form one hazard progression (`LESSON.md`):
- phenomenon (W1–W3, Activity 1, no simulation);
- factors that drive spread (W4: drought, wind, slope, vegetation, suppression, on the seven causal pages
  A2P3–A3P5);
- uncertainty and risk at a place (W5–W6, A4P1);
- human action that changes risk (W7, A4P4, A4P6);
- future risk (W8, A5P5).

The same eight-step construct runs through flood, F1–F8 (`knowledge.json` `generalises` edges).

**Inquiry types and what success means** (settled in the sources; `lesson.json`):

| Type | Pages | Success, as the catalogue defines it |
|---|---|---|
| Causal | 7 (A2P3–A3P5) | Control of variables: a contrast that varies the target factor and holds the rest (the nine student states, from "has not run" to "well-formed") |
| Forecasting | 1 (A4P1) | Scenario set-up plus repeated, perturbed runs, judged as likelihood |
| Mitigation | 3 (A4P4, A4P6, A5P5) | Iterative trial and error against a baseline ("intervention without baseline" is a named failure) |

**Reasoning frame.** Two axes, as `8-geoscience-reasoning-frame.md` §5 proposes and §§8–9 correct:
- a *process* axis (generate evidence, transform it, argue: Lee's inquiry map);
- a *reasoning* axis (materials, time, space, geography; systems as the links between them: Pallant, from
  Pyle and the SERC habits of mind).

Control of variables in a simulation is legitimate on Pyle's account (§8). Practice points are the NGSS
grade 6–8 elements (LP-W-P1…P6); reasoning points LP-W-R1…R6 add claim–evidence agreement, uncertainty in
prediction, and simulation-to-world limits.

**The teacher's assumed role.**
- Mostly checking (156 of 287 entries) and orienting (43). Background addressed to the teacher is 32.
- Class-level work is small: 23 entries are flagged `class: true` (whole-class work the avatar cannot do).
  The framework move "class" (teacher move "discuss as a class") is narrower: 14 entries.
- The module was built for Hazbot to carry the in-task support. The question gate on every simulation page
  ("Run the model and click Hazbot Analysis before you answer the questions!") is the only enforcement, and
  no question is required (`4-activity-sequence.md`).

**Independence.** It is the stated end state: "Hazbot is not available during the Future Investigation"
(Quick Start Guide; `5-original-module-background.md` line 614). A5P5 has no Hazbot on purpose (its card has no Hazbot rung, and its statement responses are the page's), and the
page text fades from six numbered click-steps (A2P3) to "Place one spark anywhere you want" (A5P5).

## 2. Flood (sequence 678, 9 simulation pages)

**Progression of ideas.** F1–F8 (verbatim, from the GeoHazard goal table) are the same hazard construct,
with flood's factors (F4: precipitation amount, intensity and duration; topography; proximity to the river;
vegetation; permeability; river level). The pages introduce the factors in stages; the simulation's
controls appear as they are needed (`CURRICULUM.md` §3):
- topography (A1P7);
- storm amount and duration (A2P1);
- the water table, with gauges (A2P6);
- permeability, via the map from past to present (A3P4);
- levees (A4P5, A4P7);
- extreme rain and the future map (A5P2, A5P4, A5P5).

The "Flood Diamond" (precipitation, topography, permeability, water table) organises the activities.

**Inquiry types.** None were settled in the sources. P5 inferred them:

| Type | Pages | Success (ours, by analogy with wildfire's definitions) |
|---|---|---|
| Causal | A1P7, A2P1, A2P6, A3P4 | One factor varied, others held. A2P1's own prompt ("keep track of the investigations you run") and A2P6's three runs at low, medium and high water level are control-of-variables designs; A3P4 varies the map itself |
| Forecasting | A5P2, A5P4 | A projected condition (extreme rain; the future map) set up and its impact judged. A5P2 is the least clear call: it is also a two-run comparison |
| Mitigation | A4P5, A4P7, A5P5 | Levees placed, run, and judged against the unprotected case, including where the water goes instead (LP-F-R6) |

**Reasoning frame.** The same two axes as wildfire, with two flood-specific strands:
- risk as likelihood × damage at a place (LP-F-R1). The pages pose it as "Consider both the likelihood of
  flooding and the damage";
- uncertainty explained with evidence. Flood keeps the certainty-rating pair that wildfire removed (A3P4,
  A4P7): "How certain are you…?" then "explain why you are certain or uncertain", and the key says "There is
  no correct answer". LP-F-R2 follows "GeoHazard: Teaching Uncertainty and Risk".

**The teacher's assumed role.**
- More class-level than wildfire: 35 of 248 entries are flagged `class: true` (29 have the move "discuss
  as a class"). They cover Class Dashboard reading, discussion of real floods
  and socioscientific issues, and the module Summary Table.
- In-task: answer keys (139) and orientation (31).
- Only 4 entries ask for evidence and 3 prompt comparison, though four pages are comparisons by design.
- Flood has no Hazbot in its curriculum: the adult is the only helper the Teacher Edition imagines.

**Independence.** It is not stated as a goal in any flood source read. Inferred from the pages: the bold
prescribed settings give way to the student's own levee placement under a budget (A5P5: "You can only
build 10 levees"). The final simulation page is the least scripted.

## 3. Connected Bio, Deer Mouse (sequence 573, 21 simulation pages)

**Progression of ideas.** It runs across biological levels, as the module states it (Curriculum Guide; Ellis
et al. 2021):
- population and environment, with predation (Unit 1);
- cell and membrane: a hormone, a receptor and a signal protein lead to eumelanin (Unit 2);
- protein structure: one amino acid (Unit 3);
- gene, alleles, chromosomes and inheritance by breeding (Unit 4);
- back to the population, with inheritance and mutation under the student's control (Unit 5).

LP-C-R3 states the frame: "A trait, such as fur color, is influenced by factors at many levels, from the
environment down to the DNA."

**Inquiry types.**

| Type | Pages | Success (ours) |
|---|---|---|
| Causal | A2P2, A2P3, A4P4, A5P3, A5P4, A13P3 | A factor varied with replication: three trials per environment (A2P2, A2P3) and the trend judged over noise (LP-C-R5); substances added one at a time (A4P4); a group-designed investigation (A13P3) |
| **observe-and-sample (proposal)** | 10 pages, e.g. A4P3, A8P3, A10P4 | Inspecting and measuring at a level and relating it to the level above (LP-C-R2: "relate changes in cell function to macro-scale phenomena"). Success is a cross-level link, not a contrast |
| **designed-cross (proposal)** | A11P2–A11P6 | Choosing parents, breeding enough litters, and reading typical against individual results (LP-C-R4: "It can easily take hundreds of offspring…") |

The two proposals are P5's (marked `"proposal": true`). The owner's decision 5 accepted "three separate
policies for causal, forecasting and mitigation tasks"; adding two more is an owner decision (GAPS.md).

**Reasoning frame.** A levels-of-organisation frame. The plan says it is "to be written"; this is the
first statement of it, and it is ours:
- the process axis is the same (generate evidence, transform it, argue);
- the reasoning axis is the *levels* (population, organism, cell, protein, DNA), with systems reasoning as
  the links between levels. This mirrors Pyle's "systems as links between dimensions" in the geoscience
  frame;
- a single-level statement ("mice in the field are darker") is one link; a chained one ("a different amino
  acid changes the receptor's shape, so no signal reaches the cell, so less eumelanin, so lighter fur, so
  hawks see it on dark soil") is many.

The literature agrees this chaining is hard (P7 `gene-protein-levels.md`: gene-as-trait, protein missing
from the gene-to-trait story, levels not interrelated).

**The teacher's assumed role.**
- The most active of the three: 326 entries, of which 179 are stated.
- Orientation (98) and class discussion (42 with the move "discuss as a class"; 62 flagged `class: true`,
  including the Driving Question Board on A11P4–A11P5).
- More evidence (20), comparison (21), reasoning (19) and rival-idea (15) moves than the other two
  together in some rows.
- The Teacher Edition expects the teacher to manage pacing across 25 days and a paper Field Notebook in
  which much of the student's data lives. Our record does not see the notebook.

**Independence.** The guided steps of Unit 1 (A2P2's "Use each environment three times…") give way to
student questions in Unit 4 (A11P4: "Brainstorm and record at least 2 questions"; A11P5, "Explore your
questions"). They end in a small-group investigation the students design (A13P3: "discuss and decide on a
question to ask"). Independence is not called the end state in any source read; this reading is ours.

## Not settled here

- The rule tables above are one defensible mapping; another reading of "frame" (orient vs elicit) would move
  about 90 entries. The owner may change the tables; `generalises_to` regenerates.
- The two proposed Connected Bio inquiry types, and flood's inferred typing.
