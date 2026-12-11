# Flood: two new TRUE statements for flood's first page, drafted for the owner (plan 029 round 3, 2026-12-11)

Written by hand by plan 029 round 3 (Claude Opus 5.5; `docs/completion/029-R3.md`, section Q2) for the owner. **Nothing
here is approved, entered, or used.** It is not generated and not read by any script: the statement reader
(`scripts/pedagogy-review-read.mjs`) reads only `flood-statements.md` and files named `flood-statements-additions-*.md`
or `flood-statements-revisions-*.md`, so nothing here reaches a student, a table or an intro row. This is the form plan
015 unit A2b used for drafts awaiting the owner (`docs/pedagogy/review/flood-new-claims-2026-12-05.md`).

**Where this comes from.** The owner's answer to R2-Q2 (2026-12-11, verbatim "1-3 yes; 4 later"; recorded in
`docs/plans/2026-12-10-029-intro-triads-investigation.md`, section "Owner's answers to R2-Q1…Q4"): commission two new
TRUE statements for flood's first model page (a1p7), one a student can see on the MAP and one on the GRAPH during the
page's prescribed run. R2-Q2's row (`docs/completion/029-R2-rows.json`) named the kinds: where on the map the water goes
first or furthest; how the flooded area rises and falls over the storm.

**Why no gap entry in `gaps-flood.json`.** A2b's precedent also listed each commissioned claim as a gap of kind
`owner-directed`. That kind's check (`scripts/pedagogy-claim-gaps.mjs`, section f) requires `evidence.a1`, a plan 015 A1
proposal id (C1 to C9), and questions from A1's question map. This commission is not an A1 proposal, so an entry would
need an invented A1 id or a new gap kind (a change to the check). Neither was done; the owner may ask for either.

**What happens after approval** (as plan 012 G2b did for ST-F-032): an addendum row (`flood-statements-additions-<date>.md`),
`statements-flood.json`, a claim record in `claims-flood.json`, a reveal entry in `reveal-flood.json` with the reader
condition below as its `seenEnough` (a new condition letter where none of A to E fits), the intro `surfaces` entry, and
only then an intro row.

## The page and its run (the facts every candidate below is checked against)

- a1p7 offers the Maps and Graph tabs, the map, the time slider (`packages/contracts/src/sims/flood-page-table.ts` a1p7,
  `displays: ["maps", "graph"]`), rain light / medium / heavy (no Extreme), storm Short / Medium / Long (no Very Long),
  starting level low / medium / high, the past map, no levees.
- The page tells the student to set heavy rain, a Long storm, medium level (`prescribed`, PAGES.md:381).
- The rain starts at hour 24 for every storm and stops at hour 48 / 72 / 96 for Short / Medium / Long
  (`FLOOD_STORM_LENGTHS`, flood-page-table.ts:75-80).
- **The page's run, measured** (`docs/completion/011-F6-data/run1-series.json`, run1-area.csv; plan 011 F6, the real
  simulation, a1p7 heavy / Long / medium): 0 acres to hour 59; 343 acres at hour 60; peak 1,361.1 acres at hour 95;
  1,359.8 at hour 96 (the rain stops); 1.05 acres at hour 141; 0.88 at hour 142; 0 at hour 336.
- **The map's size**: the Silver City preset is 8,000 m by 8,000 m (upstream `src/presets.ts:18-19`, `modelHeight` /
  `modelWidth`, read in the main checkout's clone), 64 km^2 = **15,815 acres**.
- **Real students' runs** (plan 015 B1 reconstruction, `hazbot-data/flood/analysis/b1-out/curves.json`, outside the
  repo; 2,515 completers): on a1p7, 13 set-ups were run, 7 of them flood; the largest peak is 1,749.8 acres (heavy /
  Long / high, 107 runs); on every page and set-up the largest is 3,260.8 acres (a5p2 extreme / Very Long / high).
- **The model's code** (read, not run; `docs/completion/015-A2c.md` "The model, read from its code", and upstream
  `src/models/engine/flooding-engine.ts:101`, "Only rivers can actually overflow above the surface level."): rain never
  adds water to a land cell's surface; water depth grows only on river cells once a cell's saturation passes 1, and
  land floods by water flowing out of the river; saturation starts at 0, 1/3 or 2/3 (low, medium, high) and rises with
  the rain; after the rain, land drains by its permeability.

Reading bar: `node scripts/pedagogy-reading.mjs` on each wording. Flood's statement table measures 47 strings, at most 23
words and 111 characters, mean index 4.74 (the script's header). Every wording below is within the word and character
bar; each one's index is given.

## S-MAP: a true statement seen on the MAP

Surface: `map` (the water drawn on the map at the peak, read with the time slider). Truth status per wording below.

**M1. "Even in a big storm, most of the land on the map stays dry."** (14 words, 59 characters, index 0.37)
- What shows it: at the peak of the page's run, water covers the land along the river while most of the map is dry.
- Truth: **measured.** The page's run peaks at 1,361 acres, 8.6 percent of the map's 15,815 acres. The largest a1p7
  set-up students ran (heavy / Long / high) peaks at 1,750 acres (11.1 percent). The largest on any page is 3,261 acres
  (20.6 percent). True for the page's run and every setting a student can choose on a1p7 that was measured; the
  settings never run (e.g. light / Long / high) are smaller storms than ones that were.
- Proposed reader (from the run's series): the area is above 1 acre at some hour (the run flooded) and below half the
  map, 7,907 acres, at every hour. Credits it on every flooding a1p7 run.
- Doubt: "most of the land stays dry" is about extent, not about where the water goes first; it is the half of R2-Q2's
  kind ("furthest") the data can settle.

**M2. "In this storm, the water covers only a small part of the map."** (13 words, 61 characters, index 2.10)
- Same idea scoped to the run, in the voice of the statements that say "this storm". Same truth, surface and reader.

**M3. "The flood starts at the river and spreads onto the land beside it."** (13 words, 66 characters, index 4.27)
- What shows it: while the area grows, the water first appears along the river and widens from there.
- Truth: **from the model's code only (truth unverified by measurement).** The code reading above says land floods only
  by water flowing out of the river; the map itself was never measured cell by cell on a1p7. Plan 015 A2c measured
  water first standing on the land cells beside the river at the gauges at hours 40 to 50 on a2p6 (high / heavy /
  medium; `docs/completion/015-A2c-data/summary.json`), not on a1p7.
- Proposed reader: none faithful from the series. The series holds one total area and three gauges, not where the
  water is, so a series reader can only credit "the run flooded" (area above 1 acre), which does not show WHERE.
- Doubt: in the real world floods also come from rain on the land (ST-F-040, approved, says so); M3 is true of this
  model, and a reader may read it as a general claim.

## S-GRAPH: a true statement seen on the GRAPH

Surface: `graph` (the Graph tab's flooded-acres line) and `time-slider` (the time display, whose background shows the
rain).

**G1. "The flood grows to its biggest size, then gets smaller."** (10 words, 55 characters, index 4.29)
- What shows it: the flooded-acres line rises to a peak, then falls.
- Truth: **measured** for the page's run (0 → 1,361.1 at hour 95 → 0.88 at hour 142). For other settings: in the B1
  reconstruction, 49 of the 58 flooding set-ups on all pages have a peak "bracketed" (a later observed hour is lower);
  the other 9 have too few observed hours after their peak to say (not a contrary observation). On a1p7 all 7 flooding
  set-ups are bracketed. Plan 015 A2c's full series (a2p6, high / heavy / medium) peaks at 1,500 acres and ends at 0.
  For a run that floods nothing there is no flood, so the statement is not tested by it; "the flood" presumes one.
- Proposed reader: condition A, the existing "past the flood's peak" (`facts/seen-enough.ts` `conditionsOfSeries`:
  flooded peak, a lower area later, at or after the rain stops).

**G2. "In this storm, the flooded area goes up and then comes back down."** (13 words, 65 characters, index 3.55)
- G1 scoped to the run. Same truth, surface and reader.

**G3. "It has to rain for a while before the land starts to flood."** (13 words, 59 characters, index 1.74)
- What shows it: the flooded-acres line stays at zero while the time display already shows rain.
- Truth: **measured and from the code.** The page's run: rain from hour 24, first above 1 acre at hour 60 (36 hours).
  A2c's a2p6 run at the HIGH level: first above 1 acre at hour 39 (15 hours). B1, a1p7: every flooding set-up's first
  observed flooded hour is 42 or later (an upper bound: observations are sparse). The code: water can stand only once
  saturation passes 1, and it starts at most at 2/3 and rises with the rain, so some rain must fall first.
- Proposed reader: the area is at most 1 acre at every hour up to the rain-start hour plus 12 (hour 36), and above 1
  acre at some later hour (smallest measured delay 15 hours).
- Doubt: it answers "rises", not "falls"; it is offered as the alternative if G1 overlaps ST-F-032 / ST-F-042 too much.

## For the owner

- Choose one map wording (recommend **M1**: measured, and its reader is exact) and one graph wording (recommend **G1**:
  measured, read by an existing condition), or ask for others.
- Neither wording is used anywhere until approved and entered; no intro row names them.
