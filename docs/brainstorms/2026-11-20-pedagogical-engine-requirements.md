---
title: "Pedagogical engine for Hazbot: requirements and architecture, first pass"
type: brainstorm
status: draft for owner review — not a plan, nothing here is built
date: 2026-11-20
repo: /Users/chaddorsey/Dropbox/dev/hazbot (branch main, no remote)
---

# Pedagogical engine for Hazbot — requirements and architecture, first pass

**In one sentence:** an engine on our page that reads what a student does and says
around Concord's wildfire simulation, keeps an inspectable picture of that student's
inquiry and reasoning, and chooses the lightest support that helps — delivered first
through the Hazbot avatar and second through text and inputs — with every support
recorded so that what the student did alone can be told from what they did with help.

This document turns the source inventory in `docs/research/pedagogy/` into
requirements and a proposed shape. It is written by the orchestrating session
(Claude) from that inventory and from the owner's rulings in session on 2026-11-20.
A governing plan with units and completion metrics comes after the owner reviews it.

## 1. Read first

1. `docs/research/pedagogy/README.md` — index of the ten source catalogs, their
   coverage and gaps, and the owner's decisions.
2. `docs/research/pedagogy/8-geoscience-reasoning-frame.md` — the two views inside
   Concord (inquiry-as-evidence; geoscience reasoning) and the reconciliation used here.
3. `docs/research/pedagogy/2-island-derivations.md` section 6 — fourteen constructs a
   learner model must track; `2b-island-drive-additions.md` section (f) corrects it.
4. `docs/research/pedagogy/6-durable-skills.md` — problem solving and critical
   thinking as narrow, evidence-backed claims with an assistance state.
5. `docs/plans/2026-11-19-001-feat-hazbot-roaming-avatar-plan.md` — what is built
   (Units 0–11) and what was outlined (Units 12–18).
6. `packages/contracts/src/actions.ts` and `evidence.ts` — the action vocabulary,
   tiers, permissions and the evidence record this engine sits on.

## 2. Owner decisions (Chad Dorsey, in session, 2026-11-20)

1. The engine sits at the page level, on our surface. Deeper Activity Player
   integration is thought through later.
2. The certainty-rating items removed from the Hazbot version of the module stay removed.
3. Pseudonymised or fully anonymised logs may be sent to a model vendor.
4. Hazbot demonstrating by operating the simulation is on hold. The `operate` tier
   stays off for every source.
5. Ask before telling: an elicitation comes first.
6. Capture a prediction before a run.
7. Record an assistance state on every evidence item. Called critical.
8. Three separate policies: causal, forecasting, mitigation.
9. Elicitation and prediction are offered in several formats, explored as options:
   statements as selectable buttons with a free-entry option among them; short
   pop-up questions; wondering / "I think" dialogs, possibly with sentence starters
   or pull-down / fill-in frames ("Changing ____ will/won't affect ____"; "If I
   increase ____, then ____ will increase/decrease").
10. Consider an open-ended "because ____" after the structured prediction.
11. Opening the simulation's graph is a view action, not an operate action. The
    record must say whether Hazbot or the student opened it.
12. A third upstream patch is approved, to let the simulation highlight inside its
    own graph. Purpose: explore the range of scaffolding. (This amends the earlier
    rule that upstream is modified only by patches 0001 and 0002.)
13. The graded ladder of support is to be generalised as a framework and made part
    of the architecture (section 5).
14. The set-aside ideas in section 9 are next-level aspirations, not first pass.
15. Near-term aspiration: the family avatars hold signs as proxies for rival
    hypotheses, predictions and explanations, and the student adopts, supports,
    contradicts or distinguishes among them (section 7.1). The interaction is to be
    tied closely to the problem-solving and critical-thinking frameworks and to NGSS
    practices, with the ultimate goal of giving the teacher evidence of a student's
    proficiency and growth and suggesting supports the teacher can provide to a
    student or a class.
16. Soon in development: a standing "Right now, I think ____ / because ____" box the
    student can change as they go, with a record kept of its evolution; possibly a
    "maybe" box below it. Ultimately both can hold multimodal evidence, including
    placeholders for experimental runs, points within runs, graphs and snapshots
    (section 7.2).
17. Avatar motion (after the owner tried the surface): the avatar is good. Hazbot
    should mostly float from place to place for larger moves across the page; the
    arm-and-leg walking motion is kept for select actions.
18. The page asks, not Hazbot. Hazbot is a helpful avatar on the side; the page
    poses the "box" questions. (Changes REQ §5's channel column for rungs 6 and 7:
    the words come from the page.)
19. First questions are worded neutrally. Not "test" — that influences from the
    start. Verbs such as understand, explore, try, find out; the last option is
    "Something else" with an open response.
20. After milestone M2: Hazbot may press the graph's "Show All Data" control. It is a
    view action, like opening the graph.

## 3. What the inventory established

- **Shipped Hazbot (v1)** reduces to nine student states read from the setup at the
  moment Start is pressed. It reads no simulation outcome, compares no ordered runs,
  speaks only when clicked, and its escalation gets vaguer, ending in "I'm all out of
  ideas." (`1-upstream-hazbot-code.md`)
- **The researchers intended more:** explicit inquiry, student and scaffolding models;
  feedback on simulation use, on evidence and on argument; system-initiated support.
  Only simulation-use feedback was built. Feedback is on-demand because exploring
  could not be told from task focus. (`2-island-derivations.md`, `2b-…`)
- **The data:** 22.8% of students never ran the simulation on a given task (N = 1,443);
  never-ran students got the drought claim right 23–29% of the time against 91–96%
  with a fair test (N = 852); setup quality predicts explanation quality and run count
  does not (n = 1,515); returning to the simulation after a claim is the strongest
  behavioural correlate (r = 0.41); logs predict explanations weakly (best r ≈ 0.32).
- **Noticing is a first-order problem.** In think-alouds (N = 4) nobody opened the
  graph or the vegetation key unprompted, students did not know when a run was done,
  and three of four did not understand slope. (`2b-…` section e3)
- **Three inquiry types:** causal (control of variables), forecasting (repeat an
  unchanged setup, reason from the spread of outcomes), mitigation (iterate against a
  baseline). On the forecasting page changing the setup is the error.
- **Two views of what to scaffold** — moves in an evidence process (Hee-Sun Lee) and
  linked reasoning about materials, space and time (Amy Pallant, after Pyle 2008) —
  are two axes of one model; Pyle's own figure crosses them. Ault (1998) adds kinds of
  warrant: controlled comparison, independent lines of evidence that converge,
  reasoning back from outcome to cause, analogy with stated limits.
- **Durable skills** are reported as narrow claims with linked evidence and the help
  received, never as a trait score.
- **Independence is the stated end state;** the module's last investigation has no
  Hazbot on purpose. Teachers asked for short feedback, no correct/incorrect verdicts,
  and always pointing back to the model.

## 4. Architecture

Five layers. Each is inspectable on its own; none below the top needs a language model.

```
 evidence record ─► facts ─► learner state ─► policy (chooses an INTENT)
                                                   │
                         external model ───────────┤  (may propose an intent
                         reads the same snapshot   │   or specific actions)
                                                   ▼
                                    realisation: intent ─► support ladder rung
                                                   ─► actions through the dispatcher
```

### 4.1 Evidence record (exists; three additions)

`apps/activity/src/evidence/` already keeps an append-only, gap-free record of the
simulation's event stream and every dispatched action. Add:

- **Actor on every state change** — student, Hazbot, or activity. Required by
  decision 11 and by the simulation logging Hazbot-opened panels as if the student
  had opened them.
- **Assistance state on every evidence item** (decision 7): the highest ladder rung
  (section 5) applied to the same target within the current episode. Values:
  `unaided`, `cued`, `revealed`, `prompted`, `told`, and later `unaided-after-support`.
  "Not observed" is a distinct value from a low reading.
- **Page-level student events** — predictions, selected statements, written answers,
  moving between the simulation and the questions. These exist only because the
  engine sits at the page level (decision 1).

### 4.2 Facts (code only)

Deterministic folds over the record, each unit-testable against fixtures:

- per-run setup, sparks, wind; run history with paired-run comparison (what differed
  between this run and the one before; between zones within a run);
- target-variable coverage; exact repeats, tweaks, streaks (the researchers' level
  1/2/3 run coding, already ported to Python and matched to their codes on 852
  students in `/Users/chaddorsey/Dropbox/dev/ISLAND-intro-analysis/src/island/rules.py`);
- simulation outcomes from `SimulationEnded` (burned acres and burn rate per zone per
  hour, towns burned);
- what was seen: graph opened or not and by whom; vegetation key; camera moved;
- the student's current prediction and claim, and whether the last run bears on it;
- supports given and whether each was taken up.

Concord's own analysis engine (`upstream/wildfire-model/src/hazbot/engine/`) may be one
fact provider among these. It is not the policy.

### 4.3 Learner state (two axes, plus the current claim)

- **Process axis** — generating evidence, transforming it, arguing from it — with a
  success definition per inquiry type.
- **Reasoning axis**, two parts:
  - *dimensions linked*: materials, space, time; one, two or several linked. Systems
    thinking is the linking, not a fourth tag. Geographic context is held as "relates
    the simulation to a real place", undefined further until we know more.
  - *kind of warrant*: controlled comparison; converging independent evidence (map
    view, graph, repeated runs, real-fire photographs); reasoning back from an outcome;
    analogy between simulation and real fire with its limits.
- **The current claim or prediction**, against which every later move is read. This
  is the supported form of the objection to step-by-step tracking: a move is judged
  in light of what the student is trying to find out, not on its own.
- **Instrument fluency and noticing**: which controls and representations the student
  has found and used, each with its assistance state.
- **Durable-skill readings** (problem solving, critical thinking) are views over the
  same evidence, counted once, each a narrow claim with links to evidence.
- Process and reasoning are reported separately and never averaged.
- State persists across pages and reloads; fading (section 5) depends on it.

There are no validated levels for the reasoning axis. Two candidates, both untested:
number of dimensions linked (Pyle), and number of independent lines of evidence cited
for one claim (after Ault).

### 4.4 Policy (chooses an intent)

- **Three policies** keyed by inquiry type (decision 8). Each defines what a
  well-formed investigation is, what counts as the error, and which intents are in play.
- **Elicit first** (decision 5). When the state is ambiguous — above all "exploring or
  off task?" — the first intent is a short question grounded in what the student just
  did, answered before any support is chosen. The answer is frozen in the record.
- **Predict before running** (decision 6), with an optional "because" (decision 10).
- **Push as well as pull.** The engine may act without being asked, under a budget of
  interventions per page and a minimum quiet interval. Feedback costs time that falls
  on the later pages of each activity.
- **Track finely, act coarsely.** Facts are per move; intents are per line of reasoning.
- **Never give the answer; never rule correct or incorrect; point back to the model.**
- **Aim at independence:** each policy states what "no support needed" looks like.

Draft intent menu (closed list; names provisional):

| Intent | Purpose |
|---|---|
| `elicit` | find out what the student is trying to do or thinks |
| `predict` | capture a prediction, optionally with "because" |
| `notice` | bring something on screen into awareness (target = control, phenomenon, representation, page element) |
| `orient` | point to where the task's instructions or question are |
| `compare` | set two things side by side: zones, runs, map and graph |
| `nameGap` | say what the investigation is missing, without the fix |
| `reason` | give the reason a move matters (why hold other things equal) |
| `returnToSim` | send the student back to the simulation from the questions |
| `seekEvidence` | ask for evidence for a claim; ask for a second, independent line |
| `rival` | ask for another explanation of the same outcome |
| `backFromOutcome` | ask what led to this result |
| `limits` | ask how the simulation differs from a real fire |
| `affirm` | mark something well done, specifically |
| `encourage` | support persistence without inquiry content |
| `holdBack` | deliberately do nothing and record that |

Every intent takes a target and a starting rung on the support ladder.

### 4.5 Realisation

Movement (decision 17): larger moves across the page are a float; the walking
clip is reserved for select actions, to be named in the plan. As built in Units 4–5,
`moveTo` always plays the `travel` walking clip, so this is a change to the stage.

Maps an intent and a rung to concrete actions from the existing vocabulary
(`moveTo`, `lookAt`, `pointAt`, `pulse`, `highlight`, `view`, `cover`, `setPrompt`,
`say`, …) and sends them through the dispatcher, which stays the single gate.

### 4.6 The external generative model

Reads the same learner-state snapshot and facts the policy reads (pseudonymised;
decision 3). It may answer in two ways, both through the dispatcher under the `model`
source's permissions:

1. **an intent** from the menu, with a target and a rung — the general route;
2. **specific actions** — the particular route.

It may also be used to read free text (the "because" statement, written explanations)
into the learner state, and to phrase words for a chosen intent under length and
content checks enforced in code. It does not decide the student's case; code does.
A recorded-response mode keeps tests free of spend.

## 5. The support ladder — one framework for every target

A single graded scale of support, applied the same way whether the target is a
control, a phenomenon, a representation, a page element or an idea.

| Rung | Name | What happens | Channel | Assistance state recorded |
|---|---|---|---|---|
| 0 | Wait | nothing; the engine watches for the student to do it alone | — | `unaided` |
| 1 | Glance | Hazbot looks toward the target | avatar (`lookAt`) | `cued` |
| 2 | Indicate | Hazbot goes to the target and points | avatar (`moveTo`, `pointAt`) | `cued` |
| 3 | Emphasise | the target itself is marked, in the simulation's own rendering or by a pulse on a control | `pulse`, `highlight` | `cued` |
| 4 | Reveal | the thing is brought into view: a panel opened, the camera directed | view tier (`view`, open graph) | `revealed` |
| 5 | Focus | Hazbot points at one feature inside what was revealed: a line, a stretch, a region | avatar, in-simulation highlight | `revealed` |
| 6 | Ask | a question about the feature ("which line climbs faster?") | words, inputs | `prompted` |
| 7 | Tell | the gap or the reason is stated | words | `told` |
| 8 | Show | Hazbot does it | operate tier | on hold (decision 4) |

Rules:

1. **Elicitation is not a rung.** Asking what the student is trying to do is
   diagnosis and comes before a rung is chosen.
2. **Start low, climb on no uptake.** Each target has an uptake test in code (for the
   graph: the student opens it, or it is open and a later answer refers to it). After
   a wait with no uptake the next rung is tried, within the page's budget.
3. **Rungs 1–3 are wordless.** They can run before a student has made a first run,
   which the avatar plan's onboarding requires.
4. **Record the highest rung reached** for each target and episode. That is the
   assistance state on whatever evidence follows.
5. **Fade.** Next time the same target comes up, start one rung below the last rung
   that was needed. A student who then does it at rung 0 has a record of
   `unaided-after-support`.
6. **Ending is specific, not vague.** The top available rung states the gap or
   reason plainly. It never says "I'm out of ideas".
7. **Reveal is reversible and attributed.** Anything Hazbot opens is recorded as
   opened by Hazbot (decision 11).

Targets, first list:

| Kind | Examples |
|---|---|
| Control | Setup, the graph tab, the vegetation key, the speed slider, zoom and rotate |
| Phenomenon | the fire front, a burned region, unburnt islands, a town reached |
| Representation | a zone's line on the graph, the steepest stretch, the time counter, zone labels, intensity colours |
| Page element | the instructions, a question, the prediction input |
| Idea | the variable under test, a comparison between two zones or two runs |

The same ladder serves `notice`, `compare`, `orient` and `returnToSim`. Intents that
are questions by nature (`rival`, `limits`, `seekEvidence`) enter at rung 6.

## 6. The graph — first worked case of the ladder

- **Open and close as view-tier actions** (decision 11), with the actor recorded.
  The graph opens from the tab inside `[data-testid="right-panel"]`; the simulation
  emits `ChartTabShown` and `ChartTabHidden`.
- **Anchors:** add `right-panel-tab` and `right-panel` so Hazbot can glance at, go to,
  point at and pulse them.
- **Pointing at a line or a stretch without changing the simulation:** read the
  graph's 2D drawing to find a zone's line by colour, and use the run's per-hour burn
  rates to choose the stretch. Unproven; to be tried first.
- **Highlighting inside the graph:** patch `0003`, approved (decision 12), mirroring
  patch `0002` for terrain. The graph already draws its own markers for fire lines
  and helitack drops, so a mechanism exists to hook.
- **No overlay of ours is drawn on the graph or the terrain.** Everything shown inside
  the simulation is the simulation's own rendering.

## 7. Elicitation and prediction formats (to prototype and compare)

| Format | What the student does | What code can check without a model |
|---|---|---|
| Statements as buttons, with free entry among them | picks one or writes their own | which statement; whether the next run bears on it |
| Short pop-up question | one tap or a few words | the choice |
| "I think…" / "I wonder…" with a sentence starter | completes a sentence | that one was made, and when |
| Fill-in frame: "If I increase ____, then ____ will increase/decrease" | chooses variable, outcome, direction | the whole prediction, against the next run's outcome |
| Chained frame: "____ makes ____, which makes ____" | builds a two-link account | number of links; dimensions named |
| Interaction frame: "____ matters more when ____" | names a condition | that two factors are linked |
| "because ____" (open) after any of the above | writes a reason | nothing; this is the part a model reads |

### 7.1 Near-term aspiration: the family as holders of rival ideas

Added 2026-11-20 at the owner's direction (decision 15). Aspirational but near-term:
ahead of section 9, behind the first pass.

The avatar family (`docs/design/family/`: five robot siblings of Hazbot, designed as
wordless characters who arrive as a group and hold up signs with their ideas; paused,
nothing built in 3D) becomes the carrier for rival hypotheses, predictions and
explanations. Each sibling holds one idea on a sign. The student responds to the
ideas, and each kind of response is a different piece of reasoning. Because the ideas
belong to the siblings, a student can disagree with one, or be wrong alongside one,
at low stakes — which fits the companion principle that Hazbot is a thought partner
and not someone to answer to.

**The interactions the owner named**

| Interaction | The student | And must supply |
|---|---|---|
| Adopt as hypothesis | picks one sign to agree with before investigating | a justification ("because ____") |
| Adopt as explanation | picks one sign to agree with after investigating | evidence for it |
| Contradict | picks one sign to disagree with | evidence that counters it |
| Distinguish | picks two or more signs | an experiment that would tell them apart |

**Further interactions proposed by this session (the owner expected "several more")**

| Interaction | The student | And must supply |
|---|---|---|
| Match | is shown a run (their own, or later a saved one) | which sign that run supports, and which it does not bear on |
| Rank | orders the signs by how well the evidence so far supports them | the evidence behind the top and bottom placements |
| Repair | edits a sign's wording until they would agree with it | what they changed and why |
| Combine | says two signs are both right | the condition under which each holds ("____ matters more when ____") |
| Change my mind | keeps their chosen sign | what result would make them drop it |
| Not testable here | flags a sign the simulation cannot settle | what the simulation leaves out, or what other evidence would be needed |
| Respond to a switch | sees a sibling change its sign after a run | whether that change was warranted by the run |
| Add a sign | writes their own idea for an empty-handed sibling | (it then enters the set like any other) |

Every response is checkable in part by code — which sign, which run cited, whether
the proposed experiment actually varies what separates the two signs — and in part
only by reading the free text.

**Where the signs' ideas come from** (in order of readiness): authored per task from
ideas students are known to hold (the Task 25 explanation codebook; misconceptions
named in the Teacher Edition, such as fire spreading faster downhill); the student's
own earlier statements; later, ideas drawn from classmates or proposed by a model.
At least one sign per set should be defensible and at least two should be genuinely
in tension, so that "distinguish" has work to do.

**Ties to the skills frameworks, practices and warrants**

The NGSS column was corrected on 2026-11-20 from the owner's "Science and Engineering
Practices — Assessment Research" notes (`docs/research/pedagogy/11-science-practices.md`).
The other columns are this session's first draft. Practice numbers: 1 asking
questions; 2 using and evaluating models; 3 planning and carrying out investigations;
4 analysing and interpreting data; 6 constructing explanations; 7 arguing from evidence.

| Interaction | Critical thinking | Problem solving | NGSS practice | Kind of warrant (after Ault) |
|---|---|---|---|---|
| Adopt as hypothesis | logical warrant | frame; represent and predict | 3 (directional hypothesis); 2 (using a model to predict); 1 only for the student's own framing in "because" | — |
| Adopt as explanation | evidence evaluation; logical warrant | adapt, evaluate and generalise | 7 and 4 first; 6 only for the student's own linking reasoning | controlled comparison, or converging lines |
| Contradict | counterargument; evidence evaluation | explore and diagnose | 7; 4; 3 when a new run is made to get the counter-evidence | controlled comparison |
| Distinguish | counterargument; logical warrant | plan; execute and monitor | 3, with planning and carrying out recorded separately; counts only if the student composes the plan | controlled comparison |
| Match | evidence evaluation | execute and monitor | 4; 7 (identifying what is and is not evidence) | reasoning back from an outcome |
| Rank | evidence evaluation; uncertainty | adapt, evaluate and generalise | 7; 4 | converging lines |
| Repair | revision | adapt, evaluate and generalise | 6 (revising an explanation) | linking dimensions |
| Combine | revision | adapt, evaluate and generalise | 6 (relationships between variables); 3 (multi-variable investigation) | linking dimensions |
| Change my mind | uncertainty; revision | plan | 7; 3 (stating in advance what result would matter) | — |
| Not testable here | uncertainty | frame | 2 (a model's limitations); 1 (whether a question is testable) | analogy and its limits |
| Respond to a switch | evidence evaluation; revision | adapt, evaluate and generalise | 7 (evaluating given reasoning); 4 (impact of new data) | — |
| Add a sign | logical warrant | frame | 1; 6 — the only student-generated idea in the set | — |
| The "Right now, I think" box (7.2) | revision | represent and predict; adapt | 6 mainly; 2 and 3 when written before a run; 7 when a revision follows evidence | — |

Rules the owner's practices notes impose on all of this:

1. **No generic practice score.** A practice is reported only as use tied to a core
   idea (here ESS3.B, natural hazards), a crosscutting concept and a grade band, with
   the specific NGSS Appendix F element named. A practice name alone is not reportable.
2. **Say "using and evaluating models", not "developing".** A fixed simulation
   affords no model development.
3. **Record where each idea came from:** a sibling's sign, the student, or a sign the
   student edited. Responding to a supplied rival shows *evaluating* a rival, not
   raising one; supplied alternatives count as assistance.
4. **Claims about argument are about individual argument only.** Peer critique is not
   established by a student working with an avatar.
5. **Which practices are tractable:** 3 and 4 are rich in traces; 6 needs
   elicitation; 7 only in selected individual aspects; 2 conditionally; 1 as support.
6. **Help states:** the notes split "prompted" into neutral and content-cued, and
   have no counterpart for `cued` or `revealed`. The assistance-state values of
   section 4.1 therefore become: `unaided`, `cued`, `revealed`, `prompted-neutral`,
   `prompted-content`, `told`, plus `unaided-after-support`.
7. **Forecasting by repeated runs** touches elements of practices 3 and 4 (number of
   trials; statistics) that no sign interaction reaches; it needs its own evidence.

The notes hold no catalogue of teacher moves and no levels within a grade band; the
only levelled rubrics in the collection are for modelling and for
claim–evidence–reasoning. Their two worked teacher cards follow one pattern, adopted
here: a local claim, what needed support, what is unresolved, one next evidence
opportunity, and an explicit statement of what is not being claimed.

**The ultimate purpose: evidence and next steps for the teacher**

- For each student, per skill dimension and practice: a narrow claim, the linked
  evidence (which sign, which run, what they wrote), the assistance state it was
  produced under, how many opportunities there have been, and what evidence is still
  missing. Growth is shown as change in these over opportunities, never as one score.
- For the class: which ideas are widely adopted, which contradictions students could
  not support, which interactions few students can yet do unaided.
- Suggested supports the teacher can provide, to one student or to the class, chosen
  from where students are — for example a whole-class discussion of two signs the
  class is split on, or a small-group prompt to design the distinguishing experiment.
- Constraints carried over: no correct/incorrect verdicts shown to students; short;
  always pointing back to the model; "not observed" kept distinct from "low".

**What this asks of the first pass:** nothing new to build, but the evidence record,
the assistance state and the prediction-and-"because" inputs must be shaped so that a
sign is simply a prediction or explanation with an owner other than the student.

### 7.2 The standing "Right now, I think" box

Added 2026-11-20 at the owner's direction (decision 16). To arrive "pretty soon" in
development: after the first prediction inputs, before the family signs.

- **A standing box, always present on the page:** "Right now, I think ____" with a
  "because ____" section beneath it.
- **The student can change it at any time.** Every version is kept, with when it
  changed and what had just happened (the run, the support, the question) — a record
  of how their thinking evolved.
- **Possibly a "maybe" box below it,** for ideas held but not committed to.
- **Ultimately the boxes hold multimodal evidence,** not only words: placeholders for
  experimental runs, points within runs, graphs, snapshots and the like. This joins
  the saved-and-replayable-runs aspiration in section 9.

What it does for the engine:

- It **is** the "current claim" of section 4.3, stated by the student instead of
  inferred, so every move can be read against it.
- It supersedes one-off prediction prompts as the main carrier: a prediction before a
  run is an edit to this box, and the fill-in frames of section 7 become ways of
  filling it.
- Its history is direct evidence for revision (critical thinking), for adapting and
  evaluating (problem solving), and for whether a change of mind followed evidence.
- A family sign (section 7.1) that a student adopts is copied into this box; a sign
  they are unsure of can go into "maybe".
- The "maybe" box is the natural home for holding more than one explanation at once.

What it asks of the first pass: the prediction and "because" inputs of step D are
built as this box from the start — one current statement with a version history —
and each evidence slot is a typed reference (run, point in run, graph, snapshot) that
can stay empty until those exist.

## 8. What stays unknown

- Levels or a progression for the reasoning axis.
- Which dimensions matter most on which task, by the curriculum designers' account.
- Whether practising single-variable isolation helps or hinders multi-factor reasoning here.
- Whether pushed, avatar-delivered support helps or irritates; no data exists for it.
- What each preset contains (`upstream/wildfire-model/src/presets.ts` is unread).
- How the questions on our page relate to the Activity Player's own (decision 1 defers this).
- How this relates to Concord's "Hazbot v2 design" work (conversational-model test
  planned for December 2026; two design cycles January–May 2027). Contact with that
  team is the owner's decision; this repo's standing rule is not to make the work
  visible to Concord.
- Sam Gweon's framing for v2, not found in Drive.

## 9. Next-level aspirations (set aside; not first pass)

From the deck "V2. AI-wildfire.pptx" (Amy Pallant, 2026-07-30; text in
`docs/inputs/2026-11-19-evolving-activity-deck.txt`):

- An opening phenomenon, and the simulation gated until the student has framed a
  question or written a hypothesis.
- The partner introduces itself and says what it can and cannot do.
- Freeze the simulation and annotate over it; the partner reads the annotation.
- A notebook of saved snapshots and annotated runs; pick the final ones and write about them.
- A storyboard as the final product: annotated snapshots, answers gathered along the
  way, and a claim–evidence–reasoning prompt.
- A collection data table built across runs.
- Sharing the storyboard with a teacher; a generated report for the teacher.

From the owner, 2026-11-20:

- **Saved and replayable runs.** The student can save individual simulation runs,
  replay them, keep them for reference, and use a run — or a point within a run — as
  evidence for an argument. The owner has software patterns and architecture examples
  to examine and borrow from when this is reached.

From Concord's documents, unbuilt:

- An exploration meter and a parameter-space picture of what has been tried.
- "Epistemic care": Hazbot as a novice the student looks after, earning accessories.
- A teacher view; a learning card with evidence, opportunities and supports.

Design consequence for now: the evidence record should already store enough per run
(setup, sparks, outcome, and where the upstream allows, a restorable state) that
saved runs can be built on it later without a migration.

## 10. Proposed build sequence (for discussion; not a governing plan)

First pass covers two causal pages — drought (rule-set 23) and terrain (rule-set 25) —
because drought has per-run data for 852 students on disk to replay against.

| Step | What | Rests on |
|---|---|---|
| A | Contracts: actor and assistance state on evidence; view-tier open/close graph; ladder and intent types | Units 2, 7 |
| B | Graph reach: anchors, open/close with actor, graph state; pointing by reading the drawing; patch `0003` | Units 0, 8, 10 |
| C | Facts: run history, paired runs, coverage, outcomes, what was seen; replay test against the 852-student data | Unit 7 |
| D | Page inputs: prediction and "because", selectable statements, claim and explanation, each emitting evidence | Units 3, 9 |
| E | Learner state: both axes, current claim, noticing, persistence | C, D |
| F | Support ladder runtime: rungs, uptake tests, climb, fade, budget | A, B |
| G | Causal policy for the two pages; elicit-first; forecasting and mitigation defined, not built | E, F |
| H | External-source interface: snapshot out, intent or actions in; recorded-response mode | G |
| I | Offline replay: how often each trigger would fire across the 852 students | C, G |

How this meets the outlined Units 12–18 of the avatar plan: Unit 12 (rules source)
becomes a fact provider inside step C; Unit 13 (covers, coverage) splits between C
and F; Unit 15 (onboarding) becomes a script over the ladder; Unit 16 (student
marking) moves to section 9; Unit 17 (surface inputs, inquiry arc) is step D;
Unit 18 (model source) is step H. None of Units 12–18 is started by this document.

## 11. Options considered and closed

- **A conversational model as the driver.** Closed for the first pass: Concord's own
  frame, the October analysis and the owner's architecture all put diagnosis in code
  and use a model to read and phrase. The model remains a participant (section 4.6).
- **The engine inside the simulation.** Closed by decision 1: it could not see
  predictions, answers or returns to the simulation.
- **Restoring certainty items.** Closed by decision 2.
- **Escalation ending in demonstration.** On hold by decision 4.
- **Our own overlay drawn on the graph.** Closed: breaks the rule that the simulation
  renders everything shown inside it; patch `0003` does the same job within that rule.
- **One score per durable skill.** Closed: the owner's research notes reject it.
- **Systems thinking as a fifth dimension.** Closed after reading Pyle (2008): it is
  the linking of the other dimensions.
