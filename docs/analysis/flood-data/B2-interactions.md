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

The unit of analysis is the **student-page**: a student with any event on a Flood Explorer placement (2515 student-pages,
306 students). Denominators:

|  | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | all (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| student-pages | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 2515 |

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

| feature | a1p7 | a2p1 | a2p6 | a3p4 | a4p5 | a4p7 | a5p2 | a5p4 | a5p5 |
|---|---|---|---|---|---|---|---|---|---|
| visits to the page | 1 (1-1); >0: 284 | 1 (1-1); >0: 291 | 1 (1-1); >0: 281 | 1 (1-2); >0: 281 | 1 (1-1); >0: 283 | 1 (1-1); >0: 279 | 1 (1-1); >0: 284 | 1 (1-1); >0: 250 | 1 (1-1); >0: 282 |
| returns after leaving | 0 (0-0); >0: 68 | 0 (0-0); >0: 55 | 0 (0-0); >0: 49 | 0 (0-1); >0: 86 | 0 (0-0); >0: 68 | 0 (0-0); >0: 41 | 0 (0-0); >0: 46 | 0 (0-0); >0: 36 | 0 (0-0); >0: 52 |
| a return with new runs (0/1) | 0 (0-0); >0: 29 | 0 (0-0); >0: 29 | 0 (0-0); >0: 21 | 0 (0-0); >0: 23 | 0 (0-0); >0: 32 | 0 (0-0); >0: 18 | 0 (0-0); >0: 19 | 0 (0-0); >0: 8 | 0 (0-0); >0: 27 |
| runs started | 2 (1-2); >0: 244 | 3 (1-5); >0: 227 | 2 (0-4); >0: 210 | 0 (0-1); >0: 139 | 1 (1-2); >0: 220 | 1 (0-2); >0: 197 | 2 (1-3); >0: 214 | 0 (0-1); >0: 123 | 1 (0-2); >0: 195 |
| runs completed (natural end) | 0 (0-1); >0: 99 | 0 (0-1); >0: 86 | 0 (0-1); >0: 77 | 0 (0-0); >0: 64 | 0 (0-0); >0: 65 | 0 (0-0); >0: 49 | 1 (0-2); >0: 155 | 0 (0-1); >0: 65 | 0 (0-1); >0: 78 |
| runs abandoned | 0 (0-1); >0: 126 | 1 (0-4); >0: 169 | 1 (0-3); >0: 152 | 0 (0-0); >0: 39 | 0 (0-1); >0: 114 | 0 (0-1); >0: 101 | 1 (0-1); >0: 143 | 0 (0-0); >0: 14 | 0 (0-1); >0: 78 |
| run left open at the end of the record (0/1) | 1 (0-1); >0: 169 | 1 (0-1); >0: 170 | 1 (0-1); >0: 149 | 0 (0-1); >0: 91 | 1 (0-1); >0: 169 | 1 (0-1); >0: 160 | 0 (0-1); >0: 101 | 0 (0-0); >0: 60 | 0 (0-1); >0: 123 |
| that open run was paused past its peak (0/1) | 0 (0-0); >0: 48 | 0 (0-0); >0: 23 | 0 (0-0); >0: 44 | 0 (0-0); >0: 42 | 0 (0-1); >0: 98 | 0 (0-1); >0: 78 | 0 (0-0); >0: 49 | 0 (0-0); >0: 31 | 0 (0-0); >0: 62 |
| abandoned with no outcome | 0 (0-0); >0: 45 | 0 (0-1); >0: 74 | 0 (0-0); >0: 58 | 0 (0-0); >0: 10 | 0 (0-0); >0: 28 | 0 (0-0); >0: 27 | 0 (0-0); >0: 29 | 0 (0-0); >0: 6 | 0 (0-0); >0: 18 |
| cut before the first flooding | 0 (0-1); >0: 76 | 0 (0-1); >0: 105 | 0 (0-1); >0: 74 | 0 (0-0); >0: 23 | 0 (0-0); >0: 57 | 0 (0-0); >0: 44 | 0 (0-0); >0: 12 | 0 (0-0); >0: 8 | 0 (0-0); >0: 26 |
| cut while flooding, before the peak | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 5 | 0 (0-0); >0: 15 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 15 | 0 (0-0); >0: 16 | 0 (0-0); >0: 9 | 0 (0-0); >0: 0 | 0 (0-0); >0: 15 |
| cut past the peak | 0 (0-1); >0: 72 | 0 (0-2); >0: 130 | 0 (0-1); >0: 104 | 0 (0-0); >0: 19 | 0 (0-1); >0: 87 | 0 (0-1); >0: 77 | 0 (0-1); >0: 120 | 0 (0-0); >0: 7 | 0 (0-0); >0: 58 |
| cut after the rain stopped | 0 (0-0); >0: 70 | 0 (0-2); >0: 130 | 0 (0-2); >0: 105 | 0 (0-0); >0: 19 | 0 (0-1); >0: 87 | 0 (0-1); >0: 77 | 0 (0-1); >0: 120 | 0 (0-0); >0: 7 | 0 (0-0); >0: 60 |
| cut with >1 acre flooded | 0 (0-0); >0: 17 | 0 (0-1); >0: 74 | 0 (0-0); >0: 65 | 0 (0-0); >0: 7 | 0 (0-0); >0: 65 | 0 (0-0); >0: 69 | 0 (0-1); >0: 88 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 61 |
| consecutive run pairs | 1 (0-1); >0: 153 | 2 (0-4); >0: 179 | 1 (0-3); >0: 166 | 0 (0-0); >0: 52 | 0 (0-1); >0: 127 | 0 (0-1); >0: 105 | 1 (0-2); >0: 186 | 0 (0-0); >0: 18 | 0 (0-1); >0: 84 |
| pairs: nothing changed (repeat) | 0 (0-0); >0: 54 | 0 (0-0); >0: 18 | 0 (0-0); >0: 31 | 0 (0-0); >0: 25 | 0 (0-0); >0: 47 | 0 (0-0); >0: 26 | 0 (0-0); >0: 32 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 25 |
| pairs: exactly one setting changed | 0 (0-0); >0: 33 | 0 (0-2); >0: 133 | 0 (0-2); >0: 127 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 65 | 0 (0-0); >0: 69 | 0 (0-0); >0: 19 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 54 |
| pairs: several settings changed | 0 (0-1); >0: 92 | 0 (0-1); >0: 110 | 0 (0-0); >0: 42 | 0 (0-0); >0: 27 | 0 (0-0); >0: 59 | 0 (0-0); >0: 40 | 1 (0-1); >0: 172 | 0 (0-0); >0: 15 | 0 (0-0); >0: 36 |
| pairs: settings unknown | 0 (0-0); >0: 23 | 0 (0-0); >0: 31 | 0 (0-0); >0: 29 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 |
| varied rain (0/1) | 0 (0-1); >0: 94 | 0 (0-1); >0: 120 | 0 (0-0); >0: 49 | 0 (0-0); >0: 26 | 0 (0-0); >0: 57 | 0 (0-0); >0: 40 | 1 (0-1); >0: 181 | 0 (0-0); >0: 16 | 0 (0-0); >0: 36 |
| varied storm length (0/1) | 0 (0-1); >0: 99 | 0 (0-1); >0: 138 | 0 (0-0); >0: 23 | 0 (0-0); >0: 25 | 0 (0-0); >0: 59 | 0 (0-0); >0: 40 | 1 (0-1); >0: 172 | 0 (0-0); >0: 15 | 0 (0-0); >0: 34 |
| varied water level (0/1) | 0 (0-0); >0: 57 | 0 (0-0); >0: 27 | 0 (0-1); >0: 127 | 0 (0-0); >0: 24 | 0 (0-0); >0: 61 | 0 (0-0); >0: 24 | 0 (0-0); >0: 21 | 0 (0-0); >0: 7 | 0 (0-0); >0: 9 |
| varied levees (0/1) | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 69 | 0 (0-1); >0: 72 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 63 |
| one-factor pairs anywhere, all runs started | 0 (0-0); >0: 35 | 0 (0-4); >0: 138 | 0 (0-3); >0: 129 | 0 (0-0); >0: fewer than 5 | 0 (0-1); >0: 72 | 0 (0-1); >0: 74 | 0 (0-0); >0: 23 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 59 |
| one-factor pairs, L1 runs | 0 (0-0); >0: 5 | 0 (0-0); >0: 32 | 0 (0-0); >0: 36 | 0 (0-0); >0: 0 | 0 (0-0); >0: 5 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 7 | 0 (0-0); >0: 0 | 0 (0-0); >0: 10 |
| one-factor pairs, L2 runs | 0 (0-0); >0: 24 | 0 (0-2); >0: 123 | 0 (0-2); >0: 105 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 31 | 0 (0-0); >0: 47 | 0 (0-0); >0: 19 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 44 |
| one-factor pairs, L3 runs | 0 (0-0); >0: 19 | 0 (0-2); >0: 115 | 0 (0-1); >0: 97 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 24 | 0 (0-0); >0: 36 | 0 (0-0); >0: 16 | 0 (0-0); >0: 0 | 0 (0-0); >0: 38 |
| runs before the first setting change | 1 (0-1); >0: 147 | 0 (0-0); >0: 67 | 0 (0-0); >0: 35 | 0 (0-0); >0: 44 | 0 (0-0); >0: 64 | 0 (0-0); >0: 46 | 0 (0-0); >0: 17 | 0 (0-0); >0: 17 | 0 (0-0); >0: 37 |
| setting events | 2 (0-4); >0: 195 | 4 (0-9); >0: 210 | 3 (0-6); >0: 195 | 2 (0-3); >0: 148 | 3 (0-5); >0: 197 | 2 (0-3); >0: 176 | 5 (0-8); >0: 205 | 0 (0-3); >0: 117 | 2 (0-3); >0: 178 |
| distinct set-ups | 1 (1-2); >0: 215 | 2 (0-4); >0: 196 | 1 (0-3); >0: 180 | 0 (0-1); >0: 133 | 1 (0.5-2); >0: 212 | 1 (0-2); >0: 192 | 2 (0.8-2); >0: 213 | 0 (0-1); >0: 123 | 1 (0-1); >0: 194 |
| graph tab opened | 0 (0-1); >0: 105 | 0 (0-0); >0: 30 | 0 (0-1); >0: 82 | 0 (0-0); >0: 65 | 0 (0-0); >0: 69 | 0 (0-0); >0: 48 | 0 (0-0); >0: 32 | 0 (0-0); >0: 17 | 0 (0-1); >0: 84 |
| gauge tabs opened | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 3 (0-15); >0: 152 | 0 (0-0); >0: 70 | 0 (0-0); >0: 59 | 0 (0-1); >0: 116 | 0 (0-0); >0: 30 | 0 (0-0); >0: 14 | 0 (0-1); >0: 75 |
| maps tab opened | 0 (0-1); >0: 117 | 0 (0-0); >0: 32 | 0 (0-0); >0: 44 | 0 (0-0); >0: 50 | 0 (0-0); >0: 45 | 0 (0-0); >0: 22 | 0 (0-0); >0: 10 | 0 (0-0); >0: 12 | 0 (0-0); >0: 38 |
| map layer changes | 0 (0-0); >0: 45 | 0 (0-0); >0: 11 | 0 (0-0); >0: 9 | 0 (0-0); >0: 17 | 0 (0-0); >0: 9 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 0 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 6 |
| time-slider moves | 2 (0-5); >0: 194 | 0 (0-2); >0: 130 | 0 (0-3); >0: 124 | 0 (0-0); >0: 68 | 0 (0-2); >0: 129 | 0 (0-2); >0: 106 | 0 (0-1); >0: 94 | 0 (0-0); >0: 20 | 0 (0-1); >0: 79 |
| tab/layer events before the first run | 0 (0-0); >0: 30 | 0 (0-0); >0: 11 | 0 (0-0); >0: 59 | 0 (0-0); >0: 45 | 0 (0-0); >0: 20 | 0 (0-0); >0: 55 | 0 (0-0); >0: 6 | 0 (0-0); >0: 9 | 0 (0-0); >0: 33 |
| tab/layer events during a run | 0 (0-1); >0: 77 | 0 (0-0); >0: 19 | 0 (0-13); >0: 139 | 0 (0-0); >0: 38 | 0 (0-1); >0: 72 | 0 (0-1); >0: 79 | 0 (0-0); >0: 24 | 0 (0-0); >0: 11 | 0 (0-1); >0: 83 |
| tab/layer events between or after runs | 0 (0-0); >0: 28 | 0 (0-0); >0: 9 | 0 (0-0); >0: 64 | 0 (0-0); >0: 20 | 0 (0-0); >0: 21 | 0 (0-0); >0: 27 | 0 (0-0); >0: 15 | 0 (0-0); >0: 5 | 0 (0-0); >0: 32 |
| time-slider moves during a run | 1 (0-4); >0: 166 | 0 (0-2); >0: 121 | 0 (0-2); >0: 113 | 0 (0-0); >0: 46 | 0 (0-2); >0: 113 | 0 (0-1); >0: 92 | 0 (0-0); >0: 58 | 0 (0-0); >0: 12 | 0 (0-0); >0: 67 |
| time-slider moves after a run | 0 (0-0); >0: 36 | 0 (0-0); >0: 12 | 0 (0-0); >0: 18 | 0 (0-0); >0: 24 | 0 (0-0); >0: 19 | 0 (0-0); >0: 19 | 0 (0-0); >0: 45 | 0 (0-0); >0: 5 | 0 (0-0); >0: 20 |
| pauses | 0 (0-2); >0: 127 | 0 (0-2); >0: 131 | 0 (0-2); >0: 119 | 0 (0-0); >0: 67 | 0 (0-2); >0: 137 | 0 (0-2); >0: 118 | 0 (0-1); >0: 114 | 0 (0-0); >0: 41 | 0 (0-1); >0: 107 |
| pauses with an outcome | 0 (0-1); >0: 113 | 0 (0-1); >0: 110 | 0 (0-1); >0: 100 | 0 (0-0); >0: 65 | 0 (0-2); >0: 134 | 0 (0-2); >0: 115 | 0 (0-1); >0: 114 | 0 (0-0); >0: 41 | 0 (0-1); >0: 107 |
| pauses past the peak | 0 (0-0); >0: 66 | 0 (0-1); >0: 82 | 0 (0-1); >0: 78 | 0 (0-0); >0: 50 | 0 (0-1); >0: 110 | 0 (0-1); >0: 93 | 0 (0-1); >0: 109 | 0 (0-0); >0: 37 | 0 (0-1); >0: 88 |
| pauses with >1 acre flooded | 0 (0-0); >0: 49 | 0 (0-0); >0: 61 | 0 (0-0); >0: 70 | 0 (0-0); >0: 44 | 0 (0-1); >0: 111 | 0 (0-1); >0: 96 | 0 (0-1); >0: 101 | 0 (0-0); >0: 40 | 0 (0-1); >0: 95 |
| resumes | 1 (0-2); >0: 157 | 0 (0-1); >0: 116 | 0 (0-1); >0: 107 | 0 (0-0); >0: 47 | 0 (0-1); >0: 99 | 0 (0-1); >0: 79 | 0 (0-1); >0: 73 | 0 (0-0); >0: 20 | 0 (0-0); >0: 55 |
| levees placed | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 1 (0-10); >0: 145 | 0 (0-10); >0: 134 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 10 (0-15); >0: 183 |
| levees removed | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-1); >0: 88 | 0 (0-1); >0: 87 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-3); >0: 128 |
| levees re-placed (removed, then placed before the next run) | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-1); >0: 81 | 0 (0-1); >0: 83 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-2); >0: 126 |
| runs started with a levee in place | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-1); >0: 118 | 0 (0-2); >0: 115 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 1 (0-1); >0: 151 |
| completed runs with a levee | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 28 | 0 (0-0); >0: 26 | 0 (0-0); >0: 0 | 0 (0-0); >0: 0 | 0 (0-0); >0: 63 |
| wall time on the page (s) | 209 (100.8-385.2); >0: 275 | 231 (71.5-474); >0: 270 | 228 (100-413); >0: 270 | 185 (56-405); >0: 265 | 198 (78.5-458); >0: 270 | 145 (48-321); >0: 262 | 165.5 (83.8-309.5); >0: 266 | 65.5 (16.2-127); >0: 230 | 159.5 (53.8-332.8); >0: 263 |
| entry to first run (s) | 25.5 (9-56); >0: 227 | 24 (10.5-63.5); >0: 216 | 42 (15-85); >0: 208 | 39 (15.5-103); >0: 134 | 49 (22-92.2); >0: 214 | 56 (24-106); >0: 191 | 22.5 (14.2-36); >0: 213 | 22 (9-45.5); >0: 119 | 66 (28.5-115.5); >0: 195 |
| last run to leaving (s) | 54.5 (13.8-128.8); >0: 206 | 22 (1-64); >0: 178 | 55 (18-108.2); >0: 193 | 112 (27.5-328.5); >0: 129 | 62.5 (28-126.2); >0: 195 | 46 (18-100); >0: 180 | 33 (5.2-110.8); >0: 179 | 38 (0-86.5); >0: 91 | 49 (9-85.5); >0: 162 |
| followed the instruction, runs started (0/1) | 0 (0-1); >0: 97 | 0 (0-1); >0: 107 | 0 (0-0); >0: 58 | 0 (0-1); >0: 100 | 0 (0-1); >0: 103 | 0 (0-0); >0: 42 | 1 (0-1); >0: 144 | 0 (0-1); >0: 102 | 0 (0-1); >0: 104 |
| followed the instruction, completed runs (0/1) | 0 (0-0); >0: 44 | 0 (0-0); >0: 19 | 0 (0-0); >0: 12 | 0 (0-0); >0: 53 | 0 (0-0); >0: 18 | 0 (0-0); >0: fewer than 5 | 0 (0-0); >0: 49 | 0 (0-0); >0: 52 | 0 (0-0); >0: 40 |

**Followed the instruction**, per page:

| page_id | students (n) | followed, runs started (n) | followed, completed runs (n) | started a run (n) |
|---|---|---|---|---|
| a1p7 | 284 | 97 | 44 | 244 |
| a2p1 | 291 | 107 | 19 | 227 |
| a2p6 | 281 | 58 | 12 | 210 |
| a3p4 | 281 | 100 | 53 | 139 |
| a4p5 | 283 | 103 | 18 | 220 |
| a4p7 | 279 | 42 | fewer than 5 | 197 |
| a5p2 | 284 | 144 | 49 | 214 |
| a5p4 | 250 | 102 | 52 | 123 |
| a5p5 | 282 | 104 | 40 | 195 |

Reading notes (inferred): on every page fewer than half of the students who started a run had a **completed** run that
followed the instruction. On a5p2 the
instruction itself changes rain and storm together (A1), so following it produces "several settings changed".

## 3. Interaction types (rule-based; measured sizes)

Derived from the distributions above: the biggest single split is whether the student ran at all (nearly three in ten
student-pages had no run), the next whether any run was seen to its outcome (about a sixth started runs and have no
outcome on record as seen), and only then what varied. Each student-page gets the first type whose rule matches.
"Seen" means a run that ended naturally, an abandoned run cut past its peak (L3, condition A), or a run left open after
a pause past its peak.

| type | name | rule (first that matches, in this order) |
|---|---|---|
| T1 | did not run, did not look | no run started on the page, and no tab, layer, time-slider, setting or levee event |
| T2 | looked or set up without running | no run started, but at least one tab, layer, time-slider, setting or levee event |
| T3 | ran, but no outcome on record as seen | at least one run started, and no run was seen: none ended naturally, no abandoned run was cut past its peak (L3, condition A), and no run left open had been paused past its peak |
| T4 | designed with levees iteratively | at least two runs started with levees in place, and the levees changed between runs (a levee difference between consecutive runs, or a levee removed and another placed) |
| T5 | varied one factor and watched both runs | at least one pair of runs readable under L3 (natural end, or cut past its peak) that differ in exactly one setting |
| T6 | changed several things at once | two or more distinct set-ups among the runs started, and no one-factor pair among the runs readable under L3 |
| T7 | repeated one set-up | one set-up only (or settings unknown), and two or more runs seen (as in T3) |
| T8 | ran one set-up and watched it | everything else: one set-up, one run seen |

Sizes per page (each column sums to its page's denominator):

| type | name | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | all (n) | share of all |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| T1 | did not run, did not look | 31 | 55 | 64 | 104 | 53 | 69 | 67 | 123 | 67 | 633 | 25.2% |
| T2 | looked or set up without running | 9 | 9 | 7 | 38 | 10 | 13 | fewer than 5 | fewer than 5 | 20 | 113 | 4.5% |
| T3 | ran, but no outcome on record as seen | 86 | 65 | 65 | 29 | 43 | 59 | 12 | 27 | 50 | 436 | 17.3% |
| T4 | designed with levees iteratively | 0 | 0 | 0 | 0 | 49 | 63 | 0 | 0 | 53 | 165 | 6.6% |
| T5 | varied one factor and watched both runs | 19 | 115 | 97 | fewer than 5 | 6 | 7 | 16 | 0 | 9 | 270 | 10.7% |
| T6 | changed several things at once | 75 | 28 | 29 | 21 | 50 | 21 | 165 | 14 | 6 | 409 | 16.3% |
| T7 | repeated one set-up | 13 | 0 | fewer than 5 | 8 | 8 | fewer than 5 | fewer than 5 | fewer than 5 | 6 | 43 | 1.7% |
| T8 | ran one set-up and watched it | 51 | 19 | 16 | 80 | 64 | 44 | 20 | 81 | 71 | 446 | 17.7% |
|  | total | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 2515 | 100% |

**Watched until the outcome was visible, then restarted, against cut before anything was visible (the owner's item 3).**
Among student-pages with a run seen, how many saw it only by a cut or a pause past the peak (never a natural end); and
inside T3, how far the runs got:

| page_id | student-pages with a run seen (n) | seen only by a cut or a pause past the peak, no natural end (n) | share | T3: started, never saw an outcome (n) |
|---|---|---|---|---|
| a1p7 | 158 | 59 | 37.3% | 86 |
| a2p1 | 162 | 76 | 46.9% | 65 |
| a2p6 | 145 | 68 | 46.9% | 65 |
| a3p4 | 110 | 46 | 41.8% | 29 |
| a4p5 | 177 | 112 | 63.3% | 43 |
| a4p7 | 138 | 89 | 64.5% | 59 |
| a5p2 | 202 | 47 | 23.3% | 12 |
| a5p4 | 96 | 31 | 32.3% | 27 |
| a5p5 | 145 | 67 | 46.2% | 50 |

| inside T3 | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | all (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| runs cut before the first flooding only | 11 | fewer than 5 | 8 | fewer than 5 | fewer than 5 | 7 | fewer than 5 | fewer than 5 | 6 | 39 |
| some run cut while the map was flooding, before the peak | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | 0 | fewer than 5 | 8 |
| runs cut with no outcome logged only | 27 | 33 | 30 | 7 | 6 | 6 | fewer than 5 | fewer than 5 | fewer than 5 | 114 |
| no run cut: left open, never paused past the peak | 48 | 30 | 26 | 19 | 34 | 46 | 8 | 25 | 39 | 275 |
| other (settings unknown, or no curve for the set-up) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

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

| settings varied between consecutive runs | students (n) |
|---|---|
| none | 144 |
| rain+storm | 93 |
| rain+storm+water | 20 |
| storm | 20 |
| rain | 7 |
| storm+water | 5 |
| water | fewer than 5 |

Distinct set-ups (rain, storm, water, levees) among runs started:

| distinct set-ups on a2p1 (6 = six or more) | students (n) |
|---|---|
| 0 | 95 |
| 1 | 49 |
| 2 | 24 |
| 3 | 32 |
| 4 | 29 |
| 5 | 36 |
| 6 | 26 |

**a5p5** (open design inquiry). Settings varied between consecutive runs, levee use, and runs started with levees:

| settings varied between consecutive runs | students (n) |
|---|---|
| none | 208 |
| levees | 34 |
| rain+storm+levees | 18 |
| rain+storm | 7 |
| rain+storm+water+levees | 5 |
| rain+levees | fewer than 5 |
| rain | fewer than 5 |
| rain+storm+water | fewer than 5 |
| storm | fewer than 5 |
| storm+water | fewer than 5 |
| storm+water+levees | fewer than 5 |
| water+levees | fewer than 5 |

| levee use on a5p5 | students (n) |
|---|---|
| placed, ran with them, re-placed | 106 |
| none | 99 |
| placed, ran with them | 45 |
| placed, re-placed | 20 |
| placed | 12 |

| runs started with levees in place on a5p5 (5 = five or more) | students (n) |
|---|---|
| 0 | 131 |
| 1 | 90 |
| 2 | 30 |
| 3 | 11 |
| 4 | 9 |
| 5 | 11 |

For comparison, the two other levee pages, a4p5 (one named target) and a4p7 (an open goal, narrowed by its first
question):

| settings varied between consecutive runs | students (n) |
|---|---|
| none | 177 |
| levees | 35 |
| rain+storm+water+levees | 27 |
| rain+storm+water | 24 |
| water+levees | fewer than 5 |
| rain | fewer than 5 |
| storm | fewer than 5 |
| water | fewer than 5 |
| storm+levees | fewer than 5 |
| storm+water | fewer than 5 |
| rain+levees | fewer than 5 |
| rain+storm | fewer than 5 |
| rain+water | fewer than 5 |

| settings varied between consecutive runs | students (n) |
|---|---|
| none | 185 |
| levees | 45 |
| rain+storm+levees | 16 |
| rain+storm+water | 8 |
| rain+storm | 7 |
| rain+storm+water+levees | 7 |
| water+levees | fewer than 5 |
| water | fewer than 5 |
| rain | fewer than 5 |
| rain+water | fewer than 5 |
| storm | fewer than 5 |
| storm+water | fewer than 5 |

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

k-means with k = 8 (the number of rule-based types), seed 1502, k-means++ starts, ten restarts, on standardised
log(1 + x) of 18 features (runs started and completed; cuts past the peak, before the first flooding and with no outcome;
repeat, one-setting and several-setting pairs; one-factor pairs under L3; distinct set-ups; graph, gauge and layer
events; slider moves; pauses; levees placed; runs with levees; wall time). Adjusted Rand index between the clusters and
the rule-based types: **0.53** (0 is chance, 1 is identical).

| cluster | size (n) | T1 (n) | T2 (n) | T3 (n) | T4 (n) | T5 (n) | T6 (n) | T7 (n) | T8 (n) | largest type | purity |
|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | 771 | 629 | 99 | 43 | 0 | 0 | 0 | 0 | 0 | T1 | 81.6% |
| C2 | 619 | fewer than 5 | 9 | 210 | 0 | 13 | 32 | 24 | 327 | T8 | 52.8% |
| C3 | 392 | 0 | 0 | 22 | 0 | 48 | 306 | 11 | 5 | T6 | 78.1% |
| C4 | 312 | 0 | 0 | 66 | 90 | 12 | 42 | fewer than 5 | 98 | T8 | 31.4% |
| C5 | 197 | 0 | 0 | 0 | 0 | 187 | 9 | fewer than 5 | 0 | T5 | 94.9% |
| C6 | 78 | 0 | 0 | 78 | 0 | 0 | 0 | 0 | 0 | T3 | 100.0% |
| C7 | 78 | 0 | 0 | fewer than 5 | 73 | fewer than 5 | fewer than 5 | 0 | 0 | T4 | 93.6% |
| C8 | 68 | 0 | 5 | 15 | fewer than 5 | 8 | 19 | fewer than 5 | 16 | T6 | 27.9% |

The features that set each cluster apart (cluster centre, standardised):

| cluster | four features furthest from the mean (standardised log scale) |
|---|---|
| C1 | runs_started -1.2, distinct_setups -1.1, wall_s -1.0, pauses -0.7 |
| C2 | pairs_several -0.5, cut_past_peak -0.5, levees_added -0.4, runs_with_levee_at_start -0.4 |
| C3 | pairs_several +1.3, distinct_setups +0.9, runs_started +0.8, runs_completed +0.7 |
| C4 | levees_added +2.0, runs_with_levee_at_start +1.6, wall_s +0.5, distinct_setups +0.4 |
| C5 | onefactor_pairs_L3 +2.3, pairs_one +2.3, cut_past_peak +2.0, distinct_setups +1.8 |
| C6 | cut_no_outcome +4.1, runs_started +1.4, distinct_setups -1.2, slider +0.8 |
| C7 | runs_with_levee_at_start +3.7, levees_added +2.6, pairs_one +2.4, onefactor_pairs_L3 +2.1 |
| C8 | map_layer +5.3, graph_tab +1.5, slider +0.7, wall_s +0.7 |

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

How many different types a student shows over the pages they visited (median 9 pages), and how concentrated:
the share of a student's pages in their most frequent type has quartiles 0.33, 0.44, 0.62.

| distinct types across the pages a student visited | students (n) |
|---|---|
| 1 | 30 |
| 2 | 32 |
| 3 | 47 |
| 4 | 92 |
| 5 | 83 |
| 6 | 21 |
| 7 | fewer than 5 |

| type | students with it on at least one page (n) | students with it on half or more of their pages (n) |
|---|---|---|
| T1 | 174 | 79 |
| T2 | 86 | fewer than 5 |
| T3 | 188 | 26 |
| T4 | 104 | 0 |
| T5 | 147 | 0 |
| T6 | 209 | fewer than 5 |
| T7 | 39 | 0 |
| T8 | 204 | 15 |

Type on a page against type on the student's next page, in module order:

| type on a page | next page T1 (n) | next page T2 (n) | next page T3 (n) | next page T4 (n) | next page T5 (n) | next page T6 (n) | next page T7 (n) | next page T8 (n) | same type next page |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 368 | 25 | 61 | 15 | fewer than 5 | 28 | 0 | 53 | 66.8% |
| T2 | 25 | 14 | 14 | 6 | 5 | 16 | fewer than 5 | 8 | 15.6% |
| T3 | 80 | 37 | 134 | 12 | 17 | 55 | 5 | 43 | 35.0% |
| T4 | fewer than 5 | 0 | 6 | 28 | fewer than 5 | 66 | 0 | 5 | 25.0% |
| T5 | 16 | 8 | 19 | fewer than 5 | 95 | 43 | 11 | 66 | 36.4% |
| T6 | 65 | 5 | 59 | 30 | 64 | 56 | 7 | 117 | 13.9% |
| T7 | 0 | fewer than 5 | fewer than 5 | 5 | 10 | 7 | 0 | 10 | 0.0% |
| T8 | 32 | 13 | 48 | 66 | 55 | 62 | 5 | 91 | 24.5% |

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
