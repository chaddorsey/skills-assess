# D1: interactions against responses, and the three-way evidence table (aggregates only)

Plan 015, unit D1, run 2026-12-05 on the part of the coding that exists. Written by the C2/C3/D1/D2/B4b agent (Claude
Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Aggregates only: no student id, no class
id, no student text; counts of 1 to 4 are written "fewer than 5"; "withheld" marks a second cell (and its sub-cells)
held back so that a "fewer than 5" cell cannot be recovered from its row total; a header ending " (n)" is a count
column. Tags: **measured**, **coded**, **inferred**. **Every association here is among unscaffolded students: it is not an
effect of anything, and these students had no Hazbot.**

## Method

- **Questions.** The 35 coded questions whose rubric names a Flood Explorer placement they sit on or follow (A1's
  `placement`; 22247 comes before any placement and is left out of section 1). Unit: a student's coded **final** answer
  with text (empty finals are left out, since on partly coded questions they are coded in full while texts are sampled).
- **Interaction (section 1).** B2's rule-based type on the question's placement (`analysis/b2-out/types.csv`), grouped:
  no run (no event, T1, T2); ran but no outcome on record as seen (T3); ran one set-up and watched (T7, T8); changed several
  things at once (T6); varied one factor and watched both, or iterated levees (T5, T4). Against: correct; correct and
  complete (every rubric part present); correct with reported evidence (support cites a comparison, the own run or given
  material); reports an observation; a named misconception; and **a claim with nothing behind it** (asserts a revealable
  candidate claim, reports no observation, and had no L3 exposure for any asserted revealable claim before the save).
- **Class check.** For the pooled association, a Mantel-Haenszel odds ratio stratified by class (38 classes; a student's
  class is the one holding most of their keyed answers) and the number of classes, among those with 10 or more answers and
  at least 3 in each arm, pointing the same way as the pooled difference. Class ids never leave the data side.
- **The three-way table (section 2; the owner's direction on evidence from unfinished runs).** Unit: a student x a coded
  question x a revealable claim the question carries (`reveal-flood.json` claims with a B1 seen-enough group; ST-F-020 and
  ST-F-023 are left out because our readers cannot derive their produced heading under any lens, B1 section 2).
  - **Exposed**: the claim's evidence under **L3** (natural ends plus cuts whose outcome met the claim's seen-enough
    condition) was first produced, on any placement, **before the answer was saved** (B1 `claimFirstProduced`, mapped to
    the record's time). L1 (natural ends only) alongside. A second reading, "produced on the question's own placement at
    any time", is in the data-side unit file (`analysis/d1-out/units.jsonl`, field `onPlacement`), not tabled.
  - **Stated**: the claim coded `asserted` (hedged and denied are counted apart and are not "stated").
  - **Cited**, two grades: `reports_observation` yes (the answer reports what happened in a particular case), and within
    it `names_source = simulation` (the answer says it saw it in the model, a run or a display).
  - Cells: exposed + stated + cited; exposed + stated, not cited (the engine's main opportunity); stated, not exposed (the
    unsupported claim), split by whether the claim could have come from a page: some question elicits it on a page
    without a Flood Explorer at or before this question's page (A1 section 3); exposed, not stated (evidence that may not
    have been processed); neither.
  - **Attended** (B1 section 8): the student had an on-page signal (display opened, time slider, pause at a seen-enough
    state) around a seen-enough moment for the claim, anywhere in the record.
- Commands: `node tools/flood-data/d1-interactions.mjs --report` (after B1 and B2; writes `analysis/d1-out/`).

## Main findings

- **Seeing a run goes with better answers, but much of that is the class** (coded, measured; fully coded questions after
  a placement, 3,790 answers). Correct: no run 42%, ran with no outcome seen 52%, ran one set-up and watched 62%, changed
  several at once 58%, varied one factor 59%. Stratified by class, the odds ratio for "correct" on "a run seen" falls from
  1.68 to 1.04, with 12 classes one way and 13 the other: **the difference in correctness is mostly between classes, not
  between students within a class.** For "correct with reported evidence" (8% with no run, 15% to 21% with runs) the odds
  ratio falls from 1.78 to 1.38 and 13 of 25 classes point the same way.
- **Varying one factor goes with complete answers on the free page** (coded): on a2p1, 22269 is correct for 94% of the
  students who varied one factor and watched both runs against 58% of those who never ran; on 22268 a claim with nothing
  behind it is 20% against 69%. Complete and correct answers over all fully coded questions: 38% after one-factor
  variation against 27% to 32% otherwise.
- **The three-way table, the four claims with the most data** (coded; fully coded questions pooled per claim):

| claim | questions | units (n) | exposed (L3) (n) | exposed + stated + cited (n) | exposed + stated, not cited (n) | stated, not exposed (n) | exposed, not stated (n) | neither (n) |
|---|---|---|---|---|---|---|---|---|
| ST-F-001 low land by the river floods | 22247, 22250, 22255, 22256, 22258 | 1327 | 160 | 52 | 68 | 683 (all could come from a page) | 40 | 484 |
| ST-F-008 rain amount and storm length together | 22268, 22269 | 614 | 126 | 14 | 102 | 327 (no page source) | 10 | 161 |
| ST-F-011 a high water table floods with a smaller storm | 22293, 22305 | 615 | 67 | 12 | 16 | 258 (all could come from a page) | 39 | 290 |
| ST-F-014 building and paving make floods bigger | 22276, 22320 | 616 | 94 | fewer than 5 | 41 to 44 (withheld below) | 240 (all could come from a page) | 49 | 282 |

  On partly coded questions (samples), ST-F-014 on 22327, 22332, 22384, 22393, 22397: 613 units, 221 exposed, 17 exposed +
  stated + cited (7 naming the simulation), 99 exposed + stated not cited, 170 stated not exposed, 105 exposed not stated.
- **"Exposed and stated but not cited" is large wherever exposure is common.** For ST-F-008, 102 of the 116 exposed-and-stated
  answers do not report what the student saw (88%); for ST-F-014 nearly all of them do not. For ST-F-001 the split is 52
  cited to 68 not.
- **Naming the simulation as the source is almost absent** in these cells: fewer than 5 for ST-F-001, ST-F-008 and
  ST-F-014 (fully coded), none for ST-F-011. Students report an outcome without saying where they saw it.
- **"Stated, not exposed" is the largest cell for every claim**, and for ST-F-001, ST-F-011 and ST-F-014 the page itself
  could be the source (a page without a Flood Explorer asks for the claim earlier: the photos and maps of a1p3 to a1p6 for
  ST-F-001, the Lab water model page a2p5 for ST-F-011, a1p9 and a2p2 for ST-F-014); for ST-F-008
  it cannot (no page without a Flood Explorer elicits it), so 327 statements rest on runs that did not reach a seen-enough
  outcome for that claim, or on prior belief.
- **Exposure raises stating the claim for ST-F-008** (92% of exposed against 67% of unexposed; class-stratified odds
  ratio 2.64, 7 of 11 classes the same way) and only a little for ST-F-001 (75% against 59%; 1.33, split classes); not
  for ST-F-014 or ST-F-011.
- **Attended goes with citing for ST-F-001** (49% cited when an attended signal exists, 33% when not); elsewhere the
  cells are too small or attended is near universal among the exposed (ST-F-014: all but fewer than 5 of 45).

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### 1. Interaction on the placement against the answer (coded finals with text, substantive; one row per question and interaction group)

Interaction group from B2's type on the question's placement (relation same-page or follows, A1). "Correct with reported evidence" = correct and support cites a comparison, the own run or given material. "Claim with nothing behind it" = asserts at least one revealable candidate claim, reports no observation, and had no L3 exposure for any asserted revealable claim before the save.

| Q | placement | coding | interaction group | answers (n) | correct | correct with reported evidence | named misconception | claim with nothing behind it |
|---|---|---|---|---|---|---|---|---|
| 22250 | a1p7 | fully | no run | 47 | 43% (30%–57%) | 28% (17%–42%) | 0% (0%–8%) | 17% (9%–30%) |
| 22250 | a1p7 | fully | ran, no outcome seen | 82 | 48% (37%–58%) | 26% (17%–36%) | 0% (0%–4%) | 23% (15%–33%) |
| 22250 | a1p7 | fully | ran one set-up and watched (T7, T8) | 63 | 68% (56%–78%) | 43% (31%–55%) | 0% (0%–6%) | 16% (9%–27%) |
| 22250 | a1p7 | fully | changed several at once (T6) | 73 | 60% (49%–71%) | 37% (27%–48%) | 0% (0%–5%) | 15% (9%–25%) |
| 22250 | a1p7 | fully | varied one factor / iterated levees (T5, T4) | 18 | 72% (49%–88%) | 39% (20%–61%) | 0% (0%–18%) | 28% (12%–51%) |
| 22255 | a1p7 | fully | no run | 49 | 43% (30%–57%) | 27% (16%–40%) | 0% (0%–7%) | 16% (9%–29%) |
| 22255 | a1p7 | fully | ran, no outcome seen | 84 | 64% (54%–74%) | 29% (20%–39%) | 0% (0%–4%) | 35% (25%–45%) |
| 22255 | a1p7 | fully | ran one set-up and watched (T7, T8) | 64 | 80% (68%–88%) | 52% (40%–63%) | 0% (0%–6%) | 17% (10%–28%) |
| 22255 | a1p7 | fully | changed several at once (T6) | 74 | 73% (62%–82%) | 42% (31%–53%) | 0% (0%–5%) | 18% (11%–28%) |
| 22255 | a1p7 | fully | varied one factor / iterated levees (T5, T4) | 19 | 53% (32%–73%) | 42% (23%–64%) | 0% (0%–17%) | — |
| 22256 | a1p7 | fully | no run | 7 | 0% (0%–35%) | 0% (0%–35%) | 0% (0%–35%) | 0% (0%–35%) |
| 22256 | a1p7 | fully | ran, no outcome seen | 28 | 57% (39%–73%) | 36% (21%–54%) | 0% (0%–12%) | 21% (10%–40%) |
| 22256 | a1p7 | fully | ran one set-up and watched (T7, T8) | 28 | 68% (49%–82%) | 39% (24%–58%) | 0% (0%–12%) | — |
| 22256 | a1p7 | fully | changed several at once (T6) | 15 | 67% (42%–85%) | 47% (25%–70%) | 0% (0%–20%) | — |
| 22256 | a1p7 | fully | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |
| 22258 | a1p7 | fully | no run | 49 | 45% (32%–59%) | 0% (0%–7%) | 0% (0%–7%) | 37% (25%–51%) |
| 22258 | a1p7 | fully | ran, no outcome seen | 84 | 60% (49%–69%) | — | — | 45% (35%–56%) |
| 22258 | a1p7 | fully | ran one set-up and watched (T7, T8) | 64 | 84% (74%–91%) | — | 0% (0%–6%) | 42% (31%–54%) |
| 22258 | a1p7 | fully | changed several at once (T6) | 73 | 84% (73%–90%) | 7% (3%–15%) | 0% (0%–5%) | 41% (31%–53%) |
| 22258 | a1p7 | fully | varied one factor / iterated levees (T5, T4) | 19 | 63% (41%–81%) | — | 0% (0%–17%) | 47% (27%–68%) |
| 22260 | a1p7 | fully | no run | 49 | 35% (23%–49%) | 31% (20%–45%) | 0% (0%–7%) | n/a |
| 22260 | a1p7 | fully | ran, no outcome seen | 83 | 43% (33%–54%) | 27% (18%–37%) | 0% (0%–4%) | n/a |
| 22260 | a1p7 | fully | ran one set-up and watched (T7, T8) | 63 | 70% (58%–80%) | 48% (36%–60%) | 0% (0%–6%) | n/a |
| 22260 | a1p7 | fully | changed several at once (T6) | 71 | 54% (42%–65%) | 35% (25%–47%) | 0% (0%–5%) | n/a |
| 22260 | a1p7 | fully | varied one factor / iterated levees (T5, T4) | 19 | 63% (41%–81%) | 42% (23%–64%) | 0% (0%–17%) | n/a |
| 22268 | a2p1 | fully | no run | 61 | 0% (0%–6%) | 0% (0%–6%) | — | 69% (56%–79%) |
| 22268 | a2p1 | fully | ran, no outcome seen | 63 | 19% (11%–30%) | — | 8% (3%–17%) | 60% (48%–71%) |
| 22268 | a2p1 | fully | ran one set-up and watched (T7, T8) | 18 | — | 0% (0%–18%) | — | 77% or more |
| 22268 | a2p1 | fully | changed several at once (T6) | 27 | — | 0% (0%–12%) | 0% (0%–12%) | 59% (41%–75%) |
| 22268 | a2p1 | fully | varied one factor / iterated levees (T5, T4) | 112 | 19% (13%–27%) | 5% (2%–11%) | 6% (3%–12%) | 20% (13%–28%) |
| 22269 | a2p1 | fully | no run | 62 | 58% (46%–70%) | — | — | 53% (41%–65%) |
| 22269 | a2p1 | fully | ran, no outcome seen | 64 | 84% (74%–91%) | 9% (4%–19%) | 0% (0%–6%) | 72% (60%–81%) |
| 22269 | a2p1 | fully | ran one set-up and watched (T7, T8) | 18 | 72% (49%–88%) | 0% (0%–18%) | — | 72% (49%–88%) |
| 22269 | a2p1 | fully | changed several at once (T6) | 27 | 74% (55%–87%) | — | 0% (0%–12%) | 78% (59%–89%) |
| 22269 | a2p1 | fully | varied one factor / iterated levees (T5, T4) | 114 | 94% (88%–97%) | 12% (7%–20%) | 0% (0%–3%) | 51% (42%–60%) |
| 22276 | a2p1 | fully | no run | 68 | 63% (51%–74%) | — | 0% (0%–5%) | 63% (51%–74%) |
| 22276 | a2p1 | fully | ran, no outcome seen | 64 | 34% (24%–47%) | — | 0% (0%–6%) | 52% (40%–63%) |
| 22276 | a2p1 | fully | ran one set-up and watched (T7, T8) | 18 | 61% (39%–80%) | — | 0% (0%–18%) | 61% (39%–80%) |
| 22276 | a2p1 | fully | changed several at once (T6) | 28 | 43% (27%–61%) | 0% (0%–12%) | 0% (0%–12%) | 46% (30%–64%) |
| 22276 | a2p1 | fully | varied one factor / iterated levees (T5, T4) | 115 | 50% (41%–59%) | 5% (2%–11%) | — | 57% (47%–65%) |
| 22293 | a2p1 | fully | no run | 66 | 50% (38%–62%) | 0% (0%–6%) | 0% (0%–6%) | 58% (46%–69%) |
| 22293 | a2p1 | fully | ran, no outcome seen | 64 | 22% (14%–33%) | 0% (0%–6%) | 0% (0%–6%) | 72% (60%–81%) |
| 22293 | a2p1 | fully | ran one set-up and watched (T7, T8) | 18 | 44% (25%–66%) | 0% (0%–18%) | 0% (0%–18%) | 72% (49%–88%) |
| 22293 | a2p1 | fully | changed several at once (T6) | 27 | 37% (22%–56%) | 0% (0%–12%) | 0% (0%–12%) | 67% (48%–81%) |
| 22293 | a2p1 | fully | varied one factor / iterated levees (T5, T4) | 114 | 45% (36%–54%) | — | 0% (0%–3%) | 74% (65%–81%) |
| 22295 | a2p6 | partly | no run | 59 | 22% (13%–34%) | 15% (8%–27%) | 24% (15%–36%) | 0% (0%–6%) |
| 22295 | a2p6 | partly | ran, no outcome seen | 52 | 13% (7%–25%) | 10% (4%–21%) | 63% (50%–75%) | — |
| 22295 | a2p6 | partly | ran one set-up and watched (T7, T8) | 18 | 28% (12%–51%) | — | 50% (29%–71%) | — |
| 22295 | a2p6 | partly | changed several at once (T6) | 23 | — | — | 70% (49%–84%) | — |
| 22295 | a2p6 | partly | varied one factor / iterated levees (T5, T4) | 80 | 18% (11%–27%) | 14% (8%–23%) | 56% (45%–67%) | 0% (0%–5%) |
| 22301 | a2p6 | fully | no run | 25 | 24% (11%–43%) | 24% (11%–43%) | 0% (0%–13%) | n/a |
| 22301 | a2p6 | fully | ran, no outcome seen | 26 | 54% (35%–71%) | 54% (35%–71%) | 0% (0%–13%) | n/a |
| 22301 | a2p6 | fully | ran one set-up and watched (T7, T8) | 6 | — | — | 0% (0%–39%) | n/a |
| 22301 | a2p6 | fully | changed several at once (T6) | 11 | 63% or more | 63% or more | 0% (0%–26%) | n/a |
| 22301 | a2p6 | fully | varied one factor / iterated levees (T5, T4) | 48 | 75% (61%–85%) | 73% (59%–83%) | 0% (0%–7%) | n/a |
| 22305 | a2p6 | fully | no run | 79 | 44% (34%–55%) | 22% (14%–32%) | 8% (4%–16%) | 22% (14%–32%) |
| 22305 | a2p6 | fully | ran, no outcome seen | 61 | 70% (58%–80%) | 34% (24%–47%) | 8% (4%–18%) | 30% (20%–42%) |
| 22305 | a2p6 | fully | ran one set-up and watched (T7, T8) | 19 | 68% (46%–85%) | 32% (15%–54%) | 0% (0%–17%) | 37% (19%–59%) |
| 22305 | a2p6 | fully | changed several at once (T6) | 29 | 79% (62%–90%) | 38% (23%–56%) | — | 28% (15%–46%) |
| 22305 | a2p6 | fully | varied one factor / iterated levees (T5, T4) | 97 | 82% (74%–89%) | 35% (26%–45%) | — | 19% (12%–27%) |
| 22320 | a2p6 | fully | no run | 80 | 43% (32%–53%) | 0% (0%–5%) | 0% (0%–5%) | 53% (42%–63%) |
| 22320 | a2p6 | fully | ran, no outcome seen | 61 | 85% (74%–92%) | — | 0% (0%–6%) | 82% (71%–90%) |
| 22320 | a2p6 | fully | ran one set-up and watched (T7, T8) | 19 | 68% (46%–85%) | 0% (0%–17%) | 0% (0%–17%) | 63% (41%–81%) |
| 22320 | a2p6 | fully | changed several at once (T6) | 29 | 83% (65%–92%) | 0% (0%–12%) | 0% (0%–12%) | 59% (41%–74%) |
| 22320 | a2p6 | fully | varied one factor / iterated levees (T5, T4) | 97 | 90% (82%–94%) | — | 0% (0%–4%) | 64% (54%–73%) |
| 22326 | a3p4 | partly | no run | 77 | 42% (31%–53%) | 38% (28%–49%) | — | n/a |
| 22326 | a3p4 | partly | ran, no outcome seen | 20 | 40% (22%–61%) | 25% (11%–47%) | — | n/a |
| 22326 | a3p4 | partly | ran one set-up and watched (T7, T8) | 60 | 57% (44%–68%) | 48% (36%–61%) | 0% (0%–6%) | n/a |
| 22326 | a3p4 | partly | changed several at once (T6) | 11 | 63% or more | 63% or more | 0% (0%–26%) | n/a |
| 22326 | a3p4 | partly | varied one factor / iterated levees (T5, T4) | 0 | — | — | — | — |
| 22327 | a3p4 | partly | no run | 114 | 35% (27%–44%) | — | 9% (5%–15%) | 49% (40%–58%) |
| 22327 | a3p4 | partly | ran, no outcome seen | 21 | 24% (11%–45%) | — | — | 33% (17%–55%) |
| 22327 | a3p4 | partly | ran one set-up and watched (T7, T8) | 70 | 36% (26%–47%) | 11% (6%–21%) | 10% (5%–19%) | 14% (8%–24%) |
| 22327 | a3p4 | partly | changed several at once (T6) | 16 | 31% (14%–56%) | 0% (0%–19%) | — | — |
| 22327 | a3p4 | partly | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |
| 22329 | a3p4 | partly | no run | 78 | 37% (27%–48%) | 37% (27%–48%) | 0% (0%–5%) | n/a |
| 22329 | a3p4 | partly | ran, no outcome seen | 14 | — | — | 0% (0%–22%) | n/a |
| 22329 | a3p4 | partly | ran one set-up and watched (T7, T8) | 50 | 52% (39%–65%) | 52% (39%–65%) | 0% (0%–7%) | n/a |
| 22329 | a3p4 | partly | changed several at once (T6) | 13 | 38% (18%–64%) | 38% (18%–64%) | 0% (0%–23%) | n/a |
| 22329 | a3p4 | partly | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | n/a |
| 22332 | a3p4 | partly | no run | 85 | 39% (29%–49%) | 0% (0%–4%) | 0% (0%–4%) | 36% (27%–47%) |
| 22332 | a3p4 | partly | ran, no outcome seen | 22 | 59% (39%–77%) | 0% (0%–15%) | 0% (0%–15%) | 55% (35%–73%) |
| 22332 | a3p4 | partly | ran one set-up and watched (T7, T8) | 52 | 67% (54%–78%) | 0% (0%–7%) | 0% (0%–7%) | 23% (14%–36%) |
| 22332 | a3p4 | partly | changed several at once (T6) | 14 | 57% (33%–79%) | 0% (0%–22%) | 0% (0%–22%) | — |
| 22332 | a3p4 | partly | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |
| 22348 | a3p4 | partly | no run | 96 | 63% (53%–72%) | 0% (0%–4%) | — | 57% (47%–67%) |
| 22348 | a3p4 | partly | ran, no outcome seen | 17 | 53% (31%–74%) | 0% (0%–18%) | 0% (0%–18%) | 53% (31%–74%) |
| 22348 | a3p4 | partly | ran one set-up and watched (T7, T8) | 55 | 65% (52%–77%) | 0% (0%–7%) | 0% (0%–7%) | 36% (25%–50%) |
| 22348 | a3p4 | partly | changed several at once (T6) | 13 | 54% (29%–77%) | 0% (0%–23%) | 0% (0%–23%) | 54% (29%–77%) |
| 22348 | a3p4 | partly | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |
| 22355 | a3p4 | fully | no run | 145 | 70% (62%–77%) | 0% (0%–3%) | 0% (0%–3%) | 70% (62%–77%) |
| 22355 | a3p4 | fully | ran, no outcome seen | 29 | 79% (62%–90%) | 0% (0%–12%) | 0% (0%–12%) | 86% or more |
| 22355 | a3p4 | fully | ran one set-up and watched (T7, T8) | 88 | 86% (78%–92%) | 0% (0%–4%) | 0% (0%–4%) | 80% (70%–87%) |
| 22355 | a3p4 | fully | changed several at once (T6) | 21 | 80% or more | 0% (0%–15%) | 0% (0%–15%) | 62% (41%–79%) |
| 22355 | a3p4 | fully | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |
| 22357 | a4p5 | fully | no run | 64 | — | — | 66% (53%–76%) | n/a |
| 22357 | a4p5 | fully | ran, no outcome seen | 42 | 19% (10%–33%) | — | 76% (61%–87%) | n/a |
| 22357 | a4p5 | fully | ran one set-up and watched (T7, T8) | 72 | 11% (6%–20%) | 7% (3%–15%) | 86% (76%–92%) | n/a |
| 22357 | a4p5 | fully | changed several at once (T6) | 49 | 22% (13%–36%) | 12% (6%–24%) | 78% (64%–87%) | n/a |
| 22357 | a4p5 | fully | varied one factor / iterated levees (T5, T4) | 55 | 27% (17%–40%) | 13% (6%–24%) | 69% (56%–80%) | n/a |
| 22358 | a4p5 | partly | no run | 44 | 20% (11%–35%) | 18% (10%–32%) | 0% (0%–8%) | 23% (13%–37%) |
| 22358 | a4p5 | partly | ran, no outcome seen | 32 | 31% (18%–49%) | 28% (16%–45%) | 0% (0%–11%) | — |
| 22358 | a4p5 | partly | ran one set-up and watched (T7, T8) | 50 | 42% (29%–56%) | 42% (29%–56%) | — | — |
| 22358 | a4p5 | partly | changed several at once (T6) | 39 | 18% (9%–33%) | 18% (9%–33%) | — | — |
| 22358 | a4p5 | partly | varied one factor / iterated levees (T5, T4) | 37 | 30% (17%–46%) | 27% (15%–43%) | — | — |
| 22360 | a4p5 | fully | no run | 19 | 0% (0%–17%) | 0% (0%–17%) | 0% (0%–17%) | — |
| 22360 | a4p5 | fully | ran, no outcome seen | 13 | — | — | 0% (0%–23%) | 0% (0%–23%) |
| 22360 | a4p5 | fully | ran one set-up and watched (T7, T8) | 27 | 19% (8%–37%) | 19% (8%–37%) | 0% (0%–12%) | 0% (0%–12%) |
| 22360 | a4p5 | fully | changed several at once (T6) | 23 | — | — | 0% (0%–14%) | 0% (0%–14%) |
| 22360 | a4p5 | fully | varied one factor / iterated levees (T5, T4) | 23 | — | — | 0% (0%–14%) | 0% (0%–14%) |
| 22361 | a4p5 | partly | no run | 62 | 37% (26%–50%) | 13% (7%–23%) | 0% (0%–6%) | 35% (25%–48%) |
| 22361 | a4p5 | partly | ran, no outcome seen | 37 | 49% (33%–64%) | 22% (11%–37%) | 0% (0%–9%) | 57% (41%–71%) |
| 22361 | a4p5 | partly | ran one set-up and watched (T7, T8) | 62 | 60% (47%–71%) | 19% (11%–31%) | — | 61% (49%–72%) |
| 22361 | a4p5 | partly | changed several at once (T6) | 39 | 46% (32%–61%) | 13% (6%–27%) | — | 56% (41%–71%) |
| 22361 | a4p5 | partly | varied one factor / iterated levees (T5, T4) | 48 | 58% (44%–71%) | 21% (12%–34%) | 0% (0%–7%) | 42% (29%–56%) |
| 22362 | a4p5 | fully | no run | 17 | — | 0% (0%–18%) | 0% (0%–18%) | — |
| 22362 | a4p5 | fully | ran, no outcome seen | 10 | 50% (24%–76%) | — | 0% (0%–28%) | 0% (0%–28%) |
| 22362 | a4p5 | fully | ran one set-up and watched (T7, T8) | 8 | — | — | 0% (0%–32%) | — |
| 22362 | a4p5 | fully | changed several at once (T6) | 7 | — | 0% (0%–35%) | 0% (0%–35%) | — |
| 22362 | a4p5 | fully | varied one factor / iterated levees (T5, T4) | 13 | 54% (29%–77%) | — | 0% (0%–23%) | — |
| 22367 | a4p7 | partly | no run | 36 | 31% (18%–47%) | 0% (0%–10%) | — | n/a |
| 22367 | a4p7 | partly | ran, no outcome seen | 25 | 44% (27%–63%) | — | — | n/a |
| 22367 | a4p7 | partly | ran one set-up and watched (T7, T8) | 24 | 38% (21%–57%) | — | 0% (0%–14%) | n/a |
| 22367 | a4p7 | partly | changed several at once (T6) | 10 | — | — | — | n/a |
| 22367 | a4p7 | partly | varied one factor / iterated levees (T5, T4) | 29 | — | — | — | n/a |
| 22368 | a4p7 | partly | no run | 8 | — | — | 0% (0%–32%) | n/a |
| 22368 | a4p7 | partly | ran, no outcome seen | fewer than 5 | — | — | — | n/a |
| 22368 | a4p7 | partly | ran one set-up and watched (T7, T8) | fewer than 5 | — | — | — | n/a |
| 22368 | a4p7 | partly | changed several at once (T6) | fewer than 5 | — | — | — | n/a |
| 22368 | a4p7 | partly | varied one factor / iterated levees (T5, T4) | 11 | — | — | 0% (0%–26%) | n/a |
| 22370 | a4p7 | partly | no run | 33 | — | — | — | n/a |
| 22370 | a4p7 | partly | ran, no outcome seen | 14 | 64% (39%–84%) | 64% (39%–84%) | 0% (0%–22%) | n/a |
| 22370 | a4p7 | partly | ran one set-up and watched (T7, T8) | 12 | 58% (32%–81%) | 58% (32%–81%) | — | n/a |
| 22370 | a4p7 | partly | changed several at once (T6) | 11 | 45% (21%–72%) | 45% (21%–72%) | 0% (0%–26%) | n/a |
| 22370 | a4p7 | partly | varied one factor / iterated levees (T5, T4) | 23 | 65% (45%–81%) | 65% (45%–81%) | 0% (0%–14%) | n/a |
| 22376 | a5p2 | partly | no run | 28 | 64% (46%–79%) | — | — | n/a |
| 22376 | a5p2 | partly | ran, no outcome seen | fewer than 5 | — | — | — | n/a |
| 22376 | a5p2 | partly | ran one set-up and watched (T7, T8) | 8 | 50% or more | — | 0% (0%–32%) | n/a |
| 22376 | a5p2 | partly | changed several at once (T6) | 57 | 84% (73%–91%) | 14% (7%–25%) | — | n/a |
| 22376 | a5p2 | partly | varied one factor / iterated levees (T5, T4) | 8 | 50% or more | — | 0% (0%–32%) | n/a |
| 22379 | a5p2 | partly | no run | 30 | 50% (33%–67%) | 0% (0%–11%) | — | n/a |
| 22379 | a5p2 | partly | ran, no outcome seen | 5 | — | 0% (0%–43%) | — | n/a |
| 22379 | a5p2 | partly | ran one set-up and watched (T7, T8) | 10 | 60% or more | 0% (0%–28%) | — | n/a |
| 22379 | a5p2 | partly | changed several at once (T6) | 72 | 81% (70%–88%) | 8% (4%–17%) | 15% (9%–25%) | n/a |
| 22379 | a5p2 | partly | varied one factor / iterated levees (T5, T4) | 5 | — | 0% (0%–43%) | — | n/a |
| 22384 | a5p4 | partly | no run | 47 | 36% (24%–50%) | — | — | 34% (22%–48%) |
| 22384 | a5p4 | partly | ran, no outcome seen | 11 | — | 0% (0%–26%) | — | — |
| 22384 | a5p4 | partly | ran one set-up and watched (T7, T8) | 27 | 37% (22%–56%) | — | — | 0% (0%–12%) |
| 22384 | a5p4 | partly | changed several at once (T6) | 5 | 0% (0%–43%) | 0% (0%–43%) | — | 0% (0%–43%) |
| 22384 | a5p4 | partly | varied one factor / iterated levees (T5, T4) | 0 | — | — | — | — |
| 22390 | a5p5 | partly | no run | 17 | — | — | 0% (0%–18%) | 0% (0%–18%) |
| 22390 | a5p5 | partly | ran, no outcome seen | 11 | 45% (21%–72%) | 45% (21%–72%) | 0% (0%–26%) | 0% (0%–26%) |
| 22390 | a5p5 | partly | ran one set-up and watched (T7, T8) | 15 | 33% (15%–58%) | 33% (15%–58%) | 0% (0%–20%) | 0% (0%–20%) |
| 22390 | a5p5 | partly | changed several at once (T6) | fewer than 5 | — | — | — | — |
| 22390 | a5p5 | partly | varied one factor / iterated levees (T5, T4) | 16 | 38% (18%–61%) | 38% (18%–61%) | 0% (0%–19%) | 0% (0%–19%) |
| 22392 | a5p5 | partly | no run | 8 | — | — | 0% (0%–32%) | — |
| 22392 | a5p5 | partly | ran, no outcome seen | 6 | — | — | 0% (0%–39%) | — |
| 22392 | a5p5 | partly | ran one set-up and watched (T7, T8) | 13 | 69% or more | — | 0% (0%–23%) | — |
| 22392 | a5p5 | partly | changed several at once (T6) | 0 | — | — | — | — |
| 22392 | a5p5 | partly | varied one factor / iterated levees (T5, T4) | 7 | — | — | 0% (0%–35%) | 0% (0%–35%) |
| 22393 | a5p5 | partly | no run | 11 | 45% (21%–72%) | 0% (0%–26%) | 0% (0%–26%) | — |
| 22393 | a5p5 | partly | ran, no outcome seen | 5 | — | 0% (0%–43%) | 0% (0%–43%) | — |
| 22393 | a5p5 | partly | ran one set-up and watched (T7, T8) | 9 | — | 0% (0%–30%) | 0% (0%–30%) | — |
| 22393 | a5p5 | partly | changed several at once (T6) | 0 | — | — | — | — |
| 22393 | a5p5 | partly | varied one factor / iterated levees (T5, T4) | 8 | — | 0% (0%–32%) | 0% (0%–32%) | 0% (0%–32%) |
| 22397 | a5p5 | partly | no run | 13 | — | 0% (0%–23%) | 0% (0%–23%) | 46% (23%–71%) |
| 22397 | a5p5 | partly | ran, no outcome seen | fewer than 5 | — | — | — | — |
| 22397 | a5p5 | partly | ran one set-up and watched (T7, T8) | 8 | 50% or more | 0% (0%–32%) | 0% (0%–32%) | — |
| 22397 | a5p5 | partly | changed several at once (T6) | 0 | — | — | — | — |
| 22397 | a5p5 | partly | varied one factor / iterated levees (T5, T4) | 9 | — | 0% (0%–30%) | 0% (0%–30%) | — |
| 22403 | a5p5 | partly | no run | 5 | 0% (0%–43%) | 0% (0%–43%) | 0% (0%–43%) | 0% (0%–43%) |
| 22403 | a5p5 | partly | ran, no outcome seen | 0 | — | — | — | — |
| 22403 | a5p5 | partly | ran one set-up and watched (T7, T8) | fewer than 5 | — | — | — | — |
| 22403 | a5p5 | partly | changed several at once (T6) | 0 | — | — | — | — |
| 22403 | a5p5 | partly | varied one factor / iterated levees (T5, T4) | fewer than 5 | — | — | — | — |

### 1b. Pooled over the fully coded questions that follow a placement, with a check by class

| interaction group | answers (n) | correct | correct and complete (every rubric part present) | correct with reported evidence | reports an observation | named misconception |
|---|---|---|---|---|---|---|
| no run | 887 | 374 of 887 = 42.2% (39%–45%) | 240 of 887 = 27.1% (24%–30%) | 71 of 887 = 8.0% (6%–10%) | 110 of 887 = 12.4% (10%–15%) | 51 of 887 = 5.7% (4%–7%) |
| ran, no outcome seen | 858 | 443 of 858 = 51.6% (48%–55%) | 220 of 858 = 25.6% (23%–29%) | 130 of 858 = 15.2% (13%–18%) | 200 of 858 = 23.3% (21%–26%) | 43 of 858 = 5.0% (4%–7%) |
| ran one set-up and watched (T7, T8) | 593 | 366 of 593 = 61.7% (58%–66%) | 190 of 593 = 32.0% (28%–36%) | 125 of 593 = 21.1% (18%–25%) | 172 of 593 = 29.0% (25%–33%) | 64 of 593 = 10.8% (9%–14%) |
| changed several at once (T6) | 584 | 339 of 584 = 58.0% (54%–62%) | 163 of 584 = 27.9% (24%–32%) | 125 of 584 = 21.4% (18%–25%) | 196 of 584 = 33.6% (30%–37%) | 39 of 584 = 6.7% (5%–9%) |
| varied one factor / iterated levees (T5, T4) | 868 | 515 of 868 = 59.3% (56%–63%) | 327 of 868 = 37.7% (35%–41%) | 134 of 868 = 15.4% (13%–18%) | 190 of 868 = 21.9% (19%–25%) | 47 of 868 = 5.4% (4%–7%) |

Class check (exposure "a run seen on the placement", groups T4 to T8, against outcome): for "correct with reported evidence", crude odds ratio 1.78, Mantel-Haenszel odds ratio stratified by class 1.38; of 25 classes with 10 or more answers and at least 3 in each arm, 13 point the same way as the pooled difference and 10 the other way. For "correct" alone: crude 1.68, stratified 1.04; same direction in 12 of 25 classes, opposite in 13. Answers are pooled over questions, so a student counts once per question; these are associations among unscaffolded students, not effects.

### 2. The three-way table, per claim and question (exposed before the save under L3 x stated x cited)

Unit: a student's coded final answer WITH TEXT to a question that carries the claim (empty finals and drawings without text are left out, because on partly coded questions they are coded in full while texts are sampled; non-substantive texts such as "I don't know" are included and state nothing). **Exposed** = the claim's L3 seen-enough evidence was first produced (B1, any placement) before the answer's save time; L1 (natural ends only) alongside. **Stated** = the claim coded `asserted` (hedged and denied are counted apart and are "not stated"). **Cited** = `reports_observation` yes; "names the sim" = additionally `names_source` simulation. "From a page" = the claim is elicited on a page without a Flood Explorer at or before this question's page (A1 section 3), so a statement without exposure could come from the page.

| claim | Q | coding | units (n) | exposed L3 (n) | exposed L1 (n) | exposed + stated + cited (n) | of which names the sim (n) | exposed + stated, not cited (n) | stated, not exposed (n) | of which from a page (n) | exposed, not stated (n) | neither (n) | hedged (n) | denied (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | 22247 | fully | 308 | 7 | fewer than 5 | 0 | 0 | withheld | 231 | 231 | fewer than 5 | 70 | fewer than 5 | 6 |
| ST-F-001 | 22250 | fully | 307 | 40 | 36 | 21 | 0 | 12 | 130 | 130 | 7 | 137 | 11 | fewer than 5 |
| ST-F-001 | 22255 | fully | 307 | 48 | 44 | 24 | 0 | 16 | 151 | 151 | 8 | 108 | 8 | 0 |
| ST-F-001 | 22256 | fully | 98 | 17 | 16 | fewer than 5 | fewer than 5 | withheld | 42 | 42 | 7 | 39 | fewer than 5 | 0 |
| ST-F-001 | 22258 | fully | 307 | 48 | 44 | fewer than 5 | 0 | 29 | 129 | 129 | withheld | 130 | 0 | 0 |
| ST-F-004 | 22250 | fully | 307 | 10 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | 30 | 0 | withheld | 267 | fewer than 5 | 0 |
| ST-F-008 | 22268 | fully | 306 | 80 | 21 | 6 | fewer than 5 | 66 | 139 | 0 | 8 | 87 | 0 | 10 |
| ST-F-008 | 22269 | fully | 308 | 46 | 13 | withheld | withheld | 36 | 188 | 0 | fewer than 5 | 74 | 6 | fewer than 5 |
| ST-F-011 | 22293 | fully | 307 | 8 | fewer than 5 | 0 | 0 | withheld | 201 | 201 | fewer than 5 | 98 | 0 | 14 |
| ST-F-011 | 22295 | partly | 267 | 48 | 18 | fewer than 5 | fewer than 5 | 0 | withheld | withheld | 46 | 202 | 0 | 0 |
| ST-F-011 | 22305 | fully | 308 | 59 | 22 | 12 | 0 | 10 | 57 | 57 | 37 | 192 | fewer than 5 | 0 |
| ST-F-011 | 22403 | partly | 14 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | withheld | 0 | 0 |
| ST-F-014 | 22276 | fully | 308 | 42 | 22 | 0 | 0 | fewer than 5 | 56 | 56 | withheld | 210 | 7 | 0 |
| ST-F-014 | 22320 | fully | 308 | 52 | 26 | fewer than 5 | fewer than 5 | 40 | 184 | 184 | withheld | 72 | fewer than 5 | 8 |
| ST-F-014 | 22327 | partly | 242 | 69 | 55 | 8 | fewer than 5 | 23 | 84 | 84 | 38 | 89 | fewer than 5 | 11 |
| ST-F-014 | 22332 | partly | 193 | 61 | 47 | 0 | 0 | 43 | 58 | 58 | 18 | 74 | fewer than 5 | fewer than 5 |
| ST-F-014 | 22384 | partly | 101 | 59 | 43 | 9 | fewer than 5 | 22 | 16 | 16 | 28 | 26 | fewer than 5 | fewer than 5 |
| ST-F-014 | 22393 | partly | 37 | 16 | 16 | 0 | 0 | 6 | 8 | 8 | 10 | 13 | 0 | 0 |
| ST-F-014 | 22397 | partly | 40 | 16 | 11 | 0 | 0 | withheld | fewer than 5 | fewer than 5 | 11 | 20 | 0 | 0 |
| ST-F-019 | 22355 | fully | 307 | 0 | 0 | 0 | 0 | 0 | 210 | 210 | 0 | 97 | 5 | 0 |
| ST-F-019 | 22358 | partly | 224 | 10 | fewer than 5 | withheld | withheld | fewer than 5 | 140 | 140 | 0 | 74 | fewer than 5 | fewer than 5 |
| ST-F-019 | 22360 | fully | 117 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | 37 | 37 | fewer than 5 | 78 | fewer than 5 | 0 |
| ST-F-019 | 22397 | partly | 40 | fewer than 5 | fewer than 5 | 0 | 0 | fewer than 5 | 16 | 16 | fewer than 5 | 21 | 0 | 0 |
| ST-F-021 | 22358 | partly | 224 | 8 | 0 | 0 | 0 | 0 | 24 | 0 | 8 | 192 | 0 | fewer than 5 |
| ST-F-021 | 22360 | fully | 117 | fewer than 5 | 0 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | withheld | 0 | 0 |
| ST-F-021 | 22362 | fully | 69 | fewer than 5 | 0 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | fewer than 5 | 63 | 0 | 0 |
| ST-F-026 | 22276 | fully | 308 | 0 | 0 | 0 | 0 | 0 | 180 | 180 | 0 | 128 | 25 | 0 |
| ST-F-026 | 22305 | fully | 308 | 0 | 0 | 0 | 0 | 0 | 104 | 104 | 0 | 204 | fewer than 5 | 0 |
| ST-F-026 | 22393 | partly | 37 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | withheld | withheld | fewer than 5 | 20 | 0 | 0 |
| ST-F-026 | 22403 | partly | 14 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | withheld | 0 | 0 |
| ST-F-027 | 22384 | partly | 101 | 57 | 42 | 15 | fewer than 5 | 14 | 11 | 11 | 28 | 33 | 0 | fewer than 5 |
| ST-F-028 | 22384 | partly | 101 | 63 | 51 | 0 | 0 | 0 | 0 | 0 | 63 | 38 | 0 | 0 |
| ST-F-028 | 22393 | partly | 37 | 19 | 18 | 0 | 0 | 5 | 6 | 6 | 14 | 12 | 0 | 0 |
| ST-F-030 | 22361 | partly | 269 | 12 | fewer than 5 | fewer than 5 | fewer than 5 | 8 | 179 | 179 | fewer than 5 | 78 | fewer than 5 | fewer than 5 |
| ST-F-030 | 22362 | fully | 69 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | withheld | withheld | fewer than 5 | 62 | 0 | 0 |
| ST-F-030 | 22392 | partly | 37 | 6 | fewer than 5 | 0 | 0 | 0 | 8 | 8 | 6 | 23 | 0 | 0 |
| ST-F-031 | 22390 | partly | 65 | 26 | 18 | 0 | 0 | 0 | 0 | 0 | 26 | 39 | 0 | 0 |
| ST-F-031 | 22393 | partly | 37 | 14 | 11 | 0 | 0 | fewer than 5 | withheld | withheld | 11 | 15 | 0 | 0 |
| ST-F-031 | 22403 | partly | 14 | fewer than 5 | fewer than 5 | 0 | 0 | 0 | 0 | 0 | fewer than 5 | withheld | 0 | 0 |
| ST-F-032 | 22348 | partly | 190 | 25 | 25 | 0 | 0 | 19 | 91 | 91 | 6 | 74 | 5 | fewer than 5 |

### 2b. Per claim, fully coded questions pooled (and, apart, partly coded questions), ranked by units

| claim | seen-enough group | coding | questions | units (n) | exposed L3 (n) | exposed + stated + cited (n) | names the sim (n) | exposed + stated, not cited (n) | stated, not exposed (n) | from a page (n) | exposed, not stated (n) | neither (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ST-F-001 | B | fully | 22247, 22250, 22255, 22256, 22258 | 1327 | 160 | 52 | fewer than 5 | 68 | 683 | 683 | 40 | 484 |
| ST-F-014 | A | fully | 22276, 22320 | 616 | 94 | fewer than 5 | fewer than 5 | withheld | 240 | 240 | 49 | 282 |
| ST-F-014 | A | partly | 22327, 22332, 22384, 22393, 22397 | 613 | 221 | 17 | 7 | 99 | 170 | 170 | 105 | 222 |
| ST-F-026 | D | fully | 22276, 22305 | 616 | 0 | 0 | 0 | 0 | 284 | 284 | 0 | 332 |
| ST-F-026 | D | partly | 22393, 22403 | 51 | 6 | 0 | 0 | 0 | 14 | 14 | 6 | 31 |
| ST-F-011 | E | fully | 22293, 22305 | 615 | 67 | 12 | 0 | 16 | 258 | 258 | 39 | 290 |
| ST-F-011 | E | partly | 22295, 22403 | 281 | 51 | fewer than 5 | fewer than 5 | 0 | withheld | withheld | 49 | 213 |
| ST-F-008 | A | fully | 22268, 22269 | 614 | 126 | 14 | fewer than 5 | 102 | 327 | 0 | 10 | 161 |
| ST-F-019 | A | fully | 22355, 22360 | 424 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | 247 | 247 | fewer than 5 | 175 |
| ST-F-019 | A | partly | 22358, 22397 | 264 | 13 | 8 | fewer than 5 | fewer than 5 | 156 | 156 | fewer than 5 | 95 |
| ST-F-004 | A | fully | 22250 | 307 | 10 | fewer than 5 | fewer than 5 | 0 | 30 | 0 | withheld | 267 |
| ST-F-021 | A | fully | 22360, 22362 | 186 | 5 | 0 | 0 | 0 | fewer than 5 | fewer than 5 | withheld | 177 |
| ST-F-021 | A | partly | 22358 | 224 | 8 | 0 | 0 | 0 | 24 | 0 | 8 | 192 |
| ST-F-030 | A | fully | 22362 | 69 | fewer than 5 | 0 | 0 | 0 | withheld | withheld | fewer than 5 | 62 |
| ST-F-030 | A | partly | 22361, 22392 | 306 | 18 | fewer than 5 | fewer than 5 | 8 | 187 | 187 | withheld | 101 |
| ST-F-032 | C | partly | 22348 | 190 | 25 | 0 | 0 | 19 | 91 | 91 | 6 | 74 |
| ST-F-028 | A | partly | 22384, 22393 | 138 | 82 | 0 | 0 | 5 | 6 | 6 | 77 | 50 |
| ST-F-031 | A | partly | 22390, 22393, 22403 | 116 | 43 | 0 | 0 | fewer than 5 | withheld | withheld | 40 | 65 |
| ST-F-027 | A | partly | 22384 | 101 | 57 | 15 | fewer than 5 | 14 | 11 | 11 | 28 | 33 |

### 2c. The "attended" signal (B1 section 8) against citing, among exposed and stated units

| claim | coding | exposed + stated (n) | attended (n) | attended and cited (n) | cited, if attended | not attended, cited (n) | cited, if not attended |
|---|---|---|---|---|---|---|---|
| ST-F-001 | fully | 120 | 78 | 38 | 49% (38%–60%) | 14 | 33% (21%–48%) |
| ST-F-014 | fully | 45 | 43 | fewer than 5 | — | 0 | — |
| ST-F-014 | partly | 116 | 103 | 15 | 15% (9%–23%) | fewer than 5 | — |
| ST-F-011 | fully | 28 | 26 | 10 | 38% (22%–57%) | fewer than 5 | — |
| ST-F-011 | partly | fewer than 5 | fewer than 5 | fewer than 5 | — | 0 | — |
| ST-F-008 | fully | 116 | 83 | 9 | 11% (6%–19%) | 5 | 15% (7%–31%) |
| ST-F-019 | fully | fewer than 5 | 0 | 0 | — | fewer than 5 | — |
| ST-F-019 | partly | 12 | 11 | 8 | 63% or more | 0 | — |
| ST-F-004 | fully | fewer than 5 | fewer than 5 | fewer than 5 | — | 0 | — |
| ST-F-030 | partly | 11 | 10 | fewer than 5 | — | 0 | — |
| ST-F-032 | partly | 19 | fewer than 5 | 0 | — | 0 | 0% (0%–18%) |
| ST-F-028 | partly | 5 | fewer than 5 | 0 | — | 0 | — |
| ST-F-031 | partly | fewer than 5 | fewer than 5 | 0 | — | 0 | — |
| ST-F-027 | partly | 29 | 24 | 12 | 50% (31%–69%) | fewer than 5 | — |

### 2d. Stated, by exposed or not (fully coded questions; rates with Wilson intervals; class check)

| claim | questions | stated, if exposed | stated, if not exposed | cited, if exposed and stated | MH odds ratio (class) stated on exposed | classes same / opposite |
|---|---|---|---|---|---|---|
| ST-F-001 | 22247, 22250, 22255, 22256, 22258 | 120 of 160 = 75.0% (68%–81%) | 683 of 1167 = 58.5% (56%–61%) | 52 of 120 = 43.3% (35%–52%) | 1.33 | 7 / 8 of 16 |
| ST-F-014 | 22276, 22320 | 45 of 94 = 47.9% (38%–58%) | 240 of 522 = 46.0% (42%–50%) | fewer than 5 of 45 | 0.96 | 4 / 5 of 10 |
| ST-F-026 | 22276, 22305 | — | 284 of 616 = 46.1% (42%–50%) | — | — | 0 / 0 of 0 |
| ST-F-011 | 22293, 22305 | 28 of 67 = 41.8% (31%–54%) | 258 of 548 = 47.1% (43%–51%) | 12 of 28 = 42.9% (27%–61%) | 0.42 | 7 / 0 of 7 |
| ST-F-008 | 22268, 22269 | 116 of 126 = 92.1% (86%–96%) | 327 of 488 = 67.0% (63%–71%) | 14 of 116 = 12.1% (7%–19%) | 2.64 | 7 / 3 of 11 |
| ST-F-019 | 22355, 22360 | n fewer than 5 | 247 of 422 = 58.5% (54%–63%) | n fewer than 5 | 0.19 | 0 / 0 of 0 |
| ST-F-004 | 22250 | fewer than 5 of 10 | 30 of 297 = 10.1% (7%–14%) | n fewer than 5 | 1.47 | 0 / 0 of 0 |
| ST-F-021 | 22360, 22362 | 0 of 5 = 0.0% (0%–43%) | fewer than 5 of 181 | — | — | 0 / 0 of 0 |
| ST-F-030 | 22362 | n fewer than 5 | 5 of 67 = 7.5% (3%–16%) | — | — | 0 / 0 of 0 |
<!-- END GENERATED TABLES -->

## Coverage and reliability

- Section 1 and the claim totals keep fully and partly coded questions apart; per-question rows carry their coding
  status. Fully coded questions after a placement: 22250, 22255, 22256, 22258, 22260 (a1p7), 22268, 22269, 22276 (a2p1),
  22293, 22301, 22305, 22320 (a2p6 by A1's mapping; 22293 sits on the Lab page a2p5 and 22320 on a3p3 after the a3p2 Lab),
  22355, 22357, 22360, 22362 (a4p5). Everything on activity 3 except 22320, the rest of activity 4 and all of activity 5 is
  a sample.
- Agreement measured on six questions only (C2's coverage section); of those, 22268 is in the ST-F-008 row and 22293 in
  the ST-F-011 row. **`reports_observation` agreement (0.80 to 1.00) is measured on six questions; `names_source =
  simulation` was too rare there to measure; the claims stances on 22250, 22255, 22256, 22258, 22269, 22276, 22305 and
  22320, which carry most of the four claims' rows, have no measured agreement.**
- Exposure is measured (B1 replay, deterministic); it depends on B1's reconstructed curves (92.6% of cells exact).

## Known weaknesses

- **Exposure is "anywhere before the save".** B1 gives the first production of a claim, not every production per page;
  a claim first exposed on an earlier page counts as exposed for every later question. For questions that come before the
  placement where the claim is revealed (22247 before a1p7; 22293 before a2p6; 22355 before a4p5), exposure is near zero
  by construction.
- **"Produced" for time-period claims is weak** (B1 section 6.1: ST-F-014, 015, 027, 028, 031 are produced by one arm of
  a cross-page comparison).
- **Map-reading claims** (ST-F-001, ST-F-019, ST-F-021): seen-enough says the map had been drawn at its worst, not that the
  student looked at the place.
- `reports_observation` with `names_source = none` is counted as cited (the SCHEME's reading); whether the reported outcome
  matches the student's own run was not checked here (the outcome fields are coded for a few questions only).
- A student counts once per question in pooled rows, so a student can appear several times in a claim total.
- Small classes dominate the count of classes; the class check is a check, not a model.

## What this means for the engine and the claim-testing paths (inferred)

**A proposal for the design stage (E1), not a decision: how the coded grades map onto the owner's tiers.**

| tier (owner) | what the engine can record | how these data grade it | engine move to raise it |
|---|---|---|---|
| exposed | a seen-enough moment for the claim (L3 condition met at a cut, a pause or a natural end) | the "exposed" column | ask what the run showed, at the moment (B1: a pause past the peak) |
| attended | exposure plus an on-page signal (display opened, slider, pause at the state) | B1 attended | point at the display that reads the claim |
| attested, in matching words | the student states the claim and reports what happened (`reports_observation` yes, `names_source` none) | exposed + stated + cited, not naming the simulation | ask which run: link the statement to a saved run |
| attested, with its source | as above and names the run or display (`names_source` simulation), or compares two conditions | the "names the sim" sub-cell; `compares_conditions` | none needed; record as the strongest entry |
| stated, nothing behind it | the claim asserted with no exposure and no observation | stated, not exposed (with or without a page source) | elicit evidence; propose the run that would test it |
| exposed, not stated | exposure, and the answer does not state the claim | exposed, not stated | pose the statement card at the moment ("Agree or disagree?") |

- **The main opportunity the owner named is measurable and large**: students who saw enough and stated the claim but did
  not cite. A single move ("which run shows that?") applied when a stated claim meets a prior exposure would turn these
  into attested entries, or show that the exposure was not processed. The record would then hold the three entries the
  owner asked for (attested, exposure only, nothing) as different things.
- **Claims stated with nothing behind them are the commonest case**, so the engine should not infer understanding from a
  stated claim. For claims a page can supply (ST-F-001, ST-F-011, ST-F-014), the entry should carry its page source; for
  claims only a run can supply (ST-F-008), a stated-not-exposed claim is the clearest signal to propose the testing run.
- **Within-class differences are small**: whatever the module's classes did differently (instruction, level) matters as
  much as what students did in the simulation. E1 should treat interaction-based inferences as weak until sessions with the
  engine on can test them within a class.
- **Claim-testing paths**: the one-factor comparison on a2p1 is where interaction and complete answers line up most
  clearly; it is the model path for ST-F-008 (vary storm length at fixed heavy rain, watch both runs past the peak, state
  the pair). The engine can place a student on it from B2's type (T5 or not) and the stated claim.
