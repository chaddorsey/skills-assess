# ISLAND / Hazbot — data and derivations behind the Wildfire feedback rules

**What this is.** A catalog of the theory, student model, evidence and reasoning that the Concord Consortium ISLAND researchers (chiefly Hee-Sun Lee, "HSL", and Sam Gweon) used to get from Wildfire-module student log data to each Hazbot nudge — with emphasis on what was intended but did not reach shipped code.

**Provenance.** Compiled 2026-11-20 from the local mirror `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis` (mirror made 2026-10-27). Nothing here was fetched from the network. Source files are cited by short name; unless stated otherwise they live in `sources/text/` of the mirror, and `L123` means line 123 of that text file. Short names used throughout:

| Short name | File in `sources/text/` |
|---|---|
| `Guiding_engagement` | `gdrive__Hazbot_as_guiding_engagement.txt` (HSL; living doc, Sept–Dec 2025 synthesis, last edit 2026-06-04) |
| `Wildfire_tasks` | `gdrive__Wildfire_tasks_Hazbot_.txt` (HSL; per-task analysis, last edit 2026-08-06) |
| `Dev_List` | `gdrive__ISLAND_FY_26_Dev_List.txt` (2025-12-22) |
| `figures2026` | `gdrive__figures2026.txt` |
| `Translating` | `gdrive__Translating_Data_Insights_into_Feedbacks.txt` (Sam Gweon; Mar–Sep 2026) |
| `Feedback_Tables` | `gdrive__Wildfire_Hazbot_Feedback_Tables.txt` (+ raw CSV in `sources/gdrive/`) |
| `rule-sets_NN.ts` | `repo-src__wildfire-model__src_hazbot_rule-sets_NN.ts.txt` |
| `specs_WM-NN` | `repo-doc__wildfire-model__specs_WM-NN-*.md.txt` |
| `slack__DATE` | `slack__DATE-*.txt` (#drk12-island thread) |

**How this file was assembled, and how far to trust it.** Sections 1, 2.0–2.2 (Tasks 23 and 24) and 6 were written from a direct read of `Guiding_engagement` (all 1,044 lines), `Wildfire_tasks` L1–1760, `Dev_List`, and three short Slack threads. Sections 2.3 onward, 2B, 3, 4 and 5 were extracted by four parallel reader passes over the remaining sources and concatenated here; their line citations were produced by those passes and were **not** individually re-verified against the sources afterwards. Treat any number you intend to build on as "check the cited line first". Student names, usernames and IDs are deliberately excluded; all figures are aggregates.

**Mirror limits that affect this catalog.**
- Only the overview tab of the "Wildfire Hazbot Feedback Tables" sheet was mirrored as CSV (13.5 KB). The per-task tabs are known here through the TypeScript rule-sets mechanically extracted from them and the validation playbooks, not through the sheet itself.
- Google Doc tabs are flattened into one text file, so "the student model tab" of a task appears inline.
- Images (figures, histograms, the Hazbot blueprint diagram) are not readable; only their captions and the text of `figures2026` survive.

**Contents**
1. Theoretical frame
2. Per-task derivations (2.0 cross-task summary; 2.1 Task 23; 2.2 Task 24; then 25, 32, 33, 34, 35, 41/42, 44/45, 46/47, 54/55), followed by 2B: the Feedback Tables as authored and shipped
3. Empirical findings about students
4. Design decisions, open disagreements, requests not yet built
5. To-fetch list
6. One-page synthesis: what a learner model for this module must track

---

## 1. Theoretical frame

### 1.1 The claim: pedagogical AI built on three explicit models, not a chatbot

> "Through the design and testing of Hazbot, we will advance a view of automated feedback systems grounded in theoretically informed, data-driven pedagogical artificial intelligence rather than in the generalized capabilities of a generative-AI chatbot. We argue that effective automated feedback for simulation-based inquiry depends on explicit models of inquiry, students, and scaffolding, and on the careful integration of these models within a curriculum module interface (Activity Player)…" — `Guiding_engagement` L7 (repeated at `Wildfire_tasks` L229)

The blueprint figure (text recovered from `figures2026` L1–24) reads: **Input** (simulation use log, evidence image, argument text) → **learning analytics or AI-enabled diagnosis** → **real-time, adaptive, customized feedback** → **Output** (multi-modal feedback). The inquiry model "determines" what counts as input and "theorizes" the diagnosis; the student model "influences" and the scaffolding model "determines/elaborates" the feedback; all three feed "Hazbot User Interface Design", which in turn sits on "Logging" and "Rule set + Analysis core engine + Overlay library" producing a "Coordinated response". A second figure ("Hazbot feedback flow") shows three stages — Using Simulation → Analyzing & Interpreting data → Constructing an argument (claim + justification) — with three feedback kinds: **Simulation feedback** (via "Check simulation work": "overall task time frequency / variable coverage and control / inquiry-specific strategies"), **Evidence feedback**, and **Argument feedback**. Only the first was built.

> "Importantly, what counts as relevant input is neither neutral nor exhaustive. Instead, it is determined by the inquiry model…" — `Guiding_engagement` L14

### 1.2 Inquiry model

> "It characterizes simulation-based inquiry as an iterative, non-linear process of activities such as setting up simulations, observing emergent phenomena, collecting and comparing evidence, interpreting patterns, and constructing evidence-based claims and explanations… We design automated feedback to support students' engagement in this authentic, hazard-specific simulation-based inquiry, rather than promoting superficial task completion." — `Guiding_engagement` L22

Hazard inquiry is situated in a hazard–risk concept map (phenomena → natural hazards → negative impacts, mediated by likelihood; mitigation reshapes the hazard–impact link; `Guiding_engagement` L24) and in NGSS MS-ESS3-2 and HS-ESS3-6 (L29).

**Three inquiry types** (`Guiding_engagement` L33–45, Table 1; repeated `Wildfire_tasks` L319–329):

| | Explanatory | Forecasting | Mitigation |
|---|---|---|---|
| Purpose | "Explain how hazards form and progress by identifying causal relationships" | "Forecast hazard risk for a specific location and time under varying conditions" | "Reduce hazard risk by designing and testing mitigation strategies" |
| Simulation goal | "Control variables to isolate causal mechanisms" | "Explore uncertainty through variability across runs and outcome distributions" | "Identify effective or optimal mitigation strategies under constraints" |
| Simulation use | "Systematically vary one environmental factor at a time… while holding others constant" | "Run repeated trials with perturbations in inputs (e.g., wind direction, ignition point) to generate multiple plausible scenarios" | "Use the simulation as a design space to test interventions through iterative trial-and-error" |
| Wildfire tasks (marked "Check TBD") | 23, 24, 25, 32, 33 | 34, 35, 43, 47 (town-risk part) | 45, 47 (firelines/helitacks part), 54 |

Key consequences the researchers draw:
- Mitigation "does not prioritize systematic control of variables… Instead, it emphasizes trial-and-error exploration in search of effective or optimal solutions within given constraints" and should teach "that mitigation rarely eliminates risk entirely but can meaningfully reduce it" (`Guiding_engagement` L60).
- Forecasting treats run-to-run variation "as representations of inherent uncertainty in natural hazard systems" and aims at "risk as a range of possible futures rather than a single forecast" (L56). The forecasting and mitigation examples are still "(Refine and ADD an example)" (L58, L62).
- Tasks 34 and 35 are classified inconsistently: "Explanatory (?)" in the cross-task summary (`Wildfire_tasks` L93) but forecasting in the task-role table (L340–341) and in Table 1. This is an open classification question, not a settled one.
- To-do, never closed in the mirror: "Discuss and refine the inquiry model within the Concord Consortium curriculum design team" and "Once the inquiry type is determined for each task, revise the tasks to align more closely with the inquiry model" (`Guiding_engagement` L64–67).

**Simulation as instrument.** `Wildfire_tasks` L307–317 grounds task design in Baird (2004): an instrument generates the phenomenon, is manipulable, and measures. "Experiencing these foundational aspects enables students to use the Wildfire Explorer productively as a knowledge-generating instrument. However, instrumentality alone is not sufficient. Students must also engage in simulation-based inquiry according to established disciplinary criteria for evidence" (L317). This is why the revised Tasks 23 and 24 were re-scoped to "Sim functionalities" (setup wizard page 1 + graph + zone-to-zone drought control; setup wizard page 2 + snapshot + trial-to-trial wind control) before structured explanatory inquiry starts at Task 25 (task-role table, `Wildfire_tasks` L333–345).

**Three diagnostic questions** the log analysis is meant to separate (`Guiding_engagement` L619–623; restated L915–918):
1. "difficulty using the simulation interface and controls,"
2. "difficulty understanding what the simulation represents about the underlying phenomenon or system, and"
3. "difficulty collecting, coordinating, and interpreting simulation-generated evidence."

These map onto the material / conceptual / epistemological engagements of §1.5. The stated limit: "log data are inherently limited in that they capture students' actions and generated artifacts rather than their underlying thinking, unless students are explicitly prompted to articulate their reasoning. To address this limitation, log data analyses can be complemented by embedding a small number of targeted questions within the activity to elicit students' thinking at key moments" (L625).

### 1.3 Student model

> "The student model is designed to represent an outcome space that captures most—if not all—students' performances and typically categorizes students' engagement in each stage of the inquiry process." — `Guiding_engagement` L73

Inputs named: "simulation use actions, responses to multiple-choice questions, written responses to open-ended questions, images that students capture and annotate, and data tables they create" (L73). Four analytic methods, used in layers (L79–87): expert rules; data analytics; machine learning; LLMs "used selectively and purposefully, primarily in contexts that require interpretation of natural language or synthesis across multiple student-generated artifacts… By constraining the use of ML and LLMs to roles that extend—rather than replace—rule-based and analytic approaches, Hazbot balances interpretability, scalability, and pedagogical validity" (L87).

**Six-layer model of simulation use** (`Guiding_engagement` L89–103, Table 3):

| Layer | What | Explanatory (rep. task 23) | Forecasting (43) | Mitigation (45) |
|---|---|---|---|---|
| LA 1 | Overall task engagement: frequency, time on task, inquiry-stage navigation | same | same | same |
| LA 2 | Parameter-space coverage: range and distribution of values explored | same | same | same |
| LA 3 | Inquiry-specific strategy | Control of variables (COV) | "Correctly set up a forecasting scenario and explore uncertainty by introducing intentional variations across simulation runs" | "Searching for effective or optimized solutions through iterative trial-and-error, refining strategies across successive trials" |
| LA 4 | Advanced temporal modeling | "PS systematicity dynamics within task (Entropy)"; "Knowledge growth across simulation tasks (MC-BKT)" | — | — |
| ML 5 | Pattern classification | decision trees; clustering | clustering / sequence models | clustering / rule induction |
| ML 6 | Advanced pattern modeling | neural / neurosymbolic | neural / probabilistic | neural / hybrid |

Status: Layers 1–3 were computed per task (HSL, `slack__2026-02-03`: "layer 1 (overall task and inquiry navigation statistics), layer 2 (parameter space coverage), and layer 3 (inquiry-specific strategy usage). Sam has done wildfire tasks 23, 24, 25, 32, and 33"). Layers 4–6 exist only as intentions in this doc (to-do list, `Guiding_engagement` L154–163). The shipped Hazbot rule-sets operationalize only a thresholded slice of Layers 2–3 evaluated on one run (see §2B and §4).

The student model also covers three later stages that Hazbot v1 does not touch: evidence artifacts (§2.2 of the source: each Task 23 snapshot "should directly compare wildfire spread under two different drought conditions… drought level should be the only factor that differs", L109), data analysis/interpretation prompts ("TBD: May need to add new prompts", L113–115), and claims/explanations (rubric, §2.1 below).

### 1.4 Scaffolding model

> "Feedback is conceptualized not as correction or evaluation, but as contingent support that sustains productive inquiry. Depending on diagnosed needs, scaffolding may prompt students to revisit a simulation, draw attention to specific features of a representation, encourage additional evidence collection, or support the refinement of explanations, with the expectation that support can fade as students gain competence." — `Guiding_engagement` L170

> "LLM outputs are constrained by pedagogical goals, diagnostic outcomes, and scaffolding principles, ensuring that language generation supports sensemaking and next steps in inquiry rather than open-ended chatbot conversation." — `Guiding_engagement` L172

Three delivery moments (`Guiding_engagement` L177–183):
- **During simulation use — on-demand**, and also "triggered dynamically when the system detects unproductive, incomplete, or potentially misleading simulation use". (System-initiated triggering was not built; shipped Hazbot only responds to a click.)
- **Immediately after simulation use — to all students, graduated**: "structured to vary in level—from light nudges to more fully elaborated guidance—so that students are first encouraged to reflect and take action independently before receiving more explicit support."
- **Mandatory at the "Done with simulation and move on?" transition**: "in response to evidence from the student model indicating that many students disengage from simulations prematurely… requires them to address feedback before moving on."

Later stages: "Hazbot v1 does not yet provide automated feedback for these stages… cases in which students' data are incomplete or incorrect may require re-engagement with the simulation. Such needs can be identified during later inquiry stages but must be addressed by returning students to simulation use rather than treating them solely within argument construction" (L183). Hazbot v2 = add data-analysis and argumentation feedback with LLMs; plus a teacher dashboard (L294–299).

**Six design principles** (`Wildfire_tasks` L261–285, "Design Principle Sketches"):
1. "Gate Progression Through Minimal Required Simulation Engagement" — "not intended to enforce exhaustive investigation, but rather to ensure that students have meaningfully interacted with the simulation before moving on."
2. "Provide On-Demand and System-Initiated Feedback" — "respects student agency while ensuring that support is available when needed, particularly for those who are curious about their approach or frustrated with what to do."
3. "Align Feedback with Task-Specific Inquiry Expectations" — "rather than requiring students to satisfy all possible criteria for rigorous simulation-based inquiry every time… avoids overwhelming students."
4. "Scaffold Inquiry Progressively Across Tasks" — "Rather than expecting mastery of all inquiry practices within a single task, the system supports gradual development of inquiry abilities over multiple tasks. Feedback is therefore calibrated to the role each task plays within a broader learning progression."
5. "Coordinate Feedback Across Inquiry Steps While Preserving Stage-Specific Roles" — distinguish simulation-use feedback from later-stage feedback; decide "whether feedback should prompt students to re-engage with the simulation or support sensemaking within the current stage."
6. "Prioritize Engagement Over Exhaustiveness in Early Feedback" — "the primary goal of feedback is to confirm that students have interacted with the simulation enough to generate usable evidence for subsequent inquiry."

Two "Additional IDEAS" not built (`Wildfire_tasks` L287–303): **"epistemic care"** — Hazbot as a novice the student nurtures, earning task-specific accessories ("doing careful science becomes inseparable from taking care of Hazbot"); and revising the final task as a **scenario-based performance assessment** before Hazbot "graduates" from the "Wildfire Academy".

HSL's own caveat on the limits of feedback (`Wildfire_tasks` L198): "improving students' engagements with simulation-based inquiry should NOT be a job of Hazbot feedback alone. It also requires the way the inquiry ACTIVITY is laid out for students. For the best result, Hazbot needs to function within the ACTIVITY. Not the other way around."

### 1.5 The "uncertainty" framing ("Hazbot as guiding uncertainty")

The Slack summary that introduced the first correlations called them "Sam's correlations seen from the uncertainty guiding perspective" (`slack__2025-12-09`). The framing comes from a five-category scheme of student engagement with inscription-based science practices, originally for hurricanes (`Guiding_engagement` L997–1005):

| Engagement / uncertainty | Criteria (verbatim) |
|---|---|
| Psychological | "Students self-evaluate their knowledge, abilities, or experiences to think about certainty or uncertainty in their claims. Or students restate their certainty levels without other information." |
| Conceptual | "Students use or articulate science concepts related to phenomena under investigation." |
| Material | "Students consider or use the material at hand (e.g., cone of uncertainty, simulation, or graph) as both a representation of real-world phenomena… and a manipulative (in order to collect data from the material)." |
| Epistemological | "Students collect and interpret data in specific ways to ensure sufficiency and relevance of evidence relative to claims. Students also think about the quality, generalizability, limitation of evidence, or applicability of evidence to the real world." |
| Social | "Students have disagreements or questions about making claims, collecting data, or interpreting evidence. Students notice their setups, methods, results, and interpretations are different from other groups, class consensus, or scientists' work." |

Stance: "These uncertainties are not errors; they are productive moments that highlight students' sensemaking processes and their need for evidence, clarity, and conceptual stability" (L689). "Progress in inquiry means eliciting, struggling with, partially resolving, and reflecting on these uncertainties as students produce knowledge" (L909). And the operating goal: "**The goal is to reduce students' uncertainty while engaging in inquiry with the simulation.** An interpretation we are putting on our observations. We don't need to use certain/uncertain in text unless specific to the concept." (L1008).

The doc gives example student thoughts for each uncertainty type during free play (L692–750) and for each Task 23 question Q5–Q8 (L753–882). Examples worth carrying into a learner model:
- Material: "Is the graph showing total area or speed?"; "Why do the two zones sometimes behave similarly even when I changed a variable?" (L722–723)
- Epistemological: "How many runs are needed to trust a pattern."; "Whether they should keep all other variables constant while testing one factor."; "Whether a spark placed slightly differently changes results."; "How long to run the simulation before comparing zones." (L732–736)
- Conceptual (Q5): "Confusing acres burned (amount) with rate of burning (speed)."; "Misinterpreting slope as height rather than steepness." (L763–764)

Where each uncertainty is expected to be most prominent in Task 23 (matrix at `Guiding_engagement` L1015–1023; an earlier copy at L321–329): simulation use → psychological ("Act 1 (lack of engagement, disoriented or random)"), conceptual ("Representational"), material ("(6 variations) Just click run without changing"), epistemological ("(COV)ish / Initial setting"), social ("Act 5 Places where community impact"); claim, snapshot and snapshot-interpretation → epistemological; explanation → conceptual. The matrix ends with an unanswered "OR every step of the way?".

Open design questions posed in this frame (L1010–1013): what can be done "while doing the exploration of the simulation as opposed to waiting until they answer all the questions?"; "Needs to be sensitive to the different user groups as well."; "What combination of variables are important based on explanations that we can use now prior to explanation."

Unexplored signals named in this frame: "Exploration vs. collecting evidence (collecting mode vs. exploration mode, asking students?)", "Uncertainty using scroll up and down", "Two sparks … image (spatial location)?" (L456–461); next steps "Analysis of Scroll up and down events / Spatial location logging and analysis / AI-assisted modeling of extracted variables to obtain threshold values or developing logic of decision making" (L613–617).

### 1.6 The 3-level ("step") approach to feedback

Two different three-part ladders exist in the sources and should not be conflated.

**(a) Three steps by evidence source** (`Dev_List` L3): "we have stories for the first two steps in a 3 level approach to feedback. Step 1 relies entirely on simulation clicks. Step 2 relies on a combination of m/c answers and simulation clicks." Step 3 is not described in `Dev_List`; by elimination and by the v2 plan it is feedback that uses written explanations/snapshots.
- Step 1 epic, "Simulation Exploration Analysis" — "Goal: To move students from **not interacting** with the simulation **to exploring the simulation** and variables pertinent to the specific task" (`Dev_List` L10–11). Includes an **exploration meter** scored 0–4 on click: "NOT AT ALL: 0", "JUST ADDED SPARKS: 1", "CHANGED ANYTHING: 2", "CHANGED VARIABLE IN QUESTION: 3", "RAN MULTIPLE VARIATIONS OF VARIABLE: 4" (L25–32); greyed-out questions until the simulation is run; a parameter-space visual; bouncing arrows; auto-opening the wizard; an "End simulation" log event (L13–41).
- Step 2 epic, "M/C and Sim Combo Feedback" — "Goal: To move students from **interacting** with the simulation **to setting up experiments that show the phenomena in question**" (L43–44). The multiple-choice "check answer" button would consult simulation events and send the student back: "Humm, it looks like you may not have seen how X… works in the simulation. Go back and run an experiment that <compares the lowest and highest level of drought/…>. I'll open the set up wizard for you!" (L49). "A last resort: 'Help me, Hazbot!' button where Hazbot sets up the model in some ideal way and the student places sparks" (L51–52).
- Status: Step 1 shipped in reduced form (no meter, no parameter-space visual). Step 2 and the last-resort auto-setup were not built. `Dev_List` L5–6 points to a slide deck, "Wildfire Feedback Scenarios of the Future", that is not in the mirror (see §5).

**(b) Three rounds of escalating feedback for one diagnosed state** — the "level 1 / level 2 / level 3" (Round 1/2/3) text per category in the Feedback Tables, implementing "from light nudges to more fully elaborated guidance" (§1.4). Its history (level 1 shown twice; Round 3 = out of ideas / ask your teacher) is in §2B and §4.

The T2 "Check my work" goals written before the Feedback Tables existed give the original three-state logic for all explanatory tasks (`Guiding_engagement` L215–233):
1. "Spent little time with simulation such as not running the model at all, running one time" → "cannot proceed to questions unless click check my work".
2. "Students who ran simulation two or more times but running the same simulation setup" → "support students to use terrain setup wizards (like Bouncy arrows pointing to the setup wizard)".
3. "Students did multiple simulation runs but may not run the model in a controlled manner" → "show Parameter Space coverage Visual so that students can recognize a need for testing the target variable… and check to see whether other variables (control) are unnecessarily changed when shouldn't".

"This should work for all explanatory inquiry tasks in the wildfire module. (and potentially for the flood and hurricane modules)" (L233). State 3's parameter-space visual was never built; shipped categories instead name the specific missing action in text plus coach marks.

### 1.7 Intended interaction contract (pre-build)

From the "Hazbot Dev" notes at the top of `Wildfire_tasks` (L11–49): the button sits inside the model; "Students are forced to click the button at least once to answer the questions below" (L21); pressing it "analyzes student clicks and decides what feedback to give AND unlocks the questions" (L41); feedback "needs to be dismissed with an X or close. If you do what it says, it closes automatically" (L43); a closed message can be re-requested ("They can click it again and get the same feedback", L45); "When the student changes something and runs again, the button has some kind of badge indicating that there is new feedback" (L47); new feedback is available "after run button is clicked and model stops running" (L49). Also floated and not built: read-aloud with a distinct voice and sound effect (L29–31); "Gamification: Giving Hazbots accessories over time" (L33–34).

Authoring vision (Leslie Bondaryk, `Wildfire_tasks` L57–86): gates built on "Variables changed, observed / Number of runs / Ways variables were used (spark placement, number) / Results/state of the sim (e.g. town was burned)"; "Rules fall through, so if the first rule is not triggered but the second is we see the results from that"; "Would prefer this not to be hazbot because we want it to be a general helpbot not just for hazard sims"; "Eventually, we will have rules that call AI for sims that support it."

---

## 2. Per-task derivations

### 2.0 Cross-task summary (original module, before revision)

Source: "Simulation Log data summary 23 through 43", `Wildfire_tasks` L89–127. "Visit = Engagement by clicking on the interactive unit and carrying out activities… with the interactive unit" (L127). Where two values are given they refer to the task's two claims/snapshots.

| | 23 | 24 | 25 | 32 | 33 | 34 | 35 | 43 |
|---|---|---|---|---|---|---|---|---|
| Initial inquiry characterization | Explanatory | Explanatory | Explanatory | Explanatory | Explanatory | Explanatory (?) | Explanatory (?) | Forecasting |
| Experiments | 1 | 2 | 2 | 1 | 1 | 1 | 1 | 1 scenario |
| Factor / input | Drought level | Wind speed; wind direction | Terrain type; uphill vs downhill | Vegetation type | Forest suppression vs forest | Vegetation type | Fire intensity | Initial condition of wind, spark |
| Output | Rate of spread | Rate and direction of spread | Rate of spread | Rate of spread | Amount of land burned | Fire intensity | Vegetation survival | Which town(s) at high risk? |
| Questions on page | 4 | 6 | 6 | 5 | 5 | 6 | 4 | 7 |
| n | 890 | 794 | 704 | 829 | 757 | 660 | 588 | 619 |
| Task time (M) | 9.9 min | 7.7 | 7.6 | 9.3 | 8.9 | 8.7 | 8.0 | 8.5 |
| Simulation time | 207 s | 88 | 88 | 141 | 107 | 111 | 72 | 90 |
| Simulation run time | 57 s | 30 | 38 | 39 | 41 | 37 | 32 | 46 |
| No. of runs | 4.2 | 1.5 | 2.1 | 2.3 | 1.9 | 2.4 | 1.9 | 2.8 |
| No. sim visits | 2.1 | 1.0 | 1.5 | 1.5 | 1.3 | 1.5 | 1.1 | 2.1 |
| Snapshot taken | 80% | – | 77% | 86% | 84% | 82% | 78% | 88%; 85% |
| Snapshot annotated | 47% | – | 43% | 48% | 42% | 38% | 35% | 44%; 40% |
| Sim run after claim | 42% | 14%; 5% | 49%; 20% | 29% | 18% | 27%; 5% | 3% | 60% |
| Sim run after snapshot | 17% | – | 7% | 12% | 11% | 13% | 8% | 63%; 7% |
| Sim run after explanation | 8% | 13%; 3% | 4% | 6% | 5% | 6% | 1% | 58% |
| Wind used | 26% | 43% | 13% | 17% | 15% | 14% | 13% | 83% (80% appropriate) |
| Sparks placed as expected | 67% | 43% | 56% | 70% | 76% | 69% | 67% | 38% |
| Correct claim | 66% | 75%; 68% | 53%; 59% | 68% | 67% | 10% (32% partial) | 74% (4% partial) | 34% (33% partial) |

Parameter-coverage rows (terrain, vegetation, drought per task) are at `Wildfire_tasks` L112–121; the dominant pattern is that the default value of every parameter is used by roughly as many students as ran the simulation at all, and non-default values by far fewer.

**Simulation-pattern → claim tables for all eight tasks** (`Wildfire_tasks` L129–189):

| Task | Pattern | % of students | Claim score |
|---|---|---|---|
| 23 (N=847) | No simulation runs | 15.5 | 0.23 (Exp M 0.91) |
| | Same setup runs throughout | 4.7 | 0.68 (1.53) |
| | Other exploration | 44.6 | 0.65 (1.62) |
| | Target variable COV (one) | 22.7 | 0.91 (1.85) |
| | Target COV (two or more) | 12.5 | 0.94 (1.81) |
| 24 (claim max 2) | No simulation runs | 41 | 1.0 |
| | Same setup runs throughout | 28 | 1.7 |
| | Other exploration | 16 | 1.7 |
| | At least one COV with either wind speed or direction | 11 | 1.8 |
| | Both | 3 | 1.8 |
| 25 (max 2) | No simulation runs | 26.8 | 0.30 |
| | Exploration | 10.5 | 0.96 |
| | Either three sparks, one in each zone, or two sparks in Mountain zone (one right) | 31.4 | 1.37 |
| | Both (both right) | 31.3 | 1.63 |
| 32 (max 1) | No simulation runs | 16.8 | 0.12 |
| | Same setup runs throughout | 16.0 | 0.48 |
| | Other exploration | 15.2 | 0.61 |
| | Target variable COV (one) | 52.0 | 0.94 |
| 33 (max 1) | No simulation runs | 18.2 | 0.23 |
| | Same setup runs throughout | 19.3 | 0.57 |
| | Other exploration | 13.3 | 0.52 |
| | Target variable COV (one) | 49.1 | 0.91 |
| 34 (max 3) | No simulation runs | 20.0 | 0.8 |
| | Same setup runs throughout | 3.2 | 1.7 |
| | Other exploration | 35.6 | 1.9 |
| | Target variable COV (one) | 24.8 | 2.2 |
| | Target variable COV (two or more) | 16.4 | 2.4 |
| 35 (max 3) | No simulation runs | 24.8 | 1.1 |
| | Same setup runs throughout | 4.4 | 2.5 |
| | Other exploration | 26.5 | 2.6 |
| | Target variable COV (once) | 35.4 | 2.7 |
| | Target variable COV (twice or more) | 8.8 | 2.9 |
| 43 (max 3) | No simulation runs | 16.6 | 1.0 |
| | Exploration runs | 30.9 | 1.5 |
| | Pattern 1 satisfied but not pattern 2 | 15.2 | 2.1 |
| | Pattern 2 satisfied but not pattern 1 | 15.7 | 2.1 |
| | Patterns 1 and 2 satisfied | 21.6 | 2.5 |

Task 43 patterns: "**Pattern 1**: run -> paused -> Initial ss -> run -> final ss"; "**Pattern 2**: one spark located near the center of the three towns and the wind is blowing from the west (a little jiggle allowed; WSW, WNW ok)" (L188–189). A caption under the tables sketches a progression: "Input variable → output variable" (explanatory) → "Multiple input variables → output variable" (explanatory? forecasting?) → "Initial conditions → likelihood of outcome" (forecasting) (L191–193).

These five-or-so ordered states per task are the direct ancestors of the numbered Hazbot categories: "no run" → category 1, "same setup / defaults" → category 2, "other exploration" → the middle categories, target strategy → the success category.

**HSL's interpretation** (`Wildfire_tasks` L196–208):
- "Revisiting inquiry elements and rerunning to simulations are correlated with making scientifically valid claims. This suggests that prompting students to return to earlier stages of inquiry… when needed is important. Hazbot can do this."
- "Time spent running simulations is positively correlated with making scientifically valid claims. (does not mean that more time is proportional to better claims. But lack of engagement with simulation like not running simulation at all can be addressed by Hazbot."
- "Many students either did not run the simulation or engaged with it only minimally across all simulation tasks. This finding makes us suspect whether some students do not ever know how to use 'setup'!… Rather than expecting students to discover how to configure the simulation on their own, the revised Wildfire Tasks 23 and 24 explicitly foreground initialization through the Setup Wizard as a core inquiry element."
- "Engaging in inquiry-specific simulation use patterns is strongly associated with scientifically valid conclusions."
- "COV is important (zone to zone or trial to trial) for explanatory inquiry tasks"; for forecasting, "initialization and repeating the same initialization scenario runs are important. More to come!"; "Mitigation tasks are expected to rely on different simulation-use patterns. TBD!"

**Feb 11, 2026 data-insight review meeting** (HSL, Sam, Amy Pallant, Trudi Lord; tasks 23, 24, 25, 32, 33; `Wildfire_tasks` L211–225) — "Lessons Learned":
- "Students tend to keep the defaults"
- "When questions are easy to answer, students didn't run the model"
- "There are about 20% of students who just never run the model"
- "About 20% of the students who just use default values to run simulation over and over"
- "Later simulation tasks have fewer users than earlier ones in an activity. It is possible that students have run out of time to complete the activity."
- "If we are giving feedback on tasks, it may take even longer and so more students may not get to the later pages in the activity."
- Amy Pallant: "Everybody doesn't have to be perfect, sometimes we need to just increase students' competency with running models."

### 2.1 Task 23 — drought level and rate of spread ("Not all wildfires behave the same")

#### Task goal and inquiry type
Original: explanatory inquiry. "The goal of the task is to explain how variation in a single environmental factor, drought level, affects wildfire behavior, supporting generalizable causal understanding rather than prediction or mitigation" (`Guiding_engagement` L49). Original questions: Q5 which information represents the rate of spread (answer: slope of the acres-burned line); Q6 claim — which drought condition spread fastest (No / Mild / Medium / No difference); Q7 snapshot with graph "after the fire has spread for at least one day", circle the fastest zone; Q8 explain, "Think about the moisture level of the vegetation" (`Guiding_engagement` L53).

Revised role: an introduction to the instrument. "The goal is not for students to become experts in every element of inquiry, but rather to help them recognize what it means to engage in inquiry using the *Wildfire Explorer*" (`Wildfire_tasks` L404). Second revision: "the primary goal of this task is to expose students to the major elements of inquiry within the Wildfire Explorer and to familiarize them with its core functionalities. Therefore, while **control of variables (COV)** is encouraged, strict implementation of COV is not enforced at this stage" (L862). Stated goals: "Use setup wizard page 1 / Enable graph / Take snapshot", "Zone-to-zone drought level comparison", "Encounter hazbot" (L941–949).

#### Target student performance
First formulation (`Wildfire_tasks` L406–431):
- "Because the *Wildfire Explorer* allows comparison of two zones at a time, students must complete **at least two simulation runs** to compare all three drought levels (e.g., no vs. mild and mild vs. medium), while holding all other variables constant."
- Simulation use: understand controls; "Varying the independent variable (drought level) between two zones"; "Holding other factors constant across zones, including terrain type and vegetation type"; "Placing sparks in comparable locations in each zone" — "at comparable distances from the river" (L408).
- Evidence: "*(Acceptable)* A screenshot showing wildfire burn patterns and a graph comparing acres burned over time for two zones"; "*(Best)* Two or more screenshots that enable pairwise comparisons across drought levels" (L421–422). Outcome measure: acres burned over the same period, or "The slope of the acres-burned-versus-time graph as an indicator of wildfire spread rate" (L424–425). "Attend to surrounding geographical features… that may influence wildfire spread" (L426).

Second revision, simulation-use expectations (L866–871): "Open the Setup Wizard. / Run the simulation more than once. / Modify settings beyond the default values. / Change at least one variable from its default setting (specifically the drought level for this task). / Conduct at least one zone-to-zone comparison using control of variables (COV) on drought level. / Keep other variables constant while varying drought level." Data expectations: open and use the graph; interpret slope as rate; take and annotate snapshots (L875–878). Claim/explanation: "higher drought levels result in faster wildfire spread"; "higher drought level → reduce moisture level (dries) in vegetation → easier to burn" (L882–883).

**Explanation rubric** (two versions: `Guiding_engagement` L121–148 and `Wildfire_tasks` L433–465; the latter is later). Target causal links: "1. Drought dries out the vegetation/fuel. 2. The drier the fuel, the faster/easier the fire spreads/the fire covers more land." Additional links: (3) topographical/geographical features in the simulation — presence of water, vegetation types, mountain/plain — "count as a single link regardless of how many"; (4) energy relationship — "Less moisture lowers the energy needed for ignition."

| Score | Description (later version) |
|---|---|
| 0 | "Off-task or blank." |
| 1 | "Descriptive but incomplete. Mentions dryness or fuel but not why it matters. May restate the question. Additional links only" — note: "important to mention moisture reduction in vegetation to be a 2. Students need to notice moisture level in the vegetation" |
| 2 | "Single target causal link (students get different feedback based on which single concept they mention) 2a 2b" |
| 3 | "Two target causal links" |
| 4 | "Two target causal links + additional link (exceeds expectation)" |

Two things in this rubric were designed for feedback that was never built: the "2a / 2b" split (different feedback depending on which link is present) and the line "Hazbot, check my answer! button" placed directly above it (L457).

#### Student model and evidence
Two analysis passes exist with different Ns: an early one with **N = 852** (`Guiding_engagement` L340 onward) and the consolidated one with **N = 890** (847 with scored explanations) (`Wildfire_tasks` L467–781). Percentages differ slightly between them.

Descriptives, N = 890 (`Wildfire_tasks` L471–497): task time M 9.9 min (median 7.2); simulation time M 207 s (median 146); run time M 57 s (median 36); per-run M 18 s (median 12); sim visits M 2.1; runs M 4.2 (median 3, max 45); 80% took a snapshot, 47% annotated. Returned to the simulation: 48% after the claim, 21% after the image prompt, 10% after the explanation; returned and reran: 42% / 17% / 8%.

Parameter space, N = 890 (L510–536): plains 81%, foothills 15%, mountains 15%; grass 14%, shrub 80%, forest 33%; no drought 36%, mild 78%, medium 54%; wind 26%; one spark per zone 67%.

Early pass, N = 852 (`Guiding_engagement` L198–209, L343–356, L404–411, L426–431, L448–470):

| Variable | Share / range | r with correct claim | r with explanation score (0–4) |
|---|---|---|---|
| tt (total task time) | mean 636 s | 0.05 (p = .12) | 0.13*** |
| S_tt (simulation time) | mean 217 s | 0.11** | 0.15*** |
| r_tt (run time) | mean 95 s | 0.11** | 0.20*** |
| S_n (simulation visits) | mean 2.1 | 0.36*** | 0.25*** |
| S_pct | mean 37% | 0.16*** | 0.20*** |
| r_n (runs) | mean 6.2 | 0.16*** | 0.14*** |
| r_t_ave (time per run) | mean 22 s | −0.03 (ns) | 0.10** |
| S_after_C (returned to sim after claim) | 57% | 0.41*** | 0.23*** |
| r_after_C (reran after claim) | 54% | 0.39*** | 0.22*** |
| S_after_I / r_after_I | 23% / 20% | 0.20*** / 0.19*** | 0.10** / 0.12*** |
| S_after_X / r_after_X | 12% / 11% | 0.07* / 0.06 (ns) | 0.07* / 0.08* |
| unique_claims_n | mean 1.2 | 0.44*** | 0.06 (ns) |
| C_n (claim visits) | mean 1.4 | 0.33*** | 0.07* |
| X_n (explanation visits) | mean 1.1 | 0.21*** | 0.01 (ns) |
| graph_displayed | 36% | 0.18*** | 0.22*** |
| two_sparks | 76% | 0.31*** | 0.31*** |
| all_droughts | 30% | 0.29*** | 0.15*** |
| wind_updated | 35% | 0.14*** | 0.17*** |
| drought_covs | mean 1.1 (0–24) | 0.22*** | 0.14*** |
| ss_taken | 95% | 0.10** | 0.10** |
| ss_annotated | 58% | 0.13*** | 0.19*** |
| correct_claim | — | — | 0.22*** |

Per-visit decay (N = 852; `Guiding_engagement` L389–400): first visit n = 760, mean 142 s and 3.6 runs; second n = 530, 79 s, 2.5 runs; third n = 299, 75 s, 2.6 runs; fourth n = 130. "Students spent the most time, on average, during their first visit… In the next four visits, they spent only about half as much time" (L375). "about **60%** of simulation time was spent on setting up, thinking, or viewing the interface, and **40%** on running simulations" (L376).

Consolidated correlations, N = 890 (`Wildfire_tasks` L540–751) — top of the claim list: ss_taken__from_log 0.51, num_unique_claims 0.50, sim_pattern 0.49, sim_group 0.45, S_after_C 0.44, d2_used 0.43, r_after_C 0.42, S_n 0.42 (all ***). Top of the explanation-score list: sim_pattern 0.32, tP_used 0.31, num_E 0.30, two_sparks_used 0.30, vs_used 0.30, sim_group 0.29 (all ***). Plain time-on-task is near the bottom of both (tt: 0.09** and 0.13***).

Simulation pattern → outcome, the central evidence for the category ladder:

| Pattern | N = 852 pass (`Guiding_engagement` L606–611) | N = 847 pass (`Wildfire_tasks` L755–761) |
|---|---|---|
| No simulation runs | 12.7% — 29% correct — Exp M 0.76 | 15.5% — 23% — 0.91 |
| Same setup runs throughout | (not separated) | 4.7% — 68% — 1.53 |
| Exploration / other exploration | 50.8% — 65% — 1.61 | 44.6% — 65% — 1.62 |
| Target variable COV (one) | 25.4% — 90% — 1.83 | 22.7% — 91% — 1.85 |
| Target COV (two or more) | 11.0% — 96% — 1.86 | 12.5% — 94% — 1.81 |

Note two inconsistent copies of this table inside `Guiding_engagement`: L241–245 gives 23.4% / 13.0% and exploration Exp M 0.76, while L606–611 gives 25.4% / 11.0% and 1.61. The 0.76 for exploration at L243 looks like a transcription slip (it equals the no-run value); prefer L606–611 or the N = 847 table.

Streak-based coding (N = 852; `Guiding_engagement` L562–604): a "COV" run is "a run with two zones that vary only the drought level"; "two or more consecutive COV trials" is a COV "streak"; "Ideally students need to run two or three COV trials on drought levels". Zero streaks 12.7% (29% correct); single streak 77.7% (74%); two streaks 7.5% (97%); three or more 2.1% (94%). Only 11.0% included any target-variable COV streak (96% correct vs 67% without); 0.2% included a non-target COV streak. Order: "Exploration followed by Target variable COV(s)" 9.1% (96% correct, Exp M 1.88) vs target COV only or COV then exploration 1.9% (94%, 1.75).

Outcomes (`Wildfire_tasks` L765–781): claim correct 66.3%, incorrect 19.4%, no answer 14.3% (N = 890). Explanation scores (N = 847): 0 → 9.2%; 1 → 38.8%; 2 → 37.2%; 3 → 14.0%; 4 → 0.7%. So fewer than 15% of students reached the "meets expectation" explanation even though two-thirds got the claim right, and the best simulation pattern lifts the mean explanation score only from about 1.6 to about 1.85.

Researchers' reading of this evidence (`Guiding_engagement` L370–383, L413–422, L433–439):
- "The strongest correlation is with the number of times students returned to the simulation, suggesting that revisiting the simulation while responding to prompts is beneficial and should be encouraged."
- "Revising and rerunning simulations appears useful. Encouraging students to **return to the simulation after making their claims** may be especially beneficial."
- "These patterns suggest **diminishing returns** for going back to and rerunning the simulation as students progress through the task."
- "Students were willing to change their claims, and doing so may help them make more accurate claims. However, these changes did **not** appear to meaningfully improve the quality of their explanations." → "explanations may need a **separate feedback mechanism**, rather than relying on improvements to the claim alone. (like text scoring and feedback!)"
- "Threshold values can be identified through additional analyses (e.g., decision trees)." "This set of feedback rules can be **mechanically generated** within the system."
- "extracting simulation settings from the images is not reliable. These variables should be obtained from the log data instead" (L474).
- The 47.9-minute maximum simulation time is "unlikely to reflect active simulation use and may lead to inaccurate diagnoses" → request for a run-end event and a focus-in/focus-out "simulation engagement time" (L201–202).
- UI-table rows left with question marks: "20% did not change any zone variables and used the same default setups over and over again" → "Simulation manipulation issue?"; "36% enabled the graph feature" → "Manipulation issue?" (L207–208).

A planned decision tree to predict claim and explanation scores lists eight inputs: snapshot taken, snapshot annotated, simulation time, run count, graph displayed, two sparks in two zones, all drought levels tested, and "Number of O (drought level varied between two zones with otherwise identical zone setups)" (`Guiding_engagement` L629–639); followed by "Top 8 correlations, and then run k-means clustering" (L641–643). No results for either appear in this doc.

#### Revised task design
Default configuration unchanged: "2 zone model, 2 sparks, North wind at 0 mph; Zone 1: plains, shrub, mild; Zone 2: plains, shrub, mild" (`Wildfire_tasks` L990–993). The page now shows two photos of a grassy hillside (rainy season, dry season) and asks students to make Zone 1 match the rainy photo and Zone 2 the dry photo, then place a spark in each zone (L955–986). New questions: Q5 which zone spread faster (Zone 1 wet / Zone 2 dry / no difference); Q6 open the graph, rerun, snapshot with graph; Q7 read acres burned in each zone after 24 hours; Q8 differences noticed, using snapshot evidence; Q9 explain, with a moisture hint (L1001–1023). The original Q5 (which quantity is the rate) is struck with "(X)" in the intermediate version (L908).

Reasons given (Amy/HSL notes, L929–939): "Reduce the amount of conceptual explanation on this page; the focus should be on learning how to use the tool"; "Include a photo or static image that students use to initialize or match the conditions"; "Require students to open the graph"; "Prompt students to read specific values from the graph"; "Include at least one zone-to-zone control-of-variables (COV) comparison (one comparison is sufficient at this stage)"; "Introduce Hazbot and allow students to practice interacting with it, including responding to a prompt about how they used Hazbot or how Hazbot supported their simulation use" (that reflection prompt is not in the revised question list).

| Simulation setting (L1036–1045) | Default Z1 / Z2 | "Correct (single run)" Z1 / Z2 |
|---|---|---|
| Terrain | plain / plain | foothills / foothills |
| Vegetation | shrub / shrub | grass / grass |
| Drought | mild / mild | no / mild or medium |
| Wind speed, direction | 0, North | any |
| Sparks | — | 1 / 1 |

"Wind setup does not matter" (L1032).

#### Simulation expectation → feedback categories
`Wildfire_tasks` L1047–1056 (pre-sheet draft; the sheet/rule-set version is in §2B):

| Cat. | Student action (state) | Hazbot text | Visual feedback and coach-mark text |
|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | "I will analyze your model after you run it! Did you see the instructions at the top of the page? **Scroll up!** [Okay]" | none |
| 2 | "Ran the simulation with only default values." | "Looks like you haven't changed the **Setup** yet. I can help! [Show me]" | Restart outlined → Setup button outlined → Setup panel outlined. "First, **Restart** your model. (Step 1 of 3)"; "Now click the **Setup** button. (Step 2 of 3)"; "Click each zone and change its drought conditions to match the instructions. Then run the model again. (Step 3 of 3) [Got it!]" |
| "New 3" | "Ran the simulation with incorrect zone setup values" | "Hmm, it looks like your zone setups do not match the photos. Let's change that so we can compare zones! [Show me]" | same three targets; step 3: "Adjust the controls so the zones match the photos." |
| 4 | "Ran the simulation with correct zone setups but without one spark in each zone." | "I don't see a spark in each zone. Let's make sure that **both zones** have one spark! [Show me]" | Restart outlined → coach mark centered top → Spark button outlined. "Place one spark in Zone 1 and one spark in Zone 2, then run the model again. (Step 2 of 2) [Got it!]" |
| 5 | "Ran the simulation with correct setups and one spark in each zone" | "Great job! You're ready to answer the questions below. [Hooray!]" | "Celebratory visual: Hazbot doffs his helmet and confetti falls out!" |
| 100 | "Student repeats run after success and wants more feedback from Hazbot" | "Great job on this investigation! Keep working through the activity!" | none |

Initial state (L995–999): mini button labelled "Hazbot Analysis"; if clicked before running, "I will analyze your model after you run it! Make sure to read the instructions above first!"

#### Derivation chain, and what was dropped
- Never ran (12.7–15.5%, 23–29% correct) → category 1 plus question gating.
- Defaults only / same setup (about 20% "did not change any zone variables"; "Same setup runs throughout" 4.7%) → category 2, a guided tour to Setup, because the suspected cause is not knowing the wizard exists.
- One spark per zone strongly associated with both outcomes (r = 0.31 with each, N = 852; 0.39 with claim, N = 890) → category 4.
- Target-variable COV (90–96% correct) → success category 5, relaxed to "one comparison is sufficient".
- **Dropped between the evidence and the rule:** the requirement of two or more runs to cover all three drought levels (`all_droughts`, r = 0.29); the graph (36% opened it; r = 0.18 / 0.22) — moved to a question prompt instead of a Hazbot check; comparable spark placement relative to the river; return-to-simulation after the claim (the single strongest behavioural correlate, r = 0.41), which Hazbot v1 cannot prompt because it has no view of the questions; snapshot annotation; explanation quality.
- The researchers' own usability notes on this table: "We say 'Match the photos' maybe switched between left and right" and "Hazbot feedback on setup is vague" (L1058–1061).

### 2.2 Task 24 — wind speed and direction ("Everyone knows it's windy")

#### Task goal and inquiry type
Original: explanatory, two experiments (wind speed; wind direction), with trial-to-trial rather than zone-to-zone comparison because "wind speed and wind direction are global variables that affect all zones simultaneously" (`Wildfire_tasks` L1570). Original page had claim + explanation for each variable (Q9–Q12) and certainty items that were struck through (L1118). Revised role: second "Sim functionalities" page — "Use setup wizard page 2 / Read graph information more carefully / Make observations on wildfire spread shape, speed, and direction captured on snapshot"; "Trial to trial wind speed comparison 0 and other wind speed values"; "Work with hazbot" (L1648–1656). "However, systematic COV-implementation of two wind variables is not the goal" (L1570).

#### Target student performance
First formulation (L1122–1172): the independent variables are continuous (the doc says 0–40 for speed in the prose and "0 - 30 mph" in the parameter table at L1278 — an unresolved inconsistency in the source), so "effective experimentation requires students to test **two or more values that are sufficiently spaced**… This task therefore emphasizes strategic sampling of the parameter space rather than simple pairwise comparison" (L1124). Expectations: vary the target "**across trials**, rather than within a single trial"; two or more trials per experiment; hold the other wind variable constant; "Keep **terrain and vegetation conditions the same** across all trials" (annotated "Maybe we can limit this ourselves. / Add this as a feedback.", L1135–1137); spark-consistency expectation struck through (L1138). Sampling guidance: "like 0, 15, 30, not 11, 12, 13" (L1157–1158). Minimum evidence: "2 snapshots with a high and low windspeed" (L1140). What to notice: "the direction of the fire spread is with the wind, no back burn"; "Stronger wind makes a larger burn extent, stronger wind makes a FASTER burn" (L1147–1148). "If wind speed is too low, the wind direction experiment can be affected" (L1162).

Unlike Task 23's conceptual explanation, Task 24 "is designed to support **data-based explanations**" (L1126). Rubric, "Human scoring, followed by LLM-based modeling" (L1174), identical for both claims (L1206–1222): 0 off-task; 1 "Descriptive but incomplete. May restate the claim. Misquoted data. Simple mention of 'data' or 'simulation' without specifics. Focusing on one trial data only"; 2 "Comparing two or more trials in terms of independent or dependent variables with or without specific data"; 3 "Comparing two or more trials in terms of both independent and dependent variables with data"; 4 "Data cite (3) + additional link". Example cells are empty ("FINS EXAMPLES" — find examples), and both explanations are "(Not YET Scored)" (L1453–1468).

Revised expectations (L1576–1592): open the wizard; run more than once; modify beyond defaults; "Change both wind speed and wind direction"; open the graph; "Take and annotate a snapshot showing the largest wildfire spread under high wind conditions"; record wind speed and acres burned; claims that higher wind → faster spread / more acres, wind "increases the availability of oxygen… (Fire Triangle reasoning)", and fire spreads with the wind.

#### Student model and evidence
N = 794 (`Wildfire_tasks` L1228–1365). Task time M 7.7 min (median 4.5); simulation time M 88 s (median 44); run time M 30 s (median 7). **37% never clicked the simulation; 41% ran no trials**; 25% ran once, 15% twice, 9% three times, 10% four or more. Return to the simulation: 18% after the wind-speed claim, 16% after its explanation, 7% after the direction claim, 4% after its explanation (reran: 14 / 13 / 5 / 3%).

Parameter space: plains 55.2%, shrub 55.0%, mild drought 50.8% (the defaults, close to the 59% who ran anything); non-default terrain or vegetation 6–11%; **wind used 43.2%**; one spark per zone 42.8%. Number of wind-speed values tried: none 41%, one 37%, two 16%, three or more 6%; wind angles: none 41%, one 37%, two 14%, three or more 7%. Observability thresholds asserted by the researchers: a wind-speed difference "**less than five miles per hour**" or a direction difference "**less than ten degrees**" between trials "may be difficult to observe" (L1321, L1334).

Simulation patterns (L1338–1343, claim scores from L137–142): no runs 41% (claim 1.0 of 2); same setup throughout 28% (1.7); other exploration 16% (1.7); at least one COV on speed or direction 11% (1.8); both 3% (1.8). Claims: wind speed 75.4% correct / 7.1% incorrect / 17.5% blank; wind direction 68.3% / 10.8% / 20.9%. Correlates of the number of correct claims (0–2): tP_used 0.42***, vs_used 0.41***, wind_used 0.41***, wind_updated 0.41***, num_wind_speeds 0.37***, num_wind_angles 0.25***, num_runs_w_wind 0.24*** (L1357–1365). Note that tP_used and vs_used are default values, so those two coefficients measure "ran the simulation at all".

Reading: this is the Feb 11 lesson "When questions are easy to answer, students didn't run the model" (L219) in its clearest form. Students who never ran still averaged 1.0 of 2 correct claims, and running the same default setup scored as well (1.7) as exploring (1.7) or controlling variables (1.8). The original task gave a strategy no measurable advantage, which is the stated reason for rebuilding it around producing and reading evidence ("Create the largest fire possible", fixed 0 mph baseline snapshot versus the student's 20 mph snapshot).

#### Revised task design
Default unchanged (2 zones, plains/shrub/mild, north wind 0 mph; L1677–1680). The page shows a reference 0 mph snapshot; Q10 set 20 mph, run, snapshot once burning stops; Q11 which wind speed burned more acres; Q12 direction claim with check-answer feedback that sends the student back to the model ("Run the model again and watch the direction that the fire spreads. Does it match the direction that the compass points?"; "Reset the model and increase the wind speed. Then watch how the fire spreads."); Q13 which wind speed shows the largest fire front; Q14 Fire Triangle (oxygen), with check-answer hints (L1684–1725). An intermediate draft had "Create the largest fire possible" and a transfer prompt — "Imagine the wind direction changed in the middle of the fire and started blowing in the opposite direction. What would happen to the fire?" (L1602, L1631) — the latter is absent from the final list.

The Q12 check-answer text is the closest thing to the `Dev_List` "Step 2" idea (a multiple-choice response routing the student back to the simulation) in the sources read directly for this section, and it is static authored text, not conditioned on the log.

"Simulation setting" (L1728–1744): "Run the model multiple times with different wind speeds and directions. Changing zone variables does not matter." Expected: any terrain/vegetation/drought; "Several speed values"; "Several directions"; 1 or 2 sparks anywhere.

Meeting notes with Amy Pallant not all carried through (L1633–1646): "Require students to conduct more than two wind speed trials"; "Have students begin with wind speed set to zero as a baseline"; compare "differences in fire shape and direction, in an open-ended response"; "Prompt students to note any changes in border color or other visual indicators"; "Ensure students use the graph, especially when zones merge or wildfire spreads across boundaries"; "Consider whether the spark location is traceable across trials to support graph comparison."

#### Simulation expectation → feedback categories
`Wildfire_tasks` L1746–1755 (pre-sheet draft):

| Cat. | Student action (state) | Hazbot text | Visual feedback and coach-mark text |
|---|---|---|---|
| 1 | Did not run | "Hello, again! I will analyze your model after you run it! **Scroll up** and follow the instructions at the top of the page! [Okay]" | none |
| 2 | "Ran the simulation with only default values." | "Looks like you haven't changed the **Setup** yet. I can help! [Show me]" | Restart → Setup button → Next button on Setup panel → Wind section. "First, **Restart** your model. (Step 1 of 4)"; "Now click the **Setup** button. (Step 2 of 4)"; "Click the **Next** button. (Step 3 of 4)"; "Change the **Wind Direction and Speed**. Then run the model again. (Step 4 of 4) [Got it!]" |
| 3 | "Ran the simulation with zone setups changed but without wind speed or wind direction changed." | "Let's focus on wind. You can change the wind in the model **Setup**! [Show me]" | same four steps |
| 4 | "Ran the simulation once with a different wind speed or a direction" | "Keep going! **Setup** the model with different wind settings to compare!" | same four steps |
| 5 | "Ran the simulation two or more times with different wind speeds or directions" | "**Great job!** You're ready to answer the questions below. [Hooray!]" | celebration |
| 100 | Repeat after success | "Great job on this investigation! Keep working through the activity! [Got it!]" | none |

#### Derivation chain, and what was dropped
- 41% never ran → category 1 and gating. 28% same setup → category 2. Zone variables changed but not wind (the non-target exploration group) → category 3, "Let's focus on wind". One wind value (37% of students tried exactly one) → category 4. Two or more → success.
- **Dropped:** the "sufficiently spaced" requirement and the 5 mph / 10° observability thresholds — success is "two or more times with different wind speeds **or** directions", so 11 mph then 12 mph passes, and a student who never changes direction passes even though the revised expectation says "Change both"; holding the other wind variable constant; holding terrain/vegetation constant (downgraded to "does not matter"); the zero-wind baseline; the data-citing explanation rubric and its planned LLM scoring.

---

### 2.3 Tasks 25, 32, 33, 34, 35 — scope and reading notes for this block

Source for everything in this fragment: `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/sources/text/gdrive__Wildfire_tasks_Hazbot_.txt`, lines 1757–3862 (text export of the Google Doc "Wildfire tasks (Hazbot)"). Citations are in the form `(Wildfire_tasks Lstart–Lend)`.

Reading conventions used below:

- Text in double quotes or block quotes is verbatim from the source (Markdown backslash escapes such as `\!` and `\=` removed; bold kept where the source bolds).
- "Not in source" means the item is absent from lines 1757–3862. Nothing has been estimated.
- Lines marked **[cataloguer observation]** are comparisons made while cataloguing, not statements in the source.
- The text export loses strikethrough formatting in most places. Where original and replacement wording are run together in one line, this is flagged; which half was struck through cannot be recovered from the export, except where the "New Wildfire N" text settles it.
- In every correlation table the columns are `claim_score_max <variable> r p stars`. Stars: `***` p ≤ .001, `**` p < .01, `*` p < .05 as printed in the source. No correlations against an explanation score appear anywhere in these lines (explanations were not scored).
- Log-variable names are reproduced as written. The source does not define them in these lines. The only definitions given in-range are: `ve` = "forest with suppression" vegetation type (L2806), and the parenthetical descriptions of the spark variables in Task 25 (L1965–1968). Meanings of `S_n`, `r_n`, `C_n`, `B_n`, `I_n`, `X_n`, `U_n`, `R_n`, `D_n`, `O_n`, `num_O`, `num_Oo`, `num_OoPp`, `num_e`, `num_er` etc. are **not in source** for this range (except that `S_n` and `r_n` label the visit and run histograms, L1893, L1898, L2351).

Common structure of the five original task pages: all five sit in sequence 623 on `activity-player.concord.org`; Task 25 is in activity 11963, Tasks 32–35 are in activity 11964 ("Activity 3"). The revised pages are in activity 14177 (Task 25) and activity 14178 (Tasks 32–35). (Wildfire_tasks L1765, L2153, L2231, L2507, L2619, L2930, L3033, L3392, L3499, L3782)

Common explanation rubric (identical table for all five tasks; the "Example" column is empty in every case except a "." for score 0):

| Score | Description | Example |
| :---- | :---- | :---- |
| 0 | **Off-task or blank.** No relevant reasoning. | . |
| 1 | **Descriptive but incomplete ore repeat the claim** | |
| 2 | **Single target idea** | |
| 3 | **Two target ideas** | |
| 4 | **Three target ideas or more** | |

("ore" is the source's typo.) (Wildfire_tasks L1871–1877, L2323–2329, L2736–2742, L3146–3152, L3591–3597)

Note that the score-distribution stubs later in each task use different level labels from this rubric: "Blank/off-task (score 0)", "Incomplete (score 1)", "Simple target causal link (score 2)", "Two target causal links (score 3)", "Two causal links + additional link (score 4)". (Wildfire_tasks L2084–2088, L2500–2504, L2923–2927, L3339–3343, L3775–3779)

---

### Task 25 — The lay of the land (terrain; uphill vs downhill spread)

#### Task goal & inquiry type

- Original page title: "**The lay of the land**". Two investigations on one page: (1) effect of terrain type (mountains / hills / plains) on spread; (2) effect of spark location in the mountains (top vs bottom). (Wildfire_tasks L1765–1771)
- Pre-task "Inquiry expectations" header block (appears twice, identically, before the original text and again before the edited text):
  > "Hypothesizing about the output–making sense of evidence from the simulation
  > - Counterintuitive phenomenon
  > - Observation and reasoning
  >
  > Noticing that the fire spreads more quickly going up a slope, why is that? Wind direction also matters here, there is a relationship between the terrain and the fire spread.
  > - Simulation feedback should include directions on spark placement and also wind direction going up/down the mountain"

  (Wildfire_tasks L1757–1763, repeated L2090–2096)
- Classification by HSL: no explicit "explanatory"/"forecasting" label is attached to Task 25 in the source. The later Task 32 narrative characterises it retrospectively: tasks 23–25 "foreground particular inquiry elements (e.g., control of variables in task 23, data-based explanation in task 24, or interpretation based on spatial features in task 25)". (Wildfire_tasks L2265)
- Why terrain is a different kind of variable:
  > "Because terrain influences wildfire behavior through spatial features such as elevation changes, slopes, ridgelines, and valleys, the terrain variable differs from categorical variables such as drought level manipulated in wildfire task 23 or continuous variables like wind speed or direction manipulated in wildfire task 24. These spatial characteristics can cause wildfire spread to accelerate or slow down within the same terrain type, depending on local conditions."

  (Wildfire_tasks L1811)
- No "REVISE" or disagreement note on Task 25.

Original task text (questions Q15–Q20) (Wildfire_tasks L1767–1807):

- Setup instruction: "Before you run the model, place one spark in each of the three zones. **(Don't make any other changes to the model setup!**) Compare how fast the fire spreads in each terrain type. Then, answer the questions below." / "Don't forget to open the graph while you run the model!"
- Q15 (multiple choice with [CHECK ANSWER]): "Based on your observations when you placed a spark in each zone, choose the option below that ranks the zones from the fastest spread to the slowest." Options: "Foothills, Plains, Mountains" / "Plains, Foothills, Mountains" / "Mountains, Foothills, Plains" / "Mountains, Plains, Foothills".
- Q16: "**Now, experiment with the location of the sparks in the mountain zone!** Add a spark to the top of one mountain and the bottom of a different mountain. Then, run the model. Did the wildfire move more quickly as it moved up or down the mountain?" Options: "The fire spread more quickly as it moved up the mountain" / "...down the mountain" / "The fire spread at the same rate through the mountains".
- Q17: "Take a snapshot to support your answer. Describe the drawing."
- Q18: "Why do you think the fire behaves differently if it begins at the base of the mountain versus at the top of a mountain?"
- Q19: "Based on what you observed in the Wildfire Explorer, which effect on wildfire spread are you more uncertain about?" Options: "The type of terrain (mountain, foothills or plains)" / "The location of the spark (at the top or bottom of a mountain)" / "I'm certain about both" / "I'm uncertain about both".
- Q20: "Explain why you are certain or uncertain about the factor you chose."

#### Target student performance

Narrative expectations (Wildfire_tasks L1811–1815):

- "the simulation is preconfigured for each terrain type, allowing students to focus on observing and comparing wildfire behavior rather than setting terrain parameters themselves."
- "careful observation is particularly important in mountain regions, where local topography strongly shapes wildfire behavior."
- Second investigation: "students compare wildfire spread when sparks are placed at the bottom of a mountain—where fire tends to spread more rapidly uphill—and at the top of a mountain—where wildfire typically spreads more slowly downhill."
- Graph use: "Visual comparisons based solely on burned area can be difficult across terrain types due to uneven geography, so graph data provide a more reliable basis for making claims."

**Simulation use expectation** (Wildfire_tasks L1817–1832), verbatim:

- **Comparing Wildfire Behavior Across Terrain Types**
  - "Set up the simulation to compare wildfire behavior across three terrain types: mountains, hills, and plains."
  - "Recognize that terrain type is preconfigured and **not adjustable** by students in this task."
  - "Enable the graph feature to support comparison of wildfire spread across zones."
  - "Place one spark in each zone to initiate wildfire spread."
  - "Conduct multiple trials as needed by changing spark locations, particularly within the mountain zone, to observe how local topography affects wildfire behavior."
  - "Observe and account for uneven wildfire spread in the mountain zone due to ridges, valleys, and slopes, in contrast to the more uniform spread in the plains until the fire encounters features such as rivers."
- **Comparing Uphill and Downhill Wildfire Spread in Mountain Terrain**
  - "Set up a simulation focused on comparing uphill and downhill wildfire spread within the mountain terrain."
  - "Place two sparks in the mountain zone: one at the bottom of a slope and one at the top of a slope."
  - "Enable the graph feature to compare the amount and rate of wildfire spread over time."
  - "Conduct multiple trials by adjusting spark locations to ensure observed patterns are consistent."
  - "Attend to mountain slope as a key factor influencing wildfire behavior, recognizing that wildfire generally spreads faster uphill than downhill."

**Data collection and analysis expectation** (Wildfire_tasks L1834–1850), verbatim:

- Terrain comparison:
  - "Collect evidence from the simulation to compare wildfire behavior across different terrain types. (No prompt available)"
  - "Recognize that initial wildfire spread may not immediately reveal clear differences among terrains, depending on spark placement."
  - "Run the simulation for extended periods and conduct multiple trials, adjusting spark locations as needed, to observe consistent patterns in wildfire spread."
  - "Use repeated runs and longer time spans to identify which terrain types tend to support faster wildfire spread."
  - "The graph feature is beneficial to compare wildfire spread amount or rate."
- Uphill/downhill comparison:
  - "Collect image-based evidence from the simulation to compare uphill and downhill wildfire spread. (Snapshot available)"
  - "Place two sparks in the mountain zone—one at the top of a slope and one at the bottom—and allow the wildfire to spread for a sufficient period of time."
  - "Enable the graph feature to support comparison of wildfire behavior across the two conditions."
  - "Use the snapshot to highlight differences in the amount or rate of wildfire spread between uphill and downhill cases. Visualization of each spark may be more useful to compare impacts, rather than the graph feature."
- "(Data analysis) Identify and analyze appropriate outcomes for comparison across trials, such as: Acres burned over the same time period using visual or graphical representations, or The slope of the acres-burned-versus-time graph as an indicator of wildfire spread rate."

**Claim-Explanation expectation** (Wildfire_tasks L1852–1877):

- "Make a claim that wildfire spreads fast in the order of Mountains, Foothills, Plains"
- "Make a claim that the fire spread more quickly as it moved up the mountain"
- "Develop an explanation that incorporates data from the simulation snapshot evidence to show that wildfire spreads faster uphill than downhill."
- Explanation rubric prompt: "Did the wildfire move more quickly as it moved up or down the mountain? (Answer: The fire spread more quickly as it moved up the mountain). Why do you think the fire behaves differently if it begins at the base of the mountain versus at the top of a mountain?"
- **Target conceptual reasoning (causal links)**:
  1. "Flames go up or moves quickly uphill or heat from the fire rises"
  2. "Fire heat or dries out the vegetation above"
  3. "Dry vegetation is easier to burn"
- Rubric levels: the common 0–4 table (0 off-task/blank; 1 descriptive but incomplete or repeats the claim; 2 single target idea; 3 two target ideas; 4 three target ideas or more).

#### Student model / evidence

Heading in source: "WF 25 Student Model — LA 1 through 3 analysis results". **N = 704.** (Wildfire_tasks L1879–1882)

**LA1 descriptive stats** (Wildfire_tasks L1884–1903):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 7.6 min | 9.9 min | 4.9 min | [0, 65] |
| Simulation time (S_tt) | 88 sec | 110 sec | 67 sec | [0, 1011] |
| Simulation running time (r_tt) | 38 sec | 50 sec | 27 sec | [0, 512] |
| Run time per trial (r_t_ave) | 21 sec | 24 s | 15 s | [0, 246] |
| Simulation part visits (S_n) | 1.5 | 1.2 | 2.0 | [0, 7] |
| Simulation runs / trials (r_n) | 2.1 | 2.2 | 2.0 | [0, 21] |

- "**26.0 % did not visit the simulation part**"; 74.0 % visited.
- 76.6 % took a snapshot; 43.2 % annotated snapshots.
- Run-count distribution: "**26.8 % did not run any simulation trials.**"; 16.2 % ran once; 23.3 % twice; 13.2 % thrice; 20.5 % four or more times.

Visits to response parts (Wildfire_tasks L1906–1911):

| Part | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Terrain claim (Q15) | 1.0 | 0.7 | 1.0 | [0, 6] |
| Slope claim (Q16) | 1.2 | 0.9 | 1.0 | [0, 6] |
| Snapshot image (Q17) | 1.1 | 0.8 | 1.0 | [0, 6] |
| Explanation text box (Q18) | 1.2 | 0.9 | 1.0 | [0, 5] |

**Inquiry element navigation** — sequence "Simulation → terrain claim (Q15) → slope claim (Q16) → image snapshot evidence (Q17) → slope explanation (Q18)" (Wildfire_tasks L1913–1925):

| After... | Returned to simulation | Returned **and reran** |
| :-- | :-- | :-- |
| Terrain claim (Q15) | 50.9 % | 49.1 % |
| Slope claim (Q16) | 22.6 % | 19.9 % |
| Snapshot image evidence (Q17) | 8.4 % | 7.4 % |
| Slope explanation (Q18) | 4.7 % | 4.1 % |

**LA2 parameter space.** Available parameters in the original model (bold-italic = default in the source) (Wildfire_tasks L1927–1938):

| | Zone 1 | Change | Zone 2 | Change | Zone 3 | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | Mountains | no | Foothills | no | Plains | no |
| Vegetation type | Forest, ***Shrub*** | yes | Forest, ***Shrub***, Grass | yes | Forest, ***Shrub***, Grass | yes |
| Drought level | Medium drought, ***Mild drought***, No drought | yes | same | yes | same | yes |
| Wind speed & direction | ***0*** – 30 mph (yes); 360 degrees, ***North*** (yes) | | | | | |
| Sparks | Up to 3 (yes, location) | | | | | |

Coverage (percent of all 704 students). Source note: "(73.2 % of students ran the simulation at least once; so 73.0 % means almost 100 % of all students who ran any simulation)" (Wildfire_tasks L1940–1968):

| Variable | % |
| :-- | :-- |
| tP_used / tF_used / tM_used (terrain plains / foothills / mountains) | 73.0 / 73.0 / 73.0 |
| vg_used (grass) | 4.5 |
| vs_used (shrub) | 72.3 |
| vf_used (forest) | 7.4 |
| d0_used | 5.5 |
| d1_used | 71.6 |
| d2_used | 9.7 |
| **wind_used** | **12.9** |
| **One spark per zone** | **56.1** |
| One spark ("student % who ever had a run with only one spark overall") | 7.4 |
| Two sparks ("...only two sparks overall") | 34.8 |
| Three sparks ("...three sparks overall (no students ran with more than three sparks)") | 66.5 |

**Correlation analysis** with `claim_score_max` (Wildfire_tasks L1970–2047). Top rows, plus every variable the source bolds, plus the negative tail:

| Variable | r | p |
| :-- | :-- | :-- |
| **ss_taken__from_log** | 0.64 | 0.000 *** |
| **num_unique_claims** | 0.63 | 0.000 *** |
| **sim_pattern** | 0.63 | 0.000 *** |
| d1_used | 0.62 | 0.000 *** |
| vs_used | 0.60 | 0.000 *** |
| tF_used | 0.60 | 0.000 *** |
| tP_used | 0.60 | 0.000 *** |
| tM_used | 0.60 | 0.000 *** |
| three_sparks_used | 0.58 | 0.000 *** |
| S_after_B | 0.57 | 0.000 *** |
| r_after_B | 0.56 | 0.000 *** |
| S_n | 0.56 | 0.000 *** |
| **one_spark_per_zone_used** | 0.54 | 0.000 *** |
| **two_sparks_in_M_used** | 0.43 | 0.000 *** |
| ospz_and_tsiM_used | 0.41 | 0.000 *** |
| r_n | 0.40 | 0.000 *** |
| graph_displayed | 0.24 | 0.000 *** |
| tt | 0.12 | 0.002 ** |
| num_runs_w_wind | -0.07 | 0.050 * |
| num_d2 | -0.08 | 0.024 * |
| wind_used | -0.09 | 0.020 * |
| wind_speed_range | -0.13 | 0.003 ** |
| r_t_ave | -0.13 | 0.002 ** |

- No commentary line precedes this table. The bolding is the only emphasis.
- The claim score here is the two-claim composite defined at L2067: "(2=two correct claims, 1=one correct claim, 0=both incorrect)".
- External reference: "[All correlation results]" links to a Google Sheet (see end of this section). (Wildfire_tasks L2067–2068)

**LA3: Inquiry specific strategy analysis** — first table (Wildfire_tasks L2051–2054), reproduced as in source (the last two rows are run together on one source line):

| Simulation patterns | (%) |
| :-- | :-- |
| No simulation runs | 26.8 |
| Exploration | 10.5 |
| Either three sparks in each zones or two sparks in Mountain zone (one right) | 31.4 |
| Both three sparks in each zone and two sparks in Mountain zone (both right) | 31.3 |

Second table with claim means — "**Significant LA3 variable** predicting making two correct claims: Using ANOVA across simulation patterns" (Wildfire_tasks L2070–2076):

| Simulation patterns | (%) | Claim M | Exp M |
| :-- | :-- | :-- | :-- |
| No simulation runs | 26.8 | 0.30 | (blank) |
| Exploration | 10.5 | 0.96 | (blank) |
| Either three sparks in each zones or two sparks in Mountain zone (one right) | 31.4 | 1.37 | (blank) |
| Both three sparks in each zone and two sparks in Mountain zone (both right) | 31.3 | 1.63 | (blank) |

- Commentary: "**Perfect ANOVA!**" followed by an image (image45; not available in the text export). (Wildfire_tasks L2078–2079)
- The "Exp M" column is empty in the source.

**Claim correctness** (Wildfire_tasks L2055–2065):

| | Correct | Incorrect | No answers |
| :-- | :-- | :-- | :-- |
| Terrain claim (Q15) | 53.4 % | 26.6 % | 20.0 % |
| Slope claim (Q16) | 58.8 % | 20.2 % | 21.0 % |

**Explanation score distribution:** "**(Not YET Scored)** **Slope Explanation:**" — all five levels are listed with blank percentages. NOT DONE. (Wildfire_tasks L2081–2088)

#### Revised task design

There are two layers in the source.

**Layer 1 — edited copy of the original page (tracked-change residue)** (Wildfire_tasks L2098–2150). Old and new wording are interleaved because strikethrough was lost. Recoverable edits:

- Added sentences in the intro: "Fires can occur on any terrain. Wildfires that start in remote areas, like in the mountains, can be difficult to contain." (L2102)
- New instruction, run together with the old one: "In this investigation, you will e**xperiment with the location of sparks in the mountain zone!** Add a spark to the top of one mountain and the bottom of a different mountain. Try increasing the wind speed to see how fire moves in this terrain. Then, run the model." followed immediately by the old "Before you run the model, place one spark in each of the three zones. (Don't make any other changes to the model setup!) ..." (L2104–2105)
- Snapshot moved ahead of the claim: "Q17. Take a snapshot that shows how wildfire spread when it started at the top compared to the bottom of a mountain." (L2120)
- Q16 reworded: "**Based on your snapshot, which spark position created the fastest spreading fire?**" with new options "When the spark was at the bottom of the mountain" / "When the spark was at the top of the mountain", run together with the old options. (L2123–2129)
- Q18 reworded with "Explain" prefix: "Q18. Explain wWhy do you think the fire behaves differently..." (L2135)
- A new question "Q119. **Think about how wildfire spreads through the mountains.** What side of the Fire Triangle does the mountain slope influence?" Options: "1. The amount of Fuel / 2. The amount of Heat / 3. The amount of Oxygen / 4. None of the above". No answer key is marked. (L2137–2142)
- Q15 (terrain ranking) and Q19/Q20 (uncertainty) are still printed in this layer (L2112–2118, L2144–2150); whether they were struck through cannot be told from the export. They do not appear in the "New Wildfire 25" text.

**Layer 2 — "New Wildfire 25"** (Wildfire_tasks L2152–2187). This is the version the feedback table was written for.

> "**The lay of the land**
> Wind and drought are just some of the factors that affect how fast wildfires can spread. **Where a wildfire starts** can also influence the spread of a wildfire.
>
> Use the *Wildfire Explorer* to compare **how the starting location of a fire affects wildfire spread in mountain terrains.** Below, both zones are set to mountain terrain.
> 1. In one zone, place a spark at the top of a mountain.
> 2. In the other zone, place a spark at the bottom of a mountain.
> 3. Run the model and observe what happens.
>
> *Hint A: Open the graph.*
> *Hint B: Try different wind speeds.*"

Default simulation configuration (verbatim):

> "**Wildfire Explorer (NEW)**
> **2 zone model, 2 sparks, North wind at 0 mph**
> **Zone 1: mountains (FIXED), shrub, mild**
> **Zone 2: mountains (FIXED), shrub, mild**"

Cartoon placeholder: "<This is a good place to add a cartoon. Top and bottom of a mountain. And the graph tab.>" (L2172)

New questions:

- "Q15. Take a snapshot that shows the difference in wildfire spread when the fire starts at the top or bottom of the mountain. Make sure the graph is open in your snapshot!"
- "Q16. Based on your snapshot, which spark position created the faster spreading fire?" Options: "1) When the spark was at the bottom of the mountain / 2) When the spark was at the top of the mountain / 3) The fire spreads at equal speeds no matter where on the mountain the spark was placed"
- "**Q17. Explain how wildfires spread differently when the spark starts at the top or bottom of a mountain.**"
  - "(Student) Fire spreads faster uphill because heat from the fire rises and dries out the plants above it. When those plants become dry, they catch fire more easily, so the fire moves more quickly up the mountain."
  - "(Teacher tip) Wildfire spreads more rapidly uphill because heat from combustion rises and **preheats and dries the vegetation upslope**. This reduces the moisture content of the fuel ahead of the fire, lowering the energy required for ignition. As a result, combustion occurs more readily, leading to faster wildfire spread in the uphill direction."

What changed vs original (derived by comparing L1767–1807 with L2156–2187):

- Three-zone model (mountains / foothills / plains) replaced by a **new two-zone model with both zones mountains, terrain FIXED**. The terrain-type investigation and its ranking claim (old Q15) are gone; only the top-vs-bottom investigation remains.
- Old instruction put both sparks in the single mountain zone ("top of one mountain and the bottom of a different mountain"); the new one puts **one spark per zone**, top in one and bottom in the other.
- Snapshot now precedes the claim; the claim is anchored on the snapshot ("Based on your snapshot...").
- Uncertainty items (old Q19, Q20) removed. The Fire Triangle item from Layer 1 is not in the new text.
- Hints added (open the graph; try different wind speeds). Old text forbade other setup changes ("Don't make any other changes to the model setup!").
- The source gives no explicit rationale paragraph for these changes. The supporting evidence it does give is the student-model data above (26.8 % never ran; only 31.3 % produced both target setups; the two-zone design removes the need for two different spark layouts on one page).

**Simulation expectation** (Wildfire_tasks L2189–2196), verbatim:

> "Main:
> - Run the simulation at least once with the correct setup
> - Place one spark at the **bottom of the mountain** in one zone and another spark at the **top of the mountain** in the other zone
> - Do not need to change the drought. If they do, the same drought level should be used for both zones.
> - Do not need to change vegetation type. If they do, the same vegetation type should be used."

**Simulation setting — default vs expected** (the source's column header reads "COrrect (single run)") (Wildfire_tasks L2199–2208):

| | Default Zone 1 | Default Zone 2 | Correct (single run) Zone 1 | Correct (single run) Zone 2 |
| :-- | :-: | :-: | :-: | :-: |
| Terrain | Mountains (fixed) | Mountains (fixed) | Mountains (fixed) | Mountains (fixed) |
| vegetation | shrub | shrub | Shrub (same with z2) | Shrub (same with z1) |
| drought | mild | mild | Mild (same with z2) | Mild (same with z1) |
| Wind speed | 0 | | Any speed | |
| Wind direction | North | | Any direction | |
| Spark, number | (blank) | (blank) | 1 | 1 |
| Spark, location | (blank) | (blank) | Top-bottom | bottom-top |

#### Simulation expectation → feedback categories

**SIMULATION FEEDBACK** table. Column headers in source: "Category | Student Action | Feedback to Student (Initial Coach Mark points to Hazbot) | Visual Feedback | Text to Go with Coach Marks". Bracketed words such as [Okay], [Show me], [Got it!] are button labels as written. (Wildfire_tasks L2210–2220)

| Category | Student Action | Feedback to Student | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation A.k.a. Click button (before they do anything else) | Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! [Okay] | (none) | (none) |
| 2 | Ran the simulation with only one spark | Hazbot: I only see 1 spark. Make sure each zone has a spark! [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Coach mark (no pointer) centered top | 1. Hazbot: **Restart** your model first. (Step 1 of 2) 2. Hazbot: Place one spark in Zone 1 and one spark in Zone 2, then run the model again. (Step 2 of 2) [Got it!] |
| 3 | Ran the simulation with two sparks in the same zone. | Hazbot: I see 2 sparks in the same zone. Let's make sure that each zone has 1 spark! [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Coach mark (no pointer) centered top | 1. Hazbot: **Restart** your model first. (Step 1 of 2) 2. Hazbot: Place one spark in Zone 1 and one spark in Zone 2, then run the model again. (Step 2 of 2) [Got it!] |
| 4 | Ran the simulation with two sparks not at the top and bottom of mountains | Hazbot: Make sure to place one spark at the top of a mountain and one at the bottom! | Arrows pointing to the top and bottom of a mountain on the visual display (one in each zone) | (none) |
| 5 | Ran the simulation with one spark at the top and one at the bottom of the mountain but with different zone setups. | Hazbot: Looks like the two zones are different. Make sure they have the same vegetation and drought! | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Make sure the **conditions are the same** in each zone. (Step 3 of 3) |
| 6 | Ran the simulation with one spark at the top and one at the bottom of the mountain with the same zone setups. | Hazbot: Great job! You're ready to answer the questions below. | *Confetti animation or subtle celebratory visual* | (none) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (none) | (none) |

Derived evaluation order implied by the state descriptions (each row presupposes the previous checks passed): ran? → two sparks present? → one per zone? → one at top and one at bottom? → vegetation and drought equal across zones? → success. Category 100 is the post-success repeat state.

**Simulation Rubric list:** not in source for Task 25 (only Task 33 has one).

#### Notes, open questions, unbuilt ideas

- **Wind direction feedback requested but not built.** The header block says "Simulation feedback should include directions on spark placement and also wind direction going up/down the mountain" (L1763, L2096). The feedback table has spark-placement categories only; wind is "Any speed / Any direction" in the expected setting (L2205–2206) and the only wind support is "Hint B: Try different wind speeds." (L2165).
- **How "top" and "bottom" of a mountain are detected is not in source.** Category 4 presupposes a classifier for spark elevation/position; no threshold, elevation rule or tolerance is given. The visual feedback ("Arrows pointing to the top and bottom of a mountain ... (one in each zone)") implies known reference locations in each zone, but they are not specified. (L2217)
- **Category 4 has no [Show me] button and no coach-mark text**; categories 5 and 6 also carry no button label on the Hazbot line; category 5's last step has no "[Got it!]". (L2217–2219) **[cataloguer observation]**
- **Cartoon is a placeholder**, not a delivered asset: "<This is a good place to add a cartoon. Top and bottom of a mountain. And the graph tab.>" (L2172)
- **Graph use is expected but not checked.** Q15 says "Make sure the graph is open in your snapshot!" and Hint A says to open the graph; `graph_displayed` correlates r = 0.24 with claim score; no feedback category covers the graph. (L2015, L2164, L2174) **[cataloguer observation]**
- **Multiple trials are expected in the original expectations** ("Conduct multiple trials by adjusting spark locations to ensure observed patterns are consistent", L1831) but the revised expectation is "Run the simulation at least once with the correct setup" (L2193) and success fires on a single run.
- **Dropped content:** the terrain-ranking claim (old Q15, 53.4 % correct), the uncertainty pair (old Q19/Q20), and the draft Fire Triangle question "Q119" (no answer key in source). (L2112–2150)
- **Explanation scoring not done**: "(Not YET Scored)" (L2081). The "Exp M" column in the LA3 table is empty. No LLM-scoring note appears in these lines.
- **Snapshot-taking is the single strongest correlate** of claim score (ss_taken__from_log r = 0.64), tied with `num_unique_claims` and `sim_pattern` (0.63). Wind manipulation correlates slightly negatively (wind_speed_range r = -0.13 **). (L1972–1974, L2046)
- Minor inconsistency in the source: "26.0 % did not visit the simulation part" vs "26.8 % did not run any simulation trials" vs "73.2 % of students ran the simulation at least once". (L1894, L1899, L1940)
- Referenced documents (Task 25):
  - "All correlation results" — Google Sheet, ID `1sOqg7ev4txzPYW4Iamvpg2ulCAFp_5u0w_j2zA9r1fY`, `gid=1044252344`: `https://docs.google.com/spreadsheets/d/1sOqg7ev4txzPYW4Iamvpg2ulCAFp_5u0w_j2zA9r1fY/edit?gid=1044252344#gid=1044252344` (L2068)
  - Original Wildfire 25: activity player, sequence 623, `sequenceActivity=activity_11963`, `page=page_147799`, teacher edition (L1765, L2098, L2152)
  - New Wildfire 25 / teacher edition: `https://authoring.concord.org/api/v1/activities/14177.json`, `page=page_162894` (L2153–2154)

---

### Task 32 — Natural Vegetation (grass vs shrub vs forest, three-zone controlled comparison)

#### Task goal & inquiry type

- Original page title: "**Natural Vegetation**". Students "compare the speed of the spread of fire with these vegetation types side by side." (Wildfire_tasks L2231–2238)
- Pre-task "Inquiry expectations" header block (Wildfire_tasks L2222–2229), verbatim:
  > "- Comparing 3 variables, running several experiments
  > - Wizard/setup parameters to compare
  > - How to make multiple systematic experiments?
  >   - Pay attention to setup of multiple experiments
  >
  > Multi-variate investigation and multi-variate reasoning (not simple cov)"
- HSL's narrative classification (Wildfire_tasks L2265–2269): Tasks 23–25 introduced inquiry elements "without imposing a rigid or uniform inquiry structure"; Activity 3 (Tasks 32–35) "adopts a more fixed and consistent structure... four simulation-based inquiry tasks that follow the same sequence—simulation use, claim, snapshot evidence, and explanation. This structure is designed to help students consolidate the scientific experimentation practice through repetition with more and more complexity added to inquiry contexts."
- Task 35's narrative later groups this task with controlled experimentation: "Unlike Tasks **32, 33, and 34**, which emphasize controlled experimentation..." (L3527). No explicit "explanatory" label is attached to Task 32.
- **Tension to note:** the header block calls it "Multi-variate investigation and multi-variate reasoning (not simple cov)" (L2229), whereas the LA3 analysis and the feedback table treat it as a single-run control-of-variables experiment ("Target variable COV", "A single simulation scenario is good enough to provide evidence needed in this task.", L2284, L2485). The source does not reconcile these.

Original task text (Wildfire_tasks L2234–2261):

- "Use Wildfire Explorer to compare the speed of the spread of fire with these vegetation types side by side. **Run an experiment by changing the vegetation type in each zone. Don't forget to open the graph. Make sure to compare all three vegetation types!**"
- Q4: "With which vegetation type did the wildfire spread the fastest?" Options: Grass / Shrubs / Forest / No difference.
- Q5: "Take a snapshot to support your answer. Make sure to take the snapshot with the graph after the fire has spread for several days. **Circle the zone with the most acres burned.** Describe the drawing."
- Q6: "Explain why a wildfire spreads more quickly with the type of vegetation you chose."
- Q7: "How certain are you about your explanation in the previous question?" Options: Very certain / Somewhat certain / Somewhat uncertain / Uncertain.
- Q8: "Explain ways in which you can increase the level of certainty in your explanation."

#### Target student performance

Narrative (Wildfire_tasks L2269–2271), key sentences verbatim:

- "In task 32, students investigate how vegetation type affects the rate of wildfire spread using a three zone wildfire model, all of which have their terrain type fixed as plains. Students are allowed to adjust vegetation type, drought level, wind speed and direction, and spark placement."
- "To be successful, students should assign one vegetation type per zone, using forest, shrub, and grass, with each vegetation type appearing in a different zone. By default, all zones are initially set to grass, so students must change two zones to forest and shrub."
- "The drought level should be set to the same value across all three zones, with mid-level drought used as the default condition. Students do not need to vary drought level for this task, but if they choose to do so, all three zones must be changed to the same drought level."
- "Wind speed and wind direction students choose are not zone-specific variables and affect all three zones. Students can choose any values for wind variables."
- "Students should place a spark in each zone. Spark location generally does not strongly affect wildfire spread in plains terrain; however, because rivers can block fire spread, sparks should be placed at comparable distances from rivers or other features across zones."

**Simulation use expectation** — parameter table (bold-italic = default) (Wildfire_tasks L2273–2282):

| | Zone 1 | Change | Zone 2 | Change | Zone 3 | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | ***Plain*** | no | ***Plain*** | no | ***Plain*** | no |
| Vegetation type | Forest, Shrub, ***Grass*** | yes | Forest, Shrub, ***Grass*** | yes | Forest, Shrub, ***Grass*** | yes |
| Drought level | Medium drought, ***Mild drought***, No drought | yes | same | yes | same | yes |
| Wind speed & direction | ***0*** – 30 mph (yes); 360 degrees, ***North*** (yes) | | | | | |
| Sparks | Up to 3 (yes, location) | | | | | |

Bullets (Wildfire_tasks L2284–2290), verbatim:

- "A single simulation scenario is good enough to provide evidence needed in this task."
- "By default, all zones are initially set to **grass**; students must change two zones to **forest** and **shrub** so that **each zone has a different vegetation type** (grass, shrub, and forest).."
- "**Terrain type** is fixed as **plains across all three zones** and cannot be changed by students."
- "**Drought level** should be set to the same value across all three zones, with **mid-level drought** used as the default condition. Students do not need to vary drought level for this task. If drought level is changed, all three zones must be set to the same value to maintain comparability."
- "Wind speed and wind direction affect all three zones equally, so any values students choose will do it."
- "Students should place **up to one spark in each zone**. Spark locations should be placed at **comparable distances from rivers or other geographical features**, since rivers can block fire spread."

**Data analysis and interpretation expectation** (Wildfire_tasks L2292–2298), verbatim:

- "Collect image-based evidence from the simulation to show wildfire spread across three zones, each with a different vegetation type (Snapshot available). See the figure below."
- "Place one spark in each zone and allow the wildfire to spread for a sufficient period of time."
- "Enable the graph feature to support comparison of wildfire spread rates across the three zones."
- "The slope of acres burnt over time would be steepest for grass, followed by shrub and forest."
- "Or students may notice the area burnt on the simulation visualization is largest for the grass zone, followed by the shrub zone and then the tree zone"

**Claim-explanation expectation** (Wildfire_tasks L2302–2329):

- Claim: "With which vegetation type did the wildfire spread the fastest?" — correct answer marked "X Grass".
- Explanation **Features** (target ideas), verbatim:
  - "Grass is thin and easy to dry out by fire OR easy to burn (as compared to shrub and trees)"
  - "Grass is close together and easy to transfer from one to another as compared to shrub or trees"
  - "Grass contains very little fuel and burns out quickly"
  - "(that is, wildfire spreads fast, not as intense, burns out quickly)"
- **Rubric:** the common 0–4 table.

#### Student model / evidence

**N = 829.** (Wildfire_tasks L2331)

**LA1 descriptive stats** (Wildfire_tasks L2333–2348):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 9.3 min | 10.7 min | 6.3 min | [0, 97.8] |
| Simulation time (S_tt) | 141 s | 203 s | 94 s | [0, 2636] |
| Simulation running time (r_tt) | 39 s | 72 s | 21 s | [0, 1036] |
| Run time per trial (r_t_ave) | 22 s | 41 s | 13 s | [0, 591] |
| Simulation part visits | 1.5 | 1.1 | 1.0 | [0, 8] |
| Simulation runs (trials) | 2.3 | 2.8 | 1.0 | [0, 32] |
| Claim part visits | 1.3 | 0.8 | 1.0 | [0, 6] |
| Explanation text box visits | 1.7 | 3.3 | 1.0 | [0, 91] |

- 85.5 % submitted/took a snapshot; 47.5 % annotated snapshots.
- % who never ran: 16.8 % ("No simulation runs" in LA3, L2482); equivalently "83.2 % is the percentage of students that ran the simulation at least once" (L2377).
- Run-count distribution (once / twice / ...): not in source for Task 32.

**Inquiry element navigation** — "Simulation → claim (Q4) → snapshot image evidence (Q5) → explain (Q6)" (Wildfire_tasks L2353–2363):

| After... | Returned to simulation | Returned **and reran** |
| :-- | :-- | :-- |
| the claim | **38.0 %** | **29.3 %** |
| the image prompt | **18.5 %** | **11.7 %** |
| the explanation | **9.7 %** | **6.0 %** |

**LA2 parameter space** (Wildfire_tasks L2376–2405):

| Variable | % |
| :-- | :-- |
| tP_used | 83.2 |
| tF_used | 0 |
| tM_used | 0 |
| vg_used | 82.8 |
| vs_used | 65.6 |
| vf_used | 65.4 |
| d0_used | 9.4 |
| d1_used | 79.1 |
| d2_used | 15.4 |
| wind_used | 16.9 |
| **Three sparks, e.g. One spark in each zone** | 70.1 |
| Three sparks in any zone | 77.0 |
| Two sparks in any zone | 4.7 |
| One spark in any zone | 11.2 |

**Correlation analysis** with `claim_score_max`. Commentary line preceding the table, verbatim: "**(Finally, num_unique_claims does NOT have the highest correlation! Simulation parameters have the highest correlation!! sim_pattern!!!)**" (Wildfire_tasks L2407–2476)

| Variable | r | p |
| :-- | :-- | :-- |
| **sim_pattern** | 0.65 | 0.000 *** |
| vs_used | 0.61 | 0.000 *** |
| vf_used | 0.58 | 0.000 *** |
| vg_used | 0.54 | 0.000 *** |
| **one_spark_per_zone_used** | 0.54 | 0.000 *** |
| tP_used | 0.53 | 0.000 *** |
| three_sparks_used | 0.52 | 0.000 *** |
| num_O | 0.47 | 0.000 *** |
| num_Oo | 0.47 | 0.000 *** |
| num_OoPp | 0.46 | 0.000 *** |
| **ss_taken__from_log** | 0.46 | 0.000 *** |
| d1_used | 0.43 | 0.000 *** |
| num_wind_speeds | 0.39 | 0.000 *** |
| **num_unique_claims** | 0.38 | 0.000 *** |
| S_n | 0.38 | 0.000 *** |
| graph_displayed | 0.26 | 0.000 *** |
| r_n | 0.21 | 0.000 *** |
| wind_used | 0.15 | 0.000 *** |
| tt | 0.11 | 0.001 *** |
| two_sparks_used (lowest row) | -0.05 | 0.124 |

No significant negative correlations appear in this table.

**LA3: Inquiry specific strategy analysis — Simulation patterns** (Wildfire_tasks L2478–2485), reproduced exactly:

| Simulation patterns | (%) | Claim | Exp M |
| :-- | :-- | :-- | :-- |
| No simulation runs | 16.8 | 0.12 | (blank) |
| Same setup runs throughout | 16.0 | 0.48 | (blank) |
| Other exploration | 15.2 | 0.61 | (blank) |
| Target variable COV (one) | 52.0 | 0.94 | (blank) |

Commentary, verbatim (Wildfire_tasks L2487–2490):

> "A surprisingly large percentage (16.0 %) of students ran the set up with all three zones just the same ("Same setup runs throughout"; however, different runs can use different set ups like wind). A decently large percentage (52 %) of students did the correct COV experiment (Target variable COV: all conditions held the same except the three different vegetation settings in the three zones) at least once."
>
> "ANOVA analysis (not quite perfect, but **nearly perfect**!)" (image62 follows; not available in text export)

Definitions recoverable from that commentary:

- "Same setup runs throughout" = all three zones identical in every run (runs may differ from each other in global settings such as wind).
- "Target variable COV" = "all conditions held the same except the three different vegetation settings in the three zones", achieved "at least once".

**Q4 claim correctness** (Wildfire_tasks L2492–2496): Correct 67.7 %; Incorrect 20.6 %; No answers 11.7 %.

**Explanation score distribution:** "**NOT DONE: Explanation:**" — all levels blank. (Wildfire_tasks L2498–2504)

#### Revised task design

"New Wildfire 32" text (Wildfire_tasks L2506–2575):

> "**Natural Vegetation**
>
> Scientists use computer models to study environmental factors contributing to the increase in large wildfires. One factor is the type of vegetation.
>
> The photos below show three common types of vegetation: grass, shrubs, and forests.
>
> You will use *Wildfire Explorer* to investigate how vegetation can affect wildfire spread.
>
> 1. Set up the model so that each zone has different vegetation. (There are 3 zones in the model and 3 types of vegetation to compare.)
>
> 2. Keep all the other factors in each **zone** ~~stay~~ the same. For example, you can set all three zones to medium drought.
>
> **[CARTOON OF COV]**"

Photo credits listed in the source (Freepik): Grass by bearfotos (`https://www.freepik.com/free-photo/simply-summer-landscape_1246491.htm`); Shrub by Freepik (`https://www.freepik.com/free-photo/bluming-green-fresh-chrysanthemum-abstract-texture_11179427.htm`); Forest by wirestock (`https://www.freepik.com/free-photo/beautiful-scenery-tall-trees-forest_11486517.htm`). (L2526–2533)

Default simulation configuration, verbatim (L2535–2539):

> "**Wildfire Explorer (same as old 32)**
> **3 zone model, 3 sparks, North wind at 0 mph**
> **Zone 1: plains (fixed), grass, mild**
> **Zone 2: plains (fixed), grass, mild**
> **Zone 3: plains (fixed), grass, mild**"

New questions (L2541–2575):

- "Q4. After you run the model, take a snapshot. Make sure the graph is open!"
- "Q5. Which vegetation had the fastest wildfire spread?" Options: "1) Grass / 2) Shrubs / 3) Forest / 4) I didn't see a difference"
- "Q6. Using your observations, explain your answer to the previous question."
  - "(Student) Grass fires spread fastest because grass is thin and light, so it dries out quickly and catches fire easily. Grass also grows close together, so the fire can move quickly from one plant to another. Even though grass burns quickly and doesn't last long, it spreads fast across the ground."
  - "(Teacher Tip) Grass fires spread rapidly because grass has a low fuel moisture content and a high surface-area-to-volume ratio, allowing it to dry and ignite quickly. The close spacing of grass facilitates continuous fuel connectivity, enabling fire to spread efficiently across the landscape. Although grass provides relatively low fuel load and burns out quickly, its physical properties support fast rates of fire spread."
- "Q7. What side of the Fire Triangle does the type vegetation influence? **<have this as a check answer>**"
  - "1) The amount of Fuel" (no feedback text given; this is the option the wrong-answer feedback points to)
  - "2) The amount of Heat" — "Feedback: Think about the differences in the size of the fuel. What catches fire more quickly, a small twig or a large log?"
  - "3) The amount of Oxygen" — same feedback as option 2.
  - "4) Vegetation type does not change Fuel, Heat, or Oxygen" — "Feedback: Incorrect. Remember, grass, trees and shrubs are all fuel for wildfires."
- "Q8. To compare the wildfire spread with different vegetation types, you needed to keep drought and terrain the same in each zone. Why is that important? Explain."
  - "(Student) Drought and terrain are kept the same so that vegetation is the only factor that differs between the zones. This allows differences in wildfire spread due to vegetation rather than other conditions."
  - "(Teacher Tip) To have the wildfire spread is caused by only the vegetation type, other variables should be kept constant. If not, it is difficult to know whether the differences are due to vegetation type or terrain type or drought level."

What changed vs original (comparison of L2234–2261 with L2510–2575):

- **Simulation unchanged** ("same as old 32").
- Instructions rewritten as two numbered steps that state the control-of-variables requirement explicitly ("Keep all the other factors in each zone the same"), plus a planned "[CARTOON OF COV]".
- Order changed from claim → snapshot → explanation to **snapshot → claim → explanation**; the "Circle the zone with the most acres burned" annotation instruction is gone.
- "No difference" option reworded to "I didn't see a difference".
- Uncertainty items (old Q7, Q8) replaced by a Fire Triangle check-answer question (new Q7) and a "why control variables" explanation question (new Q8).
- Supporting evidence in the source for the COV emphasis: 16.0 % ran with all three zones identical; 52 % achieved the target COV; `sim_pattern` is the top correlate of claim score (r = 0.65). No explicit rationale paragraph is given.

**Simulation expectation** (Wildfire_tasks L2577–2585), verbatim:

> "Main:
> - Run at least the simulation at least once with the correct setup
> - Change two zones to **forest** and **shrub**.
> - Do not need to change the drought level. If so, the same drought level should be used for all three zones.
> - Can choose any wind speed and direction
> - Place **up to one spark in each zone**."

**Simulation setting — default vs expected** (Wildfire_tasks L2587–2598):

| | Default Z1 | Default Z2 | Default Z3 | Correct (single run) Z1 | Z2 | Z3 |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| Terrain | Plain (fixed) | Plain (fixed) | Plain (fixed) | Plain (fixed) | Plain (fixed) | Plain (fixed) |
| vegetation | Grass | Grass | Grass | Grass, shrub, forest (one each) | | |
| drought | mild | mild | mild | same | same | same |
| Wind speed | 0 | | | Any | | |
| Wind direction | North | | | Any | | |
| Spark, number | (blank) | (blank) | (blank) | 1 | 1 | 1 |
| Spark, location | (blank) | (blank) | (blank) | (blank) | (blank) | (blank) |

#### Simulation expectation → feedback categories

**SIMULATION FEEDBACK** table. Column headers: "Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks". (Wildfire_tasks L2600–2610)

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! [Okay] | (none) | (none) |
| 2 | Ran the simulation with default setup values only | Hazbot: Looks like you haven't changed the **Setup** yet. I can help! [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the vegetation. Then run the model again. (Step 3 of 3) [Got it!] |
| 3 | Ran the simulation with drought changed but without three different vegetation types assigned (one per zone) | Hazbot: Hmm, I don't see all vegetation types. Let's set the zones to grass, shrub, and forest! [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the vegetation. Then run the model again. (Step 3 of 3) [Got it!] |
| 4 | Ran the simulation with 3 different vegetation types assigned (one in each zone) and different drought levels between zones | **Hazbot:** To compare **vegetation**, make sure the drought level is the same for each zone! | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 3) 2. Hazbot: Now click the Setup button. (Step 2 of 3) 3. Hazbot: Click each zone and make sure the drought is the same. Then run the model again. (Step 3 of 3) [Got it!] |
| 5 | Ran the simulation with 3 different vegetations (one in each zone), same drought, but without one spark in each zone) | **Hazbot:** I don't see any sparks. Add one spark in each zone so you can compare wildfire spread! | 1. Spark button outlined; coach mark points to spark button | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now make sure there is a Spark in each zone. (Step 2 of 3) 3. Hazbot: Run the model again. (Step 3 of 3) [Got it!] |
| 6 | Ran the simulation with 3 different vegetations (one in each zone), same drought, and one spark in each zone | **Hazbot:** Great job comparing three types of vegetation! **You're ready to answer the questions below.** | Confetti animation or subtle celebratory visual | (none) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (none) | (none) |

Derived evaluation order implied by the state descriptions: ran? → anything changed from default? → three distinct vegetation types, one per zone? → drought equal across zones? → one spark in each zone? → success.

**Simulation Rubric list:** not in source for Task 32.

#### Notes, open questions, unbuilt ideas

- **"[CARTOON OF COV]"** is a placeholder (L2524).
- **"<have this as a check answer>"** on new Q7 is an authoring instruction, and option 1 ("The amount of Fuel") has no feedback text in the source (L2556–2569).
- **Category 3's state description is narrower than its message.** It reads "with drought changed but without three different vegetation types"; a run with only one or two vegetation types changed and drought untouched is not literally covered by categories 2 or 3. (L2605–2606) **[cataloguer observation]**
- **Category 5 text/state mismatch.** State is "without one spark in each zone" but the Hazbot text says "I don't see any sparks." The visual-feedback cell lists one step (Spark button) while the coach-mark text has three steps. (L2608) **[cataloguer observation]**
- **"up to one spark in each zone" vs "one spark in each zone".** The expectation bullets say "up to one" (L2290, L2585); the setting table and category 6 require exactly one per zone (L2597, L2609).
- **Spark-location comparability is expected but not checked.** "sparks should be placed at comparable distances from rivers or other features across zones" (L2271, L2290); the setting table's "Spark, location" row is blank and no feedback category addresses it.
- **Default drought wording.** The narrative says "mid-level drought used as the default condition" (L2271, L2288) while the parameter table bolds "Mild drought" as the default and the configuration line says "mild" (L2280, L2537). The revised task text suggests "you can set all three zones to medium drought" (L2522).
- **Graph and run duration are expected but not checked** ("Enable the graph feature", "allow the wildfire to spread for a sufficient period of time", L2295–2296); `graph_displayed` r = 0.26 (L2431).
- **Header block ideas not reflected in the build:** "Wizard/setup parameters to compare" and "How to make multiple systematic experiments?" (L2224–2227). The built feedback accepts a single correct run.
- **Uncertainty items removed** (old Q7/Q8). **Explanation scoring NOT DONE** (L2498).
- Stray edit residue: "~~stay~~" struck through in step 2 (L2522).
- Referenced documents (Task 32):
  - Original Wildfire 32: sequence 623, `sequenceActivity=activity_11964`, `page=page_2` (L2231, L2506)
  - New Wildfire 32 / teacher edition: `https://authoring.concord.org/api/v1/activities/14178.json`, `page=page_162899` (L2507–2508)

---

### Task 33 — Back to Suppression (forest vs forest with suppression)

#### Task goal & inquiry type

- Original page title: "**Back to Suppression**". Driving question: "**How does the spread of wildfire in a forest with wildfire suppression compare to a forest with small debris?**" (Wildfire_tasks L2619–2628)
- Pre-task "Inquiry expectations" header block (Wildfire_tasks L2612–2617), verbatim:
  > "- Hypothesizing about the output–making sense of evidence from the simulation
  >   - Counterintuitive phenomenon
  >   - Observation and reasoning
  > - Noticing that the fire spreads more quickly with suppression–why? Understanding that there is more fuel–why is there more fuel? And, over a longer period, is the fuel live or dead? Dead fuel is dryer and easier to burn."
- Classification: a controlled experiment on one independent variable. "The independent variable is vegetation type, with students assigning *forest with suppression* to one zone and *forest* to the other. All other variables—such as terrain type, drought level, wind speed, and wind direction—should be held constant." (L2677). Grouped with 32 and 34 as "controlled experimentation" at L3527. No explicit "explanatory" label; no REVISE note.
- Why the simulation is necessary: "Because it is not intuitive to students that wildfire spread can be more severe in a forest with long-term fire suppression, students must carry out the simulation experiment to generate evidence and arrive at this claim." (L2679)

Original task text (Wildfire_tasks L2620–2649):

- Background: early-1900s suppression policy; "many forests, grasslands, and shrublands have become overgrown"; "the forest floors have accumulated tons of dead debris"; "the Wildfire Explorer now has a new type of vegetation: forest with suppression."
- "Set-up the Wildfire Explorer to answer this question! Be sure to open the graph before running the model."
- Q9: "**Run the model and compare wildfire spread in the two types of forests.** In which type of forest did the wildfire burn the most acres of land?" Options: Forest with suppression / Regular forest / No difference.
- Q10: "Take a snapshot to support your answer. Make sure to take the snapshot with the graph after the fire has spread for several days. **Circle the zone with the most acres burned.** Describe the drawing."
- Q11: "Explain why you think a wildfire spreads farther with the type of vegetation you chose."
- Q12: "How certain are you about your explanation in Question 12?" (sic; no options listed)
- Q13: "Explain ways in which you could increase your level of certainty."

#### Target student performance

**Dependent variable** (Wildfire_tasks L2679): "wildfire spread, measured using the **slope of the acres-burned-over-time graph**, the **amount of area burned within the same time frame**, and/or the **visualized burned area** in the simulation."

**Simulation use expectation** — parameter table (bold-italic = default) (Wildfire_tasks L2681–2690):

| | Zone 1 | Change | Zone 2 | Change |
| :-- | :-- | :-: | :-- | :-: |
| Terrain type | Plain, Foothills, ***Mountains*** | yes | Plain, Foothills, ***Mountains*** | yes |
| Vegetation type | Forest with suppression, Forest, ***Shrub*** | yes | Forest with suppression, Forest, ***Shrub*** | yes |
| Drought level | Medium drought, ***Mild drought***, No drought | yes | same | yes |
| Wind speed & direction | 0 – 30 mph (yes); 360 degrees, North (yes) | | | |
| Sparks | Up to 2 (yes, location) | | | |

Note in source (L2790–2792): "mountain option has forest with suppression, forest, shrub; foothills and plains options have forest, shrub, and grass".

Bullets (Wildfire_tasks L2693–2701), verbatim:

- "Students use the two-zone model with both zones set to mountain terrain, shrub vegetation, mild drought, wind speed set to zero, and wind direction set to north."
- "Because both zones begin with identical values for the variables, students do not need to change any variables except vegetation type."
- "Assign forest with suppression to one zone and forest (without suppression) to the other."
- "Students may adjust other variables if desired, but only if the same values are applied to both zones to preserve a controlled comparison."
- "Enable the graph feature to compare wildfire spread across zones, using either: The slope of the acres-burned-over-time graph, or The total amount of area burned within the same time frame."
- "Use the visualization to compare burned areas across zones, noting that wildfire spread should appear distinctly different, with one zone showing substantially greater burned area than the other."
- Also from the narrative: "A spark should be placed in each zone at comparable distances from the river to ensure fair comparison." (L2677)

**Data analysis and interpretation expectation** (Wildfire_tasks L2703–2716). "The snapshot image should clearly show the following:"

- "Two **mountain zones**, one set to **forest** and the other set to **forest with suppression**."
- "**Two sparks**, with one spark placed in each zone."
- "A **larger burned area** in the zone with **forest with suppression**."
- "In the graph, a **steeper line** for the zone with **forest with suppression** compared to the line for the zone with forest."
- "Student annotations that clearly mark the **burned area** and/or **graph slope** associated with the zone with wildfire suppression."

**Claim-explanation expectation** (Wildfire_tasks L2720–2742):

- Q9 correct answer marked "X Forest with suppression".
- Q11 "Target ideas", verbatim:
  - "Wildfire suppression involves extinguishing fires as quickly as possible."
  - "Long-term wildfire suppression allows dead vegetation and debris to accumulate on the forest floor."
  - "Accumulated dead vegetation or debris serves as fuel for wildfires."
  - "Increased fuel availability makes wildfires burn more intensely and spread more rapidly."
- Rubric: the common 0–4 table (four target ideas listed; score 4 = "Three target ideas or more").

#### Student model / evidence

**N = 757.** (Wildfire_tasks L2746)

**LA1 descriptive stats** (Wildfire_tasks L2748–2762):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.9 min | 10.7 min | 6.0 min | [0, 69] |
| Simulation time (S_tt) | 107 s | 141 s | 74 s | [0, 1564] |
| Simulation running time (r_tt) | 41 s | 63 s | 24 s | [0, 772] |
| Run time per trial (r_t_ave) | 28 s | 49 s | 16 s | [0, 772] |
| Simulation part visits | 1.3 | 0.9 | 1.0 | [0, 7] |
| Simulation runs (trials) | 1.9 | 2.2 | 1.0 | [0, 17] |
| Claim part visits | 1.3 | 1.6 | 1.0 | [0, 39] |
| Explanation text box visits | 1.6 | 1.9 | 1 | [0, 44] |

- 83.5 % took a snapshot; 41.5 % annotated snapshots.
- % who never ran: 18.2 % (LA3, L2906); "81.8 % of students ran the simulation at least once" (L2795).
- Run-count distribution: not in source.

**Inquiry element navigation** — "Simulation → claim (Q9) → snapshot image evidence (Q10) → explain (Q11)" (Wildfire_tasks L2767–2777):

| After... | Returned to simulation | Returned **and reran** |
| :-- | :-- | :-- |
| the claim | **27.7 %** | **17.8 %** |
| the image prompt | **17.8 %** | **11.0 %** |
| the explanation | **8.3 %** | **5.2 %** |

**LA2 parameter space** (Wildfire_tasks L2794–2824):

| Variable | % |
| :-- | :-- |
| tP_used | 2.2 |
| tF_used | 2.0 |
| tM_used | 81.5 |
| vg_used | 0.7 |
| vs_used | 43.3 |
| vf_used | 56.9 |
| ve_used ("forest with suppression") | 60.2 |
| d0_used | 3.3 |
| d1_used | 77.0 |
| d2_used | 9.9 |
| wind_used | 15.1 |
| **One spark in each zone** | 75.8 |
| Three sparks in any zone | 0 |
| Two sparks in any zone | 78.9 |
| One spark in any zone | 5.8 |

(The sub-heading "Three sparks, one in each zone" at L2819 is a leftover from the three-zone template; this is a two-zone model.)

**Correlation analysis** with `claim_score_max` (no commentary line) (Wildfire_tasks L2826–2900):

| Variable | r | p |
| :-- | :-- | :-- |
| **ss_taken__from_log** | 0.53 | 0.000 *** |
| **sim_pattern** | 0.53 | 0.000 *** |
| **num_unique_claims** | 0.52 | 0.000 *** |
| vf_used | 0.52 | 0.000 *** |
| ve_used | 0.46 | 0.000 *** |
| tM_used | 0.45 | 0.000 *** |
| two_sparks_used | 0.44 | 0.000 *** |
| **one_spark_per_zone_used** | 0.42 | 0.000 *** |
| num_Oo | 0.42 | 0.000 *** |
| num_O | 0.42 | 0.000 *** |
| d1_used | 0.40 | 0.000 *** |
| S_n | 0.36 | 0.000 *** |
| r_n | 0.20 | 0.000 *** |
| graph_displayed | 0.15 | 0.000 *** |
| tt | 0.15 | 0.000 *** |
| num_vs | -0.06 | 0.097 |
| vs_used (only significant negative) | -0.07 | 0.048 * |

**LA3: Inquiry specific strategy analysis — Simulation patterns** (Wildfire_tasks L2902–2909), reproduced exactly:

| Simulation patterns | (%) | Claim | Exp M |
| :-- | :-- | :-- | :-- |
| No simulation runs | 18.2 | 0.23 | (blank) |
| Same setup runs throughout | 19.3 | 0.57 | (blank) |
| Other exploration | 13.3 | 0.52 | (blank) |
| Target variable COV (one) | 49.1 | 0.91 | (blank) |

Commentary, verbatim: "ANOVA analysis: patterns 1, 2 have undistinguishable claim scores, but other pairs are great" (image75 follows). (Wildfire_tasks L2911–2912)

- The source does not say whether "patterns 1, 2" is zero-indexed. The two closest claim means are "Same setup runs throughout" (0.57) and "Other exploration" (0.52), which is consistent with zero-indexing, but that reading is **[cataloguer observation]**, not stated.

**Q9 claim correctness** (Wildfire_tasks L2913–2917): Correct 67.0 %; Incorrect 18.2 %; No answer 14.8 %.

**Q10 Image:** heading only, no data (L2919).

**Explanation score distribution:** "**Q11. NOT DONE: Explanation:**" — all levels blank. (Wildfire_tasks L2921–2927)

#### Revised task design

"New Wildfire 33" text (Wildfire_tasks L2929–2996):

> "**Back to Suppression**
> In Activity 1, you learned that in the early 1900s, the US Forest Service started the practice of **fire suppression**, which is putting out all wildfires as quickly as possible.
>
> Fire suppression has caused many regions to become overgrown. After many years, fallen trees and other plants can also be found on the forest floor. Fire suppression prevents small fires from burning away dead plants and debris."

New pre-simulation items (L2938–2953):

- "Question. Examine the photos. Which type of forest contains more fuel? <THIS IS A CHECK ANSWER>"
  - "1) Both types of forest contain the same amount of fuel" — "Feedback: Incorrect! Look at the photos again! Which photo has more dead, dry wood?"
  - "2) Regular forest" — "Feedback: Incorrect! The forest does contain a lot of trees but they are healthy and alive."
  - "3) Forest with suppression" — "Feedback: Correct! This forest has trees that are alive and healthy but also a lot of extra fuel on the ground."
- "Explain how fire suppression affects the amount of fuel in each forest."
  - "(Student Exemplar) Fire suppression causes more fuel to build up in forests because dead plants and debris are not burned away. Over time, this leads to a larger amount of fuel available for wildfires."

Driving question and setup prompt (L2955–2957):

> "**How does the spread of wildfire in a forest with suppression compared to a forest which might have had small fires in the past?**
>
> Set-up the Wildfire Explorer to answer this question! To represent the years of fire suppression, the *Wildfire Explorer* now has a new type of vegetation: forest with suppression. Open the graph before running the model."

Default simulation configuration, verbatim (L2959–2962):

> "**Wildfire Explorer (same as old 33)**
> **2 zone model, 2 sparks, North wind at 0 mph**
> **Zone 1: mountains, shrub, mild**
> **Zone 2: mountains, shrub, mild**"

(Terrain is not marked "(fixed)" here, unlike Tasks 25, 32 and 34.)

Post-simulation questions (L2964–2996):

- "Q9. **Run the model and compare wildfire spread in the two types of forests.** In which type of forest did the wildfire burn faster? **<have this as a check answer>**" Options: "1) Forest with suppression / 2) Regular forest / 3) I did not see a difference"
- "Q10. Take a snapshot to support your answer. Make sure the snapshot includes a graph showing fire spread over a long time."
- "**Q11. Using evidence from the model, your snapshot, and the photos above, explain why a wildfire likely spreads faster with that forest type.**"
  - "(Student) The simulation shows that the fire spreads faster in the forest with suppression than in the forest without suppression. This is because more dead plants and debris build up on the ground. These dry materials catch fire easily and give the fire more fuel, so it spreads faster."
  - "(Teacher tip) The simulation indicates that wildfire spreads more rapidly in forests with suppression due to increased fuel accumulation. Long-term fire suppression allows dead vegetation and organic debris to build up on the forest floor, increasing the available fuel load. This fuel is typically dry and highly combustible, reducing ignition energy requirements and supporting faster and more intense fire spread."
- "Q12. Think about the impact of wildfire suppression over many years. Which side of the fire triangle does fire suppression increase? **<have this as a check answer>**"
  - "1) The amount of Fuel" — "Feedback: Correct! When fires are suppressed (put out right away), fuel builds up on the forest floor!"
  - "2) The amount of Heat" — "Feedback: Incorrect! While forests with suppression can produce more heat when they burn, the reason the fire is more intense is the amount of fuel."
  - "3) The amount of Oxygen" — "Feedback: Incorrect! Think about the amount of fuel in a forest with a lot of dead trees on the ground."
  - "4) Forest suppression does not change Fuel, Heat, or Oxygen" — "Incorrect! Think about the amount of fuel in a forest with a lot of dead trees on the ground."

What changed vs original (comparison of L2620–2649 with L2933–2996):

- **Simulation unchanged** ("same as old 33").
- Two new pre-simulation items on fuel (a check-answer photo comparison and a short explanation) — these address the header block's "why is there more fuel?" line.
- Driving question reworded ("a forest with small debris" → "a forest which might have had small fires in the past").
- Q9 dependent variable changed from "burn the most acres of land" to "burn faster", and it becomes a check-answer item; "No difference" → "I did not see a difference".
- Q10 drops "Circle the zone with the most acres burned" and "after the fire has spread for several days" → "a graph showing fire spread over a long time".
- Q11 now asks for evidence "from the model, your snapshot, and the photos above".
- Uncertainty items (old Q12, Q13) replaced by a Fire Triangle check-answer item (new Q12).
- No explicit rationale paragraph in the source.

**Simulation expectation** (Wildfire_tasks L2998–3006), verbatim:

> "- Run the model at least once with the correct setup
> - Keep mountains for both zones.
> - Set vegetation type: forest in one zone and forest with suppression in the other.
> - Place **a spark in each zone**.
> - Do not need to change the drought. If so, use the same drought level for both zones.
> - WInd setting does not matter"

**Simulation setting — default vs expected** (Wildfire_tasks L3008–3019):

| | Default Zone 1 | Default Zone 2 | Correct (single run) Zone 1 | Correct (single run) Zone 2 |
| :-- | :-: | :-: | :-: | :-: |
| Terrain | Mountains | Mountains | Mountains | Mountains |
| vegetation | shrub | shrub | forest vs. forest with suppression | |
| drought | mild | mild | Same | |
| Wind speed | 0 | | Any speed | |
| Wind direction | North | | Any direction | |
| Spark, number | (blank) | (blank) | 1 | 1 |
| Spark, location | (blank) | (blank) | (blank) | (blank) |

#### Simulation expectation → feedback categories

**Original "Simulation Rubric"** (a pre-Hazbot scoring list, printed right after the original task text) (Wildfire_tasks L2651–2671), verbatim:

> "**Run the model with FOREST on one side and FOREST with SUPPRESSION on the other**
>
> 0: The student never went to that page
> 1. The student went there but never ran the model
> 2. The student ran the model but not with a spark in all regions
> 3. The student ran one or more experiments with sparks in all regions but all regions were set up the same
> 4. Run one or more experiments with sparks in all regions but not set up with forest on one side and forest with suppression on the other
> 5. Run at least one experiment with sparks in all regions one with forest and one with forest with suppression but also different with respect to some other parameter (not a controlled experiment)
> 6. Run at least one experiment with sparks in all regions and at least two regions different with respect to the target parameter and the same with respect to all other parameters (a controlled experiment with suppression)"

**SIMULATION FEEDBACK** table (Wildfire_tasks L3021–3031):

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! [Okay] | (none) | (none) |
| 2 | Ran the simulation with default setup values only | Hazbot: Looks like you haven't changed the **Setup** yet. I can help! [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the vegetation to **forest** in one zone and **forest** **with suppression** in the other zone. Then run the model again. (Step 3 of 3) [Got it!] |
| 3 | Ran the simulation with other zone setup variables changed but without assigning forest with and without suppression | Hazbot: Don't forget to compare the **two types of forest**. I can help! | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the vegetation to **forest** in one zone and **forest** **with suppression** in the other zone. Then run the model again. (Step 3 of 3) [Got it!] |
| 4 | Ran the simulation with zones with forest and forest w/ suppression, and a spark not placed in each zone | **Hazbot:** I do not see a spark in each zone. Let's put one in each so you can compare wildfire spread. | 1. Spark button outlined; coach mark points to spark button | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now make sure there is a Spark in each zone. (Step 2 of 3) 3. Hazbot: Run the model again. (Step 3 of 3) [Got it!] |
| 5 | Ran the simulation with zones with forest and forest w/ suppression, a spark placed in each zone, but different drought between the zones | **Hazbot:** To compare **forest types**, make sure the drought level is the same in each zone! | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and adjust the drought level. Then run the model again. (Step 3 of 3) [Got it!] |
| 6 | Ran the simulation with zones with forest and forest w/ suppression, a spark in each zone, and same drought | **Hazbot:** Great job! You're ready to answer the questions below. | Confetti animation or subtle celebratory visual | (none) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (none) | (none) |

Derived evaluation order: ran? → anything changed from default? → forest in one zone and forest with suppression in the other? → a spark in each zone? → drought equal across zones? → success.

Mapping between the old 0–6 rubric and the new categories **[cataloguer observation]**: old 0/1 ≈ cat 1; old 2 ≈ cat 4 (but the old rubric checks sparks first, the new table checks vegetation first); old 3 ≈ cat 2; old 4 ≈ cat 3; old 5 ≈ cat 5; old 6 ≈ cat 6. LA3's "Same setup runs throughout" (19.3 %) corresponds to old rubric level 3 and feedback category 2.

#### Notes, open questions, unbuilt ideas

- **Check order differs from Task 32.** Task 32 checks drought (cat 4) before sparks (cat 5); Task 33 checks sparks (cat 4) before drought (cat 5). (L2607–2608 vs L3028–3029) **[cataloguer observation]**
- **No terrain-mismatch category** even though terrain is changeable in this model (L2686) and the expectation says "Keep mountains for both zones." (L3002). Task 35, on the same model, has one (its category 5). The old rubric level 5 covered "different with respect to some other parameter"; the new category 5 covers drought only. **[cataloguer observation]**
- **Spark distance from the river** is expected ("at comparable distances from the river to ensure fair comparison", L2677) but the "Spark, location" row is blank and no category checks it.
- **Category 3 Hazbot line has no [Show me]** although it has a three-step coach sequence; category 4's visual cell lists one step for three text steps. (L3027–3028) **[cataloguer observation]**
- **"<have this as a check answer>" / "<THIS IS A CHECK ANSWER>"** are authoring instructions on three items (L2938, L2965, L2980).
- **The pre-simulation explanation item** ("Explain how fire suppression affects the amount of fuel in each forest.") has a student exemplar but no rubric (L2951–2953).
- **Header-block question not fully built:** "over a longer period, is the fuel live or dead? Dead fuel is dryer and easier to burn." (L2617) — touched by the photo question feedback ("dead, dry wood") but there is no dedicated item.
- **Dependent variable shift** from "most acres" to "faster" (L2635 vs L2965). The LA data (67.0 % correct) were collected on the "most acres" wording.
- Old Q12 refers to itself ("your explanation in Question 12", L2647) — a numbering error in the original.
- **Explanation scoring NOT DONE** (L2921). No LLM-scoring note in these lines.
- Referenced documents (Task 33):
  - Original Wildfire 33: sequence 623, `sequenceActivity=activity_11964`, `page=page_147806` (L2619, L2929)
  - New Wildfire 33 / teacher edition: `https://authoring.concord.org/api/v1/activities/14178.json`, `page=page_162900` (L2930–2931)

---

### Task 34 — Fire Intensity (which vegetation burns most intensely)

#### Task goal & inquiry type

- Original page title: "**Fire Intensity**". "**Use the model to investigate which vegetation type burns most intensely.** Make sure to experiment with all four vegetation types: grass, shrubs, forest, and forest with suppression. Open the graph when you run the model." (Wildfire_tasks L3033–3037)
- No pre-task "Inquiry expectations" header block precedes Task 34.
- **REVISE note at the top of the expectations**, verbatim: "**(REVISE: This is not a cov task; and reflect the task changes in the model)**" (L3072). The narrative that follows was therefore flagged by the author as out of date.
- Reinforced later: "This task is about students NOT controlling factors but exploring the many factors that they already looked at." (L3351)
- Contradiction inside the source: Task 35's narrative still lists Task 34 among tasks "which emphasize controlled experimentation" (L3527), and the LA3 pattern labels for Task 34 are still "Target variable COV (one)" / "(two or more)" (L3319–3320).
- New dependent variable: "students are introduced to **fire intensity** as a dependent variable, representing a different aspect of wildfire behavior than spread rate or burned area. Fire intensity refers to the amount of heat a wildfire produces as it burns. In the *Wildfire Explorer*, fire intensity is represented visually: the burned area is shown in black, while the **red color at the fire front** indicates the most intense part of the wildfire." (L3074)

Original task text (Wildfire_tasks L3034–3068):

- Q14: "Which of the vegetation types below produce intense fires? Check all that apply." Options: Grass / Shrub / Forest / Forest with suppression.
- Q15: "Take a snapshot to support your answer to the previous question. Make sure to take the snapshot with the graph after the fire has spread for at least one day. **Circle the zone where there was a high intensity fire.** Describe the drawing."
- Q16: "**Explain why you think the wildfire burned more intensely in the zone you chose in Question 14.** Use the picture of each vegetation type below as well as your snapshot in your explanation."
- Q17: "Think about your investigation with Wildfire Explorer above. **How do you think fire suppression in the past has affected the intensity of wildfires now?**" Options: "Fire suppression in the past makes fires less intense now." / "...more intense now." / "...does not affect the intensity of wildfires now." / "It is not known whether fire suppression affects the intensity of wildfires now."
- Q18: "How certain are you about your answer in Question 17?" Options: Very certain / Somewhat certain / Somewhat uncertain / Very uncertain.
- Q19: "Explain your level of certainty in Question 18."

#### Target student performance

Narrative (Wildfire_tasks L3076), verbatim:

> "Because fire intensity is not displayed in the graph, students must rely on **careful observation of the simulation visualization** rather than reading values from a graph. Students are expected to run **multiple simulation trials**, since there are four vegetation types to compare and the model includes only three zones at a time. Through repeated trials and visual comparison, students gather evidence to make claims about which vegetation types produce the most intense wildfires."

**Simulation use expectation** — parameter table (bold-italic = default) (Wildfire_tasks L3078–3087):

| | Zone 1 | Change | Zone 2 | Change | Zone 3 | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | ***Mountains*** | no | ***Foothills*** | no | ***Plains*** | no |
| Vegetation type | Forest with suppression, Forest, ***Shrub*** | yes | Forest, ***Shrub***, Grass | yes | Forest, ***Shrub***, Grass | yes |
| Drought level | Medium drought, ***Mild drought***, No drought | yes | same | yes | same | yes |
| Wind speed & direction | ***0*** – 30 mph (yes); 360 degrees, ***North*** (yes) | | | | | |
| Sparks | Up to 3 (yes, location) | | | | | |

Text and bullets (Wildfire_tasks L3089–3097), verbatim:

- "The simulation includes **three zones** with fixed terrain types that cannot be changed by students: **Zone 1 is mountains**, **Zone 2 is foothills**, and **Zone 3 is plains**. Students can change vegetation type in each zone, but the available options depend on the terrain. In the mountain zone, students may choose **forest with suppression**, **forest**, or **shrub**. In the foothills and plains zones, students may choose **forest**, **shrub**, or **grass**."
- "The **drought level** is set to **mild drought** across all three zones and should remain the same for this task. **Wind speed and wind direction** may be adjusted but do not need to be changed, as they affect all zones similarly. Students may place **up to three sparks**, with **one spark placed in each zone**."
- "Because both zones begin with identical values for **drought level**, **wind speed**, and **wind direction**, students do **not need to change these variables** for this task."
- "**Terrain type** is preset and **cannot be changed** by students."
- "Students must change **vegetation type**, testing the four available options: **grass**, **shrub**, **forest**, and **forest with suppression**."
- "Because the model allows comparison of fewer zones than vegetation types, students must run **at least two simulation trials** to examine all four vegetation conditions."
- "Students must observe **fire intensity** using the simulation visualization rather than the graph, attending specifically to the **red color at the wildfire front**, which represents the most intense burning."

(These bullets are the ones covered by the "REVISE" flag; in particular "should remain the same" for drought conflicts with the revised expectation "Can choose any drought", L3474.)

**Data analysis and interpretation expectation** (Wildfire_tasks L3099–3111). "The snapshot image should clearly show the following:"

- "One zone set to **shrub** and another zone set to **forest with suppression**. The remaining zone may be **grass** or **forest**."
- "**Three sparks**, with one spark placed in each zone."
- "A **red wildfire front** in the zone with **forest with suppression** and a **red wildfire front** in the zone with **shrub**, indicating areas of high fire intensity."
- "Student annotations that clearly identify the **red (high-intensity) regions** and label the corresponding vegetation types."

**Claim-explanation expectation** (Wildfire_tasks L3115–3152):

- Q14 correct answers marked: "X Shrub" and "X Forest with suppression" (Grass and Forest unmarked).
- Q16 target ideas, by zone, verbatim:
  - **Zone with Forest with Suppression**
    - "Forests with long-term fire suppression accumulate a **mixture of small and large dead vegetation** on the forest floor."
    - "This accumulated debris is **dry and easy to ignite**, providing abundant fuel."
    - "Larger amounts of fuel burn **longer and at higher temperatures**, producing **greater fire intensity**."
    - "In mountainous terrain, this fuel buildup can contribute to **faster and more intense wildfire behavior**."
  - **Zone with Grass**
    - "Grass has a **small surface area and limited fuel mass**."
    - "Grass fires burn fuel **quickly**, allowing the fire to move fast but **not burn intensely for long**."
    - "Grass fires may spread rapidly across the surface but are **less likely to generate high heat** or sustain intense burning."
    - "Grass fires may not produce enough heat to ignite larger vegetation."
  - **Zone with Shrub**
    - "Shrubs provide **more fuel than grass**, allowing fires to burn **more intensely**."
    - "When shrubs are **dry**, they are easy to ignite and can sustain higher fire intensity."
    - "Closely spaced shrubs allow fire to **spread quickly from plant to plant**, increasing both spread rate and intensity."
- Rubric: the common 0–4 table.
- Q17 answer key: not marked in the source. (The Q17 correct rate is reported at L3345–3349 without stating which option is correct.)

#### Student model / evidence

**N = 660.** (Wildfire_tasks L3154)

**LA1 descriptive stats** (Wildfire_tasks L3156–3171):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.7 m | 9.6 m | 6.1 m | [0, 64.9] |
| Simulation time (S_tt) | 111 s | 120 s | 77 s | [0, 847] |
| Simulation running time (r_tt) | 37 s | 46 s | 23 s | [0, 363] |
| Run time per trial (r_t_ave) | 21 s | 25 s | 15 s | [0, 363] |
| Simulation part visits | 1.5 | 1.3 | 1 | [0, 11] |
| Simulation runs (trials) | 2.4 | 3.5 | 1 | [0, 57] |
| Claim part visits | 1.5 | 1.1 | 1 | [0, 8] |
| Second claim part visits | 1.2 | 0.9 | 1 | [0, 6] |
| Explanation text box visits | 1.4 | 1.0 | 1 | [0, 7] |

- 82 % took a snapshot; 38 % annotated snapshots.
- % who never ran: 20.0 % (LA3, L3316); "80.0 % students ran the simulation at least once" (L3202).
- Median runs = 1, although the task requires at least two runs to cover four vegetation types.

**Inquiry element navigation** — "Simulation → claim (Q14) → snapshot image evidence (Q15) → explain (Q16)" (plus second claim) (Wildfire_tasks L3176–3188):

| After... | Returned to simulation | Returned **and reran** |
| :-- | :-- | :-- |
| the claim | **33.2 %** | **27.0 %** |
| the image prompt | **17.4 %** | **12.7 %** |
| the explanation | **7.6 %** | **5.9 %** |
| the second claim | **5.6 %** | **4.8 %** |

**LA2 parameter space** (Wildfire_tasks L3201–3231):

| Variable | % |
| :-- | :-- |
| tP_used / tF_used / tM_used | 79.8 / 79.8 / 79.8 |
| vg_used | 44.8 |
| vs_used | 76.7 |
| vf_used | 42.6 |
| ve_used ("forest with suppression") | 44.4 |
| d0_used | 2.0 |
| d1_used | 77.4 |
| d2_used | 8.5 |
| wind_used | 14.4 |
| **One spark in each zone** | 68.8 |
| Three sparks in any zone | 75.8 |
| Two sparks in any zone | 3.2 |
| One spark in any zone | 8.5 |

**Correlation analysis** with `claim_score_max`. Commentary preceding the table, verbatim (Wildfire_tasks L3233–3310):

> "This simulation activity was not easy to students, I think. The correlation shows the rise of the "num_unique_claims" to the top while the "sim_pattern" becomes lower in rank. (Remember that the sim_pattern was at the top for the past two activities.)"

| Variable | r | p |
| :-- | :-- | :-- |
| **num_unique_claims** | 0.61 | 0.000 *** |
| **ss_taken__from_log** | 0.53 | 0.000 *** |
| C_num_answers | 0.50 | 0.000 *** |
| C_n | 0.49 | 0.000 *** |
| D_n | 0.45 | 0.000 *** |
| **sim_pattern** | 0.42 | 0.000 *** |
| tP_used | 0.41 | 0.000 *** |
| tF_used | 0.41 | 0.000 *** |
| tM_used | 0.41 | 0.000 *** |
| S_n | 0.41 | 0.000 *** |
| three_sparks_used | 0.40 | 0.000 *** |
| vs_used | 0.40 | 0.000 *** |
| ve_used | 0.37 | 0.000 *** |
| **one_spark_per_zone_used** | 0.36 | 0.000 *** |
| vf_used | 0.34 | 0.000 *** |
| graph_displayed | 0.28 | 0.000 *** |
| vg_used | 0.23 | 0.000 *** |
| r_n | 0.22 | 0.000 *** |
| wind_used | 0.14 | 0.000 *** |
| d2_used | 0.10 | 0.013 * |
| tt | 0.08 | 0.039 * |
| num_d0 (lowest row) | -0.05 | 0.193 |

No significant negative correlations.

**LA3: Inquiry specific strategy analysis — Simulation patterns** (Wildfire_tasks L3312–3322), reproduced exactly:

| Simulation patterns | (%) | Claim Score | Exp M |
| :-- | :-- | :-- | :-- |
| No simulation runs | 20.0 % | 0.8 | (blank) |
| Same setup runs throughout | 3.2 % | 1.7 | (blank) |
| Other exploration | 35.6 % | 1.9 | (blank) |
| Target variable COV (one) | 24.8 % | 2.2 | (blank) |
| Target variable COV (two or more) | 16.4 % | 2.4 | (blank) |

- Claim score definition, verbatim: "Claim Score = Q14 Claim Score (0-3)+ Q17 Claim score (0-1) = 0, 1, 2, 3, 4" (L3322).
- Commentary, verbatim: "ANOVA analysis (groups 1 through 4 are not distinguishable, except the (2, 4) pair)" (image88 follows). (L3324–3325)
- Definitions of "Target variable COV (one)" vs "(two or more)" for this task are **not in source**.

**Q14 claim distribution** (select-all item, scored 0–3) (Wildfire_tasks L3327–3333):

| Level | % |
| :-- | :-- |
| (3) Completely correct | 10.0 % |
| (2) Partially correct (one correct choice only) | 32.4 % |
| (1) Partially incorrect (mixture of correct choices and incorrect choices) | 27.6 % |
| (0) Completely incorrect | 15.2 % |
| (0) No answers | 14.8 % |

**Q15 Image:** heading only, no data (L3335).

**Explanation score distribution:** "**Q16. NOT DONE: Explanation:**" — all levels blank. (Wildfire_tasks L3337–3343)

**Q17 claim** (Wildfire_tasks L3345–3349): Correct 57.9 %; Incorrect 22.1 %; No answers 20.0 %.

#### Revised task design

**Design notes between the student model and the new text** (Wildfire_tasks L3351–3390), verbatim where short:

- "This task is about students NOT controlling factors but exploring the many factors that they already looked at."
- "Add instructions about the scale (red -> yellow)"
- "Have Michael look for color blindness"
- "REMOVE UNCERTAINTY QUESTIONS"
- An intermediate draft of Q14 as a single-select with combined options (the "e" in "intensitye" is edit residue): "Q 14 Which of the vegetation types below produce high intensitye fires (with a red fire front)? Check all that apply." Options: "Grass and Forest / Shrub Only / Forest Only / [x} Shrub and Forest with suppression".
- An intermediate draft of Q15: "Try to create the highest intensity fire that you can! Run the model and pause the model when you see the red (intense) fire front." followed by the old snapshot text, plus a new prompt: "What settings did you select to produce a high intensity fire? Explain why you chose those settings?"
- Q17 draft: "<Add think bubble.>" before the unchanged Q17 stem and options; an image (image89) follows.

**"New Wildfire 34"** text (Wildfire_tasks L3391–3466):

> "**Fire Intensity**
>
> You have learned so much about wildfires. Vegetation, drought, wind, and terrain all impact the speed of wildfire, meaning how quickly wildfires spread.
>
> Another important measure of wildfire is the **intensity** of the fire. Fire intensity measures the amount of heat a wildfire creates as it burns.
>
> **One factor that influences the intensity of a fire is the type of vegetation.** Examine the photos and data about the fuel from the different types of vegetation."

Fuel data table (L3403–3407):

| | A | B | C | D |
| :-- | :-- | :-- | :-- | :-- |
| Fuel Appearance | Thin | Mixed | Thick | Medium |
| Fuel Quantity | Small | Very large | Large | Medium |
| Fuel Spacing | Extremely close | Very close | Medium | Very close |

Pre-simulation check-answer items (list numbering in the source is garbled; options and their feedback are paired below as they appear) (L3409–3431):

- "Question X. Which type of fuel is described in category A? **<Check answer>**"
  - "XGrass" — "Feedback: Correct! In a field like this, there is a lot of grass! And, grass is small and thin."
  - "Shrub" — "Feedback: Incorrect. Shrubs have both small leaves but also woody stems."
  - "Forest" — "Feedback: Look at the table again. Column A describes thin, small fuel! The trees in the forest are large and contain a lot of fuel!"
  - "Forest with Suppression" — "Look at the table again. Column A describes thin, small fuel! The trees in a forest where wildfires have been suppressed have a lot of extra large fuel."
- "Question Y. Which type of fuel is described in category B? **<Check answer>**"
  - "Grass" — "Incorrect! Which photo shows a very large amount of burnable fuel?"
  - "Shrub" — "Incorrect! While shrubs are close together, they have much less fuel than tall trees."
  - "Forest" — "Look at the photos again. There is a lot of fuel in the forest but there is one vegetation type with even more fuel!"
  - "XForest with Suppression" — "Correct! The forest that has experienced wildfire suppression has extra fuel to burn!"

Simulation prompt (L3433–3437):

> "Let's try it!
>
> Now is your chance to experiment with different types of fuel to see which type of fuel burns the most and least intensely. The *Wildfire Explorer* shows fire intensity with color. The brighter the red color, the more intense the fire.
>
> Run the model using various settings to experiment with fire intensity. After conducting several different experiments, answer the questions below."

Default simulation configuration, verbatim (L3439–3443):

> "**Wildfire Explorer (same as old 34)**
> **3 zone model, 3 sparks, North wind at 0 mph**
> **Zone 1: Mountains (fixed), shrub, mild**
> **Zone 2: foothills (fixed), shrub, mild**
> **Zone 3: plains (fixed), shrub, mild**"

Post-simulation questions (L3445–3466):

- "Q14. Based on your experiments, which vegetation type **never** produces high intensity fires? *Hint: If you did not compare all the vegetation types, go back and try it now! <Make it a check answer!>*" Options: "1) Forest with suppression / 2) Forest / 3) Shrub / 4) Grass". **No option is marked correct in the source and no feedback text is given.**
- "Q15. **Try to create the highest intensity fire that you can**! Pause the model when you see a red (intense) fire front and take a snapshot."
- "Q16. Using your snapshot, explain why the vegetation type you chose produced a high intensity fire."
  - Exemplar: "The zone with forest suppression burned the most intensely because it has a lot of dead and dry plants on the ground. These materials catch fire easily and keep burning for a long time, ~~which makes the fire stronger.~~"
  - Exemplar: "The zone with shrubs also burned intensely because shrubs have more fuel than grass and are easy to catch fire when they are dry. Shrubs grow close together, so the fire can spread quickly from one plant to another, ~~making the fire stronger.~~"
- "Q17. A combination of factors can create a high intensity fire. Explain what factors, other than vegetation, can produce a high intensity fire."
  - "Correct responses include: High wind speeds can make the fire more intense because strong winds help the fire spread faster. Placing the spark at the bottom of the mountain makes the fire stronger because fire moves uphill. High drought conditions make the plants drier, so they catch fire more easily and burn more."

What changed vs original (comparison of L3034–3068 with L3395–3466 and the notes at L3351–3390):

- **Simulation unchanged** ("same as old 34").
- Task **reframed from a control-of-variables comparison to open exploration / optimisation**: "Run the model using various settings", "Try to create the highest intensity fire that you can!".
- New pre-simulation fuel table with two check-answer identification items (A = grass, B = forest with suppression).
- Q14 changed from select-all "which produce intense fires" (10.0 % completely correct) to a single-select check-answer "which vegetation type **never** produces high intensity fires".
- Snapshot instruction now tells students to pause at a red fire front; the "graph after ... at least one day" and "Circle the zone" instructions are gone.
- Q17 changed from the suppression-history multiple choice (57.9 % correct) to an open explanation about non-vegetation factors (wind, spark at mountain bottom, drought).
- Uncertainty items (old Q18, Q19) removed, per "REMOVE UNCERTAINTY QUESTIONS".
- Colour description changed from "The red color at the fire front represents the most intense part" to "The brighter the red color, the more intense the fire."
- Stated rationale in source: the REVISE note (L3072), the "NOT controlling factors" note (L3351), and the correlation commentary "This simulation activity was not easy to students, I think." (L3234).

**Simulation expectation** (Wildfire_tasks L3467–3474), verbatim:

> "Main:
> - Run at least two simulation trials to examine all four vegetation conditions. Only two options can be tested in each run.
> - Change vegetation type to test grass, shrub, forest, and forest with suppression.
> - Observe fire intensity using the simulation visualization, attending to the red color at the wildfire front, which represents the most intense burning.
> - Can choose any drought and Wind speed and wind direction to see intense fires."

**Simulation setting — default vs expected** (Wildfire_tasks L3476–3487):

| | Default Z1 | Default Z2 | Default Z3 | Correct (multiple runs) Z1 | Z2 | Z3 |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| Terrain | Mountains (fixed) | Foothills (fixed) | Plains (fixed) | Mountains (fixed) | Foothills (fixed) | Plains (fixed) |
| vegetation | Shrub | Shrub | Shrub | All four vegetation types | | |
| drought | mild | mild | mild | Any | | |
| Wind speed | 0 | | | Any | | |
| Wind direction | North | | | Any | | |
| Spark, number | (blank) | (blank) | (blank) | 1 | 1 | 1 |
| Spark, location | (blank) | (blank) | (blank) | (blank) | (blank) | (blank) |

This is the only task in this range whose success state is defined over **multiple runs** (cumulative coverage) rather than a single correct run.

#### Simulation expectation → feedback categories

**SIMULATION FEEDBACK** table (Wildfire_tasks L3489–3497):

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: Just a friendly reminder, I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! [Okay] | (none) | (none) |
| 2 | Ran the simulation(s) with default setup values only | **Hazbot:** Looks like you haven't changed the **Setup** yet. What conditions do you think will produce a **high intensity fire?** [Show me] | 1. Arrow pointing to the Intensity scale. 2. Restart button outlined; coach mark points to Restart button 3. Setup button outlined; coach mark points to Setup button 4. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the conditions to create a **high intensity fire**. Then run the model again. (Step 3 of 3) [Got it!] |
| 3 | Ran the simulation, *with drought and wind changed* but vegetation unchanged. | **Hazbot: Keep experimenting!** What type of vegetation do you think will produce a **high intensity fire?** [Show me] | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, **Restart** your model. (Step 1 of 3) 2. Hazbot: Now click the **Setup** button. (Step 2 of 3) 3. Hazbot: Click each zone and change the **vegetation**. Then run the model again. (Step 3 of 3) [Got it!] |
| 4 | Ran the simulation two or more times, tested all four vegetation types, and changed drought and winds. | **Hazbot:** Great job! You're ready to answer the questions below. | Confetti animation or subtle celebratory visual | (none) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (none) | (none) |

Only four substantive categories (vs six or seven in the other tasks). **Simulation Rubric list:** not in source for Task 34.

#### Notes, open questions, unbuilt ideas

- **"(REVISE: This is not a cov task; and reflect the task changes in the model)"** (L3072) — the expectations narrative (L3074–3111) has not been rewritten; it still says drought "should remain the same" and frames a controlled comparison. Treat the "Simulation expectation" block at L3467–3474 and the feedback table as the current intent.
- **Unspecified intermediate states.** Between category 3 (vegetation unchanged) and category 4 (two or more runs, all four vegetation types, drought and wind changed) the table defines nothing: e.g. vegetation changed but fewer than four types covered; all four covered but drought/wind never changed; all four covered in... one run is impossible (three zones), but only one run made. No Hazbot text exists for these. (L3495–3496) **[cataloguer observation]**
- **Category 4 requires "changed drought and winds"** while the expectation says "Can choose any drought and Wind speed and wind direction" and the setting table says "Any" (L3474, L3483–3485, L3496). Whether changing drought and wind is mandatory for success is not resolved in the source.
- **"Only two options can be tested in each run."** (L3471) sits beside a three-zone model in which the earlier text says "the model includes only three zones at a time" (L3076). The constraint that does exist in the source: grass is unavailable in the mountain zone and forest with suppression is available only in the mountain zone (L3089).
- **Category 2 visual/text step mismatch:** four visual steps (the first is "Arrow pointing to the Intensity scale.") against three text steps numbered "of 3". No text is given for the intensity-scale arrow. (L3494)
- **"Add instructions about the scale (red -> yellow)"** (L3353) — the new text says only "The brighter the red color, the more intense the fire." (L3435). Task 35's expectations give the code: "low for light orange, medium for orange, and high for red" (L3552). No student-facing scale instructions appear in the new Task 34 text.
- **"Have Michael look for color blindness"** (L3354) — an accessibility check on the intensity colour scale; no outcome recorded.
- **"<Add think bubble.>"** on the draft Q17 (L3377) — not present in the new text, where Q17 was replaced.
- **New Q14 has no answer key or feedback text** despite "<Make it a check answer!>" (L3445–3450). Under the original key (shrub and forest with suppression produce intense fires, L3117–3121) both grass and forest would be "not intense"; which single option is intended as "never" is **not in source**.
- **Draft prompt not carried forward:** "What settings did you select to produce a high intensity fire? Explain why you chose those settings?" (L3373) — the new Q16 asks instead about the vegetation type.
- **Whether a high-intensity (red) front was actually produced is not a feedback state.** The task's goal is to "create the highest intensity fire", and the expectation says "Observe fire intensity ... attending to the red color", but every category is defined on setup and run counts only. (L3452, L3473) **[cataloguer observation]**
- **Graph**: the original says "Open the graph when you run the model" (L3037) although "fire intensity is not displayed in the graph" (L3076); the new text no longer mentions the graph.
- **Struck-through exemplar clauses**: "~~which makes the fire stronger.~~" and "~~making the fire stronger.~~" (L3457, L3459).
- **Evidence the original item was hard:** only 10.0 % completely correct on select-all Q14; `sim_pattern` drops to r = 0.42 while `num_unique_claims` rises to 0.61; ANOVA groups not distinguishable except one pair. (L3234–3240, L3324, L3329)
- **Explanation scoring NOT DONE** (L3337).
- Referenced documents (Task 34):
  - Original Wildfire 34: sequence 623, `sequenceActivity=activity_11964`, `page=page_147807` (L3033, L3391)
  - New Wildfire 34 / teacher edition: `https://authoring.concord.org/api/v1/activities/14178.json`, `page=page_162901` (L3392–3393)

---

### Task 35 — Standing through fire (fire intensity and vegetation survival)

#### Task goal & inquiry type

- Original page title: "**Standing through fire**". Driving question: "**How does the intensity of a wildfire affect the survival of the plants living in the area?** Use the Wildfire Explorer to investigate what happens to different types of vegetation after a wildfire burns through!" (Wildfire_tasks L3499–3504)
- **Explicit classification in the heading:** "Task 35 **(forecasting inquiry type)**" (L3499). This is the only task in this range with an explicit inquiry-type label.
- HSL's justification (Wildfire_tasks L3527), verbatim:
  > "Unlike Tasks **32, 33, and 34**, which emphasize controlled experimentation using the *Wildfire Explorer*, **Task 35** focuses on generating and comparing **emergent outcomes** across different wildfire scenarios. In this task, there is no single, clearly defined dependent variable—such as acres burned, graph slope, or fire intensity indicated by the red wildfire front. Instead, students explore how different combinations of conditions give rise to qualitatively different wildfire outcomes. As such, this task can be considered as forecasting inquiry creating and understanding a case-based scenario a scenario concerning vegetation survival). Finding a combination of factors leading to vegetation survival, rather than an universal and abstract relationship between a single factor and a defined measurable dependent variable."
- Summary sentence (L3533): "Overall, Task 35 engages students in exploratory, scenario-based inquiry that emphasizes emergent patterns and qualitative comparison rather than controlled measurement, extending students' understanding of wildfire behavior beyond single-variable experimentation."
- No pre-task "Inquiry expectations" header block; no REVISE note. One parenthetical on the claim section: "**Claim-explanation expectation (may add uncertainty related prompts)**" (L3566).
- **Tension to note:** despite the "forecasting" classification, the revised task and its feedback table are a two-zone controlled comparison (forest vs forest with suppression, same drought, same terrain, one spark each), and the new q23 explicitly asks why drought and terrain must be the same. See "Revised task design".

Original task text (Wildfire_tasks L3501–3523):

- Intro: "When fires are more intense, like the wildfires that burn in forests that have experienced 100 years of wildfire suppression, they burn at much higher temperatures."
- Q20: "Run the model. **What do you notice about the vegetation in the black (burned) area in the forest with suppression versus the regular forest?**"
- Q21: "Take a snapshot and circle the places in the burned forest that have trees that survived the wildfire. Describe the drawing."
- Q22: "Under what fire intensity conditions can some forest vegetation survive? Select all that apply." Options: Low intensity fires / Medium intensity fires / High intensity fires / None of the above.
- Q23: "Explain how some trees in forests can survive wildfires."

#### Target student performance

Narrative (Wildfire_tasks L3529–3531), verbatim:

- "In this investigation, students create wildfires with **varying levels of intensity** and observe whether some patches of vegetation—represented by **small green dots**—survive after the wildfire burns out. The simulation uses a **two-zone model** with **mountain terrain set as the default**. Students may change terrain type, vegetation type, drought level, and wind speed and direction. They may place **up to two sparks**, one in each zone, to initiate wildfire spread."
- "To generate wildfires of different intensities, students must strategically adjust vegetation types based on what they learned in earlier tasks. For example, **shrub** and **forest with suppression** tend to produce more intense fires than **forest** or **grass**. If students have difficulty getting a fire to spread in a zone with forest, they may need to increase the **drought level** and set a **higher wind speed**. Evidence in this task comes from observing **vegetation survival**, where green dots surrounded by blackened areas indicate vegetation that has survived the wildfire. For instance, grass burns quickly and easily, while trees may survive grass fires under certain conditions."

**Simulation use expectation** — parameter table (bold-italic = default) (Wildfire_tasks L3535–3544):

| | Zone 1 | Change | Zone 2 | Change |
| :-- | :-- | :-: | :-- | :-: |
| Terrain type | Plain, Foothills, ***Mountains*** | yes | Plain, Foothills, ***Mountains*** | yes |
| Vegetation type | Forest with suppression, Forest, ***Shrub*** | yes | Forest with suppression, Forest, ***Shrub*** | yes |
| Drought level | Medium drought, ***Mild drought***, No drought | yes | same | yes |
| Wind speed & direction | ***0*** – 30 mph (yes); 360 degrees, ***North*** (yes) | | | |
| Sparks | Up to 2 (yes, location) | | | |

Text and bullets (Wildfire_tasks L3546–3553), verbatim:

- "The simulation includes two zones, with mountain terrain set as the default for both. Students may change the terrain type; however, the available vegetation options depend on the selected terrain. In mountain terrain, students may choose forest with suppression, forest, or shrub. In foothills and plains, students may choose forest, shrub, or grass."
- "For this task, the drought level is set to mild drought in both zones and should remain the same across zones to ensure comparability. Wind speed and wind direction may be adjusted if needed but do not need to be changed, as they affect both zones equally. Students may place up to two sparks, with one spark placed in each zone, to initiate wildfire spread."
- "Because both zones begin with identical values for **drought level**, **wind speed**, and **wind direction**, students do **not need to change these variables** for this task."
- "**Terrain type** is initially preset as **mountains**, which provides three vegetation options—**forest with suppression**, **forest**, and **shrub**—with **grass not available**. To investigate grass, students must change the terrain type in at least one trial."
- "Students must change **vegetation type**, testing all four available options: **grass**, **shrub**, **forest**, and **forest with suppression**, across one or more trials."
- "Students must create and observe **fire intensity** using the **simulation visualization** rather than the graph, attending specifically to the **red color at the wildfire front**, which represents the most intense burning. The intensity of the fire has color codes: low for light orange, medium for orange, and high for red."
- "In addition, students should identify whether **patches of green vegetation** remain within the burned area after the wildfire stops, indicating vegetation that survived the fire."

**Data analysis and interpretation expectation** (Wildfire_tasks L3555–3562):

- Q20 expected observation, verbatim: "The burned area in the forest vegetation type has green dots left after the fire has passed through."
- Q21: snapshot with surviving trees circled (figure image94; not available in text export).

**Claim-explanation expectation (may add uncertainty related prompts)** (Wildfire_tasks L3566–3597):

- The Task 34 question is reprinted here as "Q 17. **How do you think fire suppression in the past has affected the intensity of wildfires now?**" with its four options; no answer marked. (L3568–3573)
- Q22 correct answers marked: "XLow intensity fires" and "XMedium intensity fires" (High intensity / None of the above unmarked).
- Q23 model answer, verbatim: "In low and medium intensity fires, the fire does not burn all the way through or up a tree trunk. If a fire only scars the bark and does not reach the upper crown of the tree, where all of the leaves are, it is possible for the tree to survive."
- **Target ideas**, verbatim:
  - "**Fire intensity affects the extent of damage to vegetation.** Low- and medium-intensity fires do not burn all parts of a tree, indicating that fire intensity determines how much of the vegetation is affected."
  - "**Partial burning does not necessarily kill trees.** If a fire only scorches or scars the bark and does not fully burn through the tree trunk, the tree may survive the wildfire."
  - "**Damage to the tree crown is critical for tree survival.** Trees are more likely to survive when the fire does not reach the upper crown (where the leaves are)," (sentence ends with a comma in the source)
- Rubric: the common 0–4 table.

#### Student model / evidence

**N = 588.** (Wildfire_tasks L3599)

**LA1 descriptive stats** (Wildfire_tasks L3601–3615):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.0 m | 11.2 m | 4.2 m | [0, 71.7] |
| Simulation time (S_tt) | 72 s | 105 s | 46 s | [0, 1408] |
| Simulation running time (r_tt) | 32 s | 56 s | 16 s | [0, 653] |
| Run time per trial (r_t_ave) | 24 s | 44 s | 15 s | [0, 653] |
| Simulation part visits | 1.1 | 0.9 | 1 | [0, 5] |
| Simulation runs (trials) | 1.9 | 8.4 | 1 | [0, 202] |
| Claim part visits | 1.3 | 0.8 | 1 | [0, 5] |
| Explanation text box visits | 1.2 | 0.8 | 1 | [0, 4] |

- 78.2 % took a snapshot; 35.2 % annotated snapshots.
- % who never ran: 24.8 % (LA3, L3755); "75.2 % of students did at least one simulation run" (L3646).
- The run-count maximum of 202 (SD 8.4 around a mean of 1.9) is an extreme outlier in the source data.

**Inquiry element navigation** — "Simulation → observation (Q20) → snapshot image evidence (Q21) → claim (Q22) → explain (Q23)" (Wildfire_tasks L3620–3632):

| After... | Returned to simulation | Returned **and reran** |
| :-- | :-- | :-- |
| the observation | **22.4 %** | **15.8 %** |
| the image prompt | **10.4 %** | **7.5 %** |
| the claim | **4.3 %** | **2.6 %** |
| the explanation | **2.2 %** | **1.2 %** |

**LA2 parameter space** (Wildfire_tasks L3645–3675):

| Variable | % |
| :-- | :-- |
| tP_used | 1.4 |
| tF_used | 2.9 |
| tM_used | 74.5 |
| vg_used | 0.9 |
| vs_used | 42.2 |
| vf_used | 50.2 |
| ve_used ("forest with suppression") | 52.0 |
| d0_used | 1.5 |
| d1_used | 70.9 |
| d2_used | 7.5 |
| wind_used | 12.8 |
| **One spark in each zone** | 67.0 |
| Three sparks in any zone | 0 |
| Two sparks in any zone | 71.3 |
| One spark only in any zone | 4.9 |

Grass was used by 0.9 % of students although the expectations say students "must change" vegetation to test "all four available options" and "To investigate grass, students must change the terrain type in at least one trial" (L3550–3551).

**Correlation analysis** with `claim_score_max`. Commentary line, verbatim: "**ss_taken(__from_log) gives the highest correlation!**" (Wildfire_tasks L3677–3749)

| Variable | r | p |
| :-- | :-- | :-- |
| **ss_taken__from_log** | 0.81 | 0.000 *** |
| C_n | 0.63 | 0.000 *** |
| I_n | 0.59 | 0.000 *** |
| tM_used | 0.58 | 0.000 *** |
| X_n | 0.57 | 0.000 *** |
| two_sparks_used | 0.55 | 0.000 *** |
| **num_unique_claims** | 0.53 | 0.000 *** |
| **sim_pattern** | 0.53 | 0.000 *** |
| d1_used | 0.53 | 0.000 *** |
| num_wind_speeds | 0.51 | 0.000 *** |
| **one_spark_per_zone_used** | 0.49 | 0.000 *** |
| S_n | 0.40 | 0.000 *** |
| ve_used | 0.39 | 0.000 *** |
| vf_used | 0.38 | 0.000 *** |
| vs_used | 0.25 | 0.000 *** |
| graph_displayed | 0.17 | 0.000 *** |
| r_n | 0.08 | 0.060 |
| tt | 0.05 | 0.184 |
| vg_used | 0.05 | 0.204 |
| r_t_ave (lowest row) | -0.09 | 0.061 |

No significant negative correlations. Number of runs (`r_n`) is not significantly related to claim score in this task.

**LA3: Inquiry specific strategy analysis — Simulation patterns** (Wildfire_tasks L3751–3759), reproduced exactly:

| Simulation patterns | (%) | Claim | Exp M |
| :-- | :-- | :-- | :-- |
| No simulation runs | 24.8 | 1.1 | (blank) |
| Same setup runs throughout | 4.4 | 2.5 | (blank) |
| Other exploration | 26.5 | 2.6 | (blank) |
| Target variable COV (once) | 35.4 | 2.7 | (blank) |
| Target variable COV (twice or more) | 8.8 | 2.9 | (blank) |

Commentary, verbatim: "ANOVA analysis (No distinguishing among those groups that ran the simulation.)" (image101 follows). (L3761–3762)

- What "Target variable COV" means for this task (presumably forest vs forest with suppression) is **not defined in source**.

**Claim distribution** — printed under the heading "**Q9 Claim:**" (a leftover label; the scored item is the select-all Q22, scored 0–3) (Wildfire_tasks L3763–3769):

| Level | % |
| :-- | :-- |
| (3) Completely correct | 73.8 % — "(A great percentage!! Despite the "select all that apply" type!!)" |
| (2) Partially correct (one correct choice only) | 4.3 % |
| (1) Partially incorrect (mixture of correct choices and incorrect choices) | 0.3 % |
| (0) Completely incorrect | 1.7 % |
| (0) No answers | 19.9 % |

**"Q10. Image"**: heading only, no data (L3771).

**Explanation score distribution:** "**Q11. NOT DONE: Explanation:**" (leftover label; refers to Q23) — all levels blank. (Wildfire_tasks L3773–3779)

Reading of the evidence **[cataloguer observation]**: among students who answered, the claim was almost always right regardless of what they did in the simulation (claim means 2.5–2.9 across all groups that ran; ANOVA cannot separate them), and the dominant correlate is simply whether a snapshot was taken (r = 0.81). Simulation-setup rules therefore have much weaker empirical support as predictors of the claim here than in Tasks 25, 32 and 33.

#### Revised task design

"New Wildfire 35" text (Wildfire_tasks L3781–3823). A stray line "**&mode=teacher-edition**" precedes it (L3785).

> "**Standing through fire**
> When fires are more intense, they burn at much higher temperatures. Wildfires that burn in forests that have experienced 100 years of wildfire suppression have more fuel and can have high intensity fires.
>
> In contrast, the photo to the right shows a low intensity fire that was part of a controlled burn to clear out extra fuel on the forest floor.
>
> **How does the intensity of a wildfire affect the survival of the plants living in the area?**
>
> Use the Wildfire Explorer to investigate what happens to different types of vegetation after a wildfire burns through!
>
> 1) Set one zone to forest with suppression.
> 2) Set the other zone to forest.
> 3) Place a spark in each zone and run the model."

Default simulation configuration, verbatim (L3800–3803):

> "**Wildfire Explorer (same as old 35)**
> **2 zone model, 2 sparks, North wind at 0 mph**
> **Zone 1: mountains, shrub, mild**
> **Zone 2: mountains, shrub, mild**"

New questions (L3805–3823):

- "Q20. Run the model. Take a snapshot and **circle** the places in the burned forest that have trees that survived the wildfire. *Hint: If there are green areas surrounded by black, that means that the trees in that area were not completely burned.*"
- "Q21. Look closely at the burned (black) areas of the map to find small green areas where trees did not completely burn. Which forest type has more areas where trees survived the fire?" Options: "1) The forest with suppression has more areas where trees survived the fire / 2) The regular forest has more areas has more areas where trees survived the fire / 3) Both forests have equal areas where trees survived" (no option marked correct; the expected observation at L3559 is that the regular forest has green dots left).
- "Q22. Based on your investigation, explain the relationship between fire intensity and tree survival."
  - Exemplar: "In low and medium intensity fires, the fire does not burn all the way through or up a tree trunk. If a fire only scars the bark and does not reach the upper crown of the tree, where all of the leaves are, it is possible for the tree to survive."
  - "(Teacher tip) In low- and medium-intensity fires, the fire does not burn the whole tree. Trees contain moisture, and it takes a lot of heat to dry them out completely. If the fire is not intense enough, it may only damage the bark and not reach the top of the tree where the leaves are. When the tree still has moisture and its leaves are not burned, it can survive. So, the intensity and length of wildfire exposure determines whether trees can survive or burn completely."
- "q23. To best compare the impact of the wildfire on forests with and without wildfire suppression, it is important to set the drought and terrain in each zone the same. Explain why this is important."
  - "(middle school) If the drought or terrain are different, that could also change how the wildfire spreads. Then it would be hard to tell if the differences were caused by the forest type or by the other conditions."
  - "(teacher tip) It is important to keep the drought and terrain the same so students can make a fair comparison between forests with and without wildfire suppression. If drought or terrain are different, those factors could also affect how the wildfire spreads and burns. Keeping those conditions the same helps show that any differences in wildfire behavior are caused by the type of forest fuel."

What changed vs original (comparison of L3501–3523 with L3787–3823):

- **Simulation unchanged** ("same as old 35").
- **Setup is now prescribed in three numbered steps** (forest with suppression in one zone, forest in the other, a spark in each). The original gave no setup instruction, and the expectations narrative called for testing all four vegetation types across intensities.
- New context photo of a low-intensity controlled burn.
- Old open observation item (Q20) folded into the snapshot item with a hint about green areas surrounded by black.
- Old select-all intensity claim (Q22; 73.8 % completely correct) replaced by a three-option comparison of forest types (new Q21).
- Explanation re-aimed from "how some trees in forests can survive wildfires" to "the relationship between fire intensity and tree survival".
- New control-of-variables reflection item (q23).
- The net effect is that the revised task is a controlled two-condition comparison, which sits uneasily with the "forecasting inquiry type" label and the "emergent outcomes" narrative. The source does not comment on this.

**Simulation Expectation** (Wildfire_tasks L3827–3835), verbatim:

> "- Run the model at least once with the correct setup.
> - Set vegetation type: one for forest and the other for forest with suppression
> - Place two sparks, one in each zone.
> - Do not need to change the drought. If so, drought should be the same across zones.
> - Wind setup does not matter.
> - Observe intense fire represented in the"red" color.
> - Identify, as a sign of vegetation survival, green patches within the burned area after the wildfire stops."

**Simulation Setting — default vs expected** (Wildfire_tasks L3837–3848):

| | Default Zone 1 | Default Zone 2 | Correct (single run) Zone 1 | Correct (single run) Zone 2 |
| :-- | :-: | :-: | :-: | :-: |
| Terrain | Mountains | Mountains | Mountains | Mountains |
| vegetation | shrub | shrub | Forest vs. forest with suppression | |
| drought | mild | mild | Same | |
| Wind speed | 0 | | Any speed | |
| Wind direction | North | | Any direction | |
| Spark, number | (blank) | (blank) | 1 | 1 |
| Spark, location | (blank) | (blank) | (blank) | (blank) |

The default and expected settings are identical to Task 33's (L3010–3019); only the questions and the feedback table differ.

#### Simulation expectation → feedback categories

**Simulation feedback** table (heading in lower case in the source) (Wildfire_tasks L3850–3861):

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation | **Hazbot:** You haven't run the model yet. Run it before answering the questions. | (none) | (none) |
| 2 | Ran the simulation with default setup values only | **Hazbot:** Looks like you haven't changed the **Setup** yet to compare forest types. | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Next button on the Setup panel outlined; coach mark points to Next button 4. Wind section of Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 4) 2. Hazbot: Now click the Setup button. (Step 2 of 4) 3. Hazbot: Set one zone to forest and the other zone to forest with suppression. (Step 3 of 4) 4. Run the model again. (Step 4 of 4) [Got it!] |
| 3 | Ran the simulation *with terrain, drought or wind changed* but without assigning forest with and without suppression to each zone | **Hazbot:** Let's focus on forests with and without suppression in the vegetation settings. | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Next button on the Setup panel outlined; coach mark points to Next button 4. Wind section of Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 4) 2. Hazbot: Now click the Setup button. (Step 2 of 4) 3. Hazbot: Set one zone to forest and the other zone to forest with suppression. (Step 3 of 4) 4. Run the model again. (Step 4 of 4) [Got it!] |
| 4 | Ran the simulation with forest and forest with suppression assigned but with different drought levels between the zones | **Hazbot:** To compare forest types, make sure the both zones have the **same** **drought level**! | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 3) 2. Hazbot: Now click the Setup button. (Step 2 of 3) 3. Hazbot: Click each zone and make sure the drought is the same. Then run the model again. (Step 3 of 3) [Got it!] |
| 5 | Ran the simulation with forest with and without suppression assigned but different terrains between the zones | **Hazbot:** To compare forest types, make sure both zones have **mountains**. | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 3) 2. Hazbot: Now click the Setup button. (Step 2 of 3) 3. Hazbot: Click each zone and make sure the terrain is the same. Then run the model again. (Step 3 of 3) [Got it!] |
| 6 | Ran the simulation with forest with and without suppression, same drought and terrain types between zones, but without a spark in each zone | **Hazbot:** I don't see a spark in both zones. Add one spark to each so you can compare wildfire spread. | 1. Restart button outlined; coach mark points to Restart button 2. Coach mark (no pointer) centered top 3. Spark button outlined | 1. Hazbot: First, Restart your model. (Step 1 of 2) 2. Hazbot: Place one spark in Zone 1 and one spark in Zone 2, then run the model again. (Step 2 of 2) [Got it!] |
| 7 | Ran the simulation with forest with and without suppression, same drought and terrain between zones, and a spark in each zone | **Hazbot:** Great job! You're ready to answer the questions below. | Confetti animation or subtle celebratory visual | (none) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (none) | (none) |

Derived evaluation order: ran? → anything changed from default? → forest in one zone and forest with suppression in the other? → drought equal? → terrain equal (both mountains)? → a spark in each zone? → success. This is the longest ladder in the range (seven categories plus 100).

**Simulation Rubric list:** not in source for Task 35.

#### Notes, open questions, unbuilt ideas

- **"(may add uncertainty related prompts)"** on the claim-explanation expectation heading (L3566) — no uncertainty prompts exist in the original or the new Task 35 text. This runs opposite to Task 34's "REMOVE UNCERTAINTY QUESTIONS" (L3390).
- **Classification vs build.** Labelled "forecasting inquiry type" (L3499) and described as "exploratory, scenario-based inquiry" (L3533), but the revised task and feedback ladder are a prescribed controlled comparison, and new q23 asks why drought and terrain must be held the same. The expectations bullets requiring all four vegetation types and a terrain change to reach grass (L3550–3551) are not reflected in the simulation expectation, setting table or feedback (only 0.9 % ever used grass).
- **Observation goals are stated but not checked.** "Observe intense fire represented in the "red" color" and "Identify ... green patches within the burned area after the wildfire stops" (L3834–3835) have no feedback category; nothing checks that the run continued until the fire stopped. **[cataloguer observation]**
- **Category 1 wording differs** from the other four tasks ("You haven't run the model yet. Run it before answering the questions." vs "I will analyze your model after you run it. **Scroll up**..."), and has no [Okay] button. Categories 2 and 3 have no [Show me] on the Hazbot line despite four-step coach sequences. (L3854–3856)
- **Visual/text step mismatches.** Categories 2 and 3: visual step 3 is "Next button on the Setup panel" and step 4 is "Wind section of Setup panel outlined", while text step 3 is about setting forest types and step 4 is "Run the model again." Category 6: three visual items against two text steps. (L3855–3856, L3859)
- **Category 5 wording**: the Hazbot line says "make sure both zones have **mountains**" while its step 3 says "make sure the terrain is the same" (L3858). Forest with suppression is only available in mountain terrain (L3546), so "the same" and "mountains" coincide only if the suppression zone is unchanged.
- **Check order differs again**: Task 35 is drought → terrain → sparks; Task 33 (same model, same target setup) is sparks → drought with no terrain check; Task 32 is drought → sparks. (L3857–3859, L3028–3029, L2607–2608) **[cataloguer observation]**
- **Leftover labels**: the LA sub-heading "Three sparks, one in each zone" on a two-zone model (L3670), "Q9 Claim" / "Q10. Image" / "Q11" for what are Q22/Q21/Q23 (L3763–3773), and a Task 34 question ("Q 17") inside Task 35's claim expectation (L3568–3573). The Task 35 student model appears to have been built on the Task 33/34 template.
- **New Q21 has no answer key or feedback text** and contains a duplicated phrase ("has more areas has more areas") (L3811).
- **Third target idea ends mid-sentence** with a comma (L3589).
- **Explanation scoring NOT DONE** (L3773). No LLM-scoring note in these lines.
- **Low revisit rates**: only 22.4 % returned to the simulation after the first response, and 2.2 % after the explanation — the lowest in this range (L3623–3627).
- Referenced documents (Task 35):
  - Original Wildfire 35: sequence 623, `sequenceActivity=activity_11964`, `page=page_148420` (L3499, L3781)
  - New Wildfire 35 / teacher edition: `https://authoring.concord.org/api/v1/activities/14178.json`, `page=page_162902` (L3782–3783)

---

### Cross-task summary tables for tasks 25–35 (compiled from the per-task citations above)

**Student-model headline numbers**

| | T25 | T32 | T33 | T34 | T35 |
| :-- | :-- | :-- | :-- | :-- | :-- |
| N | 704 | 829 | 757 | 660 | 588 |
| Task time M / median | 7.6 / 4.9 min | 9.3 / 6.3 min | 8.9 / 6.0 min | 8.7 / 6.1 m | 8.0 / 4.2 m |
| Simulation time M / median | 88 / 67 sec | 141 / 94 s | 107 / 74 s | 111 / 77 s | 72 / 46 s |
| Sim visits M / median | 1.5 / 2.0 | 1.5 / 1.0 | 1.3 / 1.0 | 1.5 / 1 | 1.1 / 1 |
| Runs M / median | 2.1 / 2.0 | 2.3 / 1.0 | 1.9 / 1.0 | 2.4 / 1 | 1.9 / 1 |
| % never ran | 26.8 | 16.8 | 18.2 | 20.0 | 24.8 |
| % took snapshot | 76.6 | 85.5 | 83.5 | 82 | 78.2 |
| % annotated snapshot | 43.2 | 47.5 | 41.5 | 38 | 35.2 |
| Returned to sim after first response | 50.9 | 38.0 | 27.7 | 33.2 | 22.4 |
| ...and reran | 49.1 | 29.3 | 17.8 | 27.0 | 15.8 |
| wind_used % | 12.9 | 16.9 | 15.1 | 14.4 | 12.8 |
| One spark per zone % | 56.1 | 70.1 | 75.8 | 68.8 | 67.0 |
| Target pattern % (LA3 top row/s) | 31.3 (both right) | 52.0 | 49.1 | 24.8 + 16.4 | 35.4 + 8.8 |
| Top correlate of claim score | ss_taken__from_log 0.64 | sim_pattern 0.65 | ss_taken__from_log 0.53 (tied with sim_pattern 0.53) | num_unique_claims 0.61 | ss_taken__from_log 0.81 |
| sim_pattern r | 0.63 | 0.65 | 0.53 | 0.42 | 0.53 |
| ANOVA comment | "Perfect ANOVA!" | "not quite perfect, but nearly perfect!" | "patterns 1, 2 have undistinguishable claim scores, but other pairs are great" | "groups 1 through 4 are not distinguishable, except the (2, 4) pair" | "No distinguishing among those groups that ran the simulation." |
| Main claim correct % | terrain 53.4; slope 58.8 | 67.7 | 67.0 | Q14 completely correct 10.0; Q17 57.9 | 73.8 completely correct |
| Explanation scores | Not YET Scored | NOT DONE | NOT DONE | NOT DONE | NOT DONE |

**Revised default configuration and success state**

| | Zones / terrain | Default veg / drought / wind | Success (final non-100 category) |
| :-- | :-- | :-- | :-- |
| T25 | 2 zones, both mountains (FIXED) — NEW model | shrub / mild / North 0 mph | Cat 6: one spark at top and one at bottom, one per zone, same vegetation and drought |
| T32 | 3 zones, all plains (fixed) — same as old | grass / mild / North 0 mph | Cat 6: grass, shrub, forest one per zone; same drought; one spark per zone |
| T33 | 2 zones, mountains (changeable) — same as old | shrub / mild / North 0 mph | Cat 6: forest vs forest with suppression; a spark in each zone; same drought |
| T34 | 3 zones: mountains / foothills / plains (fixed) — same as old | shrub / mild / North 0 mph | Cat 4: two or more runs, all four vegetation types tested, drought and winds changed |
| T35 | 2 zones, mountains (changeable) — same as old | shrub / mild / North 0 mph | Cat 7: forest vs forest with suppression; same drought; same terrain; a spark in each zone |

**Recurring Hazbot strings (identical across tasks unless noted)**

- Not-run state (T25, T32, T33): "Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! [Okay]". T34 prefixes "Just a friendly reminder, ". T35 uses "You haven't run the model yet. Run it before answering the questions."
- Default-only state (T32, T33): "Hazbot: Looks like you haven't changed the **Setup** yet. I can help! [Show me]". T34 and T35 vary the second sentence.
- Success (T25, T33, T34, T35): "Great job! You're ready to answer the questions below." T32: "Great job comparing three types of vegetation! **You're ready to answer the questions below.**"
- Category 100 (all five): "Hazbot: Great job on this investigation! Keep working through the activity!"
- Standard three-step coach sequence: "First, **Restart** your model. (Step 1 of 3)" → "Now click the **Setup** button. (Step 2 of 3)" → task-specific step 3 ending "[Got it!]", with visuals "Restart button outlined; coach mark points to Restart button" → "Setup button outlined; coach mark points to Setup button" → "Setup panel outlined; coach mark points to Setup panel".
- Success visual (all five): "Confetti animation or subtle celebratory visual".

---

### 2.4 Forecasting and mitigation tasks (41/42, 44/45, 46/47, 54/55) — scope, page numbering and reading notes

Source: `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/sources/text/gdrive__Wildfire_tasks_Hazbot_.txt`, lines 3862–5700 read in full. Citations are in the form `(Wildfire_tasks Lstart–Lend)`. Verbatim quotes drop the Markdown escape backslashes of the export (`\!` is written `!`, `\=` is written `=`); nothing else is altered. Where the source is silent the text says "not in source".

**Page-numbering as the source itself records it in these lines.** The caller's headings use 41/42, 44/45, 46/47, 54/55. Inside lines 3862–5700 the doc never uses 41, 44, 46 or 55. It labels things as follows:

| Heading used below | Label(s) in the source | Original page id (sequence 623) | "New Wildfire" page id |
| :-- | :-- | :-- | :-- |
| Task 41/42 (old 43), part 1 | "Task 42" / "Original Wildfire 42" / "New Wildfire 42"; the new sim is annotated "NEW: Updated old 43" | page_147812, activity_11965 | activity 14179, page_162907 |
| Task 41/42 (old 43), part 2 | "Task 43" / "Original Wildfire 43" / "New Wildfire 43" | page_147813, activity_11965 | activity 14179, `page=page_3` (student link) and page_162908 (teacher edition link) |
| Task 44/45 (old 45) | "Task 45" / "Original Wildfire 45" / "New Wildfire 45" | page_147815, activity_11965 | activity 14179, page_162910 |
| Task 46/47 (old 47) | "Task 47 (REVISE)" / "Original Wildfire 47" / "New Wildfire 47" | page_147817, activity_11965 | activity 14179, page_162912 |
| Task 54/55 (old 54) | "Task 54" / "Original Wildfire 54" / "New Wildfire 54" | page_147821, activity_11966 | activity 14180, page_162917 |

(Wildfire_tasks L3863, L3877–3879, L3894, L3979, L4345–4347, L4403, L4715–4717, L4825, L5092–5094, L5173, L5314–5316)

So: the mapping "old 43 → 41/42" etc. is **not stated in these lines**; the doc's own labels here are 42, 43, 45, 47, 54 for both the original and the "New Wildfire" versions. What the doc does show is that the **old page-43 simulation was moved onto the new page 42** ("NEW: Updated old 43 with one spark locked in the figure and terrain type fixed", L3894) and that new page 43 became a no-simulation page.

---

### Task 41/42 (old 43) — Estimating risk / Changes in risk → "Estimating risk" (sim) + "Uncertainty in wildfire risk" (no sim)

This block covers two adjacent original pages and their two revised pages:

- Original "Task 42 — Estimating risk": static snapshot, no simulation run (L3863–3876).
- Original "Task 43 — Changes in risk": the two-zone forecasting simulation that was analysed (L3979–4343).
- New 42 "Estimating risk": takes over the old-43 simulation, now a run-three-times variability task with Hazbot feedback (L3878–3977).
- New 43 "Uncertainty in wildfire risk": two static cases, no simulation, no Hazbot table (L4346–4401).

#### Task goal & inquiry type

- **Classification:** forecasting. The doc calls old 43 "wildfire risk forecasting using a two-zone model" and "forecasting inquiry that emphasizes conditional reasoning, uncertainty, and the dynamic nature of wildfire risk" (Wildfire_tasks L4034, L4038).
- **Flagged for revision** — bolded in source: "**This task needs revision. The current task details are missing, the order is unnatural, and stopping twice during the same run is difficult to achieve. Model initialization need and step is missing.**" (Wildfire_tasks L4019)
- Additional note: "(Note: this task can be improved if uncertainty prompts are more specific to the elements of the simulation-based forecasting)." (Wildfire_tasks L4040)

**Original Task 42 text ("Estimating risk")** (Wildfire_tasks L3864–3876):

> Wildfires become natural hazards when they bring fire and smoke to regions where people live. In this activity, we will investigate risk using the WIldfire Explorer model.
> Below is a snapshot of the Wildfire Explorer. Three towns are located on the map, two are in the mountains and one is in the plains. The wind is blowing to the northeast and the fire has started at the spark.
> **Is it possible to estimate the level of risk to each town given the initial conditions?**

- Q5. "If the conditions stay as they are, which town is at a highest risk of being impacted by this fire?" — Skyview / Evensville / Happy Valley
- Q6. "Explain your answer."
- Q7. "What could a person who lives in Happy Valley do to lower their personal risk?"

No inquiry-expectation section, student model, or correct answer for original Task 42 is given: not in source.

**Original Task 43 text ("Changes in risk")** (Wildfire_tasks L3980–4017):

> Environmental conditions can determine which towns are at the highest risk when a wildfire starts.
> Some environmental conditions don't change while the fire is burning like the terrain, the type of vegetation, and the current drought level. However, other conditions can change suddenly and frequently such as wind speed and direction. **How might wind speed and direction affect a town's risk of wildfire?**
> On this page, you will use the Wildfire Explorer model to make forecasts for three towns in a hilly area.

- Q8. "Which of the following environmental conditions contribute to each town's wildfire risk? Check all that apply." Vegetation type / Hilly terrain / Wind speed and direction / Drought level
- Q9. "**Place a spark in the center of the three towns. Run the model and stop it when 24 hours have past.**" Take a snapshot. Describe the drawing.
- Q10. "Considering the environmental conditions as well as what you saw in the Wildfire Explorer, which town or towns are most likely to be impacted by the wildfire eventually?" Hillsboro / Rolling Rock / Sunrise / No towns will be impacted
- Q11. "Explain why the town or towns you chose are most likely to be impacted by this wildfire?"
- Q12. "**Now, run the model until the fire runs out.**" Then, take a snapshot. Describe the drawing.
- Q13. "Was the town you forecasted would be at most risk after the first 24 hours impacted by wildfires in the end?" Yes / No
- Q14. "Explain why making wildfire forecasts ahead of time can be uncertain."

#### Target student performance

**Narrative expectation (old 43)** (Wildfire_tasks L4030–4038), key sentences verbatim:

> When a wildfire is ignited, an immediate concern is which communities will be affected and when. The direction, rate, and intensity of wildfire spread are shaped by environmental factors that are relatively stable—such as terrain type, vegetation type, and drought level—as well as factors that can change rapidly, such as wind speed and wind direction.

> Both zones are foothills. Zone 1 contains grass under medium drought, while Zone 2 contains shrub under mild drought. Wind speed is set to 10 miles per hour, blowing from west to east. Although these environmental variables are adjustable in the simulation, students are instructed not to change them, ensuring that all students reason from the same initial conditions.

> Students begin by placing a single spark at the center of the area, equidistant from the three towns—Hillsboro, Rolling Rock, and Sunrise. They run the simulation for 24 hours, pause it, and take a snapshot to observe the direction and rate of wildfire spread in response to wind conditions. Based on these observations, students make a forecast predicting which town or towns are most likely to be affected if the wildfire continues, and they explain the reasoning behind their prediction.

> Students then resume and complete the simulation run and take a second snapshot to observe which town(s) are actually impacted. Finally, they compare their forecasts with the simulation outcome and reflect on forecasting uncertainty, explaining why their prediction did or did not match the simulated result.

**Simulation use expectation (old 43)** (Wildfire_tasks L4042–4061). Bold-italic in the source marks the default value; reproduced as **bold** here.

| | Zone 1 parameter | Change | Zone 2 parameter | Change |
| :-- | :-- | :-: | :-- | :-: |
| Terrain type | Plain / **Foothills** / Mountains | yes | Plain / **Foothills** / Mountains | yes |
| Vegetation type | Forest / Shrub / **Grass** | yes | Forest / **Shrub** / Grass | yes |
| Drought level | **Medium drought** / Mild drought / No drought | yes | Medium drought / **Mild drought** / No drought | yes |
| Wind speed & direction | 0 - 30 mph, **10 mph** — yes; 360 degrees, **West** — yes | | | |
| Sparks | Up to 2 — yes, location | | | |

Notes under the table: "Note: simulation controls can be further restricted." and "One spark may be good, not two?" (L4053–4054)

> A **single simulation run** is sufficient for this task if students:
> - Do not change terrain type, vegetation type, drought level, or wind speed and direction.
> - Place a single spark at the designated location, centered and approximately equidistant from all three towns.
> - Pause the simulation at the 24-hour mark and take a snapshot to document wildfire spread at that point.
> - Resume the simulation and allow it to run until the wildfire burns out.

**Data analysis and interpretation expectation (old 43)** (Wildfire_tasks L4063–4092):

- Q8: all four boxes checked (Vegetation type, Hilly terrain, Wind speed and direction, Drought level).
- Q9 snapshot (24 h) "should show":
  - "One spark located at the center"
  - "Fire progressed but did not reach yet any of the towns."
  - "Fire heading to east with the intense fire happening at the west front of the wildfire"
- Q12 snapshot (burn-out) "should clearly show the following":
  - "**One spark** located at the center of the area."
  - "Wildfire spread predominantly **to the west of the original spark location**, forming a **triangular-shaped burn pattern**."
  - "**Sunrise** located **within the burned area**."
  - "**Rolling Rock** either within the burned area or near its edge depending upon the original spark location, indicating uncertainty in wildfire impact."

  (In-source inconsistency, flagged not resolved: the wind blows "from west to east" and the Q9 bullet says "Fire heading to east", yet the Q12 bullet says spread is "to the west of the original spark location" and the Q9 bullet puts the intense fire at "the west front".)

**Claim-explanation expectation (old 43)** (Wildfire_tasks L4094–4126):

- Forecasting claim Q10 — correct = **Rolling Rock AND Sunrise** (both marked X; Hillsboro and "No towns will be impacted" unmarked).
- Forecasting explanation Q11, target ideas verbatim:
  - "**Use of Wind Direction to Justify Impact.** The wildfire is likely to impact certain towns because the wind is blowing the fire toward them. This reflects understanding that wind direction is a key driver of wildfire spread and risk."
  - "**Reference to Fire Position Over Time.** temporal evidence (e.g., “after one day”) to support the forecast based on how the wildfire has already progressed, not just initial conditions. Risk changes depending upon time"
  - "**Spatial Reasoning About town’s condition** such as uphill from the spark location or wildfire spread, vegetation type or drought level."
- Forecasting claim accuracy Q13 — Yes / No, no keyed answer.
- Forecasting uncertainty explanation Q14, verbatim:

  > The **exact location**, **timing**, and **severity of wildfire impacts** can be difficult to forecast ahead of time, even when using simulation-based models. Students may explain forecasting uncertainty by referencing one or more of the following ideas:
  > - **Uncertainty in ignition conditions.** Difficulty in identifying the exact spark or ignition location, which can strongly influence the direction, speed, and spread of a wildfire.
  > - **Incomplete or imprecise knowledge of environmental factors.** Challenges in knowing all relevant environmental conditions accurately, such as vegetation moisture, terrain details, or local weather patterns.
  > - **Variability and abrupt changes in environmental factors.** Environmental factors—especially wind speed and direction—can change suddenly during a wildfire, and there can be variation within a single factor across space and time.
  > - **Limitations of the simulation model.** Some factors that affect wildfire behavior may not be included or fully represented in the simulation, limiting its ability to capture real-world complexity.

- **Rubric levels** (from the Q10 claim scoring, L4337–4343): 3 = completely correct; 2 = partially correct (one correct choice only); 1 = partially incorrect (mixture of correct and incorrect choices); 0 = completely incorrect; 0 = no answer. No explanation-level rubric is given: not in source.

**Revised-page expectations (New 42), similarities/differences students might notice** (Wildfire_tasks L3918–3927), verbatim:

> **Some similarities students might notice:**
> - The wildfire generally moved from west to east, matching the wind direction.
> - The wildfire never reached Hillsboro.
> - The wildfire always reached Sunrise.
>
> **Some differences students might notice:**
> - The shape of the wildfire’s path was different each time.
> - Sometimes the wildfire reached Rolling Rock and other times the fire missed it.

New 42 Q7 exemplar and Teacher Tip (Wildfire_tasks L3943–3947), verbatim:

> Hillsboro and Sunrise had the same results every time, but Rolling Rock didn’t. Rolling Rock was affected by the fire in some runs but not others. This means the real outcome can change depending on the conditions during a wildfire.

> (**Teacher Tip:** Risk depends on how likely an event is to occur. When simulation results are consistent across runs, we can have greater confidence in the outcome. In this case, the results for Hillsboro and Sunrise were consistent across runs. However, the results for Rolling Rock were not consistent—Rolling Rock was affected in some runs but not in others. This suggests that the outcome for Rolling Rock depends on the environmental conditions during a real wildfire. Note that this simulation holds the windspeed and direction constant, which means that this simulation only models the potential paths under the given wind conditions.)

Implied keys for New 42: Q5 most likely to burn = Sunrise; Q6 least certain = Rolling Rock (implied by the exemplar and teacher tip; the answer options themselves are not marked in the source).

#### Student model / evidence (old Task 43; N = 619)

**LA1 descriptive stats** (Wildfire_tasks L4128–4148):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.5 m | 9.6 | 5.6 | [0, 72.2] |
| Simulation time (S_tt) | 90 s | 108 | 66 | [0, 834] |
| Simulation running time (r_tt) | 46 s | 59 | 34 | [0, 759] |
| Run time per trial (r_t_ave) | 21 s | 39 | 15 | [0, 759] |
| Visits to the simulation part | 2.1 | 1.5 | 2 | [0, 9] |
| Simulation runs (trials) | 2.8 | 2.8 | 2 | [0, 36] |
| Visits to claim (Q10) | 1.6 | 1.1 | 1 | [0, 6] |
| Visits to explanation box (Q11) | 1.8 | 1.1 | 2 | [0, 7] |
| Visits to forecasting accuracy (Q13) | 1.2 | 0.7 | 1 | [0, 4] |
| Visits to uncertainty (Q14) | 1.2 | not in source | not in source | not in source |

- 87.7 % took snapshot 1 (Q9); 44.4 % annotated snapshot 1.
- 84.7 % took snapshot 2 (Q12); 39.7 % annotated snapshot 2.
- % who never ran: 16.6 % ("No simulation runs", L4308); equivalently "83.4 % of students did at least one simulation run" (L4185).

**Inquiry element navigation** (Wildfire_tasks L4153–4171). Sequence: "Simulation → analysis prompt (Q8) → 24 hr snapshot (Q9) → forecasting claim (Q10) → forecasting explain (Q11) → final snapshot (Q12) → forecasting accuracy (Q13) → forecasting uncertainty exp (Q14)".

| After… | Returned to simulation | Returned **and reran** |
| :-- | :-: | :-: |
| analysis prompt (Q8) | 42.5 % | 32.0 % |
| 24 hr snapshot (Q9) | 63.7 % | 63.0 % |
| forecasting claim (Q10) | 60.4 % | 59.9 % |
| forecasting explanation (Q11) | 58.8 % | 58.2 % |
| final snapshot (Q12) | 7.3 % | 6.8 % |
| forecasting accuracy (Q13) | 4.7 % | 4.5 % |
| forecasting uncertainty (Q14) | 2.3 % | 2.3 % |

**LA2 parameter space** (Wildfire_tasks L4184–4215). "Terrain type (83.4 % of students did at least one simulation run)".

| Group | Variable | % |
| :-- | :-- | :-: |
| Terrain | tP_used | 1.8 % |
| | tF_used | 83.0 % |
| | tM_used | 2.6 % |
| Vegetation | vg_used | 82.2 % |
| | vs_used | 82.4 % |
| | vf_used | 2.6 % |
| | ve_used | 0.8 % |
| Drought | d0_used | 1.8 % |
| | d1_used | 81.6 % |
| | d2_used | 83.0 % |
| Wind | wind_used | 83.4 % (default is W) |
| | wind_good (blowing from W; a little jiggle allowed; WSW, WNW ok) | 80.5 % |

Sparks, verbatim:

- "One spark in each zone: 43.1 % (for this activity, this is a wrong pattern)"
- "Two sparks in any zone: 49.4 %"
- "One spark only in any zone: 54.3 % (can be good, if placed correctly; see next)"
- "**One spark placed near the center of three towns**: 38.3 % (good)"

**Correlation analysis** with `claim_score_max` (Wildfire_tasks L4217–4302). Legend in source: "(ss2 = final ss; ss = initial ss)". Top rows plus bolded/notable rows:

| Variable | r | p | sig | Bold in source |
| :-- | :-: | :-: | :-: | :-: |
| num_ss_taken__from_log | 0.57 | 0.000 | *** | yes |
| ss2_taken__from_log | 0.56 | 0.000 | *** | yes |
| all_ss_taken__from_log | 0.56 | 0.000 | *** | |
| any_ss_taken__from_log | 0.54 | 0.000 | *** | |
| ss_taken__from_log | 0.54 | 0.000 | *** | |
| num_unique_claims | 0.50 | 0.000 | *** | yes |
| C_num_answers | 0.49 | 0.000 | *** | |
| C_n | 0.48 | 0.000 | *** | |
| sim_pattern | 0.46 | 0.000 | *** | yes |
| U_n | 0.43 | 0.000 | *** | |
| r_after_I | 0.43 | 0.000 | *** | |
| one_spark_used | 0.42 | 0.000 | *** | |
| sparks_good | 0.36 | 0.000 | *** | |
| wind_good | 0.35 | 0.000 | *** | |
| tt | 0.06 | 0.163 | n.s. | |
| S_tt | 0.04 | 0.324 | n.s. | |
| two_sparks_used | -0.06 | 0.122 | n.s. | |
| num_runs_w_one_spark_per_zone | -0.07 | 0.081 | n.s. | |
| one_spark_per_zone_used | -0.08 | 0.060 | n.s. | yes |
| r_t_ave | -0.16 | 0.000 | *** | |

No prose commentary accompanies this correlation table beyond the bolding and the legend.

**LA3 Simulation patterns** (Wildfire_tasks L4304–4320). Header row in source is "(%) Claim Exp M"; only two numeric columns are populated (the "Exp M" column has no values).

| Simulation pattern | % | Claim |
| :-- | :-: | :-: |
| No simulation runs | 16.6 | 1.0 |
| Exploration runs | 30.9 | 1.5 |
| Pattern 1 used without pattern 2 | 15.2 | 2.1 |
| Pattern 2 used without pattern 1 | 15.7 | 2.1 |
| Patterns 1 and 2 both used at the same time | 21.6 | 2.5 |

Definitions verbatim:

- "**Pattern 1**: run -> paused -> Initial ss -> run -> final ss"
- "**Pattern 2**: one spark located near the center of the three towns and the wind is blowing from the west (a little jiggle allowed; WSW, WNW ok)"

Snapshot counts: No snapshot 11.8 %; One snapshot 4.0 %; Two snapshots 84.2 %.

**ANOVA** (Wildfire_tasks L4322–4335): "ANOVA analysis (Perfect!! Only the pair (2,3) is indistinguishable)". One-way ANOVA for claim_score_max and sim_pattern: F-statistic 45.121833077793156, P-value 3.0950595541846586e-33. Tukey HSD pairs with p ≤ 0.05: (0-3) 0.000; (0-4) 0.000; (1-4) 0.000; (0-2) 0.000; (1-3) 0.000; (0-1) 0.000; (1-2) 0.000; (2-4) 0.005; (3-4) 0.016.

**Q10 claim distribution** (Wildfire_tasks L4337–4343):

| Score | Meaning | % |
| :-: | :-- | :-: |
| 3 | Completely correct | 33.8 % |
| 2 | Partially correct (one correct choice only) | 32.6 % |
| 1 | Partially incorrect (mixture of correct choices and incorrect choices) | 14.5 % |
| 0 | Completely incorrect | 7.1 % |
| 0 | No answers | 12.0 % |

Explanation-score distribution: not in source. Fireline/helitack usage: not applicable to this task, not in source.

#### Revised task design

**New 42 — "Estimating risk"** (Wildfire_tasks L3878–3947). The old-42 static-snapshot page is replaced by the old-43 simulation, restructured as a repeat-the-same-run variability task.

Revised student text, verbatim:

> Wildfires become hazards when fire spreads into areas where people live. To determine a town’s risk, scientists examine whether a wildfire can reach the town using a computer model like the *Wildfire Explorer*.
>
> In this activity, you will determine wildfire risks for three towns (Hillsborough, Rolling Rock, and Sunrise) in the *Wildfire Explorer* model.
>
> - All towns are located along the foothills—one in Zone 1 and two in Zone 2.
> - The wind is blowing from west to east.
> - The fire starts where the spark is located.
> - Each of the three towns is a similar distance away from the spark.
>
> Run the simulation and observe the path of the fire.

Simulation spec line, verbatim (L3894–3898):

> WILDFIRE EXPLORER (NEW: Updated old 43 with one spark locked in the figure and terrain type fixed)
> Two zones, West wind at 10 mph, 1 spark fixed
> zone1: foothills (fixed), grass, medium drought
> zone2: foothills (fixed), shrub, and mild drought

Questions:

- Q1. "Take a snapshot after the fire is done burning."
- Q2. "Restart the model. Take a snapshot after the fire is done burning."
- Q3. "Restart the model one more time. Did the simulation give the same results all three times?" Yes/No
- Q4. "Describe one similarity and one difference in the results." (Similarity: / Difference:)
- Q5. "Based on your data, which town is **most likely** to burn in this fire?" 1) Hillsboro 2) Rolling Rock 3) Sunrise 4) All are equally likely
- Q6. "Based on your data, which town are you **least certain** about if the fire will reach it?" 1) Hillsboro 2) Rolling Rock 3) Sunrise 4) Equally uncertain
- Question 7. "Explain why you are least certain about the town selected in the previous question."

What changed vs original, and the reasons the source gives:

- Spark is now fixed/locked and terrain fixed (L3894). Evidence motivating this: only 38.3 % placed one spark near the centre; 43.1 % used one spark per zone, "a wrong pattern" (L4212–4215); the doc's own note "One spark may be good, not two?" and "simulation controls can be further restricted" (L4053–4054).
- The pause-at-24-h-then-resume structure is dropped. Reason: "stopping twice during the same run is difficult to achieve" (L4019).
- Uncertainty is now made concrete as run-to-run variability over three runs with a "least certain" town question; this follows the note "May change to highest risk and having sunrise as the answer; rolling rock can be spared in some simulation trials depending upon where exactly a spark is placed). Uncertainty!" (L4125).
- Town name spelling varies in the revised text: "Hillsborough" in the intro (L3885), "Hillsboro" elsewhere (L3921, L3931).

**Design sketch that was NOT what got built on new 42** (bulleted directly under the "needs revision" note, Wildfire_tasks L4021–4026), verbatim:

> - A **static image** shows the environmental conditions of the area.
> - The location issues a **wildfire warning** due to strong winds (e.g., **30 mph**).
> - The **two-zone simulation model** is set with **plains terrain**, the **same drought level**, and the **same vegetation type** in both zones. These settings must be matched to the conditions shown in the static image. This step tests **initialization for the forecasting activity**, highlighting that some factors are relatively stable while others may change during a wildfire scenario.
> - Students run the simulation and **observe overall wildfire behavior**, including direction and rate of spread.
> - Based on simulation evidence, students determine where wildfire is likely to spread and when, **identify high-risk locations** and **issue evacuation warnings**.
> - Students may learn that a particular town **escapes significant damage**. Students explain **what conditions could change** that would cause their prediction **not to be realized**, highlighting uncertainty in wildfire forecasting.

**Simulation Setup table (New 42)** (Wildfire_tasks L3957–3968):

| | Default Zone 1 | Default Zone 2 | Correct (multiple runs) Zone 1 | Correct (multiple runs) Zone 2 |
| :-- | :-: | :-: | :-: | :-: |
| Terrain | Foothills (fixed) | Foothills (fixed) | Foothills (fixed) | Foothills (fixed) |
| vegetation | grass | shrub | grass | shrub |
| drought | medium | mild | medium | mild |
| Wind speed | 10 | | 10 | |
| Wind direction | West | | West | |
| Spark, number | 1 | | 1 | |
| Spark, location | fixed | | fixed | |

**New 43 — "Uncertainty in wildfire risk"** (Wildfire_tasks L4346–4401). No simulation on the page; two static-map cases. "pictures are here" links to a Google Slides deck (see Links at the end of this fragment).

Intro verbatim: "Knowing where wildfires will spread can be difficult. On this page, you will explore two different weather situations that can make forecasting wildfires difficult."

**Case 1. A lightning storm.** "What we know":

- "The winds are blowing from north to south."
- "The lightning storm is moving across the region marked by the yellow circle (see map)."
- "Lightning has struck somewhere in the circled area."
- "Sometimes a lightning strike can start a fire."
- "The conditions of each town are listed in the table."

Q1: "Examine the provided information. Will the wildfire risk to all three towns be the same no matter where the lightning strikes in the yellow circle?" 1) Yes 2) No
Q2: "Explain your answer to the previous question. Consider terrain, drought, vegetation, the wind direction, and a possible spark location."

> (student) The highest wildfire risk from this lightning strike is for Hillsboro. If the fire starts inside the circled area and winds are blowing to the south, the wildfire can spread toward Hillsboro more quickly. Hillsboro also has drier conditions and grass vegetation, which allow fire to spread faster than in the other towns.

> (teacher tip) If a lightning strike starts a fire somewhere inside the circled area and winds are blowing to the south, Hillsboro and Sunrise are closer to the fire and could be affected faster than Rolling Rock. Since Hillsboro has drier conditions (medium drought) and grass vegetation, the wildfire could spread to Hillsboro more quickly than to the other towns.

**Case 2. Changes in wind.** "What we know":

- "The town conditions are the same as for Case 1."
- "A wildfire is burning in the area shown in the map."
- "The fire started where the spark is located."
- "The fire has been burning for 18 hours."
- "At first, winds were blowing **to the east at 20 miles per hour**."

Q3: "Based on the map, which town has the highest wildfire risk?" 1) Hillsboro 2) Sunrise 3) Rolling Rock
Q4: "Unlike when the fire first started, the winds are **now** blowing to the south at 5 miles per hour. Does this shift in wind speed and direction change the wildfire risk for the three towns?" 1) Yes 2) No
Q5: "Explain your answer to the previous question."

> (student) At first, the wind was blowing to the east so Sunrise was at the highest risk. Rolling Rock was at medium risk, and Hillsboro was at the lowest risk. If the wind changes and blows to the south at the slower speed, the wildfire will spread toward Rolling Rock and stop moving to Sunrise. Then Rolling Rock will have the highest risk. Hillsboro will still have the lowest risk.

> (teacher tip) Wildfires spread in the direction of wind. At the beginning, the wind was blowing to the east at 20 miles per hour. From the location where the fire started, Sunrise had the highest wildfire risk, Hillsboro had the lowest risk, and Rolling Rock had a medium risk. If the wind changes and starts blowing to the south, the wildfire will begin moving southward toward Rolling Rock. In that case, Rolling Rock will have the highest wildfire risk. Hillsboro still remains at the lowest risk.

Implied keys: Q1 = No; Q3 = Sunrise; Q4 = Yes (from the exemplars; options are not marked in the source).

#### Simulation expectation → feedback categories

**Simulation Expectation (New 42)** (Wildfire_tasks L3949–3954), verbatim:

> - Run the current simulation setup three times.
> - Terrain is fixed and the spark location is fixed
> - Do not change vegetation, drought, and wind.

**Simulation Feedback table (New 42)** (Wildfire_tasks L3970–3977), reproduced in full:

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: Hello, again! I will analyze your model after you run it! Scroll up and follow the instructions at the top of the page! [Okay] | (empty) | (empty) |
| 2 | Ran the simulation with a changed vegetation type, drought, or wind. | **Hazbot:** Let’s run the model using the **original** settings! | 1. Reload button outlined; coach mark points to Reload button | 1. Hazbot: First, Reload your model. (Step 1 of 2) 2. Hazbot: Click to start to run the model! (Step 2 of 2) [Got it!] |
| 3 | Ran the simulation without changed variables. | **Hazbot:** Great job! You’re ready to answer the questions below. | Confetti animation or subtle celebratory visual | (empty) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Make sure you have answered all the questions on this page! | (empty) | (empty) |

**New 43:** no simulation, no Simulation setting table, no feedback table — not in source.

**Simulation Rubric (#0–#6):** not in source for this task (the only #0–#6 list in these lines is under Task 54).

#### Notes, open questions, unbuilt ideas

- **Run count is expected but not checked.** The expectation says "Run the current simulation setup three times" and the setup column is headed "Correct (multiple runs)", but category 3 fires on a single unchanged run ("Ran the simulation without changed variables."). No category distinguishes 1 run from 3. (Wildfire_tasks L3952, L3959, L3976)
- Category 2 text has no "[Show me]" button, unlike the equivalent category in Tasks 45/47/54. (L3975 vs L4814, L5167)
- Category 1 text is unique to this page ("Hello, again! I will analyze your model after you run it! Scroll up and follow the instructions at the top of the page!"); Tasks 45/47/54 use "Remember, you need to run the model." (L3974 vs L4813)
- Only one visual-feedback step is listed for category 2 although the coach text has two steps. (L3975)
- Open design ideas not built (L4125–4126): "(Note: May change to highest risk and having sunrise as the answer; rolling rock can be spared in some simulation trials depending upon where exactly a spark is placed). Uncertainty!" and "Other considerations, how about asking questions related to vegetation survival or what happens if winds suddenly changed at the 24 mark would this make wildfire risk changes?)" — the wind-change idea reappears as the static Case 2 on new 43, not as a simulation.
- The initialization-matching / evacuation-warning sketch (L4021–4026) is not reflected in new 42 or its feedback table.
- Snapshot-taking was the strongest correlate of claim score (r = 0.57) and Pattern 1 (pause → snapshot → resume → snapshot) raised claim score to 2.1–2.5, yet the revision removed the pause step and the feedback table does not check snapshots. (L4219, L4310–4314)
- Struck-through text: none visible in this plain-text export for this task.
- Original Task 42 used different towns (Skyview, Evensville, Happy Valley) and wind "to the northeast"; none of that survives in new 42. (L3866–3872)

---

### Task 44/45 (old 45) — Fighting fires (firelines and helitacks)

Source labels: "Task 45", "Original Wildfire 45", "New Wildfire 45" (Wildfire_tasks L4403, L4715–4717).

#### Task goal & inquiry type

- **Classification:** mitigation. Verbatim: "This task represents the **third type of hazard inquiry—mitigation inquiry**—in which students experiment with different combinations and placements of firelines and helitacks to identify strategies that most effectively contain the wildfire. There is no single correct solution; instead, students evaluate and compare the outcomes of multiple attempts and explain why one containment strategy works better than others they tried." (Wildfire_tasks L4446)
- No "(REVISE)" marker on this task's heading. A bolded redesign wish follows the feedback table (see Notes).

**Original task text** (Wildfire_tasks L4404–4438), key passages verbatim:

> **To contain a fire means to surround it and put barriers in place so that it cannot expand further.** If a fire is 100 percent contained, that means firefighters were able to complete a perimeter around it and stop it from spreading. So, maybe "firefighters" should be called "fire containers" instead!

> **Two methods that firefighters use to help contain wildfires are firelines and helitacks.** Fire lines are strips of land that have been cleared of vegetation in order to stop fire spread. Helitacks are helicopters or airplanes that fly over fires and drop water or fire retardant to douse the flames.
> Run the model. **Build fire lines and use helitacks to try to prevent the towns from burning.**

- Q18. "**When you use the model, you may have noticed that you cannot draw multiple firelines or drop water with a helitack all at once.** Why do you think this is the case?"
- Q19. "Why might fire lines not work to stop a wildfire completely? Check all that apply." The fire can "jump" over them / The fire can go around them / They take a long time to dig / They don't remove the heat component of the fire triangle
- Q20. "Based on what you see in Wildfire Explorer, which method is most effective in protecting a town from a wildfire?" Fire lines / Helitacks / Using both together / Neither are effective
- Q21. "Take a snapshot to support your answer. **Make sure to take the snapshot with the graph after you tried using fire lines and helitacks.**"
- Q22. "Using your snapshot as evidence, explain why the method you chose is more effective."
- Q23. "What environmental conditions do you think would make the effectiveness of fire lines and helitacks uncertain?"

#### Target student performance

**Narrative expectation** (Wildfire_tasks L4440–4446), verbatim on configuration:

> The simulation uses a **three-zone model** with fixed terrain types: **Zone 1 (mountains)**, **Zone 2 (foothills)**, and **Zone 3 (plains)**. These terrain types cannot be changed. A single spark is placed at the **center of Zone 2 (foothills)**, and students cannot move the spark or add additional sparks. The default vegetation type is **grass** in all three zones. Wind conditions are set to **20 miles per hour**, blowing from **east to west**. Although students are able to change vegetation type and wind conditions, doing so is not required and is unnecessary for the primary goal of this task, which is to explore containment strategies rather than environmental variation. Students can use the graph to represent the burnt area lines become flattened as containment evidence.

> The **fireline and helitack tools** become available once students press **“Start”** in the simulation.

(In-source inconsistency: the prose says default vegetation is "grass in all three zones"; the expectation table, the LA2 data (vs_used 80.3 %, vg_used 2.2 %) and the revised spec all say **shrub**.)

**Simulation use expectation table** (Wildfire_tasks L4448–4457); bold = default.

| | Zone 1 parameter | Change | Zone 2 parameter | Change | Zone 3 parameter | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | **Mountains** | no | **Foothills** | no | **Plains** | no |
| Vegetation type | Forest with suppression / Forest / **Shrub** | yes | Forest / **Shrub** / Grass | yes | Forest / **Shrub** / Grass | yes |
| Drought level | Medium drought / Mild drought / **No drought** | yes | Medium drought / Mild drought / **No drought** | yes | Medium drought / Mild drought / **No drought** | yes |
| Wind speed & direction | 0 - 30 mph, **20 mph** — yes; 360 degrees, **East** — yes | | | | | |
| Sparks | 1 — no, spark location fixed | | | | | |

Expectation bullets, verbatim (Wildfire_tasks L4459–4467):

> - Do not need to vary any environmental variables such as terrain type (fixed), vegetation type, drought level, or wind direction and speed.
> - Do not need to place a spark, as the spark is already placed in the simulation.
> - Firelines and helitacks can only be used **after the fire has already started**.
> - Place firelines. To use a fireline, click on the fireline icon in the toolbar. Note that the model will pause and the fire will stop spreading when you click the fireline button. Move the icon to the map and click and drag to draw a fireline. Once placed, you can move both ends of the fireline to position it exactly where you want. Click **“Start”** to restart the model and continue fire spread. The fireline button will be greyed out for a few seconds after use to simulate the time required to build a fireline.
> - Use helitacks. To use a helitack, click on the helicopter icon in the toolbar. The fire will **not** stop spreading when a helitack is used. Move the helicopter icon to the area on the map you want to douse with water and click to drop the water. The spot where the water lands will turn light blue, indicating that the drought level in that area has been reduced (e.g., from medium to mild drought). There is also a delay between helitack uses, but the wait time is shorter than that for building a fireline.
> - Use the graph to examine whether the **rate of wildfire spread changes**—for example, whether the **slope flattens**—after a fireline or a helitack is used. A **vertical line** on the graph indicates the timing of the mitigation action.
> - Students should note that the wildfire **starts in Zone 2 and then spreads into Zone 1**. As a result, the **first blue line** on the graph represents the acres burned in Zone 2, and the **second pink line** starting some time after represents the acres burned in Zone 1. Both lines correspond to the same wildfire event and should be interpreted together when evaluating the effects of mitigation.
> - Run the simulation for at least three days.
> - May carry out multiple trials to become familiar with firelines and helitacks and to successfully contain the wildfire and prevent further spread.

**Data analysis and interpretation expectation** (Wildfire_tasks L4469–4491):

- Q18 target ideas: "Fireline time delay: It takes time to build a fireline, so firefighters cannot create many firelines continuously." / "Helitack time delay: It takes time for helicopters to refill with water each time they drop water on the fire. Helicopters cannot drop water continuously without refilling."
- Q19: all four options marked X (all correct).
- Q21 "A snapshot should show":
  - "The simulation run time is **more than three days**."
  - "The graph includes **vertical markers** indicating when **helitacks or firelines** were used."
  - "For **successful mitigation**, **Skyview is not affected** by the wildfire."

**Claim-explanation expectation** (Wildfire_tasks L4493–4518):

- Q20 keyed answer: **Fire lines** (only that option marked X).
- Q22 "Target ideas", verbatim:
  - "connects the **use of a fireline** to **slowing or stopping wildfire spread**."
  - "compares the **rates of wildfire spread** when using a **fireline** versus a **helitack**, often referencing differences in how much the spread slows."
  - "mentions that **firelines are used to contain wildfires**, forming barriers that prevent further spread."
  - "mentions that **helitacks are used to reduce burning in specific areas**, rather than to fully contain a wildfire."
- Q23 "**Target ideas:**" (uncertainty), verbatim:
  - "**Wind variability and strength.** Strong winds can cause fire to jump over firelines or spread embers beyond containment areas. Sudden changes in wind direction or speed can reduce the effectiveness of both firelines and helitacks. Wind can quickly evaporate water or retardant dropped by helitacks."
  - "**Fuel conditions and vegetation.** Dry, dense, or highly flammable vegetation can allow fires to spread despite firelines. Heavy fuel loads (e.g., accumulated debris) can make fires too intense to control with helitacks alone. Closely spaced vegetation can allow fire to bridge gaps in firelines."
  - "**Terrain and geography.** Steep slopes or uneven terrain can cause fires to spread faster uphill, reducing containment effectiveness. Complex terrain (ridges, valleys, canyons) can channel wind and fire in unpredictable ways. Firelines may be difficult to build or maintain in rugged terrain."
  - "**Weather and drought conditions.** High temperatures and low humidity increase fire intensity, making suppression less effective. Severe or prolonged drought can dry fuels to the point where water drops have limited impact."
  - "**Limitations of mitigation methods.** Firelines require time to build and may not be completed before the fire reaches them. Helitacks have limited coverage, require refilling, and only affect localized areas. Neither method guarantees full control when fires are large or fast-moving."
- **Rubric / claim score:** "Claim score = 0 through 2 (step of 0.25; 1 from Q19 with step of 0.25 and 0 or 1 from Q20)" (L4689). Explanation rubric levels: not in source.

#### Student model / evidence (N = 552)

**LA1 descriptive stats** (Wildfire_tasks L4520–4538):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.2 m | 9.5 | 6.0 | [0, 82.6] |
| Simulation time (S_tt) | 99 s | 105 | 80 | [0, 1097] |
| Simulation running time (r_tt) | 38 s | 41 | 29 | [0, 327] |
| Run time per trial (r_t_ave) | 8 s | 8 | 6 | [0, 76] |
| Visits to the simulation part | 1.4 | 1.1 | 1 | [0, 10] |
| Simulation runs (trials) | 5.7 | 6.1 | 4 | [0, 45] |
| Visits to first claim (Q19) | 1.4 | 0.9 | 1 | [0, 6] |
| Visits to main claim (Q20) | 1.5 | 0.9 | 1 | [0, 5] |
| Visits to explanation box (Q22) | 1.6 | 1.0 | 1 | [0, 9] |
| Visits to uncertainty (Q23) | 1.5 | 0.8 | 1 | [0, 5] |

- 85.9 % took a snapshot (Q21); 38.2 % annotated it.
- % who never ran: 19.7 % (L4678); "80.3 % of students did at least one simulation run" (L4572).

**Inquiry element navigation** (Wildfire_tasks L4542–4558). Sequence: "Simulation → feature prompt for discussion (Q18) → fireline limitation claim (Q19) → best means to protect town claim (Q20) → snapshot upload (Q21) → explain (Q22) → discuss sources of uncertainty (Q23)".

| After… | Returned to simulation | Returned **and reran** |
| :-- | :-: | :-: |
| feature prompt (Q18) | 37.0 % | 29.2 % |
| first claim prompt (Q19) | 34.1 % | 26.1 % |
| main claim prompt (Q20) | 30.8 % | 23.7 % |
| snapshot (Q21) | 11.4 % | 7.6 % |
| explanation (Q22) | 4.0 % | 3.4 % |
| uncertainty discussion (Q23) | 1.4 % | 1.4 % |

**LA2 parameter space** (Wildfire_tasks L4571–4602). "Terrain type (80.3 % of students did at least one simulation run)".

| Group | Variable | % |
| :-- | :-- | :-: |
| Terrain | tP_used | 80.3 % |
| | tF_used | 80.3 % |
| | tM_used | 80.3 % |
| Vegetation | vg_used | 2.2 % |
| | vs_used | 80.3 % |
| | vf_used | 1.4 % |
| | ve_used | 1.1 % |
| Drought | d0_used | 79.5 % |
| | d1_used | 2.2 % |
| | d2_used | 3.6 % |
| Wind | wind_used | 80.1 % (default is 20 MPH E) |
| Sparks | Fixed | — |

**Fire-management tool usage:** "**Firelines used**: 61.8 %", "**Helitacks used**: 70.1 %" (L4601–4602).

**Correlation analysis** with `claim_score_max` (Wildfire_tasks L4604–4672):

| Variable | r | p | sig | Bold in source |
| :-- | :-: | :-: | :-: | :-: |
| num_unique_claims | 0.74 | 0.000 | *** | yes |
| B_num_answers | 0.62 | 0.000 | *** | |
| C_num_answers | 0.55 | 0.000 | *** | |
| sim_pattern | 0.50 | 0.000 | *** | yes |
| ss_taken__from_log | 0.49 | 0.000 | *** | yes |
| d0_used / tM_used / tF_used / vs_used / tP_used / wind_used (each) | 0.46 | 0.000 | *** | |
| helitacks_used | 0.45 | 0.000 | *** | |
| firelines_used | 0.45 | 0.000 | *** | |
| C_n | 0.44 | 0.000 | *** | |
| n_fireline_events | 0.27 | 0.000 | *** | |
| n_helitack_events | 0.23 | 0.000 | *** | |
| tt | 0.16 | 0.000 | *** | |
| graph_displayed | 0.14 | 0.001 | ** | |
| wind_angle_range | -0.05 | 0.263 | n.s. | |
| wind_speed_range | -0.05 | 0.260 | n.s. | |
| r_t_ave | -0.08 | 0.076 | n.s. | |

No prose commentary accompanies the correlation table.

**LA3 Simulation patterns** (Wildfire_tasks L4674–4689). Header "(%) Claim Exp M"; two numeric columns populated.

| Simulation pattern (verbatim) | % | Claim |
| :-- | :-: | :-: |
| No simulation runs (19.7 %), or simulation runs with no fire management | 26.6 | 0.4 |
| Simulation runs with only one fire management tool (fireline or helitack) utilized | 14.9 | 0.9 |
| Simulation runs with fire management that is more frequently of a mixed kind (both fireline or helitack) than of a pure kind (either fireline or helitack) | 37.0 | 1.0 |
| Simulation runs with fire management that Is more frequently of a pure kind than of a mixed kind. | 21.6 | 1.2 |

"Claim score = 0 through 2 (step of 0.25; 1 from Q19 with step of 0.25 and 0 or 1 from Q20)".

**ANOVA** (Wildfire_tasks L4691–4699): "ANOVA analysis (almost perfect; only 1 and 2 are indistinguishable)". F-statistic 65.17042652580686, P-value 4.754927806747947e-36. Tukey HSD pairs with p ≤ 0.05: (0-2) 0.000; (0-3) 0.000; (0-1) 0.000; (1-3) 0.000; (2-3) 0.008.

**Claim distributions** (Wildfire_tasks L4701–4713):

Q19 (why firelines may not stop a wildfire; check all):

| Score | Meaning | % |
| :-: | :-- | :-: |
| 1 | four correct choices (= all choices) | 30.8 % |
| 0.75 | three correct choices | 19.6 % |
| 0.5 | two correct choices | 21.4 % |
| 0.25 | one correct choice | 16.7 % |
| 0 | No answers | 11.6 % |

Q20 (most effective method; key = Fire lines):

| Score | Meaning | % |
| :-: | :-- | :-: |
| 1 | Correct | 25.4 % |
| 0 | Incorrect | 62.1 % |
| 0 | No answers | 12.5 % |

Explanation-score distribution: not in source.

#### Revised task design

**Revised text ("Fighting fires", New 45)** (Wildfire_tasks L4719–4783), verbatim:

> Many wildfires are too intense and too large to be easily put out, so instead firefighters work to **contain** the fire. A fire is **100% contained** if it cannot spread further to a new area.
>
> Two methods to contain wildfires are **helitacks** and **firelines.**
> - **Helitacks:** Helicopters or airplanes that fly above fires and drop water to reduce the flames.
> - **Firelines:** Strips of land that have firefighters clear of vegetation in order to stop fire spread.
>
> **(Helitack picture then fireline picture)**
>
> In the *Wildfire Explorer* below, you will use helitacks and firelines to try to stop, slow, or redirect the fire. Run the model several times, trying out the different fire containment features.
>
> Hint: When you start the model, the helitack and fireline tools will become clickable. When you click on one, the model will pause, giving you time to draw the fireline or drop the water. Then, click start to continue. Still need help? Check out this cartoon! [insert]

Simulation spec, verbatim (L4735–4739):

> **Wildfire Explorer (same as old 45)**
> **3 zone model, 1 spark fixed, East wind at 20 mph**
> **Zone 1: mountains (fixed), shrub, no drought**
> **Zone 2: foothills (fixed), shrub, no drought**
> **Zone 3: plains (fixed), shrub, no drought**

Revised questions:

- Q1. "Complete this sentence to describe what happened in your model run. Using a helitack _________ the spread of the wildfire." 1) stopped 2) slowed 3) had no impact on
- Q2. "Why do you think helitacks had that effect on the wildfire?"
  - Student exemplars: "The helitack could not stop the wildfire because it only drops a small amount of water at one time. The fire keeps burning and spreading to other dry areas." / "The helitack slowed the spread of fire in the place where the water was dropped, but the fire continued to spread in other areas."
  - Teacher tip: "Helitacks can help slow down a wildfire, but they usually cannot stop it completely. The water dropped from helicopters cools the fire and adds moisture to the vegetation, which reduces how quickly the fire spreads. However, the water only affects a small area for a short time. If winds are strong or there is a lot of dry fuel, the wildfire can continue spreading around or through the wet area."
- Q3. "Complete this sentence to describe what happened in your model run. Placing a fireline _________ stopped the wildfire from moving in that direction." 1) always 2) sometimes 3) never
- Q4. "Describe what happened when a wildfire reached the fireline."
  - Student exemplars: "When a wildfire reached a fireline, the fire stopped moving in that direction because there was no vegetation to burn. However, the wildfire still spread in other directions, and could go around the fire line." / "The winds were very strong, so even though I had a fireline, the wildfire continued moving in that direction."
  - Teacher tip: "When a wildfire reaches a fireline, the fire may stop at first because the fireline removes vegetation and other fuel from the ground. Without fuel, the fire cannot continue spreading across that area. However, the wildfire can still spread around the fireline over time. Strong winds or blowing embers can also carry the fire across the fireline and cause it to spread beyond it."
- Q5. "Rerun the model a few more times. When are helitacks and firelines most effective?" 1) When the fire has just started 2) When the fire has been burning for 6 hours 3) When the fire has been burning for a long time 4) It makes no difference when they are used
- Q6. "In the model, you may have noticed that you have to wait before using more helitacks or drawing more firelines. What do you think this simulates about real life firefighting?"
  - Exemplar: "It takes time to dig a fireline, so you cannot draw as many as you want one after another. Helicopters also need time to refill with water after each drop, so they cannot keep dropping water continuously."

Keyed answers for Q1, Q3, Q5 are not marked in the source.

What changed vs original (reasons are inferred only where the source gives evidence; the source gives no explicit "why" paragraph for this task):

- The "which method is most effective" claim (old Q20, key = Fire lines, 25.4 % correct / 62.1 % incorrect, L4709–4713) is gone; it is replaced by separate per-tool observation prompts (Q1–Q4) and a timing question (Q5).
- The snapshot-with-graph requirement (old Q21) and the "explain using your snapshot" prompt (old Q22) are gone. The "environmental conditions that make effectiveness uncertain" prompt (old Q23) is gone.
- The "check all that apply" fireline-limitation item (old Q19) is gone.
- The "wait time" prompt (old Q18) is kept as Q6, reworded.
- The simulation itself is unchanged: "same as old 45" (L4735).
- A how-to hint was added, with a placeholder for a cartoon ("[insert]", L4733).

**Simulation setting table** (Wildfire_tasks L4795–4807):

| | Default Z1 | Default Z2 | Default Z3 | Correct (multiple runs) Z1 | Correct Z2 | Correct Z3 |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| Terrain | Mountains (fixed) | Foothills (fixed) | Plains (fixed) | Mountains (fixed) | Foothills (fixed) | Plains (fixed) |
| vegetation | Shrub | Shrub | Shrub | Shrub | Shrub | Shrub |
| drought | no | no | no | no | no | no |
| Wind speed | 20 | | | 20 | | |
| Wind direction | East | | | East | | |
| Spark, number | 1 | | | 1 | | |
| Spark, location | fixed | | | fixed | | |
| (extra row) | | | | Use both helitacks and firelines | | |

#### Simulation expectation → feedback categories

**Simulation expectation** (Wildfire_tasks L4785–4793), verbatim:

> Main:
> - Run the model several times.
> - Do not need to change vegetation, drought, and wind.
> - Use helitacks and firelines, separately or together.
> - Observe what happens when a fireline is drawn.
> - Observe what happens when a retardant is dropped at the fire by a helitack.

**SIMULATION FEEDBACK table** (Wildfire_tasks L4809–4817), reproduced in full:

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: Remember, you need to run the model. [Okay] | (empty) | (empty) |
| 2 | Ran the model with a changed setups (drought, vegetation, and wind) | **Hazbot**: Looks like you changed the **Setup**. Let’s run the model using the **original** settings! [Show me] | 1. Reset button outlined; coach mark points to Reset button | Hazbot: Click this button to reset the model. Hazbot: Now you can run the model. |
| 3 | Ran the model with no setup changes and with no fireline and helitacks OR With firelines only OR with helitacks only in a single or multiple trials. | **Hazbot:** Try using both the **firelines** and **helitacks**! | 1. Helitack and firelines buttons outlined; coach mark points to buttons | 1. Hazbot: First, Restart your model. (Step 1 of 2) 2. Hazbot: Add both a Fireline and a Helitack while the model is running. Click Start to begin! (Step 2 of 2) [Got it!] |
| 4 | Ran the model with no setup changes and with both firelines and helitacks used in a single or multiple trials. | **Hazbot:** Great job! You’re ready to answer the questions below. | Confetti animation or subtle celebratory visual | (empty) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Great job on this investigation! Keep working through the activity! | (empty) | (empty) |

**Simulation Rubric (#0–#6):** not in source for this task.

#### Notes, open questions, unbuilt ideas

- **Bolded redesign wish placed directly after the feedback table** (Wildfire_tasks L4819–4823), verbatim:

  > **Change to have students run and decide which town to save**
  > **Try to save the town**
  > **Take a snapshot when they do**
  > **If they were able to stop it how?**
  > **Why do you think it is difficult to stop fires in real life?**

  This is not reflected in the New 45 question set or in the feedback table. (It closely resembles what New 47 does.)
- Expectation vs feedback mismatch: the expectation allows "helitacks and firelines, separately or together", but success (category 4) requires **both** tools; single-tool use lands in category 3 together with no-tool use. (L4791 vs L4815–4816)
- "Run the model several times" is expected but not checked: category 4 accepts "a single or multiple trials". (L4789, L4816)
- Old expectation "Run the simulation for at least three days" (L4466) has no counterpart in the feedback table.
- Graph use (slope flattening, vertical markers, two zone lines; L4464–4465) is not in the revised questions or feedback.
- Category 3 has no "[Show me]" button in its text although it has coach marks; categories 2 here and 3 in Tasks 47/54 do. (L4815)
- Button naming varies: "Reset" (category 2 here), "Restart" (category 3 coach text), "Reload" (Task 42 and 47 category 2). (L4814–4815, L3975, L5167)
- Category 2 coach text here is un-numbered and has no step counter or "[Got it!]", unlike other tables. (L4814)
- Category 100 text here is "Great job on this investigation! Keep working through the activity!"; in Tasks 42/47/54 the category-100 text is "Make sure you have answered all the questions on this page!" and the "Great job on this investigation!" line is used for success. (L4817 vs L5170–5171)
- Placeholder not filled: "Check out this cartoon! [insert]" and "(Helitack picture then fireline picture)". (L4728, L4733)
- The old snapshot expectation refers to the town "Skyview" (L4489). Town names for the New 45 map are not listed in the source.
- In-source inconsistency on default vegetation (grass vs shrub) noted above (L4444 vs L4454, L4580–4581, L4737–4739).
- Struck-through text: none visible in this plain-text export for this task.

---

### Task 46/47 (old 47) — The Concord Wildfire (forecast, then protect a town)

Source labels: "Task 47 **(REVISE)**", "Task 47 Inquiry expectations (REVISE)", "Original Wildfire 47", "New Wildfire 47" (Wildfire_tasks L4825, L4857, L5092–5094).

#### Task goal & inquiry type

- **Classification:** combined forecasting + mitigation — "a **mock wildfire forecasting and response scenario**" emphasising "**decision-making under uncertainty**" (Wildfire_tasks L4868).
- Marked **(REVISE)** twice: on the task heading (L4825) and on the inquiry-expectations heading (L4857).

**Original task text** (Wildfire_tasks L4827–4855), verbatim:

> Let's put all the ideas we have learned about in this activity together to investigate which town is at the highest risk from the new Concord Wildfire that just broke out. Each of the towns in the model has a similar sized population.
>
> Communities experience a different level of risk from wildfires depending on where they are located and the environmental conditions in their area. Using what you have learned about wildfire hazards, impact, and mitigation techniques, estimate the risk for each town near the spreading Concord Wildfire below.
>
> **Look at the Wildfire Explorer but don't run it yet! Look at the environmental conditions in each zone. You will make a prediction before you run the model.**

- Q26. "**Before you run the model, make a prediction.** Which town do you think will be at the highest risk from the Concord Wildfire in the first 24 hours?" Peaksburg / Hillsboro / Meadowland
- Q27. "Considering the environmental conditions of each zone in the model, explain why the town you chose is at the highest risk."
- Q28. "Run the Wildfire Explorer to determine which town is at the highest risk from the Concord Wildfire. **Do not try to contain the fire in the first run!** After 1 day and 12 hours, take a snapshot."
- Q29. "Now, run the model again. **This time, use Fire Lines and Helitacks to help reduce the risk to the town you chose.** Take a snapshot when the fire stops."
- Q30. "Using the evidence from the snapshots explain how successful you were in stopping the fire with fire lines and helitacks."

#### Target student performance

**Critique of the original structure** (bold in source; Wildfire_tasks L4859–4865), verbatim:

> **The current structure is a bit confusing. First, the activity asks students to predict—before using the simulation—which town is at the highest risk of being hit by the wildfire within the first 24 hours and to explain their prediction. Students then run the simulation and take a snapshot at the 1 day and 12 hour mark. After that, they take another snapshot while applying mitigation measures using helitacks and firelines to protect a town of their choice. However, there is no explicit step in which students declare which town they intend to protect ahead of time, and students are then asked to explain whether wildfire spread was successfully stopped as expected. This sequence does not provide a clear decision-making logic, and therefore does not align well with the intended learning goals. As a result, the task is revised to adopt a different structure.**

> **What I am trying to change is the role of the simulation in the task. In the current structure, the simulation functions implicitly as a tool to confirm or disconfirm students’ prior predictions. This framing is problematic, because it positions simulation use as a post-hoc check rather than as an integral part of forecasting.**

> **Instead, the simulation should function as a primary tool for aiding forecasting and decision-making. Students should use the simulation to explore how the wildfire is likely to unfold under current environmental conditions, examine evidence about timing and direction of spread, and then make forecasts and decisions based on that evidence. In this revised structure, students run the simulation first to generate information, and forecasting, evacuation decisions, and mitigation planning emerge from students’ interpretation of simulation results, rather than being judged against an initial unaided prediction.**

> **This shift reframes simulation-based inquiry from prediction confirmation to evidence-informed reasoning under uncertainty, aligning more closely with how forecasting is carried out in real-world hazard contexts.**

**"(Revised Structure)" expectation** (Wildfire_tasks L4867–4880), verbatim:

> In this task, students integrate their understanding of environmental factors that influence wildfire behavior, simulation affordances, and mitigation strategies using firelines and helitacks within a **mock wildfire forecasting and response scenario**. Based on simulation run results, students are asked to reason about which towns are at risk and within what time frame, and then to make **time-sensitive decisions** about issuing warnings, ordering evacuations, and deploying resources to protect communities. The task emphasizes **decision-making under uncertainty**, requiring students to balance scientific evidence with practical constraints.

> Before running the simulation, students are prompted to **identify and describe the current environmental conditions** for the scenario, allowing them to verify that the simulation is correctly configured. Students then run the simulation using the reported conditions and examine the results to determine **which towns are likely to be affected and when** (e.g., Peaksburg not affected; Hillsboro within 15 hours; Meadowland within 30 hours). Based on this evidence, students decide **whether and when to issue evacuation orders** and **which communities require immediate action**. Students then **select a town to protect** and **justify their decision** before proceeding to test mitigation strategies.

> Next, students use the simulation to deploy **helitacks and firelines** to protect the selected town. They test different mitigation strategies, observe their effectiveness, and document which tactics worked, which did not, and why. Students are expected to explain how their chosen strategies slowed or stopped wildfire spread, drawing on simulation evidence to justify why their approach was more effective than alternatives they tried.

> The simulation uses a **three-zone model** with fixed terrain types: **Zone 1 (mountains)**, **Zone 2 (foothills)**, and **Zone 3 (plains)**. These terrain types are preset and cannot be changed by students. A **single spark** is placed in **Zone 1 (mountains)**, and students cannot move the spark or add additional sparks.

> The default **vegetation types** are set as **forest** in Zone 1 and **shrub** in Zones 2 and 3. The **drought condition** is **mild drought** in Zone 1 and **medium drought** in Zones 2 and 3. These conditions represent the **stable environmental factors** for this scenario.

> Wind conditions are set to **30 miles per hour**, blowing from **west to east**, as the default values. Students may be instructed to use these wind settings to ensure a common forecasting and mitigation scenario across all runs.

**Simulation use expectation table** (Wildfire_tasks L4882–4893); bold = default.

| | Zone 1 parameter | Change | Zone 2 parameter | Change | Zone 3 parameter | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | **Mountains** | no | **Foothills** | no | **Plains** | no |
| Vegetation type | Forest with suppression / **Forest** / Shrub | yes | Forest / **Shrub** / Grass | yes | Forest / **Shrub** / Grass | yes |
| Drought level | Medium drought / **Mild drought** / No drought | yes | **Medium drought** / Mild drought / No drought | yes | **Medium drought** / Mild drought / No drought | yes |
| Wind speed & direction | 0 - 30 mph, **20 mph** — yes; 360 degrees, **West** — yes | | | | | |
| Sparks | 1 — no, spark location fixed | | | | | |

**Wind-speed inconsistency in source (not resolved):** prose says default 30 mph (L4880); this table says 20 mph (L4892, repeated L4945); LA2 says "default is 30 MPH W" and defines wind_good as "at least 20 MPH" (L4970–4971); the New 47 spec and Simulation setting table say 20 (L5107, L5156).

- **"Data analysis and interpretation expectation"**: heading present, body empty — not in source (L4895).
- **"Claim-explanation expectation"**: heading present, body empty — not in source (L4897).
- Keyed answer for old Q26: not marked in source. The revised-structure prose gives "Peaksburg not affected; Hillsboro within 15 hours; Meadowland within 30 hours" as an example (L4870), which implies Hillsboro is first reached; the scoring treats Q26 as 1 = correct / 0 = incorrect (L5086–5090).
- Rubric levels for explanations: not in source.

#### Student model / evidence (N = 527)

**LA1 descriptive stats** (Wildfire_tasks L4899–4918):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 8.2 m | 11.5 | 4.6 | [0, 70.5] |
| Simulation time (S_tt) | 94 s | 130 | 77 | [0, 2303] |
| Simulation running time (r_tt) | 45 s | 47 | 39 | [0, 587] |
| Run time per trial (r_t_ave) | 9 s | 6 | 7 | [0, 44] |
| Visits to the simulation part | 2.1 | 1.4 | 2 | [0, 10] |
| Simulation runs (trials) | 6.8 | 8.3 | 5 | [0, 101] |
| Visits to claim (Q26) | 1.4 | 0.9 | 1 | [0, 5] |
| Visits to explanation box (Q27) | 1.6 | 1.0 | 2 | [0, 6] |
| Visits to fire-management explanation box (Q30) | 1.0 | 0.5 | 1 | [0, 4] |

- 84.1 % took the 1st snapshot (Q28); 37.2 % annotated it.
- 82.2 % took the 2nd snapshot (Q29); 36.4 % annotated it.
- % who never ran: 21.8 % (L5063); "78.2 % of students did at least one simulation run" (L4949).

**Inquiry element navigation** (Wildfire_tasks L4921–4935). Sequence: "Simulation → most risky town predication claim (Q26) → explain the claim (Q27) → snapshot at 1d-12h with no firelines/helitacks (Q28) → snapshot of a re-run with firelines/helitacks (Q29) → explain how firelines and helitacks helped manage fire (Q30)".

| After… | Returned to simulation | Returned **and reran** |
| :-- | :-: | :-: |
| claim (Q26) | 26.2 % | 19.0 % |
| claim explanation (Q27) | 37.6 % | 28.3 % |
| first snapshot (Q28) | 69.6 % | 68.9 % |
| second snapshot (Q29) | 11.4 % | 10.6 % |
| fire management tool explanation (Q30) | 5.5 % | 4.9 % |

**LA2 parameter space** (Wildfire_tasks L4948–4979). "Terrain type (78.2 % of students did at least one simulation run)".

| Group | Variable | % |
| :-- | :-- | :-: |
| Terrain | tP_used | 78.2 % |
| | tF_used | 78.2 % |
| | tM_used | 78.2 % |
| Vegetation | vg_used | 0.2 % |
| | vs_used | 78.2 % |
| | vf_used | 78.2 % |
| | ve_used | 0.6 % |
| Drought | d0_used | 0.0 % |
| | d1_used | 78.2 % |
| | d2_used | 78.2 % |
| Wind | wind_used | 78.2 % (default is 30 MPH W) |
| | wind_good (at least 20 MPH, blowing from W; a little jiggle allowed; WSW, WNW ok) | 77.8 % |
| Sparks | Fixed | — |

**Fire-management tool usage:** "**Firelines used**: 62.4 %", "**Helitacks used**: 60.3 %" (L4978–4979).

**Correlation analysis** with `claim_score_max` (Wildfire_tasks L4981–5057):

| Variable | r | p | sig | Bold in source |
| :-- | :-: | :-: | :-: | :-: |
| ss_taken__from_log | 0.58 | 0.000 | *** | yes |
| any_ss_taken__from_log | 0.58 | 0.000 | *** | |
| num_ss_taken__from_log | 0.56 | 0.000 | *** | |
| num_unique_claims | 0.56 | 0.000 | *** | yes |
| all_ss_taken__from_log | 0.53 | 0.000 | *** | |
| ss2_taken__from_log | 0.52 | 0.000 | *** | |
| S_after_I | 0.52 | 0.000 | *** | |
| tM_used / vs_used / d2_used / d1_used / wind_used / tP_used / tF_used / vf_used / num_wind_speeds (each) | 0.51 | 0.000 | *** | |
| r_after_I | 0.51 | 0.000 | *** | |
| wind_good | 0.50 | 0.000 | *** | |
| sim_pattern | 0.44 | 0.000 | *** | yes |
| firelines_used | 0.35 | 0.000 | *** | |
| helitacks_used | 0.33 | 0.000 | *** | |
| n_helitack_events | 0.22 | 0.000 | *** | |
| n_fireline_events | 0.21 | 0.000 | *** | |
| tt | 0.13 | 0.003 | ** | |
| graph_displayed | 0.09 | 0.043 | * | |
| wind_angle_range | -0.04 | 0.414 | n.s. | |
| r_t_ave | -0.05 | 0.289 | n.s. | |

**LA3 Simulation patterns** (Wildfire_tasks L5059–5070). Header "(%) Claim Exp M"; two numeric columns populated.

| Simulation pattern | % | Claim |
| :-- | :-: | :-: |
| No simulation runs | 21.8 | 0.26 |
| Exploration only (no pattern 1 or 2) | 18.6 | 0.73 |
| Pattern 1 satisfied (but no pattern 2) | 10.2 | 0.89 |
| Pattern 2 satisfied (but no pattern 1) | 27.3 | 0.83 |
| Patterns 1 and 2 both satisfied | 22.0 | 0.87 |

Definitions verbatim:

- "Pattern 1: run for about 1d-12h without firelines and helitacks before taking the 1st snapshot"
- "Pattern 2: run for about 1d-12h or more, with firelines or helitacks before taking the 2nd snapshot"

Commentary, verbatim (Wildfire_tasks L5072–5074):

> For answering the claim, pattern 1 is important, but not pattern 2. So, the correlation between the claim score and the simulation pattern as displayed by this table makes some sense, but as the ANOVA analysis (see next) would tell us, the different mean values of the claim scores for all the sim patterns excluding the no simulation runs are not statistically significant.

> The simulation patterns do show that student behaviors satisfied patterns 1 and 2 quite frequently.

**ANOVA** (Wildfire_tasks L5076–5084): F-statistic 49.38940825562896, P-value 3.0141937356886594e-35. Tukey HSD pairs with p ≤ 0.05: (0-2) 0.000; (0-3) 0.000; (0-4) 0.000; (0-1) 0.000 — i.e. only "no simulation runs" differs from the others.

**Q26 claim distribution** (Wildfire_tasks L5086–5090):

| Score | Meaning | % |
| :-: | :-- | :-: |
| 1 | Correct | 70.3 % |
| 0 | Incorrect | 15.2 % |
| 0 | No answers | 14.4 % |

Explanation-score distribution: not in source.

#### Revised task design

**Revised text ("The Concord Wildfire", New 47)** (Wildfire_tasks L5096–5138), verbatim:

> Building firelines and using helitacks are important ways to fight wildfires, but they take time and cost a lot of money. Because of this, computer simulations can help decide the best way to use firelines and helitacks when a wildfire occurs.
>
> In the *Wildfire Explorer* below, the Concord Wildfire has just started at the spark location on the map and wind is blowing to the east.
>
> - First, run the model to see which towns the wildfire will reach.
> - Then, run the model again and again, using firelines and helitacks, to find the best way to protect one of the towns.

Simulation spec, verbatim (L5106–5110):

> **Wildfire Explorer (same as old 47)**
> **3 zone model, 1 spark fixed, West wind at 20 mph**
> **Zone 1: mountains (fixed), Forest, mild drought**
> **Zone 2: foothills (fixed), shrub, medium drought**
> **Zone 3: plains (fixed), shrub, medium drought**

Revised questions:

- Q1. "When you run the model **WITHOUT** firelines orhelitacks, which town(s) does the model show are at risk of wildfire? Select all that apply." 1) Peaksburg 2) Hillsboro 3) Meadowland
- Q2. "Which town did you try to protect?" 1) Peaksburg 2) Hillsboro 3) Meadowland
- Q3. "When you ran the model WITH the helitacks and/or firelines to try to protect the town you chose. Were you able to protect the town?" 1) Yes 2) No
- Q4. "Take a snapshot to support your answer in the previous question. The graph in your snapshot will show when firelines and helitacks were used."
- Q5. "If you successfully protected the town, explain how you did it. If you did not protect the town, explain why your method did not work."

Q5 exemplars, verbatim (L5134–5138):

> I protected the town by placing firelines near where the wildfire started. The fireline removed vegetation, so the wildfire could not keep spreading in that direction. I used helitacks a few times to slow the fire near the fireline until the fire stopped before reaching the town.

> I could not protect the town because the wildfire spread too fast. The helitacks only slowed the fire for a short time, and the wildfire eventually went around the firelines. Strong winds also pushed the fire toward the town.

> I was not able to prevent the fire from burning Hillsboro because the fire jumped the fire line I had deployed. Once it jumped the fire line, I had no time to react and the fire reached Hillsboro.

Keyed answer for Q1: not marked in source.

What changed vs original and why (the "why" is the bolded critique at L4859–4865, quoted above):

- The predict-before-running step (old Q26/Q27) is removed; students run first, then report which towns the model shows at risk. Reason: the simulation should be "a primary tool for aiding forecasting and decision-making", not "a post-hoc check".
- An explicit "Which town did you try to protect?" step (Q2) is added. Reason: "there is no explicit step in which students declare which town they intend to protect ahead of time".
- The timed "After 1 day and 12 hours" snapshot (old Q28) is removed; one snapshot remains (Q4), tied to the protect-the-town outcome.
- Simulation unchanged: "same as old 47" (L5106).

**Simulation setting table** (Wildfire_tasks L5148–5160):

| | Default Z1 | Default Z2 | Default Z3 | Correct (multiple runs) Z1 | Correct Z2 | Correct Z3 |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| Terrain | Mountains (fixed) | Foothills (fixed) | Plains (fixed) | Mountains (fixed) | Foothills (fixed) | Plains (fixed) |
| vegetation | Forest | Shrub | Shrub | Forest | Shrub | Shrub |
| drought | mild | medium | medium | mild | medium | medium |
| Wind speed | 20 | | | 20 | | |
| Wind direction | West | | | West | | |
| Spark, number | 1 | | | 1 | | |
| Spark, location | fixed | | | fixed | | |
| (extra row) | | | | Use both helitacks and firelines | | |

#### Simulation expectation → feedback categories

**Simulation expectation** (Wildfire_tasks L5140–5146), verbatim:

> Main:
> - Do not need to change vegetation, drought, and wind.
> - Run the model once without helitacks and firelines
> - Run the model multiple times with helitacks and firelines.

**SIMULATION FEEDBACK table** (Wildfire_tasks L5162–5171), reproduced in full:

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: Remember, you need to run the model. [Okay] | (empty) | (empty) |
| 2 | Ran the simulation with changed vegetation type, drought, or wind. | **Hazbot: Looks like you changed the Setup. Let’s run the model using the original settings! [Show me]** | 1. Reload button outlined; coach mark points to Reload button | 1. Hazbot: First, Reload your model. (Step 1 of 2) 2. Hazbot: Click to start to run the model! (Step 2 of 2) [Got it!] |
| 3 | Ran with original settings and with neither fireline nor helitack (but did not do the next step of running with fireline or helitack yet) | **Hazbot:** Try using firelines and helitacks to contain the fire! **[Show me]** | 1. Helitack and firelines buttons outlined; coach mark points to buttons | 1. Hazbot: First, Restart your model. (Step 1 of 2) 2. Hazbot: Add both a Fireline and a Helitack while the model is running. Click Start to begin! (Step 2 of 2) [Got it!] |
| 4 | Ran with original settings and with at least one fireline or helitack, but without first running with original settings with neither fireline nor helitack | Hazbot: Did you try running the model without firelines and helitacks to see where the fire spread? | 1. Restart the model; coach mark points to Restart button | 1. Hazbot: First, Restart your model. (Step 1 of 2) 2. Hazbot: Click to start to run the model! (Step 2 of 2) [Got it!] |
| 5 | Ran with original settings and with at least one fireline or helitack, after (or before) running with original settings with neither fireline nor helitack | Hazbot: Great job on this investigation! Keep working through the activity! | Confetti animation or subtle celebratory visual | (empty) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Make sure you have answered all the questions on this page! | (empty) | (empty) |

**Simulation Rubric (#0–#6):** not in source for this task.

#### Notes, open questions, unbuilt ideas

- This is the only table in these lines with a **history-dependent / ordering category** (category 4: used a tool without ever having done a no-tool baseline run). Category 5 then accepts the baseline "after (or before)" the tool run, so order is not actually enforced, only presence of both run types. (Wildfire_tasks L5169–5170)
- Success requires "at least one fireline **or** helitack" (category 5), while the Simulation setting row says "Use both helitacks and firelines" and the category 3 coach text says "Add both a Fireline and a Helitack". (L5160, L5168, L5170)
- "Run the model multiple times with helitacks and firelines" is expected but not checked. (L5146)
- Category 4 has no "[Show me]" in its text although it has coach marks. (L5169)
- Category 2 feedback text is entirely bold in the source, unlike the equivalent rows elsewhere. (L5167)
- **Unbuilt parts of the "(Revised Structure)"** (L4868–4874) not present in New 47 questions or feedback: students identifying/describing current environmental conditions to verify configuration; determining *when* each town is reached ("Hillsboro within 15 hours; Meadowland within 30 hours"); deciding whether/when to issue evacuation orders and which communities need immediate action; **justifying** the choice of town to protect (New 47 Q2 only asks which); documenting which tactics worked and comparing against alternatives tried.
- Wind default discrepancy 30 mph vs 20 mph (see Target student performance) — unresolved in source.
- Empty section headings: "Data analysis and interpretation expectation", "Claim-explanation expectation" (L4895–4897).
- The original task's prediction horizon ("first 24 hours", Q26) did not match its snapshot time ("1 day and 12 hours", Q28). (L4838, L4846)
- Pattern analysis conclusion: once students ran at all, sim pattern did not differentiate claim score (ANOVA), i.e. the prediction claim (70.3 % correct) was largely answerable without the intended run pattern. (L5072, L5081–5084, L5088)
- Typo preserved from source: "orhelitacks" (L5112), "predication" (L4922).
- Struck-through text: none visible in this plain-text export for this task.

---

### Task 54/55 (old 54) — Future wildfire risk (severe drought, containment)

Source labels: "Task 54", "Original Wildfire 54", "New Wildfire 54" (Wildfire_tasks L5173, L5314–5316). This page is in a different activity from the others (original activity_11966; new activity 14180).

#### Task goal & inquiry type

- **Classification:** not explicitly labelled in the source for this task; content is mitigation under a climate-change (severe drought) scenario. The inquiry-expectations section opens with the flag "**(May need to tighten this scenario)**" (Wildfire_tasks L5200).
- Designer's open questions, verbatim (L5202):

  > Should this be run simulation with given setting. Which town is at risk and then use mitigation. Successful? If not try to vary environmental conditions when mitigation can be successful? There is no snapshots requirement, just playing. What students do need to learn? Finding no and plus some more learning as a result of finding no answers.

**Original task text** (Wildfire_tasks L5174–5184), verbatim:

> The video on the prior page suggested that models, such as Wildfire Explorer, can be helpful for thinking about how wildfires might behave in the future. You can use the Wildfire Explorer model to investigate how climate change could impact the spread of wildfires and fire containment efforts.
>
> You can now set the Wildfire Explorer model to have a **Severe Drought** in each zone. First, set all the zones to Severe Drought and run the model. Then, try building fire lines and using helitacks to contain the fire and save each town that is at risk. You can experiment with the other variables in the model like wind and vegetation type.
>
> **Can wildfires be contained by firelines and helitacks in extremely dry conditions?**

- Q13. "**Run the model several times, placing sparks in different locations.** Were you able to contain the wildfire successfully with fire lines and helitacks when there is a severe drought? Why or why not?"
- Q14. "**Scientists use models like Wildfire Explorer.** What limitations do you think scientists encounter when they use models to investigate wildfires in the real-world?"

#### Target student performance

**Exemplar response for old Q13** (Wildfire_tasks L5210), verbatim:

> I was not able to contain the fire. In many cases, the firelines I built were completely useless. The fire burned right over them without being slowed down at all. The helitacks were equally useless, as they did not cover enough area or slow down the fire enough to stop it from spreading. Both took too long to regenerate to be used again!

**Bolded design principle** (Wildfire_tasks L5212): "**Students should not leave the Wildfire Module feeling that all hope is lost!**"

Discussion guidance, verbatim (L5214–5223):

> Have students share their ideas on how people and their communities can prepare for more frequent or intense wildfires. The final pages of the module were designed to help drive students to think on both a local and global scale.
>
> Some questions to seed the discussion on mitigation and preparedness are:
> - What should a mountain town’s plan include for a future wildfire?
> - What might a town do to reduce impact of fire and smoke hazards?
> - What environmental plans might a town try to institute?
> - Will these things make a difference even as the climate changes?
>
> This model has an additional *severe drought* setting that students can use to simulate the low moisture conditions that may occur with climate change. Under certain conditions, such as severe drought and high winds, fire lines and helitacks will not work to contain the fire. It is important for students to understand how much more difficult it will be to contain wildfires in the future if global temperatures continue to rise.

**Simulation use expectation table** (Wildfire_tasks L5225–5234); bold = default.

| | Zone 1 parameter | Change | Zone 2 parameter | Change | Zone 3 parameter | Change |
| :-- | :-- | :-: | :-- | :-: | :-- | :-: |
| Terrain type | **Mountains** | no | **Foothills** | no | **Plains** | no |
| Vegetation type | Forest with suppression / Forest / **Shrub** | yes | Forest / **Shrub** / Grass | yes | Forest / **Shrub** / Grass | yes |
| Drought level | Severe drought / Medium drought / Mild drought / **No drought** | yes | Severe drought / Medium drought / Mild drought / **No drought** | yes | Severe drought / Medium drought / Mild drought / **No drought** | yes |
| Wind speed & direction | 0 - 30 mph, **10 mph** — yes; 360 degrees, **SSE** — yes | | | | | |
| Sparks | 3 — yes | | | | | |

- **"Data analysis and interpretation expectation"**: heading present, body empty — not in source (L5236).
- **"Claim-explanation expectation"**: heading present, body empty — not in source (L5238).
- Rubric for Q13/Q14 responses: not in source. The only rubric is the Simulation Rubric below.

**Revised-page expectations (New 54)** (Wildfire_tasks L5337–5355):

- Q13 note: "Student answers will depend on where they placed the spark, which terrain settings they used, where the initial spark(s) were placed, and how the firelines and helitacks were deployed."
- Q14 "If they saved any towns, students might say something like:"
  - "I placed the spark(s) in the corner of the map so that with the wind, it spread away from the towns."
  - "I placed the spark by the water, so there was a barrier."
  - "I placed the sparks at the top of mountains so they spread less."
  - "I dropped water repeatedly on the same city so that it was no longer in a drought condition."
- Q14 "If they did not save towns, students might say something like:"
  - "The wildfires jumped over my firelines."
  - "The helitacks couldn’t drop enough water to counter the fire spread."
  - "The fire spread so fast, and the helitacks and firelines took too long to regenerate, so I could not keep up."
  - "The fire started too close to the city, and so I was doomed."
- Q15 exemplar: "In a Severe Drought condition, the land is very dry and there is a lot of fuel, so the fire gets intense and moves quickly. When this occurs, the firelines and helitacks struggle to keep up with the intensity and speed of the fire."
- Q15 teacher tip, verbatim:

  > While the previous question focused on the specifics of the students’ simulation runs, this question focuses more on *the general process of attempting to contain a fire when there is a severe drought*.
  > Scientists use models to attempt to predict where fires may start and spread. Then, they allocate resources to the areas that will have the highest likelihood of being impacted by the fires. This allows them to take actions to mitigate the chances of the fires spreading fast and far, but sometimes this is harder to do than others.
  > Students may have noticed in earlier activities that fire lines are not always effective. Firelines need to be drawn quickly and before the fire has gained momentum to have maximum effect. Under certain conditions in the model, such as when there is an “extreme drought” or when there are very high winds, a fire will burn right through the fire lines. This simulates real world fire spread where wind can carry embers and a fire can jump the gap in the vegetation that a fireline creates. In severe drought areas, this occurs frequently, making fire containment challenging.

#### Student model / evidence (N = 606)

**LA1 descriptive stats** (Wildfire_tasks L5240–5254):

| Measure | M | SD | Median | Range |
| :-- | :-- | :-- | :-- | :-- |
| Task time (tt) | 6.3 m | 8.7 | 3.9 | [0, 70.7] |
| Simulation time (S_tt) | 100 s | 182 | 67 | [0, 2979] |
| Simulation running time (r_tt) | 31 s | 70 | 16 | [0, 1132] |
| Run time per trial (r_t_ave) | 8 s | 10 | 6 | [0, 112] |
| Visits to the simulation part | 1.0 | 0.8 | 1 | [0, 5] |
| Simulation runs (trials) | 5.1 | 14.1 | 3 | [0, 290] |
| Visits to explanation box (Q13) | 1.8 | 1.0 | 2 | [0, 6] |
| Visits to uncertainty part (Q14) | 1.4 | 0.8 | 1 | [0, 5] |

- Snapshot stats: none (no snapshot on this task) — not in source.
- % who never ran: implied 30.4 % from "69.6 % of students did at least one simulation run" (L5280); the complement is not stated in the source.

**Inquiry element navigation** (Wildfire_tasks L5258–5266). Sequence as written: "Explain fire management with severe drought (Q13) → discuss limitations of wildfire simulation model (Q14) → simulation" (i.e. on the original page the simulation sat **below** the questions).

| After… | Returned to simulation | Returned **and reran** |
| :-- | :-: | :-: |
| explanation (Q13) | 17.3 % | 14.0 % |
| discussion of the model limitation (Q14) | 5.8 % | 3.8 % |

**LA2 parameter space** (Wildfire_tasks L5279–5313). "Terrain type (69.6 % of students did at least one simulation run)".

| Group | Variable | % |
| :-- | :-- | :-: |
| Terrain | tP_used | 69.6 % |
| | tF_used | 69.6 % |
| | tM_used | 69.6 % |
| Vegetation | vg_used | 2.8 % |
| | vs_used | 69.5 % |
| | vf_used | 3.6 % |
| | ve_used | 2.6 % |
| Drought | d0_used | 46.4 % |
| | d1_used | 2.1 % |
| | d2_used | 2.8 % |
| | d3_used | 39.3 % (severe drought due to future climate change) |
| Wind | wind_used | 68.8 % (default is 10 MPH SSE) |

Sparks:

- One spark in each zone: 39.8 %
- Three sparks in any zone: 54.6 %
- Two sparks in any zone: 3.1 %
- One spark only in any zone: 19.6 %

**Fire-management tool usage:** "**Firelines used**: 53.3 %", "**Helitacks used**: 53.1 %" (L5312–5313).

Not in source for this task: correlation analysis; LA3 simulation-pattern table; ANOVA; claim/explanation score distributions (the original page had no multiple-choice claim).

Key evidence reading (numbers only, from the above): only 39.3 % of students ever used the severe-drought setting that the task is about, while 46.4 % ran with the default no-drought setting.

#### Revised task design

**Revised text ("Future wildfire risk", New 54)** (Wildfire_tasks L5318–5335), verbatim:

> The video on the previous page suggested that models, such as the *Wildfire Explorer*, can be helpful for thinking about how wildfires might behave in the future. You can use the Wildfire Explorer to investigate how climate change could impact the spread of wildfires and fire containment efforts.
>
> **Can wildfires be contained by firelines and helitacks in severely dry conditions?**
>
> 1. Set all the zones to the new drought setting: **Severe Drought**.
> 2. Place at least 1 spark.
> 3. Run the model once and observe what happens.
> 4. Rerun the model using firelines and helitacks to try to save the towns.

Revised questions:

- Q13. "Which statement best matches your simulation result under the Severe Drought condition?" 1) I was not able to save any of the towns. 2) I was able to save some of the towns. 3) I was able to save all the towns. 4) I saved all the towns and fully contained the fire(s).
- Q14. "If you saved any towns, how did you do it? If not, what made it hard?"
- Q15. "Explain why wildfire containment is challenging when the region has a severe drought."

Discussion Points block repeated on the revised page (L5357–5367): "**Students should not leave the Wildfire Module feeling that all hope is lost!**" followed by the same four seed questions (wording differs only by "the impact").

What changed vs original (no explicit "why" paragraph; the motivating notes are the "(May need to tighten this scenario)" flag and questions at L5200–5202, and the LA2 finding that only 39.3 % used severe drought):

- Free exploration ("You can experiment with the other variables in the model like wind and vegetation type"; "Run the model several times, placing sparks in different locations") is replaced by a numbered 4-step procedure.
- "extremely dry conditions" → "severely dry conditions".
- The open "Were you able to contain… Why or why not?" (old Q13) is split into a multiple-choice outcome (new Q13) plus two explanation prompts (new Q14, Q15).
- The model-limitations question (old Q14) is removed from this page.
- A baseline step is added ("Run the model once and observe what happens") before the mitigation rerun.

**Simulation setting table** (Wildfire_tasks L5376–5388):

| | Default Z1 | Default Z2 | Default Z3 | Correct (multiple runs) Z1 | Correct Z2 | Correct Z3 |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| Terrain | Mountains (fixed) | Foothills (fixed) | Plains (fixed) | Mountains (fixed) | Foothills (fixed) | Plains (fixed) |
| vegetation | Shrub | Shrub | Shrub | Shrub | Shrub | Shrub |
| drought | No | no | no | severe | severe | severe |
| Wind speed | 10 | | | 20 | | |
| Wind direction | SSE | | | West | | |
| Spark, number | 3 | | | 1 | | |
| Spark, location | (empty) | | | Any zone | | |
| (extra row) | | | | Use both helitacks and firelines | | |

(In-source inconsistency, not resolved: the "Correct" column lists wind 20 / West and 1 spark, but the expectation says "Do not need to change vegetation and wind", the task text says "Place at least 1 spark", and no feedback category checks wind or spark count. The 20/West/1 values match the Task 47 setting table.)

#### Simulation expectation → feedback categories

**Simulation Rubric** (placed under the original task text; Wildfire_tasks L5189–5196), verbatim:

> **Simulation Rubric**
> **# 0: Never go there**
> **# 1. Go there but never run the model**
> **# 2. Run the model but no helitack and no fireline**
> **# 3. Run the model with fireline but no helitack or helitack but no fireline**
> **# 4. Run the model with at least one fireline and one helitack**
> **# 5. Run the model with one fireline and more than one helitack**
> **# 6. Run the model with more than one fireline and more than one helitack**

No student distribution across rubric levels #0–#6 is given: not in source.

**Simulation expectation (New 54)** (Wildfire_tasks L5369–5374), verbatim:

> Main:
> - Do not need to change vegetation and wind.
> - Change the drought level to severe drought for all three zones.
> - Run the model multiple times with helitacks and firelines.

**Simulation Feedback table** (Wildfire_tasks L5390–5398), reproduced in full:

| Category | Student Action | Feedback to Student (Text) | Visual Feedback | Text to Go with Coach Marks |
| :-: | :-- | :-- | :-- | :-- |
| 1 | Did not run the simulation. A.k.a. Click button (before they do anything else) | Hazbot: Remember, you need to run the model. [Okay] | (empty) | (empty) |
| 2 | Ran the simulation with changed vegetation but without severe drought assigned to all three zones. | **Hazbot: L**et’s focus on **severe drought** conditions**. [Show me]** | 1. Restart button outlined; coach mark points to Restart button 2. Setup button outlined; coach mark points to Setup button 3. Setup panel outlined; coach mark points to Setup panel | 1. Hazbot: First, Restart your model. (Step 1 of 3) 2. Hazbot: Now click the Setup button. (Step 2 of 3) 3. Hazbot: Change the drought in each zone to severe! Then run the model again. (Step 3 of 3) [Got it!] |
| 3 | Ran with original vegetation setting and severe drought across all three zones but without fireline or helitack | **Hazbot:** Try using firelines and helitacks to contain the fire! **[Show me]** | 1. Helitack and firelines buttons outlined; coach mark points to buttons | 1. Hazbot: First, Restart your model. (Step 1 of 2) 2. Hazbot: Add both a Fireline and a Helitack while the model is running. Click Start to begin! (Step 2 of 2) [Got it!] |
| 4 | Ran with original vegetation setting and severe drought across all three zones and with at least one fireline or helitack in one or more trials | Hazbot: Great job on this investigation! Keep working through the activity! | Confetti animation or subtle celebratory visual | (empty) |
| 100 | Student repeats run after success and wants more feedback from Hazbot | Hazbot: Make sure you have answered all the questions on this page! | (empty) | (empty) |

#### Notes, open questions, unbuilt ideas

- **"(May need to tighten this scenario)"** and the designer's unresolved questions (L5200–5202), including the unbuilt idea "If not try to vary environmental conditions when mitigation can be successful?" and the framing "Finding no and plus some more learning as a result of finding no answers."
- **"Students should not leave the Wildfire Module feeling that all hope is lost!"** appears twice (L5212, L5358) as a discussion point; nothing in the Hazbot feedback table or the simulation addresses it (the success message is the generic "Great job on this investigation!").
- **State-space gaps in the feedback table** (as written; L5395–5397):
  - Category 2's condition is "changed vegetation **but** without severe drought assigned to all three zones". A run with *default* vegetation and no severe drought (the most common real behaviour: d0_used 46.4 %) is not literally covered by any row.
  - A run with changed vegetation **and** severe drought in all zones is not covered by any row (categories 3 and 4 both require "original vegetation setting"), although the original task invited experimenting with vegetation.
  - Wind changes are not mentioned in any category.
- Success (category 4) needs "at least one fireline **or** helitack"; the Simulation setting row says "Use both helitacks and firelines" and the category 3 coach text says "Add both a Fireline and a Helitack". (L5388, L5396–5397)
- The **Simulation Rubric #0–#6** is finer-grained than the feedback table: rubric levels #4–#6 (counts of firelines/helitacks) and #0 (never visited) have no feedback counterpart; feedback categories 2 (severe-drought check) have no rubric counterpart. (L5189–5196 vs L5392–5398)
- Task steps 3–4 (baseline run, then rerun with tools) are not checked as a sequence, unlike Task 47's category 4. "Run the model multiple times" is not checked. (L5325–5326, L5374)
- "Place at least 1 spark" (L5324): no feedback category for "no spark placed"; this is the only task in this fragment where the spark is not fixed.
- Terminology drift in the teacher tip: "extreme drought" (in quotes) vs the setting name "Severe Drought". (L5355)
- "Correct" column wind/spark values inconsistent with expectation (see Revised task design).
- Category 2 bolding is irregular in source ("**Hazbot: L**et’s focus on **severe drought** conditions**. [Show me]**"); intended text: "Hazbot: Let’s focus on severe drought conditions. [Show me]". (L5395)
- Empty section headings: "Data analysis and interpretation expectation", "Claim-explanation expectation" (L5236–5238).
- No LA3 / correlation / claim analysis was done for this task (nothing between L5313 and L5314).
- Struck-through text: none visible in this plain-text export for this task.

---

### Trailing material

(Wildfire_tasks L5399–5700) After the Task 54 Simulation Feedback table the file contains **no further text**: only bare `[image]` placeholder lines, one on every even-numbered line from L5400 through L5700 (151 placeholders), separated by blank lines. These are the export's stand-ins for the embedded images referenced earlier as `![][imageNNN]` (within this fragment's range the references run image102–image151). No appendices, notes, captions, links, or tables follow Task 54. The Read tool returned a line 5700, one more than the stated 5699.

### Links and external documents referenced in lines 3862–5700

Run keys present in some "New Wildfire" URLs are omitted here.

| What | Identifier | Source line |
| :-- | :-- | :-- |
| Google Slides deck, link text "pictures are here" (maps for New 43 Case 1/Case 2); title not given in source | `https://docs.google.com/presentation/d/1bclQ6m9uT81l1st4mWvMpes_SFh2TqVGtvfAErT7SzU/edit?slide=id.g3e0a49a2ccb_0_7` | L4353 |
| Original module (teacher edition), Activity Player | sequence `https://authoring.concord.org/api/v1/sequences/623.json`, domain learn.concord.org, domain_uid 81503; activity_11965 pages page_147812 (42), page_147813 (43), page_147815 (45), page_147817 (47); activity_11966 page_147821 (54) | L3863, L3979, L4403, L4825, L5173 |
| New Wildfire 42 / 43 / 45 / 47 | `https://authoring.concord.org/api/v1/activities/14179.json`; pages page_162907 (42), page_3 and page_162908 (43), page_162910 (45), page_162912 (47); `mode=teacher-edition` variants | L3878–3879, L4346–4347, L4716–4717, L5093–5094 |
| New Wildfire 54 | `https://authoring.concord.org/api/v1/activities/14180.json`, page_162917; `mode=teacher-edition` variant | L5315–5316 |

No Google Drive folder links and no other Google Doc links appear in these lines.

---

## 2B. The Feedback Tables as authored, and as shipped

Sections C1–C3 below were extracted from the overview tab of the sheet, the generated rule-sets, the validation playbooks, specs and Slack threads. C2 is the per-tab catalog of factor variables, pseudo-code conditions, Round 1/2/3 feedback and visual feedback; compare each tab with the pre-sheet draft table in the matching task section of §2 to see what changed between the researchers' draft and the authored rule. C4 (design decisions) is placed in §4.

### C1. The Feedback Tables sheet: sources, vocabulary, DSL

**Provenance and scope of this fragment.** Everything below is taken from the local mirror at `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/sources/`. Citation short forms: `sheet-csv` = `gdrive/1AUfg2Gg3J0eusldNMecmRtbAGvecTjLviTd19FA6bT0.csv` (the README/overview tab, 56 lines); `dsl-grammar.md` = `repo-doc__wildfire-model__src_hazbot_dsl-grammar.md.txt` (auto-generated dump of the same README tab); `rule-sets_NN.ts` = `repo-src__wildfire-model__src_hazbot_rule-sets_NN.ts.txt`; `validation_NN.md`, `localhost-urls.md`, `TBD.md`, `update-workflow.md`; `specs_WM-NN`; `slack__DATE` (with a/b/c suffix in file-timestamp order where one date has several threads); `artifact__WM61`; `gdrive__Translating` = `gdrive__Translating_Data_Insights_into_Feedbacks.txt` (Sam Gweon's design doc, consulted only where a spec quotes it). Line numbers are those of the mirrored `.txt` files.

**What is and is not in the mirror.** Only the first (README/overview) tab of the Google Sheet was mirrored (`gdrive__Wildfire_Hazbot_Feedback_Tables.txt` l.1: "[CSV: 57 rows; first 8 shown]"). The per-task tabs, the SIMINIT tab and the RELATIONS column cells are **not in mirror** as sheet cells. The per-task content in C2 is therefore reconstructed from the generated TypeScript rule-sets, which are a mechanical extraction ("AUTO-GENERATED — DO NOT EDIT — re-run scripts/extract-hazbot-sheets.js", `rule-sets_23.ts` l.1) and which reproduce "byte-for-byte" on re-extraction (`update-workflow.md` l.27). The extractor script's implementation (`scripts/extract-impl.js`), the hand-written sim-prop/factor-variable implementations (`sim-props.ts`, `factor-variables.ts`), `tour-map.tsx` and `feedback-levels.ts` are also **not in mirror**; their behaviour is cited from specs.

**The sheet itself.** Google Sheet "Wildfire Hazbot Feedback Tables", ID `1AUfg2Gg3J0eusldNMecmRtbAGvecTjLviTd19FA6bT0` (created 2026-04-22, last modified 2026-09-01 per `gdrive/manifest.json`). Sam Gweon announced the "Log Data PseudoCode" columns on 2026-04-27: "The idea of the 'Log Data PseudoCode' and the accompanying information is that it should take a short step to generate a code based on them." (`slack__2026-04-27` l.4). Structure, as described in the repo docs: a `README` tab (dumped to `dsl-grammar.md`), a `SIMINIT` tab, and one rule-set tab per task; README/SIMINIT are skipped by the extractor "by the absence of a category block" (`TBD.md` l.50-55). Authorship is split: Sam "is not the primary author of the `studentAction`, feedback and coach-mark cells" (`specs_WM-51` l.54); "Trudi and Sam own the content" of Round 2/3 wording (`specs_WM-46` l.118).

#### C1.1 Overview tab, verbatim key definitions

| Term | Verbatim definition (source) |
|---|---|
| Sources | "wildfire task analysis and revision" / "log data analysis work" (`sheet-csv` l.1-2) |
| Categories | "The categories of student behaviors as summarized in this document are from the first source, a result of log data analysis work plus collective assessment of what important behaviors to capture. Here, behaviors are defined mostly as student's simulation-use behaviors (but not always; see "Feedback Mechanism" below for the meaning of any category >= 100). The categories presented here are related to, but quite different from (and simpler than), the categories presented from the log data analysis alone. [...] The category has a monotonic character in that as student's simulation use behavior improves the category will increase. However, any category >= 100 is to be identified with the maximum category value below 100, as far as the student's simulation use behavior and the corresponding log data pseudo-code are concerned. In terms of implementation, a simulation log data analysis module many be responsible for computing any category values below 100, and any category >= 100 may best be computed in a differet module ("feedback mechanism" module, e.g.)." (`sheet-csv` l.3) |
| New log data format | `https://wildfire.concord.org/branch/new-log-events/index.html?logMonitor=true` (`sheet-csv` l.4) |
| Feedback Mechanism | "the feedback is to be given in response to the student's clicking of a certain button, defined as the "Hazbot Analysis" button. [...] any category >= 100 lacks pseudo code. [...] category >= 100 is defined as a category that does not involve any new simulation-use behavior compared to the maximum category below 100. In other words, a category >= 100 means that some other notable non-simulation action was taken after the maximum simulation-use category (the maximum value of the category below 100) has been attained. An example of such a spurious non-simulation action is a repeated unnecessary clicking of the "Hazbot Analysis" button after the feedback for the sub-100 maximum category value was received." (`sheet-csv` l.5) |
| Factor Variables | "Factor variable names start with a lowercase character and is formatted in Camelcase, e.g., ranSimulation." (`sheet-csv` l.7) |
| Operators | "AND, OR, NOT, WITH, >, <, ==, !=, >=, <= (all uppercase or symbols)" (`sheet-csv` l.8) |
| Simulation Property | "Simulation property names start with an upper case character, and is formatted in Camelcase, e.g., OneSparkPerZone. A simulation property defines a property of a collection of simulation runs represented by a factor variable (see the discussion on "Range" below), although often the range of a factor variable is 1, in which case a simulation property is a property of only one simulation run (as in the case of the factor variable "ranSimulation")." (`sheet-csv` l.9) |
| Events | "Event id appearing alone indicate a log event, e.g., SimulationStarted." (`sheet-csv` l.10) |
| Event data | "Event related data are indicated by event id followed by -> and then a cascade of props to evaluate, e.g., SimulationStarted->sparks.<j>.zoneIdx. The notation .<i> (or .<j>) means taking an array element at index variable i where i can run from 0 to array length - 1." (`sheet-csv` l.11) |
| Code Evaluation Order | "The highest category must be tested first. If any category succeeds, then stop. If fails, then test the next lower category." (`sheet-csv` l.12) |
| Real Time Use | "On accepting a new log data event, only those categories greater than the previously calculated category need be tested. Namely, on consuming a new log event, the category can only increase." (`sheet-csv` l.13) |
| The Range of Factor Variable | "Some factor variables concern properties of only one simulation run, and some a relationship between two successive ones. Generally, there may be a factor that involve relations among multiple successive simulation runs. Let us call such number of successive simulation runs the "range". The range of a typical factor variable is only 1 or 2 [...] (All factor variables in this document are range 1 with some exceptions (uniqueWindValuesUsed and uniqueNonZeroWindValuesUsed in 24 and triedAllVegetations in 34); some range 2 factor variables would have appeared for old (= pre-May-2026) version activities 43 through 47.)" (`sheet-csv` l.14, repeated l.39) |

Note the README still names `triedAllVegetations` in tab 34 although the 2026-08-20 re-extract left it "no longer referenced" (`localhost-urls.md` l.187); the README is stale on that point.

#### C1.2 `WITH` (verbatim rules and examples)

"While all operators may be familiar, WITH may not be. Here is the definition." (`sheet-csv` l.16)

1. "WITH is followed by a simulation property (hitherto referred to as "prop" in short) or, more generally, any operations involving props only ("prop expression")." (l.17)
2. "A prop expression starts with a prop name, consists only of operators and prop names, and ends right after the last prop name not followed by any more prop expression." (l.18)
3. "<var-w-prop-expression> (= variable name possibly followed by WITH <prop expression>) must be computed first, by taking the full possible "WITH <prop expression>", before applying any operators surrounding <var-with-prop-expresion>. This is a fundamental unit in building the full boolean expression." (l.19)
4. "In the above definition, props start with uppercase letters, and so WITH is followed by a camelcased ID starting with an uppercase letter only. (In this sense WITH is really an unnecessary keyword but it seems to add to the readability.)" (l.20)
5. "A prop expression can be thought of as a javascript property of a factor variable [...] Any factor variable may be seen as simple boolean (no prop expressions associated) or complex boolean (prop expressions associated with it). A complex boolean may be represented, in javascript, as an object when true [...] This way, the set of all prop expressions relevant to an activity can be tracked/cached/saved (as an object-form of factor variable) to help with the state management." (l.21)

| Ex. | Expression | Parenthesized | Meaning (verbatim) |
|---|---|---|---|
| a | `setDroughtLevel AND NOT ranSimulation WITH UniqueVegetationPerZone` | `setDroughtLevel AND NOT (ranSimulation WITH UniqueVegetationPerZone)` | "There is one simulation run with drought level set, and there is one simulation run with unique vegetation per zone. And the two runs may differ." (l.23-25) |
| b | `ranSimulation WITH UniqueVegetationPerZone AND NOT UniformDroughtLevels` | `ranSimulation WITH (UniqueVegetationPerZone AND NOT UniformDroughtLevels)` | "There is one simulation run with unique vegetation per zone and non-uniform drought levels. And both conditions must be satisfied by a single simulation run." (l.27-29) |
| c | `ranSimulation WITH UniqueVegetationPerZone AND ranSimulation WITH NOT UniformDroughtLevels` | `(ranSimulation WITH UniqueVegetationPerZone) AND (ranSimulation WITH NOT UniformDroughtLevels)` | "There is one simulation run with unique vegetation per zone and there is one simulation with non-uniform drought levels. And the two runs may be distinct." (l.31-33) |
| d | `ranSimulation WITH UniqueVegetationPerZone AND NOT UniformDroughtLevels AND setWind` | `(ranSimulation WITH (UniqueVegetationPerZone AND NOT UniformDroughtLevels)) AND setWind` | "There is one simulation run with unique vegetation per zone and non-uniform drought levels. and there is one simulation run with wind set. The first run and the second run may be distinct. The firs run must satisfy the two condition (vegetation and drought levels) at the same time." (l.35-37) |

**Precedence** (l.40-45): "i: <var-w-prop-expression> takes the highest precedence (rule 3 above)."; "ii: <prop-expression> is a "normal" unary/binary expression based on <prop-id> and operators."; "iii: <log-data-pseud-code-expression> is a "normal" unary/binary/relational expression based on <var-w-prop-expression>'s and operators."; "Note 1: [...] left associative, 'AND' first (= high precedence) than 'OR'."; "Note 2: The NOT operator applies to <prop-id> or <var-w-prop-expression> without any parenthesis. NOT has a higher precedence than AND. If NOT is to apply to a binary expression, then the whole binary expression must be parenthesized (see the "44" sheet, for an example)."

**How the shipped engine reads these.**
- `WITH` is an existential over run readings: the generated playbooks render `ranSimulation WITH X` as "exists a `ranSimulation` reading where: [...]" (`validation_23.md` l.52-54). Two `WITH` clauses each "bind their own `WITH` reading" and so may be satisfied by different runs (`specs_WM-28` l.52-53).
- Lowercase identifiers resolve to hand-written "session-history predicates" in `factor-variables.ts`; UpperCamelCase identifiers to "single-reading predicates bound by `WITH`" in `sim-props.ts`. "The engine refuses to load if an expression names an identifier with no implementation" (`specs_WM-51` l.32). "The code has a full interpreter for your expressions so the code in the sheet is what is actually being run." (Doug Martin, `slack__2026-05-12` l.112.)
- A sim-prop appearing outside a `WITH` binding "is a **parse error**" (`specs_WM-54` l.212). The "greedy-`WITH`" rule also absorbs an unparenthesized `OR` (only tab 54 used that form; `specs_WM-54` l.211).
- Counts: set-valued factor variables are compared with `.size` and a relational operator, e.g. `uniqueWindValuesUsed.size > 1` (`rule-sets_24.ts` l.80). No other count syntax is used by any shipped expression. A run-count factor variable `simulationRuns` exists in the bridge but "No ruleset category depends on the run count" (`slack__2026-06-04` l.12).
- `ranSimulation` on tabs 23-41: "At least one "SimulationStarted" event was recorded." (`rule-sets_23.ts` l.80). On tabs 44/46: "At least one "non-resuming SimulationStarted" event was recorded." with the pause/resume definition quoted in C2 (`rule-sets_44.ts` l.67-69).
- Typos are fixed at source, never tolerated by the parser: "the engine refuses to silently accept unknown identifiers" (`update-workflow.md` l.160); early typos `setVegation`, `ForestWAWOSuppresion`, `setAntVar`, `setVegetatoin` were corrected by Sam on 2026-05-05 (`slack__2026-05-05b` l.18-25).

#### C1.3 RELATIONS (verbatim)

- "New Column (2026-08-19): Certain constraints are expressed in "RELATIONS" columns. We anticipate that these relations form a DAG in the most general use case (a cyclic case may be entertained theoretically, but seems unwanted or unnecessary)." (`sheet-csv` l.47)
- "Motivation: To help with finding logical "black holes" or doing a full coverage test. Also, to help with the process of writing pseudo-codes." (l.48)
- "Definition: For each factor variable or sim prop, possible pair-wise relations are given. Multiple pair-wise relations ("edges" in DAG lingo), if they occur (so far none at the time of this writing), are delimited by ';'. Each pair-wise relation is a string that contains a single "->". The string that comes before "->" is the source node name (if blank, it is the factor name or the sim prop name for that row) or a relational expression (e.g., "(uniqueWindValuesUsed.size > 1)", see tab "24"). and the string that comes after '->" is the target node name." (l.49)
- "Any path or subpath in the DAG means the path of an automatic flow of TRUE. For example, consider "A->B->C". If B is true, then C is necessarily true. [...] At the same time, any path or subpath in the DAG means an automatic backflow of FALSE." (l.51-54)
- "Automatic Relation: Any sim prop has an automatic relation "->ranSimulation" and this must be included in the DAG. (This automatic relation is not explicitly given in any table, but implied.) There are no other implicit automatic relations except derived rules (e.g., A->C given two rules A->B, B->C)." (l.55)
- "How to Use: [...] If there are N such boolean units, in principle we need to try 2^N cases to do the full coverage test, if we do not consider any relations. [...] the number of cases to examine will be significantly less than 2^N if we apply the contraints expressed in the table." (l.56)
- "Connection to Run Profile Test: The above is more of a theoretical approach to finding logical holes. A more empiricial approach is to take the real simulation and let the computer mock-try all possible combinations of runs. [...] The two approaches can also be mutually beneficial." (l.57)

The RELATIONS cell values themselves are **not in mirror**. What is recorded about them: "37 edges across 8 of the 11 tabs"; the consistent hierarchy `setTerrainType`/`setVegetation`/`setDroughtLevel -> setAnyZoneVar -> setAnyVar -> ranSimulation`; `ForestWAWOSuppression -> setVegetation`; `(uniqueWindValuesUsed.size > 1) -> ranSimulation`; tabs 34, 47 and 54 have none (`slack__2026-08-19b` l.6, l.10). Sam: "34, 47, 54 do not have any edges, because I could not think of any! I believe there is no dependency other than the implicit one" (l.25). An older, prose form of the same constraints survives in Details cells: "If true, then necessarily ranSimulation=true." (`rule-sets_23.ts` l.88, l.94, l.100).

#### C1.4 Rounds / levels, and category 100

- Sheet columns: C = main feedback ("Round 1"), always formatted `Hazbot: <text>\n[Label]`; **G "Notes for Round 2"** and **H "Notes for Round 3"** (`specs_WM-46` l.15, l.23). As authored, Round 2/3 cells carried no `Hazbot:` prefix and no `[Label]` token (0 of 56), and every Round 3 cell opened with "a stray leading double quote" (`specs_WM-46` l.21-23); the extractor normalizes these (R1a, l.36).
- Action tokens authored in the sheet: `[Okay]`, `[Show me]`, `[Hooray!]`, `[Got it!]` (`specs_WM-46` l.266). `[Show me]` is what offers the coach-mark walk-through (R4a, l.44).
- `visualFeedback` is free prose describing coach marks; `arrowText` is the numbered per-step bubble text ending in a `[Got it!]` done label with `(Step n of N)` suffixes, which a generator parses (`update-workflow.md` l.197).
- Bold is carried by cell rich-text formatting and converted to `**…**` at extraction; "editing a cell in the sheet can silently drop bold, and no test asserts emphasis" (`specs_WM-51` l.34; `update-workflow.md` l.30).
- Category 100 exists on every tab with studentAction "Student repeats run after success and wants more feedback from Hazbot" and pseudo-code cell `-- no pseudo code --` (`specs_WM-46` l.25, l.46).
- Terminology after WM-61: "**Round 1, 2 and 3** for the advice as authored (Round 1 is the category's main feedback, the sheet's column C) and **level** only for the logged `feedbackLevel` number" (`specs_WM-61` l.32), at Sam's request (`slack__2026-09-30` l.11).

#### C1.5 How "defaults" are determined

- As authored (April 2026) the Details column held literal defaults or "TBD". Sam, 2026-05-12: "it seems to me that the most robust way of doing it is to have the code to read from the simulation itself what the default parameter values are, instead of someone filling out the table with default values [...] even in activity 23, I had written down what I think are the default values of the simulation but added "trust but verify"." (`slack__2026-05-12` l.106). Doug: "It should be - if not I can update the code to allow it." (l.110).
- 2026-05-14: Sam and Hee-Sun Lee added the **SIMINIT** tab: "a definitive collection of all the (some new and some reused) initial conditions for the wildfire simulations [...] It defines the design of each simulation, for which a unique URL or a preset value can be assigned [...] I edited the "Details" columns in the activity page sheets (basically replacing all TBD's with "For default values, read the 'SIMINIT' sheet."" (`slack__2026-05-14` l.4-8). SIMINIT "documents the initial condition (zones, wind, sparks) for every Hazbot activity page" and has a "Revised or new SIM?" column, flagged YES for pages 25 and 42 only (`specs_WM-4` l.17-21).
- As shipped (WM-27): "the engine now derives its change-detection defaults from the resolved simulation config (preset + URL params), the same initial state the simulation loads [...] There is no longer a `missing-defaults` failure mode, a `RuleSet.defaults` field, or a `requiredDefaults` declaration" (`TBD.md` l.21-26). SIMINIT is therefore documentation, not an input; the preset named in the activity URL is the operative default. "If a `set*` variable misfires, check that the activity URL selects the intended `preset`" (`localhost-urls.md` l.147).
- Wind "magnitude" is the displayed value: `displayed = windSpeed / windScaleFactor`, scale factor default 0.2, so displayed 10 MPH is `windSpeed: 2` (`specs_WM-4` l.122-124).

#### C1.6 Sheet revision history relevant to reading C2

| Date | Change | Source |
|---|---|---|
| 2026-04-27 | Pseudo-code filled for 23, 24, 25 | `slack__2026-04-27` l.4 |
| 2026-05-05 | README `WITH`/PRECEDENCE written in answer to Doug's binding questions; identifier typos fixed | `slack__2026-05-05b` l.4-37 |
| 2026-05-12 | 23/24/25 loadable; 32-35 blocked on "TBD" defaults; "43, 45, 47, 54 are placeholder rows in the source sheet with no categories or factor variables defined at all" | `slack__2026-05-12` l.6 |
| 2026-05-14 | SIMINIT tab added | `slack__2026-05-14` |
| 2026-05-22 | Workbook complete: 11 rule-set tabs `23, 24, 25, 32, 33, 34, 35, 42, 45, 47, 54` (stale "43" corrected to 42); tab 34 drops `sawIntenseFire` for `triedAllVegetations` | `specs_WM-18` l.41-43, l.99, l.241-243 |
| 2026-06-02 | Re-extract: tab 35 cat 3 gains `setAnyVar AND` guard; typos fixed | `TBD.md` l.75-85 |
| 2026-06-04 | Sam edits 54/47/45: "In 54, category 2, I changed "AND" to "OR"", and Details changed "addressing the pause-resume issue" | `slack__2026-06-04` l.24-27 |
| 2026-08-19 | Sam "updated all the pseudo-codes, streamlining the logic in some parts"; RELATIONS and Round 2/3 columns appear | `slack__2026-08-19a` l.4; `specs_WM-51` l.42 |
| 2026-08-20 | Corrected export: tab 34 two-by-two rewrite; tab 35 cats 3/4 reshuffled with guard on both; tab 23 `CorrectZoneSetup` contract broadened; two `studentAction` cells corrected | `specs_WM-51` l.9-11, l.50, l.97-106, l.151-159 |
| 2026-08-21/22 | Sam clears Round 2/3 cells on the success rows of 23 and 24 | `slack__2026-08-21` l.42; `specs_WM-46` l.18 |
| 2026-08-24/25 | Trudi Lord renumbers Act 4/5 tabs (42→41, 45→44, 47→46, 54→55), fills Round 2/3 on the Act 4 tabs, removes Hazbot from Act 5.5; exports `(10)`, `(11)`, `(12)` | `specs_WM-54` l.9, l.45-54 |

---

### C2. Per-task rule-sets as authored

**Reading conventions.** Category tables list categories in ascending id; evaluation is highest-first (C1.1). "Expr" is the pseudo-code cell verbatim. Feedback strings are verbatim from the generated modules; `⏎` marks a newline inside the cell; `**…**` is bold carried from sheet rich text. "R1" = Round 1 (column C, `feedback`); "R2" = `feedbackRound2`; "R3" = `feedbackRound3`. RELATIONS values per row are **not in mirror** (see C1.3) and are omitted from the tables; where a relation is known from Slack it is noted under the tab.

**Strings that are byte-identical wherever cited** (verified by reading every module):

- `R3-STD` = "Hazbot: I'm all out of ideas! Please ask your teacher or a classmate for help! ⏎ [Okay]" (e.g. `rule-sets_23.ts` l.23-24). All 28 Round 3 cells on tabs 23-35 are this one string (`specs_WM-46` l.21); it also appears on 46/4.
- `R2-QUESTIONS` = "Hazbot: Go down and look at the questions. Can you answer the questions with what you have learned so far? If not, come back, review the instructions, and run again! [Okay]" (e.g. `rule-sets_23.ts` l.56).
- `C100-STD` (category 100, `repeatFeedback`, identical on all ten shipped tabs) = studentAction "Student repeats run after success and wants more feedback from Hazbot"; feedback "Hazbot: Great job on this investigation! Keep working through the activity! ⏎ [Got it!]" (e.g. `rule-sets_23.ts` l.121-126).
- `VF-SETUP3` = "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Setup button outlined; coach mark points to Setup button ⏎ 3. Setup panel outlined; coach mark points to Setup panel" (e.g. `rule-sets_23.ts` l.25-27).
- `VF-WIND4` = "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Setup button outlined; coach mark points to Setup button ⏎ 3. Next button on the Setup panel outlined; coach mark points to Next button ⏎ 4. Wind section of Setup panel outlined; coach mark points to Setup panel" (`rule-sets_24.ts` l.25-28).
- `VF-NEXT3` = "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Setup button outlined; coach mark points to Setup button ⏎ 3. Next button on the Setup panel outlined; coach mark points to Next button" (`rule-sets_35.ts` l.25-27).
- `VF-SPARKCOND` = "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Coach mark (no pointer) centered top ⏎ - If 2 sparks were placed, do not outline the Spark button. ⏎ - If only one spark was placed, then the Spark button is outlined." (`rule-sets_23.ts` l.59-62).
- `VF-CLEARSTART` = "1. Clear All button outlined; coach mark points to Clear All button ⏎ 2. Start button outlined; coach mark points to Start button" (`rule-sets_41.ts` l.25-26).
- `VF-RESTARTSTART` = "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Start button outlined; coach mark points to Start button" (`rule-sets_44.ts` l.48-49).
- `AT-CLEARSTART` = "1. Hazbot: First, click **Clear All** to reset your model. (Step 1 of 2) ⏎ 2. Hazbot: Click **Start** to run the model! (Step 2 of 2) ⏎ [Got it!]" (`rule-sets_41.ts` l.27-29).

**Shipped ladder that consumes these strings** (for orientation; decisions in C4): a coaching category with Round content shows R1, R1 again, R2, R3, R3… (`specs_WM-61` l.17); category 1 has no R2/R3 on any tab and repeats R1 (`specs_WM-46` l.17; `specs_WM-61` l.18); the top category shows R1 once and then `C100-STD` forever (`specs_WM-46` l.45; `specs_WM-61` l.19).

**Note on Round 2 action tokens.** WM-46 specified that a tokenless Round 2 cell on a `[Show me]` category would default to `[Show me]` (`specs_WM-46` l.36, l.348). The modules in the mirror nevertheless carry `[Okay]` on every Round 2 string, and WM-61 states "Every shipped Round 2 and Round 3 string carries `[Okay]`, so before this story the walk-through was offered at level 1 only" (`specs_WM-61` l.65). The step that changed this is **not in mirror** (WM-46 l.134 notes it can be done "per cell by typing `[Okay]` into the affected cells").

**Renumbering.** The tab number is `<activity><page>` (`localhost-urls.md` l.5) and is also the module name, the `ruleSets` key, the `tour-map.tsx` key and the LARA `?hazbotRules=NN` value, so "A renumbering in the sheet is therefore a repo-wide rename, not a regeneration." (`specs_WM-54` l.11). Chain: placeholder **43** → **42** (by the 2026-05-22 workbook; `specs_WM-18` l.99) → **41**; **45** → **44**; **47** → **46**; **54** → **55** and excluded. "The renumbering is a clean positional shift: **42 to 41, 45 to 44, 47 to 46, 54 to 55**, with no content moving between tabs and no tab added or removed. **Tab 55 is byte-identical to tab 54**, and is the only tab with no Round 2 / Round 3 columns at all." (`specs_WM-54` l.47). `rule-sets_index.ts` l.16-27 exports exactly ten rule-sets: 33, 32, 35, 34, 25, 44, 41, 46, 23, 24. No `54.ts`/`55.ts` exists in the mirror.

#### Tab 23

- **Task:** "Drought Investigation" (name taken from R2 text, `rule-sets_23.ts` l.22); Activity 2 page 3 (`localhost-urls.md` l.17).
- **Preset / initial condition:** `plainsTwoZone`, with `helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false&forestWithSuppressionAvailable=false` (`localhost-urls.md` l.17). SIMINIT terrain default "Plains" (zone 1), "Plains" (zone 2) (`rule-sets_23.ts` l.88). Vegetation/drought defaults: "read the "SIMINIT" sheet" (l.94, l.100); values **not in mirror**.
- **range_cc:** 1 (`specs_WM-45` l.24).

| Factor variable / Sim prop | Definition (verbatim) | Log events | Details / default (verbatim) |
|---|---|---|---|
| `ranSimulation` | "At least one "SimulationStarted" event was recorded." | SimulationStarted | (empty) |
| `setTerrainType` | "There is at least one "SimulationStarted" event for which the terrain type was set distinct from the default value for any zone." | SimulationStarted->zones.<i>.terrainType | "Terrain type is set per zone, in the zones data. Default values (see the "SIMINIT" sheet) = "Plains" (zone 1), "Plains" (zone 2). <i> means taking the zone index i [...] 0-based. So i=0 means zone 1 and i=1 means zone 2. If true, then necessarily ranSimulation=true." |
| `setVegetation` | "...the vegetation type was set distinct from the default value for any zone." | SimulationStarted->zones.<i>.vegetation | "Vegetation is set per zone, in the zones data. For the default values, read the "SIMINIT" sheet. If true, then necessarily ranSimulation=true." |
| `setDroughtLevel` | "...the drought level was set distinct from the default value for any zone." | SimulationStarted->zones.<i>.droughtLevel | "Drought level is set per zone [...] read the "SIMINIT" sheet. If true, then necessarily ranSimulation=true." |
| `setAnyZoneVar` | "setTerrainType OR setVegetation OR setDroughtLevel" | (none) | (empty) |
| `OneSparkPerZone` | "Simulation prop for whether one spark was used per each zone or not." | SimulationStarted->sparks.<j>.zoneIdx | "The sparks array must be of length 2, and the two zoneIdx values collected from the two sparks must cover 0 (zone 1) and 1 (zone 2)." |
| `CorrectZoneSetup` | "Simulation prop for whether all zones were correctly set up." | zones.<i>.terrainType / .vegetation / .droughtLevel | "The correct zone settings for this activity are as follows. For zone 1 (i=0): terrainType "Foothills" or "Plains"; vegetation "Grass" or "Shrub" and droughtLevel "Mild Drought" or "Medium Drought". For zone 2 (i=1): terrainType same as zone 1 or "Foothills", vegetation same as zone 1, and droughtLevel "No Drought" or "Mild Drought" under the condition that it must be edifferent from the zone 1 drought level. Lastly, for every allowed setting defined thus far, get a new setting by swapping zone 1 and zone 2, and the new setting is still allowed." |

(Source: `rule-sets_23.ts` l.77-120.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: I will analyze your model after you run it! Did you see the instructions at the top of the page? **Scroll up!** ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with only default values." | `ranSimulation AND NOT setAnyZoneVar` | "Hazbot: Looks like you haven’t changed the **Setup** yet. I can help! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Drought Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with incorrect zone setup values" | `setAnyZoneVar AND ranSimulation WITH NOT CorrectZoneSetup` | "Hazbot: Hmm, it looks like your zone setups do not match the photos. Let's change that so we can compare zones! ⏎ [Show me]" | "Hazbot: If you need help setting up the model, go up and look at the model hint again! [Okay]" | `R3-STD` |
| 4 | "Ran the simulation with correct zone setups but without one spark in each zone." | `ranSimulation WITH CorrectZoneSetup AND NOT OneSparkPerZone` | "Hazbot: I don't see a spark in each zone. Let's make sure that **both zones** have one spark! ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 5 (success) | "Ran the simulation with correct setups and one spark in each zone" | `ranSimulation WITH CorrectZoneSetup AND OneSparkPerZone` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none (cleared by Sam 2026-08-22) | none |
| 100 | `C100-STD` | no pseudo code | `C100-STD` | | |

(Source: `rule-sets_23.ts` l.8-76, l.121-126.)

| # | Visual feedback | Arrow text (coach-mark steps) |
|---|---|---|
| 1 | (empty) | none |
| 2 | `VF-SETUP3` | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Adjust the controls so the zones match the photos. (Step 3 of 3) ⏎ [Got it!]" |
| 3 | `VF-SETUP3` | same three steps as category 2 |
| 4 | `VF-SPARKCOND` | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: Place a **spark** in Zone 1 and a **spark** in Zone 2, then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 5 | "Celebratory visual: Hazbot doffs his helmet and confetti falls out!" | none |

Revision notes: the pre-2026-08-20 `CorrectZoneSetup` contract was "zone 1 = Foothills/Grass/No Drought, zone 2 = Foothills/Grass/Mild or Medium"; the broadened contract above was implemented as `base(z1,z2) OR base(z2,z1)` only after PR review caught that the hand-written impl had not followed the Details edit (`specs_WM-51` l.151-161). Open ambiguity: Details allow zone 2 terrain "same as zone 1 or Foothills" while a plain-language note in the same tab says "either both sides the plains or both sides hills"; "The implementation follows the Details. This is queued for Sam" (`specs_WM-45` l.107). Category 2's expression was reordered from `NOT setAnyZoneVar AND ranSimulation` (`specs_WM-51` l.153).

#### Tab 24

- **Task:** "Wind Investigation" (`rule-sets_24.ts` l.22); Activity 2 page 4; preset `plainsTwoZone` with the same five flags as tab 23 (`localhost-urls.md` l.18).
- **Initial condition:** wind "Default values = 0 (magnitude), 0 (direction) (see the "SIMINIT" sheet)" (`rule-sets_24.ts` l.118); terrain Plains/Plains (l.94).
- **range_cc:** 0, "it carries no `WITH` clause anywhere", so `category.current` is undefined and feedback falls back to `best` (`specs_WM-45` l.24, l.95, R4 l.44).

| Factor variable | Definition (verbatim) | Details / default (verbatim) |
|---|---|---|
| `ranSimulation`, `setTerrainType`, `setVegetation`, `setDroughtLevel`, `setAnyZoneVar` | identical to tab 23 | identical to tab 23 (`rule-sets_24.ts` l.84-113) |
| `uniqueWindValuesUsed` | "The set of unique wind values used for all "SimulationStarted" events." | "Wind is set globally (for all zones). Default values = 0 (magnitude), 0 (direction) (see the "SIMINIT" sheet). If the magnitude is 0, then the direction has no effect and must be ignored. So set the direction to null, if the magnitude is 0. Here, the "magnitude" means the wind speed as displayed in the simulation (like "10" in "10 MPH"). In the log data, the magnitude data entails two fields "wind.speed" and "wind.scaleFactor". The "magnitude" is computed as "wind.speed" / "wind.scaleFactor". Collect all unique wind values {magnitude, direction} (with direction = null if magnitude = 0)." Log events: SimulationStarted->wind.speed, wind.direction, wind.scaleFactor |
| `uniqueNonZeroWindValuesUsed` | "uniqueWindValuesUsed with no wind (magnitude = 0) removed." | (empty) |

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: Hello, again! I will analyze your model after you run it. **Scroll up** and follow the instructions at the top of the page! ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with only default values." | `NOT (uniqueNonZeroWindValuesUsed.size > 0) AND NOT setAnyZoneVar AND ranSimulation` | "Hazbot: Looks like you haven’t changed the **Setup** yet. I can help! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Wind Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with zone setups changed but without wind speed or wind direction changed." | `NOT (uniqueNonZeroWindValuesUsed.size > 0) AND setAnyZoneVar` | "Hazbot: Let’s focus on wind. You can change the wind in the model **Setup**! ⏎ [Show me]" | same as category 2 R2 | `R3-STD` |
| 4 | "Ran the simulation once with a different wind speed or a direction" | `NOT (uniqueWindValuesUsed.size > 1) AND uniqueNonZeroWindValuesUsed.size > 0` | "Hazbot: Keep going! Set up the model with **different wind settings** to compare! ⏎ [Show me]" | "Hazbot: Go down and look at the questions. Can you answer the questions with what you have learned so far? If not, try changing the wind settings and run the model again! [Okay]" | `R3-STD` |
| 5 (success) | "Ran the simulation two or more times with different wind speeds or directions" | `uniqueWindValuesUsed.size > 1` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_24.ts` l.8-82, l.127-132.)

Coach marks: categories 2, 3 and 4 all carry `VF-WIND4` and the arrow text "1. Hazbot: First, **Restart** your model. (Step 1 of 4) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 4) ⏎ 3. Hazbot: Click the **Next** button. (Step 3 of 4) ⏎ 4. Change the **Wind Direction** and **Wind Speed**. Then run the model again. (Step 4 of 4) ⏎ [Got it!]" (`rule-sets_24.ts` l.25-33, l.44-52, l.63-71; note step 4 lacks the "Hazbot:" prefix in the cell). Category 5: "Celebratory visual: Hazbot doffs his helmet and confetti falls out!" (l.79).

Notes: known relation `(uniqueWindValuesUsed.size > 1) -> ranSimulation` (`slack__2026-08-19b` l.6); Sam "updated two pseudo-code cells in tab "24" so that the correspondence between pseudo-codes and relations is made explicitly clear" (l.32). Category 4's R2 was reworded in the 2026-08-25 export (`specs_WM-54` l.53). The set-valued variables "accumulate across the whole session", so a leftover zero-wind run plus one windy run already satisfies category 5 (`localhost-urls.md` l.148) — i.e. the success state is "two distinct wind values including no-wind", not "two non-zero wind settings".

#### Tab 25

- **Task:** "Mountain Investigation" (`rule-sets_25.ts` l.22); Activity 2 page 5.
- **Preset / initial condition:** `mountainTwoZoneFixedTerrain` with the five flags (`localhost-urls.md` l.19): two zones, both `terrainType: Mountains`, `vegetation: Shrub`, `droughtLevel: MildDrought`, no towns, wind 0, student places up to 2 sparks, "matching SIMINIT row 6 (wind 0, 2 user sparks)"; terrain type locked by `elevation: "data/mountains-mountains-heightmap.png"` (`specs_WM-4` l.39-52). Sam: "My SIMINIT sheet says it is 2-zone activity [...] And the terrains should be fixed as mountains-mountains." (`slack__2026-06-02` l.47-50). Until 2026-06-02 the LARA page used `shrubThreeZone` (l.53).
- **range_cc:** 1.

| Sim prop / variable | Definition (verbatim) | Details (verbatim) |
|---|---|---|
| `ranSimulation` | "At least one "SimulationStarted" event was recorded." | |
| `TwoSparks` | "Simulation prop for whether two sparks were used." | "The sparks array must be of length 2 for this variable to be true. If false, then it means that there was exactly one spark in the simulation." |
| `OneSparkPerZone` | "Simulation prop for whether one spark was used per each zone or not." | as tab 23 |
| `SparksAtTopAndBottom` | "Simulation prop for whether or not one spark was at or near the top (ridge), while the other spark was at or near the bottom (valley)." | "The sparks array must be of length 2, and the x,y,elevation values for the sparks must be such that one spark is near/at the ridge, while the other spark is near/at the valley. The code needs to consider the topograhy map and the x, y, elevaion values for the spark locations." Log events: SimulationStarted->sparks.<j>.x, y, elevation |
| `UniformZoneSettings` | "Simulation prop for whether all zones were set up the same way" | "For the two zones (i=0 and i=1), the droughtLevel values must be the same, as must be the vegetation values. The terrainType values should be the same by design (see the "SIMINIT" sheet)." |

(Source: `rule-sets_25.ts` l.88-119. No `set*` variable is referenced on this tab.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with only one spark" | `ranSimulation WITH NOT TwoSparks` | "Hazbot: I see only 1 spark. Make sure **each zone** has a spark! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Mountain Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with two sparks in the same zone." | `ranSimulation WITH NOT OneSparkPerZone AND TwoSparks` | "Hazbot: I see 2 sparks in the same zone. Let's make sure that **each zone** has 1 spark! ⏎ [Show me]" | same as category 2 R2 | `R3-STD` |
| 4 | "Ran the simulation and placed two sparks, but not at the top and bottom of the mountain" | `ranSimulation WITH OneSparkPerZone AND NOT SparksAtTopAndBottom` | "Hazbot: Make sure to place one spark at the bottom of a mountain and one at the top! ⏎ [Show me]" | "Hazbot: Go up and look at the hints under "Mountain Investigation" again. The hint will help you decide where to place your sparks! [Okay]" | `R3-STD` |
| 5 | "Ran the simulation with one spark at the top and one at the bottom of the mountain but with different zone setups." | `ranSimulation WITH OneSparkPerZone AND SparksAtTopAndBottom AND NOT UniformZoneSettings` | "Hazbot: Looks like the two zones are different. Make sure they have the same vegetation and drought! ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 6 (success) | "Ran the simulation with one spark at the top and one at the bottom of the mountain with the same zone setups." | `ranSimulation WITH OneSparkPerZone AND SparksAtTopAndBottom AND UniformZoneSettings` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_25.ts` l.8-87, l.120-125.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2 | "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Spark button outlined; coach mark (no pointer) centered top" | "1. Hazbot: **Restart** your model first. (Step 1 of 2) ⏎ 2. Hazbot: Place one spark in Zone 1 and one spark in Zone 2, then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 3 | "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Coach mark (no pointer) centered top" | "1. Hazbot: **Restart** your model first. (Step 1 of 2) ⏎ 2. Hazbot: Move your sparks! Put one **spark** in Zone 1 and one **spark** in Zone 2, then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 4 | "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Coach mark (no pointer) with images of the bottom of a mountain and top of a mountain  plus arrows pointing to these, centered top" | "1. Hazbot: **Restart** your model first. (Step 1 of 2) ⏎ 2. Hazbot: Move your sparks! Place one spark at the **bottom of a mountain** in one zone and one spark at the **top of a mountain** in the other zone, then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 5 | `VF-SETUP3` | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Make sure the conditions are the same in each zone. (Step 3 of 3) ⏎ [Got it!]" |
| 6 | "Confetti animation or subtle celebratory visual" | none |

Notes: Trudi, 2026-06-02: "One spark needs to be at the top in one zone and one at the bottom in the other zone. It doesn't matter which zone is which." and "we shouldn't be too persnickety about absolute top and bottom and give them some leeway." (`slack__2026-06-02` l.63, l.66). With 3 sparks `TwoSparks` is false, so category 2 is also true, "relying on highest-match semantics to pick the real winner" (`localhost-urls.md` l.143). Detection algorithm: C4.9.

#### Tab 32

- **Task:** "Vegetation Investigation" (`rule-sets_32.ts` l.22); Activity 3 page 2; preset `threeGreenZonePlains`, flags `helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false` (`localhost-urls.md` l.20). Three zones. "The terrainType values are fixed in this activity." (`rule-sets_32.ts` l.115). Zone default values: **not in mirror**.
- **range_cc:** 1.

| Variable / prop | Definition (verbatim) | Details (verbatim) |
|---|---|---|
| `ranSimulation`, `setVegetation`, `setDroughtLevel` | as tab 23 | as tab 23 |
| `setAnyZoneVar` | "setVegetation OR setDroughtLevel" | "The terrainType values are fixed in this activity." |
| `OneSparkPerZone` | "Sim prop for whether one spark was used per each zone or not." | "The sparks array must be of length 3, and the three zoneIdx values collected from the three sparks must cover 0, 1, and 2." |
| `UniqueVegetationPerZone` | "Sim prop for whether distinct vegetation per each zone was used or not." | "There are four vegetation types available. The three vegetations assigned to the three zones must consist of three distinct vegetation type values selected from those four." |
| `UniformDroughtLevels` | "Sim prop for whether all drought levels for all zones were the same." | "The droughtLevel values for all zones (i=0, 1, 2) must be identical." |

(Source: `rule-sets_32.ts` l.92-135.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with default setup values only" | `ranSimulation AND NOT setAnyZoneVar` | "Hazbot: Looks like you haven’t changed the **Setup** yet. I can help! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Vegetation Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with a zone setting changed but without three different vegetation types assigned (one per zone)" | `setAnyZoneVar AND ranSimulation WITH NOT UniqueVegetationPerZone` | "Hazbot: Hmm, I don’t see all vegetation types. Let’s set the zones to grass, shrub, and forest! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Vegetation Investigation" again. Did you set each zone to a different type of vegetation? [Okay]" | `R3-STD` |
| 4 | "Ran the simulation with 3 different vegetation types assigned (one in each zone) and different drought levels between zones" | `ranSimulation WITH UniqueVegetationPerZone AND NOT UniformDroughtLevels` | "Hazbot: To compare vegetation, make sure the drought level is the same for each zone! ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 5 | "Ran the simulation with 3 different vegetations (one in each zone), same drought, but without one spark in each zone)" | `ranSimulation WITH UniqueVegetationPerZone AND UniformDroughtLevels AND NOT OneSparkPerZone` | "Hazbot: I don’t see three sparks. Add one spark in each zone so you can compare wildfire spread! ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 6 (success) | "Ran the simulation with 3 different vegetations (one in each zone), same drought, and one spark in each zone" | `ranSimulation WITH UniqueVegetationPerZone AND UniformDroughtLevels AND OneSparkPerZone` | "Hazbot: Great job comparing three types of vegetation! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_32.ts` l.8-91, l.136-141.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2, 3 | `VF-SETUP3` | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Click each zone and change the vegetation. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 4 | `VF-SETUP3` | "...3. Hazbot: Click each zone and make sure the drought level is the same. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" (steps 1-2 as above) |
| 5 | "1. Restart button outlined; coach mark points to Restart button ⏎ 2. Spark button outlined; coach mark points to spark button" | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: Make sure there is a **Spark** in each zone. Then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 6 | "Confetti animation or subtle celebratory visual" | none |

Notes: category 3's `studentAction` previously read "drought changed" against an expression that had broadened to `setAnyZoneVar`; Sam corrected the cell 2026-08-20 (`specs_WM-51` l.50). Category 3's R1 names "grass, shrub, and forest" while the sim prop accepts any three distinct types of four.

#### Tab 33

- **Task:** "Fire Suppression Investigation" (`rule-sets_33.ts` l.22; the cell read "Fire Supression Investigation" until the 2026-08-25 export, `specs_WM-46` l.278, `slack__2026-08-25` l.11); Activity 3 page 3; preset `mountainTwoZone` (terrain editable), flags `helitackAvailable=false&fireLineAvailable=false&showBurnIndex=false&severeDroughtAvailable=false` (`localhost-urls.md` l.21). Preset zone values: both Mountains / Shrub / Mild Drought (inferred from `specs_WM-4` l.40-43, which says `mountainTwoZoneFixedTerrain` "carries the same landscape as the existing `mountainTwoZone`").
- **range_cc:** 1.

| Variable / prop | Definition (verbatim) | Details (verbatim) |
|---|---|---|
| `ranSimulation`, `setTerrainType`, `setVegetation`, `setDroughtLevel`, `setAnyZoneVar` (= "setTerrainType OR setVegetation OR setDroughtLevel") | as tab 23 | "For the default values, read the "SIMINIT" sheet." |
| `setWind` | "There is at least one "SimulationStarted" event for which the wind value was set distinct from the default value for any zone." | "Wind is set globally (for all zones). For the default values, read the "SIMINIT" sheet. Allow this variable to evalue to true when direction is set away from the default value even if the magnitude was set to zero. [...] The "magnitude" is computed as "wind.speed" / "wind.scaleFactor". Any small change should be accepted." |
| `setAnyVar` | "setAnyZoneVar OR setWind" | (empty) |
| `OneSparkPerZone` | "Sim prop for whether one spark was used per each zone or not." | length 2, covering zones 0 and 1 |
| `ForestWAWOSuppression` | "Sim prop for whether one zone was set for Forest with Suppression and the other for Forest." | "One zone (i = 0 or 1) must be set to vegetation "Forest" while the other zone (i = 1 or 0, respectively) must be set to "Forest with Suppression"." |
| `UniformDroughtLevels` | "Sim prop for whether all drought levels for all zones were the same." | "The droughtLevel values for all zones (i=0, 1) must be identical." |

(Source: `rule-sets_33.ts` l.94-155.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with default setup values only" | `ranSimulation AND NOT setAnyVar` | "Hazbot: Looks like you haven’t changed the **Setup** yet. I can help! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Fire Suppression Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with other zone setup variables changed but without assigning forest with and without suppression" | `setAnyVar AND ranSimulation WITH NOT ForestWAWOSuppression` | "Hazbot: Don't forget to compare the two types of forest. I can help! ⏎ [Show me]" | "Hazbot: If you need help setting up the model, go up and look at the model hint again! [Okay]" | `R3-STD` |
| 4 | "Ran the simulation with zones with forest and forest w/ suppression, and a spark not placed in each zone" | `ranSimulation WITH ForestWAWOSuppression AND NOT OneSparkPerZone` | "Hazbot: I do not see a spark in each zone. Let’s put one in each so you can compare wildfire spread. ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 5 | "Ran the simulation with zones with forest and forest w/ suppression, a spark placed in each zone, but different drought between the zones" | `ranSimulation WITH ForestWAWOSuppression AND OneSparkPerZone AND NOT UniformDroughtLevels` | "Hazbot: To compare forest types, make sure the drought level is the same in each zone! ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 6 (success) | "Ran the simulation with zones with forest and forest w/ suppression, a spark in each zone, and same drought" | `ranSimulation WITH ForestWAWOSuppression AND OneSparkPerZone AND UniformDroughtLevels` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_33.ts` l.8-93, l.156-161.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2, 3 | `VF-SETUP3` | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Click each zone and change the vegetation to **forest** in one zone and **forest with suppression** in the other zone. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 4 | `VF-SPARKCOND` | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: Make sure there is a spark in each zone. Then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 5 | `VF-SETUP3` | "...3. Hazbot: Click each zone and adjust the drought to be the **same** level. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 6 | "Confetti animation or subtle celebratory visual" | none |

Notes: known relation `ForestWAWOSuppression -> setVegetation` (`slack__2026-08-19b` l.6). The impl's label comparison is case-sensitive (`"Forest With Suppression"`), flagged as a silent-false risk (`TBD.md` l.63-68). Note the ordering difference from tab 35: here sparks (cat 4) are checked before drought (cat 5).

#### Tab 34

- **Task:** "Fire Intensity Investigation" (`rule-sets_34.ts` l.22); Activity 3 page 4; preset `shrubThreeZone`, flags `helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false` (`localhost-urls.md` l.22). `shrubThreeZone` is a three-zone Mountains / Foothills / Plains terrain (`slack__2026-06-02` l.34). Zone vegetation/drought defaults: **not in mirror**.
- **range_cc:** 1 after the 2026-08-20 rewrite (was 0 while it used `triedAllVegetations`; `specs_WM-45` l.152; `specs_WM-51` l.43).

| Sim prop | Definition (verbatim) | Details (verbatim) |
|---|---|---|
| `ranSimulation` | as tab 23 | |
| `VegetationSet` | "Sim prop for vegetation set distinct from the default value for any zone." | "Vegetation is set per zone, in the zones data. For the default values, read the "SIMINIT" sheet." |
| `DroughtLevelSet` | "Sim prop for drought level set distinct from the default value for any zone." | "Drought level is set per zone [...] read the "SIMINIT" sheet." |
| `WindSet` | "Sim prop for any wind parameter set  distinct from the default value." | "Wind is set globally (for all zones). [...] Allow this sim prop to evalue to true when direction is set away from the default value even if the magnitude was set to zero. [...] Any small change should be accepted." |

(Source: `rule-sets_34.ts` l.80-104.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: Just a friendly reminder, I will analyze your model after you run it. **Scroll up** to see the instructions at the top of the page! ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation(s) with default setup values only" | `ranSimulation WITH NOT VegetationSet AND NOT (WindSet OR DroughtLevelSet)` | "Hazbot: Looks like you haven’t changed the **Setup** yet. What conditions do you think will produce a **high intensity fire**? ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Fire Intensity Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 3 | "Ran the simulation, with drought or wind changed but vegetation unchanged." | `ranSimulation WITH NOT VegetationSet AND (WindSet OR DroughtLevelSet)` | "Hazbot: Keep experimenting! Try different types of vegetation to produce an even more **high intensity fire**? ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Fire Intensity Investigation" again. Have you tried different vegetation? [Okay]" | `R3-STD` |
| 4 | "Ran the simulation, with vegetation changed but not wind or drought changed." | `ranSimulation WITH VegetationSet AND NOT (WindSet OR DroughtLevelSet)` | "Hazbot: Great job experimenting with different types of vegetation. Try changing the drought level or wind to produce an even more **high intensity fire!** ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 5 (success) | "Ran the simulation with vegetation changed in at least one zone and either wind or drought changed in any zone." | `ranSimulation WITH VegetationSet AND (WindSet OR DroughtLevelSet)` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` (the tab's category-100 narrative cell "says "Category 4" where that tab's success category is 5", `slack__2026-08-22` l.28) | | | | |

(Source: `rule-sets_34.ts` l.8-79, l.105-110.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2 | "0. Arrow pointing to the Intensity scale ⏎ 2. Restart button outlined; coach mark points to Restart button ⏎ 3. Setup button outlined; coach mark points to Setup button ⏎ 4. Setup panel outlined; coach mark points to Setup panel" (numbering 0,2,3,4 as in the cell) | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Click each zone and change the conditions to create a **high intensity fire**. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 3 | "0. Arrow pointing to the Intensity scale ⏎ " + `VF-SETUP3` | "...3. Hazbot: Click each zone and change the vegetation to create a **high intensity fire**. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 4 | "0. Arrow pointing to the Intensity scale ⏎ " + `VF-SETUP3` | "...3. Hazbot: Click each zone and change the drought level, or use the wind dial, to create a **high intensity fire**. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 5 | "Confetti animation or subtle celebratory visual" | none |

Revision history (important for design intent): (a) April 2026: a `sawIntenseFire` factor ("Alert: new feature needed"), needing "an outcome field on SimulationEnded / SimulationStopped indicating whether significant high-intensity (red) fire appeared" (`slack__2026-05-05c` l.8). (b) 2026-05-22: `sawIntenseFire` dropped; "category 4 now uses `triedAllVegetations`"; the old success "required drought and wind and all four vegetations across the session" (`specs_WM-18` l.241-243; `specs_WM-51` l.125). (c) 2026-08-20: the two-by-two above; "95% of single-run setups reach it under the new rules against 0 under the old" (`specs_WM-51` l.125). No category checks the fire's intensity outcome.

#### Tab 35

- **Task:** "Tree Survival Investigation" (`rule-sets_35.ts` l.22); Activity 3 page 5; preset `mountainTwoZone` (terrain editable), flags `helitackAvailable=false&fireLineAvailable=false&showBurnIndex=true&severeDroughtAvailable=false` (`localhost-urls.md` l.23).
- **range_cc:** 1.

Factor variables and sim props: `ranSimulation`, `setTerrainType`, `setVegetation`, `setDroughtLevel`, `setAnyZoneVar`, `setWind`, `setAnyVar`, `OneSparkPerZone`, `ForestWAWOSuppression`, `UniformDroughtLevels` exactly as tab 33, plus `UniformTerrainTypes`: "Sim prop for whether the terrain types for all zones were the same." / "The terrainType values for all zones (i=0, 1) must be identical." (`rule-sets_35.ts` l.111-177).

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation" | `NOT ranSimulation` | "Hazbot: You haven’t run the model yet. Run it before answering the questions. ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with default setup values only" | `ranSimulation AND NOT setAnyVar` | "Hazbot: Click **Setup** and change the conditions to compare forest with and without suppression. Then run the model again. ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Tree Survival Investigation" again. [Okay]" | `R3-STD` |
| 3 | "Ran the simulation with different terrains between the zones" | `setAnyVar AND ranSimulation WITH NOT UniformTerrainTypes` | "Hazbot: To compare forest types, make sure **both zones have mountains. Do not change the terrain.** ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Tree Survival Investigation" again. Do both zones have mountains? [Okay]" | `R3-STD` |
| 4 | "Ran the simulation with the same terrain in both zones but without assigning forest with and without suppression to each zone" | `setAnyVar AND ranSimulation WITH UniformTerrainTypes AND NOT ForestWAWOSuppression` | "Hazbot: Let’s focus on **forests with and without suppression** in the vegetation settings. Also, set the same **drought** level in each zone. ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Tree Survival Investigation" again. The instructions tell you how to set up the model! [Okay]" | `R3-STD` |
| 5 | "Ran the simulation with forest and forest with suppression assigned but with different drought levels between the zones" | `ranSimulation WITH UniformTerrainTypes AND ForestWAWOSuppression AND NOT UniformDroughtLevels` | "Hazbot: To compare forest types, make sure the both zones have the **same drought level**! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Tree Survival Investigation" again. Is your drought level the same in both zones? [Okay]" | `R3-STD` |
| 6 | "Ran the simulation with forest with and without suppression, same drought and terrain types between zones, but without a spark in each zone" | `ranSimulation WITH UniformTerrainTypes AND ForestWAWOSuppression AND UniformDroughtLevels AND NOT OneSparkPerZone` | "Hazbot: I don’t see a **spark in both zones.** Add one spark to each so you can compare wildfire spread. ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 7 (success) | "Ran the simulation with forest with and without suppression, same drought and terrain between zones, and a spark in each zone" | `ranSimulation WITH UniformTerrainTypes AND ForestWAWOSuppression AND UniformDroughtLevels AND OneSparkPerZone` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_35.ts` l.8-110, l.179-184.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2 | `VF-NEXT3` | "1. Hazbot: First, **Restart** your model. (Step 1 of 3) ⏎ 2. Hazbot: Click the **Setup** button. (Step 2 of 3) ⏎ 3. Hazbot: Set one zone to **forest** and the other zone to **forest with suppression**. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 3 | `VF-SETUP3` | "...3. Hazbot: Click each zone and make sure the terrain is **mountains** in both zones. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 4 | `VF-NEXT3` | "...3. Hazbot: Set one zone to **forest** and the other zone to **forest with suppression**. Also, make sure the **drought** level is the same. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 5 | `VF-SETUP3` | "...3. Hazbot: Click each zone and make sure the **drought** is the same. Then run the model again. (Step 3 of 3) ⏎ [Got it!]" |
| 6 | `VF-SPARKCOND` | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: Place one **Spark** in Zone 1 and one **Spark** in Zone 2, then run the model again. (Step 2 of 2) ⏎ [Got it!]" |
| 7 | "Confetti animation or subtle celebratory visual" | none |

Revision history: category 3 was originally `ranSimulation WITH NOT ForestWAWOSuppression`, which shadowed category 2 (unreachable) until the 2026-06-02 sheet added `setAnyVar AND` (`TBD.md` l.80-85). The first 2026-08-19/20 draft dropped that guard and opened a coverage hole: "a student on uniform terrain with uniform drought who had not set the forest pairing matched no category at all, and [...] they were shown Cat 1's "You haven't run the model yet" right after running it" (`TBD.md` l.96-101). Sam rejected Doug's proposed patch because "a student who had already made both zones mountains still landed on category 3, whose feedback tells them to make both zones mountains"; his replacement "splits the two cases on terrain uniformity and guards both" (`specs_WM-51` l.106). The same revision swapped the terminal coach-mark target between categories 3 and 4, which no test detects (`specs_WM-51` l.185-189). Category 3's R1 says "both zones have mountains" while `UniformTerrainTypes` only requires the two terrains to be equal.

#### Tab 41 (was 42; placeholder was 43)

- **Task:** Activity 4 page 1 (`localhost-urls.md` l.24). No "…Investigation" name appears in its text; R3 describes it: "In this investigation, you will run the model 3 times **without** changing the setup! Scroll down to take a snapshot of your model!" (`rule-sets_41.ts` l.23).
- **Preset / initial condition:** shipped validation URL `preset=defaultTwoZone&windSpeed=2&windDirection=270.5&helitackAvailable=false&fireLineAvailable=false&severeDroughtAvailable=false&showBurnIndex=false` (`localhost-urls.md` l.24). `defaultTwoZone`: Zone 1 Foothills / Grass / Medium Drought; Zone 2 Foothills / Shrub / Mild Drought; towns present (`specs_WM-4` l.55-59). Wind displayed 10 MPH; "the SIMINIT sheet lists 270°" while the URL uses 270.5 (`slack__2026-05-21` l.14). SIMINIT asked for fixed terrain and a single fixed spark; WM-4 built `defaultTwoZoneFixedTerrain` and recorded `sparks=[[74510,34414],[74510,34414]]` (later Trudi: `[74500,34420]`), with the purpose "for the fire to always hit Sunrise" (`specs_WM-4` l.53-74; `slack__2026-05-21` l.26, l.46). Whether the live LARA page uses the fixed-terrain preset and the sparks param is **not in mirror** (the table row at `localhost-urls.md` l.24 shows neither).
- **range_cc:** 1.

| Sim prop | Definition (verbatim) | Details (verbatim) |
|---|---|---|
| `ranSimulation` | "At least one "SimulationStarted" event was recorded." | |
| `DefaultVars` | "Sim prop for whether all variables were held at default values." | "The values of all variables adjustable, namely vegetations and droughtLevels for all zones and the wind (magnitude and direction), must be equal to their default values (see the "SIMINIT" sheet) for this sim prop to be true. For continous variables such as wind magnitude and wind angle, tolerance windows must be applied for the equality test (+- 2 for magnitude, and +- 20 for angle)." |

(Source: `rule-sets_41.ts` l.42-55. Note terrain type is not among "all variables adjustable".)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: Remember, you need to run the model. ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with a changed vegetation type, drought, or wind." | `ranSimulation WITH NOT DefaultVars` | "Hazbot: Let’s run the model using the original settings! ⏎ [Show me]" | "Hazbot: If you have changed the model setup, click **Clear All** to reset the model and run it again! [Okay]" | "Hazbot: In this investigation, you will run the model 3 times **without** changing the setup! Scroll down to take a snapshot of your model! ⏎ [Okay]" |
| 3 (success) | "Ran the simulation ⏎ without changed variables." | `ranSimulation WITH DefaultVars` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_41.ts` l.8-61.) Coach marks: category 2 `VF-CLEARSTART` / `AT-CLEARSTART`; category 3 "Confetti animation or subtle celebratory visual".

Notes: category 2 was `setAnyVar` until export `(12)` of 2026-08-25; the two forms are "**indistinguishable for this rule-set**: category 3 [...] outranks category 2" (`specs_WM-54` l.58). R3 mentions running "3 times", but success is a single default run; no category counts runs. R2/R3 were authored only in the 2026-08-24/25 pass (`specs_WM-54` l.52).

#### Tab 44 (was 45)

- **Task:** "Fire Containment Investigation" (`rule-sets_44.ts` l.45); Activity 4 page 4.
- **Preset / initial condition:** `preset=townsThreeZone&windSpeed=4&windDirection=100&sparks=[[50000,40000],[50000,40000],[50000,40000]]&severeDroughtAvailable=false&showBurnIndex=false` (`localhost-urls.md` l.25). Wind displayed 20 MPH (Sam: "change the wind speed from 20 (default)", `slack__2026-06-03c` l.42). Three coincident sparks fill every zone slot so the spark is fixed and the Spark tool disabled (technique described at `specs_WM-4` l.117-121). Fire Line and Helitack tools available. Zone values: **not in mirror**.
- **range_cc:** 2 (`specs_WM-45` l.24).

| Variable / prop | Definition (verbatim) | Details (verbatim, abridged only where marked) |
|---|---|---|
| `ranSimulation` | "At least one "non-resuming SimulationStarted" event was recorded." | "Each simulation run is started by 'SimulationStarted', and how it is paused, is resumed, and ends is determined by various events listed here. It is necessary for this activity to monitor the end of the simulation as well as the beginning, since turning on a sim prop ("Helitack") relies on knowing that a simulation is in progress, and fireline installation events occur during a simulation pause. A "resuming SimulationStarted" event is one that was preceded by a SimulationStopped and then started again (SimulationStarted) without being reset/ended (SimulationEnded, SimulationRestarted, SimulationReloaded, TopBarReloadButtonClicked; or the simulation being restarted by an embedding unit (such as an "Activity Player")) in between. All other "SimulationStarted" events are "non-resuming"." Log events: SimulationStarted, SimulationStopped, SimulationRestarted, SimulationReloaded, TopBarReloadButtonClicked, SimulationEnded |
| `usedFireline` | "There is at least one "SimulationStarted" event for which firelines were set up." | "If there were any firelines set up for the simulation run, then the value of "fireLineMarkers" should be an array of length 2 (or more?). If there were no firelines set up, then the value of "fireLineMarkers" would be an empty array." |
| `usedHelitack` | "There is at least one simulation run, during which helitack was used." | "A "Helitack" event is associated with a simulation run if it is triggered during a simulation run, but a Helitack event can also occur outside a simulation run. Only the first kind is meaningful here. So, it must be verified that a Helitack event occurs after a simulation started but before it ended (see "ranSimulation" above)." |
| `Fireline` | "Sim prop for whether any firelines were set up for the simulation run." | as `usedFireline`, plus "Here, both resuming and non-resuming "SimulationStarted" events must be examined, with the non-resuming SimulationStarted event marking a true start of a simulation run, to which this sim prop should apply as an initial value (non-resuming) and an updated value (resuming)." |
| `Helitack` | "Sim prop for whether helitack was used during the simulation run." | as `usedHelitack` |
| `DefaultVars` | as tab 41 | as tab 41 |

(Source: `rule-sets_44.ts` l.64-100.)

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: Remember, you need to run the model. ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with a changed vegetation type, drought, or wind." | `ranSimulation WITH NOT DefaultVars` | "Hazbot: Looks like you changed the Setup. Let’s run the model using the original settings! ⏎ [Show me]" | "Hazbot: If you have changed the model setup, click **Clear All** to reset the model and run it again! [Okay]" | "Hazbot: In this investigation, you will run the model **without** changing the setup! Scroll down and look at the questions! ⏎ [Okay]" |
| 3 | "Ran the model with no setup changes and with no fireline and helitacks ⏎ ⏎ OR ⏎ With firelines only ⏎ ⏎ OR ⏎ with helitacks only ⏎ ⏎ in a single or multiple trials." | `NOT (usedFireline AND usedHelitack) AND ranSimulation WITH DefaultVars` | "Hazbot: Try using both the **firelines and helitacks!** ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Fire Containment Investigation" again. Try using **helitacks** and **firelines** to contain the fire! [Okay]" | "Hazbot: In this investigation, you must try to contain the fire with **helitacks** and **firelines**! Scroll down and see if you can answer the questions! ⏎ [Okay]" |
| 4 (success) | "Ran the model with no setup changes and with both firelines and helitacks used in a single or multiple trials." | `ranSimulation WITH DefaultVars AND Fireline AND ranSimulation WITH DefaultVars AND Helitack` | "Hazbot: Great job! You’re ready to answer the questions below. ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_44.ts` l.8-63, l.102-107.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2 | `VF-CLEARSTART` | `AT-CLEARSTART` |
| 3 | `VF-RESTARTSTART` | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: After you click **Start,** add both a **Fireline** and a **Helitack** while the model is running. (Step 2 of 2) ⏎ [Got it!]" |
| 4 | "Confetti animation or subtle celebratory visual" | none |

Notes: category 4 parses as two separate `WITH` bindings, so fireline and helitack may be in different runs; Sam verified "an additional scenario where user uses helitack and fireline in separate runs" (`slack__2026-06-03c` l.40), and the success studentAction says "in a single or multiple trials". This sits in tension with category 3's step text ("add both [...] while the model is running"); flagged upstream, not resolved (`specs_WM-28` l.137-139). Category 3 is the only category in the corpus whose windowed value can exceed `best` (2 → 3; `specs_WM-45` l.91). The sheet's `ranSimulation.logEvents` once misspelled "SImulationRestarted" (`specs_WM-28` l.109-113). Earlier visualFeedback for category 3 asked for "a triple outline over Fireline, Helitack and Start" (`specs_WM-17` l.188); the current cell rings Start only.

#### Tab 46 (was 47)

- **Task:** "Concord Wildfire Investigation" (`rule-sets_46.ts` l.37); Activity 4 page 6.
- **Preset / initial condition:** `preset=dryTownsThreeZone&sparks=[[35000,31000],[35000,31000],[35000,31000]]&windSpeed=6&windDirection=265&severeDroughtAvailable=false` (`localhost-urls.md` l.26). Wind displayed 30 MPH (6 / 0.2). Fixed spark, tools available. Zone values: **not in mirror**.
- **range_cc:** 2.

Factor variables / sim props: `ranSimulation` (non-resuming definition), `Fireline`, `Helitack`, `DefaultVars`, all verbatim as tab 44 (`rule-sets_46.ts` l.71-95). No `usedFireline`/`usedHelitack` here.

| # | Student action | Expr | R1 | R2 | R3 |
|---|---|---|---|---|---|
| 1 | "Did not run the simulation. A.k.a. Click button (before they do anything else)" | `NOT ranSimulation` | "Hazbot: Remember, you need to run the model. ⏎ [Okay]" | none | none |
| 2 | "Ran the simulation with changed vegetation type, drought, or wind." | `ranSimulation WITH NOT DefaultVars` | "Hazbot: Looks like you changed the Setup. Let’s run the model using the original settings! ⏎ [Show me]" | "Hazbot: If you have changed the model setup, click **Clear All** to reset the model and run it again! [Okay]" | "Hazbot: In this investigation, you will run the model **without** changing the setup! Scroll down and look at the questions! ⏎ [Okay]" |
| 3 | "Ran with original settings and with neither fireline nor helitack (but did not do the next step of running with fireline or helitack yet)" | `ranSimulation WITH DefaultVars AND NOT (Fireline OR Helitack)` | "Hazbot: Try using **firelines and helitacks** to contain the fire! ⏎ [Show me]" | "Hazbot: Go up and look at the instructions under "Concord Wildfire Investigation" again. Try using **helitacks** and **firelines** to contain the fire! [Okay]" | "Hazbot: In this investigation, you must try to contain the fire with **helitacks** and **firelines**! Scroll down and see if you can answer the questions! ⏎ [Okay]" |
| 4 | "Ran with original settings and with at least one fireline or helitack, but without first running with original settings with neither fireline nor helitack" | `NOT ranSimulation WITH DefaultVars AND NOT (Fireline OR Helitack) AND ranSimulation WITH DefaultVars AND (Fireline OR Helitack)` | "Hazbot: Did you try running the model **without firelines and helitacks** to see where the fire spreads first? ⏎ [Show me]" | `R2-QUESTIONS` | `R3-STD` |
| 5 (success) | "Ran with original settings and with at least one fireline or helitack, after (or before) running with original settings with neither fireline nor helitack" | `ranSimulation WITH DefaultVars AND NOT (Fireline OR Helitack) AND ranSimulation WITH DefaultVars AND (Fireline OR Helitack)` | "Hazbot: Great job on this investigation! Keep working through the activity! ⏎ [Hooray!]" | none | none |
| 100 | `C100-STD` | | | | |

(Source: `rule-sets_46.ts` l.8-70, l.97-102.)

| # | Visual feedback | Arrow text |
|---|---|---|
| 2 | `VF-CLEARSTART` | `AT-CLEARSTART` |
| 3 | `VF-RESTARTSTART` | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: After you click **Start,** add both a **Fireline** and a **Helitack** while the model is running. (Step 2 of 2) ⏎ [Got it!]" |
| 4 | "1. Restart the model; coach mark points to Restart button ⏎ 2. Start button outlined; coach mark points to Start button" | "1. Hazbot: First, **Restart** your model. (Step 1 of 2) ⏎ 2. Hazbot: Click **Start** to run the model! (Step 2 of 2) ⏎ [Got it!]" |
| 5 | "Confetti animation or subtle celebratory visual" | none |

Notes: category 4 parses as `NOT(ranSimulation WITH (DefaultVars AND NOT (Fireline OR Helitack))) AND (ranSimulation WITH (DefaultVars AND (Fireline OR Helitack)))`, a negated `WITH` occurrence (`specs_WM-45` l.366). Its studentAction says "without *first* running", but "tab 47's clauses are existence predicates, not ordering predicates" (`specs_WM-18` l.282-285), and the success action says "after (or before)". Category 4's R1 was reworded on 2026-08-25 to add "to see where the fire spreads first" (`specs_WM-54` l.53). The success R1 here is the same sentence as category 100's, differing only in the token (`[Hooray!]` vs `[Got it!]`). Sam's original intent that category 5 needs two runs was violated by pause/resume counting until fixed (C4.7).

#### Tab 54 (now 55; Act 5.5) — removed

- **Status:** "Act 5.5's rule-set was dropped" (`localhost-urls.md` l.172-173). Tab 55 is "named in `EXCLUDED_TABS` in `scripts/extract-impl.js`"; "Act 5.5, which is a performance assessment page and so gets no Hazbot" (`TBD.md` l.50-53). Decided by Trudi Lord, 2026-08-24 (`specs_WM-54` l.9). "A request for a removed id (`?hazbotRules=54` or `55`) renders no Hazbot button and no error." (`localhost-urls.md` l.176). The sheet tab still exists with its expressions (`specs_WM-54` l.20).
- **Full category text, expressions and factor-variable rows: not in mirror** (no `54.ts`, no `validation_54.md`). What the mirror does record:
  - Preset / initial condition: `preset=fiveTownsThreeZone&severeDroughtAvailable&windSpeed=2&windDirection=165&showBurnIndex=true` (`slack__2026-06-03c` l.30); "its SIMINIT default is No Drought throughout" (`specs_WM-45` l.65). Three zones; student places one spark per zone (`slack__2026-06-03c` l.33).
  - Four categories plus 100: "Tab 54 has no Cat 5" (`specs_WM-28` l.65). Category 2: on 2026-06-04 Sam "changed "AND" to "OR". This fixes the logical hole and I am convinced that this is what was really meant by the "Student Action" description." (`slack__2026-06-04` l.25); it held "the only category expression with a top-level `OR` that is not parenthesized" (`specs_WM-54` l.211). "its categories 3 and 4 both require `SevereDroughts` (every zone at Severe Drought)" (`specs_WM-45` l.65). Category 3 contains `NOT (Fireline OR Helitack)` (`specs_WM-18` l.122). Category 4 is "the helitack arm, gated on `DefaultVegetations AND SevereDroughts`" (`specs_WM-28` l.63-64).
  - Sim props unique to it: `DefaultVegetations`, `SevereDroughts`; both impls kept but now referenced by no expression (`specs_WM-54` l.21, l.169-176).
  - Best pattern sought (Sam's table): "Ran a simulation with default vegetation, severe droughts, and using at least one mitigation measure."; range_cc 1 (`gdrive__Translating` l.682).
  - Feedback: no Round 2 / Round 3 columns were ever authored (`specs_WM-54` l.47); categories 2 and 3 had coach-mark tours (`specs_WM-46` l.201); 54/3's visual cue asked for "a triple outline over Fireline, Helitack and Start" (`specs_WM-17` l.188); category 100 present with the standard text (`specs_WM-46` l.25).
  - Validation walk (pre-removal): "Cat 1; Cat 3 (severe-drought run, no tools); Cat 4 (helitack-only severe-drought run [...])" (`prs__wildfire-model.txt` l.1744).

---

### C3. Intended but not shipped / stubbed / dropped

Each item states what the sheet or its author intended, what shipped, and the evidence.

**Sheet structure not consumed**

- **RELATIONS column is ignored by the pipeline.** "The extractor reads the pseudo-code, definitions, log events and details columns today, and ignores Relations." (`slack__2026-08-19b` l.14). It was scoped out of two stories as "That is WM-50" (`specs_WM-46` l.116; `specs_WM-51` l.42); no WM-50 spec is in the mirror and none of the ten generated modules carries a relations field. Sam's own position: "this is a completely optional feature (just a potential quality improvement feature) [...] If time requires that it be set aside for now, that is fine too." (`slack__2026-08-19b` l.29). The DAG-based theoretical coverage test of C1.3 was therefore never built; the empirical sweep exists only as uncommitted out-of-band harnesses ("deliberately not committed", `specs_WM-51` l.36).
- **SIMINIT is not an input.** Defaults come from the resolved preset + URL (C1.5); a SIMINIT/preset disagreement (for example 270 vs 270.5 wind direction on page 41/42) is invisible to the engine.
- **`studentAction` is never read by the engine** ("It is never read by the engine, so it cannot break a student", `update-workflow.md` l.99-100). Sam's diagnostic: "When StudentAction is no longer in sync with the logic, it means that the logic has deviated from the intended StudentAction due to having to plug in logical gaps." (`specs_WM-51` l.52).
- **Details / Definition prose is a hand-implemented contract**, not generated: "A `Details` edit therefore changes what a rule *means* while regenerating nothing" (`update-workflow.md` l.57-63). Tab 23's `CorrectZoneSetup` drifted this way and "reached PR review".
- **README "Real Time Use" (category can only increase) no longer describes what students see.** It survives as `category.best`, which "keeps its ratchet, and is still what gets logged"; feedback follows `category.current` (`specs_WM-45` l.9).
- **README complex-boolean caching (WITH rule 5: "tracked/cached/saved (as an object-form of factor variable)") was not built.** `category.current` "recomputes from `engine.readings` per call" (`specs_WM-45` l.45).

**Variables flagged "Alert:" or needing new capability**

- **`sawIntenseFire` (tab 34), sheet quote "Alert: new feature needed"**: needed "an outcome field on SimulationEnded / SimulationStopped indicating whether significant high-intensity (red) fire appeared" (`slack__2026-05-05c` l.8). Sam: "I think we need them for sure, while probably not for the MVP to be ready in June." (l.13). Never built: the 2026-05-22 sheet dropped the intensity category, the stub was removed and WM-19 "closed (Done) as obsolete" (`specs_WM-18` l.250-254). Consequence: no shipped rule reads any simulation *outcome*; "**no sim-prop reads run outcome**" (`specs_WM-45` l.169). Tab 34 ("Fire Intensity Investigation") rewards changing setup, not producing or observing a high-intensity fire.
- **`SparksAtTopAndBottom` (tab 25), sheet quote "Alert: new algorithm coding required here"**: stubbed (always false) from May until WM-15, so 25/5 and 25/6 were unreachable (`slack__2026-05-05c` l.6; `specs_WM-18` l.457-462). Shipped June 2026, but not as the sheet described ("Requires pre-tracing ridge/valley lines"): hand-traced ridge/valley lines (Option C) were rejected; see C4.9. Still not done: "Threshold tuning [...] against observed student runs is deferred" and "Misclassification-rate validation [...] no telemetry/validation required for this story" (`specs_WM-15` l.143-149).
- **`triedAllVegetations` (tab 34, range 0)**: implemented in WM-18, then orphaned by the 2026-08-20 rewrite; kept as unreferenced library code (`specs_WM-51` l.112-119).
- **Range-2 / paired-run variables.** README: "some range 2 factor variables would have appeared for old (= pre-May-2026) version activities 43 through 47" (`sheet-csv` l.14). Not in the DSL: "There's no primitive for "two readings exist such that …"" (`TBD.md` l.149-152). `ForestWAWOSuppression` is flagged because "the sheet describes a paired-run semantic ("two-run check") but the current impl evaluates a single witness reading" (`TBD.md` l.69-73). Ordering ("first", "then") cannot be expressed: tab 46's clauses are "existence predicates, not ordering predicates" (`specs_WM-18` l.282-285).
- **Temporal variables** (engine-maintained projections of state-change events, WM-10) exist only bridge-side: "Direct DSL access to temporal variables is out of scope; impls remain the only consumers" (`specs_WM-10-hazbot-temporal-variables` l.51). The one temporal variable, `chartTabOpen`, feeds `GraphOpen`, which no current rule-set references (tab 25 once did; `specs_WM-10-hazbot-temporal-variables` l.24, l.73; `specs_WM-18` l.323-324). So "was the graph open during the run" is computable but unused.
- **Other implemented-but-unreferenced impls**: `setVegetation`, `setDroughtLevel`, `setWind` (as direct references), `usedOneSparkPerZone`, `simulationRuns`, `DefaultVegetations`, `SevereDroughts`; `expectedUnreferenced` grew "from 8 names to 10" (`specs_WM-54` l.176; `specs_WM-18` l.333-337).

**Data structures and feedback logic Sam specified that were deferred**

- **`run_history` / `run_record` with incremental per-run update.** Sam: "I think it would be best to update the category calculation as soon as the relevant data are available." (`slack__2026-08-18` l.92); structure at `gdrive__Translating` l.583-613. Not built: "This story adds no `run_record` / `run_history` structure and no incremental per-run update." (`specs_WM-45` l.45, l.125). Sam's conditional acceptance: "I understand that we are not building anything unused, and when the full data structure becomes necessary in the future it is ready to be built fast. As long as what we are building now does not accidentally block these future extensions (and I don't see such blocks), it should be OK." (`slack__2026-08-21` l.6). Status: "none of this is ticketed. Not the insistence-aware level, not the choice-at-maximum flow, not the `run_record` itself [...] these are deferred, not scheduled, and right now nobody is holding them." (l.37).
- **`hazbot_interaction` record** (`category_used`, `feedback_text`, `user_choice?`, `coachmark_tutorial {num_steps, steps_completed}`): not retained by the app. Reconstructable from logs only (`HazbotButtonClicked`, `HazbotFeedbackShown`, `HazbotShowMeClicked { stepCount }`, `lastStepIndex` on the tour events); "For the *running app* to make a decision from it, nothing is currently retained: the tour outcome lives in a local variable that is discarded when the popover closes" (`slack__2026-08-21` l.33). `user_choice` has "no consumer until the choice flow exists" (`specs_WM-45` l.126).
- **Choice-at-maximum flow.** Sam's text: "Your simulation runs look super and make me think that you are ready to answer questions below, but the last run (or the last <R> runs) indicates some room for improvement if taken in isolation. I wonder if you want some help with them or just go ahead to answer the questions below?" (`gdrive__Translating` l.539). Out of scope in WM-45 (`specs_WM-45` l.122). Shipped instead: a student who reaches the top category and then regresses "is coached on the weaker run, so they see help rather than the celebration" (l.11).
- **"Comprehensive diagnosis and serious help" branch and the four-clicks-total rule** (`gdrive__Translating` l.546-559: suggest a break, a buddy, starting from a clean slate, the teacher, or "Any LLM generated feedback?"). "Scoped out by Sam on 2026-08-18" (`specs_WM-46` l.114). Shipped stand-in: the fixed Round 3 string.
- **Insistence-aware re-offer of the coach marks** ("Offer the coachmark tutorial again with the level of insistence that reflects whether the user did/completed it previously or not", `gdrive__Translating` l.544). Not built: "the level is simply how many times that category has been shown" (`slack__2026-08-21` l.32); ""more insistent" is not yet expressed anywhere, since level 2 offers the identical tour with an identical button" (`specs_WM-46` l.134).
- **Varied second-time text ("Utilizing a prepared table for possible texts? Using LLM?")** (`gdrive__Translating` l.543): shipped as the static Round 2 column only.
- **Feedback that depends on request/action history**, e.g. a "gentle reminder" of feedback already received, or offering "feedback on your best performance so far" (`slack__2026-08-21` l.12): not built; "we may be sticking with "just use category.current" strategy for this round and then hash out a more complex scenario later" (l.14).
- **Disable Hazbot ("let it sleep?") after success feedback** (`gdrive__Translating` l.538): not built; the top category instead shows category 100 on every repeat click.
- **Click limit after each run** ("allow the user only a limited number of clicks (one?) after the simulation run", `gdrive__Translating` l.563): rejected by Trudi 2026-08-18, "A user can do this as many times as s/he wants." (`slack__2026-08-18` l.89; `specs_WM-45` l.129).
- **`range_cc` as an authored, three-level optional parameter** (per activity, per category, per factor variable; `gdrive__Translating` l.655-659): no sheet column exists; the value is derived from expressions and pinned by test (`specs_WM-45` l.156-164). Sam's answer to wanting an override was "a flat "No"" (l.137).
- **Mixed-scope evaluation** (range-0 variables "re-used from the calculation for category.best" while others are windowed; `gdrive__Translating` l.653): not implemented; "It has no live instance", guarded by an assertion (R3a) that fails if a future sheet needs it (`specs_WM-45` l.42, l.79).
- **Sam's `N < R evaluates false` rule** was deliberately *not* applied to the activity window, because it would tell a student who has just run the model that they have not (`specs_WM-45` l.40, l.99).

**Categories, tabs and content**

- **Tab 54/55 (Act 5.5) removed entirely** (C2). The curriculum reason is the only one recorded: "that page is a performance assessment" (`specs_WM-54` l.9).
- **Category 100 was thrown away for three months.** WM-18 dropped every `id >= 100` row: "intentionally not captured in the repo" (`specs_WM-18` l.201-203, l.271-276). WM-46 restored it as `RuleSet.repeatFeedback`, never as a matchable category (`specs_WM-46` l.45-46). Only id 100 exists; the README's general "any category >= 100 [...] some other notable non-simulation action" class has no other member.
- **Unreachable / degraded categories over time** (all since fixed, listed because they show failure modes of the table approach): 25/5 and 25/6 stub-gated (WM-15); 45/4 stub-gated and 45/3, 47/3, 54/3 "stub-degraded" (over-matching) until WM-28 (`specs_WM-18` l.113-124); 35/2 shadowed by 35/3 (`specs_WM-18` l.463-468); the tab-35 no-match hole (C2). Sam's 2026-05-12 reaction to the first live rule-set: "23 seems to work as intended, but it also reveals that the categroies might need a revision and there might be an additional variable tracking the last simulation run alone." (`slack__2026-05-12` l.103).
- **Windowed categories that assert session history.** On the two `range_cc = 2` tabs a trailing window "can deny a run the student actually made": 46/4 asks "Did you try running the model **without firelines and helitacks**?" of a student who did exactly that first (33 of 512 three-run states); 44/3 says "Try using both the **firelines and helitacks!**" to a student who used both (511 of 4096 four-run states). "This is accepted rather than fixed" (`specs_WM-45` l.93); Sam: "It seems that there is little we can do for the time being" (l.139).
- **Round 2 / Round 3 are provisional.** Sam: "we are putting in the zero-th order approximations in the table for now" (`slack__2026-08-18` l.70). Known content problems left with the content owners: R2 text that "sends the student **down** the page while the re-offered walk-through points **up** at the model controls" (`specs_WM-46` l.134); tab 34's category-100 narrative naming the wrong category (l.130).

**Visual feedback / coach marks**

- **`visualFeedback` is free prose and is not machine-interpreted.** Doug, 2026-05-12: "The visual feedback and coachmarks text can be freeform - that won't be able to be automatically pulled from the spreadsheet" (`slack__2026-05-12` l.115). Anchors are a hand-authored map (`tour-map.tsx`) keyed by rule-set/category; a sheet edit that retargets a coach mark without changing step count passes every test (`update-workflow.md` l.197).
- **Three authored visual cues deliberately degraded** (`specs_WM-17` l.84): "Ruleset 34's `0.` Fire-Intensity-scale pointer is deferred, so 34's tour is its three `arrowText` steps. The 45/47/54 "Fireline + Helitack + Start" cue rings Fireline only rather than all three buttons. The 25/2 and conditional spark cues anchor the bubble to the Spark button rather than a centered-top no-pointer bubble with a decoupled ring." (44/3 and 46/3 were later re-anchored to Start by Trudi's decision, `specs_WM-32` l.44.)
- **Celebration visuals** ("Hazbot doffs his helmet and confetti falls out!" on 23/5 and 24/5; "Confetti animation or subtle celebratory visual" elsewhere) were excluded from the overlay renderer and assigned to WM-9 (`specs_WM-17` l.82); the WM-9 spec and its shipped status are **not in mirror**.
- **Per-level coach-mark walk-throughs**: not built; "The levels change the popover string; the walk-through does not vary by level" (`specs_WM-46` l.50, l.113).
- **Tours that instruct something the UI now forbids.** 44/3 and 46/3 end "add both a **Fireline** and a **Helitack** while the model is running", but a run start tears the coach mark down and Hazbot is disabled for the whole run; "Re-authoring is Trudi's" (`specs_WM-31` l.286-287). The three Clear All tours' second step ("Click **Start**") "cannot be followed as authored: after a Clear All the student must place sparks before Start enables, and no step says so"; and after a Restart "the 13 two-step tours leave a single coach mark, and on several that lone instruction cannot be followed as authored" (`specs_WM-32` l.80).

**Persistence, history and logging**

- **No per-run history beyond the window.** Classification uses the last `range_cc` canonical runs (0, 1 or 2). All readings are kept in memory (append-only), but nothing student-facing uses earlier runs except `best`, which is logged, not shown.
- **History does not survive a browser page reload**: "A browser page reload destroys the in-memory engine and takes the run records with it [...] the multi-turn history is per-visit rather than per-student." (`slack__2026-08-18` l.78). Persistence is WM-20 / LARA-211 / AP-73, "all out of the sprint" (`specs_WM-45` l.128). Sam: "Breaking the data retention upon a browser page reload is probably acceptable" (`slack__2026-08-18` l.83).
- **After an in-app Reload/Clear All, `current` still describes the wiped run** because the event stream "cannot tell a Reload from a Restart" (`specs_WM-45` l.101, l.127).
- **Engine-emitted "matched category changed" events**: not built (`TBD.md` l.165-169).
- **A dismissal event for the intro popover**: not built; closing with × or Escape "spends that level" silently (`specs_WM-46` l.138).
- **Windowed truth tree / factor-variable panel in the dev sidebar**: explicitly not built (`specs_WM-45` l.53).

**Remaining open items in `TBD.md`** (snapshot; sections 1-3 are RESOLVED): §4 `Forest with Suppression` casing risk and the `ForestWAWOSuppression` paired-run flag (l.63-73); §5 is stale (it predates the student-facing UI shipped in WM-6/16/17) but its question "Re-trigger / cooldown logic — when should the same feedback show again?" (l.135-136) was answered only by the WM-46/WM-61 ladder; §6 paired-reading DSL, persistence, engine-emitted events (l.149-169); §7 no end-to-end regression suite, parser ↔ grammar drift ("The hand-written parser [...] does **not** update when `dsl-grammar.md` changes", l.187-193), unenforced `APP_RULES_VERSION` discipline; §8 extraction of the engine into its own package (not done).

---


---

## 3. Empirical findings about students

> **Correction to item 3 of the "Corrections to the brief" list in D0 below.** `ss_taken__from_log` and `sim_pattern0` do occur in `Wildfire_tasks` (for example L540–543, L645–649, L1972–1974), written with Markdown escapes as `ss\_taken\_\_from\_log`, which is why a plain-text search missed them. What is true is that neither variable is defined in words anywhere in the mirror; `ss_taken__from_log` is presumably the snapshot flag derived from log events rather than from the saved answer.

### D0. Source key and reading notes for this fragment

All paths are under `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/` (local mirror made 2026-10-27). Short names used in citations below; `L###` = line number in the `sources/text/*.txt` rendering.

| Short name | File |
|---|---|
| **Translating** | `sources/text/gdrive__Translating_Data_Insights_into_Feedbacks.txt` (Sam Gweon; 923 lines) |
| **FirstLook** | `sources/text/gdrive__Log_data_analysis--First_Look.txt` (slides, Sam Gweon, Dec 2025) |
| **ExplCtrl** | `sources/text/gdrive__Log_data_analysis--Exploration_and_Control.txt` (slides, Sam Gweon, Dec 2025 – Feb 2026) |
| **fig2026** / **wffig** | `sources/text/gdrive__figures2026.txt`, `gdrive__wildfire_figures.txt` (slide text only; the figures themselves are images, not in mirror) |
| **DevList** | `sources/text/gdrive__ISLAND_FY_26_Dev_List.txt` (doc modified 2025-12-22 per `sources/gdrive/manifest.json`) |
| **CurrFixes** | raw `sources/gdrive/1qeNJmtA7U5OPAx3FLCtd8WtyFvM41vk6PtLvfI0nl_0.csv` (18 data rows; the `.txt` rendering shows only 8) |
| **ResDash** | `sources/text/gdrive__Researcher_dashboard.txt` (HSL & Sam's variable list, Doug's preamble, Trudi's asks; doc created 2026-10-13) |
| **ResDashWould** | `sources/text/gdrive__What_the_Researcher_Dashboard_would_show_for_a_Wildfire_class.txt` (Doug Martin, 2026-10-19) |
| **ExReport** | `sources/text/artifact__KQZK5gRYeRBMi6dQsEZPyA-example-report.txt` |
| **Wrote** | `sources/text/artifact__8UuJ7e7A5xxHz6JgLbH5J6-what-wildfire-students-wrote.txt` |
| **AP140** | `sources/text/artifact__BVaNsQw3HKmWKmVAwKwCkH-seeing-what-students-see-AP140.txt` |
| **LogReq** | `sources/text/gdrive__Log_Events_Request.txt` |
| **LogEvents** | `sources/text/gdrive__Log_events.txt` |
| **corrA** | raw `sources/gdrive/1iuWl8r5lOlg0EEPOHTPQRNumbDMs59hUBIe5r4xz1bo.csv` ("11--correlations.csv", modified 2026-01-17; target `correct_claims`) |
| **corrB** | raw `sources/gdrive/1sOqg7ev4txzPYW4Iamvpg2ulCAFp_5u0w_j2zA9r1fY.csv` ("11--correlations.csv", modified 2026-01-22; target `claim_score`; this is the file rendered as `gdrive__11--correlations.csv.txt`) |
| **df_new** | raw `sources/gdrive/18LeydCDXFsABvz8F6dV0XsVtZKllqEs5g0Hu1t5Upgc.csv` ("Use this: 11--df_new.csv", Task 23 / A2P3; 866 rows, 852 with data) |
| **nb** | `sources/text/gdrive__11.1--set-up-analyze_simpars_.ipynb.txt` (1040 lines) |
| **varsTab** | `sources/text/gdrive__Hazbot_as_guiding_engagement.txt` L333–475 ("variables" tab). That document belongs to another fragment; it is cited here **only** for variable definitions, because nothing else in the mirror defines `tt`, `S_tt`, `S_after_C` etc. in words. |
| **RE25 / RE32** | `data/sheets/1FiJosa5tiPTXGDrAqoIDophonX2qm1o9IZlMaKb5oqs/RE_25_Analysis.csv`, `RE_32_Analysis.csv` (headers + aggregate counts only were inspected) |
| **DTpaper** | `sources/text/slack-file__F0C82BFTGSE-2nd_minor_revisions_DT_Paper.docx.txt` |
| **ResFind** / **HowReview** | `sources/text/slack-file__F0C4K2S7VA6-research-findings.md.txt`, `slack-file__F0C4M4S2YDP-how-review-md-is-made.md.txt` |
| **slack YYYY-MM-DD** | `sources/text/slack__YYYY-MM-DD-*.txt` |
| **BKT** | `report/07-bkt.md` (derived analysis by the mirror's author — see D3.9) |

Three provenance classes are used and marked throughout:

- **[primary]** — stated by ISLAND staff in a primary source.
- **[recomputed]** — computed for this fragment directly from `df_new` or `RE25` (aggregates only, no IDs read out). These are *not* figures the researchers published; they are given because the slides' figures are images and their numbers did not survive text extraction.
- **[derived]** — from the mirror author's own analysis under `report/`. Not ISLAND research.

Corrections to the brief that the sources force:

1. **The "DT paper" is not a decision-tree paper.** The string "decision tree" occurs 0 times in DTpaper. "DT" = *data table*: the paper analyses student-generated data tables and snapshots from the TecRocks Explorer using **two-step cluster analysis** (DTpaper L1, L73). Decision trees appear in the mirror only as (a) prior Concord work ("the factors were fed into the pre-determined decision tree algorithm", Translating L15–16), (b) a meeting bullet "Reverse decision tree" (Translating L8), and (c) a suggestion that thresholds "can be identified through additional analyses (e.g., decision trees)" (varsTab L381). **No decision-tree analysis of wildfire data is in the mirror.**
2. **`RE_32_Analysis.csv` contains no coding columns** in the mirror (11 columns, all identifiers / raw responses). The only written-explanation codebook present is RE 25.
3. **`ss_taken__from_log` and `sim_pattern0`** do not occur in any `sources/text/*.txt` file; they occur only in the mirror's LLM extraction intermediates (`sources/extract/010.json`, `013.json`, `sources/merged/patterns_clusters.jsonl`), i.e. they were read from table images in the task doc. Treat their definitions as **not in mirror**.

---

### D1. Variables derived from logs

#### D1.1 Pipeline that produces the variables

- Raw Activity Player logs → MongoDB → cleaned, reduced, sorted, grouped → **"folded"** into a tree whose main branches are the interactive units on the page (FirstLook L13–21). [primary]
- For Task 23 (Wildfire activity 2 page 3) there are five interactives plus one run-level fold, each a single letter (FirstLook L15–28):

| Fold | Meaning |
|---|---|
| `S` | simulation interactive |
| `r` | run-simulation activity (lower case; a single run inside `S`) |
| `F` | "data feature" |
| `C` | claim question |
| `X` | explain question |
| `I` | image evidence (snapshot) question |

  Other pages use other letters: corrA/corrB contain `R_n`, `U_n`, `B_n`, `S_after_U`, `S_after_R`, `S_after_B`, `B_correct`, `C_correct` — the letters are page-specific and their meanings for those pages are **not in mirror**.
- "All other events are basically folded into these six major folds." The tree may be split at `C` folds "because I think C is a sort of watershed event in the activity" — optional (FirstLook L19–20).
- Scroll-in/scroll-out events were new to Sam ("First time I see them") and were classified as **"trivial" events … "kept along for now" for later analysis** (FirstLook L9). They were therefore *not* turned into variables in the Dec 2025 – Mar 2026 analyses. A later notebook `11.2--times-scrolls.ipynb` exists in the S1 folder listing (`gdrive-folder__S1_-_A2P3.txt` L1) but its content is **not in mirror**.
- Session filter: N = 852 after dropping anomalously long sessions ("was 949 at first but anomalous long session data (> 4000 s; mean = 39699 s = 11 h) were dropped", FirstLook L38, L44).
- Code lives in Jupyter notebooks under the Drive folder `in` ("library" notebooks: `11--base`, `11.1--add-basic-data-from-logtrees_it-df_gs_red`, `11.1--add-data-for-different-visits-to-S`, `11.1--set-up-analyze_simpars+`, `11.1--corr-calc`, `11.1--corr-plots`, `11.1--set-up-k-means`, `11.1--basic-times-counts-hists`, `11.1--get-df_new`, …; `gdrive-folder__in.txt` L1–13). Only `11.1--set-up-analyze_simpars+.ipynb` is in the mirror. Per-page `11.1--features-corrs.ipynb` "calculates features, examines correlations, and summarises prominent features into **simulation patterns**" (Translating L29–30) — **not in mirror**. The notebooks depend on Sam's private `pf6` package ("not runnable in any random computer", ExplCtrl L73).
- Ten activity pages were analysed, folders `S1 – A2P3` … `S6 – A3P4`, `T1 – A3P5`, `T2 – A4P3`, `T3 – A4P5`, `T4 – A4P7`, `T5 – A5P4` (`gdrive-folder__01_-_WF_23-25_Top11Teachers.txt` L6–16; Translating L24–27). Folder name "S1 – A2P3" = activity 2 page 3, "S1 just meaning 'set 1'".

#### D1.2 Time variables (Task 23, N = 852)

Definitions and ranges from varsTab L343–368 [primary]; `df_new` column names in the same order (`Use_this_11--df_new.csv.txt` L2).

| Variable | Definition | Range / mean (varsTab) |
|---|---|---|
| `tt` | total task time (s) | 2–5422 s, mean 636 s (M = 10.1 min, SD 10.5, median 7.3) |
| `S_tt` | total time in the simulation interactive (s) | 0–2872 s, mean 217 s (M = 3.6 min, SD 4.0, median 2.6) |
| `r_tt` | total simulation *run* time (s) | 0–1271 s, mean 95 s (M = 1.6 min, SD 2.0, median 1.1) |
| `S_tt − r_tt` | time in the sim not running ("watching … setting up, thinking, or viewing the interface") | 0–40.0 min, M = 2.0 min |
| `S_n` | number of visits to the simulation interactive | 0–8, mean 2.1 |
| `S_pct` | `S_tt / tt` × 100 | 0–98 %, mean 37 % |
| `r_n` | number of simulation runs | 0–50, mean 6.2 (varsTab); `df_new` gives 0–45, mean 4.43, median 3 [recomputed] — the two files are different vintages of the same analysis |
| `r_pct` | `r_tt / tt` × 100 | 0–96 %, mean 16 % |
| `r_t_ave` | average time per run (s) | 0–1086 s, mean 22 s (median 14 s) |
| `S<k>_t`, `S<k>_r_t`, `S<k>_r_n` (k = 1…8) | time in sim, run time, and run count during the *k*-th visit to the simulation | see D3.3 table |
| `S5plus_*`, `S7plus_*` | the same, pooled over visits 5–8 and 7–8 | see D3.3 |

Caveat stated by the researchers: a simulation "visit" ends when the student enters another interactive; "Need to take this number lightly because we don't know what the student is actually doing. **We need a simulation engagement time**, which would include set up clicks (e.g. wizard, sparks) and clicks during a run (e.g. helitack) and after the run stops (e.g. graph)" (`gdrive__Hazbot_as_guiding_engagement.txt` L202). Before March 2026 there was no `SimulationEnded` event, so `r_tt` could not see runs that ended by themselves (varsTab L380; LogReq L5–8).

#### D1.3 Navigation variables

All binary (0/1); varsTab L402–411.

| Variable | Definition | % = 1 |
|---|---|---|
| `S_after_C` | simulation interactive visited at any time after the claim question | 57 % |
| `S_after_I` | … after the image-upload question | 23 % |
| `S_after_X` | … after the explanation question | 12 % |
| `r_after_C` | simulation *run* again after the claim question | 54 % |
| `r_after_I` | … after image upload | 20 % |
| `r_after_X` | … after explanation | 11 % |
| `C_n`, `I_n`, `X_n` | number of visits to the claim / image / explanation interactive | `C_n` 0–5 (mean 1.4); `I_n` 0–7 (mean 1.3); `X_n` 0–8 (mean 1.1) |
| `num_unique_claims` (`unique_claims_n`) | number of distinct claims selected (max 4, multiple choice) | 0–4, mean 1.2 |

Page-specific analogues in corrA/corrB: `S_after_U`, `S_after_R`, `S_after_B`, `r_after_*`, `B_n`, `U_n`, `R_n`, `B_num_answers`, `B_num_unique_answers`, `C_num_answers`, `C_num_unique_answers` (definitions by analogy; not written out in mirror).

#### D1.4 Parameter-space ("level 1") variables

Computed by `analyze_simpars()` in nb. Each `SimulationStarted` event contributes one `SimPars(t, zones, sparks, wind)` tuple (nb L38–45, L382–441); every other variable in this group is a tally over a student's list of such tuples.

- **Zone code**: per zone, three letters in fixed order terrain, vegetation, drought (nb L71, L212–217):
  - terrain: `P` Plains, `F` Foothills, `M` Mountains
  - vegetation: `s` Shrub, `f` Forest, `g` Grass, and `e` Forest With Suppression where the page offers it
  - drought: `0` No Drought, `1` Mild, `2` Medium, and `3` Severe where offered
- **Naming rule** (nb L592–599): for each code letter `x` with type prefix `t`/`v`/`d`:
  - `num_<t|v|d><x>` = number of *zone-settings* (summed over runs and zones) that used it — e.g. `num_tP`, `num_vs`, `num_d1`. Note this counts zones, not runs (two zones both on Plains in one run adds 2).
  - `<t|v|d><x>_used` = boolean, ever used — `tP_used`, `tF_used`, `tM_used`, `vs_used`, `vf_used`, `vg_used`, `ve_used`, `d0_used`, `d1_used`, `d2_used`, `d3_used`.
- "level1 counter gives the parameter space coverage" (nb L521).
- `level_1_code` (`level1_code`): JSON dump of the whole run list — `[{"t": seconds-since-first-log, "zones": ["Ps1","Ps1"], "sparks": [[{x,y,elevation}], []], "wind": {t, angle, direction, speed}}, …]` (nb L601; `Use_this_11--df_new.csv.txt` L3).
- `all_droughts`: whether all three drought levels (no, mild, medium) were explored — 0/1, 30 % (varsTab L452).
- `drought_covs`: "the number of simulation runs in which all parameters were held constant except the different drought conditions" — 0–24, mean 1.1 (varsTab L454).
- Event counters: `n_zones_events` (count of setup-panel events: `TerrainPanelButtonClicked`, `…NextButtonClicked`, `…PreviousButtonClicked`, `TerrainPanelSettingsSaved`, `TerrainPanelZoneChanged`, `ZoneButtonClicked`, `ZoneUpdated`) and `n_sparks_events` (`SparkButtonClicked`, `SparkPlaced`) (nb L55–58, L617–618). On pages with mitigation tools: `n_fireline_events`, `n_helitack_events`.
- Mitigation (pages with firelines/helitacks): per-run tuples `num_firelines`, `num_helitacks`; booleans `firelines_used`, `helitacks_used` (nb L561–568). Only real `Helitack` events count, not `HelitackButtonClicked` (nb L47–51). Firelines accumulate from `FireLineAdded`/`FireLineUpdated` and are cleared by `SimulationRestarted` and the wind-reset events (nb L59–68, L458–470).

#### D1.5 Spark variables

- Zone assignment of a spark is by its `x` coordinate against equal-width boundaries: 0.5 for two zones; 1/3 and 2/3 for three zones (nb L397–420).
- `num_sparks`: a digit string, one digit per run, giving the number of sparks in that run; max 3 asserted (nb L555–558).
- `no_sparks_used`, `one_spark_used`, `two_sparks_used`, `three_sparks_used`: boolean, whether *any* run had exactly that many sparks (nb L204–210, L559–560).
- `one_spark_per_zone` (per-run, auto level-1 extra): every zone has exactly one spark (nb L537). → `num_runs_w_one_spark_per_zone`, `one_spark_per_zone_used`.
- `num_two_sparks`, `num_runs_w_two_sparks`: count of runs with two sparks (df_new header; corrA).
- Page-specific (corrB, inferred Task 25): `two_sparks_in_M_used`, `num_runs_w_two_sparks_in_M`, `ospz_and_tsiM_used` (one-spark-per-zone *and* two-sparks-in-mountain). Exact definitions are in the unmirrored per-page `11.1--features-corrs.ipynb`.
- "Sparks good" (used by level-2 coding) = exactly one spark in each zone (nb L865–879; ExplCtrl L39).
- Spark `x`, `y`, `elevation` are logged but "somewhat opaque … may need more work to figure out how to extract reliable information" (FirstLook L7).

#### D1.6 Wind variables

Wind is tracked as state from `WindUpdated` events (speed-only or angle+direction) and reset to the page default by `SimulationReloaded`, `TopBarReloadButtonClicked`, `change_activity_page`, `change_sequence_activity`, `session_timeout`, `show_sequence_intro_page`, `go_back_to_portal` (nb L60–64, L443–457). Wind direction is the *source* direction; angles in 22.5° steps, N = 0 (nb L111–141). Default `wind0 = ('N', 0)`; speed range [0, 30] (nb L146, L188–192).

| Variable | Definition (nb L571–591) |
|---|---|
| `wind` (per-run level-1 extra) | run started with non-zero wind speed — "the wind MUST blow to count" |
| `num_runs_w_wind`, `wind_used` | count / any of the above. Because 0-speed is often the default, this excludes default-wind runs |
| `num_wind_angles`, `num_wind_speeds` | number of distinct wind angles / speeds across all runs, **including** the default value |
| `wind_angle_range` | 360 minus the largest gap between sorted angles (`angle_range()`, nb L1–26; e.g. angles (10, 230) → 140) |
| `wind_speed_range` | max − min speed over runs |
| `wind_updated` | whether the wind parameter was ever adjusted (varsTab L453: 35 %) |

#### D1.7 Snapshot / graph variables

| Variable | Definition | % = 1 (N = 852) |
|---|---|---|
| `ss_taken` | whether the snapshot was taken | 95 % (varsTab L467) |
| `ss_annotated` (= `I_annotated`) | whether the snapshot was annotated | 58 % (varsTab L468–470) |
| `ss_taken__from_log` | **definition not in mirror** (name appears only in LLM extraction intermediates; presumably the same fact read from log events rather than from the answer record) | — |
| `graph_displayed` | whether the graph was displayed with the simulation | 36 % (varsTab L450) |

Researchers' rule: "extracting simulation settings from the images is not reliable. These variables should be obtained from the log data instead" (varsTab L474).

#### D1.8 Achievement (outcome) variables

- `correct_claim` (0/1): correct answer to the multiple-choice claim question. `df_new`: 589 of 852 = 69.1 % correct [recomputed].
- `Exp_Score_HSL` (0–4): Hee-Sun Lee's score of the written explanation ("Explain score (0-4)", varsTab L341). `df_new`: scored N = 824; distribution 0: 76, 1: 317, 2: 309, 3: 117, 4: 5 [recomputed]. The rubric text is in the other fragment's documents.
- `correct_claims` (corrA) and `claim_score`, `B_correct`, `C_correct` (corrB): multi-claim pages (claim max = 2; Translating table header "Claim (Max=2)" in the task doc).
- "The achievement scores columns in that file are 'Exp_Score_HSL' and 'correct_claim'" (ExplCtrl L76).

#### D1.9 Run codes and the variables built on them

Full definitions are in D2. Variable list:

| Variable | What it is |
|---|---|
| `level_2_code` | string, one symbol per run (letters + repeat markers) |
| `num_N`, `num_M`, `num_I`, `num_O`, `num_n`, `num_m`, `num_i`, `num_o` | counts of each level-2 letter (with `+` counted as the preceding letter) |
| `num_Oo`, `num_OoPp`, `num_er` | composite counts (sum of the named primitive codes) in the newer `OPer` coding (nb L977–981, L604–608) |
| `num_e`, `num_r`, `num_P`, `num_p` | primitive counts in the newer `OPer` coding |
| `level_3_code` (`coding3`) | string of streak codes, e.g. `ECE` |
| `num_C`, `num_c`, `num_E` | number of C, c, E streaks |
| `num_EC_streaks` | length of `level_3_code` (total number of streaks) |
| `sim_group` | 0–4 ladder from level-2 letters (D2.5) |
| `EC_group` | 0–4 classifier from level-3 string order (D2.5) |
| `sim_pattern` | per-page ordinal "simulation pattern" used in the task-doc tables (D2.6) |
| `sim_pattern0` | **not in mirror** (name only in extraction intermediates) |
| `sim_score` | numeric, 0–27, mean 2.22, median 1 in `df_new` [recomputed]. **No definition anywhere in the mirror.** It is exactly 0 for the example rows whose level-2 codes contain no `O`, and 6 for rows with `num_O = 2` (`Use_this_11--df_new.csv.txt` L3–9), so it is some weighted count of level-2 codes; do not rely on it without the notebook. |
| cluster labels | k-means on (`num_C`, `num_E`) and on level-2 counts (D3.7); not stored as a column in `df_new` |

#### D1.10 Scroll / visibility variables

No scroll-based variable was ever computed in the mirrored analyses. What exists:

- **Hand-built visibility trace (prototype).** LogEvents L82–254 prints a per-second trace for one student with two columns, `v[...]` = interactives *estimated* visible and `a[...]` = interactives under active control, derived from "scrolled into view"/"scrolled out of view" events. The simulation interactive never emits scroll events, so it appears as `SI?` ("we are NOT sure whether SI is visible", LogEvents L86). Worked example: between t = 326 s and 330 s the student scrolls away from Q5/Q6 after seeing feedback and "probably looked at the simulation interactive. But, there is no hard data to support this conjecture" (LogEvents L87).
- **Idea, not built:** "Uncertainty using scroll up and down" (varsTab L459, a bare heading); "potential analysis of scroll up and down log events to aid uncertainty identification and interpretation" (Hee-Sun Lee, slack 2025-12-09 L4).
- **New raw signal since Oct 2026:** `EMBEDDABLE_VISIBILITY_CHANGE` (AP-140; D6.2) with `cause`, `viewportHeight`, `embeddableCount`, `visibleEmbeddables[{embeddableId, embeddableTitle, questionNumber?, percentVisible}]`. No derived variables yet.
- **Mid-level engagement signals since Mar 2026:** `SimulationMouseEnter` / `SimulationMouseLeave` (with position) and `SimulationClicked`. Sam: "very useful for detecting the 'mid-level' student engagement (something between just looking and clicking/doing)" (LogReq L226).

#### D1.11 Researcher-dashboard variable list (Hee-Sun Lee & Sam Gweon, shared 2026-10-14)

Source: ResDash L9–104; status from slack 2026-10-14 L33–54, L78–86 and ResDashWould L17–30. "Red represents priorities" in the original doc — colour did not survive extraction, so priority marks are **not in mirror**. "*The numbers below are fake*" (ResDash L19).

| Layer | Variable | Built in the Oct 2026 package? |
|---|---|---|
| 1. Overall task | Students registered | Partly — "can only count students who have opened the module. The class roster isn't in the data a package reads" (slack 10-14 L50) |
| | Not started / currently working / completed the page | **Built.** Completed = every question answered (Sam, slack 10-14 L75), including snapshot questions; "working now" = saved an answer in the last 2 minutes (ResDashWould L22, L36) |
| | Time on whole task, simulation, evidence Q, claim Q, explanation Q | **Not built.** "It needs page view events and an idle cutoff to tune" (ResDashWould L27) |
| | Number of visits to simulation / evidence / claim / explanation question | Declared computable (slack 10-14 L42) but **absent from the example report** (ExReport) |
| | % who took ≥ 1 snapshot; % who annotated ≥ 1 | Declared computable (slack 10-14 L37) but **absent from ExReport** |
| 2. Simulation use | N who used the simulation; runs per student (M, SD, median, range) | **Built.** Pause + resume = one run (ExReport L197) |
| | Terrain / vegetation / drought types used (% of students, at least once) | **Built** (denominator = students who ran the model) |
| | % who changed wind | **Built** |
| | Spark placement: one in each zone; one spark only; two sparks in one zone | **Built** ("Two or more sparks in one zone") |
| 3. Simulation-use patterns | Table of Hazbot levels 1…top and level 100, % of students | **Built**, read from the category the model logs on each Hazbot click, not recomputed (slack 10-14 L40) |
| Beyond | % correct on claim question | **Built**, scored against the answer key saved with the answer |
| | Distribution of explanation ideas / explanation quality levels | **Not built** — needs LLM |
| | Distribution of snapshots | **Not built** — needs AI |
| | Cross-task summaries | **Not built** as such (per-task tables only) |

Added on request after the first build (slack 2026-10-19 L100–158): per level, **Best / First / Last** counts; **Hazbot clicks** and **Show me clicks** by level; **Finished tutorial** (students who reached the last coach-mark step ÷ students who opened a tutorial at that level) and **Tutorial completion** (mean over students of furthest share of steps reached); "–" where a level never offers Show me, "n/a" where offered but never taken; a separate row for "Ran the model but never clicked Hazbot after running".

Trudi Lord's separate asks (ResDash L106–112): (1) number of students actively on each activity/page, heat-map style; (2) for sim task pages — start with two Act 3 tasks "as the feedback is very straightforward and about doing controlled experiments" — a heat map of Hazbot feedback category, run counts, basic model-action stats in real time; (3) for the questions unlocked by Hazbot analysis: m/c answer count and "the top 5 ideas that kids come up within the open response".

---

### D2. Run coding: level 1 / 2 / 3, exploration vs control-of-variables

All of D2 describes **Task 23 (drought; two zones)** unless stated. Primary source ExplCtrl; implementation nb.

#### D2.1 Level 1 — what each run was

- One tuple per run, one 3-letter code per zone: e.g. `('Ps1','Pf2')` = zone 1 Plains/shrub/mild drought, zone 2 Plains/forest/medium drought (ExplCtrl L4–18).
- A student's level-1 code is the ordered list of such tuples, e.g. `[('Ps1','Ps1'), ('Ps1','Ps0'), ('Ps2','Ps0')]`; `[]` = never ran (ExplCtrl L5, L7).
- "Also, there is wind and sparks data (not shown here but included in analysis)" (ExplCtrl L19).
- Default setup for Task 23 is `('Ps1','Ps1')`: it is the first run of 506 of the 736 students who ran [recomputed from `df_new`].

#### D2.2 Level 2 — one symbol per run

Letters (ExplCtrl L36–39):

| Symbol | Rule |
|---|---|
| `N` / `n` | **no** variables differ between zone 1 and zone 2 |
| `M` / `m` | **many** (more than one) letters differ |
| `O` / `o` | exactly **one** differs and it is the **drought** letter — "O is what we like to see" |
| `I` / `i` | exactly one differs and it is some other variable |
| Upper case | "sparks good (two sparks, with one each in zone 1 and zone 2)" |
| lower case | "sparks not good" |

Repeat markers, relative to the previous run (ExplCtrl L40–43; nb L986–1003):

| Symbol | Rule |
|---|---|
| `=` | "exactly the same setting is just repeated (setting includes wind and sparks)" |
| `*` | "a near repetition run (zones identical; wind or sparks setting has been modified)" |
| `+` | "a run with a productive tweak (the *same* variable(s) modified to different values, sparks kept good; control variables allowed to change as long as they remain zone-independent)". In code: zones differ from the previous run, the zone-difference *digest* equals the previous digest, and sparks and wind are good |

Counting rule: "All alphabet symbols … are counted at this coding level and '+' (but not * or =) is counted as the preceding alphabet symbol. (e.g., 'O===+' → 'num_O=2')" (ExplCtrl L43).

Worked examples (IDs omitted; ExplCtrl L22–34):

- `nm=*==` ← default run with bad sparks, then a many-variable difference repeated.
- `nO+` ← default, then drought-only difference with good sparks, then a second drought contrast.
- `O===+` ← a drought-only contrast repeated three times, then a new drought contrast.
- `N=O++*=+`, `M+O=`, `In`, `MN`, and an 11-run `N=*===***=*` (same default zones throughout).

Implementation detail worth copying (nb L900–941): each run gets a *digest* — for every pair of zones the number of differing settings (0–3), **+10** if sparks or wind are "not good" for that pair, and **negated** if the setup is "completely off" (cannot overlap with the intended experiment). Codes are then set-membership tests on the digest. This generalises to three-zone pages.

Newer level-2 alphabet for other page types, class `Level2DoerZeOPerType` (nb L945–985):

| Code | Digest condition | Meaning (verbatim comments) |
|---|---|---|
| `O` | all pair diffs = 1 | "perfect control" |
| `o` | ⊆ {1, 11} | "almost perfect control (sparks were not all good)" |
| `P` | ⊆ {1, −1} | "imperfect control (bad variable involved)" |
| `p` | ⊆ {1, 11, −1, −11} | "imperfect control with bad sparks" |
| `r` | ⊆ {0, 10} | "repeat/redundant — _all_ zone settings were identical" |
| `e` | otherwise | "exploring" |

"Prized codes" = codes that summarise "the highest level of competency" and feed the top simulation patterns; for this class `('O',)` (nb L803–818, L983–985).

Non-local repeats: an identical full condition (zones + sparks + wind) reappearing later, non-adjacently, is tested and by default only *reported*, not excluded. Measured rates: S1 (Task 23) 0.2 % (Counter: False 1596, m 1, N 1, o 1); S2 (Task 24) 10.5 % (False 620, r 73); S3 (Task 25) 9.7 % (False 880, r 95) — on S2/S3 it is only the redundant `r` code repeating (nb L751–764).

#### D2.3 Level 3 — streak coding (E / C / c)

Verbatim (ExplCtrl L67–70):

- "Simplify coding to E (EXP; exploration), c (COV, but irrelevant to the activity (wrong IV)) and C (COV; right control-of-variable experimentation)."
- "**C is defined as O followed by at least one +.**"
- "**c is defined as I followed by at least one +.**"
- "**Any other streak of pattern is classified as E.**"

So a single correct drought-only contrast (`O`) that is *not* followed by a second, different drought contrast is **E**, not C. Examples (ExplCtrl L46–65):

| Level 2 | Level 3 | num_C | num_c | num_E | num_EC_streaks |
|---|---|---|---|---|---|
| `nm=*==` | `E` | 0 | 0 | 1 | 1 |
| `nO+` | `EC` | 1 | 0 | 1 | 2 |
| `nO` | `E` | 0 | 0 | 1 | 1 |
| *(no runs)* | *(empty)* | 0 | 0 | 0 | 0 |
| `O===+` | `C` | 1 | 0 | 0 | 1 |
| `M+O=` | `E` | 0 | 0 | 1 | 1 |
| `N=O++*=+` | `EC` | 1 | 0 | 1 | 2 |
| `m+iNO++IN` | `ECE` | 1 | 0 | 2 | 3 |
| `OI+O==*` | `EcE` | 0 | 1 | 2 | 3 |

`num_EC_streaks` = number of streaks = `len(level_3_code)`.

#### D2.4 Distributions [recomputed from `df_new`, N = 852]

- `level_3_code`: `E` 641; empty 130; `EC` 60; `C` 15; `ECE` 13; `CE` 2; `EcE` 2; `CEC`, `ECEC`, `ECECE` 1 each. (Empty is 130 while never-ran is 116: 14 students ran but produced no level-3 streak.)
- `num_C`: 0 → 759; 1 → 90; 2 → 3. So 93 / 852 = **10.9 %** have any C streak — matches the slide's "**Only 11 % did C streak**" (ExplCtrl L94).
- `num_c`: 2 students. `num_E`: 0 → 131; 1 → 704; 2 → 16; 3 → 1.
- `num_EC_streaks`: 0 → 116; 1 → 656; 2 → 62; 3 → 16; 4 → 1; 5 → 1. (116 + 656) / 852 = 90.6 % — matches "**91 % did NOT change streaks**" (ExplCtrl L96). "E behavior is more active" (ExplCtrl L95).
- `level_2_code`: 475 distinct strings among 852 students. Most frequent: empty 116, `n` 36, `N` 27, `O` 25, `M` 16, `NO` 14, `n*` 13, `N*` 11, `nO` 10, `n=` 9.
- Letter prevalence: `num_O ≥ 1` in 306 students; `num_N ≥ 1` in 266; `num_n ≥ 1` in 336; `num_M ≥ 1` in 183; `num_m ≥ 1` in 110; `num_I ≥ 1` in 61; `num_o ≥ 1` in 77; `num_i ≥ 1` in 37.

#### D2.5 Group definitions

**`sim_group`** — priority ladder on level-2 letters (ExplCtrl L82–89):

| Group | Rule | n (of 852) [recomputed] | % correct claim | mean `Exp_Score_HSL` |
|---|---|---|---|---|
| 4 | at least one `O` | 306 (35.9 %) | 91.5 % | 1.84 (n = 300) |
| 3 | else at least one `I` | 35 (4.1 %) | 51.4 % | 1.57 (n = 35) |
| 2 | else at least one `M` | 88 (10.3 %) | 70.5 % | 1.69 (n = 84) |
| 1 | else did runs | 307 (36.0 %) | 63.5 % | 1.59 (n = 300) |
| 0 | did no runs | 116 (13.6 %) | 29.3 % | 0.76 (n = 105) |

Note the ladder is not monotone in outcome: group 3 (controlled the *wrong* variable) has a lower correct-claim rate than groups 1 and 2.

**`EC_group`** — "ECc_group, strictly speaking; c omitted in the notation" (ExplCtrl L98–104):

| Group | Rule | n [recomputed] | % correct claim | mean `Exp_Score_HSL` |
|---|---|---|---|---|
| 0 | no data | 116 | 29.3 % | 0.76 |
| 1 | no Cs (C never occurred) | 643 | 72.5 % | 1.68 |
| 2 | C only | 15 | 93.3 % | 1.86 |
| 3 | first character C, followed by E or c (did C then explored / other var) | 2 | 100 % | 1.00 |
| 4 | first character E or c, followed by C (explored, then did C) | 76 | 96.1 % | 1.88 |

Of the 93 students who ever did C, 76 (82 %) **explored first**.

#### D2.6 "Simulation patterns" (the per-task ladder that became the feedback categories)

Task 23 (A2P3), as quoted in Translating L33–41 [primary]:

| Simulation pattern | % of students | % correct claim | Exp M |
|---|---|---|---|
| No simulation runs | 15.5 % | 23 % | 0.91 |
| Same setup runs throughout | 4.7 % | 68 % | 1.53 |
| Other exploration | 44.6 % | 65 % | 1.62 |
| Target variable COV (one) | 22.7 % | 91 % | 1.85 |
| Target COV (two or more) | 12.5 % | 94 % | 1.81 |

N is not printed beside this table in Translating (the analysis N is 852 — FirstLook L38). `df_new`'s stored `sim_pattern` column is a **4-level** earlier version: 0 → 116 (29.3 % correct, Exp 0.76); 1 → 430 (64.0 %, 1.61); 2 → 213 (89.7 %, 1.83); 3 → 93 (95.7 %, 1.86) [recomputed]. The percentages differ from the Translating table (13.6 % vs 15.5 % never ran), so the two come from different re-runs; when a number matters, cite the Translating / task-doc version.

Key decision recorded with this table: "the simulation feedback categories are **related to the simulation patterns, but not identical to them**. Instead, other factors such as 'one spark in each zone' are considered important" (Translating L58).

---

### D3. Findings with numbers

#### D3.1 Sample

- Task 23 log analysis: **N = 852** students (949 before dropping sessions > 4000 s) (FirstLook L38). Data: "student-answers-run-2023_2025 … top11teachers" (folder name `01 - WF 23-25 Top11Teachers`), i.e. school years 2023–2025, top 11 teachers; legacy Wildfire module *without* Hazbot.
- Explanation score available for 824 of the 852 [recomputed].
- All correlations below are Pearson *r* as reported; significance stars in varsTab are `*` p < .05, `**` p < .01, `***` p < .001 (as used in corrA/corrB's "p class" column).

#### D3.2 Correlations with achievement — Task 23, N = 852 (varsTab L343–470) [primary]

| Variable | r with correct claim (0–1) | r with explanation score (0–4) |
|---|---|---|
| `tt` | 0.05 (p = 0.12) | 0.13*** |
| `S_tt` | 0.11** | 0.15*** |
| `r_tt` | 0.11** | 0.20*** |
| `S_n` | **0.36***** | 0.25*** |
| `S_pct` | 0.16*** | 0.20*** |
| `r_n` | 0.16*** | 0.14*** |
| `r_pct` | 0.16*** | 0.21*** |
| `r_t_ave` | −0.03 (p = 0.41) | 0.10** |
| `S_after_C` | **0.41***** | 0.23*** |
| `S_after_I` | 0.20*** | 0.10** |
| `S_after_X` | 0.07* | 0.07* |
| `r_after_C` | 0.39*** | 0.22*** |
| `r_after_I` | 0.19*** | 0.12*** |
| `r_after_X` | 0.06 (p = 0.07) | 0.08* |
| `C_n` | 0.33*** | 0.07* |
| `unique_claims_n` | **0.44***** | 0.06 (p = 0.07) |
| `X_n` | 0.21*** | 0.01 (p = 0.75) |
| `correct_claim` | – | 0.22*** |
| `graph_displayed` | 0.18*** | 0.22*** |
| `two_sparks` | 0.31*** | **0.31***** |
| `all_droughts` | 0.29*** | 0.15*** |
| `wind_updated` | 0.14*** | 0.17*** |
| `drought_covs` | 0.22*** | 0.14*** |
| `ss_taken` | 0.10** | 0.10** |
| `ss_annotated` | 0.13*** | 0.19*** |
| `I_n` | 0.27*** | 0.02 (p = 0.61) |

Additional Pearson *r* for the coding variables, which varsTab does not list [recomputed from `df_new`; N = 852 for claim, 824 for explanation]:

| Variable | r with `correct_claim` | r with `Exp_Score_HSL` |
|---|---|---|
| `sim_pattern` (4-level) | 0.42 | 0.31 |
| `sim_group` | 0.40 | 0.29 |
| `d2_used` | 0.38 | 0.28 |
| `num_EC_streaks` | 0.32 | 0.29 |
| `tP_used` | 0.32 | 0.33 |
| `vs_used` | 0.30 | 0.32 |
| `sim_score` | 0.30 | 0.19 |
| `EC_group` | 0.29 | 0.22 |
| `num_E` | 0.29 | 0.33 |
| `num_O` | 0.29 | — |
| `num_C` | 0.19 | — |

Because `tP_used`/`vs_used` are the defaults, their correlation is essentially "ran the model at all".

Researchers' reading of these numbers [primary]:

- "The strongest correlation is with the number of times students returned to the simulation, suggesting that revisiting the simulation while responding to prompts is beneficial and should be encouraged" (varsTab L373).
- "Students were willing to change their claims, and doing so may help them make more accurate claims. However, these changes did **not** appear to meaningfully improve the quality of their explanations." → "explanations may need a **separate feedback mechanism** … (like text scoring and feedback!)" (varsTab L435–439).
- "Encouraging students to **return to the simulation after making their claims** may be especially beneficial" (varsTab L382).
- "This set of feedback rules can be **mechanically generated** within the system" (varsTab L383).
- Sam, 2025-12-03: "the examined data already show pretty good correlations of certain factors to learning outcome scores" (slack 2025-12-03 L4).
- Leslie Bondaryk's paraphrase, 2026-10-09: "kids who didn't click on the sim even once were not doing well" (slack 2026-10-09 L14).

Design-relevant asymmetry: process variables predict the **claim** far better than the **explanation**. No single log variable exceeds r ≈ 0.33 with explanation score; the two outcomes correlate with each other at only 0.22.

#### D3.3 Time, revisit and "diminishing returns" findings (Task 23, N = 852)

- Total task time M = 10.1 min (SD 10.5, median 7.3); "appears reasonable, given that the full activity—with 6 to 8 steps—is expected to fit within a 45-minute class period" (varsTab L359–372).
- "Overall, about **60 %** of simulation time was spent on setting up, thinking, or viewing the interface, and **40 %** on running simulations" (varsTab L376).
- Average run = 22 s (median 14 s) (varsTab L367–368). Average run time is the only variable *negatively* related to claims on other pages: `r_t_ave` r = −0.19 (corrA), −0.15 (corrB) (D3.5).
- By visit to the simulation (varsTab L389–400):

| Visit | n students | mean time in sim (s) | mean run time (s) | mean runs |
|---|---|---|---|---|
| 1st | 760 | 142 | 57 | 3.6 |
| 2nd | 530 | 79 | 39 | 2.5 |
| 3rd | 299 | 75 | 34 | 2.6 |
| 4th | 130 | 60 | 29 | 2.1 |
| 5th | 59 | 60 | 34 | 2.0 |
| 6th | 22 | 37 | 23 | 1.0 |
| 7th | 9 | 105 | 33 | 3.8 |
| 8th | 2 | 12.5 | 0 | 0 |

  "Students spent the most time, on average, during their first visit … In the next four visits, they spent only about half as much time" (varsTab L375).
- Return rate drops through the page: 57 % return to the sim after the claim, 23 % after the image prompt, 12 % after the explanation (re-run: 54 % / 20 % / 11 %) — "**diminishing returns**" (varsTab L415–417). "Quite a good fraction of students go back to the simulation interactive and run the simulation after C, I, or X" (FirstLook L37).
- Returning after the claim is the single strongest behavioural split on the claim: `S_after_C` = 1 → 85.3 % correct (n = 489) vs 47.4 % (n = 363) [recomputed]. (Direction of causation is not established; students who got the m/c wrong and were told so may also return.)

#### D3.4 Never-ran, default-only, graph and snapshot rates (Task 23)

- **Never ran the simulation:** 116 of 852 = **13.6 %** [recomputed from `df_new`]; 15.5 % in the Translating table (L37); 12.7 % in the theory doc ("No simulation was run by 12.7 % of students; 50.8 % ran the simulation but did not engage in control-of-variables (COV) strategies", `gdrive__Hazbot_as_guiding_engagement.txt` L205). Three vintages; all are 13–16 %.
- Never-ran students: 23–29 % correct claim, explanation mean 0.76–0.91, versus 91–96 % correct for students with drought COV (Translating L37–41; D2.5).
- **Same setup throughout:** 4.7 % (Translating L38). **Default zones in every run** (`Ps1`/`Ps1`, regardless of sparks/wind): 198 of 852 = 23.2 % of all students, 26.9 % of the 736 who ran [recomputed]. The first run is the default setup for 506 of 736 (68.8 %) [recomputed].
- **Run counts:** 0 runs 116; 1 run 119; 2 runs 114; 3 runs 93; 4 runs 104; 5 runs 70; 6–9 runs 142; ≥ 10 runs 94; max 45; median 3 [recomputed].
- **Two sparks used in some run:** 76 % (varsTab L451); `two_sparks_used` 595 / 852 = 69.8 % in `df_new` [recomputed].
- **All three drought levels explored:** 30 % (varsTab L452). `d0_used` 37 %, `d1_used` 82 %, `d2_used` 57 % [recomputed].
- **Wind ever adjusted** (on a drought task where wind is irrelevant): 35 % (varsTab L453).
- **Graph displayed:** 36 % (varsTab L450). With graph: 80.6 % correct claim, explanation mean 1.84 (n = 304); without: 62.8 %, 1.44 (n = 548) [recomputed].
- **Snapshot taken:** 95 %; **annotated:** 58 % (varsTab L467–468). Annotated: 75.3 % correct, explanation mean 1.72 (n = 485); not annotated: 63.5 %, 1.40 (n = 353) [recomputed].

#### D3.5 Correlations on other pages

**corrA** — `11--correlations.csv` in folder "2026 01 16 – A2P4 WF" (so Task 24, wind; inferred from folder listing `gdrive-folder__2026_01_16_-_A2P4_WF.txt` and the wind variables). Target `correct_claims`. N is not stated in the file. All p < .001 unless shown.

| Variable | r | | Variable | r |
|---|---|---|---|---|
| `num_unique_claims` | 0.70 | | `S_after_C` | 0.29 |
| `C_n` | 0.58 | | `r_after_C` | 0.27 |
| `X_n` | 0.54 | | `num_wind_angles` | 0.25 |
| `R_n` | 0.49 | | `num_runs_w_wind` | 0.24 |
| `tP_used` | 0.42 | | `r_n` | 0.23 |
| `wind_updated` | 0.41 | | `S_pct` | 0.20 |
| `vs_used` | 0.41 | | `graph_displayed` | 0.15 |
| `wind_used` | 0.41 | | `S_tt` | 0.14 |
| `num_wind_speeds` | 0.37 | | `num_O` | 0.13 |
| `d1_used` | 0.35 | | `tt` | 0.09 (p = .0095) |
| `two_sparks_used` | 0.34 | | `wind_speed_range` | 0.05 (p = .24, n.s.) |
| `S_n` | 0.34 | | `wind_angle_range` | −0.02 (n.s.) |
| | | | `r_t_ave` | **−0.19** |

Reading: on the wind task, *whether* wind was used and *how many distinct* speeds were tried matters; the *range* of speeds or angles does not.

**corrB** — `11--correlations.csv` modified 2026-01-22, target `claim_score`. The variable set (`three_sparks_used`, `two_sparks_in_M_used`, `ospz_and_tsiM_used`, `B_correct`, `C_correct`) indicates a three-zone/mountain page, most likely Task 25 (A2P5); **the page is not stated in the mirror**. N not stated. All p < .001 unless shown.

| Variable | r | | Variable | r |
|---|---|---|---|---|
| `B_correct` / `C_correct` (components) | 0.84 / 0.83 | | `num_wind_speeds` | 0.43 |
| `num_unique_claims` | 0.63 | | `ospz_and_tsiM_used` | 0.41 |
| **`sim_pattern`** | **0.63** | | `r_n` | 0.40 |
| `d1_used` | 0.62 | | `num_runs_w_two_sparks_in_M` | 0.33 |
| `vs_used` | 0.60 | | `num_runs_w_one_spark_per_zone` | 0.32 |
| `tM_used` = `tF_used` = `tP_used` | 0.60 | | `S_after_C` | 0.31 |
| `three_sparks_used` | 0.58 | | `S_tt` | 0.28 |
| `S_after_B` | 0.57 | | `graph_displayed` | 0.24 |
| `S_n` | 0.56 | | `tt` | 0.12 (p = .002) |
| `r_after_B` | 0.56 | | `one_spark_used` | 0.05 (n.s.) |
| `one_spark_per_zone_used` | 0.54 | | `wind_used` | −0.09 (p = .02) |
| `two_sparks_used` | 0.44 | | `num_d2` | −0.08 (p = .02) |
| `two_sparks_in_M_used` | 0.43 | | `r_t_ave` | **−0.15** |

Reading: here the hand-built `sim_pattern` is the best single behavioural predictor (r = 0.63); changing wind or drought on a slope task is weakly *negative*.

Cross-page regularities visible in the three tables: `S_n`, returning to the sim after a question, `num_unique_claims` and the page's own target-variable usage are consistently positive; total time `tt` is consistently the weakest positive; mean run length `r_t_ave` is null or negative.

#### D3.6 Control-of-variables findings

- Only **11 %** produced a C streak (ExplCtrl L94), yet 35.9 % produced at least one `O` (a single correct drought-only contrast with good sparks) [recomputed]. The strict "O then +" definition excludes two-thirds of students who did a fair test once.
- Outcomes: any `O` → 91.5 % correct claim (n = 306). `num_C` = 1 → 96.7 % (n = 90). `num_C` = 0 → 65.9 % (n = 759) [recomputed]. Translating L40–41: 91 % (one target COV) and 94 % (two or more).
- **Going from one fair test to repeated fair tests adds almost nothing**: 91 % → 94 % claim; explanation mean 1.85 → 1.81 (Translating L40–41).
- The big step is "any run" (23–29 % → 64–68 %), then "a fair test" (→ ~91 %).
- Explanation score barely moves across the top three patterns (1.53 / 1.62 / 1.85 / 1.81; Translating L38–41) — simulation behaviour does not carry explanation quality.
- "Students who enacted drought COV one or more times produced more accurate and more elaborated explanations" (`gdrive__Hazbot_as_guiding_engagement.txt` L205).

#### D3.7 Cluster analysis (wildfire, Sam Gweon)

Source ExplCtrl L115–130. The cluster plots are images; **cluster sizes and centroids are not in the mirror.**

- k-means on the number of C streaks and E streaks (level-3) gave three clusters:
  - Cluster 0: "no COV, no EXP" — "No engagement".
  - Cluster 1: "exploring, but not gotten to doing the COV" — "Engaged in the activity but the behavioral path towards the goal has not clearly emerged".
  - Cluster 2: "mix of COV and EXP" — "Fully engaged with the activity in line with the goal".
- "This is the best statistical example (best so far) of showing three separate categories of behaviors."
- "Comment: **k-means clustering is probably an overkill in this case**."
- A second clustering on level-2 counts ("number of O's, M's, I's, and O's" [sic]) is titled but its result is not in the text.
- Approximate sizes if the three clusters are taken as `num_C > 0` / `num_E > 0` only / neither: 93 / ~643 / 116 [recomputed from `EC_group`; an inference, not the researchers' numbers].

#### D3.8 "DT paper" — cluster analysis of TecRocks data tables (Chris Lore et al.; accepted, not yet published)

Shared by Chris Lore 2026-10-09 in reply to Leslie Bondaryk's request for a cluster analysis of geo-sim clickstreams: "It's not click stream, but Hee-Sun did a cluster analysis on students' snapshots and data tables in TecRocks. We produced four clusters of students based on their simulation use behaviors" (slack 2026-10-09 L7). **Different module (Rocks & Tectonics), different simulation, not log data.** Relevant as the team's published stance on what simulation-use behaviours matter.

- **Sample:** 529 students who completed the whole task; 9 teachers, 5 middle schools, 3 states (MA, IL, OH), spring 2024; 34 % 6th grade, 66 % 7th grade (DTpaper L40).
- **Task:** "Convergent Igneous Rock" — run the TecRocks Explorer, decide when to stop, where to draw a cross-section, which rocks to sample with the "Collect Data" tool; then two m/c questions and one open response (DTpaper L38).
- **Evidence source:** the student's data table and its snapshot — "direct evidence of students' simulation use behavior" (DTpaper L43).
- **Five features** (DTpaper L43–45):
  1. simulation run time — 1 if run long enough to see all target rock types, else 0;
  2. cross-section placement — 1 if all four target rock types (gabbro, diorite, granite, rhyolite) are in the cross-section;
  3. number of samples collected (1–15);
  4. number of target rock types sampled (0–4);
  5. systematicity of sampling: random / partially systematic / systematic (Cohen's κ = 0.80 on n = 145 double-coded).
- **Descriptives (N = 529):** ran long enough 66 % (of the other 34 %, 23 % did not run at all, 11 % ran too briefly); target rocks in cross-section 41 % (text: 40 %, n = 217); samples 1–3: 33 %, 4–6: 37 %, 7–10: 23 %, > 10: 7 %; target rock types sampled 0: 48 %, 1: 11 %, 2: 15 %, 3: 16 %, 4: 10 %; systematicity random 51 %, partial 31 %, systematic 18 % (DTpaper L77–80, L87–137). Of students with a non-qualifying cross-section despite running long enough, 63 % were "unlucky" (correct placement, but simulation randomness omitted a rock type) (L78).
- **Method:** two-step cluster analysis, SPSS 31.0.2.0, log-likelihood distance, Schwarz BIC to choose k; features 3–4 continuous, others categorical; Kruskal–Wallis H with η², Dunn post hoc with Bonferroni; χ² with Cramér's V for m/c (DTpaper L73).
- **Clusters (Table 3, L140–184):**

| # | Name | n | Ran long enough | Target rocks in cross-section | Systematicity |
|---|---|---|---|---|---|
| 1 | Operationally sound / engaged explorers | 155 | 100 % | 100 % | 42 % systematic, 58 % partial |
| 2 | Operationally sound / unengaged explorers | 131 | 99 % | 46 % | 100 % random |
| 3 | Operationally unsound / engaged explorers | 107 | 62 % | 0 % | 27 % systematic, 73 % partial |
| 4 | Minimally engaged | 136 | 0 % | 0 % | 100 % random |

- **Outcomes:**
  - MC1 correct 68 % overall; by cluster 75 / 68 / 65 / 57 %; χ²(3) = 11.03, p < .05, V = 0.15 (weak); no cell significant after Bonferroni (L191).
  - MC2 correct 71 % overall; 77 / 71 / 75 / 52 %; χ²(3) = 25.68, p < .001, V = 0.22; only Cluster 4 differs (L192).
  - Explanation (0–4 rubric; κ = 0.82; overall distribution 0: 11 %, 1: 36 %, 2: 33 %, 3: 19 %, 4: 1 %): share scoring ≥ 2 = 68 % / 51 % / 53 % / 32 % for clusters 1–4; Kruskal–Wallis H(3) = 45.74, p < .001, η² = 0.081 (moderate). Cluster 4 lower than all others (p < .001); Cluster 2 lower than Cluster 1 (p < .01); **Cluster 3 not different from Cluster 1 (p = .056) or Cluster 2 (p = .297)** (L195–196).
- **Conclusions (verbatim):**
  - "active engagement with the simulation may partially compensate for operationally unsound simulation use" (L196).
  - "operationally sound yet unengaged explorers (Cluster 2) achieve the same level of conceptual understanding as operationally unsound yet engaged explorers (Cluster 3). When using complex simulations, correctly operating the simulation is only half of the work; actively searching for and making sense of the evidence is equally critical" (L231).
  - "mechanically operating the simulation does not necessarily yield useful insights if students do not actively link their methods to their conceptual goals" (L234).
  - Abstract: "supporting students to conduct **thorough but not necessarily highly systematic** investigations" (L2); and control of variables "is often insufficient for gaining valuable phenomenological insights" in complex simulations (L2, L5).
- **Explanation rubric used (TecRocks Framework, Table 1, L48–69)** — same 0–4 shape as the wildfire `Exp_Score_HSL`: 0 no information (off topic / "I don't know"); 1 non-normative or vague; 2 elements only (one element, not linked); 3 partial reasoning (two causally connected elements); 4 full reasoning (three connected elements in a causal sequence).
- **Implication for Hazbot design:** the wildfire rule-sets reward *operational soundness* (right setup, right sparks). This paper's result is that operational soundness without evidence-seeking (Cluster 2) is no better than the reverse. Nothing in the current rule-sets detects evidence-seeking after a correct run.

#### D3.9 BKT — a derived analysis by the mirror's author, NOT ISLAND research

`report/07-bkt.md` (dated 2026-10-27, code `src/island/bkt.py` in the mirror repo) applies standard 4-parameter Bayesian Knowledge Tracing to the Task 23 `df_new` run lists. **No ISLAND researcher ran, requested or reviewed this**; no primary source mentions BKT. It is an outside re-analysis of the researchers' data and should be cited as such.

- **Setup:** each run (exact repeats `=` dropped) is one opportunity. 736 of 852 students have ≥ 1 attempt; median 2 attempts. Skills: `isolate` (exactly one setting differs: O or I), `target` (only drought differs), `sparks` (one spark per zone), `fair_test` (`target` ∧ `sparks` = upper-case `O`). Grid-search fit, guess and slip capped at 0.3 (BKT L16–39).
- **Fitted parameters:** `fair_test` L0 = 0.13, T = 0.18, **G = 0.01**, **S = 0.30 (at the cap)**; `sparks` L0 = 0.34, T = 0.23, G = 0.26, S = 0.05; `isolate` 0.07 / 0.18 / 0.13 / 0.18; `target` 0.13 / 0.18 / 0.05 / 0.22 (BKT L43–48). Interpretation given: nobody sets up a fair test by accident; after a fair test students often move on, which BKT can only read as a slip — "in inquiry it is usually deliberate exploration" (BKT L52–58).
- **Next-run prediction** (5-fold CV by student; 2,537 attempts; base rate of `fair_test` 0.23): AUC 0.72 for BKT vs 0.61 (previous run) and 0.62 (running mean); `isolate` 0.70 vs 0.61; `target` 0.71 vs 0.63 (BKT L66–70).
- **Predicting end-of-activity outcomes from the first k attempts:** BKT does not beat simple counts. C-streak AUC after 1/2/3/5 runs: 0.64 / 0.78 / 0.89 / 0.94 (BKT) vs 0.68 / 0.83 / 0.92 / 0.95 (counts). Correct claim 0.66 → 0.75 either way. `Exp_Score_HSL ≥ 2` stays ≈ 0.58–0.64 (BKT L84–95).
- **Trajectory groups** (mastery = P(L) ≥ 0.95) (BKT L99–107):

| Trajectory | Students | Median attempts | Correct claim | Mean `Exp_Score_HSL` | Has human C |
|---|---|---|---|---|---|
| Learned during the activity | 273 | 4 | 93 % | 1.82 | 34 % |
| Learned, then left it | 13 | 5 | 92 % | 1.69 | 0 % |
| Not yet (< 5 attempts, never mastered) | 379 | 2 | 65 % | 1.66 | 0 % |
| **Wheel-spinning** (≥ 5 attempts, never mastered) | **71** | 6 | 62 % | 1.53 | 0 % |
| No attempts | 116 | 0 | 29 % | 0.76 | 0 % |

- **Wheel-spinning** (71 / 852 = 8.3 %; 9.6 % of those who ran): "kept trying (a median of 6 distinct setups) and never ran a fair test … effort is present and the strategy is missing" (BKT L111–113). **This group is not named anywhere in the ISLAND sources** — the closest primary concept is the proposed "Comprehensive diagnosis and serious help" branch (Translating L549–559).
- **Live alert:** flag "no fair test yet" at attempt k — k = 2: 430 of 569 still-working students flagged, precision 0.65, recall 0.98; k = 3: 260 of 402, 0.69 / 0.99; k = 4: 168 of 286, 0.75 / 1.00. 25–35 % of flagged students get there on their own, "so the alert should trigger a light nudge, not a correction". An alert at 5 attempts "fires too late": those students stop a median of one attempt later (BKT L136–148).
- **Stated limits:** one task; median two attempts; slip at the cap "signals model mismatch"; attempt counts include near-repeats (BKT L170–175).

#### D3.10 First Hazbot classroom data — island-summer-2026 class (N = 13 students who opened the module)

Source ExReport (report run 2026-10-19; class's newest activity 2026-08-06; this class used the model **before** the late-August last-run/level-2-3 changes, so "Last" = best level since last page load as of the last click — ExReport L56; slack 2026-10-19 L106). Small N; treat as existence proof, not rates. The class composition (students vs staff/teachers at the summer workshop) is **not stated in mirror**.

| Task | Opened model | Reached top level (Best) | Hazbot clicks (per-student range) | Students using Show me / clicks | Runs: mean (SD), median, range | Claim correct |
|---|---|---|---|---|---|---|
| 23 | 12 | 10 of 12 (83 %) | 50 (2–8) | 7 / 20 | 3.5 (2), 3, 1–8 | 10 of 11 (91 %) |
| 24 | 11 | 9 of 11 (82 %) | 46 (2–16) | 9 / 15 | 3.6 (2), 3, 1–8 | 8/8, 9/9, 8/8, 9/9 |
| 25 | 11 | 8 of 11 (73 %) | 57 (1–16) | 6 / 20 | 4.8 (3.9), 3, 1–12 | 5 of 8 (63 %) |
| 32 | 8 | 8 of 8 (100 %) | 25 (1–6) | 1 / 1 | 1.9 (1), 1.5, 1–3 | 5 of 7 (71 %); 7 of 7 |
| 33 | 8 | 5 of 8 (63 %) | 11 (1–3; 5 students) | 0 | 4.3 (2.8), 3.5, 1–9 | 5/5, 5/6, 5/5 |
| 34 | 7 | 0 of 7 | 20 (1–12; 5 students) | 0 | 2.6 (2.1), 2, 0–6 | 3 of 3 |
| 35 | 3 | 3 of 3 | 7 (1–5) | 1 / 1 | 1.7 (1.2), 1, 1–3 | no scored question |
| 41 | 1 | 0 of 1 | 0 | 0 | 0 | — |
| 44 | 1 | 1 of 1 | 4 | 1 / 1 | 3 | — |

Findings (ExReport L59–193; slack 2026-10-19 L104, L134, L158):

- 220 Hazbot clicks across 8 tasks, 1–16 clicks per student per task; "about half of them ended a task at a different level than they started".
- 58 Show-me tutorials started; **31 reached the last step; 26 of those ended with Done**.
- **Task 24's 4-step tutorial was never finished**: level 4 ("ran once with a different wind speed or direction"), 0 of 7 students finished, mean completion 54 %; level 2, 0 of 2 finished, 75 %.
- **Sticking points by click volume:** Task 25 level 4 "placed two sparks, but not at the top and bottom of the mountain" — 29 of the task's 57 Hazbot clicks and 17 of 20 Show-me clicks (matches the top/bottom ambiguity raised 2026-06-03, D5); Task 23 level 3 "incorrect zone setup values" — 22 of 50 clicks, 17 of 20 Show-me clicks; Task 24 level 4 — 16 of 46 clicks.
- **Hazbot pressed before running:** level 1 ("did not run") was the level at the *first* Hazbot click for 4 of 12 students on Task 23, 3 of 11 on Task 25, 4 of 8 on Task 32, 3 of the 5 students who clicked on Task 33, and all 5 who clicked on Task 34. On Task 34, 19 of 20 Hazbot clicks landed on level 1 while 6 of 7 students did run the model, and 5 of 7 "ran the model but never clicked Hazbot after running".
- **Ran but never asked afterwards:** 3 of 8 on Task 33; 5 of 7 on Task 34; 0 on Tasks 23, 24, 25, 32, 35.
- Level 100 ("repeats run after success and wants more feedback") was reached by 0 students on every task.
- Reaching the top level did not guarantee the claim: Task 25, 8 of 11 reached level 6 but only 5 of 8 answered the claim correctly; Task 32, 8 of 8 reached level 6, 5 of 7 correct.
- Page completion stalls on the snapshot: "on Task 23 nobody took the snapshot, so 0 students show as completed even though 11 answered the claim question" (ResDashWould L22). Contrast the legacy data, where 95 % took the snapshot (D3.4).
- Setting use on Task 23 (of 12 who ran): Plains 75 %, Hills 83 %, Mountains 17 %; Grass 92 %, Shrub 75 %, Forest 25 %; No drought 92 %, Mild 50 %, Medium 83 %; changed wind 50 %; one spark in each zone 100 %; one spark only 33 % (ExReport L219–264).

#### D3.11 Literature findings relayed by Scott Cytacki (2026-09-25)

From ResFind (a digest of his review "Finding Meaning in User Interactions"); stated as shaping the CLUE study and "relevant to Hazbot too".

- "**Behaviors the log contains are much easier to detect than states it only hints at.**" Emotion detectors (boredom, frustration) "hit a low ceiling and don't carry over to other software". Strategy detectors "like 'changed one variable and then ran a trial', have worked in real time and apparently transferred across simulations" — key example the control-of-variables detectors of Gobert, Sao Pedro and Baker, "which were used to trigger scaffolding. The wildfire Hazbot rules sit squarely on the strategy side" (ResFind L8–10).
- "**Strategy detectors depend on an explicit trial**": set variables, press run, observe. "Wildfire has that" (ResFind L14–16).
- **Text replays** (Baker et al., 2006): human codes behaviour from a plain-text replay of the log — "roughly 5× faster", works after the fact, "agrees with live coding well at the level of individual students". Caution: "when GPT models were given the same text replays to code, they did better than chance but worse than a classical model" (ResFind L20–28).
- "**Tinkering isn't automatically bad**" (Berland et al., 2013): novices move exploring → tinkering → refining; "'trial and error' in this study is a description, not a grade" (ResFind L32–34).
- "**The research on when to intervene supports having students ask for help.** When students have to ask Hazbot for help, as wildfire is designed, the job becomes 'give good advice when asked' rather than 'decide when to interrupt'" (ResFind L38–40).
- **Wheel-spinning** is not mentioned in ResFind or in any ISLAND primary source in the mirror; it appears only in the derived BKT addendum (D3.9).

CLUE detector definitions that parallel Hazbot's (HowReview L7–25; slack 2026-09-25 L6–13): data = ~2,900 CLUE documents, 835 students, 57 classes, 2022–2026. A *cycle* = burst of edits + the pause after it; a burst ends after ~25 s without editing, a threshold "calibrated against moments when we know the student had stopped to try their program, rather than guessed". *Systematic* = "exactly one thing changed, and then the student checked it". *Trial and error* = "three or more things changed before any check, or something was undone, or a value was put in and taken back out". "Everything else is left unlabeled on purpose, and that is most cycles. **A detector that labels everything can't be checked.**" No AI at runtime: "the AI helped *write* the scripts, but it isn't used at runtime". Human verdict review of 90 sampled episodes is "designed and built, but hasn't been done properly yet".

---

### D4. Written explanations

#### D4.1 RE 25 codebook (Rebecca Ellis; "thematic emergent coding")

- What it is: Rebecca Ellis's hand coding of open responses in the tab "RE analysis" of the sheet *WF analysis: student-answers-run-2023_2025_idremoved--top11teachers,states_updated,grade_group* (ID `1FiJosa5tiPTXGDrAqoIDophonX2qm1o9IZlMaKb5oqs`). Leslie Bondaryk asked for "what you've been doing with the adaptive scoring (I know that's not the right word…) with the open response questions"; Rebecca: "the term I was using was **thematic emergent coding**"; "can you wait a week to open it? I still have things I need to do before it is ready for external eyes"; Hee-Sun Lee: "Rebecca and I will meet tomorrow to discuss how to finalize scoring and writing for the labels" (slack 2026-07-02 L4–16). **As of the mirror the codebook is explicitly unfinished and no written definitions of the codes exist in the mirror.**
- Question coded: response column `res_1_managed_interactive_3775_text`. This is Task 25's open response — "Q18. Why do you think the fire behaves differently if it begins at the base of the mountain versus at the top of a mountain?" (`gdrive__Wildfire_tasks_Hazbot_.txt` L1799; the mapping of interactive 3775 to Q18 is by position in the answer export and the mountain/slope vocabulary of the codes, not stated outright).
- Structure (header row, RE25): 16 binary factor columns (a `1` marks that the response names the idea; an answer can carry several), a `Sum` column, and one correctness code.

Factor columns — names only are primary; the glosses are **my reading of the column names, not the coder's definitions**:

| # | Code (verbatim) | Gloss (inferred) | Count of 1s |
|---|---|---|---|
| 1 | Veg Access | fire reaches / runs out of vegetation (fuel) depending on where it starts | 88 |
| 2 | Oxygen Access | availability of oxygen/air | 22 |
| 3 | Space to move | room for the fire to spread | 24 |
| 4 | Smoke/Fire rises | fire or smoke travels upward | 34 |
| 5 | Heat Rises | heat rises / pre-heats fuel above | 44 |
| 6 | Air temperature | temperature differs with height | 9 |
| 7 | Dryness | dryness / moisture | 15 |
| 8 | Wind | wind | 72 |
| 9 | Gravity | gravity pulls fire/embers down or slows it | 15 |
| 10 | Direction | direction of travel (up vs down) | 39 |
| 11 | Speed | speed stated without a mechanism | 9 |
| 12 | Slope | steepness / slope | 22 |
| 13 | Terrain | terrain type | 13 |
| 14 | Altitude | height / elevation | 8 |
| 15 | Other | anything else (3 further rows are marked "Off-task" in this column) | 19 |
| 16 | No Idea/Blank | "I don't know" or blank | 196 |

Aggregate frequencies [recomputed from RE25; a totals row inside the sheet gives the same numbers]:

- 1,444 student rows; 962 have response text; **the first 500 rows are coded** (371 with text, 129 blank).
- `Sum` (number of substantive factors) among the 500 coded rows: 0 → 105; 1 → 285; 2 → 90; 3 → 17; 4 → 3. So of the 371 non-blank answers roughly three-quarters name exactly one idea and ~30 % name two or more.
- Most frequent substantive ideas: **Veg Access 88, Wind 72, Heat Rises 44, Direction 39, Smoke/Fire rises 34**. The curriculum's target idea for a slope task — heat rising and pre-heating uphill fuel — is named in 44 of 371 non-blank answers (12 %); **Slope itself in 22 (6 %)**. Wind, which is not the manipulated variable on this page, is the second most common idea.
- Most frequent co-occurrences: Veg Access + Wind 15; Slope + Veg Access 10; Heat Rises + Smoke/Fire rises 9; Slope + Smoke/Fire rises 7; Oxygen Access + Veg Access 6; Smoke/Fire rises + Veg Access 6.
- A side tab `500_with_duplicates_sorted` (110 rows, same 16 columns + Sum) holds exactly the 110 multi-idea rows (Sum 2: 90, 3: 17, 4: 3).

Correctness column — header verbatim: `Correctness (Correct, Incorrect, Mixed, N/A, StudentDoesntKnow, REisUnsure, Description, NoClaimMade)`; cell values are single letters. The letter ↔ label mapping below is inferred from first letters (`N/A` is written out; `N` therefore = NoClaimMade):

| Code | Label | n (of 296 rows carrying a correctness code) |
|---|---|---|
| `N/A` | not applicable (193 of these are No Idea/Blank rows) | 196 |
| `C` | Correct | 34 |
| `U` | REisUnsure (coder unsure) | 28 |
| `N` | NoClaimMade | 11 |
| `M` | Mixed | 10 |
| `I` | Incorrect | 9 |
| `D` | Description (describes what happened, no causal claim) | 6 |
| `S` | StudentDoesntKnow | 2 |

- Correctness was applied to only ~100 of the 371 substantive answers; the rest are blank in that column. Among those 100: Correct 34, coder-unsure 28 — **the coder could not decide on about as many answers as she marked correct**, which is itself a finding about how hard this open response is to score.
- Correct answers cluster on Veg Access (16), Heat Rises (10), Smoke/Fire rises (7), Direction (5). Wind answers were never coded Correct (0 of 23 coded Wind rows: I 4, U 7, M 6, N 5, S 1). Gravity: 1 coded, Incorrect.

#### D4.2 RE 32

`RE_32_Analysis.csv` (1,444 rows) has **no coding columns** in the mirror — only identifiers and the raw fields for Task 32: `…3785_choice` (the claim "With which vegetation type did the wildfire spread the fastest?"), `…3786_image_url / _text / _answer` (snapshot + annotation), `…3787_text` (explanation). The only aggregate available is the claim distribution [recomputed]: 896 answered — **Grass 655 (73.1 %, the keyed correct answer per the sheet's "Correct answer(s): Grass" row)**, Shrubs 118 (13.2 %), Forest 86 (9.6 %), No difference 37 (4.1 %). 871 students attached a snapshot; 474 wrote snapshot text; 902 wrote an explanation. A factor codebook for Task 32 is **not in mirror**.

#### D4.3 What students wrote — themes and misconception patterns available in these sources

- From RE25 (aggregate only): on the slope task students predominantly explain with **fuel availability** ("Veg Access") and **wind**, not with heat transfer or slope; "up vs down" direction is often asserted without a mechanism (Direction 39, Speed 9); a physically wrong mechanism (**Gravity**, 15) and conflations of heat rising with smoke/fire rising (the two co-occur 9 times) are present. 196 of 500 coded rows are blank / "no idea".
- From the word-list pilot on Risks & Impacts (Wrote L226–242; 8 recent classes, ~140 students, ~1,600 answers, **match counts only — no answers were read**):
  - "On the 'why' questions, **84 %** of answers mention at least one factor, and only about **1 in 20** is too short to read."
  - "**Students use the question's own words.** When a question names a factor, that factor is usually the top one. On the Camp Fire question, which names drought, wind and terrain, those lead, and fuel, which it doesn't name, comes up in **29 %** of answers. So the factors a question doesn't name are often the more telling numbers."
  - "Questions have to be chosen by hand. Some questions sound like 'why' questions but ask students to read a graph or a photo, and their answers don't name factors at all."
  - "Certainty explanations are different. Only about a third mention a factor."
  - "The lists need tuning … students describe smoke's effects as 'pollution', 'toxic' and 'fumes', which the first health list missed."
- Example phrasings presented as illustrations in the sources: "the fire climbed the hill faster than it went down" (names terrain without a terrain word); "wind didn't matter" (negation still counts as wind); "the drop came too late" (a candidate unlisted category for the helicopter water-drop question) (Wrote L210, L273).
- Inventory of written questions (Wrote L36–64): Wildfire Risks & Impacts — 887 classes assigned all-time, 68 written questions, 13 choice-then-explain pairs, 10 "why are you certain?"; **Wildfire Module with Hazbot (26-27) — 2 classes, 53 written questions, 11 choice-then-explain, 0 certainty items**; Wildfire Module (Fall 2020) — 55 / 16 / 1. The 53 written questions of the 26-27 module fall into: why a fire behaves as it does / what makes a place risky ≈ 30; how wildfires affect people and places ≈ 8; method, model limits, history, ecology ≈ 14 (e.g. "To compare the wildfire spread with different vegetation types, you needed to keep drought and terrain the same in each zone. Why is that important?"); personal 1.
- Explanation scores (legacy Task 23, N = 824): 0: 9.2 %, 1: 38.5 %, 2: 37.5 %, 3: 14.2 %, 4: 0.6 % [recomputed] — only ~15 % link two or more elements causally.

#### D4.4 The three ideas in "What Wildfire students wrote" (Doug Martin, 2026-10-13)

| Idea | What it shows | Questions used | Sorting method | Stated limit |
|---|---|---|---|---|
| **A — Which factors students name** *(Recommended)* | Table: one row per "why" question, one column per factor — fuel & vegetation, dryness & drought, wind, terrain & slope, heat & temperature, oxygen, what people do (suppression, firelines, prescribed burns, starting fires); cell = share of answers mentioning it; a per-student module summary line. A second table for impact questions: health & smoke, homes & property, evacuation, jobs & money, wildlife & ecosystems, travel & power. Dashed cell = the question itself names that factor | "About 8 to 12 'why' questions and the impact questions in each module, chosen with you" | Word list per factor with common misspellings ("drought", "drout", "dry", "moisture", "rain"; "slope", "hill", "uphill", "steep"); an answer can name several | "mentions", not "understands" |
| **B — Do explanations back up the choice?** *(Adds reasoning)* | For each m/c + "explain" pair, explanations split by the option chosen; per group: how many name the deciding factor, how many point to evidence (model, snapshot, graph, map, number) | The 11–16 choice-then-explain pairs per module, and questions that follow a snapshot | Choice recorded exactly; one word list per pair for the deciding factor + one shared evidence list | "Word lists can tell that an explanation mentions moisture, not whether the reasoning actually supports the choice" |
| **C — Why students are certain or uncertain** *(Risks & Impacts only)* | Certainty explanations grouped by reason: the model/data (not enough runs, model is random, map is old); what they know/were taught; unpredictability of fire and weather; no reason — beside the rating | The 10 certainty items in Risks & Impacts; "The 26-27 module has no certainty questions" | Word lists ("model", "data", "random", "I learned") — "reasons are harder to spot by their words than factors are" | Needs its own categories; only ~⅓ of certainty explanations mention a factor |

- Doug's recommendation: "**Idea A, sorted with word lists, plus Idea B's two signals** if you want the reasoning view … Idea C is worth a look if you work with the Risks & Impacts module and already code certainty explanations" (Wrote L305).
- Word-list properties claimed: deterministic ("Same answers, same result — Always"); fast enough to refresh on every save; misses paraphrase, negation and question-echo (Wrote L208–214). "Before the numbers mean much, the word lists have to be checked against a sample of real answers that someone has coded by hand" (Wrote L220).
- Proposed build procedure: count words and ≤ 3-word phrases per question across every past class, drop anything fewer than ~5 students wrote; "An AI assistant reads those word counts, never the answers themselves", sorts them into categories, collects misspellings, flags question-echo words and frequent uncategorised words; check against a hand-coded sample; freeze the lists (Wrote L253–259).
- Ideas set aside: progress / per-question counts (already elsewhere); "What the model showed, beside what students concluded" — "The 26-27 module can now save each student's model runs … No classroom has used run saving yet"; share choosing the correct answer (portal already shows it) (Wrote L284–295).
- Asked of the PIs: pick an idea and a starting module; correct Idea A's categories and mark questions; "If you already have a coding scheme for these answers, send it and I'll follow it"; whether to quote example answers ("My default is no quotes"); hand-code ~100–200 answers; confirm the personal question stays out (Wrote L318–326).
- **Which was chosen: no decision is recorded in the mirror.** The Slack thread (slack 2026-10-13) contains only Doug's post. The next day the researchers sent a *log-variable* list instead (slack 2026-10-14 L4), and the package actually built excludes all written-answer analysis ("**Anything that needs AI**: explanation ideas and quality, and snapshots. The package makes no AI call", ResDashWould L28). Trudi's stated wish is "the top 5 ideas that kids come up within the open response" (ResDash L112). The RE 25 scheme (D4.1) is the obvious "coding scheme we should follow" that Doug asked for; whether it was sent is not in mirror.

#### D4.5 LLM / adaptive-scoring mentions

- Researcher Dashboard, Oct 2026: "there's no LLM yet. Letting an analysis call an LLM is a backlog story that isn't in this round of work" (ResDash L4). HSL & Sam: "Analyzing open-ended explanations would require LLM-based analysis, so we would first need to determine how best to categorize and evaluate student responses"; they question "how much development effort and ongoing operating costs … particularly for LLM-based analysis, and whether their research value would justify these costs at this early stage" (ResDash L102–104). Trudi: "I wonder what AI could do with snapshots??? Maybe nothing useful!" (ResDash L112).
- "Later: adding an AI model" — could fill Idea A's table and catch paraphrase; could "suggest kinds of answer nobody had listed … each with a count" (Wrote L269–273).
- Feedback wording: Sam's proposed feedback logic leaves LLM use as an open question twice — "Formulate a slightly different feedback text. (Utilizing a prepared table for possible texts? Using LLM?)" (Translating L543) and "Any LLM generated feedback?" (Translating L557). Nothing was built; the shipped levels 2/3 use authored "Notes for Round 2 / Round 3" columns (Translating L809).
- Explanation feedback is assigned to a later phase: fig2026 L8–9, L37 list "Argument text" as an input and "Argument feedback" as an output of the framework; fig2026 L63–65, L82–83 separate "Hazbot v1 development" from "Hazbot v2 extension". varsTab L439: explanations "may need a separate feedback mechanism … (like text scoring and feedback!)".
- "Adaptive scoring" is only Leslie's mis-remembered label for Rebecca's hand coding (slack 2026-07-02 L4). No automated scoring model for wildfire explanations is described in these sources.
- Caution from the literature digest: GPT models coding text replays "did better than chance but worse than a classical model" (ResFind L28).
- [derived] The mirror author's own LLM trial on RE 25 (`report/03-llm-pipeline.md` L237–249): micro-F1 0.698 across factor labels; per-factor κ Wind 0.97, Oxygen Access 0.96, Heat Rises 0.95, Veg Access 0.85, Dryness 0.82, Gravity 0.71, Smoke/Fire rises 0.67, No Idea/Blank 0.62 (and, per `report/06-jev.md` L85, Space to move 0.125, Speed 0.176, Direction 0.215). Not ISLAND research; glosses for the codes were supplied by the pipeline, not by the coder.

---


---

## 4. Design decisions, open disagreements, and requests not yet built

Two extractions are combined here: C4 (decisions made while building the engine, from specs and Slack) and D5–D6 (decisions and unbuilt requests from the researchers' meeting notes, the teacher-workshop sheet, the dashboard and logging requests). Where they describe the same decision from two sides (last run vs best run; Round 3 text), both are kept.

### C4. Design decisions and their reasons

#### C4.1 Analysis follows the last run(s), not the best run (WM-45)

- **Trigger.** Trudi's classroom complaint, ticket WM-45 "Analysis should only be for the last run". Reproduced on rule-set 23: "A perfect run *followed by* the weaker run matches Category 5, not Category 4." (`slack__2026-08-18` l.14-19). Sam had flagged the risk on 2026-05-12 ("showing a regressive behavior in later runs", `slack__2026-05-12` l.103) and after the teacher workshop wrote: "that repeating feedback will feel irrelevant/annoying/mysterious as that feedback is actually to the best category that was attained some runs ago" (`gdrive__Translating` l.577).
- **Why "take the latest category" could not work.** "every factor variable only ever accumulates, so a category built from positive conditions [...] can never switch back off once it switches on" (`slack__2026-08-18` l.8). "The window is the load-bearing part of the fix, not the ratchet." (`specs_WM-45` l.22).
- **Doug's "four things I need decided" (2026-08-18) and their resolutions** (`slack__2026-08-18` l.21-29; `specs_WM-45` l.26-33):

| # | Question | Resolution | Who |
|---|---|---|---|
| 1 | "*Confirm the score is allowed to go down.* [...] "never regress" was a deliberate choice, not a bug." | "No demotion in the record. `best` and `current` coexist, `best` keeps its ratchet and is what is logged; the feedback follows `current`" | Sam's design ("keep both category.best and category.current, and tune the first feedback to category.current", l.48) |
| 2 | "*Rulesets 24 and 34 cannot forget previous runs.*" | "Their `range_cc` covers it: 0 for 24, 2 for 45 and 47" (34 later became 1 when the sheet changed) | Sam's `range_cc` table |
| 3 | "*What should Hazbot say when there is no last run*, for example straight after a Reload." | "Keep them all. **No code change needed**" | Sam: "my gut feeling is that all the run records, even the one "wiped away" by reload, should be kept" (l.73) |
| 4 | "*Does a paused and resumed run count as one run or two?*" | "One." | Sam ("The answer for 4 would be one", l.73) |

- **Selection rule.** `category_used = current` when defined, else `best` (R6). Sam's doc said "Take the lower value of the two" (`gdrive__Translating` l.540), and Doug's first reading was `min(best, current)`; measurement overturned it: on tab 45 `current > best` in 35 of 512 three-run sequences, and `min` then tells a student "whose last two runs both used the original settings" to "run the model using the original settings" (`specs_WM-45` l.298-305). Following `current` upward "cannot over-reward": every upward move is 2 → 3 on tab 44, "coaching to coaching, never a celebration".
- **Window size (`range_cc`).** Derived from expressions by Sam's rules: per occurrence, a `WITH` occurrence scores 1 and a bare occurrence 0; "`NOT` preserves its operand; `OR` takes the max; `AND` sums; the activity value is the numeric max across its categories" (`specs_WM-45` l.95). Values: 0 for 24; 1 for 23, 25, 32, 33, 34, 35, 41; 2 for 44 and 46 (l.24). Decision B "Derive, and pin Sam's eleven values in a test", because a hardcoded table "goes stale when Sam edits the sheet: tab 34 moved from 0 to 1 purely because its expressions changed" (l.152).
- **Sub-decisions.** The unfinished newest run counts (R2a); fewer runs than the window → evaluate over what exists (R2b); all referenced factor variables are recomputed over the window (Decision A, l.193); the window is evaluated once at its end, not as a floor (R3b), because a floor "re-introduces the ratchet at two-run scale" (l.217); `matchedCategory` in logs keeps meaning `best`, with new `categoryUsed` / `categoryCurrent` fields (R9).
- **Dissent / open.** Sam accepts for "this round" only and wants history-aware feedback and a choice flow (C3). Stated consequence, expected to be Trudi's first question: "a student who reaches the top category and then does something weaker is coached on the weaker run, so they see help rather than the celebration" (l.11). The windowed denial cases on 44/46 are accepted, with the named lever "a per-category `range_cc` or feedback text that does not assert history" (l.354).

#### C4.2 Escalating repeat-click feedback: Round 2 and Round 3 (WM-46)

- **Who / when.** Trudi's ticket framing: "if Hazbot is clicked and the student has the SAME SCORE, it will give a different bit of feedback on the second and third time they click." (`specs_WM-46` l.11). Sam, 2026-08-18: "for any category no more than three feedbacks given in total, with the last one being like "please get help from teacher or friend?"" (`slack__2026-08-18` l.70). Built by Doug 2026-08-22 while neither was reachable, so "each question ships its most defensible answer" (`specs_WM-46` l.123).
- **Round 3 is the fixed "ask a person" string**, `R3-STD`, on every category of tabs 23-35 and on 46/4. It stays per-category sheet data rather than a code constant because a constant "puts the one string that tells a stuck student to ask a person behind a developer" (l.183). Exception: 41/2, 44/2, 44/3, 46/2, 46/3 carry task-specific Round 3 text that restates the task and redirects to the questions (C2); the reason for the difference is **not in mirror** (authored in Trudi's 2026-08-24/25 pass).
- **State is per category for the page session**, advanced "when the popover actually opens", not on click (R3, R3a). Rejected: reset on category change or on each new run, which "both replay a hint the student has already read and did not act on [...] B additionally makes levels 2 and 3 nearly unreachable for a student who is actually working, and contradicts Sam's per-category "in total" count" (l.169).
- **Text only.** "The levels change the popover string; the walk-through does not vary by level" (R7), "Confirmed with the product owner 2026-08-21".
- **The action token decides whether the walk-through is offered** (R4a): the tour launches only when the displayed string ends in `[Show me]`.
- **Top category.** Repeat clicks use category 100 and stop (R4b); Sam confirmed "yes" on 2026-08-22 and cleared the stray Round cells on 23/24 (`slack__2026-08-22` l.37; `slack__2026-08-21` l.42).
- **Fallback.** "Where a level is absent, fall back to the highest level that exists, and never blank." (R6). Rejected: substituting a global Round 3 where no Round 2 exists, which "invents escalation the author did not write" (l.208).
- **Accepted consequence.** "once a category has spent its three feedbacks, every later occurrence of it shows "ask your teacher". That is Sam's cap working as written." (l.171).
- **Open.** Trudi's questions 2-4 (typos, missing columns, R2 wording vs walk-through direction) were outstanding at close (l.125-134).

#### C4.3 Round 1 shown twice (WM-61)

- **Who / when.** Trudi Lord, agreed on Slack 2026-09-30; merged 2026-10-01 (`prs__wildfire-model.txt` l.41). Reason: "an adult (and so surely a student) often skims the first message, and because level 1 never came back, the next two clicks led straight to "I'm all out of ideas" about advice that was never really read." (`specs_WM-61` l.11).
- **Ladder.** Non-top categories with Round content: R1, R1 (`source: "level1Repeat"`), R2, R3; logged levels 1, 2, 3, 4, 4 (R1). 32 categories affected. Category 1 and the top category are unchanged (R2, R3).
- **Side effect that matters pedagogically.** "today a student who closes the first popover never gets the Show me walk-through for that category again. After this change the second showing offers it too" (`artifact__WM61` l.74).
- **Permanent, not switchable**: "Nothing to configure and no second mode to test. Trudi agreed" (`specs_WM-61` l.101). Success path unchanged: "the success message has no advice to miss and never reaches "all out of ideas". Trudi confirmed" (l.107).
- **Sam's input**: terminology only ("I request the word "level" be replaced by "round" in the content of that table", `slack__2026-09-30` l.11). Log consequence: "data from before and after the release can't be read with the same level numbers" (`artifact__WM61` l.153); `APP_RULES_VERSION` 8 → 9.
- **Out of scope**: "Authoring or rewording any feedback string, including making Round 2 re-offer the walk-through." (`specs_WM-61` l.76).

#### C4.4 No answer-giving

- An explicit "never give the answer" decision is **not in mirror** for the listed sources (searched the Slack threads, specs and design docs). What the authored content shows: every string directs the student to a setup action, the instructions, a hint, the questions, or a person; none states a scientific conclusion (C2 tables). Setup *targets* are stated outright where the task prescribes them ("change the vegetation to **forest** in one zone and **forest with suppression** in the other zone", 33/2), and the success message is uniformly "You’re ready to answer the questions below."
- Related explicit choices: helitack/fireline credit is "by drop *occurrence* [...] Effectiveness is intentionally not measured" (`specs_WM-28` l.201-203); tab 34's success no longer depends on seeing an intense fire (C2); rules "resolve in the student's favor" (C4.8).

#### C4.5 Category ordering and fall-through

- **Authored rule**: highest category first, stop at first success (C1.1). **Shipped**: "Multiple categories can match simultaneously. The engine picks the *highest-numbered ✓* as the matched/active category" (`slack__2026-05-12` l.77). Trudi was confused by exactly this on tab 45: "I get a check in category 2 and 3--if that happens, do you get the first feedback?" (`slack__2026-06-03c` l.49).
- **Category order is correctness-critical**: "two modules with identical expressions but different category order classify students differently" (`specs_WM-18` l.410-413).
- **No-match fall-through.** If nothing matches at the end of the window, `current` is undefined and the consumer falls back to `best` (R4), measured "unreachable across all ten positive-`range_cc` tabs" (`specs_WM-45` l.117). The earlier tab-35 hole showed the failure mode of a floor seeded from the empty state: category 1's "You haven't run the model yet" shown after a run (`TBD.md` l.99-101).
- **Guards are load-bearing.** "on this tab a leading `setAnyVar AND` guard is load-bearing, and removing it breaks something even when every category still looks reachable. Coverage and reachability are different properties" (`TBD.md` l.105-109).
- **Category 1 is not gated by the window**: Hazbot is clickable before any run and returns category 1 (`slack__2026-08-18` l.89).

#### C4.6 `WITH` semantics

- **Who / when.** Doug asked on 2026-05-05 for "a precise definition": "Does `WITH` mean that the factor variable/sim property was set before the other variable/sim property? [...] how does `WITH` bind?" (`slack__2026-05-05b` l.4-7). Sam answered in the README the same day (rules 1-5, examples a-d).
- **Disagreement.** Doug: "there needs to be explicit parentheis in each of the sheets as there doesn't seem to be a common precendence level" (l.31). Sam declined: "It could be that a full grammar or fully parenthesized expressions need to be spelled out at some point, but I kind of think that at this point we may be good." and added the PRECEDENCE section (l.34). Outcome: the greedy-`WITH` rule stands; the parser is hand-written against the README with no mechanical conformance check (`TBD.md` l.187-193).
- **Semantics that surprised the author.** On 2026-06-04 Sam found that a single paused-and-resumed run reached 47's category 5, "which is supposed to be achievable with two runs or more (they describe contradictory conditions that cannot be satisified by one run). I believe that we are in the weeds about the subtleties about sim props, sim prop expressions, and how they are or should be updated, attributed, and (potentially) cached." (`slack__2026-06-04` l.42). Cause: each `SimulationStarted` (including a resume) was a separate witness reading. Fixed by canonical runs (C4.7).
- **Not ordering, not pairing.** `WITH` clauses are existence predicates; cross-trial satisfaction (44/4) is "intended sheet semantics, accepted as-is" (`specs_WM-28` l.216).
- **Diagnostic binding.** `evaluateWith` binds "the most recent qualifying run [...] not the earliest"; this cannot change any category's truth (`specs_WM-45` l.50).

#### C4.7 Pause/resume run counting (canonical runs)

- **Decision.** "Pausing a run (via *Stop*, or via the *Fire Line* button, which also pauses) and then resuming it now counts as a single run instead of two. A fire line drawn while paused and a helitack dropped after resuming are correctly treated as part of that one run. Resets (Restart / Reload) still start a fresh run" (Doug, 2026-06-04, `slack__2026-06-04` l.9), in response to point 1 of Sam's "Validation and more thoughts" doc. Sam then rewrote the Details cells on 54/47/45 ("addressing the pause-resume issue", l.26), giving the "non-resuming SimulationStarted" definition quoted in C2 (tab 44).
- **Mechanics.** A fire line only reaches the engine on resume, because `Fireline` "reads `reading.fireLineMarkers` off the run-start snapshot, and placing a fire line pauses the run"; `canonical-runs.ts` "merges them forward into the same run" (`localhost-urls.md` l.200).
- **Known wrinkle.** "a fire line drawn while paused is not in the engine's reading until the student resumes" (`specs_WM-45` l.176); made unreachable by C4.13.

#### C4.8 Tolerances "in the student's favor"

- `DefaultVars` uses "+- 2 for magnitude, and +- 20 for angle" (sheet Details). Sam initially found the speed window "too big" (20 MPH default still "default" at 10 or 30; `slack__2026-06-03c` l.42), a scale-factor bug.
- `WindSet` (tab 34) applies **no tolerance**: Sam's ruling of 2026-08-20, "reversing an earlier decision on this branch". "Sam's principle is that each rule resolves in the student's favor: tolerance on `DefaultVars` so a near-default run still earns the default, none on `WindSet` so the smallest deliberate change still earns credit for a change." Recorded cost: "a 1 MPH nudge now promotes a tab-34 student to the success category for a change the simulation ignores. Rules semantics are Sam's call." (`specs_WM-51` l.67).

#### C4.9 Top / bottom-of-mountain spark detection (WM-15)

- **Options put to the PIs, 2026-06-02** (`slack__2026-06-02` l.10-14): A relative elevation gap; B normalize against the terrain's actual extrema ("our recommendation"); C "Hand-draw the ridge line and valley line for each terrain map."
- **First decision.** Sam: "Option B sounds like a good choice. For the tolerance, 25 % sounds like a good generous choice. Something greater than 10 % but much less than 50 % [...] I also believe that the flat terrain should never count." (l.45). Trudi: "we shouldn't be too persnickety about absolute top and bottom and give them some leeway." (l.66).
- **Reversal within days.** Sam, 2026-06-03: "The detection of top ('ridge') and bottom ('valley') seems to require some refinement/change. I think it is not a simple issue." (`slack__2026-06-03b` l.7). Doug replaced the global check with a localized **multi-scale Topographic Position Index**: concentric bands `[3, 8, 15]` cells, `TPI = spark elevation − average elevation of that ring`, mean across bands, top/bottom if the mean clears `tpiMarginFraction × heightmapMaxElevation` (0.02 ≈ 400 ft) (`slack__2026-06-05` l.16-22, l.59-60; `specs_WM-15` l.322-345).
- **Stated pedagogical ground truth**: "a point's elevation rank within a *local* (fire-relevant, ~5–10k ft) window — matching the pedagogy (a spark at the *base of a slope* climbs faster than it spreads on flat ground), not whole-mountain height." (`slack__2026-06-05` l.47).
- **Tuning evidence**: margin 0.05 detected "only ~30% of base-of-slope sparks", 0.025 ~91%, shipped 0.02 "~97% of obvious bases, ~99% of crests, and still <1% chance two mid-slope sparks falsely pass"; "~84% of mid-slope sparks correctly read "neither"" (l.50). Rejected: cell-weighting, and a strict "every ring must agree" rule (breaks on small mountains).
- **Other choices**: fail closed on flat terrain, missing data and edge cells; distinct-zone check delegated to `OneSparkPerZone` (`specs_WM-15` l.200-204); parameters URL-tunable (`?tpiBands`, `?tpiMarginFraction`) and logged per spark so old logs can be re-scored.
- **Open**: tuning against real student data; no misclassification telemetry.

#### C4.10 Helitack run-window detection (WM-28)

- **Decision.** A `Helitack` event counts only if it occurs "after a `SimulationStarted` and before that run's terminating event" (any of `SimulationStopped`, `SimulationRestarted`, `SimulationReloaded`, `TopBarReloadButtonClicked`, `SimulationEnded`); out-of-run helitacks are excluded (`specs_WM-28` l.28-40). Authority: the sheet's Details ("after a simulation started but before it ended").
- **Why it needed its own story**: `handleFireLine` stops the sim (forcing a new `SimulationStarted` snapshot) while "`handleHelitack` does *not* stop the sim" (`specs_WM-18` l.155-162).
- **Any drop counts**: "Effectiveness is intentionally not measured." (`specs_WM-28` l.201-203).
- **Cross-trial success on 44/4 accepted**; "the tension is flagged upstream for the workbook author and not resolved here" (l.216-218). Validated by Sam and Trudi 2026-06-03/04 ("54 and 47 are working as expected!", `slack__2026-06-03c` l.46).

#### C4.11 Presets locking terrain (WM-4)

- **Decision.** Add `mountainTwoZoneFixedTerrain` (page 25) and `defaultTwoZoneFixedTerrain` (page 42) "per the SIMINIT sheet"; the only two SIMINIT rows flagged "YES" under "Revised or new SIM?" (`specs_WM-4` l.17-21). Confirmed by Sam and Trudi 2026-05-21 (`slack__2026-05-21` l.17, l.43).
- **Reason (data integrity)**: "the Hazbot rule-sets track `setVegetation` and `setDroughtLevel` but have no `setTerrainType` factor variable, so an unlocked selector would let a student change terrain type undetected, corrupting the behavior classification." (`specs_WM-4` l.32-35).
- **Mechanism**: setting `elevation` to the heightmap the preset would auto-derive hides the terrain-type selector with identical terrain. Wind, sparks and tool availability stay LARA URL params, editable by authors ("that spark location is set in the activity url and not the preset", `slack__2026-05-21` l.23).
- **Contrast**: tabs 33 and 35 keep terrain editable (`mountainTwoZone`), and tab 35 gained a category (35/3) to catch terrain changes instead.

#### C4.12 Question gating / unlock (WM-66)

- **Rule, set by the PI**: "the student ran the model and clicked Hazbot at least once" (`specs_WM-66` l.11). Precisely: "the first time in a page visit that the student clicks Hazbot Analysis after starting a run in the same visit" (R3).
- **Same visit only**, because otherwise a click before any run would unlock the questions "while Hazbot tells the student to run the model first" (l.96).
- **One-way and remembered**: saved as `questionsUnlocked: true`; restored unlock on later visits with no banner; "Nothing in Wildfire clears the unlock" (R5-R7).
- **No Hazbot, no gate**: without a loaded rule-set Wildfire declares nothing, "so a gate that cannot unlock locks nothing" (l.66).
- **What the gate does not require**: any particular category, level or success. "Other unlock rules ("two sparks", "two runs", "received feedback at a given level")" are out of scope (l.51). The success text "You’re ready to answer the questions below" is therefore advisory; the questions unlock on the first post-run Hazbot click regardless of category.

#### C4.13 Hazbot disabled while a run is in progress (WM-31)

- **Final policy** (Trudi, Slack 2026-08-25, after reviewing the branch build): "Hazbot waits for the whole run. A paused model still counts as running, so the button is unavailable from Start until the fire stops burning, pauses for a Fire Line included. Once the fire is out it can be clicked as many times as the student likes, and it is available before the first run as it always was." (`specs_WM-31` l.11). Predicate: `simulationStarted && !simulationEnded` (R27). No click cap (R28).
- **Reversal.** The ticket and Trudi's 2026-08-18 message read as enabled-while-paused ("Hazbot can be clicked any time the model is not running (or paused)", `slack__2026-08-18` l.89); the branch shipped that, and she reversed it on seeing it (`specs_WM-31` l.106-112). "The cost accepted with it is that a paused model looks stopped, down to the Start button reading "Start", while Hazbot is dim."
- **Why it matters to analysis**: "the last run" is only unambiguous if analysis cannot be requested mid-run (`slack__2026-08-18` l.31). Sam's design had proposed the same ("not during the simulation but only after the simulation run has finished").
- **Presentation**: 35% opacity, blink paused with eyes open so the robot "reads as asleep rather than idle"; an open coach mark is torn down at run start and "does not return by itself" (R29-R36), logged as `HazbotCoachMarkHiddenByRun`.
- **Side effects**: WM-45's "unfinished run counts" becomes unreachable from the button (l.52); six tours end by telling the student to press Start, so the teardown fires on their success path (l.60); a pre-existing bug where a fire line over burning cells produced a run that never ended had to be fixed, because "a run that never ends is now a Hazbot that never comes back" (l.50).

#### C4.14 Skip already-satisfied walk-through steps (WM-32)

- **Problem.** Every tour opens with "First, **Restart** your model" or "First, click **Clear All**", and both controls disable themselves once used; a re-opened tour rebuilt from step 1 left the student "on a coach mark anchored to a dead button with no way forward" (`specs_WM-32` l.9).
- **Decision.** "When a tour is opened, leading steps whose anchor is already un-clickable are dropped, and the tour is driven from the first step the student has not satisfied." "Satisfied" is read from model state, not the rendered `disabled` attribute, so a control that is "merely *suppressed*" does not count as done. "The skip is a satisfied-step skip, not a progress tracker" (l.17-20). The terminal step is never dropped; a gated step whose anchor is dead shows a **Continue** button.
- **Authoring rule it imposes**: "any step after the first can become a tour's opener, so no step may open with a connective pointing back at one the student never saw" (l.48; `update-workflow.md` l.199-203).
- **Related decisions**: a reopened tour gives no textual acknowledgment of the skip ("Silence [...] the grayed control carries the signal", l.128-129); 44/3 and 46/3 ring Start instead of Fireline, "Decided by Trudi" (l.44); step numbering is against the driven array ("Step 1 of 2").
- **Open content items for Trudi**: listed in C3 (unfollowable terminal instructions).

#### C4.15 Repeat-click ladder reset rules

- **Resets**: Clear All (the bottom-bar control, renamed from Reload by WM-47) clears every category's level; a browser/top-bar reload clears it by ending the page session; `window.test.resetHazbotFeedbackLevels()` for testing (`specs_WM-46` l.42, l.63; `specs_WM-61` l.55).
- **Does not reset**: Restart ("deliberately **not** a reset"), a new run, or leaving and returning to a category ("a category returned to resumes where it left off") (`specs_WM-46` l.39-42).
- **Reason for the Clear All reset**: without it "a student could press Reload, walk back through Terrain Setup, place fresh sparks, run, click Hazbot, and be told "I'm all out of ideas!" as the first thing they see after a full restart, with no way for a teacher to explain or clear it." (l.320-322).
- **Accepted tension with Sam's cap**: "a determined student can exceed three per category, at the price of redoing the whole activity." (l.322).
- **Not reset by Clear All**: the engine's run history (so `best`, and `current` until a new run, persist) and the question unlock (C4.12).

#### C4.16 Pipeline and governance decisions that shape what a table can express

- **The sheet is the source of truth and is never patched locally.** Typos and content are fixed at source; "editing our copy would trade the byte-for-byte re-extraction invariant for a silent divergence" (`specs_WM-46` l.139).
- **Extraction is mechanical; meaning is hand-written.** New factor variables or sim props "need new code" (Doug, `slack__2026-05-12` l.112); stubs evaluate false and can both hide and over-match categories (`specs_WM-18` l.113-124).
- **`APP_RULES_VERSION` marks every change in which string a given session history is shown** (sheet semantics, evaluation semantics, selection semantics): 1→2 (WM-18), 4→5 (WM-51), 5→6 (WM-45), 6→7 (WM-46), 7→8 (WM-54), 8→9 (WM-61) (`update-workflow.md` l.213-218; specs as cited). Analysts must segment on it.
- **Renumbering is a join-key break**: sessions logged before `appRulesVersion` 8 carry rule-set ids 42/45/47 for the pages now numbered 41/44/46 (`slack__2026-08-25` l.10).
- **A stale `?hazbotRules` fails silent**: "a page that looks fine and has quietly lost its coaching, and nothing in this repo can detect it" (`specs_WM-54` l.74).

---

### D5. Design decisions, reasons, and open disagreements

Chronological. "Decision" = something a named person stated as settled; "Proposal" = written but not shown as adopted; "Open" = unresolved in the mirror.

**2025-12-03 — Log data are usable; scroll events parked.** Sam Gweon presents the first look: the new AP logs are "cleaner than before"; scroll events are "trivial" for now but "may be useful for estimating student attention" (FirstLook L3–9). *Status: decision (analysis scope).*

**2025-12-09/10 — Variables reviewed "from the uncertainty guiding perspective".** Hee-Sun Lee circulates the variables tab and plans "new variables to extract, image variables, and potential analysis of scroll up and down log events to aid uncertainty identification" (slack 2025-12-09 L4; 2025-12-10 L4). *Status: plan; scroll analysis never done (D1.10).*

**≈ 2025-12-22 — Three-step approach to feedback (DevList V1.0).**
- "we have stories for the first two steps in a **3 level approach to feedback**. **Step 1 relies entirely on simulation clicks. Step 2 relies on a combination of m/c answers and simulation clicks.**" (DevList L3). Step 3 is not described in the document (by the figures it is feedback on evidence images / argument text — fig2026 L5–9, L30–37).
- Epic 1 goal: "To move students from **not interacting** with the simulation **to exploring the simulation** and variables pertinent to the specific task" (DevList L11). Epic 2 goal: "To move students from **interacting** with the simulation **to setting up experiments that show the phenomena in question**" (DevList L44).
- Stories: Hazbot graphics ("A futuristic robot that will talk to kids"); an "**exploration meter**" — "a non-intrusive meter that fills in as you do the 'right things'"; "Add ability to '**grey out**' the questions until the simulation is run at least once"; an "**I'm Ready Hazbot**" button that "either unlocked the questions for them or send them back to the simulation"; "A visual representation of student exploration of the model (parameter space)"; bouncing arrows to the setup wizard, graph, zone settings and specific wizard parts; "Add ability to automatically open the wizard"; "Add an 'End simulation' event" (DevList L13–41).
- Exploration-meter scale: NOT AT ALL = 0; JUST ADDED SPARKS = 1; CHANGED ANYTHING = 2; CHANGED VARIABLE IN QUESTION = 3; RAN MULTIPLE VARIATIONS OF VARIABLE = 4 (DevList L25–32).
- Step 2: the m/c "check answer" button also inspects simulation events and "should direct student back to the simulation"; if no comparison of multiple states of the target parameter was ever run: "Humm, it looks like you may not have seen how X … works in the simulation. Go back and run an experiment that <compares the lowest and highest level of drought/…>. I'll open the set up wizard for you!" (DevList L46–50).
- "**A last resort**: 'Help me, Hazbot!' button where Hazbot sets up the model in some ideal way and the student places sparks … and runs the model" (DevList L51–52).
- Three exemplar tasks: Drought 2.3 (setup / controlling variables / opening the wizard / comparing most vs least drought); Slope 2.5 (spark placement, wind, extracting information from the graph); Helitack/Fireline 4.5 (tool use during the run, location relative to town and fire source, time, wind) (DevList L54–73).
- *Status of each element:* gating — built (Jira WM-66 "unlock disabled questions from the wildfire model" exists in the mirror's repo-docs; the Oct 2026 dashboard doc speaks of "questions that are 'unlocked' by Hazbot analysis", ResDash L112). Bouncing arrows — became the coach-mark "Show me" tutorials. `SimulationEnded` — built Mar 2026. **Exploration meter — never mentioned again in any source assigned to this fragment after Dec 2025; no explicit decision to drop it is recorded.** Its 0–4 scale survives as the per-task category ladder. **Parameter-space visual — not built** (D6.8). **"Help me, Hazbot!" auto-setup and Step 2 (m/c + sim combined) — not built.**

**Figures (fig2026; text of slides only).** Fig. 1: inputs "Simulation use log / Evidence image / Argument text" → "Learning analytics or AI-enabled diagnosis" → "Real-time, adaptive, customized feedback"; components "Inquiry model", "Student model", "Scaffolding model", "Hazbot User Interface Design", "Logging", "Rule set + Analysis core engine + Overlay library" (L1–23). Fig. 2: feedback types "Simulation feedback" (overall task time/frequency; variable coverage and control; inquiry-specific strategies), "Evidence feedback", "Argument feedback" (L25–38). A later flow has two decision points — "**Need feedback?**" (optional) and "**Done with sim and move on?**" tagged "**Mandatory feedback**" — and labels "Hazbot v1 development" / "Hazbot v2 extension" (L50–65). Another shows "**Check my work**" → log checks "2+ sim runs?", "Variables changed?", "Variables Controlled?" → feedback "Hazbot nudging run more!", "Pointing at setup wizard (e.g. bouncy arrows)", "Parameter space coverage visual", each with a "User ignores" exit (L74–97). Which boxes belong to v1 vs v2 cannot be recovered from the text extraction.

**"Check my work" → "Hazbot Analysis".** In these sources the button is "Check my work" in Dec 2025 – spring 2026 figures (fig2026 L30, L78) and "**Hazbot Analysis**" by August 2026 ("Click **Hazbot Analysis**", Translating L776). **The reason for the rename is not in the sources assigned to this fragment** (see Jira WM-6 "add Hazbot analysis button" in the other fragment's material).

**No answer-giving.** No source in this fragment states this as a rule in those words. What is observable: every authored message directs an action ("Try changing the drought level to match the photos and run the model again", Translating L54) and the third-level message is "I'm all out of ideas! Please ask your teacher or a classmate for help!" (Translating L817). The one proposal that *would* have given the setup — the "Help me, Hazbot!" last resort (DevList L51–52) — was not built.

**Gamification / accessories; read-aloud; "feedback takes time".** Not discussed in any source assigned to this fragment. Gamification ("Giving Hazbots accessories over time") is in `gdrive__Wildfire_tasks_Hazbot_.txt` L33–34, L291–293 (other fragment). "Read aloud" appears here only as a log-event type (FirstLook L5). The nearest thing to "feedback takes time" is the teacher-workshop row "Sim speed control": "Sometimes it takes days (within the sim, not human days) for the sim to finish and Hazbot cannot give feedback until the fire burns out"; HSL: "some fires do not burn out for days, and kids will lose focus and energy waiting until the end" (CurrFixes row 5).

**2026-02-03 — Student model fixed at three layers; move to feedback design.** "The student model is now presented in a consistent format including layer 1 (overall task and inquiry navigation statistics), layer 2 (parameter space coverage), and layer 3 (inquiry-specific strategy usage). Sam has done wildfire tasks 23, 24, 25, 32, and 33 … The ISLAND team is moving to the feedback design stage" (Hee-Sun Lee, slack 2026-02-03 L4). *Decision.*

**2026-03-19 — ISLAND dev meeting (Sam, Scott, Doug, Trudi, Leslie).**
- Agenda bullets: "Library that can be reused on other sims." and "Reverse decision tree" (Translating L7–8).
- Precedent: the `model-feedback` repo — "factors were calculated based on detectors that consume the log data and then the factors were fed into the pre-determined decision tree algorithm"; before it, "Sam analyzed log data in his python framework to produce factors and ran decision tree algorithms on the factors" (Translating L14–18).
- Framing: the feedback computation "tend[s] to be simpler than the full feature computation done in jupyter notebook (since we are utilizing only the final outcomes of the log data analysis to build the feedback module)" (Translating L61).
- Scott Cytacki's interest: "how are we going encode the logic Hazbot uses to the monitor the log events and then trigger advice or hints" (slack 2026-03-19 L14).
- *Decision (implicit):* build a rule engine driven by a hand-authored table, not a learned model.

**2026-03 (≈ 03-13 → 03-25) — Logging requests and where developers deviated.** Requested by Sam (LogReq L5–35): `SimulationEnded` with `reason` and `outcome`; all essential parameters on `SimulationStarted`; visibility and mouse-over events for the simulation; log the graph's "Show All" button; firelines, town locations and wind on start; outcome summary (slopes of area curves, area burned per zone, towns burned/saved); elevation on `FireLineUpdated`.
- **Disagreement 1 — is a pause an end?** Request: `SimulationEnded` should also fire on `SimulationStopped` and `FireLineButtonClicked` (LogReq L8). Built: it does not — "it's a pause, not a terminal event … Instead, SimulationStopped now carries its own outcome data so researchers have data even if the student closes the browser after pausing" (LogReq L145–148). Sam accepted: "There is now a clearly distinguished set of two events" (LogReq L230–231). This is the origin of the later "what counts as a run" rule.
- **Disagreement 2 — mouse tracking.** Request: mouse-over and non-button clicks. Built: `SimulationMouseEnter/Leave` with position and `SimulationClicked`; "Continuous mouse movement not logged (too noisy)" (LogReq L150–152, L164–166).
- **Deferred:** scroll-in/out for the simulation — "handled at the host (Activity Player) level" (LogReq L161–162) → became AP-140 seven months later.
- **Renamed:** "Show All" → `GraphDataRangeToggled {showAll}` (LogReq L155–156).
- **Built beyond the request:** per-zone area burned (% and acres), piecewise burn rates per zone, town outcomes, duration, max burn rate and its time; spark zone index; wind scale factor; the `?logMonitor=true` sidebar (LogReq L126–136, L89).
- Sam's residual concerns (LogReq L235–241): `FireLineAdded` stops the sim but does not co-trigger `SimulationStopped` — "I think it should"; log volume ("What would be some unforeseen consequences of the 'heavy' log data?") — proposal to send `burnRates` as a plain array; wants the log monitor inside an AP page; wants to know why scroll events don't fire for the simulation. *Status of these three: not shown resolved in these sources* (the log monitor in AP is confirmed available by 2026-09-24: `&logMonitor=true` on the AP URL, slack 2026-09-24 L18).
- General stance (LogEvents L48): "There is an inherent tension in logging. Are we logging too much? Are we logging too little? … Did we reach a point of diminishing returns? … I am advocating for incremental improvement."

**2026-04-09/10 — Researcher vs project-lead disagreement on a trigger spreadsheet.** Trudi Lord: "what we talked to Doug and Scott about was you creating a spreadsheet with the specific log events that trigger specific feedback for each task." Sam Gweon: "we can discuss today why doing such a spreadsheet may be **premature** at this point. Besides, the feedback texts and the student actions that cause them are already there in the SITUATION FEEDBACK tables" and "the detailed log event logic … is my main concern" (slack 2026-04-09 L41–45). Hee-Sun Lee separates two artifacts: "a feedback table that Trudi and I developed and what Sam was going to do is to mention trigger events in terms of logs" (L17). Schedule: Hazbot MVP development ~May 5 – June 15 "that you need for your summer PD" (L7). *Resolution:* by "April/May of 2026" the *Wildfire Hazbot Feedback Tables* sheet "has been playing THE central role … It is downloaded and read verbatim for key information by the modules that imbue the activity page with feedback intelligence" (Translating L63–65) — i.e. the spreadsheet did get made, as an executable rule source with a pseudo-language rather than a list of raw log events.

**2026-05-12 — Engine semantics as first built (Doug Martin).** Rulesets 23/24/25 validated (5/5, 5/5, 5/6); 32–35 blocked on empty "Details" (defaults) column; 34 needs `sawIntenseFire`; 43/45/47/54 were placeholders (Translating L67–69, L93–97). Semantics:
- "Multiple categories can match simultaneously. The engine picks the **highest-numbered ✓**" (Translating L165).
- "Factor variables track **user history across runs**; they don't reset on Restart" (L181); sim-props are per-run facts evaluated at the most recent run start (L187).
- `OneSparkPerZone` requires `sparks.length === zones.length`; `TwoSparks` requires exactly 2; `GraphOpen` is sticky per run (L103–107).
- "within a single session the matched category only moves upward" (L225).

**2026-06-03 — "Top and bottom of the mountain" is ambiguous.** Built rule: "compare the position against the full topography and use the top and bottom 25 % of the elevation range" (Doug, Translating L264). Trudi: "top and bottom of mountain is still ambiguous. In zone 2, the spark is at the 'bottom' of a mountain. I'd be :rage: if Hazbot told me it wasn't" (L259). Sam needed four tries to satisfy the detector although the burn rates already differed visibly — "the experiment was successful going by that result … (I feel like I hacked the system.)" (L268–277). Sam: "the condition for 'top and bottom' seems hard to trigger and could be frustrating to students. The reason may be that the criterion is global, not local"; proposes a "local grid probe" (± ~5 % rectangle, sum of relative elevations) and a debug overlay colouring all top/bottom points (L284–290). Doug: "I encourage you to play with it an[d] come up with the rules." *Status in this fragment's sources: open* (a later TPI-based detector with a `tpiDebug=true` overlay is in slack 2026-06-05, outside this fragment's list). Classroom echo: this category drew the most Hazbot and Show-me clicks of any on Task 25 (D3.10). *Lesson:* the detector was stricter than the pedagogical goal — a setup that produced the intended contrast was still refused.

**2026-06-03 — What counts as a "run".** Sam's definition (Translating L351–361), adopted:
- "A simulation is ended by (1) a SimulationEnded event or (2) a non-resumed SimulationStopped event."
- A resumed `SimulationStopped` is "a mere pause event so that the original simulation run can be viewed as continuing".
- Resetting events: `SimulationEnded`, `SimulationRestarted`, `SimulationReloaded`, `TopBarReloadButtonClicked`, `change_activity_page`.
- Zone parameters, sparks and wind stay fixed across a resume; fireline/helitack data may change and must update the run's props.
- Four `SimulationStarted` events from three quick pause/resume pairs = "one simulation run, not four".
- Doug's fix (WM-28 follow-up): "a paused-and-resumed run is treated as a single run **everywhere** — the run count and the category matching agree"; regression tests added; "476 tests" green (L450–471).
- Confirmed again 2026-08-18 ("The answer for 4 would be one", L722) and used by the dashboard ("A pause and resume counts as one run").
- Contrast: the legacy notebook counts one run per `SimulationStarted` (nb L382), so legacy `r_n` over-counts on fireline pages.

**2026-06-03 — Validation and more thoughts (Sam).** Besides the run definition: (2) "Activity 54 seems to have a '**logical black hole**' in that if I just run the simulation with two sparks without controlling anything, then I stay at category 1 (which says that I did not run the simulation, which is not correct)"; (3) "DefaultVars sim prop uses a too generous tolerance for the wind speed (± 10)" — changing 20 → 10 or 30 still counted as default, probably the wind scale factor not being applied (Translating L342, L363–364). Similar holes were later closed on 3.5 (a student "was shown 'You haven't run the model yet' right after running it") and 4.2 (complying with the feedback left the student on the same message) (L746–748). *Lesson:* every rule-set needs a totality check — each reachable state must match a category whose text is true of it.

**2026-06 — Evaluation model written down ("Sim Props and Sim Prop Expressions").** Sam (Translating L366–444), confirmed point-by-point by Doug (L455–461):
- A per-run props table (`CurrentSimProps`) re-initialised on a non-resuming start and updated during the run; a cache of prop-expression truth values updated **only when a run finishes**.
- "Likewise, any true value in PropExprsCache must *not* be touched on update. Only false values can be updated to true … (Overall, our engine is a '**best-behavior**' detector or a '**positive-first**' detector.)"
- Categories "evaluated from the highest to the lowest, stopping immediately when the category evaluates to true".
- A prop expression is true if any completed run satisfied it OR the current run satisfies it now.
- Future: multi-run factor variables; alternative = keep an array of per-run prop snapshots — "effectively what the engine does" (Doug).

**2026-06-23 → 25 — Teacher workshop.** "The general consensus was that the **coachmark will help a lot with students, especially those with low initial performance level**" (Translating L477). Problems attributed to the feedback mechanism:
- **Repeated / stale feedback** (the "big issue"): on Task 25, run with two sparks both at the top → Hazbot says to put one at the bottom and one at the top; then run with one top and one bottom *in the same zone* → "The same feedback comes up. Bad user experience!" Cause: "The current feedback table captures the best behavior of a user. If the behavior regresses, then the best behavior happened in a previous run, not the current run" (L483–489).
- "Coachmark can point to a disabled button ('Restart'), preventing user action from progressing further" (L495).
- A teacher asked that the two zones in the Task 25 feedback image be clearly differentiated (colours or a dashed line) (L496).
- Sam's diagnosis: "the 'feedback table' that we have constructed thus far is greatly lacking in terms of giving feedback. However, it is an excellent table as a 'log data analysis' table, or a '**category logic**' table. I believe that, due to the peculiar history of our development, these two tables have been confused" (L491); it "must be understood as a **category assignment logic table**, which also happens to list the *first-time* feedback" (L508).
- Sam's requirements for the missing layer: "the feedback logic should depend on **individual factors and factor prop expressions, rather than on the category (too coarse)**. In addition, some '**randomization**' that will prevent feedback from repeating itself … would be helpful" (L491). *Status: not adopted — the shipped levels 2/3 are keyed to the category, and wording is fixed.*

**July 2026 — "Feedback logic, redux" (Sam's proposal).**
- "Multi-turn user history" = (1) how behaviour progresses or regresses across runs, (2) how often the student asks, (3) what feedback they got and which coach-mark tutorial they completed (Translating L569–575). The table "does work well if user behavior gradually progresses and if the user requests feedback only occasionally"; it fails when behaviour goes up and down and the student asks after each run — the repeated message "will feel irrelevant/annoying/mysterious" (L577).
- Data structure: `run_history = [run_record]`; `run_record = {category: {best, current?}, hazbot_interaction?}`; `hazbot_interaction = {triggered_by?, category_used, feedback_text, user_choice?, coachmark_tutorial?: {num_steps, steps_completed}}` (L583–604).
- Algorithm on a Hazbot click (L536–547):
  1. `category.current` undefined → use `best`.
  2. At maximum: if current = best, give the table feedback and "Disable the Hazbot (let it sleep?)"; if current < best, **offer a choice**: "Your simulation runs look super and make me think that you are ready to answer questions below, but the last run … indicates some room for improvement if taken in isolation. I wonder if you want some help with them or just go ahead to answer the questions below?"
  3. `category_used = min(best, current)`.
  4. First time for that category → table text + coach-mark.
  5. Second time → "a slightly different feedback text (… prepared table …? Using LLM?)" and re-offer the tutorial "with the level of insistence that reflects whether the user did/completed it previously".
  6. More than once already for that category → "comprehensive diagnosis and serious help".
  7. More than four Hazbot feedbacks in total → the same.
- "Comprehensive diagnosis and serious help" (L549–559): if best is one below maximum, coach on *best* even if current is lower; otherwise choose among "Suggest taking a break or chatting up or checking in with a buddy? / Offer to start over from a clean slate? / Ask the user to consult with the teacher? / Any LLM generated feedback?".
- "When *can* the user click the Hazbot button?" (L561–563): proposes (1) only after a run has finished and (2) "only a limited number of clicks (one?) after the simulation run".
- `range_cc` (L626–684): the number of most-recent runs `category.current` is computed over; 0 = all runs. Defaults: factor variables without prop expressions → 0; with prop expressions → their `range` (default 1); NOT preserves, OR takes the max, **AND sums**; page value = max over categories. Hand-computed table: Tasks 23, 25, 32, 33, 34, 35, 42, 54 → 1; **24 → 0** ("Ran the simulation two or more times with different wind speeds or directions"); **45, 47 → 2** (compare a run without mitigation to one with).
- "category.current … seems to be more important to consider than category.best for the purpose of giving feedback" (L626).

**2026-08-18 — WM-45 "Analysis should only be for the last run": four decisions.**
- Doug's finding: "Option A: stop taking the highest category and just take the latest one … **does not work**" because "the factor variables are cumulative … a category built from positive conditions … can never switch back off once it switches on." Option B (analyse only the last run) fixes the bug but makes the top categories of 24 and 34 unreachable (Translating L690–692).
- Decision 1 — may the level go down? Doug: "'**never regress' was a deliberate choice, not a bug**" (L708). Sam: "keep both category.best and category.current, and tune the first feedback to category.current" (slack 2026-08-18 L48). Doug: this "is a better answer than the yes/no I put to Trudi, because the score does not simply go down, the two numbers coexist and the feedback logic decides what to do with the gap" (slack 2026-08-18 L53). *Decision: both kept; `used = min(best, current)`; `best` keeps its ratchet and "is still what gets logged"* (Translating L758).
- Decision 2 — cross-run rule-sets: resolved generally by `range_cc` instead of a hard-coded exemption; Doug had missed 45 and 47 "because the two-run dependency there lives in the *category logic* rather than in any variable" (slack 2026-08-18 L57–63).
- Decision 3 — no last run after Reload: Sam's "gut feeling is that all the run records, even the one 'wiped away' by reload, should be kept" (Translating L722); already true — the in-app Reload only closes the open run window (slack 2026-08-18 L76). **Caveat:** "A browser page reload destroys the in-memory engine and takes the run records with it … for now the multi-turn history is **per-visit rather than per-student**"; persistence through the LARA API "was moved out of the current sprint" (slack 2026-08-18 L78).
- Decision 4 — pause/resume = one run.
- Dependency: Hazbot is disabled while the model is running (Trudi's decision on WM-31) (Translating L716).
- **Emerging consensus on escalation (Sam):** "for any category **no more than three feedbacks given in total, with the last one being like 'please get help from teacher or friend?'** … we must be open to what exactly will be the 2nd and the 3rd feedbacks will be like, although we are putting in the zero-th order approximations in the table for now" (slack 2026-08-18 L70).
- **Open:** the click limit per run. "The click limit is undecided, and it interacts with the level 2 and 3 feedback, since if a student only gets one click per run then the second and third time they see a category is necessarily on later runs" (slack 2026-08-18 L67).

**2026-08-20 — Re-extract of revised tables.** 2.3 accepts a wider set of correct setups (Plains as well as Foothills, Shrub as well as Grass, either zone order) — "The code had still been enforcing the old narrower version" (Translating L742). **3.4's success condition was deliberately loosened**: from "drought and wind changed and all four vegetations tried across the whole session" to "a single run with vegetation changed and either wind or drought changed. In practice almost any deliberate first run now lands on the success message. That is what the sheet asks for … but it is a real change in how the activity feels" (L744). (Classroom data before the change: 0 of 7 reached the top of Task 34 — D3.10.)

**2026-08-21 — WM-45 built.** Hazbot "now coaches on the last run, not the best one". Sidebar shows best / current / used. Example on Task 23: perfect run, then Reload and a default run with one spark → before: "Great job! You're ready to answer the questions below"; after: "Looks like you haven't changed the Setup yet" (best 5, current 2, used 2) (Translating L756–778). The window is "derived from the rule expressions themselves … and it reproduces all eleven of the values Sam hand-computed" (L760). **Accepted consequence:** on 45/47 "a student who finishes the investigation and then does two more plain runs is coached to do the thing they already did … It is the design behaving as specified rather than a bug" (L780). **Explicitly not built:** "the choice-at-maximum flow …, the level 2 and 3 feedback progression (that is WM-46 …), and the incremental run_record structure" (L782).

**2026-08-22 — WM-46 levels 2 and 3.** "Hazbot now escalates instead of repeating itself. The first click on a result shows the feedback it shows today, a second click on the **same** result shows the 'Notes for Round 2' text …, and a third shows 'Notes for Round 3'. Anything after that repeats the last one. **Levels are tracked per category**, so leaving a category and coming back picks up where you left off"; levels "reset on a page reload and on Clear All (not on Restart)" (Translating L809–813). Example ladder on Task 23: "Looks like you haven't changed the Setup yet" → "Go up and look at the instructions under Drought Investigation again" → "I'm all out of ideas! Please ask your teacher or a classmate for help!" (L817). After success, a repeat click serves the category-100 row "Great job on this investigation! Keep working through the activity!" (L825). Open content questions put to Trudi and Sam (L825–835):
- Is category 100 the right source for a repeat click after success? (to Sam)
- Tabs 23 and 24 have Round 2/3 text on the success row — intended, or a drag-fill?
- Tabs 42, 45, 47, 54 had no Round 2/3 columns at all.
- "Level 2 currently re-offers the same coach-mark walk-through that level 1 offered, with the same button, so '**more insistent**' is not expressed anywhere yet."
- "**12 of the 28 Round 2 cells read 'Go down and look at the questions you need to answer.', 10 of them on categories whose walk-through points up at the model controls**, so the words send the student down the page while the coach marks point up."
- *Answers are not in these sources*, except that by 08-25 levels 2 and 3 are live on six Act 4 categories.

**2026-08-25 — Renumbering and removals.** "**Act 5.5 has no Hazbot any more** … This is the curriculum decision" (the reason is not given); tabs renumbered 42 → 41, 45 → 44, 47 → 46, "and 54 is gone"; LARA pages need re-authoring with the new `hazbotRules=` values; levels 2/3 live on 41/2, 44/2, 44/3, 46/2, 46/3, 46/4; "Reload" button copy becomes "Clear All"; tab 41 category 2 expression changed to `ranSimulation WITH NOT DefaultVars` — "behaviorally identical for that rule-set" (Translating L856–868). *Consequence for anyone reading older data:* "For classes from before August 20, a few levels on some tasks meant something different at the time" (slack 2026-10-19 L136).

**2026-09-24 → 10-06 — Visibility logging (AP-140).** Sam notices CLUE's `TILE_VISIBILITY_CHANGE` and asks for the AP equivalent (slack 2026-09-24 L4–6). Hee-Sun Lee gives the research reason: "One of the ISLAND project's research questions involves analyzing **the actions students take before and after receiving Hazbot feedback**, so it would be ideal to have this logging implemented before the November release of the Hazbot-integrated Wildfire Module" (L30). WM-65 (wildfire-only) was replaced by AP-140 (Activity Player-wide), mirroring CLUE "as Scott asked, so analyses can be reused across products" (AP140 L263–265). Six decisions, all confirmed by Sam ("YES to all six", slack 2026-10-02 L18–21):
1. keep the question widgets' old scroll events for now;
2. record tab switches (`pageHidden`) so time away is not counted as viewing;
3. do **not** track which item is being typed in / clicked — "This story is for 'passive interaction' only" (Trudi had wanted Sam's input on this one);
4. pop-up panels do not reduce visibility;
5. include each item's title;
6. record teachers and teacher-edition too.
Merged by 2026-10-06; Sam wonders about the upper-case event name; Doug: "so that it stands out" (LogReq L288–326).

**2026-09-25 — Scott Cytacki's CLUE study shared as a parallel to Hazbot** (D3.11). Design positions carried in it: ask-for-help beats decide-when-to-interrupt; strategy detectors yes, affect detectors no; tinkering is "a description, not a grade"; leave ambiguous behaviour unlabelled; no AI at runtime.

**2026-10-09 — Cluster analysis request.** Leslie Bondaryk: "I would be very curious to see the clickstream data for the geo-sims done as a cluster analysis … 'students' as the rows and 'events' as the columns … with a summative grouping showing the success of acquiring to the information. I never see us do these kinds of visual analysis" (slack 2026-10-09 L4, L14). Sam: "I promise to think about this" (L17). *Open.*

**2026-10-14 → 20 — Researcher Dashboard scope: researcher vs developer.**
- Hee-Sun Lee: "*Who is the dashboard intended to serve—qualitative researchers, quantitative researchers, or both? Is it intended for post hoc analysis or real-time monitoring or real-time data collection as mentioned in the Baker paper?*" Missing: user-defined variables, data export, access to underlying data. "Researchers are interested in conducting their own analyses, not simply viewing summaries based on predefined variables or rules" (slack 2026-10-14 L5–17).
- Doug Martin: "The dashboard is built for a real-time overview while a class is working … It isn't meant to replace the post hoc research process"; user-defined analysis = a Python package via `cc-data`; export and visualisation = `cc-data` on the command line, "combined with an agent like Claude Code"; "its results are text and tables" (L22–28).
- Limit: "runs an analysis on one class at a time … it can't select a time period or a set of teachers" (L65) — which blocks Sam's plan to validate the dashboard against his 852-student results (L61). Leslie's bridge: train Sam on the CLI (L70, L89).
- HSL & Sam's own framing of the dashboard: "a **passive monitoring tool**" (ResDash L13).
- Definitions settled: time on task "probably should include the 'reading time' when the item is on screen"; passive viewing can overlap an active run and "those overlaps seem legit"; idle cut-off unknown, "something like 2 min seems a reasonable initial value to try" (Sam, L74); page completed = every question answered (L75); tutorial completion = reaching the last step, by level, per student, "the maximum completion percentage of that tutorial *ever achieved*" (slack 2026-10-19 L145–149).
- Data caveat surfaced: for classes before late August, "the level logged with each click is the student's *best level so far since the page was loaded*, not the level of the run Hazbot just analyzed" (slack 2026-10-19 L106).
- Sam on legacy data: "this current work is, first and foremost, for the current and future data, rather than for the past data" (L150).
- Signed off 2026-10-20 (L166–170).

**Standing disagreements / tensions (summary).**

| Topic | Position A | Position B | Status |
|---|---|---|---|
| Best-ever vs last-run | Original engine: best-behaviour ratchet, "never regress" (deliberate) | Trudi / teachers: feedback must describe the run on screen | Both kept; `used = min(best, current)`; windows of 0, 1 or 2 runs |
| Feedback granularity | Feedback keyed to the category | Sam: key it to individual factors / prop expressions; category is "too coarse"; add randomisation | Category-keyed shipped; Sam's version unbuilt |
| How much scaffolding after success | Category-100 line and stop | Sam: offer a choice when the last run regressed after reaching max | Choice flow unbuilt |
| Click budget | Unlimited clicks (after a run) | Sam: limited (one?) per run | Open |
| Strict vs lenient detectors | Geometric "top/bottom 25 %"; all-four-vegetations for 3.4 | Trudi/Sam: accept setups that produce the intended contrast; 3.4 loosened | Loosened case by case |
| Is pause an end? | Sam's original log request: yes | Developers: no; later Sam's own run definition agrees | Resolved: one run |
| Trigger spec | Trudi: spreadsheet of log events → feedback | Sam: premature; define detectors in a pseudo-language | Resolved as the Feedback Tables DSL |
| Dashboard purpose | HSL: flexible research tool with export and own variables | Doug/Leslie: real-time class overview; `cc-data` for research | Agreed to proceed; scope question left open |
| COV vs exploration | Rule-sets and E/C coding prize controlled comparison | DTpaper: "thorough but not necessarily highly systematic"; Scott: tinkering is a stage, not a fault | Not discussed head-on in the mirror |

---

### D6. Requested but not yet built

#### D6.1 Teacher-workshop lessons — "Hazbot/Curriculum Fixes" sheet

Sheet started by Rebecca Ellis from memory on 2026-07-01, extended by Sam Gweon (slack 2026-07-01 L4–7); last modified 2026-07-15. Columns: Priority (5 = highest), Time, Notes, Short Name, Description, Team comment, HSL comments. All 18 rows (CurrFixes raw CSV). "Status" = what the mirror shows; Jira spec titles in the mirror's `repo-doc__wildfire-model__specs_*` filenames are used only as evidence that a story exists, not that it shipped.

| # | Pri | Short name | Description | Notes / Time | Team comment | HSL comment | Status |
|---|---|---|---|---|---|---|---|
| 1 | 5 | Vegetation Imagery | "All the veg types look the same on the plains, and this can be confusing. Is there a way to show the vegetation in the model? Maybe using a texture? This needs to be more salient." | "Huge problem, should be fixed!" | TL: "We got a lot of teacher comments about this, it isn't just the plains. We need a texture for vegetation." | — | Story exists (WM-48 vegetation texture; WM-53 setup-panel textures) |
| 2 | 5 | Setup Closing | "'Close' the setup box undoes the setting changes, which is an unexpected behavior. If setup is dismissed with the X before student clicks on Create, their setup is lost." | — | — | "the setup change is saved when the 'next' is clicked. If the setup is changed, but then the 'x' mark is clicked, the setting change is not saved. also make 'x' to save the change?" | Story exists (WM-42 X-ing out of setup) |
| 3 | 5 | fire burn stopped at the zone boundary | *(no description)* | — | "(Sunbear took a snapshot too)" | "when zone should be countinuous, stopping at the boundary should be fixed." | Not shown fixed in mirror |
| 4 | 4 | Foothill to hill | "Change name/label to hills" | — | — | — | **Done** — the Aug 2026 test script and the dashboard use "Hills" (Translating L774; ExReport L218) |
| 5 | 4 | Sim speed control | "Is there a way to add simulation speed control? Sometimes it takes days (within the sim, not human days) for the sim to finish and Hazbot cannot give feedback until the fire burns out" | "This can happen!" | "Can we use the Markov chain plugin coding for speed?" | "May be a playback button? --> That helps for going back, but the issue is some fires do not burn out for days, and kids will lose focus and energy waiting until the end)" | Story exists (WM-40 model speed control) |
| 6 | 3 | Restart/Reload/TopBarReload buttons | "must be explained to students. It is not clear what each of the reset buttons do, and there are three of them (two on the bottom toolbar and one in the top left)." | "This will take time to figure out/design." | "Maybe thoughtful mouse-over tooltips will do (?)." | "If we create the sim intro or exploration page, this can be addressed there" | Partly — Reload renamed "Clear All" (WM-47; Translating L868). A sim intro/exploration page: not in mirror |
| 7 | 3 | Legend/Understanding-inquiry | "Legend needs to be clearer or the land needs to be clearer or legend expandable? The goal … should be to make it easy to understand the current inquiry (make sure all input parameters are easily readable) so as to avoid an unnecessary cognitive load or confusion." | "Needs Michael, needs to expand"; Time "?" | — | "Making the zone setup easy to see. drought level and vegetation chosen is hard to see from the zone labels" | Story exists (WM-49 enhance zone labels) |
| 8 | 3 | Setup window issues | "The setup window doesn't scale with the zoom and cuts off" | "Investigate this?" | — | — | Not shown fixed |
| 9 | 1 | Sim Zoom | "Locking the zoom on the sim so that you don't zoom in/out as you scroll past that part of the page. Generally, scrolling up and down … interferes with the zooming or other controls of the simulation. Can we allow students lock the view …?" | "Watch during classroom observation"; Time "?" | "The CLUE graph has a locking feature for their graph axes. We should see if that code can be reused here." | "wildfire model view should respond when students are intended to zoom in and out." | Not built |
| 10 | 1 | Graph lines | "Should the graph be based on the zone or the spark? It is currently the zone, but that doesn't feel as clear." | "This will take time to figure out/design."; Time "important but may not be this time if work takes a lot of time" | — | "Maybe, graph displays the area burnt by the spark, not burnt in the zone" | Not built |
| 11 | 1 | 1 zone sim | "can there [be] a 1 zone simulation?" | "There isn't one, I don't think"; Time "LOW" | — | — | Not built |
| 12 | 1 | Fire intensity | "The fire intensity colors are hard to see." | "This could be helped with the sim slow down. Watch during classroom observation"; Time "addressed through slow down" | — | — | Addressed indirectly (speed control; WM-52 move fire-intensity scale) |
| 13 | 1 | 3D rotation | "We should be more deliberate about how kids can zoom and rotate the land. It gets confusing and hard to manage when the land just spins/zooms" | "Watch during classroom observation" | — | — | Not built |
| 14 | 0 | Sim scrollback | "Want a scrollback on not just the graph, but also the full fire burn." | "This may be difficult. Too much time."; Time "WHole new, not this time" | — | — | Rejected for now |
| 15 | 0 | Sim color | "Teachers had questions about the color friendliness of the sim, esp w.r.t. yellow/green/red" | "Michael went through this already."; Time "DONE" | "This is a question for Michael." | — | Done |
| 16 | 0 | Vegetation Setup | "It bugged the teachers that different veg types were available for different terrain types. Is there a reason for this?" | "This is a bigger issue. The veg represents the real veg that would be in those places."; Time "scientifically right decision, not changing" | — | — | **Rejected on purpose** |
| 17 | (blank) | Zone boundary | "When will the dotted line be ready for production. And does it even make sense for the zones to always be connected. We should consider if it makes sense to have the zones touching or to make Islands for COV experimentation comparison" | "This will be in for the fall. He added it right before the workshop." | — | "zone boundary will be there. for causal inquiry tasks, it can act as a barrier. However, forecasting and mitigation inquiries, the zone boundaries should be continuous." | Dotted line built (WM-7). **Zone-as-barrier per inquiry type: open design question** |
| 18 | — | *(blank separator row)* | | | | | |

Workshop lessons recorded only in Translating (not in the sheet): stale/repeated feedback (fixed by WM-45/46); coach-mark pointing at a disabled Restart button (L495; fix not shown in these sources); zones need visual differentiation in the Task 25 feedback image (L496).

Pedagogically relevant pattern in the sheet: five of the top eight rows are about **legibility of the experimental setup** (what vegetation, what drought, where the zones are, what the reset buttons do). Teachers' first-order problem was reading the state of the experiment, not the feedback logic.

#### D6.2 Visibility logging (AP-140)

- **Built and merged** (LogReq L291; ~2026-10-06): `EMBEDDABLE_VISIBILITY_CHANGE`, debounced ~0.5 s; causes `scroll`, `pageChange`, `columnToggle`, `tabChange`, `windowResize`, `embeddableResize`, `pageHidden`, `pageVisible`; covers instructions (`Embeddable::Xhtml`), simulations (`MwInteractive`) and questions (`ManagedInteractive`); `percentVisible` is the share *of the item* (1–100), so an item taller than the screen never reaches 100 % (AP140 L73, L79–104, L163–169).
- **Explicitly not included** (AP140 L244–252): what part of a simulation or question is scrolled into view *inside its own box*; side-to-side visibility; introduction / completion / sequence pages; occlusion by sidebar, glossary, chat or dialogs; which item the student is typing in or clicking on ("Leave this for a follow-up story if researchers want it").
- **Still to do:** retire the old "scrolled into view" events "in a separate story" once researchers have checked the new records against them; any derived variable (time-visible per item, "was the simulation on screen while the student answered question 3?", "did the student scroll through the reading before answering?" — AP140 L24); the before/after-Hazbot-feedback analysis that motivated it.
- Known data quirk: titles are empty for most items ("fewer than one in five text blocks and interactives has one", AP140 L225).

#### D6.3 Log-event requests still open

- `FireLineAdded` should co-trigger `SimulationStopped` (LogReq L235) — not shown done.
- Compact `burnRates` as a plain array to reduce log volume (LogReq L237) — not shown done.
- Continuous mouse-over inside the simulation, e.g. hovering over the graph (LogEvents L77–79; LogReq L13) — declined ("too noisy"); only enter/leave and click exist.
- Hurricane-only: `ThermometerHover` / `ThermometerPinned` were built instead of the requested click-only UX (LogReq L73–76).
- A "simulation engagement time" measure that includes setup clicks, in-run clicks and post-run graph use (`gdrive__Hazbot_as_guiding_engagement.txt` L202) — needs a definition; not built.
- Persisting Hazbot run history across a browser reload (LARA API state) — "moved out of the current sprint" (slack 2026-08-18 L78); the mirror contains a later spec title WM-64 "wildfire saves interactive state", status not established here.
- What *is* now logged per Hazbot interaction (from the dashboard's use of it): the category on every Hazbot click (best-so-far; from late August also the latest-run level); the level on every Show-me click and the tutorial's number of steps; the tutorial's end with last step reached and whether it ended with Done or was closed (slack 2026-10-19 L106, L121, L134).

#### D6.4 Researcher Dashboard — variables and analyses not built

From D1.11 and ResDashWould L25–30:

- **Time on task** (whole task, simulation, each question) — needs view events + tuned idle cut-off.
- **Visits** to simulation / evidence / claim / explanation questions, and **snapshot taken / annotated** rates — declared computable, absent from the delivered report.
- **Explanation ideas and quality**; **snapshot distributions** — need AI; "Letting an analysis call an LLM is a backlog story".
- **More than one class at a time**; selection by time period or teacher — "can be added to the backlog as a future story" (slack 2026-10-14 L65).
- **Cross-task summaries.**
- **Charts**: histograms, scatter plots, heat maps — "a heat map becomes a table of counts".
- **CSV export from the dashboard** and **access to underlying data** inside the dashboard (available only via `cc-data` CLI).
- **Class roster** (so "registered" and never-opened students can be counted).
- **Live logs**: log-based numbers come from a nightly copy; "Logs from a minute ago are planned for this round".
- **Trudi's asks:** live heat map of which page each student is on; heat map of Hazbot feedback category per student in real time; m/c answer counts for unlocked questions; "top 5 ideas" from open responses.
- **Validation** of dashboard numbers against Sam's notebook results — blocked by the one-class limit.
- **Researcher-authored analysis packages** — a session to set Sam up with the CLI was planned "in a few weeks" (slack 2026-10-14 L70, L89).
- Task 55 "points at a Hazbot rule set that was removed, so it has no Hazbot data" (slack 2026-10-14 L54).

#### D6.5 Written-answer analysis for the dashboard

Ideas A, B and C (D4.4): none built. Prerequisites still open: choice of idea and module; category corrections; a hand-coded sample of ~100–200 answers; a decision on quoting student text; the word lists themselves.

#### D6.6 Class dashboard CSV (CLASSDASH-116)

"Download as CSV" on the teacher class dashboard — "**Status: spec written, not yet implemented**" (`artifact__DFJcZ7xXsMApt6L2b3MuWH-CLASSDASH116-csv.txt`, header block). Same file from Progress Dashboard, Response Details and Feedback Report; follows the researcher student-answers report trimmed "per Trudi's markup"; header row, Prompt row, Correct-answer row, then students; interactive answers as readable text where the interactive provides it, otherwise a link; researchers get an anonymised file; name `<class> - <assignment> - <YYYY-MM-DD>.csv` (slack 2026-09-25 [1790367596] L4–17). Open item: dropping `school`; Trudi unsure whether researchers need it at all (L26–32).

#### D6.7 Teacher dashboard for Hazbot

No Hazbot-specific teacher dashboard is specified in these sources. The Researcher Dashboard "won't look like the teacher dashboard" (ResDash L2). The existing portal class dashboard shows progress and answers only. A teacher-facing view of Hazbot levels / who is stuck — which the third-level message "Please ask your teacher or a classmate for help!" implicitly relies on — is **not in mirror** as a request or a design.

#### D6.8 Hazbot v2 and other unbuilt feedback features

- **Feedback on evidence images / snapshots and on written arguments** ("Evidence feedback", "Argument feedback"; "Hazbot v2 extension" — fig2026 L30–37, L63–65). Not built. The snapshot step is where the summer class stalled (0 of 12 completed Task 23's snapshot, D3.10).
- **Step 2: m/c answer + simulation combined check** (DevList L43–50). Not built.
- **Parameter-space coverage visual** ("Some kind of visual representation to show how many of the parameters you explored", DevList L23–24; "Feedback: Parameter space coverage visual", fig2026 L84). Not built. The only artefact is a slide with drought {no, mild, medium} × vegetation {grass, shrub, forest} axis labels (fig2026 L107–114).
- **Exploration meter** (DevList L15–19). Not built / silently dropped.
- **"Help me, Hazbot!" auto-setup last resort** (DevList L51–52). Not built.
- **Automatic opening of the setup wizard** by Hazbot (DevList L40). Status not established in these sources.
- **Sam's multi-turn feedback logic**: choice-at-maximum flow; varied wording on repeat; insistence that depends on whether the tutorial was completed; "comprehensive diagnosis and serious help"; total-feedback cap of four; Hazbot "sleep" after success; per-run click limit; `run_record` structure (Translating L536–563, L782). Not built.
- **Factor-level (rather than category-level) feedback and randomised wording** (Translating L491). Not built.
- **Round 2/3 content** for categories that lack it; resolving the "Go down and look at the questions" vs coach-mark-points-up conflict; expressing "more insistent" at level 2 (Translating L829–835). Open.
- **Local top/bottom detection with a debug overlay** (Translating L284–290) — partially addressed later (TPI; outside this fragment).
- **"What the model showed, beside what students concluded"** — joining saved model runs to claims and explanations: "No classroom has used run saving yet" (Wrote L290).
- **Reusable library for other simulations** (Translating L7); Hurricane and Flood have the new logging but no rule-sets in these sources.

#### D6.9 Analyses requested but not done

- **Cluster analysis / "patch plot" of wildfire clickstreams** (students × events with outcome grouping) — Leslie Bondaryk, 2026-10-09; Sam "promise[s] to think about this". Not done.
- **Decision-tree analysis to find engagement thresholds** (how long / how many visits is enough) — suggested in varsTab L381; not done for wildfire.
- **Scroll up/down as an uncertainty signal** — HSL, Dec 2025; not done.
- **"Exploration vs. collecting evidence (collecting mode vs. exploration mode, asking students?)"** — a bare heading in varsTab L456–457; not done.
- **"Two sparks … image (spatial location)?"** — image variables from snapshots; judged unreliable (varsTab L461, L474).
- **Human verdict review of CLUE episodes** — designed, not done (HowReview L25).
- **Layer-3 student models for tasks beyond 23, 24, 25, 32, 33** existed as of 2026-02-03 only for those five (slack 2026-02-03 L4); folders exist for all ten/eleven pages, contents not in mirror.

---


---

## 5. To-fetch list

### D7. To-fetch list

Checked against `sources/gdrive/manifest.json` (33 entries; 12 carry an `error`) and `sources/links.json` (95 links). "Partial" = the mirror has a listing or some tabs but not the content that matters.

#### D7.1 Google Drive — not in mirror

| Title | ID / URL | Mentioned in | Why it matters |
|---|---|---|---|
| **Wildfire Feedback Scenarios of the Future** (Slides) | `16sWy0pobYHxBjh6X2k21WrmlWTohWRMHB2TzeCZCChw` — https://docs.google.com/presentation/d/16sWy0pobYHxBjh6X2k21WrmlWTohWRMHB2TzeCZCChw | DevList L5–6: "First, go through slides 1 to 16 of this presentation" | The storyboard the 3-step approach was written against; the only place the intended student experience is drawn. **Highest priority.** |
| **WF analysis: student-answers-run-2023_2025 … — tab "RE analysis"** (and any codebook / label-definition tab) | `1FiJosa5tiPTXGDrAqoIDophonX2qm1o9IZlMaKb5oqs`, gid `1137602294` | slack 2026-07-02 L7 | Rebecca Ellis's thematic emergent coding with definitions of the 16 factor codes and 8 correctness codes; RE 32 coding columns (absent from the mirrored CSV); the finalised "scoring and writing for the labels". Manifest entry has an error; only 4 tabs were exported. |
| **WF A2P4 Summary** (Slides) | in folder `1YTAoilj67WzYmcUkFPKGnEXyCwqNU09h` ("2026 01 16 – A2P4 WF") | `gdrive-folder__2026_01_16_-_A2P4_WF.txt` L1 | Sam's summary of the wind task (24): patterns, percentages, figures. |
| **Per-page analysis folders S2…T5** (each: `11.1--features-corrs.ipynb`, `11--df_new.csv`, `11--correlations.csv`) | parent folder `1UBHFwjMDVULLncb9LL__lFyk6f0W39C6` ("01 – WF 23-25 Top11Teachers"); children S2 – A2P4, S3 – A2P5, S4 – A3P2, S5 – A3P3, S6 – A3P4, T1 – A3P5, T2 – A4P3, T3 – A4P5, T4 – A4P7 (`1XR53Pc51-YO5NtsekhiE-HeArumoaTh_`), T5 – A5P4 | Translating L26–30; folder listings | The per-task `sim_pattern` definitions, level-2/3 doers and derived variables for every task other than 23 — i.e. the empirical basis of each rule-set. Only Task 23's `df_new` is mirrored. |
| **S1 – A2P3: `11.1--features-corrs.ipynb`, `11.2--times-scrolls.ipynb`** | folder `1-T-ictn-QBeHalM1k5Snjm3WW5mKBIV1` | `gdrive-folder__S1_-_A2P3.txt` L1–2 | Definition of `sim_pattern`, `sim_pattern0`, `sim_score`; the only scroll/time analysis. |
| **"in" folder library notebooks** (`11.1--set-up-k-means`, `11.1--corr-calc`, `11.1--corr-plots`, `11.1--add-data-for-different-visits-to-S`, `11.1--add-basic-data-from-logtrees_it-df_gs_red`, `11.1--basic-times-counts-hists`, `11.1--get-df_new`, `11--base`, `11--set-up-report_tukey-plot_with_scores-col_counts-hist`) and its **README** | folder `11_9LsiCluiCjSLVbt1eJa5DF6W0RfYQ0` | Translating L28; `gdrive-folder__in.txt` | k-means setup (cluster definitions and sizes), Tukey reports (ANOVA across simulation patterns), time/visit variable code. |
| **README** (top-level, 2026-03-09) and **Wildfire data** (Doc, 2026-01-27) | in folder `1UBHFwjMDVULLncb9LL__lFyk6f0W39C6` | `gdrive-folder__01_-_WF_23-25_Top11Teachers.txt` L3, L17 | Data provenance: which teachers, years, filters; possibly the student-data description. |
| **Events and Their Parameters** (folder) | in folder `1UBHFwjMDVULLncb9LL__lFyk6f0W39C6` | same listing L18 | Per-event parameter catalogues for wildfire logs (the hurricane equivalent is mirrored). |
| **11--correlations--ext.csv**, **11--summarize-outputs.csv**, `09--sort-group-fold-mark-and-tally.out`, `09.2--print-all-folded-data.out`, `10--split-data.out`, shortcut **Jupyter Notebooks** / `11.ipynb` | folders `1mDxGA-Diz9EnYd7xf9FLT651NlN1_jgo` (2025 12 03), `1ueVBz6QVQzOwldx4JE5JQars-Bi24maz` (2025 12 27) | folder listings | Extended correlation table for Task 23; the folded-log printouts show the tree structure and are the closest thing to a "text replay". (The `.out` files contain raw student sessions — fetch only if needed.) |
| **Log messages in the hurricane and wildfire sims** (Doc, Doug Martin, 2026-01-12) | `1wOmcpAisroHG6jspyrdiw23r_iVT42a1pOUc9IDImFk` | slack 2026-01-12 L4 | Pre-March-2026 event catalogue (needed to read legacy logs). Lower priority — superseded by `LOGGED-EVENTS.md`. |
| Two docs linked from the theory doc and the task doc that failed to download | `1SoSbdYwuJ5vVwpVv4aDBH2ZfVHCC8rLXpAi0J8RzKhk` (linked from *Hazbot as guiding engagement*); `1FSLlo_FIWd71qtl5exdEHDLxL5-Ub7rjJflbxq9h3k4` (linked from *Wildfire tasks (Hazbot)*) | `manifest.json` (errors: "File not found") | Titles unknown; both are one hop from the two central pedagogy documents. |
| **Figures as images**: *figures2026*, *wildfire figures*, *Log data analysis – First Look*, *Log data analysis – Exploration and Control* | `17VCspvgtTXPi8Qjqrmh3nZxmvj9ma_C3MCNQJez1mUE`, `1bclQ6m9uT81l1st4mWvMpes_SFh2TqVGtvfAErT7SzU`, `1LXOWnh8Y_9hhMOsthXvSLGztz11GYyrT65cNZKJil2Y`, `1l1t_E24QPaECsmJZ0otwAFVN9-Rf7_kl4QwooO9jSpg` | mirrored as text only | The histograms, group-vs-score bar charts, cluster scatter plots and the framework/flow diagrams carry the numbers and the v1/v2 boundaries that the text extraction lost. Export as PDF/PNG. |
| *Translating Data Insights into Feedbacks* — embedded screenshots (image1–image11) and sub-tabs | `1cyDiewBhsFb97u8Aq7ZzuXLEnbwN1b4aUfoJ4Z7OhYE` | Translating L18, L269–280, L344 | Sam's top/bottom experiments and the DefaultVars evidence are images. |
| *Wildfire Hazbot Feedback Tables* — README tab and current tabs | `1AUfg2Gg3J0eusldNMecmRtbAGvecTjLviTd19FA6bT0` | Translating L65, L366 | Mirrored copy is dated 2026-09-01; the README (DSL semantics, category ≥ 100 rule) and post-September edits should be re-pulled. (Primary coverage belongs to the other fragment.) |

#### D7.2 Jira tickets (none are in the mirror as tickets)

| Ticket | Mentioned in | Why |
|---|---|---|
| **WM-45** — Hazbot: analysis should only be for the last run | Translating L686; slack 2026-08-18 | Trudi's original report and acceptance criteria |
| **WM-31** — Disable Hazbot while model is running | Translating L716 | Trudi's decision and reasoning |
| **WM-46** — Level 2 and 3 feedback | Translating L807 | Answers to the four open content questions |
| **WM-65** — wildfire-only visibility logging (superseded) | slack 2026-09-24 L45 | Original request text |
| **AP-140** — Activity Player visibility logging | LogReq L294 | Final acceptance and follow-ups (retiring old scroll events) |
| **WM-15**, **WM-28** | Translating L221, L448 | Top/bottom sim-prop; helitack run-window detection |
| **WM-10**, **WM-11** | slack 2026-05-05 | Analysis engine stories |
| **CLASSDASH-116** | slack 2026-09-25 | Class dashboard CSV |
| Backlog story: "let an analysis call an LLM" (number not given) | ResDash L4; Wrote L271 | Gate for explanation analysis |

#### D7.3 Claude artifacts

| Title | URL | Mentioned in | Status |
|---|---|---|---|
| **Testing AP Visibility Logging** | https://claude.ai/artifact/TPJyR9fDZqQyBDw7nVF5vn | LogReq L293 | **Not in mirror.** Sample activities + field/cause definitions for `EMBEDDABLE_VISIBILITY_CHANGE`. |
| Example report (latest version) | https://claude.ai/artifact/KQZK5gRYeRBMi6dQsEZPyA | slack 2026-10-19 | In mirror (snapshot as of capture); re-pull if the published package changed. |

#### D7.4 Papers and external resources

| Resource | Where mentioned | Why it matters |
|---|---|---|
| **"Finding Meaning in User Interactions"** — Scott Cytacki's literature review: https://github.com/scytacki/presentations/tree/main/meaning-in-interactions (README, `edtech-landscape.md` §2b–2e, `when-to-intervene.md`) | ResFind L3–4, L12, L18, L30, L36, L42; slack 2026-09-25 L10 | "It treats Hazbot-style real-time feedback to students as one of its two main use cases." The `when-to-intervene.md` file is directly about the scaffolding-engine question. **High priority.** |
| **"the Baker paper"** on researcher dashboards / real-time data collection (citation not given) | Hee-Sun Lee, slack 2026-10-14 L5 | Frames the dashboard's purpose; ask HSL for the reference. |
| **Gobert, Sao Pedro & Baker** — control-of-variables detectors used to trigger scaffolding (Inq-ITS) | ResFind L10 | The closest published precedent for Hazbot's rule-sets. |
| **Baker et al., 2006** — text replays | ResFind L22 | Method for hand-labelling log behaviour quickly. |
| **Berland et al., 2013** — exploring → tinkering → refining | ResFind L34 | Basis for not treating trial-and-error as failure. |
| **Lore et al., "DT paper"** (accepted, unpublished; title not given in the file) — tables/figures | slack 2026-10-09 L7–8; DTpaper | Text is mirrored; Figures 3–6 and the reference list beyond L243 are worth the original `.docx`. Cited within: McElhaney & Linn 2011; Chen & Klahr 1999; Bumbacher et al. 2018; Podolefsky et al. 2010; Adams et al. 2008; Cock et al. 2022; "Authors 2024a" (TecRocks Framework). |
| **concord-consortium/model-feedback** — https://github.com/concord-consortium/model-feedback/tree/master/src and `/src/lara-approved-scripts` | Translating L14–15 | Prior Concord feedback module for three activities (trap, aquifer, supply): detectors → factors → predetermined decision tree. Direct architectural precedent. |
| **Wildfire Module with Hazbot (26-27)** — https://learn.concord.org/resources/3536/wildfire-risks-impacts-module-island-project ; legacy module https://learn.concord.org/eresources/2027.run_resource_html ; AP sequence `https://authoring.concord.org/api/v1/sequences/830.json` | ResDash L15; Translating L25, L483 | The live curriculum: all 53 written questions, prompts, page layouts — needed to map interactive IDs (3775, 3785–3787) to questions. |
| **LOGGED-EVENTS.md** (wildfire) at the linked commit | LogReq L107 | A copy exists in the mirror's repo-docs; confirm it matches current `main`. |
| CLUE `review.md` (CLUE Dataflow study output) | slack 2026-09-25 L33 | In mirror, but marked by its author as containing "real student work histories, so please don't share it outside this channel" — **do not redistribute**; use only as a format example for episode descriptions. |
| Data-science lecture video (cluster analysis "patch plot") — youtube.com/watch?v=X-JwSfwNitM | slack 2026-10-09 L4 | Only to understand the visual Leslie asked for. Low priority. |
| Zeplin screen for the CSV button — app.zeplin.io/project/5e96f4b8527afa7d28bb1468/screen/6ab69236e7bdb88025d639d8 | slack 2026-09-25 L23 | UI only. Low priority. |

#### D7.5 Data not in mirror that a new engine's validation would need

- Per-student `df_new.csv` for Tasks 24–54 (see D7.1 folders).
- The post-October-11 Hazbot production logs ("Hazbot's new logging has been in production since Oct 11", ResDash L6) and the November-2026 classroom implementation data — obtainable through `cc-data`.
- The `Exp_Score_HSL` scoring rubric as applied (score-level exemplars for Task 23) — in the other fragment's documents if anywhere.
- N for corrA and corrB, and the page that corrB belongs to.

---

## 5 (addendum). To-fetch items surfaced by the per-task and feedback-table passes

These complement the tables in D7 above.

| Item | ID / URL | Where mentioned | Why |
|---|---|---|---|
| "New dev documentation" (Google Doc; failed download, title is the link text) | `1FSLlo_FIWd71qtl5exdEHDLxL5-Ub7rjJflbxq9h3k4` | `Wildfire_tasks` L3 | First link in the per-task doc; presumably the Hazbot dev/UX spec that replaced the notes at L1–86 |
| Untitled sheet linked as "11--df_new.csv" for the parameter-space coverage analysis (failed download) | `1SoSbdYwuJ5vVwpVv4aDBH2ZfVHCC8rLXpAi0J8RzKhk` | `Guiding_engagement` L492 ("see columns BR through CB") | Per-student parameter-space coverage columns for Task 23 |
| Revised module pages ("New Wildfire NN" and teacher editions) in the Activity Player | activities `14177` (pages 23–25; e.g. `page_162892`, `page_162893`), `14178` (32–35), `14179` (Act 4), `14180` (Act 5) at `authoring.concord.org/api/v1/activities/<id>.json`; originals in sequence `623` (activities 11963–11966) | `Wildfire_tasks` L951–953, L1658–1660 and the per-task sections | The authoritative student-facing prompts, check-answer texts, cartoons and teacher tips; the doc only holds drafts |
| WM-50 (RELATIONS / coverage-test story) and WM-9 (celebration visuals), WM-19, WM-20 / LARA-211 / AP-73 (persistence) | Jira | §2B C3 | Scope and status of the deferred work |
| Per-tab content of the "Wildfire Hazbot Feedback Tables" sheet (tabs 23–55, SIMINIT, RELATIONS cells), as `.xlsx` | `1AUfg2Gg3J0eusldNMecmRtbAGvecTjLviTd19FA6bT0` | §2B C1 | Only the overview tab is mirrored; tab 54/55, SIMINIT rows and RELATIONS values are otherwise unrecoverable |
| "T2 development" tab of the FY26 Development Portfolio | `1RTI4vv5Vzy9J_qSzsH-qpGB0_HtURVV8SMn6ZO3jfas`, gid `840531626` | `Guiding_engagement` L247 | Mirrored only as a 34-row CSV of the first tab |
| Baird (2004) on scientific instruments | not linked | `Wildfire_tasks` L307 | Source of the generate / manipulate / measure framing of the simulation |
| The hurricane paper behind "Table 1. Five categories of student engagement with inscription-based science practices with hurricanes" | not cited | `Guiding_engagement` L997 | Origin and validation of the five-uncertainty scheme |

---

## 6. Synthesis: what a learner model for this module must track

This section is interpretation, built on the sections above. Where it goes beyond what the researchers wrote, it says so.

### 6.1 The constructs, per the researchers

The researchers' own decomposition is: three inquiry types (§1.2), three sources of struggle (interface / representation / evidence, §1.2), five engagements-with-uncertainty (§1.5), and a stage sequence (simulation → analysis → claim → evidence → explanation). Crossing those gives the constructs below.

| # | Construct | Why the researchers care | Status in shipped Hazbot |
|---|---|---|---|
| 1 | **Engagement at all**: ran the simulation; number of runs; time in and returning to the simulation | 13–41% of students never ran, per task (§2.0); never-ran students score far lower on claims (Task 23: 23–29% vs 65–96%) | Tracked (category 1; question gate needs a run and one Hazbot click) |
| 2 | **Instrument fluency** (material): found Setup, changed anything from default, placed sparks as the task needs, opened the graph, took and annotated a snapshot | "Students tend to keep the defaults"; ~20% rerun defaults; graph opened by 36% on Task 23; suspicion that some students "do not ever know how to use 'setup'" | Setup/default and sparks tracked; graph computable but referenced by no rule (C3); snapshots not seen by Hazbot |
| 3 | **Target-variable coverage** (LA 2): which values of the task's focal variable were tried, and whether the spread is observable (e.g. ≥5 mph, ≥10° on Task 24) | `all_droughts` r = 0.29 with claim (Task 23); spacing thresholds asserted for Task 24 | Partly: "changed the target variable" yes; coverage and spacing no |
| 4 | **Inquiry-specific strategy** (LA 3): fair test (zone-to-zone or trial-to-trial COV) for explanatory tasks; correct scenario setup plus repeated/perturbed runs for forecasting; iterate-and-refine with a no-intervention baseline for mitigation | The strongest log predictor of correct claims on every task (§2.0 pattern tables) | Reduced to a single-run or two-run existence check; no ordering, no paired-run primitive (C3) |
| 5 | **Trajectory**: explore-then-control, streaks, productive tweak vs exact repeat (`+`, `=`, `*` codes), regression after success, wheel-spinning | 76 of the 93 students with a COV streak on Task 23 (82%) explored first (recomputed from `df_new` for this catalog, §3 D2.5); "Exploration followed by Target COV" is the best pattern (96% correct) | Not tracked; feedback follows the last 0–2 runs. `run_record` history deferred and unticketed |
| 6 | **Use of outcomes**: did the student see the phenomenon (intense fire, town burned, fire contained), read the graph slope, compare acres at a fixed time | Task 23 Q5 exists because rate-vs-amount is a known confusion; Task 34's goal is intensity | No shipped rule reads any simulation outcome (C3) |
| 7 | **Iterative return**: went back to the simulation after the claim / snapshot / explanation | Strongest behavioural correlate on Task 23 (r = 0.41, N = 852; 85% vs 47% correct, recomputed from `df_new`, §3 D3.3; direction of causation not established) | Not tracked; Hazbot has no view of the questions |
| 8 | **Claim state**: correct / incorrect / blank; number of distinct claims tried | `num_unique_claims` r = 0.44–0.63 with claim score; claim revision does not improve explanations | Not used |
| 9 | **Evidence artifact quality**: does the snapshot show a fair comparison, graph open, enough elapsed time, annotation on the right zone | Expectation written per task ("Acceptable"/"Best"); "extracting simulation settings from the images is not reliable" → use the log state at snapshot time | Not used (Hazbot v2) |
| 10 | **Explanation quality**: which target causal links are present (Task 23: drought dries fuel; drier fuel burns faster/easier; plus optional geography and energy links); for Task 24, whether data from ≥2 trials are cited | Under 15% reach the two-link level on Task 23; logs predict explanations weakly (best r ≈ 0.32) | Not used (Hazbot v2). Rubric level 2 was designed to branch feedback ("2a 2b") |
| 11 | **Type of uncertainty in play**: psychological, conceptual, material, epistemological, social | The organizing interpretation: "The goal is to reduce students' uncertainty while engaging in inquiry" | Not modelled; never operationalized as a classifier in the mirror |
| 12 | **Help-seeking and response to help**: Hazbot clicks, which round, tutorial started/completed, whether the next run changed in the advised direction | First classroom data: 31 of 58 tutorials finished; one coach-mark tour never completed (§3, D3.10) | Logged; not retained or used by the app (`hazbot_interaction` deferred) |
| 13 | **Cross-task progression**: role of each task in the sequence (tool fluency → structured explanatory → forecasting → mitigation); carry-over of skills such as "knows Setup" | Design Principle 4; "Knowledge growth across simulation tasks (MC-BKT)" named as LA Layer 4 | Not modelled; each page is independent and state is lost on reload |
| 14 | **Pace and completion risk**: later pages have fewer students; feedback costs time | Feb 11 meeting: "more students may not get to the later pages" | Not modelled |

### 6.2 What is computable from logs today

Computable now from the Wildfire log stream plus Activity Player navigation events (definitions in §3 D1–D2; engine primitives in §2B C1):

- Constructs 1–5 in full. The level-1/2/3 run coding (per-run zone tuples; N/M/O/I with spark case; `=`, `*`, `+` repeat markers; E/C streaks) is defined precisely enough to reimplement, and its digest generalizes to three-zone pages. The shipped engine already has the per-run readings in memory; what is missing is using more than the last two.
- Construct 6 in part: run end state and acres burned are in `SimulationEnded`-type events added in 2026 (check `LOGGED-EVENTS.md` for exact fields); "graph open during run" exists as a temporal variable that no rule references. Fire-intensity outcome was requested ("Alert: new feature needed") and dropped.
- Construct 7 and 8: computable from Activity Player events (interactive focus, answer submissions), but only outside the simulation iframe. An engine living inside the model cannot see them; an engine at the page level can.
- Construct 12: fully logged since the Hazbot logging went to production (reported as 2026-10-11).
- Spark placement relative to terrain (top/bottom of a slope) is computed for Task 25 by a shipped heuristic whose thresholds were never tuned against student runs.

### 6.3 What needs written answers or artifacts

- Construct 10 (explanations) and the open-response observations added in the revised tasks. Rubrics exist for Task 23 (scored, N = 847), Task 24 and Task 25 (drafted, unscored); a factor-category codebook exists for the Task 25 slope explanation (RE 25; §3 D4). No scored explanation data exist in the mirror for any task other than 23, so there is nothing yet to validate an automated scorer against for the other pages.
- Construct 9 (snapshots): needs the image plus, more reliably, the simulation state at the moment of capture and the annotation geometry.
- Construct 8 needs the multiple-choice responses, which are structured and cheap.
- The conceptual side of construct 11 is only visible in writing.

### 6.4 What needs new signals

- **Attention and reading** — whether instructions, the graph, or Hazbot's text were on screen and for how long. Scroll analysis was proposed in December 2025 as a proxy for uncertainty and never done; Activity Player visibility logging (AP-140) was specified in October 2026 (§4, D6.2).
- **Active engagement time** — focus-in/focus-out on the simulation, to separate active use from an idle tab (the 47.9-minute outlier).
- **Simulation outcomes as first-class facts** — intensity reached, town reached, containment achieved, time to containment.
- **Spatial intent** — spark, fireline and helitack positions relative to terrain features, towns and the fire front; requested for mitigation tasks in `Dev_List` ("far/near to the town and/or fire source") and absent from every rule.
- **Mode** — whether a run is exploration or evidence collection ("collecting mode vs. exploration mode, asking students?"). The researchers suggest simply asking.
- **Psychological and social uncertainty, and reasons behind actions** — not recoverable from logs; the researchers' stated remedy is "a small number of targeted questions… at key moments". A conversational avatar is the natural place to ask them, which the rule-based Hazbot could not do.
- **Persistence across reloads and pages** — required for constructs 5, 12 and 13.

### 6.5 Constraints the researchers set that a new engine should treat as requirements, not preferences

1. Diagnosis comes from explicit inquiry/student/scaffolding models; a generative model may phrase and interpret, constrained by "pedagogical goals, diagnostic outcomes, and scaffolding principles", and is not an open-ended chatbot (§1.1, §1.4).
2. Feedback is "contingent support", not correction; it does not give the answer (§4, C4.4); it escalates from nudge to explicit guidance and is meant to fade.
3. Expectations are task-specific and deliberately modest early ("Prioritize Engagement Over Exhaustiveness"); the bar rises across the sequence.
4. Different inquiry types need different success definitions. Trial-and-error is the target behaviour in mitigation tasks, not a failure, and students "should not leave the Wildfire Module feeling that all hope is lost".
5. Feedback has a time cost that falls on the later pages; a design that adds minutes per page will lose students at the end of each activity.
6. Hazbot must work inside the activity's own structure ("Not the other way around"); several of the largest effects (return after claim, graph use) were handled by rewriting the page, not by feedback.

### 6.6 Evidence gaps to keep in view

- All correlational, from the pre-Hazbot module (2023–2025 runs, top-11-teacher subset); no experiment shows that inducing a pattern improves claims, and the researchers say so for time ("does not mean that more time is proportional to better claims").
- Several high correlations are partly definitional (default-value "used" flags equal "ran at all"; `ss_taken__from_log`; `num_unique_claims` is 0 for non-responders).
- The original Task 24 shows the limit case: where the question is answerable without the simulation, no strategy mattered.
- Explanations were scored for one task only; the model that predicts claims says little about understanding.
- Post-Hazbot classroom evidence in the mirror is one summer class of 13 students.
- The page-number mapping (43/45/47/54 versus 41–42/44–45/46–47/54–55) is inconsistent across the task doc, the sheet tabs and the rule-set file names; §2 (Fragment B table) and §2B (C2) each record what their own sources say. Resolve against the live module before keying any data by page number.
