# The geoscience-reasoning frame (materials, time, space, geography, systems) and the engine

Written 2026-11-20 by the orchestrating session. Sections 1–2 report sources; sections
3–7 are this session's analysis and are labelled as such. Nothing here is decided.

## 1. Sources read for this note

- "Hazbot v2 design", Google Doc `1j97_ZkxDOSrvI44Yr9ZWsigxhnIFXWMjM42mVmsQMgo`
  (ISLAND shared drive; created 2026-11-07; edited by Hee-Sun Lee and Amy Pallant;
  last modified 2026-11-19). Tabs "Amy's Earth science reasoning issues" and
  "Inquiry map" read directly on 2026-11-20 through the Docs API.
- The slide deck saved as `docs/inputs/2026-11-19-evolving-activity-deck.txt`
  (source `1na7GxUbYYpAYHLqWp1MZRM7SWeZEF741`; text only, images not captured). Its
  first slide is headed "Amy / Inquiry in Earth science".
  Re-fetched 2026-11-20 as the original file: "V2. AI-wildfire.pptx", owner and
  only editor Amy Pallant, created and last modified 2026-07-30, nine slides,
  unchanged since the text export. It predates the v2 design document by three
  months. Its embedded images are icons and simulation screenshots (one shows the
  shipped Hazbot coach mark, "Step 3 of 3"); they add no content beyond the text.
  The deck names three elements — materials, space, time — not five; "geographic
  facility" and "systems thinking" appear only in the v2 document's tab.
  Slide 2 is a diagram, first reconstructed from shape positions and arrows because
  no renderer was available. The owner then supplied a screenshot of the slide on
  2026-11-20 and the reconstruction matched it: all ten boxes and all eleven arrows.
  The screenshot adds that the word "Interactions" is the only bold text, and that
  the three right-hand labels are drawn in a different colour from the rest:
  - Top row, left to right, joined by arrows: "Identifying factors: Descriptions of
    materials, space, time" → "Interpolations and extrapolations between locations"
    → "Interactions of materials, space and time".
  - Middle row: "Observations" and "Simulations". Arrows run into Observations from
    the first two top boxes, and into Simulations from the second and third; one
    arrow runs from Observations to Simulations.
  - Bottom row: "Interpretations" and "Historical Representations", each with arrows
    from both Observations and Simulations.
  - A right-hand column of three unconnected labels, one per row: "Defining
    Questions", "Method Selection", "Useful solutions".
- Pyle (2008) and Lacchia et al. (2020) were read in full by a research agent on
  2026-11-20 after sections 2–7 were first written; see
  `9-geoscience-reasoning-papers.md` and section 8 below, which corrects this note.

## 2. What the frame says

The tab's claim: Earth science needs a distinctive kind of inquiry because its
processes span large distances and long times and cannot be recreated in controlled
experiments. "Geoscientists navigate within a range of temporal and spatial scales,
incorporate the complexity of Earth systems in their reasoning and develop multiple
working hypotheses." Each task or phenomenon should be thought about along five
dimensions (verbatim):

- "Materials understanding: what substances and features are involved with a phenomena."
- "Temporal reasoning: how the phenomena has changed (the rate of change, length of
  time and uncertainties) and what processes cause those changes over time."
- "Spatial thinking: combine evidence from a wide range of scales, consider where
  phenomena are located, how they are distributed."
- "Geographic facility: place phenomena into a geographic context"
- "Systems thinking: identify feedbacks and interactions between aspects of the Earth
  system and take those into account."

The goal it sets for Hazbot: "to develop a facility with lines of reasoning that
build from the dimensions listed above. Learning to combine multiple sources of
evidence and intertwining multiple lines of reasoning based on the dimensions."
Explaining a phenomenon "means to have a mental model of it". The process of science
"includes creativity, personal experience as well as analysis."

Seven design questions follow, among them: how to help students "go beyond single
process-one step causality"; how to help them "understand why certain evidence is
important and needed while others are not"; and how Hazbot deals "with the idea that
systems concepts develop over time".

The stated disagreement: "What I see in the inquiry map is parsing every student
'move' in a task and how it fits into the inquiry process ... there needs to be ways
of not breaking down the complexity to its smallest parts because we need to be
building greater complex conceptual reasoning. But if you aren't trying to develop
robust geoscientific reasoning but are mostly focused on scientific practice ... then
that is a different type of scaffolding." Hee-Sun Lee's reply: "instead of whether the
focus should be on practice or on systems reasoning, we can discuss where overlaps
exist and build from there!"

The slide deck gives the same frame as a progression. Its rows are: identifying
factors ("Descriptions of materials, space, time"); "Interpolations and extrapolations
between locations"; "Interactions of materials, space and time". Its columns are
structured, guided and open inquiry. The "arriving at solutions" row runs from
"Description of how wind speed affects the spread of wildfires", through
"determination that wind speed affects wildfire spread but interpreting confounding
factors (location of spark for example)", to "Defining possible causal connections,
estimating the multi factor environmental interactions on spread, recognizing that
different portions of simulation behave differently and determine causality."

## 3. The frame applied to the wildfire module (analysis)

| Dimension | Where it already lives in the module | Evidence that students struggle with it |
|---|---|---|
| Materials | Fuel type and moisture; debris from suppression; the fire triangle (content goal W4) | Under 15% reach a two-link explanation on the drought task; "Kids do not know if those are trees or shrubs" (think-aloud) |
| Temporal | Rate against amount (graph slope); how long a fire burns; time for fire to reach a town; acting early with fire lines; decades of suppression; the 100-year framing question | Three of four think-aloud students did not understand slope; nobody opened the graph unprompted; rate-versus-amount is a named confusion |
| Spatial | Shape and direction of the fire front; uphill spread; spark placement; zone boundaries; distance to towns; where to put a fire line | The terrain task's spark-position heuristic was never tuned against student runs; no rule reads position for mitigation |
| Geographic | Photo matching on the drought page; Camp Fire, Los Angeles County, Santa Fe risk map; "risk factors in your own community" | Not measured anywhere in the catalogs |
| Systems | Wind masking the slope effect; grass not producing intense fire even in drought and wind; suppression leading to fuel build-up and bigger fires; drought, climate and succession | The revised test excludes it; no rubric counts interactions; the intensity task is the only one that requires combining factors |

Two observations follow.

- The module's sequence already climbs the deck's ladder: single factors on two flat
  zones, then interactions (intensity), then place and consequence (towns, the
  Concord Wildfire), then extrapolation (severe drought, the future).
- The existing data backs the concern behind the frame. Good simulation practice
  predicts correct claims strongly and explanation quality weakly (best r ≈ 0.32 on
  the drought task). Practice alone has not produced mechanism.

## 4. Where the two views actually differ (analysis)

| | Inquiry map (Hee-Sun Lee) | Geoscience reasoning (Amy Pallant) |
|---|---|---|
| Unit | A move in the inquiry process | A line of reasoning; a mental model |
| Success | Valid evidence generated, transformed and argued from | A richer model: more dimensions, more links, feedbacks |
| Grain | Fine; every step named | Deliberately coarse; complexity kept whole |
| Time span | Within a task | Develops across tasks |
| Canonical causal move | Isolate one variable | Factors "rarely act independently" |
| Student's own experience | Not mentioned | A legitimate input |

Most of this is two descriptions of one thing. Three points are material:

1. **Grain of intervention.** Step-by-step tracking invites step-by-step prompting,
   which a comment on the August Round 2/3 specification already called scaffolding
   "follow the instructions".
2. **Control of variables against interaction.** Isolating one factor is right for a
   causal page and can teach one-step causality if it is all a student ever does.
3. **What counts as progress.** A student can perform every inquiry step and still
   hold a one-link model; a student can reason richly from a single messy run.

## 5. A reconciliation to test (analysis; a proposal, not a finding)

Treat the two as axes of one learner state, not as rival designs.

- **Process axis:** generate, transform, argue — from the inquiry map.
- **Reasoning axis:** which dimensions a student's statement or action engages, and
  how many are linked.

The inquiry map already has the joints. Its "evidence transformation" items are
temporal (slope) and spatial (burned area, direction, zone boundaries). Its
"theory-based reasoning" and "reasoning-limitation" rows are where materials, geography
and systems enter. Amy's question about why some evidence matters is the inquiry map's
"select evidence" step seen from the other side.

For the engine this suggests:

1. **Track finely, act coarsely.** Facts are computed at the grain of moves. The
   policy chooses intents at the grain of a line of reasoning, under a budget per
   page. This addresses point 1 above.
2. **Tag evidence on both axes.** Each evidence item carries its inquiry stage, the
   dimensions it engages, and its assistance state.
3. **Elicitation moves indexed by dimension.** Where did it spread fastest (spatial);
   when did it slow (temporal); what was burning (materials); where would this
   happen for real (geographic); what else changed because of that (systems).
4. **Prediction frames that grow.** One-link frames first ("If I increase ____, then
   ____ will ____"), then chained frames ("____ makes ____, which makes ____") and
   interaction frames ("____ matters more when ____"). This addresses point 2: the
   same control-of-variables run feeds a multi-link statement.
5. **Use the avatar for space and time.** Pointing at the fire front, lighting a
   burned region, directing the view and pointing at the slope of the graph are
   spatial and temporal acts that text cannot do. This is the one place our build
   has something neither view has assumed.
6. **Let the reasoning axis carry across pages.** The process axis resets with each
   task; the reasoning axis accumulates, which matches "systems concepts develop
   over time" and the cross-task learner model both documents ask for.
7. **Two progress readings, reported separately.** Process and reasoning are not
   averaged. This addresses point 3 and fits the durable-skills notes' rule of narrow
   claims with linked evidence.

## 6. What is known and not known

Known:
- The five dimensions, their stated source, the seven design questions, and the
  disagreement in the authors' own words.
- The module's content goals W1–W8 and that they carry no levels.
- That explanation rubrics exist for some tasks and count causal links or valid ideas.

Not known:
- Any level descriptors or progression for the five dimensions.
- Which dimensions Amy considers central to which task.
- What "geographic facility" means operationally in a simulation with fictional towns.
- Whether practising single-variable isolation helps, hinders or does nothing for
  multi-factor reasoning in this module. No data in the catalogs speaks to it.
- How many dimensions students' existing explanations engage. It has not been coded.
- Sam Gweon's framing for v2, which Amy's open comment asks for and which was not
  found in Drive.
- Whether the December test of the conversational model will address this frame.

## 7. What to find out next

1. Read Pyle (2008) and Lacchia et al. (2020).
2. Ask Amy Pallant for a task-by-dimension map and one strong and one weak line of
   reasoning per inquiry type. (Contact with Concord staff about this work is the
   owner's decision; this repo's standing rule is not to make the work visible.)
3. Recode existing explanations by dimension. The Task 25 codebook categories (wind,
   oxygen, heat rising, vegetation access, dryness, space to move, speed, direction)
   map onto materials, temporal and spatial directly; the drought task has 847 scored
   explanations.
4. Test, in the 852-student replay, whether students who ran a fair test wrote
   more-linked explanations than those who did not, as a first read on point 2 of
   section 4.
5. Obtain Sam Gweon's framing when it exists.

## 8. Correction after reading the papers (2026-11-20)

Source: `9-geoscience-reasoning-papers.md` (agent-written; Pyle and Lacchia read in
full from public open-access copies; not re-verified by the orchestrating session).

- **The five dimensions are not all from Pyle (2008).** Pyle ("A model of inquiry
  for teaching Earth science", Electronic Journal of Science Education 12(2)) has
  three: materials, space, time. Temporal reasoning, spatial thinking, geographic
  facility and systems thinking match the SERC/InTeGrate page "Geoscience Habits of
  Mind" (2017), whose wording the v2 tab reuses. The tab's list is Pyle's
  "materials" plus those four habits.
- **The slide deck is Pyle's own table**, minus his "confirmation" column:
  descriptions → interpolation and extrapolation → interactions, crossed with
  structured, guided and open inquiry.
- **Pyle already crosses a process axis with a complexity axis.** His model is three
  stages (question, method, solution) crossed with inquiry levels; complexity is the
  number of dimensions linked (one, two, many), and he states it is independent of
  inquiry level. Systems thinking sits at the top of that ladder, as links between
  dimensions, not as a fifth dimension beside the others. This supports section 5's
  two-axis proposal and changes one detail of it: model systems thinking as the
  number and kind of links between materials, space and time.
- **Control of variables is legitimate inside a simulation by Pyle's account.** He
  says direct manipulation is rare in Earth science and gives it a home in models,
  naming simulation models first. He also stresses multiple working hypotheses,
  reasoning backwards from outcomes to causes, analogy with stated limits, and
  discussing a model's limits. Those are candidate engine moves the inquiry map
  mostly lacks (it has one "reasoning-limitation" row).
- **Neither paper supports "do not decompose inquiry into steps".** Pyle decomposes
  inquiry himself and reports that students needed guided interpretation. The grain
  objection in section 4 rests on the team's own experience, not on this literature.
- **Neither paper supplies levels, rubrics or a validated progression.** Pyle is
  conceptual, with no data. Lacchia et al. is a science-communication study of 62
  Irish adults (24 geoscientists, 38 not) using sketches and ratings; it says mental
  models include feeling and local knowledge, and says nothing about students,
  instruction or systems.

Section 6's "not known" list stands, with one item settled (the source of the frame)
and one sharpened: there is still no progression for these dimensions other than
Pyle's count of dimensions linked.

Section 7 item 1 is done. Unread works the papers lean on are listed at the end of
file 9.

## 9. Second correction, after Ault (1998) and Frodeman (1995) (2026-11-20)

Source: `10-ault-frodeman.md` (agent-written; both papers read in full from PDFs the
owner supplied; not re-verified by the orchestrating session). Its section (e) lists
23 proposed changes to this note; they have NOT been applied here. The main points:

- **Both are philosophical essays about historical geology**, with no data, students,
  levels or rubrics. They bear most on the module's real-fire, town-risk and
  simulation-to-world steps, and least on the controlled causal pages.
- **"Lines of reasoning" does not mean dimensions.** Ault's "lines" are independent
  routes of evidence that converge on one claim. Frodeman uses the phrase once, for
  types of argument. Neither organises reasoning by materials, time, space,
  geography and systems. So the v2 tab's goal — lines of reasoning "that build from
  the dimensions" — joins two ideas its sources keep apart.
- **Ault keeps control of variables** as the criterion for experiment and asks for a
  second, equally rigorous set of criteria for historical inquiry. His five:
  constraining ambiguity when comparing cases; independent, converging lines of
  inquiry; categories that carry causal theory; extrapolating systems through time;
  integration across scales.
- **"Do not decompose inquiry" is not supported as stated.** What is supported is
  narrower: no domain-general process list; no cookbook method; do not judge a move
  apart from the student's current idea of the whole; judge claims by criteria, not
  by steps completed. Both authors decompose reasoning themselves.
- **Frodeman on models:** laboratory and computer models are repeatable, but how they
  bear on a particular real case is uncertain. That is the simulation-to-world
  judgement the inquiry map holds in its single "reasoning-limitation" row.

Consequences for section 5's proposal, to be worked into the engine requirements:

1. The reasoning axis needs a second component beside "dimensions linked": the
   form of warrant a student uses — a controlled comparison, converging independent
   evidence (map view, graph, repeated runs, real-fire photos), reasoning back from
   an outcome to its cause, analogy between simulation and real fire with its limits.
2. Record the student's current claim or prediction, so that each move is read
   against it. This is the strongest argument yet for the pre-run prediction and the
   "because" statement, and it answers the grain objection in its supported form.
3. Treat control of variables as one criterion among several, applied where the
   task is causal — which the three-policy decision already does.
4. A candidate level, untested: the number of independent lines of evidence cited
   for one claim.
