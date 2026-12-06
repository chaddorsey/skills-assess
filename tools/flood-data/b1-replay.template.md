# B1: every cohort record replayed through our flood readers (aggregates only)

Plan 015, unit B1 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`, with the owner's direction
of 2026-12-05 on evidence from unfinished runs). Written 2026-12-05. **Generated** by `tools/flood-data/b1-render.mjs`
from `tools/flood-data/b1-replay.template.md` and the harness's aggregates; edit the template, not this file.
Aggregates only: no student id, no class id, no student text; a count of 1 to 4 is written "fewer than 5" and a
percentage resting on one is not printed; a column whose header ends in " (n)" is a count column. Findings are tagged
**measured** (a count from the data), **inferred** (our reasoning) or **verified** (a check that passed). No student
answer text was read: the converted records hold events only.

## 1. What was run

| Thing | Where |
|---|---|
| Harness | `apps/activity/src/sims/flooding-model/data-replay/b1-replay.test.ts`, skipped unless `HAZBOT_FLOOD_DATA` names the data root (unit E9's and B0's pattern) |
| Inputs | B0's converted records, `/Users/chaddorsey/hazbot-data/flood/analysis/records/` |
| Outputs (data side only) | `analysis/b1-out/students.jsonl` (per student, opaque id; read by B2 and B3), `b1-aggregates.json`, `curves.json` (counts and model readings) |
| This document | `node tools/flood-data/b1-render.mjs` |

All {{records}} non-empty records were read ({{refusals}} refusals): {{studentPages}} student-pages (a student with any event on a
placement). Per record the harness runs our readers unchanged: the flood facts fold (`sims/flooding-model/facts/fold.ts`),
claim state (`claims/state.ts`), experiences (`claims/experiences.ts`), affordance use (`claims/affordances.ts`), reach
(`claims/reach.ts`) and the menu (`claims/menu.ts`, with the flood chooser's `floodProposals` off and on), which is the
composition of the flood snapshot's claims part (`claims/snapshot-part.ts` `buildClaimsPart`); and the flood trigger
reader (`engine/external/flood-triggers.ts`).

**"Within reach at some point on the page".** Reach is evaluated, with the page as the snapshot's page, at the start of
every visit and at every moment inside the visit when anything reach reads can change: the first piece of each claim
heading, experience and affordance. The readers are causal and their pieces only accumulate, so the state at a moment
is the full record's pieces up to that seq; between those moments reach cannot change, so the union over them is exact.
Menus are derived at the same moments for every claim within reach; a move is "offered" on a student-page if it appears
in any of them and "usable" if it appears with nothing under `notNow`.

**Determinism (verified).** Two runs of the harness gave identical sha256 over all three output files. Without
`HAZBOT_FLOOD_DATA` the harness reports itself skipped and reads and writes nothing (completion note 015-B1).

## 2. Lenses on runs, and "seen enough"

B0 found that 77% of the runs our lifecycle opens never end naturally, and our readers count natural ends only. The
owner's direction of 2026-12-05: an unfinished run is evidence when the student saw enough; evidence is kept in tiers
(exposed, attended, attested). Every run-dependent count below is given under these lenses. **Only L1 is the product;
L2, L2late and L3 exist only in the harness**, which rewrites a copy of the record (a synthetic natural end carrying the
cut's outcome, inserted just before the abandoning event, seqs doubled to make room) and hands it to the unchanged
readers.

| Lens | Which runs the readers read |
|---|---|
| L1 | natural ends only (the readers as built) |
| L2 | L1 plus every abandoned run that carries an outcome at its cut: the abandoning `SimulationEnded`'s outcome, else the last `SimulationStopped` after its Start (B0's rule; 1,724 of 2,323 abandoned runs) |
| L2late | L1 plus the L2 runs cut at or after the hour the rain stopped |
| L3 | per claim: L1 plus the abandoned runs whose outcome at the cut meets that claim's seen-enough condition (below). Experiences, reach and menus use condition A |

**Rain stop rule (verified against the store).** `FLOOD_STORM_LENGTHS` (`packages/contracts/src/sims/flood-page-table.ts`)
gives `rainStartHour` 24 and `rainStopHour` 48, 72, 96 and 120 for storms of 1 to 4 days: 24 + 24 x days, plan 012
G7b's rule. A run's storm is read from its own Start payload.

**The flooded-area curves (measured).** The logs hold no time course, so "past the peak" cannot be read off one run.
But the model is nearly deterministic for a given page and setting, and the cohort paused, cut and finished runs at many
hours. The harness collects every outcome (pause, cut, natural end) of levee-free runs with known settings, keyed by
page, rain, storm days and starting water level: {{curveObs}} outcomes over {{curveKeys}} keys. In {{curveCellsOne}} of {{curveCells}} (key, hour) cells
({{curveCellsPct}}%) every outcome logged at that hour has the same flooded area (to 0.01 acre), which is what makes the
reconstruction usable. A key's peak hour is the hour whose median area is largest; it is "bracketed" when a later hour
shows less ({{curveBracketed}} keys); {{curveNever}} keys never exceed 1 acre (a storm that does not flood on that page). Keys with 20 or more
outcomes:

{{curves}}

For every flooding key with many outcomes the peak falls within a few hours of the rain's end (medium storms at hours 70
to 75 against a 72-hour stop; long storms at 91 to 97 against 96; a5p2's very long extreme storm at 121 against 120).
**measured**. Every key is per page, so a2p6's (stronger heavy rain, B0) never mix with a1p7's or a2p1's.

**Seen enough, per claim (the owner's direction, item 1).** From each claim's `read` in `reveal-flood.json`, in terms of
the logged outcome at the cut (`timeInHours`, `floodAreaAcres`, gauge `riverDepth` against its baseline):

| Group | Claims | Seen enough means, at the cut | What the logs cannot show |
|---|---|---|---|
| A past the peak | ST-F-004, 005, 006, 008, 014, 019, 021, 023, 027, 028, 030, 031 | the cut hour is at or after the peak hour of the same page and settings (if the peak is not bracketed, also at or after the rain stopped); for a storm that never floods on the page, at or after the rain stopped (the whole storm was seen not to flood) | the area at the peak itself (only the area at the cut is logged); for map reads (which places are under water, the protected place, the far bank, downstream) anything about where the water was: an outcome holds one total area, three gauges, cross sections and levee depths |
| B past the peak and flooded | ST-F-001, ST-F-002 (through ST-F-001) | A, and more than 1 acre flooded at the cut ("one run that floods") | which places were under water |
| C after the rain, still flooded | ST-F-009, ST-F-032 | the cut came at or after the rain stopped, with more than 1 acre still flooded: the outcome itself shows the flood continuing after the rain | how long it continued, or the line's shape after the rain; a cut after the rain with 1 acre or less is ambiguous (the flood may have ended, or never started) and does not count |
| D the flood came and went | ST-F-015, ST-F-026 (both read "the days flooded") | past the peak of a key that floods, and 1 acre or less at the cut: the flood was over when the student cut | the number of days flooded |
| E past the peak, river up | ST-F-010, 011, 020, 029 (claims that also read a gauge) | A, and at least one gauge's river depth above its own baseline at the cut | whether the river passed the flood-stage line (the logs carry depths, not the line) |

None of these rests on elapsed time alone: each compares the logged outcome with what the same page and settings show
at that hour. `EXP-F-saw-flood-after-rain` needs a time course and stays unobservable under every lens (section 11 gives
an analysis-only proxy). Two claims' produced headings cannot be derived by our readers at all, under any lens:

{{notDerivable}}

## 3. Headline, per placement (measured)

Denominator: students with any event on the placement. "Produced" is the claim state's produced heading (runs, pairs
of runs or separate-page runs that meet `reveal-flood.json`'s conditions). "Any experience" includes the display
experiences (graph, gauge, slider, layer), which do not depend on runs.

{{headline}}

## 4. Runs each lens reads, and how far abandoned runs got (measured)

{{runs}}

Of {{started}} runs started, L1 reads {{runsL1}}, L2 {{runsL2}}, L2late {{runsL2late}} and L3 (condition A) {{runsL3}}. Runs read under each L3 group, all pages:

{{runsGroup}}

**The natural-end effect under L2, split by how far the run got.** Abandoned runs, by the hour of the cut against their
storm's rain and against the reconstructed curve:

{{cuts}}

Cut hour by phase (quartiles, of 336 hours):

{{cutHours}}

## 5. Experiences, per placement (measured)

Students who produced each experience on the page, and on any page. Denominators:

{{expDenoms}}

**L1 (our readers as built):**

{{expL1}}

**L2:**

{{expL2}}

**L3 (condition A, past the peak):**

{{expL3}}

Only `EXP-F-ran`, `changed-one-setting`, `repeated-setup` and `ran-with-levee` depend on runs; the display
experiences are the same under every lens. **Cannot be produced from these logs (B0 section 4.2):**
`EXP-F-saw-flood-after-rain` (no time course), `EXP-F-answered-opening` (no opening existed), and six that our own
record cannot show either: `predicted-then-ran`, `saw-other-bank-worse`, `compared-given-picture`, `met-flood-diamond`,
`saw-levees-not-keep-dry`, `surprising-outcome`. They are zero above by construction, not by measurement.

## 6. Claims (measured)

### 6.1 Overall

Per claim (of {{records}} students): within reach on some page; produced evidence (any page); revealing pieces (pairs of runs,
single runs, or separate-page runs); consulted a display its reveal reads (graph, gauge or maps tab, map layer, time
slider: the same under every lens); and nothing under any heading on any page. The predicted and stated headings are
empty for every student (no thinking box or statement card existed).

{{claimsOverall}}

Reading notes (inferred): ST-F-015 is produced by every student with any completed run, because its reveal varies the
time period, which every page fixes, so each run in its design is one "separate-page" piece (the owner's ruling 3 on
G3); the same holds for ST-F-014, 027, 028 and 031, whose "produced" therefore means "ran one arm of the comparison on
one page", the weakest evidence the readers list. ST-F-019 and ST-F-030 share one condition (no levees against levees
placed), so their counts are identical; so do ST-F-001 and 002, and ST-F-009 and 032.

### 6.2 Per placement

{{claimsByPage}}

## 7. Within reach against produced (measured)

Per placement and lens: students with any claim within reach, the student-claims within reach at some point, the
student-claims produced on the page, and how many of those were within reach on that page at some point.

{{reach}}

Most evidence produced on a page is for claims that were **not** within reach there: reach requires each gating edge's
far end to be observed first, and students rarely had the prerequisite's evidence first (B3). **measured**

## 8. Attended: what students did around a seen-enough moment (measured; the owner's direction, item 2)

Among students with exposure for a claim under L3 (a piece under its produced heading), how many also did something that
points at the revealing state. For each run of each piece the window runs from the run's Start to the next run Start
on the page or the end of that visit, whichever comes first. Signals, each from the record:

- **display opened**: a `SidePanelTabChanged` to a tab the claim's reveal reads (`graph`, `gauge1`..`gauge3`, `maps`),
  or a `MapLayerChanged` when it reads the map layer. The graph tab is open when every page loads, so reading the graph
  needs no event: this signal undercounts graph reading; the map on the left has no event at all;
- **time slider**: any `TimeSliderChanged` in the window;
- **paused at a seen-enough state**: a `SimulationStopped` during the run whose outcome meets the claim's own seen-enough
  condition (the revealing state was on screen at the pause);
- **returned and ran again**: a later visit to the same page in which a run started.

{{attended}}

"Any on-page signal" leaves out "returned". The "attested" tier needs answer text and is not this unit's (plan 015,
D1). **inferred**: a signal says the student acted while the state was available, not that they read it.

## 9. The menu (measured)

Student-pages (of {{studentPages}}) on which each flood move was offered for some claim within reach, and on which it was usable
(nothing under `notNow`), with the flood chooser off (`floodProposals` absent, as before plan 014) and on.

{{menu}}

Per placement (L1, chooser on):

{{menuByPage}}

Four moves are offered on flood. `pose:flood-card` is never usable without the chooser (its only chooser channel is a
proposal), and is not usable where the claim's statement is not on the page.

## 10. Triggers (measured)

Fires per student-page, for every trigger, as built (the reader resets at each visit). `thinking-saved` cannot fire:
no words box existed.

{{triggers}}

`run-ended` as built, against the same reader on the L2 record:

{{triggerRunEndedL2}}

**Facts against triggers across page visits (B0 section 5), per placement.** The facts fold carries run state across
visits; the triggers reset at each `rung` entry.

{{factsVsTriggers}}

## 11. An analysis-only proxy for "saw the flood continue after the rain"

Not a reader of ours: any outcome on the page (a pause, a cut or a natural end) logged at or after the open run's rain
stopped, with more than 1 acre flooded. Our reader needs a time course and reads none (`EXP-F-saw-flood-after-rain` is
zero on every page).

{{proxy}}

## 12. Runs outside every lens (measured in B2's harness)

L2 and L3 cover runs the lifecycle **abandons**. A run still open at the end of the record (the student left the page
mid-run and never restarted it) is in no lens: 1,192 runs, at most one per student-page. Of those, 475 had been paused
at a state past the peak (a `SimulationStopped` whose outcome is past the reconstructed peak), so the revealing state
was on screen at the pause. B2 counts these as "seen" for its interaction types; B1's lenses do not.

## Known weaknesses

- **The curves are reconstructed, not logged.** "Past the peak" compares the cut hour with the peak hour of the
  cohort's own outcomes for the same page and settings. {{curveCellsPct}}% of cells agree exactly; the rest differ (levee-free runs only;
  possibly an older build). A true peak lies between observed hours; for unbracketed keys the rain-stop hour is used as
  a floor. Runs with levees are judged against the levee-free curve of their settings.
- **Settings unknown.** Runs started by an empty-parameter Start (621 starts, B0) have no key: their cuts never meet a
  seen-enough condition, and their differences are unknown.
- **Cut outcomes after a return.** A run left open in one visit and cut in a later one (after the frame reloaded)
  carries the outcome of the reloaded simulation, not of the run; B0 section 5 bounds these at about a hundred runs, and
  they mostly read as cut before the rain.
- **Map-reading claims** (which places, the protected place, the far bank, downstream) cannot be checked against an
  outcome: "past the peak" says the map had been drawn at its worst, not that the student looked at the place.
- **Reach and the menu were given no interest and no switches**, so "usable" is an upper bound.
- **"Produced" for time-period claims is weak** (section 6.1).
- **Overall columns pool nine pages** with different set-ups; outcomes are compared only within a page.

## What this means for the engine (inferred, from the measured counts above)

The owner's aim: an engine that (a) monitors simulation interactions, (b) elicits and monitors claims, (c) scaffolds
students into testing claims with evidence from runs, while recording evidence of critical thinking.

- **(a) Natural ends only leaves most of what students saw unread.** L1 reads {{runsL1}} of {{started}} runs started; a seen-enough rule
  (L3, condition A) reads {{runsL3}}. The number of students with any produced claim rises from L1 to L3 on every placement,
  most on a2p1, a4p7, a4p5 and a2p6, where the cohort cut most of its runs (section 3). Options for the owner, as numbers and not a decision:
  1. keep L1 for runs and add an "exposed" evidence tier fed by seen-enough cuts and pauses, each piece stamped with its
     tier and condition group: nothing already built changes meaning; claims gain the L3 minus L1 pieces above;
  2. make the facts fold read a seen-enough cut as a run with its cut outcome and a per-group flag: every reader gains
     L3's counts at once, and every pinned fixture and snapshot that holds an abandoned run changes;
  3. leave runs alone and add a "seen-enough moment" fact and trigger (at a cut or a pause past the peak), for the
     chooser to act on: no evidence changes, but the moment becomes visible to scaffolding.
- **The seen-enough moment is usually a cut or a pause, not an end.** Most abandoned runs with an outcome were cut past
  the peak (section 4), and 475 of the runs left open had been paused past the peak (section 12). A pause past the peak
  is the cleanest moment to ask "what did that run show?" (the owner's item 3, raising exposed to attested), because the
  state is on screen and the student has stopped.
- **(b), (c) Reach is rarely where the evidence is.** Most claims produced on a page were not within reach there
  (section 7), because reach gates on prerequisites the students rarely evidenced first (B3). As built, "within reach"
  is a weak predictor of what a student is about to test; produced and attended are stronger signals.
- **Attention signals exist for most exposures.** For most claims, a majority of exposed students paused at a
  seen-enough state, moved the time slider or opened the display (section 8). The exceptions are ST-F-009 and ST-F-032
  (the flood after the rain), where few exposed students did anything around the moment: a moment that would test them
  passes unmarked, which is where an elicitation would add most.
- **The flood menu is thin**: four moves, two of them generic attention moves usable everywhere, and the statement
  card only through the chooser. A flood engine needs moves keyed to seen-enough moments.
- **Visits must mean one thing to every reader**: facts and triggers disagree on {{fvDiffer}} student-pages (section 10), as B0
  reported.
