# Flood activity offers for the other seven pages — APPROVED by the owner 2026-12-08 (C1 (c) built by G7)

Written by plan 019 unit G7 (Claude Opus 5.5; completion note `docs/completion/019-G7.md`), worktree `g7`, branch `g7`,
base `f7d8f2a` (`flood-engine`). No script reads this file.

**State (read this first).**

- The owner asked, verbatim (2026-12-08): "And please draft the entries for the other flood pages"
  (`docs/completion/REVIEW-GUIDE-2026-12-08.md`, last section). The orchestrator read it as: draft flood's activity
  offers for a1p7, a2p6, a3p4, a4p7, a5p2, a5p4 and a5p5, for the owner's review.
- **APPROVED.** The owner answered on 2026-12-08, verbatim: "1) yes; 2) c; 3) go with your guess". It is recorded in
  `docs/completion/REVIEW-GUIDE-2026-12-08.md` on `flood-engine` (commit `9651b6e`), section "Owner's answers on the
  flood offers". The orchestrator read it as: 1 = the seven offers APPROVED as drafted; 2 = C1 (c); 3 = C2 (a), the
  best guess. Section "Owner's answers" below has the detail.
- The offers were entered in commit `c8ccc95` (`apps/activity/src/sims/flooding-model/reporting/offers.ts`, plus
  tests). C1 (c), the `thinking` switch, was built in commit `f32455e`.
- Until 2026-12-08 this sheet read "PROPOSED, NOT APPROVED". The text below the state is the draft as the owner
  reviewed it. Only the Owner lines and the last section were filled in afterwards.
- An offer is reports-only data: what a page could have given evidence for (`packages/reporting/src/opportunity.ts`,
  `ActivityOffer`). It changes nothing a student sees. No student-facing words were added or changed.
- Measured on `c8ccc95`: replay and H2 are **unchanged** (section "What entering the offers changes").

## How an offer is written (the convention followed)

Flood's offers for a2p1 and a4p5 were written by plan 010 unit C8 (`docs/completion/C8.md`), and the open page's by plan
019 unit G2e (`docs/completion/019-G2e.md`). The rules, as `offers.ts` states them:

| Field | Rule | Source |
|---|---|---|
| `runs` | true on every flood page | the page embeds the Flood Explorer |
| `settings` | rain amount, storm length, starting water level, time period on every page; `levees` only where `maxLevees` > 0 | `FLOOD_SETTINGS`, `facts/settings.ts`; `pages.json` `maxLevees`. Which settings a student can change per page is "NOT ESTABLISHED" (offers.ts comment) |
| `zones` | false | flood has one map |
| `displays` | graph, time-slider, pause, map-click, map-layer, permeability-layer on every page; `gauge` where `tabs` lists a gauge tab; `levee` where `maxLevees` > 0 | `pages.json` `tabs`, `maxLevees`; the extractor's events. Per page "NOT ESTABLISHED" except gauge and levee |
| `thinkingBox` | false on the curriculum pages (a2p1, a4p5); true only on `open` | C8; G2e kept a2p1 and a4p5 false so the replay would not move |
| `statements`, `competing` | none without the `statements=1` switch; with it, the approved rows of `FLOOD_STATEMENTS` whose `pages` name the page, and their competing pairs | `floodStatementsOffered`, `floodStatementsCompete` |
| `companions` | absent, except on `open` (`["lab"]`) | the curriculum's K15 member names the open page only (`curricula/geo-flood-678/index.ts`) |

So, for a curriculum page, the only per-page input is the row `{ gauges, maxLevees }`. Everything else follows from the
rules above. The code shape is the row in `offers.ts`'s `PAGES` table; the offer the code builds from it is listed beneath.

Abbreviations: "off" is `floodOffer(page)` (the switch off; what the replay uses). "on" is
`floodOffer(page, { statements: true })` (what the dashboard uses when the record holds a statement entry on the page;
`docs/completion/019-G6.md`, best guess 1). MC marks a misconception statement.

The indicators an offer opens were measured with `hasOpportunity` from `@hazbot/reporting` on commit `c8ccc95`. The same
holds for the number of descriptors whose need it meets (`possibleDescriptors`).

## Points common to all seven pages

These hold for every page. Each page's section below says only what differs.

- **C1, thinking box (the main open point).** With `facts=1`, which is in flood's defaults profile
  (`apps/activity/src/defaults.ts`), the flood words box (`features/flood-words.ts`, plan 011 F8) is on every flood
  page. A words entry that cites a run gives the item `cited-a-run-in-the-thinking-box`, which bears on CT 3.2. The
  offers say `thinkingBox: false`, as a2p1 and a4p5 do. When the page also has no statement entry, CT 3.2 then has no
  opportunity on that page, and `rate` refuses the whole flood record.
  - **Measured on `c8ccc95`.** A synthetic record has one completed run and one words entry citing it, and no
    statement. `runLive` from `apps/activity/src/reporting/dashboard/pipeline.ts` returns
    `problem: "the rules could not be applied: … indicator 3.2: the activity offer gives no opportunity, yet item
    "…#cited-a-run-in-the-thinking-box@3.4.6" bears on it"`, and no rating, on a1p7. It does the same on a2p1, so this
    already happens before G7.
  - **Before G7, a1p7 was not rated, so such a record still rated its other pages.** After G7, the same record makes
    the dashboard show no flood rating at all.
  - Options:
    - (a) **false, as entered**: a2p1's and a4p5's convention.
    - (b) **true on the seven**: what the live page has, but unlike a2p1 and a4p5. It also opens 1.1 and 1.3 through
      `ran-after-framing-an-idea`, which flood can never fire, because its box has no sentence frame
      (`thinking.test.ts`).
    - (c) **a `thinking` switch**, like `statements`, on all nine curriculum pages. The replay passes no switch, so
      its output is unchanged. The dashboard infers the switch from a `thinking` entry on the page, as it infers
      `statements` from a statement entry.
  - **Best guess: (c)**, as its own small unit, before these offers are merged where the dashboard is used. Until
    then, (a) as entered.
  - Owner: "1) yes; 2) c; 3) go with your guess" — 2 = **(c)**. Built by G7 in `f32455e`.
- **C2, time period.** `time-period` is listed on every page, by the convention. Plan 018 unit M0 measured that no
  curriculum page shows the simulation's Time Period buttons (`docs/completion/018-M0.md`, lines 114–117: the
  presets `past`, `present` and `future` all set `timePeriodButtons: false`). So a student cannot change it on these
  pages.
  - It changes no opportunity. Its dimension is materials, which rain amount and starting water level already give.
    The settings count stays at 3 or more without it.
  - Options: (a) keep it, as a2p1 and a4p5 do (entered); (b) drop it from all nine curriculum pages. (b) changes a2p1's
    and a4p5's offers, but not their opportunities, so the replay output should not move. That is not measured.
  - Best guess: (a), with (b) as a cleanup later.
  - Owner: "1) yes; 2) c; 3) go with your guess" — 3 = "go with your guess": **(a)**, keep it; dropping it is a later cleanup.
- **C3, the other displays.** Time slider, pause, map click, map layer and permeability layer are "NOT ESTABLISHED"
  per page, and are listed on every page, as before.
- **C4, companions.** None on the seven. K15 puts the Lab beside the open page only.
- **C5, statements.** The statements are not drafted here. They follow from the approved statement table, and are
  listed per page only so they can be checked. Adding or moving a statement changes them through the table, not
  through the offer.

## a1p7 — Flood Explorer

Proposed: `a1p7: { gauges: false, maxLevees: 0 }`

- Off: runs; settings rain-amount, storm-length, starting-water-level, time-period; displays graph, time-slider, pause,
  map-click, map-layer, permeability-layer; no thinking box; no statements. This equals a2p1's offer with a1p7's name.
- On: statements ST-F-001, ST-F-002 MC, ST-F-003, ST-F-004, ST-F-009 MC, ST-F-032, ST-F-042. Competing pairs
  [001,002], [004,009], [009,032], [009,042].

Basis:
- `gauges: false`: `pages.json` a1p7 `tabs` is `[maps,graph]`, the embed URL at PAGES.md line 387.
- `maxLevees: 0`: `pages.json` `maxLevees` "0" (PAGES.md line 387); the page text mentions no levee.
- settings: PAGES.md line 383 ("adjusting the Amount of Rain … Storm Duration … Starting Water Level").
- graph: PAGES.md lines 405 and 419 ("Examine the graph."). Map: line 391 ("watch the area along the river").
- statements: `FLOOD_STATEMENTS` rows whose `pages` include a1p7. The test is `offers.test.ts`.
- Before G7, `reporting-opening.test.ts` already stood in a2p1's offer under a1p7's name, for the same reason (same
  tabs and maxLevees).

Lets the rules rate:
- Off: CT 1.2 and S1–S5, through 16 possible descriptors.
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, through 27 descriptors. Not S6, because no statement here is about
  model limits or has a claim no run can show.
- No gauge or levee descriptor.

Uncertain:
- This is the page where the opening is (`FLOOD_OPENING`, K11). Opening items bear on no indicator
  (`reporting-opening.test.ts`), so the offer needs no field for them.
- ST-F-003 is about a representation and has no claim record. It opens 1.1 and 3.2 only through the generic statement
  descriptors.

Best guess: as proposed. Options: as proposed; or wait for C1's answer.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a2p6 — Starting Water Level

Proposed: `a2p6: { gauges: true, maxLevees: 0 }`

- Off: as a1p7, plus the `gauge` display.
- On: statements ST-F-007, ST-F-010 MC, ST-F-011, ST-F-012 MC, ST-F-013, ST-F-034. Competing pairs [010,011],
  [010,034], [012,013].

Basis:
- `gauges: true`: `tabs` is `[maps,graph,gauge1,gauge2,gauge3]` (PAGES.md line 927). The text is about the three gauges
  (lines 893–905) and asks to "Examine the stream gauges in all three locations" (line 925). Question 21 asks to "check
  the water level at all three gauges" (line 963).
- `maxLevees: 0`: line 927. The page text mentions no levee.
- settings: lines 921–923 (rain heavy, storm medium, then three runs varying Starting Water Level).
- statements: the table's a2p6 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 18 descriptors (adds `opened-a-gauge` and `opened-a-second-gauge`).
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, through 29 descriptors. Not S6.

Uncertain:
- `rainStrength` in the URL changes the rain options' values, not which settings exist. No offer field reads it.

Best guess: as proposed.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a3p4 — Local effects

Proposed: `a3p4: { gauges: true, maxLevees: 0 }`

- Off: as a2p6.
- On: statements ST-F-014, ST-F-015 MC, ST-F-016 MC, ST-F-017 MC, ST-F-018, ST-F-033, ST-F-035. Competing pairs
  [014,015], [015,035], [017,033].

Basis:
- `gauges: true`: `tabs` lists gauge1–3 (PAGES.md line 1299). The text does not mention gauges.
- `maxLevees: 0`: line 1299.
- settings: line 1217 (rain heavy, storm long, starting level high).
- graph and map: line 1217 ("observations from the map and from the graph"), lines 1221 and 1235 (compare the graphs),
  and line 1281 (Route 8 on the map).
- permeability layer: `mapType=permeability` in the URL (line 1299).
- statements: the table's a3p4 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 18 descriptors.
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1, 4.2 and **S6**, through 30 descriptors. S6 comes from ST-F-035, whose claim no
  run can show (`runsCanShowClaim` false), through `said-not-seen-yet-on-a-claim-no-run-can-show`.

Uncertain:
- The page compares the past (Silverton) with the present by a **snapshot** (lines 1199–1215), not by a second run.
  Time period cannot be changed (C2), so a run pair across maps cannot be made here.
- The claims data says a run can show ST-F-015 ("The same storm makes the same flood on any map") on this page. That
  is the claim map's reading, not the offer's. It is noted here, not changed.
- `mapType=permeability` opens the page with that layer showing. Whether the student's own toggle then fires
  `opened-the-permeability-layer` was not checked.

Best guess: as proposed. Options: as proposed; or drop `time-period` (C2).

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a4p7 — Can you protect everyone?

Proposed: `a4p7: { gauges: true, maxLevees: 10 }`

- Off: as a2p6, plus the setting `levees` (dimension space) and the `levee` display. This equals a4p5's offer with
  a4p7's name.
- On: statements ST-F-018, ST-F-020 MC, ST-F-023, ST-F-024 MC, ST-F-025. Competing pairs [018,024], [020,023].

Basis:
- `maxLevees: 10`: PAGES.md line 1795. The text says "Place levees around the river" (line 1793) and "Add levees to the
  location(s) you choose" (line 1813).
- `gauges: true`: line 1795. The text says "Gauge 1 is installed …" (line 1799) and "Take a snapshot of Gauge 1"
  (line 1815).
- settings: line 1791 (rain heavy, storm long, starting level medium).
- statements: the table's a4p7 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 20 descriptors (adds `placed-or-removed-a-levee`, and levees as a setting toward
  run-pair descriptors).
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1, 4.2 and **S6**, through 32 descriptors. S6 comes from ST-F-025, which is about
  model limits.

Uncertain: nothing specific to this page beyond C1–C3.

Best guess: as proposed.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a5p2 — Extreme Rainfall

Proposed: `a5p2: { gauges: true, maxLevees: 0 }`

- Off: as a2p6.
- On: statements ST-F-009 MC, ST-F-017 MC, ST-F-022, ST-F-026, ST-F-032, ST-F-033, ST-F-042. Competing pairs
  [009,032], [009,042], [017,022], [017,033].

Basis:
- `gauges: true`: `tabs` lists gauge1–3 (PAGES.md line 1929). The text does not mention gauges.
- `maxLevees: 0`: line 1929.
- settings: lines 1909–1917 (two runs: heavy, long, high; then extreme, very long, high).
- graph: lines 1913, 1917 and 1941 (maximum acres flooded; days flooded).
- statements: the table's a5p2 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 18 descriptors.
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, through 29 descriptors. Not S6.

Uncertain:
- a5p2's URL has no `extremeRain` or `veryLongStorm` parameter (line 1929), yet the text asks for "extreme" rain and a
  "very long" storm (line 1915). Whether those values are offered decides what a student can set. It does not change
  which settings exist, so the offer is not affected. Not checked in the browser.

Best guess: as proposed.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a5p4 — Future problems

Proposed: `a5p4: { gauges: true, maxLevees: 0 }`

- Off: as a2p6.
- On: statements ST-F-015 MC, ST-F-016 MC, ST-F-027, ST-F-028. Competing pair [015,027].

Basis:
- `gauges: true`: `tabs` lists gauge1–3 (PAGES.md line 2093). The text does not mention gauges.
- `maxLevees: 0`: line 2093.
- settings: line 2035 (rain heavy, storm long, starting level high).
- graph: lines 2039 and 2051 ("Examine the graphs for both maps").
- permeability layer: `mapType=perm` in the URL (line 2093).
- statements: the table's a5p4 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 18 descriptors.
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, through 29 descriptors. Not S6.

Uncertain:
- As a3p4, the present map (Silver City) is compared by a **snapshot** (lines 2033 and 2083–2087), and the time period
  cannot be changed (C2).
- `mapType=perm` is not the same value as a3p4's `permeability`. Which layer it opens on was not checked.

Best guess: as proposed.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## a5p5 — Future floods

Proposed: `a5p5: { gauges: true, maxLevees: 10 }`

- Off: as a4p7.
- On: statements ST-F-028, ST-F-029 MC, ST-F-030, ST-F-031. Competing pair [029,031].

Basis:
- `maxLevees: 10`: PAGES.md line 2119. The text says "You can only build 10 levees … Add 10 levees" (line 2105) and
  "Place the 10 levees" (line 2123).
- `gauges: true`: line 2119. The text says "your examination of all three gauges" (line 2131).
- settings: line 2105 (rain extreme, storm long, starting level medium).
- statements: the table's a5p5 rows.

Lets the rules rate:
- Off: 1.2 and S1–S5, through 20 descriptors.
- On: also 1.1, 1.3, 2.2, 3.1, 3.2, 4.1 and 4.2, through 31 descriptors. Not S6.

Uncertain: nothing specific to this page beyond C1–C3.

Best guess: as proposed.

Owner: "1) yes; 2) c; 3) go with your guess" — 1 = **yes**, APPROVED as drafted.

## What entering the offers changes (measured on `c8ccc95`)

- **Replay: unchanged.** `cd apps/activity && REPLAY_OUT=<scratch> npm run -s replay`, run twice, exit 0. Both outputs
  have sha1 `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18` (the pin). The replay's flood records are on a2p1 and a4p5 only
  (`sims/reporting-replay/fixtures.ts`), and those two offers are unchanged (`offers.test.ts` checks them field by
  field).
- **H2: unchanged.** `e2-offline.test.ts` gave 1 passed and 1 skipped. `e2-aggregates.json` has sha1
  `49b21b124590002e4793c5cac5ae95dcadf5c4a8` (the pin). The E2 harness does not call `floodOffer`.
- **The researcher dashboard** (`dashboard.html`, G6):
  - The seven pages go from "items shown, not rated" to rated. Each gets activity-scope ratings, and its items now
    count toward the flood simulation's levels.
  - With a statement entry on a3p4 or a4p7, S6 has an opportunity there.
  - The one adverse effect is C1. A words entry citing a run, on one of these pages, with no statement entry on that
    page, now stops the flood record from being rated at all. Before G7 that page was left out and the rest was rated.
  - **Resolved** by C1 (c) in `f32455e`: the dashboard now passes `thinking` for such a page, and the record is
    rated (see "Owner's answers").
- **Tests.**
  - 6 new tests in `apps/activity/src/sims/flooding-model/reporting/offers.test.ts`.
  - Named edits in `apps/activity/src/reporting/dashboard/model.test.ts`. Its "page with no offer" cases now use the
    made-up page `rung-1`, where they used a1p7; the old value is kept in comments. One case was added: a1p7 is
    rated.
  - Named edit in `apps/activity/src/sims/reporting-opening.test.ts`. It uses `floodOffer("a1p7")` where it used
    a2p1's offer renamed. The old line is kept in a comment, and the two are asserted equal.
  - Activity vitest goes from 3798 to 3805 passed (6 skipped).
- **No student-facing change.** Offers are reports-only. `sims/reporting-boundary.test.ts` passes unedited.

## Owner's answers (2026-12-08, verbatim)

"1) yes; 2) c; 3) go with your guess"

Recorded by the orchestrator in `docs/completion/REVIEW-GUIDE-2026-12-08.md` (branch `flood-engine`, commit `9651b6e`,
last section). The orchestrator read it as follows:

- **1 = yes:** the seven offers (a1p7, a2p6, a3p4, a4p7, a5p2, a5p4, a5p5) are APPROVED as drafted.
- **2 = C1 (c):** a `thinking` switch on flood's offers, on all nine curriculum pages, as `statements` has. The
  dashboard infers it from a `thinking` entry on the page. The replay passes no switch, so its output must not move.
- **3 = C2 (a):** keep `time-period` on every page. Dropping it from all nine pages is a later cleanup.

**C1 (c) as built (commit `f32455e`, unit G7).**
- `floodOffer(page, { statements?, thinking? })`: `thinkingBox` is true on a curriculum page only with
  `thinking: true`. The open page's box is true either way.
- `offerFor` in `apps/activity/src/reporting/dashboard/pipeline.ts` passes `thinking` when the record holds a
  `thinking` entry on that page.
- Measured: the C1 record (one completed run, a words entry citing it, no statement entry) is now rated on a1p7 and on
  a2p1. `problem` is null, and CT 3.2 on the page is not `no-opportunity`.
- Replay is unchanged at `2ba4fae3a1b18c37aed4e1cd2f452ecf7708ea18`. Details are in `docs/completion/019-G7.md`.
