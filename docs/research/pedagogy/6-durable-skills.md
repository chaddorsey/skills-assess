# Durable skills — problem solving and critical thinking — as inputs to the Hazbot learner model

Research note 6 of the pedagogy series. Written 2026-11-20 in repo
`/Users/chaddorsey/Dropbox/dev/hazbot`, branch `main`. Not a plan. No engine work is
implied by anything here.

**Purpose.** Hazbot is an avatar that accompanies middle/high-school students using a
wildfire simulation. A planned feedback/scaffolding engine keeps a learner model from
simulation logs, written answers and avatar dialogue, and chooses nudges. This note
records what the owner's own research notes say about how two durable skills — problem
solving (PS) and critical thinking (CT) — should be represented in such a model and how
they should be elicited and scaffolded.

**Sources.** Two Google Drive folders of the owner's research notes (compiled
2026-11-11) plus four overview documents in their shared parent folder. Read through
the authenticated `gws` CLI, read-only, on 2026-11-20. Section 1 is the inventory.
Section 7 lists what was not read.

**How to read the claims.** Three layers are kept apart throughout:

1. *What a published source says* — only as reported by the notes, except four PDFs
   where the pages were opened directly to copy level descriptors verbatim (AAC&U
   rubric, PISA 2012 framework p.126, XQ pp.16–20, Carnegie–ETS pp.6, 23–26).
2. *What the owner's notes propose* — the notes themselves label nearly everything as
   "proposed", "not validated", "not adopted". That status is preserved here.
3. *This note's inference* — confined to section 5 and to paragraphs marked
   **[inference]**.

**Citation keys.** Every claim carries one of these keys. Title and Drive id:

| Key | Title | Drive id |
|---|---|---|
| CT-TAKE | TTP-P Takeaways — Critical Thinking — First Pass | `1Z7hEgpFg5aQ588Lj119YtoXMFSIOs1LG0Wrg4WrfT70` |
| CT-GUIDE | Critical Thinking — Annotated Assessment Research Guide | `1kRnybKrZulOJ1lBogzUYpz1UIF-XoSEuFdfEoxHQ6g4` |
| CT-GIRI | Giri Paily 2020 — source note + TTP implications | `1xGBx9JtBQ3Vfw5lRO4wB86jhmaqsBdBb4ivy9WKlxLk` |
| CT-GAP | Critical Thinking — Access-Gap Source Notes — NOT Full Papers or Tests | `1ubG6QDDUH55wFhHQeKIta2Di04b4JX87iSiN2KOe70w` |
| CT-BIB | Bibliography.csv (critical thinking folder) | `1XeD5DbCkfiO8fU9GHogdcUnbEyvtLdxs` |
| PS-TAKE | TTP-P Takeaways — Problem Solving — First Pass | `1nBOraVFvFmyG7hiIn3v-W7m26naZNn2MyZtirV0xOpU` |
| PS-GUIDE | Problem Solving — Annotated Assessment Research Guide | `1RAda1OabaDXvc8Ctv6BL0rdZMdLTUoL0mFkugmF-vGA` |
| PS-ETS | ETS Collaborative Problem Solving — Trace and Conversation Evidence | `1KtQ48gkVEbprLEEMISC0dxTQuV4k1haUNgsIarZXtQA` |
| PS-GREIFF | Greiff2015LogFileAnalyses — Source Note | `1LOHsbP-E-eYb6WUelVVbuCotYbs7auqFpgEMeGsuVvY` |
| PS-NRC | NRC2001KnowingWhatStudentsKnow — Source Note | `1BXLrIsnC4EftFTfkMn5WiaLMUDpJ78nhhDZ16IVcVD0` |
| PS-BIB | Bibliography.csv (problem solving folder) | `138r4_Yooq1z6nhUSdsS3jfr2TrMB4CuI` |
| SIB-BRIDGE | TTP-P — From Scientific Practice to Problem Solving and Critical Thinking | `15hAMWkUiVCI3m85xxHs-hPgmBoTqaIVRxDvRLyhNEsw` |
| SIB-TRACE | TTP-P — Simulation Trace Assessment and AI Interaction — Working Analysis | `1rB7Nfx65_NAeqlEiGSDS21D2Q9X7QPieG7pMkQdGXKE` |
| SIB-MEMO | Simulation-Based Evidence for Durable Skills and NGSS Practices — TTP-P Strategy Memo | `1bf6wgcaG7GKAZNGVH6QRGbd3LYUr1CVLRQ3L-nIFQ5I` |
| SIB-INDEX | Source Index - Durable Skills Research and Frameworks - Nov 6 2026 | `1EqWlLmS5qickIdFTgRgwl8MD-5iP0-u1GpQweaA_EKc` |
| PDF-AACU | AACU (undated copy) Critical Thinking VALUE Rubric.pdf | `1kUrVWKd_qgNjeGgKfeYyDUwghch851Db` |
| PDF-PISA | OECD2013PISA2012Framework.pdf | `1ChWvVi_pyx4u8NYdtBVXsTgcGNU99mHU` |
| PDF-XQ | XQ - Competency Progressions v2.2 (2024).pdf | `1ry9KJgvVnqhdBpN2nprSAkdXK3NTooci` |
| PDF-CE | Carnegie and ETS - Skills Progressions Vol 1 - Collaboration Communication Critical Thinking (2026).pdf | `1DIOUjQVR3JgDHZVoB2J4cKhIRyiewW9y` |

**Headline findings for the engine design.**

- The notes argue against a learner-model field called "critical thinking level" or
  "problem-solving level". They recommend narrow, task-local claims about specific
  performances in a specific episode, each backed by a linked evidence bundle
  (CT-TAKE §1; PS-TAKE §1; SIB-TRACE "Recommendation and scope").
- The notes settle on **five CT dimensions** (evidence evaluation, logical warrant,
  counterargument, uncertainty, revision) and **six PS dimensions** (frame; explore
  and diagnose; represent and predict; plan; execute and monitor; adapt, evaluate and
  generalize). Both sets are labelled the authors' own proposed unpacking, not
  validated subscales (CT-TAKE §3a; PS-TAKE §3a).
- PS and CT are described as two *readings of the same evidence*, not two tests:
  PS is how the learner organizes goals, strategies and adaptation; CT is whether the
  evidence, assumptions and alternatives warrant the conclusion. Shared evidence must
  be counted once (SIB-BRIDGE "Executive synthesis"; SIB-TRACE crosswalk row 2).
- Logs establish *what happened*; they do not establish intent, warrant or why a
  change occurred. The notes' answer is a short, state-grounded question from the
  agent, asked **before** any feedback, with the answer frozen as "elicited" evidence
  (CT-TAKE §3–4; PS-TAKE §3–4; SIB-TRACE "An episode worth testing").
- Every piece of evidence carries an **assistance state**: spontaneous, elicited by a
  neutral probe, scaffolded/taught, or later unaided. An insight the avatar supplied is
  never credited as the student's (CT-TAKE §1; PS-TAKE §5.3; SIB-TRACE "minimum
  evidence contract").
- "Not observed" is a first-class value, distinct from "low" (CT-TAKE §3a; PS-TAKE
  §3a; SIB-MEMO "claim–task–evidence worked example").
- Vary-one-thing-at-a-time is not a universal correctness rule; changing several
  variables can be right for interaction questions or design/mitigation goals
  (PS-TAKE §3a row 2, §4; SIB-TRACE "Do not universalize VOTAT").
- The reporting unit the notes propose is a teacher-facing evidence card: narrow claim,
  evidence links, judgment, help received, uncertainty, next evidence needed
  (SIB-MEMO; SIB-TRACE WP2; CT-TAKE §4).

---

## 1. Inventory

### 1.1 "Critical Thinking — Assessment Research" — folder `1gxWQ4Q8ikiM84py0wip11WqZhmbOj73u`

17 items. All modified 2026-11-11 (UTC).

| Title | Type | Id | Gist | Read here |
|---|---|---|---|---|
| TTP-P Takeaways — Critical Thinking — First Pass | Google Doc | `1Z7hEgpFg5aQ588Lj119YtoXMFSIOs1LG0Wrg4WrfT70` | Five decisions, role split (task / trace / AI), a five-dimension evidence matrix, one worked episode, validation priorities | Full |
| Critical Thinking — Annotated Assessment Research Guide | Google Doc | `1kRnybKrZulOJ1lBogzUYpz1UIF-XoSEuFdfEoxHQ6g4` | Ranked reading list, construct/format matrix, five design patterns for simulation evidence, validation and fairness questions, 14 annotated sources | Full |
| Giri Paily 2020 — source note + TTP implications | Google Doc | `1xGBx9JtBQ3Vfw5lRO4wB86jhmaqsBdBb4ivy9WKlxLk` | Abstract-and-appendix note on a simulation → claim/data/warrant → Watson–Glaser study; shows a complete-looking argument that is internally inconsistent | Full |
| Critical Thinking — Access-Gap Source Notes — NOT Full Papers or Tests | Google Doc | `1ubG6QDDUH55wFhHQeKIta2Di04b4JX87iSiN2KOe70w` | Discovery-only records for Ennis–Weir, HEIghten 2016, Cornell; none acquired | Full |
| Bibliography.csv | CSV | `1XeD5DbCkfiO8fU9GHogdcUnbEyvtLdxs` | 14 rows, 17 columns; same fields as the guide's annotations | Full (field-compared with the guide: identical apart from markdown escaping) |
| AACU (undated copy) Critical Thinking VALUE Rubric.pdf | PDF | `1kUrVWKd_qgNjeGgKfeYyDUwghch851Db` | Two-page analytic rubric, five criteria × four levels | Full (both pages) |
| CAE (2022) CLA Plus FAQ - Scoring Reliability and Validity.pdf | PDF | `1p_tc4Mo8m6TVq5dAXdYGxSNjJ_BNmexs` | Vendor FAQ on CLA+ format, scoring, reliability | Not opened |
| Swiggett (2017) HEIghten Threshold Score Recommendations RM-17-06.pdf | PDF | `1mERQ6WCGAMZls6-LMY-XoNFWm4_ToUJG` | ETS standard-setting report | Not opened |
| Puig Blanco-Anaya Perez-Maceira (2021) Fake News or Real Science.pdf | PDF | `1S1nRlqe0d1mZg320qQ-7yILI0fpnT7wB` | Qualitative study of evaluating scientific claims (per the guide's one-line mentions) | Not opened; **has no annotation in the guide and no bibliography row** |
| Wineburg McGrew (2019) Lateral Reading and Nature of Expertise - 2018 Manuscript.pdf | PDF | `1Mikm1VOEBkokI7scHucax4hl8gu-br6D` | Think-aloud expert/novice comparison of web source evaluation | Not opened |
| Breakstone et al (2019) Students Civic Online Reasoning - National Portrait.pdf | PDF | `1kPUOOAgDwe70sJ3tbqWf5XdKQ0g3Vr3a` | Six open-internet tasks, 3,446 US high-school students | Not opened |
| Wineburg et al (2016) Evaluating Information - Civic Online Reasoning.pdf | PDF | `1Mglw-AAuF9cnK55C7B9O4NB67EN-mGdf` | Released COR tasks and scored examples | Not opened |
| Butler et al (2012) HCTA and Real-World Outcomes - Cross-National Applications.pdf | PDF | `1HP5UNzWoN_3cgf-kry1Mutc7hj2RA36H` | Halpern assessment: open response first, then forced choice | Not opened |
| Liu Frankel Roohr (2014) Assessing Critical Thinking in Higher Education.pdf | PDF | `1q78mDuo6w20CFHPlCwJzDSHj5xC4j395` | Review of CT assessment formats and validity problems | Not opened |
| Facione (1990) Critical Thinking - Delphi Expert Consensus.pdf | PDF | `1gmgL8AEroWdpOtzLV5u0y0-6NzjoYIDR` | Delphi consensus definition; skills separate from dispositions | Not opened |
| XQ (2024) Competency Progressions v2.2 — existing collection | Shortcut → PDF `1ry9KJgvVnqhdBpN2nprSAkdXK3NTooci` | `1xw_V6aEY2aVX_CRniTVEJCk2IJOylASi` | High-school "I can" progressions | Target PDF pp.16–20 only |
| Carnegie and ETS (2026) Skills Progressions Vol 1 — existing collection | Shortcut → PDF `1DIOUjQVR3JgDHZVoB2J4cKhIRyiewW9y` | `1DRdtTWmhu29Bx-N7yfWOsEr7I6sVuxSF` | Four CT subskills × four levels; "working theory" | Target PDF pp.6, 22–26 only |

A count discrepancy inside the folder: CT-GUIDE's scope paragraph says "Fifteen source
records: ten newly collected verified full-text PDFs, two shortcuts ... and three
explicitly incomplete instrument/article leads", but the guide annotates 14 sources and
CT-BIB has 14 rows. The folder holds 10 PDFs; the one without an annotation or a
bibliography row is Puig et al. (2021).

### 1.2 "Problem Solving — Assessment Research" — folder `1hSa5cWsrQ74ey3YKDanuzPDUT8RpVhnF`

17 items including one subfolder.

| Title | Type | Id | Gist | Read here |
|---|---|---|---|---|
| TTP-P Takeaways — Problem Solving — First Pass | Google Doc | `1nBOraVFvFmyG7hiIn3v-W7m26naZNn2MyZtirV0xOpU` | Bottom line, research support, role split, framework choice, six-dimension evidence matrix, worked cooling episode, validation gates | Full |
| ETS Collaborative Problem Solving — Trace and Conversation Evidence | Google Doc | `1KtQ48gkVEbprLEEMISC0dxTQuV4k1haUNgsIarZXtQA` | Close reading of Hao et al. (2019): time-stamped chat as evidence, four utterance codes, team-level prediction; proposed adaptation to student + AI interlocutor with a log schema and event taxonomy | Full |
| Problem Solving — Annotated Assessment Research Guide | Google Doc | `1RAda1OabaDXvc8Ctv6BL0rdZMdLTUoL0mFkugmF-vGA` | Ranked readings, five testable design patterns, Concord/CODAP implications, 12 annotated sources (S1–S12) | Full |
| Greiff2015LogFileAnalyses — Source Note | Google Doc | `1LOHsbP-E-eYb6WUelVVbuCotYbs7auqFpgEMeGsuVvY` | Metadata-only lead for the PISA 2012 log-file study; full text not obtained | Full |
| NRC2001KnowingWhatStudentsKnow — Source Note | Google Doc | `1BXLrIsnC4EftFTfkMn5WiaLMUDpJ78nhhDZ16IVcVD0` | Assessment triangle (cognition, observation, interpretation); introduction pp.57–58 only | Full |
| Bibliography.csv | CSV | `138r4_Yooq1z6nhUSdsS3jfr2TrMB4CuI` | 12 rows (S1–S12), 18 columns; same fields as the guide | Full (field-compared with the guide: identical apart from markdown escaping) |
| SOURCE-PDFs | Folder | `1vfatf2aQincWSbImrKRSwcZcVbVrXRGw` | Contains one file: `Hao2019PsychometricConsiderationsCPS.pdf` (`1HcBS4O3Fz4qKxIMxj6gHj65UAoFe0t-j`) | Listed; PDF not opened |
| OECD2013PISA2012Framework.pdf | PDF | `1ChWvVi_pyx4u8NYdtBVXsTgcGNU99mHU` | PISA 2012 framework; problem-solving chapter | Printed p.126 only |
| OECD2014CreativeProblemSolving.pdf | PDF | `1P6JUXru-Sm6R656Vjt93d025Z1FGWkX_` | PISA 2012 results vol. V; TICKETS released item | Not opened |
| OECD2014PISA2012Technical.pdf | PDF | `1ghAFYas6B6Ht89PUAT14rXodXybt7EB4` | Scaling and reliability tables | Not opened |
| Greiff2012DynamicProblemSolving.pdf | PDF | `1QlrzXmSUts_R6DaL154UuyJbjs_vTPJ3` | MicroDYN task design and scoring | Not opened |
| Wuestenberg2012MoreThanReasoning.pdf | PDF | `1VGscAlWukkOiJnf4IOyD_htSdWttiSHk` | MicroDYN dimensionality; supplied-model application | Not opened |
| Mislevy2004EvidenceCenteredDesign.pdf | PDF | `1rjLtnZSMMwpCwEaLdQACgtkCuvniONDD` | Evidence-centered design, CSE Report 632 | Not opened |
| OECD2017PISA2015Framework.pdf | PDF | `17Y2-6PZpdRobi-I_IJ1LSBLNqP7WxW1R` | Collaborative problem-solving framework | Not opened |
| OECD2017CollaborativeProblemSolving.pdf | PDF | `1SUzF1WbpUJXm3Tx94Qt_1xPr7PcN1TtH` | PISA 2015 CPS results; XANDAR sample unit | Not opened |
| OECD2021PIAACFramework.pdf | PDF | `1y4rT4q0zZe1k_1siotkIpM977yLUF-xR` | Adult adaptive problem solving | Not opened |
| Schoenfeld1992MathematicalThinking.pdf | PDF | `1wSvpZaHLt1NZGxtAEjS5u9v-siQ76-gF` | Resources, heuristics, monitoring/control, beliefs | Not opened |

### 1.3 Shared parent — folder `1wexMYPhkMbZNBFrUi30gII-uA8W4K4s7`

Per SIB-INDEX the parent is a "Durable Skills" source collection that began from a
STEMconnector conference (2026-11-05) and was extended with Carnegie/ETS and XQ
material.

**Sibling folders (titles only; none read):**

- `Science and Engineering Practices — Assessment Research` (`1RG56nJiIk3mNvaCvZkoWpeAtzXlYu2mr`)
- `Portraits of a Graduate — Research and Assessment` (`1gvExW4HtrOqcY6-l1PMVKpNQeH1e9noH`)
- `Frameworks referenced in New Vision — pages 6–7` (`1W-bpmMmzKaF0i6fWCCKfQ7tnpMhal-8k`)
- `Critical Thinking — Assessment Research` and `Problem Solving — Assessment Research` (section 1.1, 1.2)

**Overview documents in the parent, read because they are plainly syntheses of the same
research effort:**

| Title | Id | Gist | Read here |
|---|---|---|---|
| TTP-P — From Scientific Practice to Problem Solving and Critical Thinking | `15hAMWkUiVCI3m85xxHs-hPgmBoTqaIVRxDvRLyhNEsw` | Bridges NGSS practices to PS and CT readings; five-anchor cross-comparison; evidence ladder | Full |
| TTP-P — Simulation Trace Assessment and AI Interaction — Working Analysis | `1rB7Nfx65_NAeqlEiGSDS21D2Q9X7QPieG7pMkQdGXKE` | Ten narrow evidence arguments, the "minimum evidence contract", five source checks on AI-assisted assessment, an eight-row framework crosswalk, XQ and Carnegie–ETS detail | Full |
| Simulation-Based Evidence for Durable Skills and NGSS Practices — TTP-P Strategy Memo | `1bf6wgcaG7GKAZNGVH6QRGbd3LYUr1CVLRQ3L-nIFQ5I` | Strategy memo (2026-11-06): two narrow claims, three task families, minimal architecture, teacher card, staged gates; a year-long OpenSciEd grade 6 layer | Partly: lines 1–150, 168–192, 240–342 of the markdown export. Not read: unit profiles 6.1–6.4, the two source lists |
| Simulation-Based Evidence ... Strategy Memo.pdf | `1IVfwB-viYYzUzmbNjxgl7akdMcRZY0KO` | PDF of the memo, dated 2026-11-06 20:18 UTC, older than the Google Doc (22:42 UTC) | Not opened |
| Source Index - Durable Skills Research and Frameworks - Nov 6 2026 | `1EqWlLmS5qickIdFTgRgwl8MD-5iP0-u1GpQweaA_EKc` | Index of the conference-derived framework PDFs; analysis, "not an adopted Concord framework" | First ~5,000 characters and a keyword scan only |

**Other loose files in the parent (titles only, grouped; none read):** ten SSIR web
captures on the purposes of schooling (May–July 2026); two Aurora Institute PDFs
(competency-based education, Habits of Success); two KnowledgeWorks PDFs; eight Burning
Glass Institute workforce slide images; nine Dana Center slide photographs; Dana Center
(two reports), Deloitte, State 48 Graduate Profile (two), SciTech, STEMM Opportunity
Alliance, Digital Promise/Pearson "Portraits in Progress"; six XQ PDFs (Competency
Progressions v2.2, literature review, comparative review, student performance
framework, school design rubric, Carnegie/XQ design brief); six Carnegie/ETS PDFs
(New Vision 2023, Skills Progressions Vol 1 2026, Skills for the Future plan, research
overview, technical advisory committee, R&D agenda).

### 1.4 What "TTP-P" stands for

**The documents do not expand the abbreviation.** A keyword search of the fifteen exported
text files (the eleven in-folder notes and bibliographies plus the four parent
overview documents) for an expansion found none. What they do say: TTP-P is a proposal
("the TTP-P proposal", SIB-TRACE scope note), specifically "the actual $2M/36-month
proposal: a sixth-grade curriculum-attached layer ... Concord-led research and
ForeverLearning's governed runtime", with a "TTP-P narrative" draft dated Nov. 6 and a
reference to "adapting the NSF Project Description" (SIB-MEMO "Decision and framework
lessons" and "Sources"). The AI component is called CogOS, described as
ForeverLearning's "governed runtime with configured skills, hypotheses and help
policies" (SIB-MEMO "Minimal architecture"). **[inference]** TTP is probably the name
of an NSF funding track; the notes never say which, so no expansion is asserted here.

Relevance to Hazbot: the notes were written for a grade 6, teacher-facing assessment
proposal, not for Hazbot. SIB-MEMO names the wildfire model once: "Wildfire is the
strongest available engineering fixture; it is not automatically the sixth-grade
curricular pilot", and notes that "Wildfire source documents run setup, saved outcomes,
annotations and versioned states; saved-state rendering is not deterministic replay".

---

## 2. Critical thinking

### 2.1 Working definition

The notes use three definitions at different grain sizes and do not rank them.

- **Operating definition (the owner's).** "Critical thinking is evaluation and
  regulation of claims, evidence, reasoning and conclusions." (CT-GUIDE "Construct and
  format matrix".) The strategy memo's plainer version: "Critical thinking means
  evaluating competing explanations or solutions using relevant evidence, recognizing
  limitations, and reaching justified conclusions." (SIB-MEMO "Problem Solving &
  Critical Thinking" §1.)
- **Carnegie–ETS 2023 (quoted in PS-ETS finding 1 and SIB-TRACE).** "Understanding,
  managing, and analyzing information and arguments by making sound inferences,
  recognizing and evaluating assumptions, seeing rational connections, identifying
  patterns, constructing knowledge, and drawing evidence-based conclusions".
- **Carnegie–ETS 2026 (PDF-CE p.23, copied directly).** "Critical Thinking involves
  the skill and disposition to actively seek and evaluate information and construct
  evidence-based arguments to reach well-founded conclusions or informed decisions,
  including recognizing and applying sound logical reasoning."
- **AAC&U (PDF-AACU p.1, copied directly).** "Critical thinking is a habit of mind
  characterized by the comprehensive exploration of issues, ideas, artifacts, and
  events before accepting or formulating an opinion or conclusion."

**The target the notes settle on** is narrower than any of these: "evidence
evaluation, warranted conclusions and justified revision within particular simulation
episodes — not a universal critical-thinking trait score assigned to a child"
(CT-TAKE §1).

**Boundary statements the engine should inherit** (all CT-GUIDE "Construct and format
matrix"):

- Argumentation is a vehicle; "a fluent argument can still be poorly supported".
- "success at a goal is not itself evidence of critical thinking".
- Scientific reasoning "adds disciplinary knowledge, experimental control, models and
  epistemic standards".
- "Disposition means inclination to engage, not simply correct performance on demand."
  Facione (1990) separates abilities from dispositions; possessing a skill is not
  willingness to use it (CT-GUIDE source 2).

### 2.2 Sub-constructs the notes settle on

Five dimensions, introduced in CT-GUIDE design pattern 5 ("Rate evidence evaluation,
logical warrant, counterargument, uncertainty and revision independently of prose
mechanics") and developed in CT-TAKE §3a. CT-TAKE labels them "Proposed evidence
arguments, not validated indicators or five established subscales."

| Dimension | What it means in a simulation (CT-TAKE §3a) |
|---|---|
| Evidence evaluation | Selects and compares runs relevant to a claim; tells informative from confounded comparisons; checks an anomaly or a model limitation |
| Logical warrant | A recorded prediction is followed by a test, a cited output and a conclusion that stays consistent with the observed conditions |
| Counterargument | Examines a plausible alternative, seeks a discriminating result, or keeps evidence unfavourable to the preferred account |
| Uncertainty | Confidence before and after informative results; decisions to seek more evidence, qualify, or stop; recognition of limited coverage or contradictory runs |
| Revision | A versioned prediction, claim, model or plan changes after particular evidence, and the student then tests a new consequence. Justified *retention* counts equally |

CT-GIRI adds a sixth distinction that matters for the later wildfire tasks (risk
forecasting, mitigation): "explicit separation of empirical prediction from value-based
decision criteria". Its full list is: "(1) accurate reading of outputs; (2) model
assumptions and limits; (3) evidence–claim alignment; (4) warrant validity; (5)
uncertainty and competing explanations; and (6) explicit separation of empirical
prediction from value-based decision criteria" (CT-GIRI "Appendix").

SIB-TRACE's crosswalk adds two more facets that the five-dimension matrix does not
carry: **information seeking and credibility** (asking what is missing, choosing a
source) and **sensitivity** — recognizing unprompted that a practice applies in a new
context (SIB-TRACE crosswalk rows 1 and 7, the second citing Mills et al. 2024's
Ability / Inclination / Sensitivity distinction).

### 2.3 Frameworks compared

| Framework | Sub-constructs | What the notes take from it | What the notes refuse to take |
|---|---|---|---|
| Facione (1990) Delphi consensus | Interpretation, analysis, evaluation, inference, explanation, self-regulation; dispositions separate | Construct boundaries; abilities versus dispositions | "Expert consensus is not psychometric validation" (CT-GUIDE source 2) |
| Carnegie–ETS Skills Progressions (2026) | Information seeking; information analysis; argument generation; logical reasoning | "use the four subskills as a content map" (CT-GUIDE ranked reading 1) | Levels as a developmental stage for a student: "Do not assign developmental levels from a single simulation action" (CT-GUIDE source 1) |
| XQ Competency Progressions v2.2 (2024) | Interpreting information; logical thinking; synthesis | Three specific descriptors as construct targets: relevance (OT.Crit.1.b), testing my perspective (OT.Crit.2.d), analyzing contradiction (OT.Crit.3.b) (CT-TAKE §2) | "not empirically calibrated levels"; "neither established grade bands nor automatically psychometrically separable stages" (CT-TAKE §2; SIB-TRACE "XQ as a Detailed Design Reference") |
| AAC&U VALUE rubric | Explanation of issues; evidence; context and assumptions; student's position; conclusions | "concise analytic criteria for evidence, assumptions and conclusions; adapt and calibrate locally" (CT-GUIDE ranked reading 6) | Use as a normed K–12 test or for grading. The rubric itself says it is "intended for institutional-level use ... not for grading" (PDF-AACU p.1) |
| Civic Online Reasoning (Wineburg 2016; Breakstone 2019) | Source, evidence, corroboration | Task-specific Beginning / Emerging / Mastery rubrics; evidence-linked scoring; think-alouds | Broad-score reliability: task kappas .93–.97 but six-task alpha .58 (CT-GUIDE source 5; CT-TAKE §2) |
| Halpern (HCTA; Butler 2012) | Verbal reasoning, argument analysis, hypothesis testing, likelihood/uncertainty, decision making | The **generate-then-recognize** format: open response first, forced choice second (CT-GUIDE design pattern 3, source 8) | The instrument itself (licensed, not acquired); the real-world-outcome criterion is self-report |
| CLA+, HEIghten, Cornell, Ennis–Weir | Mixed | Operational scoring and standard-setting cautions; paper comparators | Thresholds or cut scores: "Do not transfer thresholds to simulations" (CT-GUIDE source 9). Cornell, Ennis–Weir and HEIghten 2016 were not acquired (CT-GAP) |
| Toulmin argument pattern (via Giri & Paily 2020) | Claim, data, warrant (rebuttal and qualifier not shown in the sample) | The evidence–warrant question | Counting components: "Counting the presence of claim/data/warrant is insufficient: a complete-looking argument can still be inconsistent or weakly justified" (CT-GIRI "Appendix") |

### 2.4 Level descriptors and rubrics

**(a) The owner's provisional three-level scale** (SIB-MEMO, "claim–task–evidence
worked example"), for the claim "In this investigation, the learner constructs a
controlled comparison and uses relevant results to justify a conclusion":

1. unsupported/confounded comparison
2. controlled comparison with relevant evidence
3. justified treatment of anomalous evidence or limitations

plus: "Missing evidence receives **unobserved**, not the lowest level."

A second wording of the same scale, from the memo's year-long layer §4: "unsupported/
confounded reasoning; relevant evidence with an explicit warrant; and a justified
treatment of alternatives/limits with an appropriate check. 'Not observed' is separate
from weak performance. These are our task anchors, not an externally validated rubric."

**(b) Provisional rubric for a claim revision** (PS-ETS "Proposed adaptation"):
"distinguish an unsupported change, change justified by relevant observed evidence, and
change that also tests an alternative explanation. Retain an 'insufficient
opportunity/evidence' state."

**(c) AAC&U Critical Thinking VALUE Rubric** (PDF-AACU p.2, copied directly;
reproduced in full because CT-GUIDE points at it and it is identified there as OER).
Scale: Capstone 4, Milestones 3 and 2, Benchmark 1. "Evaluators are encouraged to
assign a zero to any work sample or collection of work that does not meet benchmark
(cell one) level performance."

| Criterion | Capstone 4 | Milestone 3 | Milestone 2 | Benchmark 1 |
|---|---|---|---|---|
| Explanation of issues | Issue/problem to be considered critically is stated clearly and described comprehensively, delivering all relevant information necessary for full understanding. | Issue/problem to be considered critically is stated, described, and clarified so that understanding is not seriously impeded by omissions. | Issue/problem to be considered critically is stated but description leaves some terms undefined, ambiguities unexplored, boundaries undetermined, and/or backgrounds unknown. | Issue/problem to be considered critically is stated without clarification or description. |
| Evidence — *Selecting and using information to investigate a point of view or conclusion* | Information is taken from source(s) with enough interpretation/evaluation to develop a comprehensive analysis or synthesis. Viewpoints of experts are questioned thoroughly. | Information is taken from source(s) with enough interpretation/evaluation to develop a coherent analysis or synthesis. Viewpoints of experts are subject to questioning. | Information is taken from source(s) with some interpretation/evaluation, but not enough to develop a coherent analysis or synthesis. Viewpoints of experts are taken as mostly fact, with little questioning. | Information is taken from source(s) without any interpretation/evaluation. Viewpoints of experts are taken as fact, without question. |
| Influence of context and assumptions | Thoroughly (systematically and methodically) analyzes own and others' assumptions and carefully evaluates the relevance of contexts when presenting a position. | Identifies own and others' assumptions and several relevant contexts when presenting a position. | Questions some assumptions. Identifies several relevant contexts when presenting a position. May be more aware of others' assumptions than one's own (or vice versa). | Shows an emerging awareness of present assumptions (sometimes labels assertions as assumptions). Begins to identify some contexts when presenting a position. |
| Student's position (perspective, thesis/hypothesis) | Specific position (perspective, thesis/hypothesis) is imaginative, taking into account the complexities of an issue. Limits of position (perspective, thesis/hypothesis) are acknowledged. Others' points of view are synthesized within position (perspective, thesis/hypothesis). | Specific position (perspective, thesis/hypothesis) takes into account the complexities of an issue. Others' points of view are acknowledged within position (perspective, thesis/hypothesis). | Specific position (perspective, thesis/hypothesis) acknowledges different sides of an issue. | Specific position (perspective, thesis/hypothesis) is stated, but is simplistic and obvious. |
| Conclusions and related outcomes (implications and consequences) | Conclusions and related outcomes (consequences and implications) are logical and reflect student's informed evaluation and ability to place evidence and perspectives discussed in priority order. | Conclusion is logically tied to a range of information, including opposing viewpoints; related outcomes (consequences and implications) are identified clearly. | Conclusion is logically tied to information (because information is chosen to fit the desired conclusion); some related outcomes (consequences and implications) are identified clearly. | Conclusion is inconsistently tied to some of the information discussed; related outcomes (consequences and implications) are oversimplified. |

The Milestone 2 "Conclusions" cell — "because information is chosen to fit the desired
conclusion" — is the rubric's own name for confirmation-seeking. CT-GUIDE's caution on
this rubric: undergraduate artifacts, "Needs task alignment, anchor work and local
moderation; age adaptation must be validated. Polished writing is not equivalent to
evidence evaluation."

**(d) XQ Competency Progressions v2.2, the three descriptors CT-TAKE selects**
(PDF-XQ pp.16–18, copied directly; levels are 1 Emerging, 2 Developing, 3 Proficient,
4 Applying).

*Relevance (OT.Crit.1.b), p.16*
1. "I can identify information that is connected to my central idea or question."
2. "I can recognize when information is relevant to my central idea or question."
3. "I evaluate how relevant information is (or is not) to my central idea or question."
4. "I evaluate and justify how relevant information is to my central idea or question so that I select the most relevant pieces when necessary."

*Testing my perspective (OT.Crit.2.d), p.17*
1. "I can identify ideas that compete with my own ideas/experience and explain how they differ."
2. "I can identify ideas or perspectives that compete with my own ideas/experience in order to test my thinking."
3. "I intentionally identify ideas or perspectives that compete with my own ideas/experience in order to test my thinking and explain what effect that has on my original reasoning."
4. "I intentionally identify multiple differing ideas or perspectives that compete with my own ideas/experience, and analyze how that range of thinking pushes and expands my original reasoning."

*Analyzing contradiction (OT.Crit.3.b), p.18*
1. "I can identify details that make others' ideas and/or perspectives contradictory."
2. "I can recognize and describe details that make my and others' ideas and/or perspectives contradictory."
3. "I critique details that make ideas and/or perspectives contradictory or inconsistent, and justify why I think so."
4. "I critique details that make ideas and/or perspectives contradictory or inconsistent, and analyze the possible causes for the contradiction/inconsistency."

Two more XQ descriptors the memo quotes for science contexts (SIB-MEMO year-long layer
§4): Data quality FL.MST.3.b.2 (Developing) "consider and describe the limitations of
my data and data analysis"; Testing variables FL.MST.4.a.1 (Emerging) identify
independent/dependent variables and controls, FL.MST.4.a.3 (Proficient) evaluate
investigation design to ensure controls.

**(e) Carnegie–ETS Skills Progressions Vol. 1, critical thinking** (PDF-CE pp.23–26,
copied directly; levels are Exploring → Analyzing → Integrating → Extending). Only the
rows most relevant to a simulation are given, and only "A" indicators, whose four cells
extracted cleanly. Several "B" indicators have fewer than four populated cells and the
text extraction does not show which column each belongs to; they are omitted rather
than guessed.

| Indicator | Exploring | Analyzing | Integrating | Extending |
|---|---|---|---|---|
| 1.1A Formulate relevant questions to address gaps in information | Identifies when more information is needed and asks questions with coaching. | Ask questions to clarify or confirm pre-existing information. | Asks questions to explore gaps in information or to gather new relevant information on a topic. | Asks thought-provoking questions that guide the gathering of relevant information, support conclusions and inform further exploration or questioning in novel ways. |
| 2.1A Effectively synthesize multiple pieces of information | Summarizes key or main ideas from one source. | Summarizes information from multiple sources. | Integrates information from multiple sources to identify relationships and patterns. | Integrates information from multiple sources of information to form a comprehensive understanding of a topic, leading to deeper (possibly unique) insights and connections. |
| 2.2A Evaluate the strength of evidence used to form a conclusion | Identifies evidence used to support a conclusion. | Recognizes when evidence is relevant to a conclusion. | Distinguishes between weaker and stronger evidence used to form a conclusion. | Distinguishes between weaker and stronger evidence used to form a conclusion and can articulate specific and defensible explanations for their evaluation. |
| 3.1A Effectively address counterarguments | Identifies basic opposing viewpoints or counterarguments. | Explains opposing viewpoints or counterarguments. | Identifies different perspectives and potential counterarguments and develops responses to the opposing view. | Evaluates counterarguments, refuting them when appropriate or considering them when they are reasonable; integrates multiple relevant perspectives into a coherent and reasonable argument (recognizing the value in diverse viewpoints). |
| 3.2A Rely on evidence, data and/or facts over opinions | Differentiates between a fact and an opinion in authentic materials. | Understands the difference between a fact and an opinion when developing arguments. | Prioritizes facts over opinions when developing arguments, drawing conclusions or suggesting course of action. | Constructs a coherent argument that prioritizes facts over opinions and integrates source citations in the argument (e.g., in-text citations, sources of evidence, data or facts). |
| 4.2A Recognize and avoid logical fallacies | Recognizes examples of logical fallacies. | Recognizes common logical fallacies in others' arguments. | Recognizes most logical fallacies in others' arguments. | Recognizes most or all logical fallacies in others' arguments, including articulating the nature of these fallacies (e.g., causation fallacy, false equivalency). |

Other indicators present on those pages and not reproduced: 1.2 pursue multiple
credible sources; 1.3 fact-check claims; 4.1 deductive reasoning.

The source's own status statement (PDF-CE p.6): "the Progressions articulate a working
theory of how these skills tend to develop over time ... As validation work continues,
these Progressions will evolve based on empirical evidence and practical application.
In that sense, they are a foundation for exploration, not a finished product." The
same page says the Progressions "do not prescribe a single pathway or narrow set of
observable behaviors."

**(f) Civic Online Reasoning scale** (CT-GUIDE source 5): two independent raters;
"Beginning 0, Emerging 1, Mastery 2. Source investigation rather than surface
appearance earns credit." The task-specific descriptors were not copied into the notes.

### 2.5 What counts as evidence

**Trace / log evidence** (CT-TAKE §3 and §3a; CT-GUIDE design patterns 1 and 4):

- predictions; settings; outputs inspected; selected run IDs; sequence; revisions;
  assistance state
- "what information was available, not merely what the student clicked" (CT-GUIDE
  pattern 1); "Record available evidence as well as what was selected" (CT-TAKE §3a)
- confidence recorded before and after an informative result
- versioned claims: "what changed, what stayed and the timing relative to feedback"

**Conversational evidence — the probe wording the notes propose**, one per dimension
(CT-TAKE §3a, verbatim):

- Evidence evaluation: "Which result bears most directly on your claim, and why? What can this comparison not tell you?"
- Logical warrant: "How does this result support your explanation? What assumption connects the two?"
- Counterargument: "Could another explanation fit these results? What evidence would distinguish it?"
- Uncertainty: "What remains uncertain, and what evidence would change your confidence?"
- Revision: "What, if anything, would you change after this result, and why? What would your revised explanation predict?"

From CT-GIRI design implication 3, prompts for after an unaided first response: "Which
run supports this claim?", "What changed between these runs?", "Does your conclusion
match your chosen value?", "What assumptions would make this inference fail?", "What
alternative criterion could change the decision?"

Rules that govern the conversational channel:

- Show "the actual selected outputs", not an AI reconstruction (CT-TAKE §3a; SIB-TRACE
  "An episode worth testing").
- "do not supply the mechanism or assumption being assessed" (CT-TAKE §3a).
- "Mark an alternative elicited by a prompt separately from a spontaneously considered
  alternative; an AI-supplied alternative is assistance" (CT-TAKE §3a).
- "Capture confidence and its rationale before any hint ... do not reward cautious
  language by itself" (CT-TAKE §3a).
- "Permit justified retention of the original view" (CT-TAKE §3a).
- Generate before recognize: ask for an unprompted explanation first, offer options
  second, "score spontaneous reasoning separately from cued recognition", and "Prevent
  later options from rewriting the earlier evidence record" (CT-GUIDE pattern 3).

**What each role can and cannot establish** (CT-TAKE §3): task design "cannot prove
that a student used the intended reasoning"; traces "cannot reveal intention, warrant,
or why a change occurred"; AI interaction "cannot assume neutrality, independence,
truthfulness, or assessment validity merely because an explanation sounds plausible."

**Empirical precedents and their limits:**

- Mission HydroSci (Lu et al. 2024): middle-school field study, 806 students at start,
  463 in the whole-game analytic record; interpretable log features classified posttest
  scores above/below the sample mean with accuracy above 80%, weaker for low
  performers, "assessed within a single DGBL environment". Supports investigating
  state-linked evidence; does not support transfer, a general CT scale, or
  conversational probing (CT-TAKE §2; SIB-TRACE source check 1).
- Giri & Paily (2020): 50 Grade 12 students, nine weeks, Toulmin argumentation;
  outcome was a separate Watson–Glaser test; one of eight activities used a
  simulation; only abstract and appendix were available (CT-GIRI).
- Butchart et al. (2009): argument mapping with automated feedback; 0.45 SD pre–post
  gain is within-course, not a randomized effect; the authors proposed fading the
  scaffolding (CT-GIRI "Focused citation trail").
- Songsil et al. (2019): 155 Grade 10 students; supportive arguments were especially
  weak, so "scoring warrants/support quality matters more than checking component
  presence" (CT-GIRI).

### 2.6 Known measurement pitfalls

- **Trait inference from one session.** No universal CT score for a child (CT-TAKE §1).
- **Accident versus intent.** "an informative comparison can be accidental; a correct
  answer can have an invalid warrant" (CT-TAKE §1).
- **Opening is not evaluating.** "Opening a graph or choosing the correct result is
  insufficient" (CT-TAKE §3a).
- **Component counting.** Claim/data/warrant labels can all be present while the
  argument contradicts itself: the Giri sample claims 2 children per woman and its
  warrant concludes 2.52 (CT-GIRI "Appendix").
- **Fluency.** Scoring must be "independently of prose mechanics" (CT-GUIDE pattern 5);
  "when does extra evidence improve validity rather than simply reward verbal
  fluency?" is listed as open (CT-TAKE §6).
- **Hedging is not calibration.** "do not reward cautious language by itself";
  "Estimate calibration over multiple comparable judgments, not one response" (CT-TAKE
  §3a). "score specificity, not hedging frequency" (SIB-TRACE design matrix row 8).
- **Deterministic repeats add nothing.** "Distinguish model uncertainty from
  measurement noise; repeated identical deterministic runs may add no evidence"
  (CT-TAKE §3a).
- **Revision counted by volume.** "not editing frequency or movement toward the
  expected answer" (CT-TAKE §3a); "not changing answers indiscriminately" (CT-GUIDE
  pattern 4).
- **Rater agreement is not score reliability.** COR: kappas .93–.97 per task, alpha
  .58 across six tasks (CT-TAKE §2). CLA+ selected-response subscores alpha .49–.64
  (CT-GUIDE source 10).
- **Probe reactivity.** "even a neutral question may change reasoning"; "Questions can
  cue reflection or invite hindsight rationalization" (CT-TAKE §3a, §5.2).
- **Retrospective rationalization.** "retrospective explanation alone cannot establish
  prior intent"; obtain a prediction before action where feasible (CT-TAKE §3a).
- **Domain knowledge confound.** "separate domain misunderstanding from reasoning
  failure" (CT-GUIDE pattern 1); "measure prerequisite knowledge separately rather than
  assuming content-free transfer" (CT-GUIDE validation questions).
- **Access confounds.** Reading load, English proficiency, disability access, digital
  access, interface familiarity (CT-GUIDE validation questions; CT-TAKE §5.3).
- **Generic LLM scoring.** "Generic LLM scores are not defensible substitutes for a
  validated evidence model" (CT-GUIDE pattern 5). CLA+ AI/human agreement "is not
  evidence that a generic LLM can validly score reasoning" (CT-GUIDE source 10).
- **Normative versus empirical.** "a simulation projection does not by itself establish
  'appropriate' ... The sample mixes model outputs, descriptive claims about resources
  and normative judgments" (CT-GIRI "Appendix").
- **Learning gains are not validation.** "pre/post gains in an intervention do not
  alone validate a measure" (CT-GUIDE validation questions).

### 2.7 What the CT takeaways conclude

CT-TAKE §1, "Bottom line: five decisions" (verbatim):

1. "Target evidence evaluation, warranted conclusions and justified revision within particular simulation episodes—not a universal critical-thinking trait score assigned to a child."
2. "Design competing explanations and informative counterevidence into tasks. A simulation's attractiveness or interactivity does not guarantee opportunities to demonstrate critical thinking."
3. "Preserve state-linked traces as primary evidence, but treat actions as ambiguous: an informative comparison can be accidental; a correct answer can have an invalid warrant."
4. "Test CogOS as a bounded elicitation and feedback partner. Keep observation, elicitation, instruction and judgment distinct; never credit an AI-supplied insight as independent student reasoning."
5. "Make the first research decision whether traces and short probes improve defensible human judgments beyond final artifacts, across tasks and assistance conditions—not whether automated scoring can be deployed immediately."

Status line at the top of CT-TAKE: "Proposal recommendations, not adopted scope or
implemented CogOS capabilities. Current focus: individual students using simulations
and AI; simulation traces first, multimodal representations later. No peer or group
assessment is proposed."

Validation priorities (CT-TAKE §5): test added evidence value (artifact-only versus
artifact-plus-trace versus artifact-plus-trace-plus-probe, blinded); test assistance
and response bias (no-probe, neutral-probe, instructional-feedback conditions); test
task and learner boundaries; test review feasibility including "automation anchoring
with AI suggestions shown versus hidden".

Open questions CT-TAKE leaves (§6): "which ambiguities justify probing, how much task
sampling is enough, and when does extra evidence improve validity rather than simply
reward verbal fluency?"

---

## 3. Problem solving

### 3.1 Working definition

- **Operating definition (the owner's).** "Problem solving means framing a problem,
  selecting a strategy, testing and diagnosing what happens, and improving a solution
  under constraints." (SIB-MEMO "Problem Solving & Critical Thinking" §1.) CT-GUIDE's
  contrastive version: "Problem solving concerns achieving goals under constraints".
- **Carnegie–ETS 2023 (quoted in SIB-TRACE and PS-ETS finding 1).** "The mental
  processes individuals use when they formulate plans and translate them into
  prospective actions for identifying a problem, gathering and evaluating information,
  developing solution paths, executing action plans, attempting to overcome
  difficulties, drawing conclusions, and adjusting to situational changes".
- **The functional split from CT** (SIB-BRIDGE "Executive synthesis"): "Problem solving
  concerns how the learner organizes goals, selects and implements strategies, and
  adapts. Critical thinking concerns whether evidence, assumptions, alternatives,
  confidence, and revisions warrant the conclusions. Both can appear in one comparison
  or explanation. Their overlap is expected, not a reason to count the evidence twice."

**The target the notes settle on:** "Assess individual students' problem solving within
specified simulation tasks—not a new global durable-skill trait" (PS-TAKE §1). The
strategy memo names the reportable claim "model-based adaptive problem solving" and
pairs it with "evidence-based reasoning" for the CT side (SIB-MEMO "Decision and
framework lessons").

### 3.2 Sub-constructs the notes settle on

Six dimensions (PS-TAKE §3a), described as "our proposed operational unpacking of PISA
for TTP-P ... not a published six-factor framework."

| Dimension | PISA process it unpacks | What it means in a simulation (PS-TAKE §3a) |
|---|---|---|
| Frame the problem and constraints | Exploring / understanding | Selects relevant quantities, examines the starting state, identifies a target, keeps constraints in view when choosing tests or solutions |
| Explore and diagnose the system | Exploring / understanding | Chooses comparisons, baselines or resets that can distinguish plausible relationships; investigates a mismatch rather than hunting for a successful output |
| Represent relationships and predict | Representing / formulating | Records a prediction before a run; an explanation or model is consistent with observed patterns and generates a further testable expectation |
| Plan and choose a strategy | Planning / executing | A recorded plan or chosen sequence links subgoals to the objective; tests respect constraints and consider alternatives or tradeoffs |
| Execute and monitor progress | Planning / executing; monitoring / reflecting | Implements actions, checks outputs against predictions, goals or constraints, notices discrepancies, detects errors |
| Adapt, evaluate and generalize | Monitoring / reflecting | After informative evidence or changed conditions, revises — or justifiably keeps — a plan or model, tests the consequence, and uses the approach in a related unaided task |

One cross-cutting distinction the notes insist on: **discovering a causal model versus
applying a supplied one.** "Both matter, but answer different assessment questions"
(PS-TAKE §1). If a hint or a tour hands the student the model or the strategy, later
success is supplied-model application and must be recorded as such (PS-TAKE §2
"Model availability changes the claim"; SIB-TRACE "A crucial methodological
difference").

SIB-MEMO offers an alternative, merged list for a shared PS+CT rubric: "problem
representation; strategy and evidence selection; evaluation and justification;
treatment of uncertainty; and diagnosis, revision, and further testing. These
dimensions overlap. Reporting two headings does not establish psychometrically
separable scales." The notes do not reconcile this five-item list with the 5 + 6
dimensions of the takeaway docs; the takeaway docs are five days newer.

### 3.3 Frameworks compared

Recommendation (PS-TAKE §3a): "use PISA individual problem solving as the organizing
framework, MicroDYN as a simulation-specific methodological reference, and XQ as a
source of detailed performance descriptors. Align each task with selected NGSS
practices and science content; use evidence-centered design to justify the connection
from performance to inference. None establishes a ready-made CogOS score."

| Framework | Sub-constructs | What the notes take | What the notes refuse to take |
|---|---|---|---|
| PISA 2012 individual problem solving (OECD 2013) | Exploring and understanding; representing and formulating; planning and executing; monitoring and reflecting | "Best broad coverage of the complete problem-solving episode" | A sequence or four subscores: "Processes can recur and overlap; they are not a mandatory sequence or four proven independent scores." Intended for age 15 (PS-TAKE §3a) |
| PISA 2012 released TICKETS item (OECD 2014, p.40) | Process-sensitive scoring | Full credit for comparing both relevant prices before buying; buying without comparing earns partial credit. "Endpoints can conceal different performances" | The rule as universal: "not rewarding activity volume or assuming browsing proves understanding" (PS-TAKE §2) |
| MicroDYN (Greiff, Wüstenberg & Funke 2012; Wüstenberg, Greiff & Funke 2012) | Knowledge acquisition (exploration strategy; causal model building) and knowledge application (control/forecasting) | Separate model quality from control success; independent short tasks; the zero-input "idle round" isolates autonomous dynamics | Three fixed dashboard scales: the two papers disagree on dimensionality (identification and knowledge correlated r = .97 in one). Adult samples (114 and 222 university students) (PS-GUIDE S4, S5; SIB-TRACE) |
| XQ Competency Progressions v2.2 | Problem seeking (diagnosis); problem solving (creating solutions, managing constraints, proposing improvements) | OT.PS.1.a differentiate symptoms from causes; OT.PS.2.e evaluate outcomes to propose improvements; OT.PS.2.b constraints | "not calibrated grade bands or a substitute for local measurement research" (PS-TAKE §3a) |
| NGSS Appendix F practices | Planning investigations, analyzing data, developing/using models, designing solutions | The science knowledge-in-use the task is actually about | "not generic problem-solving scales" (PS-TAKE §3a) |
| Evidence-centered design (Mislevy, Almond & Lukas 2004); assessment triangle (NRC 2001) | Student model, evidence rules, measurement model, task model; cognition–observation–interpretation | Separate evidence rules (within a task) from measurement models (across tasks); account for dependence among events in one performance | ECD as validation: "a design method, not a competing skill taxonomy" (PS-TAKE §3a; PS-NRC) |
| PIAAC adaptive problem solving (OECD 2021) | Cognitive and metacognitive; response to changing conditions | Justifies eliciting a response to changed constraints | Adult benchmark; cannot calibrate children (PS-GUIDE S9) |
| Schoenfeld (1992) | Resources, heuristics, monitoring/control, beliefs/affect, practices | "Counterweight to domain-general labels: jointly measure science/data knowledge and reasoning demands" | Mathematics synthesis, not science-simulation validation (PS-GUIDE S10) |
| PISA 2015 collaborative PS; Hao et al. (2019) | Shared understanding, action, team organisation; chat codes sharing / negotiating / regulating / maintaining | Method only: aligning time-stamped dialogue with task state | Any collaboration score: "Do not import team-level scores or peer-collaboration requirements" (PS-ETS scope note) |

### 3.4 Level descriptors and rubrics

**(a) PISA 2012 process definitions** (PDF-PISA, printed p.126, copied directly).
These are process descriptions, not levels.

> "No assumption is made that the processes involved in solving a particular problem
> are sequential or that all of the processes listed are involved in solving a
> particular problem."

> "**Exploring and understanding.** The objective here is to build mental
> representations of each of the pieces of information presented in the problem. This
> involves: exploring the problem situation: observing it, interacting with it,
> searching for information and finding limitations or obstacles; and understanding
> given information and information discovered while interacting with the problem
> situation; demonstrating understanding of relevant concepts."

> "**Representing and formulating.** The objective here is to build a coherent mental
> representation of the problem situation (i.e. a situation model or a problem model).
> To do this, relevant information must be selected, mentally organised and integrated
> with relevant prior knowledge. This may involve: representing the problem by
> constructing tabular, graphical, symbolic or verbal representations, and shifting
> between representational formats; and formulating hypotheses by identifying the
> relevant factors in the problem and their interrelationships; organising and
> critically evaluating information."

> "**Planning and executing** includes: planning, which consists of goal setting,
> including clarifying the overall goal, and setting sub-goals, where necessary; and
> devising a plan or strategy to reach the goal state, including the steps to be
> undertaken; and executing, which consists of carrying out a plan."

> "**Monitoring and reflecting** includes: monitoring progress towards the goal at each
> stage, including checking intermediate and final results, detecting unexpected
> events, and taking remedial action when required; and reflecting on solutions from
> different perspectives, critically evaluating assumptions and alternative solutions,
> identifying the need for additional information or clarification and communicating
> progress in a suitable manner."

Note that "critically evaluating" appears inside two of the four PS processes.
SIB-TRACE draws the consequence: "critical thinking can be embedded within problem
solving without declaring two independent latent traits."

PISA proficiency-level descriptors (the six-level scale) are **not** in the notes and
were not looked up.

**(b) MicroDYN exploration scoring** (PS-GUIDE S4; SIB-TRACE): the exploration score
"distinguishes inconsistent VOTAT, consistent vary-one-thing-at-a-time, and VOTAT plus
idle rounds". Model building requires correct relations/weights; control requires
target values within four steps. "Model correctness and goal achievement are separate
scores."

**(c) The owner's provisional three-level scale for adaptive problem solving**
(SIB-MEMO worked example), after a discrepant result is introduced:

1. unsupported change
2. evidence-linked revision
3. revision followed by a test of the new prediction with stated limits

with the instruction: "Use the model-revision label only if a student representation or
its assumptions are observable; otherwise call this prediction/explanation revision."

**(d) XQ Problem Seeking and Solving, the two descriptors PS-TAKE selects plus the
constraints descriptor** (PDF-XQ pp.19–20, copied directly).

*Problem diagnosis (OT.PS.1.a), p.19*
1. "I can recognize that a situation might cause problems for myself and others."
2. "I can name the ways in which a situation causes problems for myself and/or others."
3. "I explain how a situation causes problems for myself and others by identifying the factors that drive the problem(s)."
4. "I solicit and gather data that differentiates the symptoms and root causes of an identified problem."

*Managing constraints (OT.PS.2.b), p.20*
1. "I can identify and name criteria and/or constraints of a design problem that may limit possible solutions."
2. "I can describe how criteria and/or constraints of a design problem may limit possible solutions."
3. "I clearly describe multiple criteria and constraints of design problems, including scientific knowledge and social, technical and/or environmental considerations, that may limit possible solutions."
4. "I evaluate and describe how different solutions to design problems might be more or less ideal given existing resources and constraints."

*Proposing improvements (OT.PS.2.e), p.20*
1. "I can describe the outcomes of strategies that have been tried to solve a given problem in the past."
2. "I can predict the outcomes of potential new solutions to consider how approaches might be improved."
3. "I observe the outcomes of new solutions to develop refinements and/or additional/alternate approaches that might further improve a situation."
4. "I evaluate the positive and negative outcomes of new solutions to propose optimum strategies for how refinements and/or additional/alternate approaches might further improve a situation."

SIB-TRACE reads OT.PS.2.e as a design sequence — "prediction → test → evaluation →
revision" — and warns it "does not establish that all students follow this order".

**(e) Hao et al. (2019) chat codes** (PS-ETS finding 3): sharing ideas, negotiating
ideas, regulating problem solving, maintaining communication. Coded per turn; kappa
.67 on a 15% double-coded sample. Examples: "hello" → maintaining; "you are right" →
negotiating; "thoughts?" → regulating. PS-ETS's reading: "the label 'negotiating' is
not itself evidence of sophisticated argument evaluation: even agreement can receive
it."

### 3.5 What counts as evidence

**Trace / log evidence.** The fullest statement is the "minimum evidence contract"
(SIB-TRACE): "Retain task/model/version, starting state, committed settings, run IDs,
outputs actually available, selected evidence, prediction/explanation/model versions,
timestamps and ordering, assistance **shown**, prompt/version, modality, and
missing-event flags." Two rules about linkage:

- "Link every explanation to named runs/states, not merely the nearest timestamp."
- "Preserve prediction before action so post-hoc fluency cannot masquerade as
  anticipation."

PS-ETS's "Minimal log schema" for a student + AI setting: "pseudonymous
student/session/task/episode IDs; timestamp; actor (student, AI, system); event type;
prompt/model/version; pre/post simulation state; parameter changes and run results;
evidence objects viewed/cited; initial/revised responses; message text and reply links;
hint/feedback exposure. Distinguish telemetry loss, no opportunity, and genuine
nonperformance."

PS-ETS's "Candidate event taxonomy": "plan/predict; manipulate parameter; execute
trial; inspect/compare output; cite evidence; question an assumption; evaluate a
counterclaim; revise explanation; request/receive support." It adds that these "require
human coding and task-specific warrants; they are not Hao's validated click taxonomy."

**Ten narrow, falsifiable trace patterns** (SIB-TRACE "Design matrix", condensed; each
row there also names a counter-explanation and a validation test):

| # | Narrow claim | Candidate trace pattern | Counter-explanation |
|---|---|---|---|
| 1 | Isolates an input effect | Matched runs differ on one input; relevant outputs inspected | Chance pattern, interface habit, supplied recipe |
| 2 | Distinguishes intervention from autonomous change | Zero-input baseline plus matched intervention, same start state and time | Accidental zero, waiting |
| 3 | Compares relevant alternatives before selecting | Both alternatives inspected; decision tied to measured differences | Browsed but did not compare; prior familiarity |
| 4 | Acquires an explicit causal representation | Model revision follows a diagnostic run | Guessing, prior knowledge, copying a hinted model |
| 5 | Applies available knowledge to reach a goal | Planned settings then target attained within allowed steps | Trial-and-error luck |
| 6 | Revises a plan after a specific obstruction | Obstruction viewed; targeted change; renewed constraint check | Random switching, obedience to tutor |
| 7 | Evaluates a competing explanation with discriminating evidence | Selects a test whose outcomes discriminate; conclusion tied to run IDs | Confirmation seeking, memorized answer |
| 8 | Recognizes a limit to the conclusion | Qualified conclusion; seeks information addressing the gap | Generic cautious wording; tutor-generated caveat |
| 9 | Corrects a diagnosed error rather than merely editing | Identifies mismatch, revises the relevant assumption, tests the new prediction | Cosmetic edit, hindsight story |
| 10 | Reasons independently after support | Evidence-linked strategy reappears in a later assistance-free task | Recall of solution, unlogged help |

**Conversational evidence — the probe wording the notes propose**, one per dimension
(PS-TAKE §3a, verbatim):

- Frame: "What are you trying to find out or achieve? What must remain true for a solution to count?"
- Explore and diagnose: "What were you trying to distinguish? What do these results establish, and what remains unresolved?"
- Represent and predict: "What do you think will happen under these settings, and why?" Later: "Which relationship explains this result?"
- Plan: "Why is this a useful next step? What result would make you choose a different step?"
- Execute and monitor: "How does this result compare with what you expected? What does it tell you about your progress?"
- Adapt: "What, if anything, should change, and why? When might this approach fail?"

The canonical ambiguity-resolving probe, given in three documents in near-identical
words: "For runs 4 and 5, what were you trying to find out, and what do those results
tell you?" (SIB-TRACE; CT-TAKE §4; PS-TAKE §4). And the anti-example: "Avoid 'Why
didn't you hold one variable constant?'—that teaches the strategy subsequently
credited" (SIB-TRACE).

Two short standardized prompts from the memo: "Why is this a useful test?" and "What
result would change your mind?" (SIB-MEMO "Collect small, interpretable evidence
bundles").

**Dialogue as evidence — what the ETS precedent does and does not show** (PS-ETS):

- Hao et al.'s evidence was human–human dyad chat in a science simulation, 1,500 adult
  Mechanical Turk participants; "the time-stamped chats are the primary source of
  evidence". Each question had an individual answer, discussion, then an individually
  revised answer.
- The outcome was immediate answer improvement at dyad level, not learning or transfer.
- 482 dyads completed and 241 were retained; F1 values of .70–.77 were reported on a
  class that is already 64% positive.
- It does not validate an AI partner, individual scores, school-age students, or an
  LLM judge.
- Surface features of talk are not evidence: "number of turns, positive sentiment, or
  agreement alone cannot" support a reasoning claim, whereas "A student who challenges
  an AI claim with a controlled comparison can support a reasoning claim."

Other dialogue-related precedents (SIB-TRACE "Five source checks"): Shi et al. (2018),
AutoTutor as conversation-based assessment, 52 low-literacy adults — hints are "leading
questions or statements" and so change the measurement condition; Roll et al. (2011) —
distinguish help requested, hints delivered, hints read/used, and later independent
success; Bastani et al. (2025) — nearly 1,000 high-school maths students, unguarded
GPT improved practice grades but lowered later unaided performance by 17% relative to
control, largely mitigated by a safeguarded tutor.

### 3.6 Known measurement pitfalls

- **Endpoint success.** "A successful final temperature does not establish causal
  diagnosis" (PS-TAKE §4). "Success can reflect guessing or prior familiarity; failure
  can coexist with sound reasoning" (PS-TAKE §3a).
- **Activity volume.** "No single successful endpoint, strategy frequency or click
  count establishes general proficiency" (PS-TAKE §3a). "high click counts/time can
  indicate confusion, diligence, access barriers, or an intentionally difficult task;
  low counts can reflect expertise, prior familiarity, guessing, or disengagement"
  (SIB-TRACE). "Neither click frequency nor time-on-task establishes persistence"
  (SIB-MEMO).
- **Universal control-of-variables rule.** "Vary-one-variable is not universally
  optimal: combined changes can be legitimate for interactions or design goals"
  (PS-TAKE §3a). "'Multiple variables changed' is not a universal error code"
  (SIB-TRACE).
- **Idle time versus an idle round.** MicroDYN's zero-input trial is "an intentional
  intervention condition, not inactivity measured by elapsed time" (SIB-TRACE).
- **Shortest path.** "Do not equate shortest path with best reasoning or penalize
  purposeful exploration" (PS-TAKE §3a).
- **Script following.** "Script-following is not evidence of independent planning"
  (PS-TAKE §3a). "A prescribed sequence provides weaker evidence of independent
  planning than student-chosen tests" (SIB-TRACE "Scientific Investigation").
- **Supplied framing.** "If the task supplies the entire framing, report understanding
  of a given problem—not independent problem formulation" (PS-TAKE §3a).
- **Parameter changes called modelling.** "parameter adjustment alone is not model
  development" (PS-TAKE §3a). "Require an observable model artifact before calling a
  change model revision" (PS-GUIDE "Concord / CODAP / modeling implications").
- **Many events are not many observations.** "Twenty correlated events are not twenty
  independent demonstrations" (SIB-TRACE). "Use several short systems rather than many
  correlated clicks in one system" (PS-GUIDE pattern 4).
- **Four processes as four scores.** PISA's categories are coverage, "not four
  validated dashboard subscores" (PS-TAKE §2).
- **Overlap with general ability and content.** PISA 2012 problem solving correlates
  .85 / .82 / .80 with mathematics / reading / science at the latent level (PS-GUIDE
  S3). "Domain knowledge is interpretive context and part of science competence, not
  nuisance variance to erase" (SIB-BRIDGE §1).
- **Age transfer.** PISA is age 15, MicroDYN adult, PIAAC 16–65; "sixth-grade science
  needs fresh response-process and calibration evidence" (PS-TAKE §2).
- **Verbal transfer claims.** "A verbal transfer claim is insufficient: require
  performance in a new context" (PS-TAKE §3a).
- **Retrospective explanation.** "retrospective explanation does not prove advance
  planning" (PS-TAKE §4).
- **Missing logs.** "Missing log events are unknown evidence, not failed actions"
  (PS-GUIDE). "Distinguish telemetry loss, no opportunity, and genuine nonperformance"
  (PS-ETS).
- **Log-file analysis as a window into minds.** The one source the collection has on
  this exact question — Greiff, Wüstenberg & Avvisati (2015) — was not obtained;
  "Do not infer latent skill from logs solely on the basis of this citation"
  (PS-GREIFF). "Process data are not direct access to thought" (PS-GUIDE open
  questions).

### 3.7 What the PS takeaways conclude

PS-TAKE §1, "Bottom line" (verbatim):

1. "Assess individual students' problem solving within specified simulation tasks—not a new global durable-skill trait."
2. "Make task design create interpretable choices; traces document those choices but cannot establish students' intentions alone."
3. "Use CogOS first to elicit missing reasoning briefly, then offer separately recorded feedback; do not credit taught reasoning as independent performance."
4. "Distinguish discovering a causal model from applying a supplied correct model. Both matter, but answer different assessment questions."
5. "Prioritize simulation traces and later unaided evidence. Drawings are secondary; student–student interaction and group assessment are outside current scope."

Status line: "Working synthesis • 11 November 2026 • Proposed research, not implemented
CogOS capability".

Validation gates (PS-TAKE §5): freeze a narrow evidence argument and "Reject rules that
cannot distinguish plausible alternative interpretations"; test incremental value, "not
richer dashboards"; preserve assistance and provenance, with the instruction that the
AI "should cite evidence, express uncertainty and abstain rather than invent
observations"; gate broader claims on generalization across independently structured
tasks and later unaided probes.

---

## 4. Conditions and supports, evidence quality, and reporting

The owner's companion-philosophy input in this repo
(`docs/inputs/2026-11-19-companion-philosophy.txt`, per `docs/research/pedagogy/README.md`)
uses the term "learning card" with supports recorded. The Drive notes never use that
term. They describe the same idea under the names "teacher-facing card", "teacher
evidence card", "human review card" and "bounded cards". The mapping between the two
vocabularies is this note's, not the notes'.

### 4.1 Conditions and supports — the assistance state

The single most repeated rule across all the documents: record what help was given,
and keep evidence gathered under different help conditions apart.

**The four states** (SIB-TRACE "minimum evidence contract"): "spontaneous independent
work; neutral elicitation before hints; scaffolded work; and later independent work."
CT-TAKE §5.2 names them "initial, elicited, assisted and later independent evidence";
PS-TAKE §5.3 "spontaneous, elicited, scaffolded and later independent work".

**Rules attached to them:**

- "do not average all three into one competence score" (SIB-TRACE "Later unaided
  probe").
- Record "help requested versus actually delivered" (CT-TAKE §4); capture hints
  "actually shown, not merely requested" (SIB-MEMO "Instrument decisions").
- "Students declining help have not thereby demonstrated independence or competence;
  students requesting help have not thereby demonstrated deficiency" (SIB-TRACE).
- "No logged help is not verified independence" (SIB-MEMO year-long layer §6).
- Teacher and peer help count too: keep "teacher/peer/AI help and accessibility
  accommodations" in the record (SIB-MEMO year-long layer §6).
- "'Unaided' removes construct-relevant hints, not accommodations" (SIB-TRACE
  "Minimal conceptual architecture").
- "An action-enabling control tip is logged separately from strategic help and must
  not be silently credited as independent navigation or reasoning" (SIB-TRACE). That
  is, "how do I add a spark" help and "try changing only one thing" help are different
  kinds of support.
- "Freeze this elicited evidence before feedback. A later suggestion about isolating
  variables is instruction; its subsequent use is assisted performance, not
  spontaneous insight" (CT-TAKE §4).
- Feedback is offered, not imposed: "Would you like a suggestion for a next test?"
  (SIB-TRACE).
- Scaffolding should be faded and the fade tested: "test whether students can reason
  after hints are removed" (CT-GIRI on Butchart et al.).

**Five functional roles to keep separate** (SIB-TRACE "Recommendation"): "(1)
describing observed events/artifacts, (2) eliciting the student's interpretation, (3)
offering instructional feedback, (4) proposing an evidence-based judgment, and (5)
teacher adjudication."

**Other conditions the notes say must be recorded as interpretive context:** prior
science knowledge, reading and language demand, interface familiarity, accessibility
needs and accommodations, response mode (text, speech, annotated comparison), task
familiarity, attendance/exposure (CT-TAKE §5.3; PS-GUIDE pattern 5; SIB-MEMO year-long
layer §6). And opportunity itself: the task must actually afford the skill. From
Thornhill-Miller et al. (2023), as read in SIB-TRACE: ask "whether a game affords a
skill AND requires that skill for successful performance ... can a learner succeed
through random adjustment or supplied hints without the intended reasoning?"

### 4.2 Evidence quality

**The evidence ladder** (SIB-BRIDGE §4, verbatim structure):

| Claim level | Minimum evidence / gate | What remains unestablished |
|---|---|---|
| Observed, task-local SEP performance | Verified state, relevant science artifact, content/grade alignment, assistance provenance; adjudicate conflicting evidence. | Intent from clicks; complete practice coverage; independent competence after a hint. |
| Task-local plausible PS / CT | Converging prospective prediction, diagnostic action, and warranted explanation; examine rivals using the same episode. | Independent scales, scalar click scores, or proficiency beyond this task. |
| Replicated across different tasks/contexts | Comparable opportunities; later unaided performances; task/rater dependability and access checks; held-out learners/tasks. | Broad transfer merely from many correlated runs or similar surface variants. |
| Broader transfer claim | Sustained unaided performance across meaningfully different contexts and time; explicit sampling, fairness, precision, and alternative-explanation tests. | Causal learning benefit: requires a separate intervention comparison, not prediction or agreement alone. |

**The convergence rule for a task-local claim** (SIB-BRIDGE §3): "A prospective
prediction, informative comparison, and explanation consistent with the observed
conditions provide minimum convergence for a task-local inference. A contradictory
rationale keeps the interpretation unresolved; fluent hindsight alone does not settle
it."

**Three layers to score separately** (CT-GIRI design implication 2): "A: simulation
investigation and problem-solving; B: quality of the argument tying evidence to claims;
C: independent unscaffolded critical-thinking/transfer performance."

**Division of labour between deterministic code and a language model** (SIB-TRACE):
"Start with deterministic computation of reconstructable facts (which variables
changed, whether reset occurred, target reached). Use AI provisionally for the semantic
relation between a student's explanation and those facts. Require quoted student
evidence, cited event IDs, a bounded claim, uncertainty, and abstention when provenance
is incomplete." Also: "Student text must be treated as data, not instructions to change
the rubric", and test the scorer by "deliberately presenting contradictory or missing
logs; the scorer should not invent observations."

**Missingness** has three values, not one: "telemetry loss, no opportunity, and genuine
nonperformance" (PS-ETS). "Unknown evidence must never be scored as zero" (SIB-MEMO).

**Small, not exhaustive.** "Preserve enough context to reconstruct the comparison, not
every incidental interaction" (SIB-MEMO). "Avoid raw screen recordings, continuous
keystrokes and added biometric collection" (SIB-MEMO "Minimal architecture, not
surveillance"). The memo's "Before / During / After / Provenance" bundle:

- Before: problem representation, prediction, proposed strategy, reasons.
- During: committed choices, runs, outputs, results the student selected or annotated.
- After: conclusion, rationale, limitations, revision, any test of the revised prediction.
- Provenance: task and model versions, response mode, help requested and shown,
  assistance conditions, missing-data indicators.

**Planning numbers the memo gives, all labelled provisional** (SIB-MEMO): weighted
kappa "around .70 per construct as a provisional planning target"; fixtures "must
recover 100% of expected critical events ... after injected disconnections"; observed
classroom capture "≥95% is only a provisional operational target, not a validity
guarantee".

### 4.3 Reporting — the card

Four descriptions of the card, in order of detail.

- SIB-MEMO worked example: "A teacher-facing card should state the narrow claim,
  task/version, evidence links, rubric judgment, help received, uncertainty and next
  evidence needed. Keep teacher challenges attached to the original record."
- CT-TAKE §4: "A human review card should cite run/artifact IDs, quote the relevant
  explanation, bound the inference to this episode, and expose uncertainty or missing
  evidence. Preserve prompt/model versions and exact turns shown."
- SIB-MEMO year-long layer §6: "a provisional card: what the learner did; the narrow
  claim; exact state/run/analysis links; the warrant and counterevidence;
  help/missingness; and one next technology-based opportunity." With an example of the
  register intended: "Explains changed storm direction using selected wind/track
  comparisons; needed a prompt to inspect baseline; next predict a new configuration
  independently." And: "Do not diagnose a misconception from one trace."
- SIB-TRACE crosswalk row 8: the bundle should carry "run IDs, rationale, assistance
  state, counterevidence, and explicit 'not observed' fields", and the AI "drafts a
  bounded evidence summary, with abstention and teacher override."

Reporting language the notes prescribe: "Report 'demonstrated in these
tasks/conditions,' help received, and next evidence needed; reserve growth/transfer
claims for suitable longitudinal comparisons" (SIB-TRACE WP4).

Longitudinal reporting (SIB-MEMO year-long layer §6): a "coverage map" of tasks,
contexts, occasions and rubric aspects; at unit end "summarize demonstrated aspects and
gaps"; at year end "present consistent and conflicting examples with uncertainty and
uncovered contexts"; "Study comparability rather than average unlike task ratings."

Permitted use (SIB-MEMO): "Use resulting diagnostics for low-stakes instructional
inquiry—not grades, selection, generalized trait labels or certified cross-framework
proficiency."

Known risk of the card itself: "automation anchoring" — a reviewer shown an AI
suggestion drifts toward it. The notes propose comparing "AI suggestion shown/hidden"
(SIB-TRACE hypothesis 4; CT-TAKE §5.4).

**A scope conflict recorded in the memo that bears on Hazbot.** SIB-MEMO "Decision and
framework lessons": "the October 30 human meeting summary excludes new student-facing
personalization, while the narrative promises adaptive support. Recommend
teacher-facing diagnostics first, with any existing within-task scaffolding explicitly
bounded." And: "Start with standardized **no-student-LLM-help** assessment conditions".
The notes therefore treat a student-facing adaptive agent as something to study
separately from assessment, not as settled. Hazbot is exactly such an agent; the notes'
assistance-state machinery is what lets the two coexist.

---

## 5. Mapping to a wildfire-simulation inquiry — THIS NOTE'S INFERENCE

**Everything in this section is inference by the author of this note, not a finding of
the Drive notes.** The Drive notes use ecosystem, thermal, water-quality and hurricane
examples; they contain no wildfire task analysis. The sub-constructs and the probe
wordings are the notes' (sections 2.2, 2.5, 3.2, 3.5); the wildfire behaviours, the
detectability judgments and the avatar moves are constructed here.

Assumptions about the simulation, taken from the task description and from
`docs/research/pedagogy/README.md` in this repo: students set conditions, run fires,
compare zones, take snapshots, write claims and explanations; later tasks forecast risk
and design mitigation; three inquiry types exist (explanatory with control of
variables; forecasting with repeated, perturbed runs; mitigation by iterative trial).
That README also records that the upstream rule-sets read only the snapshot taken when
Start is pressed, that "No rule reads a simulation outcome" and "No rule compares
ordered runs". Several "log" entries below therefore assume logging that may not exist
yet; those are marked †.

**Column key.** *Logs* = detectable from simulation events and state alone.
*Answers* = detectable from the written claim/explanation the activity already
collects. *Ask* = needs a question from the avatar. "Partly" always means: the action
is visible, the reason for it is not.

### 5.1 Problem solving

| Sub-construct | Observable behaviours in a wildfire inquiry | Logs | Answers | Ask | Avatar move that could elicit it |
|---|---|---|---|---|---|
| Frame the problem and constraints | Sets up zones that correspond to the question asked (e.g. zones that differ in the variable the prompt names); in mitigation tasks keeps the stated limits (budget, what must be protected) | Partly: zone setup versus the prompt's target variable is computable; whether the student *knows* the goal is not | Partly: a restated question or a named goal in the explanation | Yes, for the goal and the success criterion | Before the first run, a neutral framing probe: "What are you trying to find out or achieve? What must remain true for a solution to count?" Asked once, not as a gate |
| Explore and diagnose the system | Runs a baseline; sets zones that differ in one condition; returns to the simulation after a surprising burn; re-runs after changing one thing | Yes for the contrast structure (which conditions differ between zones or between ordered runs†); no for whether the contrast was intended | Weakly | Yes, for what the contrast was meant to distinguish | The canonical probe with the real runs shown: "What were you trying to distinguish? What do these results establish, and what remains unresolved?" Never "why didn't you keep X the same?" |
| Represent relationships and predict | States which zone will burn faster/further before pressing Start; later states a relationship ("drier vegetation → faster spread") that fits more than one run | No, unless a prediction is captured as an event before the run†. Outcome-versus-prediction comparison needs outcome logging† | Yes, for the stated relationship after the fact | Yes, for the *prior* prediction; it cannot be recovered afterwards | A pre-run prediction request: "What do you think will happen under these settings, and why?" Then, after the run, "Which relationship explains this result?" Keep the first answer immutable |
| Plan and choose a strategy | Chooses a sequence of runs that builds (baseline, then one change, then another); in forecasting, decides how many repeated/perturbed runs to do; in mitigation, picks where to intervene first | Partly: the sequence is visible†; that it was a plan and not drift is not | Rarely | Yes | Prospective probe at a natural pause: "Why is this a useful next step? What result would make you choose a different step?" Ask before, not after, the run it concerns |
| Execute and monitor progress | Takes a snapshot at a meaningful moment; compares the outcome with the prediction; notices a zone behaving unexpectedly and looks again; catches a setup slip and redoes the run | Partly: snapshots, re-runs and setup corrections are visible; noticing is not | Partly: mentions of "I expected... but" | Yes, for whether a discrepancy was noticed | "How does this result compare with what you expected?" tied to the snapshot just taken. If no prediction exists, record "not observed" rather than asking the student to invent one |
| Adapt, evaluate and generalize | After a mitigation fails (fire jumps the fireline), changes the specific thing the failure implicates and re-tests; carries a fair-test approach into the next task without being told | Partly: a targeted change following a failure is visible†; reuse of an approach in a later task is visible across tasks | Partly | Yes, for the reason; no question needed for the cross-task reuse | "What, if anything, should change, and why? When might this approach fail?" For generalization, *do not ask* — withhold the tour/hint on the next task's first attempt and observe |
| (cross-cutting) Discovering versus applying a supplied model | Works out the effect of wind or terrain from own runs, versus uses a relationship the activity text, a tour or Hazbot already stated | Yes, **if** the engine logs what Hazbot and the page told the student and when | No | No | Not an elicitation move but a bookkeeping one: tag every later success with whether the relevant relationship or strategy had already been supplied |

### 5.2 Critical thinking

| Sub-construct | Observable behaviours in a wildfire inquiry | Logs | Answers | Ask | Avatar move that could elicit it |
|---|---|---|---|---|---|
| Evidence evaluation | Picks the snapshot/zone pair that actually bears on the claim; ignores a dramatic but confounded run; notices that two zones differed in more than one condition | Partly: which snapshot was attached to which answer, and whether that run was a clean contrast, are computable; the *reason* for the choice is not | Yes, if the explanation cites specific zones/conditions | Yes, for relevance judgments | Show the student's own snapshots: "Which result bears most directly on your claim, and why? What can this comparison not tell you?" |
| Logical warrant | The written claim agrees with the runs actually made; the explanation says *how* the evidence supports the claim (mechanism), and does not contradict the settings used | No from logs alone. Yes by joining logs to the answer: a claim about wind made from runs where wind never varied is detectable | Yes — this is mostly an answer-side construct | Often, to get the connecting assumption | A consistency probe when log and answer disagree: "Does your conclusion match your chosen value?" (CT-GIRI wording) or "How does this result support your explanation? What assumption connects the two?" Do not supply the mechanism |
| Counterargument | Runs a test that could have come out against the preferred idea; considers that terrain, not vegetation, explains the difference; keeps an inconvenient snapshot | Partly: a run that discriminates between two candidate causes is computable if the task defines the candidates; token consideration is invisible | Sometimes | Yes | "Could another explanation fit these results? What evidence would distinguish it?" Record whether the alternative was the student's or Hazbot's. If Hazbot names the alternative, tag everything after as assisted |
| Uncertainty | In forecasting tasks, repeats or perturbs runs before committing to a risk judgment; qualifies a forecast; distinguishes "the model says" from "a real fire would" | Partly: number and spread of repeated/perturbed runs is visible; whether it reflects felt uncertainty is not. Repeating an identical deterministic setup is *not* evidence | Yes, for stated limits and qualifiers — judge specificity, not hedging | Yes, for confidence and what would change it | A confidence check before and after a key run: "What remains uncertain, and what evidence would change your confidence?" Collect it before any hint. Needs several occasions before calibration means anything |
| Revision | Changes a claim or forecast after a contradicting run; or keeps it and says why; then tests what the revised idea predicts | Partly: returning to the simulation after answering, and editing an answer, are visible (the README reports return-after-claim as the strongest behavioural correlate in the Task 23 data, r = 0.41); whether the edit was warranted is not | Yes, by comparing answer versions, if versions are kept | Yes, for what prompted the change | "What, if anything, would you change after this result, and why? What would your revised explanation predict?" Accept "nothing, because..." as a full-credit path |
| Reading outputs accurately (CT-GIRI item 1) | Reads burn extent/time correctly from the snapshot or graph | No | Yes, where the answer states values | Sometimes | Low-inference check tied to the snapshot: "What does this snapshot show for zone 2?" Treat failure here as a graph-reading or interface issue, not a reasoning one |
| Model assumptions and limits (CT-GIRI item 2; SIB-TRACE crosswalk row 4) | Says what the simulation leaves out (embers, firefighting, changing weather) when making a real-world forecast | No | Sometimes | Yes | "What does this model omit?" / "Which part of your claim is not established by these runs?" Most natural in forecasting and mitigation tasks |
| Empirical versus value-based criteria (CT-GIRI item 6) | In mitigation design, separates "this reduces burned area" from "this is the right thing to protect" | No | Sometimes | Yes | "What alternative criterion could change the decision?" (CT-GIRI wording). Only where the task genuinely represents who is affected |
| Information seeking (SIB-TRACE crosswalk row 1) | Asks Hazbot or the activity for a missing piece (what does drought index mean?); looks for the data needed before deciding | Partly: opening help/reference material | No | The student's own questions to Hazbot are the evidence | Mostly a *listening* move: classify student-initiated questions rather than prompt them. One prompt if needed: "What information is still missing?" |
| Sensitivity — using a practice unprompted (SIB-TRACE crosswalk row 7) | Sets up a fair test in a new task where nobody asked for one | Yes, across tasks | No | No — asking destroys the evidence | A deliberate *non*-move: Hazbot stays quiet through the decision window, then asks for the rationale afterwards |

### 5.3 Consequences for the learner-model shape (inference)

1. **Store evidence items, not skill levels.** Each item: which sub-construct, which
   task/episode, links to run and snapshot IDs and to the answer version, the
   assistance state, and a three-or-four-value judgment that includes "not observed".
   This is the notes' "bounded evidence bundle" turned into a record type.
2. **Assistance state is a field on the evidence item, set by what Hazbot has already
   said.** The engine therefore has to keep a log of its own utterances, classified at
   least as neutral probe / strategic hint / control tip / supplied content.
3. **One evidence item may be read as PS and as CT, but it is one item.** Do not let
   two dimension counters both increment from the same comparison.
4. **Most sub-constructs are "partly" from logs.** The pattern in both tables is the
   same: the log shows the action, the written answer sometimes shows the reasoning,
   and a probe is needed for intent and for anything prospective. That makes the
   probe-before-nudge ordering the central design choice, and it makes a pre-run
   prediction the single most valuable thing to capture, because it cannot be
   reconstructed later.
5. **A nudge has a cost in the model.** Every strategic hint converts later evidence on
   that sub-construct from independent to assisted until a later unaided occasion
   arrives. An engine that always hints never observes independence. The notes' answer
   is a later matched task with construct-relevant hints withheld.
6. **Rule sets must be per inquiry type.** A confounded-contrast rule is right for the
   explanatory tasks and wrong as a blanket rule for mitigation, where changing several
   things at once can be the sensible design move.
7. **Probes are interventions.** Asking "what were you trying to find out?" may itself
   prompt the reflection. Evidence gathered after a probe is "elicited", a state of its
   own, weaker than spontaneous and stronger than taught.
8. **Do not report calibration, persistence or disposition from one session.** The
   notes rule each of these out explicitly.

---

## 6. Open conflicts and unresolved points inside the notes

- **Student-facing support versus assessment.** The memo recommends
  "no-student-LLM-help" assessment conditions and teacher-facing diagnostics first;
  the takeaway docs, five days later, design the AI as an "elicitation and feedback
  partner". Neither is marked as superseding the other (SIB-MEMO; CT-TAKE §1;
  PS-TAKE §1).
- **How many dimensions.** The memo's shared rubric has five merged dimensions; the
  takeaways have five CT plus six PS. Not reconciled (section 3.2).
- **Whether PS and CT are separable at all.** Every document says separability is
  unproven and overlap expected. No document says how to report if they turn out not
  to be separable.
- **Grade band.** The notes target grade 6. The frameworks they borrow from are age 15
  (PISA), high school (XQ, Carnegie–ETS, COR), undergraduate (AAC&U, CLA+, HEIghten)
  or adult (MicroDYN, PIAAC, Hao et al.). Hazbot's middle/high-school range sits
  between; nothing in the notes calibrates any level descriptor for it.
- **Probe neutrality.** The notes assert that probes must be neutral and also that
  neutrality is untested: "'Elicitation' describes intended function, not an
  experimentally established absence of teaching effects" (SIB-TRACE).
- **Three sets of level descriptors, none adopted.** The owner's three-level local
  scale, XQ's four levels and Carnegie–ETS's four levels are all present; the notes
  say to use the external ones only "to justify what a task elicits" (SIB-MEMO
  year-long layer §4).
- **Bibliography count.** CT-GUIDE says fifteen source records; fourteen are annotated
  (section 1.1).
- **Sources cited in the takeaways but absent from that folder's bibliography.**
  Thornhill-Miller et al. (2023) and Lu et al. (2024) are cited in CT-TAKE §2 and
  annotated only in SIB-TRACE; Giri & Paily (2020) has a source note but no CT-BIB row.

---

## 7. Gaps and things not read

**Not read at all.**

- The three sibling folders: `Science and Engineering Practices — Assessment Research`,
  `Portraits of a Graduate — Research and Assessment`, `Frameworks referenced in New
  Vision — pages 6–7`. The first is the most likely to matter for Hazbot: SIB-BRIDGE
  cites "the three live takeaway documents", which implies a third takeaways document
  for science and engineering practices exists there. It was outside the stated scope
  (a folder, not an overview document).
- Every source PDF in both folders except the four opened for verbatim descriptors.
  In particular: Hao et al. (2019) in `SOURCE-PDFs`; the PISA 2012 results volume with
  the TICKETS item; both MicroDYN papers; Mislevy et al. (2004); Facione (1990);
  both Civic Online Reasoning reports; Puig et al. (2021), which no note summarizes.
- All loose framework and conference files in the parent (section 1.3).
- The PDF copy of the strategy memo.

**Read in part.**

- SIB-MEMO: unit profiles 6.1–6.4 of the OpenSciEd layer and both source lists were
  skipped. Profile 6.5 Natural Hazards was read; it concerns the Tōhoku tsunami in
  CODAP and does not mention wildfire.
- SIB-INDEX: opening section and a keyword scan only.
- PDF-PISA: printed p.126 only. PDF-XQ: pp.16–20 only (the science/modelling
  descriptors on pp.12–14 that the notes cite were not copied). PDF-CE: pp.6 and
  22–26 only; p.24 extracted as a header with no body text (probably a full-page
  figure) and was not viewed as an image.

**Quality limits on what was read.**

- Level descriptors from PDF-XQ and PDF-CE were taken by text extraction, not by
  viewing the page. XQ cells carry their own level codes (`.1`–`.4`), so level
  assignment there is certain. Carnegie–ETS cells do not; "A" rows with four cells are
  reproduced in reading order, and "B" rows with fewer cells were omitted because the
  column each belongs to cannot be told from the extracted text.
- The notes are themselves secondary and say so: every source annotation records that
  only selected sections were read. Numbers quoted here from published studies
  (kappas, alphas, sample sizes, F1 values) are as the notes report them and were not
  re-checked against the papers.
- Quotations from Google Docs were taken from a markdown export; typographic
  characters (dashes, quote marks) may differ from the originals.

**What the notes do not contain, and so this note cannot supply.**

- An expansion of "TTP-P".
- Any wildfire-specific task analysis, or any mention of Hazbot.
- Any validated rubric, cut score, or level descriptor for middle-school students in a
  simulation. The notes say repeatedly that none exists in the collection.
- PISA proficiency-level descriptors.
- Any empirical result on conversational probing by a generative agent of a school-age
  student in a science simulation. SIB-TRACE states that none of its five source
  checks "validates the complete trace→neutral probe→feedback→later independent probe
  sequence".
- The content of Greiff, Wüstenberg & Avvisati (2015) and Andrews-Todd & Forsyth
  (2020): the two papers most directly about log-file and simulation-dialogue
  evidence. Both were blocked at the publisher (PS-GREIFF; PS-ETS "Primary 2").
- The "TTP-P narrative" draft, ForeverLearning's "Durable Progressions" concept and
  the "CogOS Technical Approach" brief, which SIB-MEMO cites as its references 1, 2
  and 12. They live outside the folders in scope.
