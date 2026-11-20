# Science and engineering practices — as inputs to the Hazbot learner model and teacher report

Research note 11 of the pedagogy series. Written 2026-11-20 in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`. Not a plan. No engine work is
implied by anything here.

**Purpose.** Hazbot is an avatar that accompanies middle/high-school students through a
wildfire simulation module. A planned pedagogical engine records every piece of
evidence with the help the student had and must ultimately give a teacher evidence of
proficiency and growth in NGSS practices, problem solving and critical thinking, plus
suggested supports. Note 6 (`docs/research/pedagogy/6-durable-skills.md`) catalogued
the owner's Drive notes on problem solving (PS) and critical thinking (CT). This note
does the same for the third leg: the owner's notes on NGSS science and engineering
practices (SEPs). It follows note 6's structure and does not repeat it; where a rule
is already recorded there (assistance states, the evidence ladder, the teacher card),
this note cites note 6 and adds only what the SEP folder says differently.

**Sources.** One Google Drive folder, "Science and Engineering Practices — Assessment
Research" (`1RG56nJiIk3mNvaCvZkoWpeAtzXlYu2mr`), compiled 2026-11-11, plus one
takeaways document and one guide in the sibling "Portraits of a Graduate" folder and
the one index document in the sibling "Frameworks referenced in New Vision" folder.
Read through the authenticated `gws` CLI, read-only, on 2026-11-20. Section 1 is the
inventory. Section 6 lists what was not read.

**How to read the claims.** Three layers, as in note 6:

1. *What a published source says* — as reported by the notes, except four PDFs whose
   pages were opened directly to copy descriptors verbatim (NGSS Appendix F pp.1–14;
   NGSS Evidence Statements front matter pp.5–6, 13–17; Schwarz et al. 2009 Tables 3
   and 4; McNeill & Krajcik 2008 PDF p.8 and Appendix B).
2. *What the owner's notes propose* — the notes label their own content "proposed",
   "not validated", "not adopted proposal language". That status is preserved.
3. *This note's inference* — confined to sections 4 and 5 and to paragraphs marked
   **[inference]**.

**Citation keys.** Title and Drive id:

| Key | Title | Drive id |
|---|---|---|
| SEP-TAKE | TTP-P Takeaways — Science and Engineering Practices — First Pass | `1YMXcvZjB7zu7EoWeAzVWiSBOdW7X0jZXHgdMQp9YpJ4` |
| SEP-GUIDE | Science and Engineering Practices — Annotated Assessment Research Guide | `1Ak2wDKSgjcJKYYWw5aduwQpFrHeSDXDpMOp1cCsIcjQ` |
| SEP-S04 | S04 — HTML/Abstract Source Notes | `1nJcauR3crb1XnlCALntZKYyHTNR9tQKNuxP_DFDExBY` |
| SEP-S13 | S13 — HTML/Abstract Source Notes | `1O1lrsmqdJdlGLPWxsystrqQWO_qXVvgVPNarNMgF9U8` |
| SEP-BIB | Bibliography.csv (science and engineering practices folder) | `1UPGN6tmo7UlE7bAufFcdYW7Oo1bjE3r-` |
| PDF-APPF | NGSS2013AppendixF.pdf | `1v_llsQebBZ7vW7iCRlFT9AC9IlYbfWMR` |
| PDF-ES | NGSS2015EvidenceStatementsFrontMatter.pdf | `1gxOu2iMyyBM9U4rN1BEBG0kiNLXU53uN` |
| PDF-SCHWARZ | Schwarz2009ModelingProgression.pdf | `1zlEGan4KttJTof3PoEozJfRR-_Cllo9S` |
| PDF-MCNEILL | McNeill2008ScientificExplanations.pdf | `1VgLxSd3EqkP9LLjg8mWz293zKcvWzUlS` |
| POG-TAKE | TTP-P Takeaways — Portraits of a Graduate — First Pass | `1r0oi3VVtR2MEdlmcYGQRdYBnBasYw1ocSu9YS4OoUL8` |
| POG-GUIDE | Portraits of a Graduate — Annotated Research Guide | `1q1HRI-cbBfA4Jtohq35sRcBCZk5_eEg2_XXhFLSv7js` |
| NV-INDEX | Source Index — New Vision pages 6–7 — 12 Frameworks and Recovery Notes | `1PqJRJMIF273dyMN2zDa-EEkourQrgoe7snOl7g8m0Pc` |
| NOTE6 | `docs/research/pedagogy/6-durable-skills.md` (this repo) | — |
| NOTE5 | `docs/research/pedagogy/5-original-module-background.md` (this repo) | — |
| REQ | `docs/brainstorms/2026-11-20-pedagogical-engine-requirements.md` (this repo) | — |

**Headline findings for the engine design.**

- The notes refuse "eight generic latent scores". A practice is "disciplinary
  knowledge-in-use, integrated with a core idea, crosscutting concept and grade band"
  (SEP-TAKE §1). A practice name on an evidence item is not an NGSS alignment; every
  task "must identify its grade-band elements, disciplinary core idea and crosscutting
  concept" (SEP-TAKE §3a).
- The notes rank the practices by how tractable they are in a simulation, not by
  importance: SEP 3 and SEP 4 are the "trace-rich core"; SEP 6 is the "elicitation
  bridge"; SEP 7 is "selected individual aspects"; SEP 2 is "conditional"; SEP 1 is
  "supporting"; SEP 5 "selective"; SEP 8 "supporting / conditional" (SEP-GUIDE
  coverage matrix).
- Operating a fixed simulation is model *use*, never model *development*: "Slider
  changes in a fixed simulator do not establish model development" (SEP-GUIDE matrix
  row 2). The wildfire module therefore gives evidence for using and evaluating a
  model, not for developing one.
- "A supplied goal or selected menu question does not demonstrate independent
  formulation" (SEP-GUIDE matrix row 1) and "Mark AI-supplied alternatives or
  rebuttals as assistance rather than independent reasoning" (SEP-TAKE §3a row 7).
  Both bear directly on the family-sign design in REQ §7.1, where every rival idea is
  supplied by a sibling avatar (section 4.1).
- Student–AI interaction does not establish the peer-critique elements of SEP 7:
  "peer critique and collaborative argument practices are not established by
  student–AI interaction" (SEP-TAKE §3a row 7).
- NGSS itself gives end-of-band expectations (grades 6–8, 9–12), not proficiency
  levels inside a band, and the notes say so: "A standards progression is not a
  psychometrically calibrated scale" (SEP-GUIDE S01). The collection contains no
  within-band rubric for any practice except two research progressions for modelling
  (Schwarz et al.) and one explanation rubric (McNeill & Krajcik), both middle-grade.
- The teacher-facing unit is the same card as in NOTE6 §4.3; the SEP notes add two
  worked cards and the rule that a prompt naming the concept is "content-cued", a
  different condition from a neutral prompt (SEP-TAKE §8 Example 2).

---

## 1. Inventory

### 1.1 "Science and Engineering Practices — Assessment Research" — folder `1RG56nJiIk3mNvaCvZkoWpeAtzXlYu2mr`

16 items: four Google Docs (takeaways, guide, two source notes), one CSV, eleven
PDFs. Folder modified 2026-11-11 (UTC).

| Title | Type | Id | Gist | Read here |
|---|---|---|---|---|
| TTP-P Takeaways — Science and Engineering Practices — First Pass | Google Doc | `1YMXcvZjB7zu7EoWeAzVWiSBOdW7X0jZXHgdMQp9YpJ4` | Bottom line; what the research supports; task / trace / AI role split; a five-practice evidence matrix (SEPs 3, 4, 6, 7, 2); a runoff episode; validation priorities; four worked OpenSciEd grade 6 examples (thermal wall, thunderstorm model, one-way mirror, continental collision) with evidence bundles and two teacher cards | Full |
| Science and Engineering Practices — Annotated Assessment Research Guide | Google Doc | `1Ak2wDKSgjcJKYYWw5aduwQpFrHeSDXDpMOp1cCsIcjQ` | Six ranked readings; coverage matrix for all eight practices; assessment architecture and validation plan; 13 annotated sources (S01–S13); access gaps | Full |
| S04 — HTML/Abstract Source Notes | Google Doc | `1nJcauR3crb1XnlCALntZKYyHTNR9tQKNuxP_DFDExBY` | Source note for the Next Generation Science Assessment "Design Process" web page: performance expectation → learning performance → task features → component rubric | Full (about 850 characters) |
| S13 — HTML/Abstract Source Notes | Google Doc | `1O1lrsmqdJdlGLPWxsystrqQWO_qXVvgVPNarNMgF9U8` | Abstract-only note for Erduran, Simon & Osborne (2004) on Toulmin's Argument Pattern; full text not acquired | Full (about 1,070 characters) |
| Bibliography.csv | CSV | `1UPGN6tmo7UlE7bAufFcdYW7Oo1bjE3r-` | 13 rows (S01–S13), 9 columns: citation, URL, DOI, Drive id and URL, read status, type, rights/limits | Full. Same sources and read-status text as the guide's annotations |
| NGSS2013AppendixF.pdf | PDF (S01) | `1v_llsQebBZ7vW7iCRlFT9AC9IlYbfWMR` | 33 pages. Practice descriptions and the practices matrix by grade band | PDF pp.1–14 (introduction, guiding principles, condensed matrix). pp.15–33 not read |
| NRC2012FrameworkChapter3.pdf | PDF (S02) | `1vXZFY5ubGh_YaRRVbIo1cNM-hiyRp2sF` | Framework chapter 3, "Dimension 1", pp.41–82 | Not opened |
| NRC2014AssessmentsSelectedExcerpts.pdf | PDF (S03) | `1s6PpBzVIYYOX63iT1cnida2NBSvGo2fN` | 43-page excerpt of *Developing Assessments for the NGSS* | Not opened |
| Laverty2016ThreeDimensionalAssessment.pdf | PDF (S05) | `1nngzPsxI7g1gFyLv094ZArASkWq4ALTf` | 3D-LAP: criteria for whether a college exam task could elicit a practice | Downloaded; headings searched only; nothing taken from it |
| NGSS2015EvidenceStatementsFrontMatter.pdf | PDF (S06) | `1gxOu2iMyyBM9U4rN1BEBG0kiNLXU53uN` | 17 pages. How evidence statements are built; an appendix of "general observable features" per practice | pp.5–6 and 13–17 |
| Pedaste2015InquiryCycle.pdf | PDF (S07) | `12k8bDtg70nYpA_eeTnbA4ur1T-REa5O5` | Synthesis of inquiry phases from 32 articles | Not opened |
| DeJong1998SimulationDiscoveryLearning.pdf | PDF (S08) | `1MbAotD-YtND564FzYoL5VXa23LT-6UTu` | Review of learner difficulties in simulation-based discovery | Not opened |
| Klahr1988DualSpaceSearch.pdf | PDF (S09) | `1RMtUnrG_vBoibiKGED48wTxr1uGetQuA` | Hypothesis-space versus experiment-space search; adults | Not opened |
| McNeill2008ScientificExplanations.pdf | PDF (S10) | `1VgLxSd3EqkP9LLjg8mWz293zKcvWzUlS` | 13 teachers, 1,197 seventh graders; claim / evidence / reasoning | Abstract, PDF p.8 definitions, Appendix B rubric (partly; section 2.4) |
| Schwarz2009ModelingProgression.pdf | PDF (S11) | `1zlEGan4KttJTof3PoEozJfRR-_Cllo9S` | Learning progression for scientific modelling, grades 5–6 | Tables 3 and 4 only |
| Lu2024StealthAssessment.pdf | PDF (S12) | `1Rn2TvXpKe8_28jl6dtgMbclxSns8msho` | Mission HydroSci log-based prediction of posttest categories | Not opened |

The folder is internally consistent on counts: SEP-GUIDE says "13 curated sources: 11
checked PDFs ... plus two clearly labeled native source-note documents"; the folder
holds 11 PDFs and 2 source-note docs; SEP-BIB has 13 rows.

### 1.2 Sibling folders (titles; and what was read)

**"Portraits of a Graduate — Research and Assessment"** — folder
`1gvExW4HtrOqcY6-l1PMVKpNQeH1e9noH`, 18 items:

- TTP-P Takeaways — Portraits of a Graduate — First Pass (Google Doc,
  `1r0oi3VVtR2MEdlmcYGQRdYBnBasYw1ocSu9YS4OoUL8`) — **read in full**; bears on
  teacher reporting (section 3.3).
- Portraits of a Graduate — Annotated Research Guide (Google Doc,
  `1q1HRI-cbBfA4Jtohq35sRcBCZk5_eEg2_XXhFLSv7js`) — **read in full**.
- Portraits of a Graduate — Annotated Bibliography.csv (`1oa_2ARNkwyMniUq50L9sg69QlZLqkdQs`) — not opened.
- PDFs, none opened: Guha2018PromisePerformanceAssessments;
  DarlingHammond2017HigherOrderSkillsAssessment; Stearns2021GraduateProfileBlueprint;
  Saunders2020LosAngelesPerformanceAssessment; Thompson2020OaklandPerformanceAssessment;
  Adams2020PasadenaPerformanceAssessment; Morris2026PauseCollectReflect;
  ShelbyCountyNDDefenseGradeLevelExpectations; ShelbyCountyNDDefenseLearningRubric;
  Badrinarayan2025InstructionallyRelevantAssessment; Fine2020AssessingCollegeReadiness;
  Mills2024ShiftingEducationLearningPathways; Maier2020PerformanceAssessmentDistrictInitiatives.
- ShelbyCountyNDDefenseDashboardSourceNotes.html — not opened.
- Shortcut: "Digital Promise and Pearson - Portraits in Progress (2025) [existing source]".

**"Frameworks referenced in New Vision — pages 6–7"** — folder
`1W-bpmMmzKaF0i6fWCCKfQ7tnpMhal-8k`, 14 items:

- Source Index — New Vision pages 6–7 — 12 Frameworks and Recovery Notes (Google Doc,
  `1PqJRJMIF273dyMN2zDa-EEkourQrgoe7snOl7g8m0Pc`) — **read in full**. It is a
  retrieval log for the twelve frameworks cited in Table 1 of Carnegie/ETS *A New
  Vision for Skills-Based Assessment* (2023). It contains no analysis, nothing on
  science practices and nothing on reporting to teachers. It is not used below.
- PDFs, none opened: CASEL - SEL Framework - Core Competence Areas (2020); XQ -
  Competency Rubric v1.1 (2023); Lench Fukuda Anderson - Essential Skills and
  Dispositions (2015); NGLC - MyWays Student Success Series - Visual Summary (2017);
  European Commission JRC - LifeComp Framework (2020); Turnaround for Children -
  Building Blocks for Learning (2016); Habits of Mind - 16 Habits Chart (undated,
  school-hosted copy); Asia Society - Global Leadership Performance Outcomes (2013);
  OECD - Future of Education and Skills - Education 2030 (2018); Saudi Arabia - Vision
  2030 (2016); Saudi Arabia - Human Capability Development Program - Delivery Plan
  2021-2025; Abu Dhabi Sustainability Week - UAE Future Skills 2030 Report (2019);
  India - National Education Policy (2020).

The remaining contents of the parent folder `1wexMYPhkMbZNBFrUi30gII-uA8W4K4s7` are
inventoried in NOTE6 §1.3 and were re-listed here only to find the three folders.

---

## 2. What the notes settle on

### 2.1 Which practices, and in what role

The notes cover all eight practices in one matrix and then work with five. The
ordering is "a tractability judgment for this project, not a ranking of the
educational importance of the practices" (SEP-TAKE §3a, shared validity paragraph).

| SEP | Role the notes give it | Task and trace evidence (SEP-GUIDE coverage matrix, verbatim) | Inference boundary (SEP-GUIDE, verbatim) |
|---|---|---|---|
| 1 Asking questions / defining problems | Supporting | "Student-generated investigable question; chosen variables, criteria or constraints." | "Ask what can be tested. A supplied goal or selected menu question does not demonstrate independent formulation." |
| 2 Developing / using models | Conditional | "Genuine student representation, prediction, evaluation or revision; version history and model limitations." | "Elicit what the model represents and omits. Slider changes in a fixed simulator do not establish model development." |
| 3 Planning / carrying out investigations | Trace-rich core | "Choice of comparisons, controls, measurement strategy, reset/state equivalence and rationale." | "Ask why runs are comparable. Following prescribed steps is not independent planning; repeated deterministic output is not measurement-error evidence." |
| 4 Analyzing / interpreting data | Trace-rich core | "Relevant observations, contrasts, graph/table use, anomaly handling and supported conclusions." | "Ask what a contrast warrants and what it cannot show. Viewing a graph is not interpreting it." |
| 5 Mathematics / computational thinking | Selective | "Student-created calculations, quantitative relationships or computational representations when task affords them." | "Ask why the quantity or procedure is appropriate. Built-in calculations and clicks do not demonstrate mathematical reasoning." |
| 6 Explanations / engineering solutions | Elicitation bridge | "Claim connected to observed data and a disciplinary mechanism; or design satisfying explicit criteria/constraints." | "Capture explanation before feedback; assess scientific adequacy, not verbosity. Engineering optimization requires actual design affordances." |
| 7 Argument from evidence | Selected individual aspects | "Compare accounts, assess evidence sufficiency, address counterevidence or alternatives." | "Standardized probe can elicit justification/rebuttal. No claims about peer discourse or collaboration; a polished AI-assisted answer is not independent argumentation." |
| 8 Obtaining / evaluating / communicating information | Supporting / conditional | "Purposeful use and evaluation of supplied sources, provenance and communication appropriate to task." | "Ask why a source is relevant or trustworthy. Reading time and copied text do not establish evaluation." |

SEP-TAKE §1 states the starting order: "Start with investigation and data analysis
(SEPs 3–4). Explanations and selected argumentation (6–7) can connect observable
actions to scientific reasoning through carefully designed elicitation."

The original wildfire module's own documents name its practices three ways, all
recorded in NOTE5: SEPs 2, 3, 4, 6 and 7 with DCIs ESS3.B Natural Hazards and ESS2.D,
crosscutting concepts Patterns and Systems and System Models, and MS-ESS3-2 plus two
high-school expectations (NOTE5 lines 600–606); SEPs 2, 3, 4 and 7 with MS-ESS3-2
(NOTE5 line 608); and SEPs 2, 4 and 7 with no performance expectation code (NOTE5
lines 1197–1199). SEP 1 is in none of the three.

### 2.2 How each practice is decomposed

The collection offers three decompositions. None is adopted by the notes as a
scoring scheme.

**(a) The owner's five-row evidence matrix** (SEP-TAKE §3a; "not ... a set of
established subscales"). Each row is: candidate trace evidence, the question to ask
before feedback, and what interpretation is warranted.

| Practice | Facets named in the trace-evidence cell | Elicitation before feedback (verbatim) | Warranted interpretation (verbatim, abridged only by omission of sentences) |
|---|---|---|---|
| 3 Planning and carrying out investigations ("core trace target") | chooses informative comparisons; controls; baseline/reset conditions; measurements; test ranges; records outcomes; revises a plan when evidence is inadequate | "What are you trying to distinguish with these runs? Why choose these conditions, and what result would matter?" | "Judge whether the investigation answers the question, not compliance with one universal strategy. Multiple-variable changes may be appropriate for some goals. Scripted tests do not demonstrate independent planning; identical deterministic repeats may provide no new evidence." |
| 4 Analyzing and interpreting data ("core trace target") | selects and compares outputs; organizes or transforms data; identifies patterns/anomalies; evaluates consistency or uncertainty across conditions | "What pattern do you see, which results support it, and what remains unresolved?" | "Opening or selecting a graph is not interpreting it. Validate the stated pattern against data, units and task conditions. Distinguish causal inference from correlation and model uncertainty from measurement noise; check graph fluency and content knowledge as alternative explanations." |
| 6 Constructing scientific explanations ("core elicitation bridge") | links an explanation to selected runs and scientific ideas; evaluates its fit across conditions; original and revised versions preserved | "How do these results support your explanation? What scientific relationship accounts for the pattern?" | "Judge the fit between evidence and a defensible scientific mechanism or conceptual account, not just prediction success or fluent wording. Separate what the model shows from what it justifies about the real-world phenomenon; do not credit an AI-supplied mechanism as independent explanation." |
| 7 Engaging in argument from evidence ("selected individual elements") | compares plausible explanations or solutions; selects supporting and challenging evidence; checks assumptions; responds to a contradiction with a discriminating test or warranted conclusion | "Which explanation is better supported, and why? What evidence could challenge it?" | "Judge claim–evidence–warrant coherence, rival explanations and justified revision, not the mere presence of argument labels. Individual argument construction/evaluation is in scope; peer critique and collaborative argument practices are not established by student–AI interaction." |
| 2 Developing and using models ("important when afforded") | uses a model to predict; compares its outputs with evidence; identifies limitations; (where editable) structural revisions and their consequences | "What does this model represent? What might it leave out? What do you predict under these conditions?" | "Distinguish model use, interpretation, evaluation and development. Operating a fixed simulation is not model construction. A run demonstrates model behavior, not necessarily a real-world mechanism; evaluate assumptions and comparison with appropriate evidence." |

**(b) The NGSS evidence-statement templates** (PDF-ES Appendix, pp.13–17). These
are the "general observable features of the practices by the end of 12th grade". The
document warns they are not levels, not an ordered checklist and not instructional
steps (PDF-ES pp.5–6), and that grade 6–8 templates had not been released when it was
written (p.13). Category headings, verbatim:

- *Asking Questions and Defining Problems.* I. Asking questions: 1. "Addressing
  phenomena or scientific theories"; 2. "Empirical testability". II. Evaluating
  questions: 1. "Addressing phenomena or scientific theories"; 2. "Evaluating
  empirical testability" — "Students' evaluations of the questions include a
  description of whether or not answers to the questions would be empirically testable
  by scientists." III. Defining problems: identifying the problem; defining system
  boundaries and components; defining criteria and constraints.
- *Developing and Using Models.* "I. Using either a developed or given model to do
  the following": 1. Components — "Students define and clearly label all of the
  essential variables or factors (components) within the system being modeled"; "When
  appropriate, students describe the boundaries and limitations of the model."
  2. Relationships — "Students describe the relationships among the components of the
  model." 3. Connections — "Students connect the model to causal phenomena or
  scientific theories that students then describe or predict, using logical
  reasoning." "II. Developing a Model: Students develop a model with all of the
  attributes above".
- *Planning and Carrying Out Investigations.* 1. "Identifying the phenomenon to be
  investigated"; 2. "Identifying the evidence to answer this question" — "Students
  describe how the evidence will be relevant to determining the answer"; 3. "Planning
  for the investigation" — "a means to indicate, collect, or measure the data,
  including the variables to be tested or controlled"; 4. "Collecting the data";
  5. "Refining the design" — "Students evaluate the ability of the data to be used to
  answer the question"; "If necessary, students refine the investigation plan to
  produce more accurate and precise data."
- *Analyzing and Interpreting Data.* 1. "Organizing data"; 2. "Identifying
  relationships"; 3. "Interpreting data" — "Students interpret patterns in the data
  and use them to describe and/or predict phenomena"; "Students include a statement
  regarding how variation or uncertainty in the data ... may affect the interpretation
  of the data."
- *Constructing Explanations.* 1. "Articulating the explanation of phenomena ...
  including a grade-appropriate level of the mechanism involved"; 2. "Evidence ...
  both appropriate and sufficient to support the explanation"; 3. "Reasoning ...
  that connects the evidence to phenomena, tying in scientific background knowledge,
  scientific theories, or models"; 4. "Revising the explanation (as necessary) —
  Given new evidence or context, students construct a revised or expanded
  explanation." (Designing solutions has its own four categories: generating the
  solution; criteria and constraints; evaluating potential solutions; refining and/or
  optimizing.)
- *Engaging in Argument from Evidence.* "I. Constructing arguments and evaluating
  given claims or design solutions": 1. "Identifying the given claims"; 2.
  "Identifying scientific evidence ... multiple lines"; 3. "Evaluating and critiquing
  evidence: identification of the strength of the evidence"; 4. "Reasoning/synthesis"
  — "Students develop an argument that explicitly supports or refutes the given claim,
  explanation, or design solution using the evidence and known scientific
  information." "II. Evaluating given evidence and/or reasoning": 1. identifying the
  given claims and associated evidence/reasoning; 2. "Identifying any potential
  additional evidence that is relevant to the evaluation"; 3. "Evaluating and
  critiquing" — "Students evaluate the logic of the given reasoning."

The owner's notes read only the "front-matter overview and intended-use
distinctions" of this file (SEP-GUIDE S06) and do not quote these templates. They are
recorded here because the template for SEP 7 is written around *given* claims, which
is exactly the family-sign situation (section 4.1).

**(c) Claim / evidence / reasoning** for explanation (McNeill & Krajcik). SEP-GUIDE
S10 draws one design implication: "Elicit claim, relevant evidence and scientific
reasoning separately; preserve pre-feedback explanation". The paper's definitions
(PDF-MCNEILL PDF p.8): "A claim is described as a statement or conclusion that answers
the original question. Evidence is scientific data that is both appropriate and
sufficient to support the claim. The reasoning is a justification that shows why the
data count as evidence to support the claim and includes appropriate scientific
principles."

Two further distinctions the notes use without making them a decomposition:
hypothesis search versus experiment search (Klahr & Dunbar; "Connect stated hypotheses
to chosen comparisons; actions alone underdetermine the student's hypothesis",
SEP-GUIDE S09), and inquiry phases that "can occur throughout" and are "not a
mandatory action order" (Pedaste et al., SEP-GUIDE S07).

### 2.3 Frameworks compared

| Source (SEP-GUIDE id) | Kind | What the notes take | What the notes refuse |
|---|---|---|---|
| NGSS Appendix F (S01) | Content standard, grade-band progression | "Choose a grade band, core idea and CCC before selecting practice evidence." | "not a psychometrically calibrated scale or evidence that eight generic traits can be scored" |
| NRC Framework ch.3 (S02) | Consensus framework | Practices as knowledge-in-use; science and engineering have "related but distinguishable purposes" | "not score validation" |
| NRC 2014 *Developing Assessments* (S03) | Assessment design report, 43-page excerpt | "interrelated tasks and multiple opportunities"; "Build task families and multiple evidence sources" | "not validation of a simulation or automated scorer" |
| NGSA Design Process (S04; SEP-S04) | Evidence-centered design procedure | "Write claim–evidence–task specifications and component rubrics before logging or AI scoring." | "rubric intent does not establish reliability" |
| Laverty et al. 3D-LAP (S05) | Task-coding protocol, college exams | "Use as task-design audit, not an off-the-shelf student scoring instrument" | Its reliability is about "presence of a dimension, not necessarily the same practice" |
| NGSS Evidence Statements front matter (S06) | Standards guidance | "Retrieve the specific target PE evidence statement before claiming alignment; a SEP label alone is insufficient." | Front matter only |
| Pedaste et al. (S07) | Inquiry-cycle synthesis | "Log revisiting questions and interpretation ...; do not penalize productive iteration." | "not a mandatory action order or validated competence score" |
| de Jong & van Joolingen (S08) | Review of simulation inquiry | Students have "difficulty with hypothesis generation, experiment design and evidence interpretation"; "Separate free inquiry from prescribed steps" | "does not validate current trace indicators or AI feedback" |
| Klahr & Dunbar (S09) | Lab study, 20 adults | Link stated hypothesis to chosen comparison | Not K–12; "No numerical effects adopted" |
| McNeill & Krajcik (S10) | Classroom study, grade 7 | Claim, evidence, reasoning elicited separately | "not validation of an AI explanation scorer" |
| Schwarz et al. (S11) | Modelling progression, grades 5–6 | "Only claim model development when students construct, evaluate or revise a representation and address explanatory purpose/limitations." | "not a universal calibrated scale" |
| Lu et al. Mission HydroSci (S12) | Log-based prediction, middle school | "Pilot interpretable trace features against independent outcomes; audit missing logs, splitting/leakage and subgroup error." | "80% is not a universal validity threshold"; outcomes were "dichotomized multiple-choice scores, not eight SEP scores" |
| Erduran, Simon & Osborne (S13; SEP-S13) | Toulmin argument coding, abstract only | "Potential later rubric reading for evidence/rebuttal" | "do not import collaborative interaction scoring" |

The guide's one-sentence taxonomy of these kinds: "Frameworks describe desired
learning; standards specify content/performance boundaries; design protocols structure
task opportunities; rubrics define observations; empirical validation examines whether
interpretations hold for particular populations and uses. These are not
interchangeable forms of evidence" (SEP-GUIDE "Scope, provenance and reading depth").

### 2.4 Grade-band progressions, verbatim

**The owner's notes quote no grade-band text.** SEP-TAKE cites Appendix F as "source
grounding" and SEP-GUIDE records it as read in part ("Introduction and selected
grade-band practice descriptions reviewed; not every cell"). Everything below was
copied for this note from PDF-APPF, condensed practices matrix, PDF pp.4–14. Bullets
are in the order printed. Text was taken by column-aware text extraction, not by
viewing the page images; wording is as extracted.

What Appendix F says the bands are: "the NGSS only identifies the capabilities
students are expected to acquire by the end of each grade band (K-2, 3-5, 6-8, and
9-12)" (PDF-APPF p.2). And: "Performance expectations focus on some but not all
capabilities associated with a practice" (p.3). And: "The eight practices are not
separate; they intentionally overlap and interconnect" (p.3). So a band column is an
end-of-band target list, not a scale, and no single task is expected to cover it.

#### Practice 1 — Asking Questions and Defining Problems (PDF-APPF pp.4–5)

**6–8.** "Asking questions and defining problems in 6–8 builds on K–5 experiences and
progresses to specifying relationships between variables, and clarifying arguments and
models."

- "Ask questions
  - that arise from careful observation of phenomena, models, or unexpected results, to clarify and/or seek additional information.
  - to identify and/or clarify evidence and/or the premise(s) of an argument.
  - to determine relationships between independent and dependent variables and relationships in models.
  - to clarify and/or refine a model, an explanation, or an engineering problem.
  - that require sufficient and appropriate empirical evidence to answer.
  - that can be investigated within the scope of the classroom, outdoor environment, and museums and other public facilities with available resources and, when appropriate, frame a hypothesis based on observations and scientific principles.
  - that challenge the premise(s) of an argument or the interpretation of a data set."
- "Define a design problem that can be solved through the development of an object, tool, process or system and includes multiple criteria and constraints, including scientific knowledge that may limit possible solutions."

**9–12.** "Asking questions and defining problems in 9–12 builds on K–8 experiences
and progresses to formulating, refining, and evaluating empirically testable questions
and design problems using models and simulations."

- "Ask questions
  - that arise from careful observation of phenomena, or unexpected results, to clarify and/or seek additional information.
  - that arise from examining models or a theory, to clarify and/or seek additional information and relationships.
  - to determine relationships, including quantitative relationships, between independent and dependent variables.
  - to clarify and refine a model, an explanation, or an engineering problem."
- "Evaluate a question to determine if it is testable and relevant."
- "Ask questions that can be investigated within the scope of the school laboratory, research facilities, or field (e.g., outdoor environment) with available resources and, when appropriate, frame a hypothesis based on a model or theory."
- "Ask and/or evaluate questions that challenge the premise(s) of an argument, the interpretation of a data set, or the suitability of a design."
- "Define a design problem that involves the development of a process or system with interacting components and criteria and constraints that may include social, technical, and/or environmental considerations."

#### Practice 2 — Developing and Using Models (PDF-APPF p.6)

**6–8.** "Modeling in 6–8 builds on K–5 experiences and progresses to developing,
using, and revising models to describe, test, and predict more abstract phenomena and
design systems."

- "Evaluate limitations of a model for a proposed object or tool."
- "Develop or modify a model—based on evidence – to match what happens if a variable or component of a system is changed."
- "Use and/or develop a model of simple systems with uncertain and less predictable factors."
- "Develop and/or revise a model to show the relationships among variables, including those that are not observable but predict observable phenomena."
- "Develop and/or use a model to predict and/or describe phenomena."
- "Develop a model to describe unobservable mechanisms."
- "Develop and/or use a model to generate data to test ideas about phenomena in natural or designed systems, including those representing inputs and outputs, and those at unobservable scales."

**9–12.** "Modeling in 9–12 builds on K–8 experiences and progresses to using,
synthesizing, and developing models to predict and show relationships among variables
between systems and their components in the natural and designed worlds."

- "Evaluate merits and limitations of two different models of the same proposed tool, process, mechanism or system in order to select or revise a model that best fits the evidence or design criteria."
- "Design a test of a model to ascertain its reliability."
- "Develop, revise, and/or use a model based on evidence to illustrate and/or predict the relationships between systems or between components of a system."
- "Develop and/or use multiple types of models to provide mechanistic accounts and/or predict phenomena, and move flexibly between model types based on merits and limitations."
- "Develop a complex model that allows for manipulation and testing of a proposed process or system."
- "Develop and/or use a model (including mathematical and computational) to generate data to support explanations, predict phenomena, analyze systems, and/or solve problems."

#### Practice 3 — Planning and Carrying Out Investigations (PDF-APPF pp.7–8)

**6–8.** "Planning and carrying out investigations in 6-8 builds on K-5 experiences
and progresses to include investigations that use multiple variables and provide
evidence to support explanations or solutions."

- "Plan an investigation individually and collaboratively, and in the design: identify independent and dependent variables and controls, what tools are needed to do the gathering, how measurements will be recorded, and how many data are needed to support a claim."
- "Conduct an investigation and/or evaluate and/or revise the experimental design to produce data to serve as the basis for evidence that meet the goals of the investigation."
- "Evaluate the accuracy of various methods for collecting data."
- "Collect data to produce data to serve as the basis for evidence to answer scientific questions or test design solutions under a range of conditions."
- "Collect data about the performance of a proposed object, tool, process or system under a range of conditions."

**9–12.** "Planning and carrying out investigations in 9-12 builds on K-8 experiences
and progresses to include investigations that provide evidence for and test
conceptual, mathematical, physical, and empirical models."

- "Plan an investigation or test a design individually and collaboratively to produce data to serve as the basis for evidence as part of building and revising models, supporting explanations for phenomena, or testing solutions to problems. Consider possible confounding variables or effects and evaluate the investigation's design to ensure variables are controlled."
- "Plan and conduct an investigation individually and collaboratively to produce data to serve as the basis for evidence, and in the design: decide on types, how much, and accuracy of data needed to produce reliable measurements and consider limitations on the precision of the data (e.g., number of trials, cost, risk, time), and refine the design accordingly."
- "Plan and conduct an investigation or test a design solution in a safe and ethical manner including considerations of environmental, social, and personal impacts."
- "Select appropriate tools to collect, record, analyze, and evaluate data."
- "Make directional hypotheses that specify what happens to a dependent variable when an independent variable is manipulated."
- "Manipulate variables and collect data about a complex model of a proposed process or system to identify failure points or improve performance relative to criteria for success or other variables."

#### Practice 4 — Analyzing and Interpreting Data (PDF-APPF p.9)

**6–8.** "Analyzing data in 6–8 builds on K–5 experiences and progresses to extending
quantitative analysis to investigations, distinguishing between correlation and
causation, and basic statistical techniques of data and error analysis."

- "Construct, analyze, and/or interpret graphical displays of data and/or large data sets to identify linear and nonlinear relationships."
- "Use graphical displays (e.g., maps, charts, graphs, and/or tables) of large data sets to identify temporal and spatial relationships."
- "Distinguish between causal and correlational relationships in data."
- "Analyze and interpret data to provide evidence for phenomena."
- "Apply concepts of statistics and probability (including mean, median, mode, and variability) to analyze and characterize data, using digital tools when feasible."
- "Consider limitations of data analysis (e.g., measurement error), and/or seek to improve precision and accuracy of data with better technological tools and methods (e.g., multiple trials)."
- "Analyze and interpret data to determine similarities and differences in findings."
- "Analyze data to define an optimal operational range for a proposed object, tool, process or system that best meets criteria for success."

**9–12.** "Analyzing data in 9–12 builds on K–8 experiences and progresses to
introducing more detailed statistical analysis, the comparison of data sets for
consistency, and the use of models to generate and analyze data."

- "Analyze data using tools, technologies, and/or models (e.g., computational, mathematical) in order to make valid and reliable scientific claims or determine an optimal design solution."
- "Apply concepts of statistics and probability (including determining function fits to data, slope, intercept, and correlation coefficient for linear fits) to scientific and engineering questions and problems, using digital tools when feasible."
- "Consider limitations of data analysis (e.g., measurement error, sample selection) when analyzing and interpreting data."
- "Compare and contrast various types of data sets (e.g., self-generated, archival) to examine consistency of measurements and observations."
- "Evaluate the impact of new data on a working explanation and/or model of a proposed process or system."
- "Analyze data to identify design features or characteristics of the components of a proposed process or system to optimize it relative to criteria for success."

#### Practice 6 — Constructing Explanations and Designing Solutions (PDF-APPF pp.11–12)

**6–8.** "Constructing explanations and designing solutions in 6–8 builds on K–5
experiences and progresses to include constructing explanations and designing
solutions supported by multiple sources of evidence consistent with scientific ideas,
principles, and theories."

- "Construct an explanation that includes qualitative or quantitative relationships between variables that predict(s) and/or describe(s) phenomena."
- "Construct an explanation using models or representations."
- "Construct a scientific explanation based on valid and reliable evidence obtained from sources (including the students' own experiments) and the assumption that theories and laws that describe the natural world operate today as they did in the past and will continue to do so in the future."
- "Apply scientific ideas, principles, and/or evidence to construct, revise and/or use an explanation for real-world phenomena, examples, or events."
- "Apply scientific reasoning to show why the data or evidence is adequate for the explanation or conclusion."
- "Apply scientific ideas or principles to design, construct, and/or test a design of an object, tool, process or system."
- "Undertake a design project, engaging in the design cycle, to construct and/or implement a solution that meets specific design criteria and constraints."
- "Optimize performance of a design by prioritizing criteria, making tradeoffs, testing, revising, and re-testing."

**9–12.** "Constructing explanations and designing solutions in 9–12 builds on K–8
experiences and progresses to explanations and designs that are supported by multiple
and independent student-generated sources of evidence consistent with scientific
ideas, principles, and theories."

- "Make a quantitative and/or qualitative claim regarding the relationship between dependent and independent variables."
- "Construct and revise an explanation based on valid and reliable evidence obtained from a variety of sources (including students' own investigations, models, theories, simulations, peer review) and the assumption that theories and laws that describe the natural world operate today as they did in the past and will continue to do so in the future."
- "Apply scientific ideas, principles, and/or evidence to provide an explanation of phenomena and solve design problems, taking into account possible unanticipated effects."
- "Apply scientific reasoning, theory, and/or models to link evidence to the claims to assess the extent to which the reasoning and data support the explanation or conclusion."
- "Design, evaluate, and/or refine a solution to a complex real-world problem, based on scientific knowledge, student-generated sources of evidence, prioritized criteria, and tradeoff considerations."

#### Practice 7 — Engaging in Argument from Evidence (PDF-APPF pp.13–14)

**6–8.** "Engaging in argument from evidence in 6–8 builds on K–5 experiences and
progresses to constructing a convincing argument that supports or refutes claims for
either explanations or solutions about the natural and designed world(s)."

- "Compare and critique two arguments on the same topic and analyze whether they emphasize similar or different evidence and/or interpretations of facts."
- "Respectfully provide and receive critiques about one's explanations, procedures, models, and questions by citing relevant evidence and posing and responding to questions that elicit pertinent elaboration and detail."
- "Construct, use, and/or present an oral and written argument supported by empirical evidence and scientific reasoning to support or refute an explanation or a model for a phenomenon or a solution to a problem."
- "Make an oral or written argument that supports or refutes the advertised performance of a device, process, or system based on empirical evidence concerning whether or not the technology meets relevant criteria and constraints."
- "Evaluate competing design solutions based on jointly developed and agreed-upon design criteria."

**9–12.** "Engaging in argument from evidence in 9–12 builds on K–8 experiences and
progresses to using appropriate and sufficient evidence and scientific reasoning to
defend and critique claims and explanations about the natural and designed world(s).
Arguments may also come from current scientific or historical episodes in science."

- "Compare and evaluate competing arguments or design solutions in light of currently accepted explanations, new evidence, limitations (e.g., trade-offs), constraints, and ethical issues."
- "Evaluate the claims, evidence, and/or reasoning behind currently accepted explanations or solutions to determine the merits of arguments."
- "Respectfully provide and/or receive critiques on scientific arguments by probing reasoning and evidence, challenging ideas and conclusions, responding thoughtfully to diverse perspectives, and determining additional information required to resolve contradictions."
- "Construct, use, and/or present an oral and written argument or counter-arguments based on data and evidence."
- "Make and defend a claim based on evidence about the natural world or the effectiveness of a design solution that reflects scientific knowledge and student-generated evidence."
- "Evaluate competing design solutions to a real-world problem based on scientific ideas and principles, empirical evidence, and/or logical arguments regarding relevant factors (e.g. economic, societal, environmental, ethical considerations)."

Practice 5 (PDF-APPF p.10) and Practice 8 (p.15) were not copied. The Practice 5
band summaries only: 6–8 "progresses to identifying patterns in large data sets and
using mathematical concepts to support explanations and arguments"; 9–12 "progresses
to using algebraic thinking and analysis ... and computational tools for statistical
analysis to analyze, represent, and model data."

#### Within-band levels: the only two rubrics in the collection

**Modelling (Schwarz et al. 2009; grades 5–6).** The notes cite the paper for one
point — fixed-model parameter changes are not model development — and do not quote
its levels. Copied here from PDF-SCHWARZ.

Table 3, "A learning progression for understanding models as generative tools for
predicting and explaining" (journal p.640):

| Level | Performances (verbatim) |
|---|---|
| 4 | "Students construct and use models spontaneously in a range of domains to help their own thinking. Students consider how the world could behave according to various models. Students construct and use models to generate new questions about the behavior or existence of phenomena." |
| 3 | "Students construct and use multiple models to explain and predict more aspects of a group of related phenomena. Students view models as tools that can support their thinking about existing and new phenomena. Students consider alternatives in constructing models based on analyses of the different advantages and weakness for explaining and predicting these alternative models possess." |
| 2 | "Students construct and use a model to illustrate and explain how a phenomenon occurs, consistent with the evidence about the phenomenon. Students view models as a means of communicating their understanding of a phenomenon rather than a tool to support their own thinking." |
| 1 | "Students construct and use models that show literal illustrations of a single phenomenon. Students do not view a model as tool to generate new knowledge, but do see models as a means of showing others what the phenomenon looks like." |

Table 4, "A learning progression for understanding models as changeable entities"
(journal p.647):

| Level | Performances (verbatim) |
|---|---|
| 4 | "Students consider changes in models to enhance the explanatory power prior to obtaining evidence supporting these changes. Model changes are considered to develop questions that can then be tested against evidence from the phenomena. Students evaluate competing models to consider combining aspects of models that can enhance the explanatory and predictive power." |
| 3 | "Students revise models in order to better fit evidence that has been obtained and to improve the articulation of a mechanism in the model. Thus, models are revised to improve their explanatory power. Students compare models to see how different components or relationships fit evidence more completely and provide a more mechanistic explanation of the phenomena." |
| 2 | "Students revise models based on information from authority (teacher, textbook, peer) rather than evidence gathered from the phenomenon or new explanatory mechanisms. Students make modifications to improve detail, clarity or add new information, without considering how the explanatory power of the model or its fit with empirical evidence is improved." |
| 1 | "Students do not expect models to change with new understandings. They talk about models in absolute terms of right or wrong answers. Students compare their models to assess, if they are good or bad replicas of the phenomenon." |

**[inference]** Table 4 is about a student's own constructed model. Its level 2 /
level 3 contrast (changed on authority versus changed to fit evidence) is nonetheless
the cleanest published wording in the collection for judging any revision of an idea,
including a "Right now, I think" edit. Using it that way is this note's borrowing, not
the paper's claim, and Hazbot would count as an "authority".

**Explanation (McNeill & Krajcik 2008; grade 7).** PDF-MCNEILL Appendix B, Table B-1,
the task-specific rubric for one chemistry item. Generic level wording, verbatim:

| Component | Level 0 | Level 1 | Level 2 |
|---|---|---|---|
| Claim: "A statement or conclusion that answers the original question/problem." | "Does not make a claim, or makes an inaccurate claim." | "Does not apply to this assessment task." | "Makes an accurate and complete claim." |
| Evidence: "Scientific data that supports the claim. The data needs to be appropriate and sufficient to support the claim." | "Does not provide evidence, or only provides inappropriate evidence (evidence that does not support claim)." | "Provides appropriate, but insufficient evidence to support claim. May include some inappropriate evidence." | "Provides appropriate and sufficient evidence to support claim." |

The Reasoning row of Table B-1 was not copied: the extracted text interleaves cells
and the column assignment could not be confirmed without viewing the page.

### 2.5 What counts as evidence of a practice

The SEP notes use the same three sources as NOTE6 §2.5 and §3.5 — process (trace),
artifact, conversation — and the same rule that they are compared, not pooled:
"Compare blinded human judgments using artifacts alone, artifacts plus traces, and
those plus elicitation" (SEP-TAKE §3a). What is specific to practices:

**Process / log.** What to record: "initial state, controls, outputs inspected,
resets, timing and assistance" (SEP-TAKE §3); "Reconstruct comparable runs and
confounds, not just click counts" (§3); "task/model version, goals, starting
conditions, committed inputs, run IDs, outputs, predictions, explanation versions,
available versus selected evidence, and exact assistance delivered" (§3a). What a log
can establish: "which conditions actually differed; it cannot establish why the
student chose them" (§4). Reset matters: in the thermal example both runs "begin from
the same saved initial state, not a continuation of the first run", and "unnoticed
hidden state is a rival explanation" (§8 Example 1 step 3).

**Artifact.** The prediction committed before a run; the selected graph or pair of
runs; the written claim and each later version. "Preserve both claims as immutable
records with revision ancestry; never overwrite the original with the improved
answer" (SEP-TAKE §8 Example 1). "Available versus selected evidence" is a named
field: what was on screen versus what the student chose to cite (§3a). For modelling
specifically, "Artifact and rationale evidence are essential when making the stronger
claim" (§2).

**Conversation.** One standardized question tied to the visible state, asked before
any feedback (the five questions in section 2.2a). The four worked examples add a
bank of short prompts, each with what it could tell (SEP-TAKE §8 Examples 3 and 4):

| Prompt (verbatim) | "What this could tell us" (verbatim) |
|---|---|
| "What could you change to check whether the side of the pane decides what you see?" | "A testable idea; the learner—not CogOS—chooses the next comparison." |
| "What changed in the view? What stayed the same?" | "Whether the learner connects a controlled lighting change to the changed image." |
| "Does this fit your first explanation? Show me why." | "Whether a surprising result prompts a justified revision rather than another guess." |
| "What result would make you reconsider your prediction?" | "Whether the learner identifies evidence that could challenge an explanation." |
| "What does this comparison help you rule out?" | "Whether the learner distinguishes convergence from simply letting the animation run." |
| "Which light reaches each observer?" then optional feedback | "An explanation before feedback is stronger evidence than repeating that feedback afterward." |

**What the worked bundles look like.** Example 1's final packet (SEP-TAKE §8):
"task=thermal-wall/v1; student=pseudonym-A; model/adapter/rubric versions=required
...; claim=E1-claim02; evidence=[run01, run02, graph01, run03]; provenance=source
configurations plus output hashes and ordered t01–t05 events;
counterevidence=starting-temperature alternative; assistance=neutral prompt at t04, no
recorded instructional hint on this path; unobserved=physical cup work, particle
reasoning, outside help." The fields are: claim, evidence list, provenance,
counterevidence, assistance, unobserved. Example 2 adds a `limitation` field for the
student's own statement of what the model omits.

**What a stronger performance looks like, in the notes' own words.** "An explanation
grounded in permeability is stronger evidence than 'the graph went down'" (SEP-TAKE
§4). "'The mountain got taller' identifies an outcome; explaining the contrast through
deformation provides stronger local evidence" (§8 Example 4). "A learner who explains
both views using the unchanged pane and changed lighting shows more than one who
merely finds the reversal" (§8 Example 3). "incorrect prediction is not itself poor
scientific practice" (§8 Example 2 step 1).

### 2.6 Measurement pitfalls

Additional to NOTE6 §2.6 and §3.6. All from SEP-TAKE unless marked.

- **A practice tag is not alignment.** "A practice label on a simulation does not
  establish complete NGSS alignment" (§2). "neither a SEP tag nor a generic inquiry
  cycle establishes full NGSS alignment" (SEP-GUIDE, after the matrix).
- **Prescribed steps are not planning.** "Prescribed procedures do not establish
  independent planning; successful outcomes do not establish causal understanding"
  (§1). "Do not tell a student to change low-level temperature and then credit that
  choice as independent planning" (§8 Example 2).
- **Outcome hunting looks like success.** A learner who "cycles settings, obtains
  large storm, says 'the biggest picture wins'": "Success alone is weak evidence" (§8
  Example 2 step 6). "Correct-looking answer is confounded" (§8 Example 1 step 6).
- **Seeing is not interpreting.** "Opening or selecting a graph is not interpreting
  it" (§3a row 4). "A displayed output establishes availability, not that a learner
  perceived or understood it" (§8 preamble).
- **Model behaviour is not the world.** "A run demonstrates model behavior, not
  necessarily a real-world mechanism" (§3a row 2). "Separate what the model shows from
  what it justifies about the real-world phenomenon" (§3a row 6).
- **Science versus engineering.** "Separate science explanation from engineering
  optimization" (§3a). "Engineering optimization requires actual design affordances"
  (SEP-GUIDE matrix row 6). This matters for the wildfire mitigation tasks.
- **Deterministic repeats.** "Repeating an identical deterministic run is not evidence
  about measurement uncertainty" (§4).
- **Dependent events.** "Do not count dependent events as independent demonstrations"
  (SEP-GUIDE "Assessment architecture").
- **A probe that names the concept.** A mechanism probe that mentions "rising air and
  cloud formation" is to be marked "content-cued": "cue names concepts, so resulting
  mechanism is elicited, not spontaneous"; "A concept-cued prompt is not equivalent to
  the earlier neutral comparison question" (§8 Example 2).
- **Built-in help counts.** "Preserve built-in help and result text as possible
  instructional exposure alongside CogOS messages. If the interface cannot reliably
  expose that history, label assistance unknown rather than calling performance
  unaided" (§8 Example 2).
- **Guessing from memory on a later probe.** "A learner could correctly guess its
  outcome from memory; require a committed prediction and a selected contrast with a
  warrant" (§8 Example 2).
- **Construct-irrelevant variance.** "Fluency, verbosity, device familiarity and
  English proficiency must not silently substitute for the scientific construct" (§3).
  Appendix F itself says engagement in practices "is language intensive" (PDF-APPF
  p.3).
- **Generalizing from adults or college.** Klahr & Dunbar is 20 adults; 3D-LAP is
  college exams; neither transfers directly (SEP-GUIDE S05, S09).
- **Trace prediction accuracy.** Lu et al.'s "accuracies above 80% do not establish
  accurate continuous SEP scores, portability to another simulation, or fair
  individual decisions" (§2).

### 2.7 What the SEP takeaways conclude

SEP-TAKE §5, four priorities, condensed with the operative phrases verbatim:

1. "Design a small coherent task family. Start with SEPs 3–4 and an explanation
   bridge. Specify claim, required observations, rival explanations, support
   conditions and missing evidence."
2. "Test added information. Compare human judgments using artifacts only, artifacts
   plus traces, and those sources plus standardized elicitation."
3. "Separate assistance from learning. Preserve initial performance and compare later
   unaided work with assisted improvement. Where feasible, compare probe/no-probe
   conditions because elicitation itself is reactive."
4. "Challenge generalization. Hold out students and task variants ... correlations
   with a nearby test do not prove broad problem-solving or critical-thinking
   transfer."

And the limits it sets on itself: "Current CogOS capabilities have not been verified;
roles below are proposed" (§1); "This is a selected-source first pass, not a
systematic review" (§7); "There is no student–student interaction or collaboration
assessment in this proposal" (§6); drawings and annotations "belong to a later phase"
(§6). Claim SEP 2 "only if the tool additionally supports meaningful representation
construction, evaluation or revision—not merely slider manipulation" (§4).

---

## 3. Conditions and supports, evidence cards, growth, teacher-facing moves

NOTE6 §4 already records the assistance-state rules, the evidence ladder and the card
from the PS, CT and parent-folder notes. Only additions are given here.

### 3.1 Conditions and supports

The SEP notes use the same four states: "distinguish spontaneous, elicited, scaffolded
and later independent performance" (SEP-TAKE §3a). Additions:

- A fifth working distinction inside "elicited": **neutral** versus **content-cued**
  (section 2.6). The card in Example 2 reports it: "Mechanistic explanation was
  content-cued; independent explanation remains unresolved."
- **Unknown** is a legal value for assistance, distinct from none: "label assistance
  unknown rather than calling performance unaided"; "'No logged hint' is not proof
  that no help occurred outside the tool" (SEP-TAKE §8).
- **Accommodations are not hints**: in a later probe, "Hints withheld; accessibility
  supports retained and recorded" (§8 Example 1 step 7).
- **Assisted correction is not planning**: "A later corrected comparison is assisted,
  not independent SEP 3 evidence" (§8 Example 1 step 6).
- The criterion episode: "Include a new, unaided opportunity ... Withhold hints during
  the criterion episode; flag uncertainty for human adjudication" (§3).

**[inference] Crosswalk to the engine's help states.** REQ §4.1 and §5 define
`unaided`, `cued`, `revealed`, `prompted`, `told`, and later `unaided-after-support`.
The notes' vocabulary does not map one-to-one:

| Engine state (REQ §5) | Nearest state in the notes | Where they differ |
|---|---|---|
| `unaided` | spontaneous | The notes add: only if built-in page text, tours and earlier Hazbot turns had not already supplied the idea; otherwise "unknown" |
| `cued` (glance, indicate, emphasise) | No counterpart. Closest is the "action-enabling control tip ... logged separately from strategic help" (NOTE6 §4.1) | The notes have no state for a wordless attention cue. A cue toward the graph makes the output "available", which the notes say is not evidence of perception |
| `revealed` (panel opened, feature focused) | No counterpart; again "availability" | Same |
| `prompted` (a question) | elicited | The notes split this: neutral ("what do these runs let you conclude?") versus content-cued ("which line climbs faster?" names the feature and the dimension). REQ's example question is content-cued in the notes' terms |
| `told` | scaffolded / instructional feedback | Same meaning |
| `unaided-after-support` | later independent | The notes require a *changed condition*, not a repeat of the same task (§8 Example 1 step 7; Example 2 step 7) |

A sign held by a sibling is a further support that none of these states names: the
idea itself was supplied (section 4.1).

### 3.2 Evidence cards and reporting to teachers

The SEP notes add two complete teacher cards (SEP-TAKE §8), which show the register
and the parts:

> "Supports the local claim that this learner can isolate wall conductivity, interpret
> a matched thermal comparison and distinguish a cooler endpoint from slower warming
> in this idealized model. The confounded branch requires support; corrected work
> after help is not independent planning. Next examine whether the reasoning recurs
> under a changed boundary condition."

> "Supports the local claim that the learner can use contrasting simulation outcomes
> to reject a humidity-only sufficiency claim and recognize a missing model process.
> Mechanistic explanation was content-cued; independent explanation remains
> unresolved. Next request a justified prediction and comparison under moderate
> humidity without instructional hints."

Each is followed by an explicit non-claim: "This does not establish the best real cup
material, whole-unit mastery or a general critical-thinking trait"; "This is not
evidence of complete weather-unit mastery or of improved learning caused by CogOS."
The card structure is therefore: local claim (stated in the content of the task, not
as a practice name or level) → what needed support → what remains unresolved → one
next evidence opportunity → what is not claimed. Neither card names an SEP number or a
grade band.

From the Portraits folder, on reporting:

- "Give teachers compact evidence packets supporting narrow judgments and next
  teaching opportunities, not automatic graduate-readiness ratings" (POG-TAKE §1).
- Collecting, evaluating and reporting are three separate functions (Dunbar et al.
  2025, as read in POG-TAKE §2 and POG-GUIDE source 1: "Separates collecting evidence
  ..., evaluating it (rubrics/self-evaluation), and reporting (report cards, badges,
  dashboards)"). "Dashboards, badges and admissions communicate claims; they cannot
  make weak underlying evidence valid" (POG-GUIDE "What connects this ecosystem").
- Evidence sufficiency should be an explicit rule. Shelby County's rubric "requires
  explicit evidence-to-indicator reasoning"; "Meets requires two specific indicators
  with sufficient connected evidence" (POG-GUIDE source 4). The notes take the
  question, not the numbers: "do not import Shelby's numerical minima" (POG-TAKE
  §5.3). And a warning about aggregation: "a composite pass must not be relabeled
  mastery of every competency" (POG-GUIDE "Most usable operational details").
- The teacher's role is adjudication, "inspecting contradictions, requesting missing
  evidence and recording uncertainty—not merely approving an AI score. Human
  disagreement must also be measured" (POG-TAKE §3).
- How a card's usefulness would be judged: "Measure consequential disagreement,
  missing-evidence detection, review time and actionable next teaching opportunities.
  Keep a richer packet only if its benefit justifies the burden" (POG-TAKE §5.1).
- "'Not enough evidence' remains available" as a judgment (POG-TAKE §4).

### 3.3 Growth over opportunities

- NRC (2014), as read by the notes: "Three-dimensional assessment needs interrelated
  tasks and multiple opportunities" (SEP-GUIDE S03).
- Within a module the notes allow only a bounded statement: "Local recurrence under a
  new condition strengthens the claim; one probe is not durable transfer" (SEP-TAKE §8
  Example 1 step 7); "Do not call this broad transfer: it is a deliberately bounded
  comparison within related content" (§4).
- Across modules: "Cross-context consistency must be studied across distinct occasions
  with human review" (§8, closing paragraph). "A broader trajectory across topics and
  contexts is a separate research agenda requiring repeated opportunities and
  defensible aggregation" (POG-TAKE §6).
- Ability, inclination, sensitivity (Mills et al. 2024, via POG-TAKE §2 and POG-GUIDE
  "Transfer claims need stronger evidence"): "Ability ('I can'), Inclination ('I
  will'), Sensitivity ('I should'). A successful prompted task does not show that a
  learner recognizes when to use a practice in an unprompted new context."
- Process evidence over time: the Pause, Collect, Reflect protocol plans "2–3
  intentional collection/reflection points per year or unit; preserve sequential
  artifacts, successes, mistakes and feedback" (POG-GUIDE source 9). Shelby's
  three-part student reflection is "Where I Was/Am/Want to Be" (POG-GUIDE source 7).
- Appendix F gives growth only between bands: "Practices grow in complexity and
  sophistication across the grades" (PDF-APPF p.2). Nothing in the collection gives a
  growth scale inside grades 6–8 or 9–12 for SEPs 1, 3, 4, 6 or 7.

**[inference]** The honest growth statement the notes support for one wildfire module
is a change in *condition* on the same narrow claim: the same element first seen
`told` or `prompted`, later seen `unaided` under different settings. That matches REQ
§7.1 ("Growth is shown as change in these over opportunities, never as one score").

### 3.4 Teacher-facing suggested moves

The SEP folder contains almost nothing addressed to what a teacher should *do*. What
exists:

- Each card ends in one next step, but it is a next *evidence* opportunity inside the
  tool ("Next request a justified prediction and comparison ... without instructional
  hints"), not a classroom move (SEP-TAKE §8).
- POG-TAKE names "actionable next teaching opportunities" as something to measure
  (§5.1) without listing any.
- McNeill & Krajcik coded four teacher practices when introducing explanation:
  "modeling scientific explanation, making the rationale of scientific explanation
  explicit, defining scientific explanation, and connecting scientific explanation to
  everyday explanation" (PDF-MCNEILL abstract). The notes' caution: "Associations
  depended on combinations/context of instructional practices"; "classroom findings
  cannot be recast as isolated feedback effects" (SEP-GUIDE S10).
- de Jong & van Joolingen "documents difficulty with hypothesis generation, experiment
  design and evidence interpretation; simulation access alone does not ensure
  successful inquiry" (SEP-GUIDE S08) — three named places where students need
  support, without named supports in the notes' annotation.
- From the Portraits case studies, teacher-side practices: shared criteria,
  calibration, benchmark work; "independent panel scores followed by domain-by-domain
  evidence-based discussion—even when scores agree" (POG-GUIDE on Pasadena).

**[inference]** A catalogue of teacher moves keyed to practice evidence (REQ §7.1:
"a whole-class discussion of two signs the class is split on") is not in these
folders and would have to be authored or sourced elsewhere. The four McNeill & Krajcik
practices are the only research-based teacher moves here and concern SEP 6 only.

---

## 4. Mapping the family-sign interactions and the "Right now, I think" box to NGSS practices — THIS NOTE'S INFERENCE

**Everything in this section is inference by the author of this note.** The Drive
notes contain no wildfire task analysis and never mention Hazbot, the avatar family or
signs. The practice elements quoted are Appendix F's (section 2.4); the rules applied
are the notes' (sections 2.1, 2.2, 2.6); the assignment of interactions to elements,
the stronger/weaker descriptions and the detectability judgments are constructed here.
The twelve interactions and the box are those of REQ §7.1 and §7.2.

### 4.1 Four rules from the notes that reshape the mapping

1. **A sign is a supplied idea.** "A supplied goal or selected menu question does not
   demonstrate independent formulation" (SEP-GUIDE matrix row 1); "Mark AI-supplied
   alternatives or rebuttals as assistance" (SEP-TAKE §3a row 7); "do not credit an
   AI-supplied mechanism as independent explanation" (§3a row 6). So choosing among
   signs is evidence of *evaluating given claims* — which NGSS does recognise: the
   SEP 7 evidence-statement template is headed "Constructing arguments and evaluating
   given claims" and "Evaluating given evidence and/or reasoning" (PDF-ES pp.16–17).
   It is not evidence of generating a question, a hypothesis, an alternative or an
   explanation. Only "Add a sign", "Repair", and the free text of the "because" fields
   are student-generated. Each evidence item from a sign interaction needs an
   idea-source field (sibling, student, student-edited).
2. **Model use and evaluation only.** No interaction gives evidence of *developing* a
   model. "Not testable here" is "model evaluation, not construction" in the notes'
   own phrase about an analogous student move (SEP-TAKE §8 Example 2).
3. **Individual argument only.** The Appendix F elements about providing and receiving
   critiques are not evidenced by responding to a sibling avatar (SEP-TAKE §3a row 7).
4. **Three dimensions.** Each interaction needs its content named. For this module
   that is ESS3.B Natural Hazards with Patterns or Systems and System Models (NOTE5
   lines 600–610). A row below gives the practice element; the card must still state
   the claim in wildfire terms ("can show that the drier zone burned more area when
   only vegetation differed"), as the notes' cards do.

### 4.2 The mapping

**Detectability key.** L = from simulation and interface logs alone. S = from the
selected response (which sign, which run, which order). T = only by reading free text.
A = only by asking a further question. "6–8:" and "9–12:" introduce Appendix F
elements quoted from section 2.4; elements are abbreviated to their opening words.

| Interaction (REQ §7.1) | Practice and element it can give evidence for | Stronger versus weaker in this module | Detectable from |
|---|---|---|---|
| **Adopt as hypothesis** (pick a sign before investigating; "because") | **SEP 3**, 9–12: "Make directional hypotheses that specify what happens to a dependent variable when an independent variable is manipulated" — only if the sign or the student's text is directional. **SEP 2** (use): 6–8 "Develop and/or use a model to predict and/or describe phenomena" — only if the student says what the simulation will show. **SEP 1**, 6–8: "frame a hypothesis based on observations and scientific principles" — for the "because" only. Not SEP 1 question-asking: the idea was selected | Stronger: the "because" names a condition the student can set and an outcome the student can read (burned area, time to reach a zone), and the next run varies that condition. Weaker: "because it makes sense"; a reason that restates the sign; next run unrelated | S: which sign. L: whether the next run bears on it. T: the reason. A: what result is expected, if the text does not say |
| **Adopt as explanation** (pick a sign after investigating; evidence) | **SEP 7**, 6–8: "Construct, use, and/or present an oral and written argument supported by empirical evidence and scientific reasoning to support ... an explanation". **SEP 4**, 6–8: "Analyze and interpret data to provide evidence for phenomena". **SEP 6** only for the student's own linking reasoning: 6–8 "Apply scientific reasoning to show why the data or evidence is adequate"; 9–12 "... link evidence to the claims to assess the extent to which the reasoning and data support the explanation" | Stronger: cites a pair of runs or zones that differ only in the sign's factor and says how the difference shows the effect. Middle: cites a real run that is confounded. Weaker: cites the run with the biggest fire, or no run. McNeill & Krajcik's "appropriate" versus "appropriate and sufficient" is the usable scale for the evidence part | S: sign and run(s) cited. L: whether the cited runs are a clean contrast. T: reasoning. A: "what else could account for the difference?" |
| **Contradict** (pick a sign to disagree with; counter-evidence) | **SEP 7**, 6–8: "... to support or refute an explanation or a model for a phenomenon"; 9–12: "Construct, use, and/or present an oral and written argument or counter-arguments based on data and evidence". **SEP 4**, 9–12: "Evaluate the impact of new data on a working explanation". **SEP 3** if the student runs a new test to obtain the counter-evidence (the notes' "responds to a contradiction with a discriminating test") | Stronger: a run in which the sign's factor was varied and the predicted difference did not appear, or appeared reversed, with other conditions equal. Weaker: a run that merely differs; disagreement backed by another sign's wording instead of data; counter-evidence that does not bear on the sign | S: sign and run. L: whether the run is a counterexample to that sign (computable if each sign is authored with the contrast it predicts). T: why it counters. A: whether the student noticed the mismatch or was led to it |
| **Distinguish** (pick two or more signs; an experiment to tell them apart) | **SEP 3**, 6–8: "Plan an investigation ... identify independent and dependent variables and controls ... and how many data are needed to support a claim"; 9–12: "Consider possible confounding variables or effects and evaluate the investigation's design to ensure variables are controlled". **SEP 1**, 6–8: questions "to determine relationships between independent and dependent variables". **SEP 7**, 9–12: "determining additional information required to resolve contradictions" (individual part only) | Stronger: the proposed runs differ in exactly the condition on which the two signs make different predictions, and the student says which outcome favours which sign. Middle: right variable, no stated expected outcomes. Weaker: a run both signs predict alike; changing several things with no reason. Note the notes' caution that varying several things can be right for some goals — judge against the two signs, not against a one-variable rule | L or S: the proposed settings (if built from the simulation's own controls). L: whether they separate the signs (computable from authored predictions). T or A: which result would favour which sign. L: whether the student then ran it — planning and carrying out are separate observations |
| **Match** (shown a run; which sign it supports and which it does not bear on) | **SEP 4**, 6–8: "Analyze and interpret data to provide evidence for phenomena"; "Distinguish between causal and correlational relationships in data"; "Use graphical displays ... to identify temporal and spatial relationships". **SEP 7** template facet "Identifying scientific evidence ... relevant to a particular scientific question" (PDF-ES p.16) | Stronger: correctly separates supports / contradicts / does not bear on, and says the run does not bear on a sign because that sign's factor was not varied. Weaker: matches on surface (the sign mentions wind; the run had wind). "Does not bear on" is the discriminating response | S: the sorting. L: correctness against the run's settings. T: the reason. A: reading check ("what does the graph show for zone 2?") when a wrong match may be a graph-reading problem |
| **Rank** (order signs by support so far; evidence for top and bottom) | **SEP 7**, 6–8: "Compare and critique two arguments on the same topic and analyze whether they emphasize similar or different evidence"; 9–12: "Compare and evaluate competing arguments ... in light of ... new evidence, limitations". **SEP 4**, 6–8: "Analyze and interpret data to determine similarities and differences in findings" | Stronger: ranking tracks the student's own runs, cites evidence for both ends, and leaves untested signs in the middle or marks them untested. Weaker: ranking by plausibility with no run cited; an untested sign ranked last "because it's wrong" | S: the order and cited runs. L: consistency of the order with the run record; whether it changes after new runs. T: the reasons. A: "what would move the bottom one up?" |
| **Repair** (edit a sign until they would agree; what changed and why) | **SEP 6**, 6–8: "Apply scientific ideas, principles, and/or evidence to construct, revise and/or use an explanation"; 9–12: "Construct and revise an explanation based on valid and reliable evidence". PDF-ES facet "Revising the explanation ... Given new evidence or context". Schwarz Table 4 levels 2–3 as the quality contrast (borrowed; section 2.4) | Stronger: the edit adds a condition or reverses a direction that a specific run requires, and the "why" cites that run. Weaker: softening ("sometimes"); copying another sign; an edit that follows a Hazbot hint (then `told`) | S or T: the edit as a text difference. L: what run or support immediately preceded it. T: the reason. A: "what would your new version predict?" |
| **Combine** (two signs both right; the condition under which each holds) | **SEP 6**, 6–8: "Construct an explanation that includes qualitative or quantitative relationships between variables". **SEP 3**, 6–8 band statement: "investigations that use multiple variables". **SEP 2** (use), 6–8: "Use and/or develop a model of simple systems with uncertain and less predictable factors" — weakly | Stronger: states the condition ("slope matters more when wind is low") and has, or proposes, runs crossing the two factors. Weaker: "both are true" with no condition; a condition never varied in any run | S: the two signs. T: the condition. L: whether runs exist that cross the two factors. A: "which run shows that?" |
| **Change my mind** (keep the sign; what result would make them drop it) | **SEP 7**, 9–12: "Respectfully provide and/or receive critiques ... determining additional information required to resolve contradictions" (individual part); the notes' SEP 7 probe "What evidence could challenge it?". **SEP 3**: the notes' SEP 3 probe ends "and what result would matter?" — stating in advance which outcome counts. **SEP 1**, 6–8: questions "that challenge the premise(s) of an argument or the interpretation of a data set" | Stronger: names a specific, obtainable outcome under specified settings ("if the wet zone burns as much as the dry one with everything else equal"). Weaker: "nothing would"; an outcome the simulation cannot produce; a vague "if it was different". The notes' own gloss: "Whether the learner identifies evidence that could challenge an explanation" | T: the stated result. L: whether it is producible, and whether the student later runs it. A: follow-up if vague. Not detectable from logs or selection alone |
| **Not testable here** (flag a sign the simulation cannot settle; what it leaves out) | **SEP 2** (evaluate): 6–8 "Evaluate limitations of a model"; PDF-ES "students describe the boundaries and limitations of the model". **SEP 1**, 9–12: "Evaluate a question to determine if it is testable and relevant"; 6–8: questions "that can be investigated within the scope of the classroom ... with available resources". The notes' probe: "What does this model represent? What might it leave out?" | Stronger: flags a sign that really depends on something outside the model (embers, firefighting response, changing weather) and names the missing piece or other evidence needed. Weaker: flags a testable sign (did not find the control); flags everything; "the model isn't real" | S: which sign. L: correctness against an authored list of what the simulation represents. T: what is missing. A: "what evidence would you need instead?" |
| **Respond to a switch** (a sibling changes its sign after a run; was it warranted) | **SEP 7**: PDF-ES "Evaluating given evidence and/or reasoning ... Students evaluate the logic of the given reasoning"; 9–12 "Evaluate the claims, evidence, and/or reasoning behind ... explanations". **SEP 4**, 9–12: "Evaluate the impact of new data on a working explanation and/or model" | Stronger: judges by whether the run actually tested the sibling's idea (a confounded or irrelevant run does not warrant the switch), in either direction. Weaker: approves any change toward the student's own sign; judges by whether the new sign is "right" | S: warranted / not. L: correctness against the run's settings. T: the reason. A: seldom needed |
| **Add a sign** (write their own idea for an empty-handed sibling) | **SEP 1**, 6–8: "frame a hypothesis based on observations and scientific principles"; questions "that require sufficient and appropriate empirical evidence to answer" — this is the only interaction in which the idea is student-generated (SEP-GUIDE row 1). **SEP 6**, 9–12: "Make a quantitative and/or qualitative claim regarding the relationship between dependent and independent variables". **SEP 7**: generating a rival, which no other interaction shows | Stronger: an idea not already on a sign, stated as a relationship between a settable condition and a readable outcome, in tension with at least one existing sign. Weaker: a restatement; an untestable or value statement; an observation with no relationship | T: the idea. L: when it was added and after what. A model or a human must judge novelty and testability; code can check only that variables the simulation has are named |
| **"Right now, I think ___ because ___"** (REQ §7.2; standing, versioned) | **SEP 6**: claim plus reasoning; versions give PDF-ES "Revising the explanation" and the notes' "preserves original explanations and revised versions". **SEP 2** (use) and **SEP 3** directional hypothesis when a version is written before a run. **SEP 7**: whether a change of mind followed evidence (SEP-TAKE: "justified revision"). **SEP 4**, 9–12: "Evaluate the impact of new data on a working explanation" | Stronger: the claim is a relationship, the "because" cites a run or a mechanism, an edit follows a run that bears on the claim, and an unchanged claim after a contradicting run comes with a reason. Weaker: outcome statements ("the fire got big"); edits that follow a Hazbot `told` turn; a claim never touched while runs contradict it. "incorrect prediction is not itself poor scientific practice" (SEP-TAKE) — do not grade the first version on correctness | L: every version, its time, the run or support that preceded it; whether a pre-run version exists. T: claim and reason (a model reads these). L+T joined: claim about wind when wind never varied. A: "what prompted the change?" |

### 4.3 Where this differs from the draft table in REQ §7.1

REQ §7.1's table has an "NGSS practice" column and says of itself that the SEP folder
"has not been read and should govern the NGSS column once it is". Differences:

| REQ §7.1 row | REQ's NGSS column | This note | Reason, from the notes |
|---|---|---|---|
| Adopt as hypothesis | asking questions; developing and using models | SEP 3 (directional hypothesis, a 9–12 element) and SEP 2 *use* (prediction); SEP 1 only for the hypothesis-framing sub-element of the "because". **Remove "asking questions" as a headline and "developing".** | Selecting a supplied idea "does not demonstrate independent formulation" (SEP-GUIDE row 1); fixed simulator is not model development (row 2) |
| Adopt as explanation | constructing explanations; arguing from evidence | **Reorder:** SEP 7 and SEP 4 first; SEP 6 only for the student's own linking reasoning | The explanation is the sibling's: "do not credit an AI-supplied mechanism as independent explanation" (SEP-TAKE §3a row 6). Supplying evidence for a given claim is argument, per PDF-ES p.16 |
| Contradict | arguing from evidence | Agree. **Add** SEP 4, and SEP 3 when a new run is made to get the counter-evidence | SEP-TAKE §3a row 7: "responds to a contradiction with a discriminating test" |
| Distinguish | planning and carrying out investigations | Agree; this is the strongest SEP 3 opportunity in the set. **Add** that planning and carrying out are recorded separately, and that the plan counts only if the student composes it | "Scripted tests do not demonstrate independent planning" (SEP-TAKE §3a row 3) |
| Match | analysing and interpreting data | Agree. **Add** the SEP 7 facet "identifying scientific evidence" for the "does not bear on" judgment | PDF-ES p.16 |
| Rank | arguing from evidence | Agree. **Add** SEP 4 | Appendix F 6–8 "similarities and differences in findings" |
| Repair, Combine (one row) | constructing explanations | **Split the row.** Repair: SEP 6 *revise*. Combine: SEP 6 *relationships between variables*, with SEP 3 multi-variable investigation | Different Appendix F elements; different log evidence (a text difference versus runs crossing two factors) |
| Change my mind | arguing from evidence | Agree. **Add** SEP 3 (stating in advance what result would matter) | The notes put "what result would matter?" in the SEP 3 probe and "What evidence could challenge it?" in the SEP 7 probe |
| Not testable here | developing and using models | **Reword** to "using and evaluating models (limitations)" and **add** SEP 1, 9–12 "Evaluate a question to determine if it is testable" | "model evaluation, not construction" (SEP-TAKE §8 Example 2); Appendix F |
| Respond to a switch | *(absent from the ties table)* | **Add row:** SEP 7 (evaluating given reasoning); SEP 4 (impact of new data) | PDF-ES p.17 |
| Add a sign | *(absent from the ties table)* | **Add row:** SEP 1 and SEP 6; the only student-generated idea in the set | SEP-GUIDE row 1 |
| "Right now, I think" box (§7.2) | no NGSS tie stated | **Add:** SEP 6 primarily; SEP 2 use and SEP 3 when written before a run; SEP 7 for evidence-following revision | SEP-TAKE §3a row 6 |

Table-wide corrections:

1. Replace "developing and using models" with "using and evaluating models"
   everywhere. Nothing in the module affords development.
2. Add a column, or a field on the evidence item, for **who supplied the idea**. Under
   the notes' rules a rival held by a sibling is assistance for any claim that the
   student "considers alternatives".
3. State that SEP 7 claims are limited to individual construction and evaluation of
   arguments; critique exchange with peers is not evidenced.
4. A practice name alone is not a reportable claim. Each row needs the element (as
   above), the grade band, and the content (ESS3.B with a crosscutting concept).
5. SEP 5 does not appear and need not, with one exception: forecasting risk by
   repeated runs touches SEP 4's statistical elements (6–8 "mean, median, mode, and
   variability"; "multiple trials") and SEP 3's 9–12 "number of trials". None of the
   twelve sign interactions exercises these; they belong to the forecasting tasks.
6. The CT, PS and warrant columns of REQ §7.1 are untouched by this note.

---

## 5. Observable indicators in this simulation, per grade band — THIS NOTE'S INFERENCE

**Inference throughout.** Each indicator is a wildfire-module behaviour constructed
here and tied to an Appendix F element in section 2.4. None is validated; the notes
say no validated indicator exists in the collection (SEP-TAKE §3a "proposed
operationalizations, not validated indicators supplied by NGSS"). The 6–8 and 9–12
lists differ only where Appendix F's elements differ. An indicator observed after a
`told` or content-cued turn is evidence for the supported condition only.

The module, as given in the task description: students set conditions, run fires,
compare zones and runs, read a burned-area graph, take snapshots, keep a "Right now, I
think" statement, respond to sibling signs, later forecast risk to towns by repeating
runs, and design mitigation.

### 5.1 Asking Questions (SEP 1) — "supporting"; rarely evidenced

| Grades 6–8 | Grades 9–12 |
|---|---|
| Writes an own idea ("Add a sign") or an "I wonder" that names a condition and an outcome the simulation has ("relationships between independent and dependent variables") | The same, stated as a testable relationship, with direction or amount ("including quantitative relationships") |
| After a surprising run, asks Hazbot or writes a question about it ("arise from ... unexpected results") | After examining how the simulation behaves, asks what it assumes ("arise from examining models or a theory") |
| The "because" of an adopted hypothesis draws on an observation or principle ("frame a hypothesis based on observations and scientific principles") | Sorts signs into testable here and not, with a reason ("Evaluate a question to determine if it is testable and relevant") |
| Asks what a sign's claim rests on ("identify and/or clarify evidence and/or the premise(s) of an argument") | Questions an interpretation of the burned-area graph, a sign's premise, or a mitigation design ("challenge the premise(s) ... the interpretation of a data set, or the suitability of a design") |

Not an indicator at either band: choosing a sign, or choosing a question from a menu.

### 5.2 Developing and Using Models (SEP 2) — use and evaluation only

| Grades 6–8 | Grades 9–12 |
|---|---|
| States, before pressing Start, which zone will burn more or faster under the settings chosen ("use a model to predict and/or describe phenomena") | States a prediction as a relationship between components — vegetation, wind, slope, moisture — and checks it over more than one run ("predict the relationships between ... components of a system") |
| Uses runs to test an idea rather than to watch ("use a model to generate data to test ideas about phenomena") | Uses runs to support an explanation or a forecast for a town ("generate data to support explanations, predict phenomena, analyze systems, and/or solve problems") |
| Names something the simulation leaves out when a sign or forecast depends on it ("Evaluate limitations of a model") | Compares what the simulation and another representation (a map, a real fire record, a sibling's account) can each show ("Evaluate merits and limitations of two different models") |
| In forecasting, treats run-to-run differences as part of the system ("simple systems with uncertain and less predictable factors") | Proposes a way to check whether the simulation's behaviour can be trusted, such as an extreme setting with a known answer ("Design a test of a model to ascertain its reliability") |

Never an indicator: moving sliders, running fires, opening the graph. Whether the
"Combine" statement or a multi-link "because" counts as developing a model is not
settled by the notes; the conservative reading is that it is an explanation (SEP 6).

### 5.3 Planning and Carrying Out Investigations (SEP 3) — "trace-rich core"

| Grades 6–8 | Grades 9–12 |
|---|---|
| Sets zones or successive runs that differ in the condition under test and keeps the others the same; can say which is which ("identify independent and dependent variables and controls") | The same, and says what else could have produced the difference and how the setup rules it out ("Consider possible confounding variables or effects") |
| Runs a baseline before adding a change; resets between runs | States before the run what will happen to burned area when the condition changes ("Make directional hypotheses") |
| Decides a comparison was not good enough and redoes it ("evaluate and/or revise the experimental design") | In forecasting, decides how many repeated runs are enough and says why ("how much ... data needed ... number of trials ... and refine the design accordingly") |
| In "Distinguish", proposes runs that separate two signs | In mitigation, varies conditions to find where a design fails ("identify failure points or improve performance relative to criteria for success") |
| Tests a mitigation under more than one condition ("test design solutions under a range of conditions") | |

Not an indicator: following a page instruction to change one setting; repeating an
identical setup, unless the simulation's outcomes vary between identical runs (section
6).

### 5.4 Analyzing and Interpreting Data (SEP 4) — "trace-rich core"

| Grades 6–8 | Grades 9–12 |
|---|---|
| Reads the burned-area graph correctly: which zone's line is higher, where it steepens or flattens ("interpret graphical displays ... to identify linear and nonlinear relationships") | Uses the graph and snapshots together to make a claim that holds across the runs made ("make valid and reliable scientific claims") |
| Relates a snapshot (where the fire is) to the graph (how much has burned, when) ("temporal and spatial relationships") | Checks whether a new run fits the current "Right now, I think" statement and says so ("Evaluate the impact of new data on a working explanation") |
| Says that two zones differing in two conditions cannot show which one mattered ("Distinguish between causal and correlational relationships") | Notes that a few runs, or runs chosen for a dramatic result, limit the conclusion ("limitations of data analysis (e.g., measurement error, sample selection)") |
| In forecasting, summarises repeated runs by typical value and spread rather than by one run ("mean, median, mode, and variability"; "multiple trials") | Compares own repeated runs for consistency before forecasting ("examine consistency of measurements and observations") |
| "Match": sorts a run as supporting, contradicting or not bearing on each sign | In mitigation, identifies which feature of a design accounts for its performance ("identify design features ... to optimize it") |

Not an indicator: opening the graph, taking a snapshot, attaching a snapshot to an
answer.

### 5.5 Constructing Explanations (SEP 6) — "elicitation bridge"

| Grades 6–8 | Grades 9–12 |
|---|---|
| The "because" states a relationship between a condition and the burn, not only the outcome ("qualitative or quantitative relationships between variables") | States the claim as a relationship between the varied condition and the measured outcome ("claim regarding the relationship between dependent and independent variables") |
| Cites own runs as the evidence ("including the students' own experiments") | Draws on more than one independent line — several runs, the graph, a snapshot sequence ("multiple and independent student-generated sources of evidence") |
| Says why those runs are enough for the claim ("show why the data or evidence is adequate") | Says how far the runs support the claim and where they stop ("assess the extent to which the reasoning and data support the explanation") |
| Revises the statement after a run that bears on it ("construct, revise and/or use an explanation") | Revises, and carries the explanation over to what would happen near a real town, with stated limits ("taking into account possible unanticipated effects") |
| Mitigation: designs to stated criteria and re-tests ("testing, revising, and re-testing") | Mitigation: weighs criteria against each other ("prioritized criteria, and tradeoff considerations") |

Not an indicator: a correct prediction; a fluent paragraph; repeating a mechanism
Hazbot or the page supplied.

### 5.6 Engaging in Argument from Evidence (SEP 7) — "selected individual aspects"

| Grades 6–8 | Grades 9–12 |
|---|---|
| Supports or refutes a sign with a run that bears on it ("support or refute an explanation or a model") | Builds a counter-argument from data and says what the opposing sign would need to show ("argument or counter-arguments based on data and evidence") |
| Says how two signs rest on different evidence or read the same run differently ("Compare and critique two arguments ... similar or different evidence and/or interpretations") | Ranks signs by current evidence and updates the ranking after new runs ("in light of ... new evidence, limitations") |
| Judges whether a sibling's switch was warranted by the run | Says what further run would settle two signs still tied ("determining additional information required to resolve contradictions") |
| Mitigation: argues whether a design met the stated criteria, from the runs ("whether or not the technology meets relevant criteria and constraints") | Mitigation: compares designs on evidence and on stated social or environmental considerations ("economic, societal, environmental, ethical considerations") |

Not evidenced at either band by this module as described: "Respectfully provide and
receive critiques" with peers.

---

## 6. Gaps, unreconciled points, and what was not read

### 6.1 Unreconciled points

- **The sign device against the notes' assistance rule.** The notes say a supplied
  alternative is assistance. REQ §7.1 makes supplied alternatives the main elicitation
  device. These are compatible only if the report distinguishes "evaluated a given
  rival" from "raised a rival". The notes do not discuss a design in which rivals are
  supplied on purpose.
- **Five practices or eight.** SEP-TAKE §3a works with five (3, 4, 6, 7, 2) and §8
  calls it the "five-practice matrix"; SEP-GUIDE gives all eight a role. SEP 1 is
  "supporting" in the guide and appears in the takeaways only inside an episode
  ("interweaves question formulation, investigation and analysis (1, 3, 4)").
- **The module's own practice list differs between its sources.** Three lists: SEPs
  2, 3, 4, 6, 7; SEPs 2, 3, 4, 7; SEPs 2, 4, 7 (NOTE5 lines 600–608 and 1197–1199;
  section 2.1). None names SEP 1. Which list a teacher
  report should use is the owner's decision.
- **Model evaluation is claimed; model development is not.** The original module lists
  "Developing and Using Models"; under the notes' rule only "using" and "evaluating"
  can be reported from a fixed simulation.
- **No within-band levels.** Appendix F gives end-of-band lists. The only levelled
  descriptors in the collection are Schwarz et al. (modelling, grades 5–6) and
  McNeill & Krajcik (explanation, grade 7, three levels per component). "Evidence of
  proficiency" in a practice therefore has no published level scale here for SEPs 1,
  3, 4 or 7. The notes' answer is to report narrow local claims with conditions, not
  levels.
- **Grade band.** The notes' worked examples are all grade 6. Nothing in the folder
  works an example at 9–12. Section 5's 9–12 column rests on Appendix F alone.
- **Help states.** The engine's `cued` and `revealed` have no counterpart in the
  notes, and the notes' neutral / content-cued split has no counterpart in the engine
  (section 3.1).
- **Teacher moves.** The notes' cards end in a next evidence opportunity, not a
  teaching move. REQ wants suggested supports for the teacher. The folders do not
  supply a catalogue (section 3.4).
- **Cross-folder inconsistency.** SEP-GUIDE says "Giri/Paily was not acquired or
  treated as read", while the Critical Thinking folder holds a Giri & Paily source
  note (NOTE6 §1.1). Minor: SEP-TAKE §7 lists five starting readings, SEP-GUIDE six
  (adds Schwarz et al.).
- **Science versus engineering in one module.** The notes say to separate "science
  explanation from engineering optimization". The wildfire module moves from
  explanation to forecasting to mitigation; SEP 6 and SEP 7 each have distinct
  explanation and design elements. Whether one evidence stream may serve both is not
  addressed.

### 6.2 Unknown about the simulation, and it matters

Whether two wildfire runs with identical settings give identical results was not
established from the documents read for this note. The notes say twice that identical
deterministic repeats are not evidence about uncertainty. Every indicator in section 5
that involves repeated runs depends on the answer.

### 6.3 Not read

- In the SEP folder: NRC 2012 Framework chapter 3 (so no Framework practice
  descriptions are quoted here); NRC 2014 excerpts; Pedaste et al.; de Jong & van
  Joolingen; Klahr & Dunbar; Lu et al. Laverty et al. was downloaded and its headings
  searched; its per-practice task criteria were not read or copied.
- NGSS Appendix F pp.15–33: Practice 8, and the second, fuller presentation of the
  matrix that begins on p.17 (after a p.16 section, "Reflecting on the Practices of
  Science and Engineering", also not read). The condensed matrix on pp.4–14 was used. Whether the
  two presentations differ in wording was not checked. Practice 5 bullets were
  extracted but not reproduced.
- NGSS Evidence Statements front matter pp.1–4 and 7–12.
- Schwarz et al. apart from Tables 3 and 4; McNeill & Krajcik apart from the abstract,
  the PDF p.8 definitions and part of Appendix B.
- In the Portraits folder: every PDF, the bibliography CSV, the Shelby source-notes
  HTML. Shelby's rubric rows, which POG-GUIDE describes as the most operational
  example of evidence-to-indicator rules, were not copied.
- In the New Vision folder: all thirteen framework PDFs.
- No specific NGSS performance-expectation evidence statement (for example for
  MS-ESS3-2) is in the folder; SEP-GUIDE names fetching it as the next step ("Fetch
  the target grade-band performance expectation and its specific evidence statement
  next; S06 is front matter, not all statements").

### 6.4 Quality limits on what was read

- Verbatim text from PDFs was taken by text extraction, not by viewing page images.
  Appendix F's matrix is a four-column table that runs across page breaks; the 6–8 and
  9–12 columns were separated by horizontal position and the bullets rejoined across
  pages. Wording is as extracted; bullet boundaries at page breaks were reconstructed.
- Quotations from Google Docs come from plain-text exports; table cells arrive as
  tab-indented lines and were reassembled into rows. Typographic characters may differ
  from the originals.
- The notes are secondary and say so; each source annotation records partial reading.
  Numbers from published studies are as the notes report them.
- The notes were written for a grade 6, teacher-facing assessment proposal built on
  other simulations (NOTE6 §1.4). They contain no wildfire task analysis and do not
  mention Hazbot. Sections 4 and 5 are this note's construction.
