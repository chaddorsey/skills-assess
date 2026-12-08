# Flood's page tours (plan 019, unit F6): what Hazbot looks at, points at and rings when a flood page is entered

**Status: APPROVED** by the owner on 2026-12-07, with a change: every row **B** (only what is new against the page
before; a page with nothing new has no tour). The owner's marks, verbatim (`docs/completion/019-G2-review.md`, section
"Owner's answers (2026-12-07, verbatim …)"): "3. Flood page tours (wordless, nine pages): 3a=B (changed), 3b=A, 3c=A,
3d=A, 3e=A". 3a is the rows below (one mark for all nine), 3b to 3e are general questions 1 to 4. Entered by unit M2
(`docs/completion/019-M2.md`); the rows and questions below are kept as the owner saw them, with the marks in the owner
column and after each question. Originally written by hand for plan 019 unit F6 (OD11).

**What the marks build** (unit M2; `apps/activity/src/sims/flooding-model/scripts.ts`, `FLOOD_PAGE_TOURS_STATUS =
"APPROVED"`): in the page order a1p7, a2p1, a2p6, a3p4, a4p5, a4p7, a5p2, a5p4, a5p5, a page's tour is the approved
affordance tours of the controls on that page and not on the page before. So four pages have a tour:

| Page | The tour points at |
|---|---|
| a1p7 (first page) | Rain amount, Storm length, Starting water level, the Graph tab, the Maps tab, the river at gauge 1 and gauge 2, the Time slider (as row 1) |
| a2p6 | the Gauge 1, 2 and 3 tabs |
| a4p5 | Levees |
| a5p5 | Levees (a5p4, the page before, has none) |

a2p1, a3p4, a4p7, a5p2 and a5p4 have no tour (no `tour-<page>` script). Each tour ends with one "go home".

What a page tour is (as on the approved sheet `affordance-tours.md` and the Lab's `affordance-tours-lab.md`): when a
page is entered with `tour=1` in its address, Hazbot, without words, looks at each control in turn, points at it and
makes a ring pulse on it; for the map it looks and points at two places on the river, without a ring; then the ring is
cleared and Hazbot goes back home. It never presses anything, never holds the student back and never covers anything.
It stops at the student's first act (general question 2). No tour here has a word.

How each tour is made: it is **not** new choreography. It is the approved flood affordance tours (your review of
2026-12-04, `affordance-tours.md`, flood rows) of every control that page has, in that sheet's order, joined, with one
"go home" at the end instead of one after each. Each control's part is: look at it, point at it, ring it, wait 3 s,
clear the ring. The map's part is: look and point at the river at gauge 1, wait 1.5 s, the same at gauge 2. The code
builds the tours from the approved table (`apps/activity/src/sims/flooding-model/scripts.ts`, `floodPageTour`), so a
change to an approved affordance tour changes every page tour that uses it.

Waits only (Hazbot's movements add a little): about 21 s on a1p7 and a2p1, 30 s on the four pages with the gauge tabs,
33 s on the three with levees.

## Page tours (9)

The controls, in order: Rain amount (`rain-intensity`), Storm length (`rain-duration`), Starting water level
(`starting-water-level`), Levees (where the page has them), the Graph tab, the three Gauge tabs (where the page has
them), the Maps tab, the map (the river at gauge 1, then at gauge 2), the Time slider.

| # | Page | What Hazbot does | What the page asks (flood-page-table.md) | Options | Best guess | Owner (approve \| letter \| change:) |
|---|---|---|---|---|---|---|
| 1 | **a1p7** (`tour-a1p7`) | Rings and points at Rain amount, Storm length, Starting water level, the Graph tab, the Maps tab; points at the river at gauge 1 and gauge 2; rings and points at the Time slider; goes home. | One large storm (heavy, long, medium), watch the river, read the graph. | A: As written (every control the page has). B: Only what is new against the page before it in the order: here everything (the first page), so the same as A. C: Only the settings and the Graph tab. D: No tour on this page. | **A**. The first flood page: the student meets every control here. | B |
| 2 | **a2p1** (`tour-a2p1`) | The same as a1p7 (the page has the same controls). | Several storms, varying rain amount and storm length; total flooded area on the graph. | A: As written (the same tour as a1p7). B: No tour: nothing is new against a1p7. C: Only Rain amount, Storm length and the Graph tab (what this page varies and reads). D: No tour on this page. | **A**, as OD11's guess says (one per page); B is the likely change if the repeat feels long. | B |
| 3 | **a2p6** (`tour-a2p6`) | As a1p7, with the three Gauge tabs (rung and pointed at, in order) after the Graph tab. | Three runs at different starting water levels; examine the three stream gauges. | A: As written. B: Only what is new against a2p1: the three Gauge tabs. C: Only Starting water level and the three Gauge tabs (what this page varies and reads). D: No tour on this page. | **A**. | B |
| 4 | **a3p4** (`tour-a3p4`) | The same as a2p6. | A given snapshot (past map), then a run on the present map with the same conditions; compare. | A: As written (the same tour as a2p6). B: No tour: nothing is new against a2p6. C: Only the Maps tab and the map. D: No tour on this page. | **A**. | B |
| 5 | **a4p5** (`tour-a4p5`) | As a2p6, with Levees (rung and pointed at) after Starting water level. | Heavy, long, high; place levees to protect the hospital; explain. | A: As written. B: Only what is new against a3p4: Levees. C: Only Levees and the map. D: No tour on this page. | **A**. | B |
| 6 | **a4p7** (`tour-a4p7`) | The same as a4p5. | Several experiments placing levees to minimise damage. | A: As written (the same tour as a4p5). B: No tour: nothing is new against a4p5. C: Only Levees and the map. D: No tour on this page. | **A**. | B |
| 7 | **a5p2** (`tour-a5p2`) | The same as a2p6 (no levees on this page). | Two experiments, record the maximum acres flooded (heavy/long/high, then extreme/very long/high). | A: As written (the same tour as a2p6). B: No tour: nothing is new against a4p7 (only Levees is gone). C: Only Rain amount, Storm length and the Graph tab. D: No tour on this page. | **A**. | B |
| 8 | **a5p4** (`tour-a5p4`) | The same as a2p6. | A given snapshot (present map), then a run on the future map with the same conditions; compare. | A: As written (the same tour as a2p6). B: No tour: nothing is new against a5p2. C: Only the Maps tab and the map. D: No tour on this page. | **A**. | B |
| 9 | **a5p5** (`tour-a5p5`) | The same as a4p5. | Place 10 levees on the future map for as many people as possible; extreme, long, medium. | A: As written (the same tour as a4p5). B: Only what is new against a5p4: Levees. C: Only Levees and the map. D: No tour on this page. | **A**. | B |

The open page (`page=open`) has no page tour: it is not a curriculum page, and it has its own switches (plan 018 P2).

## General questions

1. **gen-flood-pt-gate**: Until you approve this sheet, the page tours play with `tour=1` alone, as the Lab's page
   tours do (`affordance-tours-lab.md` general question 1): a page tour is part of the simulation, which `drafts=1`
   does not reach; `tour=1` is off by default and not in the defaults profile. Options: A: as now (`tour=1` alone).
   B: also require `drafts=1` until approved (a small change to the common tour feature). Best guess: **A**.
   Owner: A
2. **gen-flood-pt-stop**: A tour stops at the student's first act. Today that list (`features/tour.ts`) is wildfire's
   events plus every `...Clicked`; on flood, Start and Restart (`SimulationStarted`, `SimulationRestarted`), Pause and
   every button press stop a tour, but moving a setting (rain amount, storm length, starting water level), a tab
   change (`SidePanelTabChanged`), the Time slider or a levee
   (`LeveeAdded`, `AddRemoveLeveeModeEnabled`) does not. Making them stop it is a change to a common list, not made here. Best guess:
   approve as a known gap (the same gap as the Lab's); fix in a later unit. Owner: A (on the G2 review page, A was: add
   flood's acts, a setting or tab change, the Time slider and placing a levee, to the tour stop list; done by unit M2,
   each simulation now declaring its own acts as its adapter's `studentActs` member)
3. **gen-flood-pt-length**: The tours keep the approved 3 s on each control, so they run 21 to 33 s. Options: A: keep
   3 s. B: 2 s per control in page tours only (21 s becomes about 15 s; 33 s about 22 s), as the Lab's and wildfire's
   page tours use. Best guess: **A** (every action is then exactly an approved one). Owner: A
4. **gen-flood-pt-next**: With both `tour=1` and `nextpage=1`, "Next page" enters the next page and its tour plays
   there (wildfire's behaviour). Best guess: approve. Owner: A
