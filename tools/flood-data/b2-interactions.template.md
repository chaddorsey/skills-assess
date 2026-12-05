# B2: interaction features and interaction types (aggregates only)

Plan 015, unit B2 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`, with the owner's direction
of 2026-12-05 on evidence from unfinished runs). Written 2026-12-05. **Generated** by `tools/flood-data/b2-types.py` from
`tools/flood-data/b2-interactions.template.md`; edit the template, not this file. Aggregates only: no id, no student
text, a count of 1 to 4 written "fewer than 5"; a column whose header ends in " (n)" is a count column. Findings are
tagged **measured** or **inferred**. No answer text was read.

## 1. Method

| Step | Where |
|---|---|
| Features, per student and placement | `apps/activity/src/sims/flooding-model/data-replay/b2-features.test.ts` (gated on `HAZBOT_FLOOD_DATA`; needs B1's outputs) writes `analysis/b2-out/features.csv` on the data side |
| Types, clustering, stability, this document | `python3 -I tools/flood-data/b2-types.py` (standard library only) writes `analysis/b2-out/types.csv`, `b2-aggregates.json` and this file |

The unit of analysis is the **student-page**: a student with any event on a Flood Explorer placement ({{studentPages}} student-pages,
{{students}} students). Denominators:

{{denoms}}

**How features are computed (in our facts' vocabulary).** From the converted record (B0) of the page, in time order:

- **Runs** are flood's lifecycle runs (`run-lifecycle.ts`, as the facts fold counts them, across visits): started,
  completed (natural end), abandoned (Restart or Reload), left open at the end of the record.
- **Settings of a run** are its Start payload read by our facts (`floodRunData.readSetup`, `floodRunSettings`: rain,
  storm days, water level, time period, levees at start). **Consecutive pairs** compare each started run with the one
  before, with the facts' own `floodDifferences`: none (a repeat), exactly one, several, or unknown (an empty-parameter
  Start). **Factors varied**: the settings that differ in any consecutive pair. **One-factor pairs anywhere**: pairs of
  runs (any two, not only consecutive) that differ in exactly one setting, among all runs started, the L1 runs
  (completed), the L2 runs (completed plus cuts with an outcome) and the L3 runs (completed plus cuts past the peak;
  B1-replay.md section 2). **Distinct set-ups**: distinct (rain, storm, water, any levee) among runs with known settings.
- **Cut point of abandoned runs** (from B1's per-student output): no outcome; cut before the first flooding (the hour is
  before the first hour the same page and settings exceed 1 acre, on the reconstructed curve); cut while flooding but
  before the peak; cut past the peak; cut after the rain stopped; more than 1 acre flooded at the cut.
- **Displays**: `SidePanelTabChanged` to graph, to a gauge, to maps; `MapLayerChanged`; `TimeSliderChanged`. Each event
  is placed **before the first run** (no run started yet on the page), **during a run** (a run open), or **after a run**
  (between or after runs). The graph tab is the tab every page opens on, so reading the graph needs no event.
- **Pauses**: `SimulationStopped` while a run is open; with an outcome; past the peak (outcome hour at or after the key's
  peak); with more than 1 acre flooded. **Resumes**: a Start while a run is open. **Open run paused past the peak**: the
  run left open at the end of the record had been paused past its peak.
- **Levees**: `LeveeAdded`, `LeveeRemoved`, re-placed (a removal followed by a placement before the next run starts);
  runs started with levees in place; completed runs with levees (the facts' levee set).
- **Times** (device clock, seconds): wall time on the page (sum over visits of last event minus first); from the first
  event of the visit holding the first run to that run's Start; from the last run's end (or its Start, if left open) to
  the last event of that visit.
- **Visits**: page visits as B0 defines them; returns = visits minus one; a return with new runs = a later visit in
  which a run started.
- **Followed the instruction** (A1 section 4; the page table's `prescribed`), true when the runs started (or, second
  column, the completed runs) include:

| Page | Operationalised as |
|---|---|
| a1p7 | a run at heavy rain, long storm (3 days), medium water |
| a2p1 | among runs at medium water: at least two distinct (rain, storm) combinations, with rain and storm each taking at least two values ("several different types of storms ... adjust both") |
| a2p6 | runs at heavy rain and medium storm (2 days) at each of low, medium and high water |
| a3p4, a5p4 | a run at heavy, long, high |
| a4p5 | a run at heavy, long, high with at least one levee in place at Start |
| a4p7 | at least two runs at heavy, long, medium with levees in place ("run several experiments") |
| a5p2 | a run at heavy, long, high and a run at extreme, very long (4 days), high |
| a5p5 | a run at extreme, long, medium with exactly 10 levees in place at Start |

## 2. Feature distributions (measured)

Each cell: median (first quartile to third quartile) over the page's student-pages; then how many student-pages have the
feature above zero.

{{features}}

**Followed the instruction**, per page:

{{followed}}

Reading notes (inferred): on every page fewer than half of the students who started a run had a **completed** run that
followed the instruction. On a5p2 the
instruction itself changes rain and storm together (A1), so following it produces "several settings changed".

## 3. Interaction types (rule-based; measured sizes)

Derived from the distributions above: the biggest single split is whether the student ran at all (nearly three in ten
student-pages had no run), the next whether any run was seen to its outcome (about a sixth started runs and have no
outcome on record as seen), and only then what varied. Each student-page gets the first type whose rule matches.
"Seen" means a run that ended naturally, an abandoned run cut past its peak (L3, condition A), or a run left open after
a pause past its peak.

{{typeRules}}

Sizes per page (each column sums to its page's denominator):

{{types}}

**Watched until the outcome was visible, then restarted, against cut before anything was visible (the owner's item 3).**
Among student-pages with a run seen, how many saw it only by a cut or a pause past the peak (never a natural end); and
inside T3, how far the runs got:

{{restart}}

{{t3}}

So most T3 student-pages are runs **left open** with no pause past the peak (the student left the page mid-run, and the
record cannot say what was on screen), then runs cut with no outcome logged; runs cut before the first flooding are a
small group. **measured**

### Sketches (composites in our own words; no student, no real time)

- **T1 did not run, did not look.** (1) The page is scrolled past: the simulation frame registers the pointer passing
  over it and nothing else. (2) The student arrives, the frame loads, and they move on to the questions below without
  touching a control. (3) A return visit to answer a question, with the simulation left as it loaded.
- **T2 looked or set up without running.** (1) Rain and storm are set to the values the page names, then the student
  leaves for the questions without pressing Start. (2) The gauge tabs are opened one after another on a page where
  nothing has run, so they show flat lines. (3) Levees are placed along the river on a levee page and the page is left
  before any run.
- **T3 ran, but no outcome on record as seen.** (1) Start is pressed, and within half a minute the page is left with the
  run still going. (2) A run is started, restarted at once, started again and restarted again, never past the first
  day or two. (3) A run is left going while the student answers a question on another page and is never returned to.
- **T4 designed with levees iteratively.** (1) A row of levees protects one bank; the run floods the other; levees are
  moved and the run repeated. (2) The ten levees are placed, a run watched to the flood, two levees moved closer to the
  hospital and the run repeated. (3) Several short runs, each with one or two levees added or moved before restarting.
- **T5 varied one factor and watched both runs.** (1) Heavy rain with a short storm, then heavy rain with a long storm,
  each watched to the flood. (2) The three water levels run in turn with the storm held, as a2p6 asks. (3) The same
  storm run with and without levees.
- **T6 changed several things at once.** (1) The two runs a5p2 prescribes: heavy and long, then extreme and very long.
  (2) A run at the page's defaults, then a run with rain, storm and water all changed. (3) Several runs on a2p1, each a
  new combination of rain and storm, never two that differ in one setting only.
- **T7 repeated one set-up.** (1) The prescribed run watched to the end twice. (2) A run cut past the flood and the same
  set-up run again to the end. (3) The same set-up rerun after returning to the page.
- **T8 ran one set-up and watched it.** (1) The page's prescribed run, watched past the flood, then the questions.
  (2) A single run on a3p4 or a5p4, compared with the picture the page gives. (3) One run paused at the peak and left
  open while the questions are answered.

## 4. The two most open pages (A1: a2p1, free choice of storm; a5p5, goal-only levee design)

**a2p1** (open causal inquiry). Settings varied between consecutive runs:

{{factors_a2p1}}

Distinct set-ups (rain, storm, water, levees) among runs started:

{{setups_a2p1}}

**a5p5** (open design inquiry). Settings varied between consecutive runs, levee use, and runs started with levees:

{{factors_a5p5}}

{{levees_a5p5}}

{{leveeRuns_a5p5}}

For comparison, the two other levee pages, a4p5 (one named target) and a4p7 (an open goal, narrowed by its first
question):

{{factors_a4p5}}

{{factors_a4p7}}

What the open pages show (measured, with the inferred reading marked):

- **a2p1 has the most T5 of any page** (one-factor contrasts watched to the outcome): the page's freedom does produce
  controlled comparisons for the students who use it. It also has a large T1 and T3 share: about two in five students
  ran nothing or saw nothing. Free choice splits the cohort rather than lifting it. **inferred**
- On a2p1, "rain and storm together" is the most common pattern of variation between consecutive runs; that pattern
  includes students who change one setting at a time in alternation, which is why T5 is still large there.
- **a5p5 is mostly a levee page in practice**: the storm is rarely changed, most students place levees and many
  re-place them, but iterative design with two or more levee runs (T4) is a minority. About two thirds of the students
  who placed levees started one run with levees, or none. **measured**
- On every levee page, "levees" is the most common single factor varied, so levee design is where students do vary one
  thing at a time without being told to. **measured**

## 5. Clustering as a check (k-means, seeded)

k-means with k = {{k}} (the number of rule-based types), seed {{seed}}, k-means++ starts, ten restarts, on standardised
log(1 + x) of 18 features (runs started and completed; cuts past the peak, before the first flooding and with no outcome;
repeat, one-setting and several-setting pairs; one-factor pairs under L3; distinct set-ups; graph, gauge and layer
events; slider moves; pauses; levees placed; runs with levees; wall time). Adjusted Rand index between the clusters and
the rule-based types: **{{ari}}** (0 is chance, 1 is identical).

{{clusters}}

The features that set each cluster apart (cluster centre, standardised):

{{centroids}}

Where they agree and disagree (inferred):

- **Agree**: "did not run" (C1 with T1 and T2), "varied one factor" (C5 with T5), "levee design" (C7 with T4) and
  "changed several things" (C3 with T6) come out nearly the same either way. These are robust.
- **Disagree**: the clusters split T3 by *how* a student failed to see an outcome (C6: many restarts with no outcome;
  others spread into C2 and C4) and merge T3 with T8 where runs were few and short (C2). The rules split those by what
  the record says was seen; distance in the features does not, because one natural end or one pause past the peak
  barely moves the features. That is an argument for keeping the "seen" split as a rule, since it is the distinction
  the owner's direction makes.
- **C8** is a small group defined by map-layer changes and graph-tab openings: display exploration that the rule-based
  types spread across T2, T3, T6 and T8. A rule-based "explored displays" modifier would capture it.
- **C4** gathers levee-page sessions whatever their type (levees placed, long time on the page): the levee page itself
  is the strongest single feature.

## 6. Each student across the nine pages (measured)

How many different types a student shows over the pages they visited (median {{stuPages}} pages), and how concentrated:
the share of a student's pages in their most frequent type has quartiles {{modalQ}}.

{{stability}}

{{typeReach}}

Type on a page against type on the student's next page, in module order:

{{transitions}}

Reading notes (inferred): types are mostly **page-driven, not student-driven**. Only "did not run" is sticky (two
thirds of T1 pages are followed by another T1); T4 exists only on levee pages; T6 is a5p2's instruction. No student is
T5 or T4 on half or more of their pages. A student's interaction type is a property of the page plus the student, and
an engine should read it per page, not as a trait.

## Known weaknesses

- **Page visits and device clocks**: as B0 (two tabs, clock jumps); wall times have very long tails (a page left open
  overnight), so only medians and quartiles are reported.
- **"Seen" rests on B1's reconstructed curves** (B1 section 2), and a run left open without a pause has no outcome at
  all: T3 cannot tell "watched it and left" from "left at once".
- **Unknown settings** (empty-parameter Starts) make some consecutive pairs unknown and some runs untyped by set-up.
- **"Moved" levees** are inferred from a removal followed by a placement; the logs have no move event.
- **The followed-the-instruction rules are ours**, one per page, from A1 and the page table; a student may have followed
  the spirit with a different run.
- **k-means** assumes round clusters; the features are skewed counts (log-transformed); k was fixed to the number of
  types rather than chosen.

## What this means for the engine (inferred, from the measured counts above)

- **(a) Monitor: the first thing to monitor is whether a run was seen at all.** Nearly three in ten student-pages have no run
  and about a sixth have runs with nothing on record as seen. Before any claim work, the engine needs to notice "ran but
  left before anything showed" (T3) and "left the run going" (most of T3), both readable from the lifecycle and the cut
  hour, and both cheap to scaffold ("let it run until the river rises").
- **Pauses past the peak are common among those who did see something**, and a large share of seen runs were seen only
  through a cut or a pause (section 3). The pause is the moment to ask for the evidence (the owner's item 3).
- **(c) Controlled comparison happens where the page asks for it or where levees are the variable.** T5 is common on
  a2p1 and a2p6 only; elsewhere students change several things or nothing. On an open-ended page, a one-factor
  contrast will not appear by itself for most students; a nudge after a several-settings change ("which change made the
  difference?") is the natural scaffold, and its trigger exists (consecutive differences are in the facts).
- **Open design (a5p5) mostly stops after one levee layout.** Scaffolding there is about iterating: ask for a second
  layout and a comparison, which turns a T8 into a T4.
- **Types are page-driven**, so the engine should condition its moves on the page's design (what it prescribes) and
  read the student's type per page, not carry a label across pages.
