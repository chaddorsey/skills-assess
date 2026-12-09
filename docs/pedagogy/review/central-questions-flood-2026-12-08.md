# Flood central questions, one per activity — PROPOSED, NOT APPROVED

Written 2026-12-08 by plan 020 unit Q0 (Claude Opus 5.5), worktree `/Users/chaddorsey/.hazbot-worktrees/q0`, branch
`q0`, cut from `flood-engine` at `97d5451`. Docs only: no code, no data file, no script reads this sheet.

**State (read this first).**

- **PROPOSED, NOT APPROVED.** Nothing on this sheet is shown to a student. Every question below is a draft for the
  owner. Plan 020 unit Q1 may show a question only after the owner approves it here (plan 020, "Units", item 5, and
  the last line of that section: "Q1 needs ... the drafted questions approved before it shows a question to a
  student").
- The governing doc is `docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md` (section A, "The central
  question", and section "Owner's answers (2026-12-08, verbatim)"). Where this sheet and the plan differ, the plan wins.
- To approve: fill in each activity's `Owner:` line with `approve`, `approve alternative <n>`, or `change:` followed by
  the wording wanted. Do not change anything else.

## What a central question is (from plan 020, so this sheet stands alone)

The owner's request, verbatim (plan 020, "The owner's request"):

> Let's start by creating a new affordance -- the central question. We want to be able to hold a driving question front
> and center at any given time. For activities, this will often be a question that the activity page itself poses. ...
> The goal with the activity pages is to help nudge the learner toward the general goal of each section without driving
> them directly toward it.

The owner's answers, verbatim (plan 020, "Owner's answers"), items 1 to 3:

- "1) Yes, one per activity -- pages may generate sub-claims (or may not be relevant at times, depending on the
  situation)"
- "2) ... can add sub-questions as well as claims" (in full: "Agreed, no for now, but can add sub-questions as well as
  claims, and can optionally attach claims to sub-questions if they exist")
- "3) Claims are the student's to adopt and support with evidence -- only claims the student attaches will show under
  the question"

What follows from them for this sheet:

- **One question per activity, five in all.** Every page of an activity shares it. A page does not override it.
- **The student cannot edit it** on an activity page (for now). The student may add sub-questions and claims in the
  notebook. So the "example sub-questions" below are illustration only: they show the space a question opens. They are
  **not** words a student is shown, and they are not offered for approval.
- **Nothing is pre-filled under the question.** The "statements a student could adopt" lists below only show that
  evidence exists for each question in the approved statements table. They are not shown under the question.

## Criteria every draft was held to

1. **Nudge, not drive.** It names the goal of the activity. It does not name the answer (for example "pavement makes
   floods worse") or the procedure (for example "change one setting at a time").
2. **Answerable with Flood Explorer runs**, or the sheet says plainly where the model cannot answer it and which of the
   activity's other materials (photos, maps, videos, the Lab water model) do.
3. **Grade 6–8 reading level, one sentence, about 15 words or fewer**, using only words the activity itself uses.
   Word counts are given in brackets.

## Sources (where everything on this sheet comes from)

| What | Where |
|---|---|
| Activity and page text, quoted by line | `docs/pedagogy/flooding-model/PAGES.md` (generated from Concord sequence 678; activity headings at lines 9, 561, 1047, 1393, 1849) |
| The module's guiding question | PAGES.md line 111: "How might river flood risks and impacts change over the next 100 years?" (repeated at line 2151 as "How will flood risks and impacts change over the next 100 years?") |
| Learning points LP-F-* and each simulation page's learning points | `docs/pedagogy/flooding-model/LESSON.md` lines 11–35 (definitions) and the "Learning points" line under each page (lines 59, 94, 129, 168, 208, 243, 278, 311, 345) |
| Statements ST-F-*, their pages | `docs/pedagogy/store/authored/statements-flood.json` (43 statements; ST-F-040 is reserved and held, not in the file). Review history: `docs/pedagogy/review/flood-statements.md` and the additions sheets of 2026-12-03, 2026-12-05 and 2026-12-07 |
| Which pages the app has, per activity | `apps/activity/src/curricula/geo-flood-678/index.ts`, `FLOOD_PAGE_ORDER` = a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4, a5p5 (the nine pages that embed the Flood Explorer). The Lab water model pages a2p5 and a3p2 are companions on the open page only (same file, `companions`) |
| Which map each page uses | `apps/activity/src/curricula/geo-flood-678/open-pages.ts`: past a1p7, a2p1, a2p6; present a3p4, a4p5, a4p7, a5p2; future a5p4, a5p5 |
| What the model can display | `docs/sims/flooding-model/INVENTORY.md` (water drawn more opaque where deeper, line 306; per-cell depth and flux, line 346; no display of how fast water moves) |

**Page map, by activity** (app pages are in bold; the others exist in PAGES.md only and have no Flood Explorer):

| Activity | App pages (Flood Explorer) | Other pages in PAGES.md |
|---|---|---|
| 1 Go with the Flow | **a1p7** | a1p1–a1p6, a1p8, a1p9 (a1p10 summary) |
| 2 Here Comes the Flood | **a2p1**, **a2p6** | a2p2–a2p5 (a2p5 is the Lab water model), a2p7 (a2p8 summary) |
| 3 Permeability Problems | **a3p4** | a3p1–a3p3 (a3p2 is the Lab water model), a3p5, a3p6 (a3p7 summary) |
| 4 Flood Hazards | **a4p5**, **a4p7** | a4p1–a4p4, a4p6 (a4p8 summary) |
| 5 Future Floods | **a5p2**, **a5p4**, **a5p5** | a5p1, a5p3, a5p6, a5p7 (a5p8 completion) |

## Rejected for all five (so they are not re-proposed)

- **The module's guiding question on every activity** (PAGES.md line 111). Rejected: the owner chose one question per
  activity (answer 1), and a question shared by all five would not name any one activity's goal. Plan 020's best guess
  for Q-A1 kept the module question as "a small line above"; whether it shows is Q1's to settle, not this sheet's.
- **The page titles as questions** ("Can you protect everyone?", A4P7, line 1773; "What ways are floods changing over
  time?", A1P8, line 441). Rejected: each names one page's task, not the activity's; and "Can you protect everyone?" is
  a yes/no question whose expected answer ("no") is the activity's conclusion, so it drives.
- **Questions that name a Flood Diamond factor as the cause** ("How does permeability affect floods?", "Why does a high
  water table cause floods?"). Rejected: naming the factor hands over the answer the activity builds toward, and
  "permeability" is a word the student meets inside the activity, not before it.
- **Procedural questions** ("What happens when you change only the Amount of Rain?"). Rejected: they name the
  procedure (control of variables, LP-F-R3), which the owner's "without driving them directly toward it" rules out.
- **Two-part or long questions above about 15 words.** Rejected by criterion 3.

---

## Activity 1 — Go with the Flow (PAGES.md line 9)

**Drafted question:** Why do some places along a river flood while others stay dry? [12 words]

**Alternatives:**

1. When a river floods, where does the water go, and why there? [12 words]
2. Which places near a river flood first, and why? [9 words]

**Basis.**

- The activity asks the same thing three times in its own words: A1P3 line 165 ("Why do you think some areas of the land
  flooded and not others?"), A1P8 line 465 ("Using topography, explain why some areas along the river flooded and not
  others."), A1P7 line 401 ("More than one area on the map flooded. Explain why these areas flooded in addition to the
  one you predicted."). The draft drops "topography", which is the answer the activity builds toward (A1P8 line 447:
  "topography is a very important factor in determining which areas will flood").
- A1P6 lines 325 and 337 (predict which area floods first; explain from the slope of the land) and A1P5 lines 265 and
  275 (which zone is most likely to flood).
- Learning points: LP-F-C2 (floods become hazards for people close to the river and at or below its elevation), LP-F-C4
  (factors influencing flooding), LP-F-P1, LP-F-P3 (a1p7's list, LESSON.md line 59).

**Answerable with the model?** Yes. On a1p7 one prescribed storm (heavy, long, medium water level, PAGES.md line 383) on
the past map shows which areas flood and which stay dry, on the map and in the 3D view. A1P8 and A1P9 (photos of the
Missouri River, the US flood-trend map) carry the "will it flood again" and "why do flood sizes change" threads, which
the model does not answer on this page.

**Pages it covers.** a1p7 (the only app page), fully. Of the other pages, a1p3, a1p5, a1p6 and a1p8 bear on it directly.
**Pages that may not bear on it:** a1p9 (flood size changing over 100 years, line 537) points ahead to Activity 2; a1p4
(the Flood Diamond's four factors) introduces the module; a1p1 and a1p2 are the survey and the introduction.

**Example sub-questions a student might add (illustration only, not shown):**

- Does the water spread out more where the land is flat?
- Would the same places flood in a smaller storm?
- How long do the flooded places stay underwater?

**Statements a student could adopt as claims** (by id; all have page a1p7 in the store unless noted):

- Bear directly: ST-F-001, ST-F-002, ST-F-004.
- Support the reading of evidence: ST-F-003 (reading the most acres from the graph).
- On the page but about how long, not where: ST-F-009, ST-F-032, ST-F-042.
- No page (Lab water model): ST-F-043 (rain reaches the river from the land around it), which bears on A1P4 line 221.

**Best guess:** the drafted question. It is the activity's own question, asked three times, with the answer word taken
out. Alternative 1 is as good and slightly more open; alternative 2 narrows to "first", which only a1p6 asks.

Owner:

---

## Activity 2 — Here Comes the Flood (PAGES.md line 561)

**Drafted question:** What causes floods to be different sizes? [7 words]

**Alternatives:**

1. What makes one flood bigger than another? [7 words]
2. What makes a flood bigger, or more likely to happen? [10 words]

**Basis.**

- The drafted question is the activity's own, verbatim: A2P2 line 649, "What causes floods to be different sizes? ... In
  this activity, you will explore precipitation and water table in the Flood Diamond, and how these two factors
  influence the extent (size) of flooding measured in acres."
- A2P1 line 571 ("investigate how precipitation affects the size of floods"; "The size of flooding is measured by the
  total flooded area, shown on the graph"); A2P6 line 919 ("how starting water levels affect the likelihood of
  flooding"); A2P7 line 999 (three factors "influence the likelihood of flooding").
- Plan 020 section A uses "What makes a flood bigger?" as its example of a nudging question; alternative 1 is close to it.
- Learning points: LP-F-C4, LP-F-P3, LP-F-P4, LP-F-R3 (a2p1, LESSON.md line 94); LP-F-C4, LP-F-C6, LP-F-P1, LP-F-P2,
  LP-F-R1 (a2p6, line 129).

**Answerable with the model?** Yes for size: on a2p1 the student varies Amount of Rain and Storm Duration, and on a2p6
the Starting Water Level, and reads the size from the Total Flood Area graph (acres). **Not** for how often: the
"500-year flood" pages (A2P2 lines 645–675, A2P7 lines 1003–1025) are about how likely a flood of a given size is, which
no Flood Explorer run shows (the statements for them have no page; see below). The national maps (A2P3) and the gauge
video (A2P4) are also outside the model. Alternative 2 adds "more likely" to cover those pages, at the cost of a question
the model answers only in part.

**Pages it covers.** a2p1 and a2p6, both directly. Of the other pages, a2p2 (where the question is posed), a2p3
(precipitation and flood size, line 753), a2p5 (the Lab water model: the water table) and a2p7 bear on it.
**Pages that may not bear on it:** a2p6's risk question (line 963, "highest risk of flood damage") is about risk, not
size; a2p4 (gauges help communities) is about monitoring.

**Example sub-questions a student might add (illustration only, not shown):**

- Does a long storm matter more than a heavy one?
- Why did heavy rain not flood the land when the storm was short?
- Does wet ground before the storm change the size of the flood?
- Can a big flood happen twice in a few years?

**Statements a student could adopt as claims:**

- a2p1: ST-F-005, ST-F-006, ST-F-007, ST-F-008, ST-F-009, ST-F-032, ST-F-042.
- a2p6: ST-F-010, ST-F-011, ST-F-034; and ST-F-012, ST-F-013 (risk; they bear on the risk question more than on size).
- No page (non-simulation pages A2P2, A2P7): ST-F-037, ST-F-038, ST-F-039, ST-F-041 (how often floods of a size come).
- No page (Lab water model, a2p5): ST-F-044.

**Best guess:** the drafted question. It is the activity's own words, it fits both app pages, and the model answers it.

Owner:

---

## Activity 3 — Permeability Problems (PAGES.md line 1047)

**Drafted question:** How does a town growing into a city change its floods? [11 words]

**Alternatives:**

1. How do new buildings and roads near a river change its floods? [12 words]
2. When Silverton became Silver City, what happened to its floods? [10 words]

**Basis.**

- A3P1 line 1075: "How do you think the additional buildings and roads near the river have changed flooding in the city?"
  (alternative 1 is its short form). A3P3 line 1183: "Would the likelihood of flooding increase as a result of the
  development of urban areas in Silver City?" A3P4 lines 1195–1197: "Silverton became Silver City! ... you will
  compare flooding events between Silverton and Silver City under the same rain conditions."
- The draft does not say "permeability" or "pavement" (the answer, A3P2 line 1099, A3P6 line 1347) or "more" (the
  direction). "Its floods" leaves open both how much floods and how long (A3P4 lines 1223 and 1237).
- Learning points: LP-F-C2, LP-F-C4, LP-F-C5, LP-F-C6, LP-F-C7, LP-F-P2, LP-F-R2, LP-F-R4 (a3p4, LESSON.md line 168).

**Answerable with the model?** Yes: on a3p4 the student runs the present map (Silver City) under the storm the page
gives (heavy, long, high, line 1217) and compares it with the past map's snapshot (Silverton, line 1211) or a past-map
run, reading acres and days flooded. Why it happens (rain cannot soak into pavement) is shown best by the Lab water model
(a3p2, line 1109), which the Flood Explorer's permeability map layer only hints at. Flash floods (A3P5) and green space
(A3P6) are from a video and a photo.

**Pages it covers.** a3p4, directly. Of the other pages, a3p1, a3p2 (Lab), a3p3, a3p5 and a3p6 all bear on it.
**Pages that may not bear on it:** a3p4's Route 8 question (line 1281, how a flooded road affects people) and its risk
question (line 1249) are about the people affected, which the draft reaches only through "its floods". a3p6's
fill-in-the-blank (line 1369) gathers all four factors and reaches past this activity.

**Example sub-questions a student might add (illustration only, not shown):**

- Does the city flood for longer than the old town did?
- Where does the rain go when it lands on a parking lot?
- Are more people in danger now, or is the flood bigger too?

**Statements a student could adopt as claims** (all have page a3p4 unless noted):

- Bear directly: ST-F-014, ST-F-015, ST-F-035; ST-F-016 (more people versus a bigger flood).
- About the people affected: ST-F-017, ST-F-033.
- About how sure the student is: ST-F-018.

**Best guess:** the drafted question. Alternative 2 ties it to the model's maps, which helps on a3p4 but reads as about
one place, while a3p1 (Kansas City) and a3p6 (St. Louis) are about real cities; alternative 1 names buildings and
roads, which is close to naming the cause.

Owner:

---

## Activity 4 — Flood Hazards (PAGES.md line 1393)

**Drafted question:** How can people protect a town from floods, and what could go wrong? [13 words]

**Alternatives:**

1. What harm can floods do, and how can people reduce it? [11 words]
2. Who can a town protect from a flood, and who is left out? [13 words]

**Basis.**

- The activity's own aim, A4P1 line 1419: "you will investigate the hazards and impacts that floods bring to people living
  near rivers and ways people have attempted to prevent some of the worst damages and impacts." A4P4 line 1595 ("You
  may be wondering if there is any way to protect people and their communities from the dangers of flooding. There
  are!"); A4P5 line 1637 (where to place levees; "you cannot build a levee along the entire river"); A4P6 lines 1753–1763
  (Valley Park's levee and Fenton's flood); A4P7 line 1783 ("how the placement of levees affects the level of risk of
  flood damage to communities on both sides of the river").
- "What could go wrong" nudges toward the activity's unintended consequences (A4P6, A4P7) without naming them; it
  does not name levees (the procedure) or say that protection moves water elsewhere (the answer).
- Learning points: LP-F-C3, LP-F-C7, LP-F-P1, LP-F-P5, LP-F-R6 (a4p5, LESSON.md line 208); LP-F-C5, LP-F-C6, LP-F-C7,
  LP-F-P2, LP-F-P5, LP-F-R2, LP-F-R6 (a4p7, line 243).

**Answerable with the model?** Yes for protection and its side effects: a4p5 and a4p7 let the student place up to 10
levees on the present map and compare where the water goes and the gauge readings on both sides of the river. **Not**
for the hazards themselves: the model shows where water spreads and draws it more opaque where deeper (INVENTORY.md
line 306), but it has no display of how fast water moves, so strong currents (A4P3) come from the videos, and the harms
to homes and farms (A4P2) from the photos. Alternative 1 covers those pages but is answered by the model only in its
second half.

**Pages it covers.** a4p5 and a4p7, directly. Of the other pages, a4p4 (levees) and a4p6 (unintended consequences) bear
on it directly. **Pages that may not bear on it:** a4p1 to a4p3 (why people live near rivers; inundation; strong
currents; the benefits of floods, line 1501) set up what is at stake but do not ask how to protect it.

**Example sub-questions a student might add (illustration only, not shown):**

- Which place should the levees protect first?
- Where does the water go when a levee blocks it?
- Can levees on both sides of the river help everyone?

**Statements a student could adopt as claims:**

- a4p5: ST-F-019, ST-F-020, ST-F-021, ST-F-022, ST-F-036.
- a4p7: ST-F-020, ST-F-023, ST-F-024, ST-F-025, ST-F-018.

**Best guess:** the drafted question. It covers both app pages and the two non-simulation pages about protection, and it
leaves "what could go wrong" for the student to find. Alternative 2 is the closest to A4P7's "Can you protect
everyone?", but "who is left out" names the answer (someone is).

Owner:

---

## Activity 5 — Future Floods (PAGES.md line 1849)

**Drafted question:** How might flood risk for Silver City's people change in the next 100 years? [14 words]

**Alternatives:**

1. How might floods change over the next 100 years, and can people keep up? [14 words]
2. Will Silver City's people be safer from floods in 100 years, or less safe? [14 words]

**Basis.**

- The module's guiding question, PAGES.md line 111 ("How might river flood risks and impacts change over the next 100
  years?"), which A5P1 line 1861 and A5P6 line 2151 bring back for this activity. The draft keeps its words ("how
  might", "flood risk", "change", "next 100 years") and sets it in the model's town, so it differs from the module line
  if Q1 shows that line above it.
- A5P3 line 1991 (Silver Metropolis is "a 'future' map for Silver City based on urban growth projected one hundred
  years into the future"); A5P4 line 2015 ("Is the risk of flooding the same in Silver Metropolis versus Silver City?");
  A5P5 line 2101 ("Can people and their communities be protected even when extreme rainfall and urbanization continue
  into the future?").
- The draft does not name the two drivers (extreme rain, urban growth) or a direction ("more", "worse"). "Risk" is the
  module's own word, defined at A2P1 line 569 ("Risk is the likelihood of people and their property being impacted by
  floods").
- Learning points: LP-F-C3, LP-F-C4, LP-F-C8, LP-F-P3, LP-F-R1 (a5p2, LESSON.md line 278); LP-F-C4, LP-F-C6, LP-F-C7,
  LP-F-C8, LP-F-P2, LP-F-P3, LP-F-R4, LP-F-R5 (a5p4, line 311); LP-F-C3, LP-F-C7, LP-F-C8, LP-F-P5, LP-F-R5, LP-F-R6
  (a5p5, line 345).

**Answerable with the model?** Yes: a5p2 (extreme rain and very long storms on the present map), a5p4 (the future map,
Silver Metropolis, against Silver City) and a5p5 (10 levees on the future map in extreme rain) each give runs that bear
on it. **Not** from the model: why rain is getting heavier (warming and water vapour, A5P1 lines 1879–1893), real
floodplains growing (Cedar Rapids, A5P6) and which US regions are changing (A5P7); those come from the graphs and maps.

**Pages it covers.** a5p2, a5p4 and a5p5, directly. Of the other pages, a5p1, a5p3, a5p6 and a5p7 bear on it.
**Pages that may not bear on it:** a5p2's Brookside University question (line 1975) is about one place's impacts; a5p7's
question on why the Southwest's floods shrank (line 2241) runs against the trend and asks about past data, not the next
100 years.

**Example sub-questions a student might add (illustration only, not shown):**

- Will Silver Metropolis flood more than Silver City does now?
- Can 10 levees still protect the most people in extreme rain?
- Which matters more in the future: heavier rain or more pavement?

**Statements a student could adopt as claims:**

- a5p2: ST-F-026, ST-F-009, ST-F-032, ST-F-042, ST-F-017, ST-F-022, ST-F-033.
- a5p4: ST-F-027, ST-F-028, ST-F-015, ST-F-016.
- a5p5: ST-F-029, ST-F-030, ST-F-031, ST-F-028.

**Best guess:** the drafted question. Alternative 1 drops the town and is nearly the module's question, so it would
repeat the line above it if Q1 shows one; its "can people keep up" points at a5p5. Alternative 2 is easier to read but
is a choice between two answers, and "less safe" is the one the activity leads to.

Owner:

---

## The open page (`page=open`): no question drafted

On the open page the student writes the central question (plan 020 section A, "On an activity page the page poses it;
on the open page the student writes it (or picks one)"; the owner's request, "In open exploration, the user will likely
pose it"). No question is drafted for it here. Whether the open page also offers the five activity questions above as
ones the student may pick is open (plan 020 section A says "or picks one"); it is Q1's to raise with the owner, and is
not decided on this sheet.

## Owner's answers (2026-12-08, verbatim) — APPROVED

> Change 3 to "What makes floods change as a town grows into a city?" and 4 to the "What harm..." question. The others are good as your best guess draft. And yes, on the open page, we should supply questions for the student to choose from.

The approved central questions, which supersede the "PROPOSED" state above:

| Activity | Approved question |
|---|---|
| 1, Go with the Flow | Why do some places along a river flood while others stay dry? |
| 2, Here Comes the Flood | What causes floods to be different sizes? |
| 3, Permeability Problems | What makes floods change as a town grows into a city? *(the owner's own wording)* |
| 4, Flood Hazards | What harm can floods do, and how can people reduce it? *(Alt 1)* |
| 5, Future Floods | How might flood risk for Silver City's people change in the next 100 years? |

**The open page:** the student chooses from supplied questions. The orchestrator reads "supply questions" as the five approved questions above. Whether the student may also write their own on the open page is not yet ruled; plan 020 section A says "the student writes it (or picks one)".

**Owner, 2026-12-08, verbatim, on the open page:** "They should also be able to write their own -- that should be the default we urge them to "What question are you exploring?" with a link to "Not sure? Choose a question to investigate" that expands a list of question buttons to click."

The orchestrator reads it this way:
- **The default is to write one's own question.** The open page shows a text field prompted "What question are you exploring?".
- **Choosing is secondary.** A link-styled control, "Not sure? Choose a question to investigate", expands a list of buttons, one for each of the five approved questions.
- **The words are approved.** Both strings are the owner's own wording, so they are APPROVED as given.
