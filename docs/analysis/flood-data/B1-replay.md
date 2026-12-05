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

All 306 non-empty records were read (0 refusals): 2515 student-pages (a student with any event on a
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
page, rain, storm days and starting water level: 3738 outcomes over 106 keys. In 1717 of 1854 (key, hour) cells
(92.6%) every outcome logged at that hour has the same flooded area (to 0.01 acre), which is what makes the
reconstruction usable. A key's peak hour is the hour whose median area is largest; it is "bracketed" when a later hour
shows less (52 keys); 48 keys never exceed 1 acre (a storm that does not flood on that page). Keys with 20 or more
outcomes:

| page, rain, storm days, water | outcomes (n) | hours observed (n) | peak hour | peak acres | peak bracketed | first hour >1 acre | rain stops (hour) |
|---|---|---|---|---|---|---|---|
| a5p2, heavy, 3, high | 288 | 103 | 95 | 1822 | yes | 0 | 96 |
| a5p2, extreme, 4, high | 262 | 85 | 121 | 3261 | yes | 61 | 120 |
| a1p7, medium, 2, medium | 189 | 87 | never floods | 0 | - | - | 72 |
| a2p1, heavy, 3, medium | 188 | 81 | 95 | 1416 | yes | 72 | 96 |
| a4p5, heavy, 3, high | 187 | 69 | 95 | 1812 | yes | 48 | 96 |
| a2p6, heavy, 2, medium | 167 | 72 | 73 | 1046 | yes | 59 | 72 |
| a2p1, heavy, 1, medium | 166 | 86 | never floods | 0 | - | - | 48 |
| a1p7, heavy, 3, medium | 164 | 83 | 91 | 1703 | yes | 62 | 96 |
| a2p6, heavy, 2, low | 155 | 74 | 70 | 431 | yes | 60 | 72 |
| a3p4, heavy, 3, high | 154 | 73 | 95 | 1812 | yes | 43 | 96 |
| a2p1, heavy, 2, medium | 135 | 67 | 72 | 736 | yes | 66 | 72 |
| a5p4, heavy, 3, high | 109 | 41 | 96 | 2448 | yes | 49 | 96 |
| a1p7, heavy, 3, high | 107 | 66 | 96 | 1750 | yes | 42 | 96 |
| a2p6, heavy, 2, high | 106 | 57 | 75 | 1391 | yes | 51 | 72 |
| a2p6, medium, 2, medium | 98 | 52 | never floods | 0 | - | - | 72 |
| a2p1, medium, 3, medium | 93 | 47 | 95 | 716 | yes | 85 | 96 |
| a5p5, extreme, 3, medium | 89 | 39 | 96 | 1972 | yes | 68 | 96 |
| a2p1, medium, 2, medium | 87 | 43 | never floods | 0 | - | - | 72 |
| a2p6, medium, 2, high | 87 | 43 | 70 | 762 | yes | 60 | 72 |
| a4p7, heavy, 3, medium | 86 | 48 | 95 | 1393 | yes | 64 | 96 |
| a2p6, medium, 2, low | 74 | 38 | never floods | 0 | - | - | 72 |
| a2p1, light, 3, medium | 70 | 47 | never floods | 0 | - | - | 96 |
| a5p2, extreme, 4, medium | 63 | 38 | 120 | 3179 | yes | 54 | 120 |
| a4p5, medium, 2, medium | 54 | 37 | never floods | 0 | - | - | 72 |
| a3p4, medium, 2, medium | 42 | 28 | never floods | 0 | - | - | 72 |
| a5p2, heavy, 3, medium | 37 | 21 | 130 | 3080 | yes | 92 | 96 |
| a4p7, medium, 2, medium | 31 | 17 | never floods | 0 | - | - | 72 |
| a2p6, heavy, 3, low | 29 | 21 | 97 | 1319 | yes | 80 | 96 |
| a4p7, heavy, 3, high | 25 | 18 | 95 | 1812 | yes | 53 | 96 |
| a2p1, heavy, 3, high | 24 | 14 | 81 | 1510 | yes | 81 | 96 |
| a2p6, heavy, 3, high | 21 | 15 | 83 | 1834 | yes | 47 | 96 |
| a2p1, medium, 1, medium | 20 | 13 | never floods | 0 | - | - | 48 |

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

| claim | produced heading not derivable because |
|---|---|
| ST-F-020 | levees placed on one bank |
| ST-F-023 | levees placed on one bank |

## 3. Headline, per placement (measured)

Denominator: students with any event on the placement. "Produced" is the claim state's produced heading (runs, pairs
of runs or separate-page runs that meet `reveal-flood.json`'s conditions). "Any experience" includes the display
experiences (graph, gauge, slider, layer), which do not depend on runs.

| page_id | students (n) | started a run (n) | any experience L1 (n) | any experience L3 (n) | claims in reach, students (n) | claims in reach per student (mean) | produced any claim L1 (n) | produced any claim L2 (n) | produced any claim L3 (n) | claims produced per student L1 (mean) | L2 (mean) | L3 (mean) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 284 | 244 | 232 | 234 | 284 | 9.14 | 99 | 152 | 116 | 0.75 | 1.14 | 0.88 |
| a2p1 | 291 | 227 | 178 | 206 | 291 | 8.59 | 86 | 157 | 148 | 1.13 | 3.32 | 2.44 |
| a2p6 | 281 | 210 | 198 | 199 | 281 | 8.84 | 77 | 147 | 122 | 0.39 | 1.04 | 0.77 |
| a3p4 | 281 | 139 | 137 | 145 | 281 | 8.71 | 64 | 83 | 71 | 0.81 | 0.95 | 0.88 |
| a4p5 | 283 | 220 | 208 | 219 | 283 | 9.56 | 65 | 144 | 119 | 0.83 | 2.12 | 1.69 |
| a4p7 | 279 | 197 | 195 | 196 | 279 | 9.41 | 49 | 121 | 105 | 0.55 | 1.78 | 1.40 |
| a5p2 | 284 | 214 | 182 | 202 | 284 | 9.27 | 155 | 197 | 190 | 1.59 | 2.53 | 2.27 |
| a5p4 | 250 | 123 | 85 | 86 | 250 | 8.99 | 65 | 72 | 67 | 0.72 | 0.77 | 0.73 |
| a5p5 | 282 | 195 | 198 | 199 | 282 | 10.11 | 78 | 123 | 105 | 0.75 | 1.36 | 1.14 |
| all | 306 | - | 277 | 277 | 306 | - | 211 | 248 | 233 | - | - | - |

## 4. Runs each lens reads, and how far abandoned runs got (measured)

| page_id | runs started (n) | L1 read (n) | L2 read (n) | L2late read (n) | L3 past peak read (n) | students with a readable run L1 (n) | L2 (n) | L2late (n) | L3 (n) | students started (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 539 | 132 | 281 | 235 | 238 | 99 | 152 | 133 | 135 | 244 |
| a2p1 | 938 | 158 | 567 | 526 | 529 | 86 | 157 | 154 | 154 | 227 |
| a2p6 | 758 | 152 | 471 | 421 | 416 | 77 | 147 | 139 | 138 | 210 |
| a3p4 | 217 | 69 | 104 | 89 | 89 | 64 | 83 | 76 | 76 | 139 |
| a4p5 | 488 | 80 | 278 | 217 | 216 | 65 | 144 | 128 | 129 | 220 |
| a4p7 | 486 | 57 | 276 | 215 | 215 | 49 | 121 | 109 | 109 | 197 |
| a5p2 | 577 | 257 | 445 | 436 | 429 | 155 | 197 | 194 | 194 | 214 |
| a5p4 | 145 | 67 | 78 | 75 | 75 | 65 | 72 | 70 | 70 | 123 |
| a5p5 | 438 | 99 | 295 | 249 | 246 | 78 | 123 | 111 | 110 | 195 |
| all | 4586 | 1071 | 2795 | 2463 | 2453 | - | - | - | - | - |

Of 4586 runs started, L1 reads 1071, L2 2795, L2late 2463 and L3 (condition A) 2453. Runs read under each L3 group, all pages:

| seen-enough group | runs read, all pages (n) |
|---|---|
| L1 | 1071 |
| A | 2453 |
| B | 1791 |
| C | 1795 |
| D | 1378 |
| E | 2278 |

**The natural-end effect under L2, split by how far the run got.** Abandoned runs, by the hour of the cut against their
storm's rain and against the reconstructed curve:

| page_id | abandoned (n) | no outcome (n) | cut before rain (n) | cut during rain (n) | cut after rain stopped (n) | storm or hours unknown (n) | >1 acre flooded at cut (n) | before first flooding (n) | past first flooding (n) | A past peak (n) | B (n) | C (n) | D (n) | E (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 238 | 89 | 20 | 26 | 103 | 0 | 28 | 92 | 57 | 106 | 25 | 22 | 28 | 95 |
| a2p1 | 610 | 201 | 15 | 26 | 368 | 0 | 118 | 200 | 209 | 371 | 112 | 109 | 92 | 362 |
| a2p6 | 457 | 138 | 19 | 31 | 269 | 0 | 124 | 101 | 218 | 264 | 110 | 113 | 92 | 226 |
| a3p4 | 57 | 22 | 6 | 9 | 20 | 0 | 7 | 24 | 11 | 20 | 5 | 5 | fewer than 5 | 16 |
| a4p5 | 239 | 41 | 21 | 40 | 137 | 0 | 112 | 69 | 126 | 136 | 88 | 88 | 18 | 107 |
| a4p7 | 269 | 50 | 24 | 37 | 158 | 0 | 150 | 52 | 167 | 158 | 122 | 122 | 20 | 150 |
| a5p2 | 219 | 31 | 5 | fewer than 5 | 179 | 0 | 130 | 16 | 172 | 172 | 120 | 127 | 41 | 101 |
| a5p4 | 18 | 7 | fewer than 5 | fewer than 5 | 8 | 0 | fewer than 5 | 8 | fewer than 5 | 8 | fewer than 5 | fewer than 5 | 0 | 6 |
| a5p5 | 216 | 20 | 19 | 27 | 150 | 0 | 158 | 32 | 163 | 147 | 135 | 135 | 12 | 144 |
| all | 2323 | 599 | 130 | 202 | 1392 | 0 | 830 | 594 | 1126 | 1382 | 720 | 724 | 307 | 1207 |

Cut hour by phase (quartiles, of 336 hours):

| page_id | phase | runs (n) | cut hour q1 | median | q3 |
|---|---|---|---|---|---|
| a1p7 | before-rain | 20 | 0 | 5.5 | 17.25 |
| a1p7 | during-rain | 26 | 35.25 | 45 | 63.75 |
| a1p7 | after-rain | 103 | 114 | 155 | 206.5 |
| a2p1 | before-rain | 15 | 1.5 | 9 | 16.5 |
| a2p1 | during-rain | 26 | 42 | 48 | 69.5 |
| a2p1 | after-rain | 368 | 114 | 147 | 202.25 |
| a2p6 | before-rain | 19 | 1.5 | 9 | 12 |
| a2p6 | during-rain | 31 | 43 | 53 | 65.5 |
| a2p6 | after-rain | 269 | 96 | 139 | 197 |
| a3p4 | before-rain | 6 | 4.5 | 7.5 | 11.25 |
| a3p4 | during-rain | 9 | 32 | 51 | 53 |
| a3p4 | after-rain | 20 | 138 | 161.5 | 214.5 |
| a4p5 | before-rain | 21 | 7 | 12 | 16 |
| a4p5 | during-rain | 40 | 46.5 | 75.5 | 87.5 |
| a4p5 | after-rain | 137 | 99 | 112 | 165 |
| a4p7 | before-rain | 24 | 1.5 | 9 | 13 |
| a4p7 | during-rain | 37 | 58 | 84 | 89 |
| a4p7 | after-rain | 158 | 98.25 | 113 | 150 |
| a5p2 | before-rain | 5 | 8 | 9 | 11 |
| a5p2 | during-rain | fewer than 5 | - | - | - |
| a5p2 | after-rain | 179 | 122 | 162 | 231 |
| a5p4 | before-rain | fewer than 5 | - | - | - |
| a5p4 | during-rain | fewer than 5 | - | - | - |
| a5p4 | after-rain | 8 | 99 | 121.5 | 208.5 |
| a5p5 | before-rain | 19 | 4.5 | 8 | 14.5 |
| a5p5 | during-rain | 27 | 65 | 84 | 90 |
| a5p5 | after-rain | 150 | 99.25 | 108 | 158.5 |

## 5. Experiences, per placement (measured)

Students who produced each experience on the page, and on any page. Denominators:

|  | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | any page (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| students (denominator) | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 306 |

**L1 (our readers as built):**

| experience | detectable | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | any page (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EXP-F-ran | today | 99 | 86 | 77 | 64 | 65 | 49 | 155 | 65 | 78 | 211 |
| EXP-F-predicted-then-ran | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-changed-one-setting | today | 5 | 30 | 36 | 0 | 5 | fewer than 5 | 5 | 0 | 10 | 61 |
| EXP-F-repeated-setup | today | 13 | 0 | 9 | 5 | 7 | fewer than 5 | 17 | fewer than 5 | fewer than 5 | 45 |
| EXP-F-opened-graph | today | 105 | 30 | 82 | 65 | 69 | 48 | 32 | 17 | 84 | 203 |
| EXP-F-opened-gauge | today | 0 | 0 | 152 | 70 | 59 | 116 | 30 | 14 | 75 | 191 |
| EXP-F-moved-time-slider | today | 194 | 130 | 124 | 68 | 129 | 106 | 94 | 20 | 79 | 265 |
| EXP-F-opened-map-layer | today | 45 | 11 | 9 | 17 | 9 | fewer than 5 | 0 | fewer than 5 | 6 | 79 |
| EXP-F-placed-levee | today | 0 | 0 | 0 | 0 | 145 | 134 | 0 | 0 | 183 | 194 |
| EXP-F-ran-with-levee | today | 0 | 0 | 0 | 0 | 28 | 26 | 0 | 0 | 63 | 86 |
| EXP-F-saw-flood-after-rain | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-other-bank-worse | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-compared-given-picture | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-met-flood-diamond | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-levees-not-keep-dry | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-answered-opening | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-surprising-outcome | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**L2:**

| experience | detectable | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | any page (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EXP-F-ran | today | 152 | 157 | 147 | 83 | 144 | 121 | 197 | 72 | 123 | 248 |
| EXP-F-predicted-then-ran | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-changed-one-setting | today | 23 | 117 | 103 | fewer than 5 | 32 | 45 | 16 | fewer than 5 | 43 | 166 |
| EXP-F-repeated-setup | today | 29 | 12 | 26 | 9 | 19 | 8 | 18 | fewer than 5 | 10 | 89 |
| EXP-F-opened-graph | today | 105 | 30 | 82 | 65 | 69 | 48 | 32 | 17 | 84 | 203 |
| EXP-F-opened-gauge | today | 0 | 0 | 152 | 70 | 59 | 116 | 30 | 14 | 75 | 191 |
| EXP-F-moved-time-slider | today | 194 | 130 | 124 | 68 | 129 | 106 | 94 | 20 | 79 | 265 |
| EXP-F-opened-map-layer | today | 45 | 11 | 9 | 17 | 9 | fewer than 5 | 0 | fewer than 5 | 6 | 79 |
| EXP-F-placed-levee | today | 0 | 0 | 0 | 0 | 145 | 134 | 0 | 0 | 183 | 194 |
| EXP-F-ran-with-levee | today | 0 | 0 | 0 | 0 | 81 | 89 | 0 | 0 | 105 | 147 |
| EXP-F-saw-flood-after-rain | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-other-bank-worse | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-compared-given-picture | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-met-flood-diamond | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-levees-not-keep-dry | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-answered-opening | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-surprising-outcome | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

**L3 (condition A, past the peak):**

| experience | detectable | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | any page (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| EXP-F-ran | today | 135 | 154 | 138 | 76 | 129 | 109 | 194 | 70 | 110 | 236 |
| EXP-F-predicted-then-ran | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-changed-one-setting | today | 18 | 111 | 95 | fewer than 5 | 26 | 36 | 13 | 0 | 35 | 155 |
| EXP-F-repeated-setup | today | 24 | 11 | 22 | 7 | 16 | 5 | 18 | fewer than 5 | 9 | 77 |
| EXP-F-opened-graph | today | 105 | 30 | 82 | 65 | 69 | 48 | 32 | 17 | 84 | 203 |
| EXP-F-opened-gauge | today | 0 | 0 | 152 | 70 | 59 | 116 | 30 | 14 | 75 | 191 |
| EXP-F-moved-time-slider | today | 194 | 130 | 124 | 68 | 129 | 106 | 94 | 20 | 79 | 265 |
| EXP-F-opened-map-layer | today | 45 | 11 | 9 | 17 | 9 | fewer than 5 | 0 | fewer than 5 | 6 | 79 |
| EXP-F-placed-levee | today | 0 | 0 | 0 | 0 | 145 | 134 | 0 | 0 | 183 | 194 |
| EXP-F-ran-with-levee | today | 0 | 0 | 0 | 0 | 73 | 82 | 0 | 0 | 92 | 137 |
| EXP-F-saw-flood-after-rain | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-other-bank-worse | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-compared-given-picture | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-met-flood-diamond | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-saw-levees-not-keep-dry | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-answered-opening | today | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| EXP-F-surprising-outcome | never | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Only `EXP-F-ran`, `changed-one-setting`, `repeated-setup` and `ran-with-levee` depend on runs; the display
experiences are the same under every lens. **Cannot be produced from these logs (B0 section 4.2):**
`EXP-F-saw-flood-after-rain` (no time course), `EXP-F-answered-opening` (no opening existed), and six that our own
record cannot show either: `predicted-then-ran`, `saw-other-bank-worse`, `compared-given-picture`, `met-flood-diamond`,
`saw-levees-not-keep-dry`, `surprising-outcome`. They are zero above by construction, not by measurement.

## 6. Claims (measured)

### 6.1 Overall

Per claim (of 306 students): within reach on some page; produced evidence (any page); revealing pieces (pairs of runs,
single runs, or separate-page runs); consulted a display its reveal reads (graph, gauge or maps tab, map layer, time
slider: the same under every lens); and nothing under any heading on any page. The predicted and stated headings are
empty for every student (no thinking box or statement card existed).

| claim | seen-enough group | in reach on some page L1 (n) | L3 (n) | produced L1 (n) | L2 (n) | L2late (n) | L3 (n) | revealing pieces L1 (n) | L2 (n) | L3 (n) | consulted the display (n) | nothing under any heading on any page L1 (n) | L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | B | 306 | 306 | 93 | 157 | 155 | 138 | 156 | 429 | 312 | 265 | 36 | 36 |
| ST-F-002 | B | 306 | 306 | 93 | 157 | 155 | 138 | 156 | 429 | 312 | 265 | 36 | 36 |
| ST-F-004 | A | 93 | 119 | 24 | 104 | 92 | 92 | 33 | 287 | 248 | 0 | 282 | 214 |
| ST-F-005 | A | 306 | 306 | 22 | 103 | 97 | 98 | 35 | 279 | 264 | 203 | 103 | 97 |
| ST-F-006 | A | 306 | 306 | 14 | 69 | 64 | 65 | 16 | 163 | 147 | 203 | 103 | 100 |
| ST-F-008 | A | 306 | 306 | 21 | 85 | 81 | 82 | 27 | 179 | 166 | 203 | 103 | 99 |
| ST-F-009 | C | 306 | 306 | 39 | 106 | 102 | 40 | 44 | 157 | 45 | 272 | 34 | 34 |
| ST-F-010 | E | 302 | 299 | 6 | 26 | 23 | 16 | 7 | 59 | 33 | 220 | 85 | 84 |
| ST-F-011 | E | 21 | 80 | 23 | 92 | 83 | 60 | 30 | 260 | 162 | 220 | 85 | 85 |
| ST-F-014 | A | 306 | 306 | 119 | 180 | 176 | 177 | 231 | 565 | 516 | 206 | 88 | 81 |
| ST-F-015 | D | 306 | 306 | 211 | 248 | 237 | 222 | 1071 | 2795 | 1378 | 203 | 64 | 62 |
| ST-F-019 | A | 297 | 297 | 8 | 39 | 33 | 33 | 14 | 199 | 152 | 0 | 298 | 273 |
| ST-F-020 | E | 8 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 190 | 116 | 116 |
| ST-F-021 | A | 8 | 29 | 11 | 66 | 53 | 53 | 26 | 927 | 735 | 265 | 41 | 41 |
| ST-F-023 | A | 8 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 306 | 306 |
| ST-F-026 | D | 297 | 297 | fewer than 5 | 10 | 9 | 5 | 7 | 22 | 11 | 203 | 102 | 102 |
| ST-F-027 | A | 10 | 37 | 125 | 173 | 170 | 171 | 256 | 544 | 505 | 203 | 91 | 86 |
| ST-F-028 | A | 0 | fewer than 5 | 160 | 191 | 187 | 188 | 418 | 790 | 733 | 203 | 85 | 78 |
| ST-F-029 | E | 6 | 26 | 45 | 73 | 69 | 69 | 55 | 166 | 152 | 191 | 114 | 114 |
| ST-F-030 | A | 0 | 0 | 8 | 39 | 33 | 33 | 14 | 199 | 152 | 0 | 298 | 273 |
| ST-F-031 | A | fewer than 5 | fewer than 5 | 76 | 125 | 118 | 118 | 122 | 534 | 451 | 203 | 99 | 96 |
| ST-F-032 | C | 306 | 306 | 39 | 106 | 102 | 40 | 44 | 157 | 45 | 272 | 34 | 34 |

Reading notes (inferred): ST-F-015 is produced by every student with any completed run, because its reveal varies the
time period, which every page fixes, so each run in its design is one "separate-page" piece (the owner's ruling 3 on
G3); the same holds for ST-F-014, 027, 028 and 031, whose "produced" therefore means "ran one arm of the comparison on
one page", the weakest evidence the readers list. ST-F-019 and ST-F-030 share one condition (no levees against levees
placed), so their counts are identical; so do ST-F-001 and 002, and ST-F-009 and 032.

### 6.2 Per placement

#### a1p7 (denominator: 284 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 284 | 283 | 44 | 56 | 46 | 50 | 72 | 56 | 194 | 73 | 73 |
| ST-F-002 | 284 | 283 | 44 | 56 | 46 | 50 | 72 | 56 | 194 | 73 | 73 |
| ST-F-004 | 44 | 45 | fewer than 5 | 11 | 9 | fewer than 5 | 15 | 12 | 0 | 282 | 275 |
| ST-F-005 | 283 | 283 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 105 | 179 | 178 |
| ST-F-006 | 284 | 283 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 105 | 179 | 179 |
| ST-F-008 | 284 | 283 | 0 | 0 | 0 | 0 | 0 | 0 | 105 | 179 | 179 |
| ST-F-009 | 283 | 283 | fewer than 5 | 5 | fewer than 5 | fewer than 5 | 6 | fewer than 5 | 217 | 67 | 67 |
| ST-F-010 | 0 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 6 | 5 | 105 | 178 | 178 |
| ST-F-011 | 0 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 105 | 178 | 178 |
| ST-F-014 | 283 | 282 | 19 | 30 | 27 | 23 | 52 | 45 | 113 | 164 | 160 |
| ST-F-015 | 282 | 282 | 99 | 152 | 112 | 132 | 281 | 160 | 105 | 133 | 129 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 194 | 90 | 90 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 105 | 179 | 179 |
| ST-F-027 | fewer than 5 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 105 | 179 | 179 |
| ST-F-028 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 105 | 179 | 179 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 105 | 179 | 179 |
| ST-F-032 | 283 | 283 | fewer than 5 | 5 | fewer than 5 | fewer than 5 | 6 | fewer than 5 | 217 | 67 | 67 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-020, ST-F-023, ST-F-029, ST-F-030.

#### a2p1 (denominator: 291 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 248 | 246 | 44 | 117 | 87 | 46 | 129 | 93 | 130 | 138 | 120 |
| ST-F-002 | 248 | 246 | 44 | 117 | 87 | 46 | 129 | 93 | 130 | 138 | 120 |
| ST-F-004 | 75 | 99 | 19 | 80 | 74 | 23 | 178 | 162 | 0 | 272 | 217 |
| ST-F-005 | 290 | 288 | 21 | 102 | 97 | 34 | 274 | 260 | 30 | 244 | 177 |
| ST-F-006 | 291 | 290 | 14 | 68 | 65 | 16 | 160 | 146 | 30 | 250 | 204 |
| ST-F-008 | 291 | 291 | 21 | 85 | 82 | 27 | 178 | 166 | 30 | 245 | 189 |
| ST-F-009 | 290 | 290 | 37 | 103 | 37 | 42 | 141 | 42 | 137 | 135 | 135 |
| ST-F-010 | 0 | 0 | fewer than 5 | 10 | fewer than 5 | fewer than 5 | 12 | fewer than 5 | 30 | 260 | 258 |
| ST-F-011 | 0 | 0 | fewer than 5 | 7 | fewer than 5 | fewer than 5 | 7 | fewer than 5 | 30 | 260 | 257 |
| ST-F-014 | 273 | 264 | 5 | 16 | 15 | 5 | 16 | 15 | 32 | 254 | 247 |
| ST-F-015 | 196 | 183 | 86 | 157 | 122 | 158 | 567 | 250 | 30 | 189 | 156 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 130 | 161 | 161 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30 | 261 | 261 |
| ST-F-027 | 9 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | 30 | 261 | 261 |
| ST-F-028 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30 | 261 | 261 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30 | 261 | 261 |
| ST-F-032 | 290 | 290 | 37 | 103 | 37 | 42 | 141 | 42 | 137 | 135 | 135 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-020, ST-F-023, ST-F-029, ST-F-030.

#### a2p6 (denominator: 281 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 209 | 176 | fewer than 5 | 6 | 5 | fewer than 5 | 7 | 6 | 124 | 155 | 155 |
| ST-F-002 | 209 | 176 | fewer than 5 | 6 | 5 | fewer than 5 | 7 | 6 | 124 | 155 | 155 |
| ST-F-004 | 61 | 51 | fewer than 5 | 25 | 22 | 5 | 79 | 67 | 0 | 278 | 259 |
| ST-F-005 | 260 | 185 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 82 | 199 | 198 |
| ST-F-006 | 267 | 217 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-008 | 260 | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-009 | 244 | 244 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 158 | 123 | 123 |
| ST-F-010 | 278 | 275 | 0 | 6 | fewer than 5 | 0 | 11 | fewer than 5 | 153 | 128 | 127 |
| ST-F-011 | 21 | 80 | 22 | 84 | 59 | 27 | 245 | 156 | 150 | 128 | 119 |
| ST-F-014 | 261 | 242 | fewer than 5 | 11 | 8 | fewer than 5 | 11 | 8 | 83 | 196 | 193 |
| ST-F-015 | 159 | 132 | 77 | 147 | 113 | 152 | 471 | 244 | 82 | 156 | 137 |
| ST-F-020 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 149 | 132 | 132 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 124 | 157 | 157 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-027 | 10 | 37 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-028 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 152 | 129 | 129 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 82 | 199 | 199 |
| ST-F-032 | 244 | 244 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 158 | 123 | 123 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-023, ST-F-030.

#### a3p4 (denominator: 281 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 205 | 173 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 68 | 212 | 212 |
| ST-F-002 | 205 | 173 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 68 | 212 | 212 |
| ST-F-004 | 61 | 46 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | 281 | 280 |
| ST-F-005 | 260 | 185 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 216 | 216 |
| ST-F-006 | 267 | 217 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 216 | 216 |
| ST-F-008 | 260 | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 216 | 216 |
| ST-F-009 | 244 | 244 | 0 | 0 | 0 | 0 | 0 | 0 | 108 | 173 | 173 |
| ST-F-010 | 278 | 272 | 0 | 0 | 0 | 0 | 0 | 0 | 80 | 201 | 201 |
| ST-F-011 | 13 | 40 | 0 | 0 | 0 | 0 | 0 | 0 | 74 | 207 | 207 |
| ST-F-014 | 259 | 236 | 53 | 59 | 58 | 58 | 69 | 65 | 68 | 184 | 180 |
| ST-F-015 | 142 | 117 | 64 | 83 | 67 | 69 | 104 | 73 | 65 | 185 | 184 |
| ST-F-020 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 61 | 220 | 220 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 68 | 213 | 213 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 216 | 216 |
| ST-F-027 | 10 | 37 | 53 | 59 | 58 | 58 | 69 | 65 | 65 | 187 | 183 |
| ST-F-028 | 0 | 0 | 54 | 60 | 59 | 59 | 70 | 66 | 65 | 186 | 182 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 70 | 211 | 211 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 216 | 216 |
| ST-F-032 | 244 | 244 | 0 | 0 | 0 | 0 | 0 | 0 | 108 | 173 | 173 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-023, ST-F-030.

#### a4p5 (denominator: 283 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 205 | 173 | 7 | 13 | 9 | 9 | 16 | 11 | 129 | 150 | 150 |
| ST-F-002 | 205 | 173 | 7 | 13 | 9 | 9 | 16 | 11 | 129 | 150 | 150 |
| ST-F-004 | 66 | 52 | 0 | fewer than 5 | fewer than 5 | 0 | 5 | fewer than 5 | 0 | 283 | 282 |
| ST-F-005 | 262 | 186 | 0 | 0 | 0 | 0 | 0 | 0 | 69 | 214 | 214 |
| ST-F-006 | 269 | 219 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 69 | 214 | 214 |
| ST-F-008 | 262 | 202 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 69 | 214 | 214 |
| ST-F-009 | 246 | 246 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 157 | 126 | 126 |
| ST-F-010 | 280 | 274 | fewer than 5 | 5 | fewer than 5 | fewer than 5 | 11 | 6 | 86 | 196 | 196 |
| ST-F-011 | 13 | 40 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 79 | 204 | 204 |
| ST-F-014 | 217 | 194 | 41 | 98 | 90 | 53 | 169 | 144 | 73 | 183 | 157 |
| ST-F-015 | 132 | 115 | 65 | 144 | 78 | 80 | 278 | 98 | 69 | 169 | 160 |
| ST-F-019 | 283 | 283 | fewer than 5 | 16 | 14 | 5 | 55 | 36 | 0 | 279 | 269 |
| ST-F-020 | fewer than 5 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 235 | 235 |
| ST-F-021 | fewer than 5 | 13 | 0 | 20 | 15 | 0 | 75 | 31 | 129 | 154 | 150 |
| ST-F-023 | fewer than 5 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 283 | 283 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 69 | 214 | 214 |
| ST-F-027 | 8 | 25 | 41 | 98 | 90 | 53 | 169 | 144 | 69 | 186 | 158 |
| ST-F-028 | 0 | 0 | 43 | 103 | 94 | 55 | 179 | 151 | 69 | 184 | 154 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 59 | 224 | 224 |
| ST-F-030 | 0 | 0 | fewer than 5 | 16 | 14 | 5 | 55 | 36 | 0 | 279 | 269 |
| ST-F-031 | 0 | 0 | 23 | 65 | 59 | 24 | 109 | 86 | 69 | 200 | 182 |
| ST-F-032 | 246 | 246 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 157 | 126 | 126 |

#### a4p7 (denominator: 279 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 201 | 168 | 21 | 72 | 65 | 27 | 161 | 115 | 106 | 164 | 149 |
| ST-F-002 | 201 | 168 | 21 | 72 | 65 | 27 | 161 | 115 | 106 | 164 | 149 |
| ST-F-004 | 69 | 61 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 0 | 279 | 278 |
| ST-F-005 | 258 | 183 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 231 | 231 |
| ST-F-006 | 265 | 216 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 231 | 231 |
| ST-F-008 | 258 | 199 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 231 | 231 |
| ST-F-009 | 242 | 242 | 0 | 0 | 0 | 0 | 0 | 0 | 121 | 158 | 158 |
| ST-F-010 | 275 | 267 | 0 | fewer than 5 | fewer than 5 | 0 | 16 | 12 | 129 | 150 | 150 |
| ST-F-011 | 13 | 39 | 0 | 0 | 0 | 0 | 0 | 0 | 128 | 151 | 151 |
| ST-F-014 | 191 | 153 | 12 | 25 | 24 | 14 | 58 | 51 | 49 | 222 | 217 |
| ST-F-015 | 117 | 99 | 49 | 121 | 57 | 57 | 276 | 77 | 48 | 196 | 191 |
| ST-F-019 | 276 | 268 | fewer than 5 | 17 | 12 | fewer than 5 | 48 | 30 | 0 | 278 | 267 |
| ST-F-020 | fewer than 5 | 23 | 0 | 0 | 0 | 0 | 0 | 0 | 114 | 165 | 165 |
| ST-F-021 | fewer than 5 | 15 | fewer than 5 | 38 | 28 | 7 | 288 | 197 | 106 | 170 | 164 |
| ST-F-023 | fewer than 5 | 23 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 279 | 279 |
| ST-F-026 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 48 | 231 | 231 |
| ST-F-027 | 6 | 13 | 12 | 25 | 24 | 14 | 58 | 51 | 48 | 223 | 218 |
| ST-F-028 | 0 | 0 | 12 | 27 | 25 | 14 | 61 | 52 | 48 | 223 | 217 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 116 | 163 | 163 |
| ST-F-030 | 0 | 0 | fewer than 5 | 17 | 12 | fewer than 5 | 48 | 30 | 0 | 278 | 267 |
| ST-F-031 | 0 | 0 | 21 | 80 | 76 | 27 | 186 | 152 | 48 | 220 | 188 |
| ST-F-032 | 242 | 242 | 0 | 0 | 0 | 0 | 0 | 0 | 121 | 158 | 158 |

#### a5p2 (denominator: 284 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 197 | 151 | 10 | 22 | 14 | 10 | 26 | 14 | 94 | 183 | 181 |
| ST-F-002 | 197 | 151 | 10 | 22 | 14 | 10 | 26 | 14 | 94 | 183 | 181 |
| ST-F-004 | 74 | 66 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 6 | fewer than 5 | 0 | 283 | 283 |
| ST-F-005 | 262 | 186 | 0 | 0 | 0 | 0 | 0 | 0 | 32 | 252 | 252 |
| ST-F-006 | 270 | 219 | 0 | 0 | 0 | 0 | 0 | 0 | 32 | 252 | 252 |
| ST-F-008 | 263 | 202 | 0 | 0 | 0 | 0 | 0 | 0 | 32 | 252 | 252 |
| ST-F-009 | 246 | 245 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 107 | 177 | 177 |
| ST-F-010 | 280 | 270 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 36 | 246 | 246 |
| ST-F-011 | 13 | 40 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 36 | 248 | 248 |
| ST-F-014 | 189 | 158 | 67 | 145 | 143 | 76 | 190 | 188 | 32 | 196 | 130 |
| ST-F-015 | 108 | 91 | 155 | 197 | 157 | 257 | 445 | 298 | 32 | 123 | 121 |
| ST-F-020 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 27 | 257 | 257 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 94 | 190 | 190 |
| ST-F-026 | 284 | 284 | fewer than 5 | 10 | 5 | 7 | 22 | 11 | 32 | 249 | 248 |
| ST-F-027 | 5 | 10 | 67 | 145 | 143 | 76 | 190 | 188 | 32 | 196 | 130 |
| ST-F-028 | 0 | fewer than 5 | 135 | 168 | 167 | 224 | 393 | 385 | 32 | 140 | 110 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30 | 254 | 254 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 32 | 252 | 252 |
| ST-F-032 | 246 | 245 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 107 | 177 | 177 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-023, ST-F-030.

#### a5p4 (denominator: 250 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 169 | 125 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 20 | 226 | 226 |
| ST-F-002 | 169 | 125 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 20 | 226 | 226 |
| ST-F-004 | 68 | 58 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 0 | 250 | 250 |
| ST-F-005 | 230 | 162 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 233 | 233 |
| ST-F-006 | 237 | 190 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 233 | 233 |
| ST-F-008 | 232 | 176 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 233 | 233 |
| ST-F-009 | 215 | 214 | 0 | 0 | 0 | 0 | 0 | 0 | 34 | 216 | 216 |
| ST-F-010 | 245 | 236 | 0 | 0 | 0 | 0 | 0 | 0 | 20 | 230 | 230 |
| ST-F-011 | 10 | 35 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 20 | 230 | 230 |
| ST-F-014 | 141 | 94 | 0 | 0 | 0 | 0 | 0 | 0 | 18 | 232 | 232 |
| ST-F-015 | 69 | 57 | 65 | 72 | 65 | 67 | 78 | 67 | 17 | 177 | 177 |
| ST-F-020 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 236 | 236 |
| ST-F-021 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 20 | 230 | 230 |
| ST-F-026 | 246 | 245 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 233 | 233 |
| ST-F-027 | fewer than 5 | 5 | 52 | 53 | 53 | 53 | 54 | 54 | 17 | 187 | 187 |
| ST-F-028 | 0 | 0 | 54 | 57 | 56 | 56 | 60 | 59 | 17 | 185 | 184 |
| ST-F-029 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 14 | 236 | 236 |
| ST-F-031 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 233 | 233 |
| ST-F-032 | 215 | 214 | 0 | 0 | 0 | 0 | 0 | 0 | 34 | 216 | 216 |

Never in reach, produced or consulted here under any lens (each "nothing" for every student): ST-F-019, ST-F-023, ST-F-030.

#### a5p5 (denominator: 282 students with any event on the page)

| claim | in reach L1 (n) | in reach L3 (n) | produced L1 (n) | L2 (n) | L3 (n) | pieces L1 (n) | L2 (n) | L3 (n) | consulted (n) | nothing L1 (n) | nothing L3 (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 189 | 144 | fewer than 5 | 7 | 7 | fewer than 5 | 12 | 11 | 79 | 201 | 200 |
| ST-F-002 | 189 | 144 | fewer than 5 | 7 | 7 | fewer than 5 | 12 | 11 | 79 | 201 | 200 |
| ST-F-004 | 76 | 66 | 0 | fewer than 5 | 0 | 0 | fewer than 5 | 0 | 0 | 282 | 282 |
| ST-F-005 | 260 | 184 | 0 | 0 | 0 | 0 | 0 | 0 | 84 | 198 | 198 |
| ST-F-006 | 268 | 217 | 0 | 0 | 0 | 0 | 0 | 0 | 84 | 198 | 198 |
| ST-F-008 | 261 | 200 | 0 | 0 | 0 | 0 | 0 | 0 | 84 | 198 | 198 |
| ST-F-009 | 244 | 243 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 122 | 160 | 160 |
| ST-F-010 | 276 | 266 | 0 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 | 110 | 172 | 172 |
| ST-F-011 | 13 | 40 | 0 | 0 | 0 | 0 | 0 | 0 | 108 | 174 | 174 |
| ST-F-014 | 165 | 109 | 0 | 0 | 0 | 0 | 0 | 0 | 84 | 198 | 198 |
| ST-F-015 | 77 | 67 | 78 | 123 | 86 | 99 | 295 | 111 | 84 | 154 | 153 |
| ST-F-019 | 278 | 259 | fewer than 5 | 17 | 14 | 8 | 96 | 86 | 0 | 279 | 268 |
| ST-F-020 | 8 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 69 | 213 | 213 |
| ST-F-021 | 8 | 16 | 8 | 34 | 29 | 19 | 564 | 507 | 79 | 198 | 191 |
| ST-F-023 | 8 | 33 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 282 | 282 |
| ST-F-026 | 278 | 277 | 0 | 0 | 0 | 0 | 0 | 0 | 84 | 198 | 198 |
| ST-F-027 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 84 | 197 | 196 |
| ST-F-028 | 0 | 0 | 7 | 12 | 10 | 10 | 27 | 20 | 84 | 192 | 191 |
| ST-F-029 | 6 | 26 | 45 | 73 | 69 | 55 | 166 | 152 | 75 | 184 | 177 |
| ST-F-030 | 0 | 0 | fewer than 5 | 17 | 14 | 8 | 96 | 86 | 0 | 279 | 268 |
| ST-F-031 | fewer than 5 | fewer than 5 | 56 | 87 | 80 | 71 | 239 | 213 | 84 | 170 | 163 |
| ST-F-032 | 244 | 243 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 122 | 160 | 160 |

## 7. Within reach against produced (measured)

Per placement and lens: students with any claim within reach, the student-claims within reach at some point, the
student-claims produced on the page, and how many of those were within reach on that page at some point.

| page_id | lens | students with a claim in reach (n) | claims in reach, student-claims (n) | produced, student-claims (n) | in reach on the page and produced there, student-claims (n) | students who produced a claim that was in reach (n) |
|---|---|---|---|---|---|---|
| a1p7 | L1 | 284 | 2596 | 214 | 208 | 99 |
| a1p7 | L2 | 283 | 2608 | 325 | 308 | 151 |
| a1p7 | L3 | 283 | 2597 | 250 | 234 | 114 |
| a2p1 | L1 | 291 | 2501 | 330 | 236 | 67 |
| a2p1 | L2 | 291 | 2467 | 965 | 707 | 144 |
| a2p1 | L3 | 291 | 2519 | 710 | 543 | 136 |
| a2p6 | L1 | 281 | 2483 | 110 | 32 | 28 |
| a2p6 | L2 | 281 | 2041 | 292 | 94 | 76 |
| a2p6 | L3 | 281 | 2259 | 216 | 75 | 61 |
| a3p4 | L1 | 281 | 2448 | 228 | 68 | 53 |
| a3p4 | L2 | 281 | 1951 | 266 | 64 | 63 |
| a3p4 | L3 | 281 | 2184 | 247 | 64 | 61 |
| a4p5 | L1 | 283 | 2706 | 236 | 47 | 36 |
| a4p5 | L2 | 283 | 2240 | 601 | 117 | 78 |
| a4p5 | L3 | 283 | 2469 | 478 | 97 | 70 |
| a4p7 | L1 | 279 | 2626 | 153 | 31 | 17 |
| a4p7 | L2 | 279 | 2136 | 497 | 62 | 32 |
| a4p7 | L3 | 279 | 2379 | 391 | 76 | 40 |
| a5p2 | L1 | 284 | 2634 | 451 | 68 | 52 |
| a5p2 | L2 | 284 | 2092 | 718 | 96 | 70 |
| a5p2 | L3 | 284 | 2319 | 646 | 93 | 70 |
| a5p4 | L1 | 250 | 2247 | 179 | 7 | fewer than 5 |
| a5p4 | L2 | 250 | 1722 | 192 | fewer than 5 | fewer than 5 |
| a5p4 | L3 | 250 | 1936 | 182 | fewer than 5 | fewer than 5 |
| a5p5 | L1 | 282 | 2850 | 211 | 13 | 9 |
| a5p5 | L2 | 282 | 2354 | 384 | 42 | 34 |
| a5p5 | L3 | 282 | 2572 | 321 | 36 | 29 |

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

| claim | displays read | exposed L3 (n) | any signal (n) | share | display opened (n) | time slider (n) | paused at a seen-enough state (n) | returned and ran again (n) | any on-page signal (n) |
|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | map, time-slider | 138 | 88 | 63.8% | 0 | 62 | 55 | 6 | 86 |
| ST-F-002 | map, time-slider | 138 | 88 | 63.8% | 0 | 62 | 55 | 6 | 86 |
| ST-F-004 | map | 92 | 71 | 77.2% | 0 | 42 | 53 | 7 | 69 |
| ST-F-005 | graph | 98 | 74 | 75.5% | 7 | 44 | 57 | fewer than 5 | 74 |
| ST-F-006 | graph | 65 | 44 | 67.7% | fewer than 5 | 20 | 33 | fewer than 5 | 44 |
| ST-F-008 | graph | 82 | 60 | 73.2% | 5 | 30 | 47 | fewer than 5 | 60 |
| ST-F-009 | graph, time-slider | 40 | 7 | 17.5% | fewer than 5 | 5 | fewer than 5 | fewer than 5 | 7 |
| ST-F-010 | gauge1, gauge2, gauge3, graph | 16 | 13 | 81.3% | 7 | 9 | 8 | 0 | 13 |
| ST-F-011 | gauge1, graph | 60 | 58 | 96.7% | 38 | 33 | 28 | fewer than 5 | 57 |
| ST-F-014 | graph, maps | 177 | 135 | 76.3% | 60 | 81 | 101 | 9 | 135 |
| ST-F-015 | graph | 222 | 183 | 82.4% | 113 | 146 | 81 | 18 | 182 |
| ST-F-019 | map | 33 | 29 | 87.9% | 0 | 21 | 26 | fewer than 5 | 29 |
| ST-F-020 | gauge1, map | 0 | 0 | 0.0% | 0 | 0 | 0 | 0 | 0 |
| ST-F-021 | map, time-slider | 53 | 45 | 84.9% | 0 | 28 | 42 | 5 | 45 |
| ST-F-023 | map | 0 | 0 | 0.0% | 0 | 0 | 0 | 0 | 0 |
| ST-F-026 | graph | 5 | fewer than 5 | - | fewer than 5 | fewer than 5 | 0 | 0 | fewer than 5 |
| ST-F-027 | graph | 171 | 121 | 70.8% | 49 | 71 | 93 | 6 | 121 |
| ST-F-028 | graph, map | 188 | 137 | 72.9% | 57 | 87 | 105 | 7 | 137 |
| ST-F-029 | gauge1, gauge2, gauge3, map | 69 | 50 | 72.5% | 31 | 28 | 29 | 5 | 49 |
| ST-F-030 | map | 33 | 29 | 87.9% | 0 | 21 | 26 | fewer than 5 | 29 |
| ST-F-031 | graph, map | 118 | 93 | 78.8% | 55 | 60 | 67 | 9 | 92 |
| ST-F-032 | graph, time-slider | 40 | 7 | 17.5% | fewer than 5 | 5 | fewer than 5 | fewer than 5 | 7 |

"Any on-page signal" leaves out "returned". The "attested" tier needs answer text and is not this unit's (plan 015,
D1). **inferred**: a signal says the student acted while the state was available, not that they read it.

## 9. The menu (measured)

Student-pages (of 2515) on which each flood move was offered for some claim within reach, and on which it was usable
(nothing under `notNow`), with the flood chooser off (`floodProposals` absent, as before plan 014) and on.

| move | kind | offered L1 (n) | usable, chooser off L1 (n) | usable, chooser on L1 (n) | offered L3 (n) | usable, chooser off L3 (n) | usable, chooser on L3 (n) |
|---|---|---|---|---|---|---|---|
| attend:hazbot | action | 2515 | 2515 | 2515 | 2514 | 2514 | 2514 |
| attend:sibling | family | 2515 | 2515 | 2515 | 2514 | 2514 | 2514 |
| tour:affordance | tour | 2091 | 2091 | 2091 | 2004 | 2004 | 2004 |
| pose:flood-card | statement-posing | 2515 | 0 | 1763 | 2514 | 0 | 1772 |

Per placement (L1, chooser on):

| move | a1p7 offered (n) | a2p1 offered (n) | a2p6 offered (n) | a3p4 offered (n) | a4p5 offered (n) | a4p7 offered (n) | a5p2 offered (n) | a5p4 offered (n) | a5p5 offered (n) | a1p7 usable, chooser on (n) | a2p1 usable, chooser on (n) | a2p6 usable, chooser on (n) | a3p4 usable, chooser on (n) | a4p5 usable, chooser on (n) | a4p7 usable, chooser on (n) | a5p2 usable, chooser on (n) | a5p4 usable, chooser on (n) | a5p5 usable, chooser on (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| attend:hazbot | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 |
| attend:sibling | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 |
| tour:affordance | 283 | 268 | 281 | 239 | 283 | 208 | 185 | 148 | 196 | 283 | 268 | 281 | 239 | 283 | 208 | 185 | 148 | 196 |
| pose:flood-card | 284 | 291 | 281 | 281 | 283 | 279 | 284 | 250 | 282 | 284 | 291 | 280 | 259 | 283 | fewer than 5 | 284 | 70 | 8 |

Four moves are offered on flood. `pose:flood-card` is never usable without the chooser (its only chooser channel is a
proposal), and is not usable where the claim's statement is not on the page.

## 10. Triggers (measured)

Fires per student-page, for every trigger, as built (the reader resets at each visit). `thinking-saved` cannot fire:
no words box existed.

| page_id | trigger | student-pages with at least one (n) | fires per student-page: q1 | median | q3 | max | total fires (n) |
|---|---|---|---|---|---|---|---|
| a1p7 | run-started | 244 | 1 | 2 | 3 | 17 | 574 |
| a1p7 | run-ended | 99 | 0 | 0 | 1 | 4 | 133 |
| a1p7 | setting-changed | 195 | 0 | 2 | 4 | 23 | 793 |
| a1p7 | graph-shown | 105 | 0 | 0 | 1 | 4 | 129 |
| a1p7 | tab-shown | 117 | 0 | 0 | 1 | 3 | 147 |
| a1p7 | map-layer-shown | 45 | 0 | 0 | 0 | 12 | 166 |
| a1p7 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a1p7 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a2p1 | run-started | 227 | 1 | 3 | 5 | 17 | 950 |
| a2p1 | run-ended | 86 | 0 | 0 | 1 | 6 | 160 |
| a2p1 | setting-changed | 210 | 0 | 4 | 9 | 38 | 1583 |
| a2p1 | graph-shown | 30 | 0 | 0 | 0 | 3 | 35 |
| a2p1 | tab-shown | 32 | 0 | 0 | 0 | 3 | 37 |
| a2p1 | map-layer-shown | 11 | 0 | 0 | 0 | 8 | 39 |
| a2p1 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a2p1 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a2p6 | run-started | 210 | 0 | 2 | 4 | 18 | 775 |
| a2p6 | run-ended | 77 | 0 | 0 | 1 | 6 | 152 |
| a2p6 | setting-changed | 195 | 0 | 3 | 6 | 24 | 1025 |
| a2p6 | graph-shown | 82 | 0 | 0 | 1 | 44 | 183 |
| a2p6 | tab-shown | 153 | 0 | 3 | 14 | 192 | 2740 |
| a2p6 | map-layer-shown | 9 | 0 | 0 | 0 | 4 | 20 |
| a2p6 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a2p6 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a3p4 | run-started | 139 | 0 | 0 | 1 | 10 | 239 |
| a3p4 | run-ended | 64 | 0 | 0 | 0 | 2 | 72 |
| a3p4 | setting-changed | 148 | 0 | 2 | 3 | 23 | 677 |
| a3p4 | graph-shown | 65 | 0 | 0 | 0 | 6 | 128 |
| a3p4 | tab-shown | 79 | 0 | 0 | 1 | 21 | 381 |
| a3p4 | map-layer-shown | 17 | 0 | 0 | 0 | 9 | 53 |
| a3p4 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a3p4 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a4p5 | run-started | 220 | 1 | 1 | 2 | 13 | 505 |
| a4p5 | run-ended | 65 | 0 | 0 | 0 | 4 | 82 |
| a4p5 | setting-changed | 197 | 0 | 3 | 5 | 16 | 897 |
| a4p5 | graph-shown | 69 | 0 | 0 | 0 | 4 | 95 |
| a4p5 | tab-shown | 77 | 0 | 0 | 1 | 18 | 336 |
| a4p5 | map-layer-shown | 9 | 0 | 0 | 0 | 4 | 22 |
| a4p5 | levee-added | 145 | 0 | 1 | 10 | 50 | 1707 |
| a4p5 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a4p7 | run-started | 197 | 0 | 1 | 2 | 16 | 491 |
| a4p7 | run-ended | 48 | 0 | 0 | 0 | 4 | 55 |
| a4p7 | setting-changed | 176 | 0 | 2 | 3 | 27 | 656 |
| a4p7 | graph-shown | 48 | 0 | 0 | 0 | 3 | 56 |
| a4p7 | tab-shown | 121 | 0 | 0 | 1 | 18 | 209 |
| a4p7 | map-layer-shown | fewer than 5 | 0 | 0 | 0 | 4 | fewer than 5 |
| a4p7 | levee-added | 134 | 0 | 0 | 10 | 181 | 2134 |
| a4p7 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p2 | run-started | 214 | 1 | 2 | 3 | 8 | 591 |
| a5p2 | run-ended | 155 | 0 | 1 | 2 | 6 | 259 |
| a5p2 | setting-changed | 205 | 0 | 5 | 8 | 25 | 1487 |
| a5p2 | graph-shown | 32 | 0 | 0 | 0 | 5 | 52 |
| a5p2 | tab-shown | 31 | 0 | 0 | 0 | 14 | 156 |
| a5p2 | map-layer-shown | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p2 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p2 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p4 | run-started | 123 | 0 | 0 | 1 | 3 | 149 |
| a5p4 | run-ended | 64 | 0 | 0 | 1 | 2 | 67 |
| a5p4 | setting-changed | 117 | 0 | 0 | 3 | 13 | 419 |
| a5p4 | graph-shown | 17 | 0 | 0 | 0 | 3 | 23 |
| a5p4 | tab-shown | 20 | 0 | 0 | 0 | 11 | 62 |
| a5p4 | map-layer-shown | fewer than 5 | 0 | 0 | 0 | 3 | fewer than 5 |
| a5p4 | levee-added | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p4 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |
| a5p5 | run-started | 195 | 0 | 1 | 2 | 31 | 447 |
| a5p5 | run-ended | 77 | 0 | 0 | 1 | 5 | 100 |
| a5p5 | setting-changed | 178 | 0 | 2 | 3 | 15 | 616 |
| a5p5 | graph-shown | 84 | 0 | 0 | 1 | 13 | 151 |
| a5p5 | tab-shown | 89 | 0 | 0 | 1 | 58 | 509 |
| a5p5 | map-layer-shown | 6 | 0 | 0 | 0 | 4 | 17 |
| a5p5 | levee-added | 183 | 0 | 10 | 15 | 119 | 3186 |
| a5p5 | thinking-saved | 0 | 0 | 0 | 0 | 0 | 0 |

`run-ended` as built, against the same reader on the L2 record:

| page_id | run-ended as built (n) | run-ended on the L2 record (n) |
|---|---|---|
| a1p7 | 133 | 282 |
| a2p1 | 160 | 568 |
| a2p6 | 152 | 467 |
| a3p4 | 72 | 106 |
| a4p5 | 82 | 280 |
| a4p7 | 55 | 274 |
| a5p2 | 259 | 447 |
| a5p4 | 67 | 78 |
| a5p5 | 100 | 296 |

**Facts against triggers across page visits (B0 section 5), per placement.** The facts fold carries run state across
visits; the triggers reset at each `rung` entry.

| page_id | visits (n) | student-pages with more than one visit (n) | facts: runs started (n) | triggers: run-started (n) | facts: completed (n) | triggers: run-ended (n) | student-pages where the two disagree (n) |
|---|---|---|---|---|---|---|---|
| a1p7 | 389 | 68 | 539 | 574 | 132 | 133 | 27 |
| a2p1 | 379 | 55 | 938 | 950 | 158 | 160 | 12 |
| a2p6 | 388 | 49 | 758 | 775 | 152 | 152 | 14 |
| a3p4 | 418 | 86 | 217 | 239 | 69 | 72 | 22 |
| a4p5 | 385 | 68 | 488 | 505 | 80 | 82 | 17 |
| a4p7 | 371 | 41 | 486 | 491 | 57 | 55 | 6 |
| a5p2 | 376 | 46 | 577 | 591 | 257 | 259 | 14 |
| a5p4 | 318 | 36 | 145 | 149 | 67 | 67 | fewer than 5 |
| a5p5 | 376 | 52 | 438 | 447 | 99 | 100 | 9 |
| all | 3400 | 501 | 4586 | 4721 | 1071 | 1080 | 125 |

## 11. An analysis-only proxy for "saw the flood continue after the rain"

Not a reader of ours: any outcome on the page (a pause, a cut or a natural end) logged at or after the open run's rain
stopped, with more than 1 acre flooded. Our reader needs a time course and reads none (`EXP-F-saw-flood-after-rain` is
zero on every page).

| page_id | students (n) | an outcome after the rain stopped with >1 acre flooded (n) | of which at a natural end (n) | at a pause (n) | EXP-F-saw-flood-after-rain, our reader (n) |
|---|---|---|---|---|---|
| a1p7 | 284 | 47 | 0 | 43 | 0 |
| a2p1 | 291 | 77 | 0 | 56 | 0 |
| a2p6 | 281 | 80 | 0 | 67 | 0 |
| a3p4 | 281 | 42 | 0 | 41 | 0 |
| a4p5 | 283 | 119 | 0 | 105 | 0 |
| a4p7 | 279 | 98 | 0 | 86 | 0 |
| a5p2 | 284 | 181 | 129 | 97 | 0 |
| a5p4 | 250 | 87 | 58 | 36 | 0 |
| a5p5 | 282 | 136 | 70 | 84 | 0 |

## 12. Runs outside every lens (measured in B2's harness)

L2 and L3 cover runs the lifecycle **abandons**. A run still open at the end of the record (the student left the page
mid-run and never restarted it) is in no lens: 1,192 runs, at most one per student-page. Of those, 475 had been paused
at a state past the peak (a `SimulationStopped` whose outcome is past the reconstructed peak), so the revealing state
was on screen at the pause. B2 counts these as "seen" for its interaction types; B1's lenses do not.

## Known weaknesses

- **The curves are reconstructed, not logged.** "Past the peak" compares the cut hour with the peak hour of the
  cohort's own outcomes for the same page and settings. 92.6% of cells agree exactly; the rest differ (levee-free runs only;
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

- **(a) Natural ends only leaves most of what students saw unread.** L1 reads 1071 of 4586 runs started; a seen-enough rule
  (L3, condition A) reads 2453. The number of students with any produced claim rises from L1 to L3 on every placement,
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
- **Visits must mean one thing to every reader**: facts and triggers disagree on 125 student-pages (section 10), as B0
  reported.
