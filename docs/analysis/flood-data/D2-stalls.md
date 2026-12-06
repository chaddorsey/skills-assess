# D2: where students' inquiry stops short, and what precedes a change (aggregates only)

Plan 015, unit D2, run 2026-12-05 on the part of the coding that exists. Written by the C2/C3/D1/D2/B4b agent (Claude
Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Aggregates only: no student id, no class
id, no student text; counts of 1 to 4 are written "fewer than 5"; a header ending " (n)" is a count column. Tags:
**measured**, **coded**, **inferred**. These students had no scaffolding: "what followed" is what unaided students did,
not the effect of anything.

## Method

Each situation is a rule over what our record holds (B0's converted records read by our facts and B1's lenses; B2's
features and types, which use the facts' own `floodDifferences`, run lifecycle and display events; the flood triggers of
`apps/activity/src/engine/external/flood-triggers.ts` fire on the same events: `run-started`, `run-ended`,
`setting-changed`, `graph-shown`, `tab-shown`, `map-layer-shown`, `levee-added`) and, where named, the coded answer.
Denominator for the record-only situations: students with any event on the placement (B2's student-pages). "What
followed" on the placement: **ran again** (a later visit with a new run, B2 `return_with_new_runs`), **revised** (a real
revision, C3's rule, of an answer to a question on or after the page, coded or not), **neither** (left).

| id | situation | rule (what the record or the code must show) | needs |
|---|---|---|---|
| S1 | ran, but no outcome seen | B2 type T3: at least one run started; none ended naturally, none was cut past its peak (L3, condition A), no run left open had been paused past its peak | record |
| S2 | runs that cannot reveal the page's claims | at least one run started on the page, and B1 (L3) produced on the page none of the revealable claims the page's own (same-page) questions carry | record + `reveal-flood.json` |
| S3 | several settings changed at once | at least two runs, B2 type T6: two or more distinct set-ups and no one-factor pair among the runs readable under L3 | record |
| S4 | no display consulted | at least one run, and no `SidePanelTabChanged`, `MapLayerChanged` or `TimeSliderChanged` on the page | record |
| S5 | answered without running | no run started on the page (B2 T1, T2), and a substantive coded answer saved to one of the page's own questions | record + an answer save (content not needed to detect) |
| S6 | several at once, then a single-cause answer | on a2p1 (22268) and a5p5 (22393): a consecutive pair of runs differing in two or more settings and no one-factor pair under L3, and the answer coded `single_cause_for_multi_factor` yes or (22268) `relation_form` one-factor | record + coded answer |
| S7 | an exposed claim never stated | D1 unit: L3 exposure for the claim before the save, and the answer does not assert (or hedge) it | record + coded answer |
| S8 | a claim stated with nothing behind it | D1 unit: the claim asserted, no exposure before the save, no observation reported | coded answer + record |
| S9 | contradicted by the student's own later run, never revised | the answer denies a carried claim, or shows a misconception whose own statement is revealable (for example MC-F-heavy-rain-always-floods, ST-F-005), and the student's first seen-enough run for that claim or statement came after the answer's last save | record + coded answer |
| S9b | the run came after the answer | the claim not addressed, and its first seen-enough run came after the answer's last save | record + coded answer |

The free-choice page a2p1 (the owner's target is open-ended inquiry; A1 ranks it among the two freest placements) gets its
own table: B2 type against the two fully coded answers there. From C3, the share of coded revisions that improved, by
what came before them. Commands: `node tools/flood-data/d2-stalls.mjs --report` (after `c3-revisions.mjs` and
`d1-interactions.mjs`).

## Ranked situations (by students covered, then how directly the record detects them)

| rank | situation | students covered | student-pages or units | detectable from | what followed | proposed scaffolding move | source and strength |
|---|---|---|---|---|---|---|---|
| 1 | S8 claim stated, nothing behind it | 289 of 308 (fully coded questions) | 1,693 units (fully); 466 (partly) | the record plus the claim read from the answer: needs an elicitation the engine can read (a statement card, a choice) | not measured per unit; revisions are rare (5.4% of answers) | elicit the evidence ("which run shows that?"); propose the run that would test it | coded (C1) + measured (B1) |
| 2 | S2 runs that cannot reveal the page's claims | 270 of 306 | 944 student-pages (of those with a run, on pages whose own questions carry a revealable claim) | record only | 74% left; 11% ran again; 18% revised | suggest the comparison the claim needs (name the second run) | measured |
| 3 | S4 no display consulted | 225 | 554 | record only (graph reading is invisible: the graph tab opens on load) | 79% left | point at the display that reads the claim | measured |
| 4 | S3 several settings changed at once | 209 | 409 (a5p2 alone 165, where the page prescribes two runs differing in rain and duration) | record only | 73% left | suggest a one-factor comparison; pose a rival ("the rain, or the storm length?") | measured |
| 5 | S1 ran, no outcome seen | 188 | 436 | record only | 81% left | at a cut or a long pause before the peak, ask what the run showed so far; point at the time slider | measured |
| 6 | S9b the seen-enough run came after the answer | 173 (fully coded) | 371 units | record plus answer save times | the answer was never saved again | after the run, show the student their earlier answer and ask whether the run agrees | measured + coded |
| 7 | S5 answered without running | 168 | 437 | record plus answer save | 91% left (none could run again by definition); answers correct 20% against 45% for the others (fully coded) | offer the run; ask what the answer rests on | measured; coded for the answer quality |
| 8 | S7 an exposed claim never stated | 87 (fully); 136 (partly) | 143 units, 31% of exposed units (fully) | record plus the claim read from the answer | not measured | pose the statement card at the seen-enough moment | coded + measured |
| 9 | S6 several at once, then a single-cause answer | 17 on a2p1 in the "several at once" pattern, fewer than 5 of them single-cause | rare | record plus coded field | none revised | pose a rival | coded |
| 10 | S9 contradicted by the student's own later run, never revised | 7 (fully coded); fewer than 5 (partly) | rare | record plus coded answer | never revised (by the rule) | show the answer beside the run; ask "does this run agree?" | coded + measured |

"Left" is the share of student-pages with neither a later run on the page nor a revision.

## Main findings

- **Most students hit several of these, and almost all leave without acting on it** (measured). Each record-only
  situation covers between 168 and 270 students, and after each one 73% to 91% of student-pages are followed by neither a
  new run on a later visit nor a revision.
- **A claim stated with nothing behind it is the most common situation of all** (coded): 289 of 308 students do it on the
  fully coded questions, on 1,693 of 4,774 claim units.
- **Runs that cannot reveal what the page asks are common on every placement where they can be measured** (measured:
  a1p7 190 of 244 students who ran; a4p5 197 of 220; a2p6 151 of 210), partly because the claims' seen-enough conditions
  ask for a comparison or a flooded outcome that a single heavy run cut early does not give.
- **Answering without running costs correctness** (coded, fully coded questions): answers on the page's own questions are
  correct 20% of the time after no run, against 45% otherwise, and report an observation 14% against 34%. A share of the
  "no run" answers still report an observation (from a picture, the prompt, or another page).
- **Contradiction by one's own later run is rare** (S9: 7 on fully coded questions): unaided students seldom deny a claim
  and then test it; the common case is S9b, where the test simply came after the answer (173 students).
- **On a2p1, the free-choice page** (coded, fully coded): 115 of 291 students varied one factor and watched both runs (T5);
  their answers assert ST-F-008 86% of the time and get 22269 right 94% of the time, against 78% and 56% for the 55 who did
  nothing on the page and 62% and 84% for the 65 who ran without seeing an outcome. Even among T5 students, only 7% report
  an observation in 22268 and 13% in 22269.
- **No simulation activity reliably precedes an improvement** (coded, from C3): 27% to 38% of coded revisions improved
  whatever came before; new runs 33% (43 revisions), a seen-enough run for a carried claim 29% (21). Among unaided students,
  runs do not by themselves move a written answer.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### Situations per placement (denominator: students with any event on the placement)

| situation | a1p7 | a2p1 | a2p6 | a3p4 | a4p5 | a4p7 | a5p2 | a5p4 | a5p5 | students, any placement (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 86 of 284 | 65 of 291 | 65 of 281 | 29 of 281 | 43 of 283 | 59 of 279 | 12 of 284 | 27 of 250 | 50 of 282 | 188 |
| S2 | 190 of 244 | 145 of 227 | 151 of 210 | 81 of 139 | 197 of 220 | 0 of 0 | 0 of 0 | 67 of 123 | 113 of 195 | 270 |
| S3 | 75 of 153 | 28 of 179 | 29 of 166 | 21 of 52 | 50 of 127 | 21 of 105 | 165 of 186 | 14 of 18 | 6 of 84 | 209 |
| S4 | 33 of 244 | 96 of 227 | 26 of 210 | 42 of 139 | 59 of 220 | 40 of 197 | 107 of 214 | 88 of 123 | 63 of 195 | 225 |
| S5 | 30 of 274 | 49 of 276 | 45 of 255 | 121 of 260 | 53 of 273 | 45 of 242 | 36 of 250 | 34 of 157 | 24 of 219 | 168 |

### What followed each situation (student-pages in the situation)

| situation | student-pages (n) | ran again on a later visit | revised an answer to a question on or after the page | neither (left) |
|---|---|---|---|---|
| S1 | 436 | 49 of 436 = 11.2% (9%–15%) | 45 of 436 = 10.3% (8%–14%) | 351 of 436 = 80.5% (77%–84%) |
| S2 | 944 | 106 of 944 = 11.2% (9%–13%) | 166 of 944 = 17.6% (15%–20%) | 698 of 944 = 73.9% (71%–77%) |
| S3 | 409 | 44 of 409 = 10.8% (8%–14%) | 78 of 409 = 19.1% (16%–23%) | 300 of 409 = 73.3% (69%–77%) |
| S4 | 554 | 45 of 554 = 8.1% (6%–11%) | 83 of 554 = 15.0% (12%–18%) | 436 of 554 = 78.7% (75%–82%) |
| S5 | 437 | 0 of 437 = 0.0% (0%–1%) | 40 of 437 = 9.2% (7%–12%) | 397 of 437 = 90.8% (88%–93%) |

### How the answers code, inside and outside the record-only situations (same-page questions, coded substantive finals)

| situation | coding | answers in the situation (n) | correct, in | correct, not in | reports an observation, in | reports an observation, not in | names the simulation, in | names the simulation, not in |
|---|---|---|---|---|---|---|---|---|
| S1 | fully | 290 | 128 of 290 = 44.1% (39%–50%) | 400 of 995 = 40.2% (37%–43%) | 88 of 290 = 30.3% (25%–36%) | 310 of 995 = 31.2% (28%–34%) | 22 of 290 = 7.6% (5%–11%) | 109 of 995 = 11.0% (9%–13%) |
| S1 | partly | 222 | 70 of 222 = 31.5% (26%–38%) | 544 of 1330 = 40.9% (38%–44%) | 109 of 222 = 49.1% (43%–56%) | 604 of 1330 = 45.4% (43%–48%) | 46 of 222 = 20.7% (16%–27%) | 251 of 1330 = 18.9% (17%–21%) |
| S2 | fully | 802 | 319 of 802 = 39.8% (36%–43%) | 166 of 272 = 61.0% (55%–67%) | 278 of 802 = 34.7% (31%–38%) | 91 of 272 = 33.5% (28%–39%) | 84 of 802 = 10.5% (9%–13%) | 31 of 272 = 11.4% (8%–16%) |
| S2 | partly | 512 | 153 of 512 = 29.9% (26%–34%) | 98 of 230 = 42.6% (36%–49%) | 319 of 512 = 62.3% (58%–66%) | 158 of 230 = 68.7% (62%–74%) | 124 of 512 = 24.2% (21%–28%) | 64 of 230 = 27.8% (22%–34%) |
| S3 | fully | 210 | 89 of 210 = 42.4% (36%–49%) | 283 of 545 = 51.9% (48%–56%) | 94 of 210 = 44.8% (38%–52%) | 177 of 545 = 32.5% (29%–37%) | 20 of 210 = 9.5% (6%–14%) | 65 of 545 = 11.9% (9%–15%) |
| S3 | partly | 261 | 145 of 261 = 55.6% (49%–61%) | 113 of 358 = 31.6% (27%–37%) | 112 of 261 = 42.9% (37%–49%) | 247 of 358 = 69.0% (64%–74%) | 36 of 261 = 13.8% (10%–19%) | 118 of 358 = 33.0% (28%–38%) |
| S4 | fully | 303 | 125 of 303 = 41.3% (36%–47%) | 360 of 771 = 46.7% (43%–50%) | 53 of 303 = 17.5% (14%–22%) | 316 of 771 = 41.0% (38%–44%) | 19 of 303 = 6.3% (4%–10%) | 96 of 771 = 12.5% (10%–15%) |
| S4 | partly | 304 | 140 of 304 = 46.1% (41%–52%) | 312 of 773 = 40.4% (37%–44%) | 128 of 304 = 42.1% (37%–48%) | 468 of 773 = 60.5% (57%–64%) | 42 of 304 = 13.8% (10%–18%) | 200 of 773 = 25.9% (23%–29%) |
| S5 | fully | 211 | 43 of 211 = 20.4% (15%–26%) | 485 of 1074 = 45.2% (42%–48%) | 29 of 211 = 13.7% (10%–19%) | 369 of 1074 = 34.4% (32%–37%) | 16 of 211 = 7.6% (5%–12%) | 115 of 1074 = 10.7% (9%–13%) |
| S5 | partly | 475 | 162 of 475 = 34.1% (30%–38%) | 452 of 1077 = 42.0% (39%–45%) | 117 of 475 = 24.6% (21%–29%) | 596 of 1077 = 55.3% (52%–58%) | 55 of 475 = 11.6% (9%–15%) | 242 of 1077 = 22.5% (20%–25%) |

### S6: several settings changed at once, then a single-cause answer

| placement | Q | coding | students with a coded answer and an event on the page (n) | changed several at once, no watched one-factor pair (n) | single-cause answer, among them | single-cause answer, others | of those single-cause, revised (n) |
|---|---|---|---|---|---|---|---|
| a2p1 | 22268 | fully | 267 | 17 | fewer than 5 of 17 | 28 of 250 = 11.2% (8%–16%) | 0 |
| a5p5 | 22393 | partly | 31 | fewer than 5 | n fewer than 5 | 11 of 28 = 39.3% (24%–58%) | 0 |

Single-cause = `single_cause_for_multi_factor` yes, or (22268 only) `relation_form` one-factor. "Changed several at once" = at least one consecutive pair of runs differing in two or more settings (`pairs_several`) and no one-factor pair among the runs readable under L3 (`onefactor_pairs_L3` = 0).

### S7 to S9: situations that need the coded answer (D1 units: student x question x revealable claim; coded finals with text)

| situation | coding | units (n) | units in the situation (n) | students (n) | note |
|---|---|---|---|---|---|
| S7 exposed (L3, before the save), claim not stated | fully | 4774 | 143 | 87 | 31% (27%–35%) of exposed units |
| S8 claim stated, no exposure before the save and no observation reported | fully | 4774 | 1693 | 289 | 310 with no page source for the claim |
| S9 answer denies a carried claim or shows a misconception whose statement is revealable; the student's own seen-enough run for it came only after the answer's last save (so never revised after it) | fully | all coded answers | 7 | 7 |  |
| S9b claim not addressed; a seen-enough run for it came only after the answer's last save | fully | 4774 | 371 | 173 |  |
| S7 exposed (L3, before the save), claim not stated | partly | 2284 | 323 | 136 | 62% (57%–66%) of exposed units |
| S8 claim stated, no exposure before the save and no observation reported | partly | 2284 | 466 | 217 | 14 with no page source for the claim |
| S9 answer denies a carried claim or shows a misconception whose statement is revealable; the student's own seen-enough run for it came only after the answer's last save (so never revised after it) | partly | all coded answers | 5 | fewer than 5 |  |
| S9b claim not addressed; a seen-enough run for it came only after the answer's last save | partly | 2284 | 75 | 61 |  |

### S7 and S8 per claim (fully coded questions only)

| claim | units (n) | S7 exposed, not stated (n) | S8 stated, nothing behind it (n) | S8 with no page source (n) |
|---|---|---|---|---|
| ST-F-001 | 1327 | 36 | 478 | 0 |
| ST-F-004 | 307 | 8 | 6 | 6 |
| ST-F-008 | 614 | 9 | 304 | 304 |
| ST-F-011 | 615 | 38 | 232 | 0 |
| ST-F-014 | 616 | 44 | 235 | 0 |
| ST-F-019 | 424 | fewer than 5 | 211 | 0 |
| ST-F-021 | 186 | 5 | fewer than 5 | 0 |
| ST-F-026 | 616 | 0 | 220 | 0 |
| ST-F-030 | 69 | fewer than 5 | fewer than 5 | 0 |

### a2p1, the free-choice page: interaction type against the two fully coded answers

| B2 type on a2p1 | students (n) | 22268 coded (n) | ST-F-008 asserted | relation: interaction | relation: one factor | reports an observation | 22269 coded (n) | 22269 correct | 22269 reports an observation |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 55 | 40 | 78% (62%–88%) | 0% (0%–9%) | — | — | 41 | 56% (41%–70%) | — |
| T2 | 9 | 7 | 42% or more | 0% (0%–35%) | — | 0% (0%–35%) | 7 | — | 0% (0%–35%) |
| T3 | 65 | 63 | 62% (50%–73%) | 19% (11%–30%) | 17% (10%–29%) | — | 64 | 84% (74%–91%) | 11% (5%–21%) |
| T5 | 115 | 112 | 86% (78%–91%) | 19% (13%–27%) | 10% (6%–17%) | 7% (4%–13%) | 114 | 94% (88%–97%) | 13% (8%–21%) |
| T6 | 28 | 27 | 63% (44%–78%) | — | — | — | 27 | 74% (55%–87%) | — |
| T7 | 0 | 0 | — | — | — | — | 0 | — | — |
| T8 | 19 | 18 | 77% or more | — | — | 0% (0%–18%) | 18 | 72% (49%–88%) | 0% (0%–18%) |

### From C3: which simulation activity precedes an improvement (coded revisions; fully coded questions, then partly)

| before the revision | coding | revisions (n) | improved | no code change | worsened |
|---|---|---|---|---|---|
| nothing recorded | fully | 62 | 17 of 62 = 27.4% (18%–40%) | 21 of 62 = 33.9% (23%–46%) | fewer than 5 of 62 |
| nothing recorded | partly | 26 | 11 of 26 = 42.3% (26%–61%) | 8 of 26 = 30.8% (17%–50%) | 0 of 26 = 0.0% (0%–13%) |
| another page or question | fully | 92 | 35 of 92 = 38.0% (29%–48%) | 27 of 92 = 29.3% (21%–39%) | 11 of 92 = 12.0% (7%–20%) |
| another page or question | partly | 23 | 6 of 23 = 26.1% (13%–46%) | 5 of 23 = 21.7% (10%–42%) | fewer than 5 of 23 |
| Lab-model visit | fully | fewer than 5 | n fewer than 5 | n fewer than 5 | n fewer than 5 |
| Lab-model visit | partly | 0 | — | — | — |
| Flood Explorer visit, no run | fully | 68 | 20 of 68 = 29.4% (20%–41%) | 24 of 68 = 35.3% (25%–47%) | 5 of 68 = 7.4% (3%–16%) |
| Flood Explorer visit, no run | partly | 39 | 11 of 39 = 28.2% (17%–44%) | 10 of 39 = 25.6% (15%–41%) | 0 of 39 = 0.0% (0%–9%) |
| new runs | fully | 43 | 14 of 43 = 32.6% (20%–47%) | 13 of 43 = 30.2% (19%–45%) | fewer than 5 of 43 |
| new runs | partly | 9 | fewer than 5 of 9 | fewer than 5 of 9 | fewer than 5 of 9 |
| new runs with a seen-enough run for a carried claim | fully | 21 | 6 of 21 = 28.6% (14%–50%) | 8 of 21 = 38.1% (21%–59%) | fewer than 5 of 21 |
| new runs with an attended signal | fully | 29 | 10 of 29 = 34.5% (20%–53%) | 8 of 29 = 27.6% (15%–46%) | fewer than 5 of 29 |
| any simulation event (new runs or a visit) | fully | 111 | 34 of 111 = 30.6% (23%–40%) | 37 of 111 = 33.3% (25%–43%) | 6 of 111 = 5.4% (3%–11%) |
| no simulation event | fully | 158 | 54 of 158 = 34.2% (27%–42%) | 49 of 158 = 31.0% (24%–39%) | 12 of 158 = 7.6% (4%–13%) |

### Revising at all

Student-question answers with text on the 36 coded questions: 9992. With at least one real revision (coded or not): 542 (5.4%). Students with at least one: 184 of 308.
<!-- END GENERATED TABLES -->

## Coverage and reliability

- Record-only situations (S1 to S5) are measured on every student with logs (306) and need no coding; their "how the
  answers code" rows keep fully and partly coded questions apart.
- S6 to S9 rest on codes: S6 on 22268 (fully coded, agreement measured on 20 pilot texts: `relation_form` 0.90,
  `single_cause_for_multi_factor` 0.64 under the prevalence rule) and 22393 (partly coded; no measured agreement); S7 to
  S9 on the D1 units (claims stances measured on six questions only; see D1).
- S2 has no denominator on a4p7 and a5p2, whose same-page questions carry no claim our readers can derive (ST-F-023,
  ST-F-013, ST-F-022, ST-F-033).

## Known weaknesses

- S2 depends on B1's seen-enough conditions; claims whose reveal needs a pair or a cross-page comparison are produced late
  or not at all, which inflates S2 on single-run pages.
- S3 on a5p2 and a5p4 is largely the page's own instruction (two runs that differ in rain and storm length), not a stall.
- S4 cannot see graph reading (the graph tab is open on load) or looking at the map (no event).
- S5 "ran again" is zero by definition (the type is over all visits).
- S9 uses the first seen-enough production only; a later contradicting run after an earlier one is not seen.
- "Revised" counts any real revision, coded or not, on any question on or after the page, so it overstates revision
  caused by the page.
- Students fall into several situations at once; the counts are not exclusive.

## What this means for the engine and the claim-testing paths (inferred)

- **The engine's triggers can detect the top record-only situations today**: S1 (`run-started` without `run-ended`, and
  the seen-enough moment the owner approved as a new fact and trigger), S2 (claim state per page against `reveal-flood.json`),
  S3 (`setting-changed` counts between `run-started`s, the facts' `floodDifferences`), S4 (no `tab-shown`,
  `map-layer-shown` or slider event between runs), S5 (an answer or thinking save with no run on the page). Each comes with
  a measured base rate here, which E2 can use to check that a rule would fire for neither almost nobody nor almost everybody
  (S2 and S8 are near-universal and need narrowing, for example to the student's own stated claim).
- **The situations that matter most need the claim to be read** (S7, S8, S9). The engine cannot code free text; it needs
  claims elicited in a readable form: a statement card's Agree or Disagree, a choice, or the system-view question. Where the
  claim is read, S8 calls for "which run shows that?" and S7 for posing the statement at the seen-enough moment.
- **Claim-testing paths, open-ended version.** On a2p1, one-factor variation is the path that goes with stating ST-F-008
  and answering correctly; the students who did not take it either did nothing (place them by offering a first run) or ran
  without seeing an outcome (place them by the cut: ask them to let it run past the rain). That is the template for the
  other pair claims (ST-F-011 water table, ST-F-014 map, the levee claims): detect where on the path the record puts the
  student (no run, run cut early, one set-up seen, several changed at once, one-factor pair seen), and respond with the move
  for that position.
- **Revisiting has to be built.** S9b and C3 together say unaided students do not return to an answer after the run that
  bears on it. The engine should hold the student's last statement of a claim and raise it at the next seen-enough moment
  for that claim.
