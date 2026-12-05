# C1, text sizing and preparation for model coding (no answer coded)

Plan 015, unit C1 (preparation) and groundwork for unit C3, run 2026-12-05 by the C0b/C1 agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Generated** by `tools/flood-data/c1-text-sizing.mjs`; do not edit by hand. Aggregates only: no student id, no class id, **no student text**; a count of 1 to 4 is written "fewer than 5"; a column whose header ends in " (n)" is a count column. All numbers are **measured** (string comparison, lengths and times; nothing here reads meaning). The revision rule of section 4 is **inferred** (a proposal with its thresholds), measured only in how many revisions it yields.

## Method

- **Questions:** the 38 open-response and image rubrics (21 tier 1, 11 tier 2, 6 optional). Image questions: the text typed with the drawing (`answer.text`); a version with no text field counts as empty.
- **Data:** `a.answers` and `a.history` for the cohort (`tools/flood-data/c1-answers.sql` via `c1-prepare.mjs`). Versions ordered by `created_at`; a final with no history row is its own single version. Final answers equal the last saved version's text in every case with history except fewer than 20 (measured 18 of 19,462 across the 66 coded questions, where the final equals an earlier version).
- **Two-class students:** per question, the learner run whose final was saved last; 43 student-question answers from their other run are set aside (as in C1-keyed-items.md).
- **Normalised text** (for matching only): trimmed, whitespace runs collapsed to one space, lower-cased. Coders receive the original text of one representative per distinct normalised text.
- **Consecutive versions** (each student-question's saved versions in time order): (a) identical: normalised texts equal; (b) extension: the earlier text is a strict prefix of the later; (c) small edit: otherwise, similarity at least 0.8 where similarity = 1 − Levenshtein distance / length of the longer text (so at most a fifth of the characters changed); (d) rewrite: the rest.
- **Simulation events between versions:** B0's converted records (`analysis/records/`, joined by student through `key.csv`): any `student-event` on any of the nine Flood Explorer placements with a time strictly between the two saves; and, separately, a **run-related** event (start, stop, end, restart, reload, a setting changed, a levee, the time slider, a side-panel tab, a map layer: everything except pointer movement and map clicks). **Another question saved between:** a save of any other question by the same student in B0's sidecar (a sign of leaving the answer and coming back).
- Development students (30 of the 308; `analysis/c0-dev/dev-students.csv`, unit C0b) are included in these sizes; they are flagged in the data-side tables so C1 can exclude them from the reliability sample.

## 1. Totals

| Measure | value |
|---|---|
| questions | 38 |
| student-question finals (n) | 11662 |
| saved versions, incl. finals with no history (n) | 31901 |
| consecutive version pairs (n) | 20239 |
| distinct normalised texts among finals (n) | 9711 |
| distinct normalised texts over all versions (n) | 24895 |
| distinct texts over finals plus episode ends (rule of section 4, gap 120 s) (n) | 10354 |
| characters, distinct finals | 1324607 |
| est. tokens, distinct finals (chars / 4) | 331152 |
| characters, distinct all versions | 2931751 |
| est. tokens, distinct all versions | 732938 |
| characters, distinct finals + episode ends | 1383884 |
| est. tokens, distinct finals + episode ends | 345971 |
| finals blank or whitespace-only (n) | 1571 |
| finals blank % | 13.5% |
| finals non-blank but under 15 characters (n) | 1003 |
| finals under 15 characters % | 8.6% |
| image finals with no text field at all (n) | 1479 |

Consecutive pairs by kind (denominator 20239): identical 2835 (14.0%), extension 11746 (58.0%), small edit 4220 (20.9%), rewrite 1438 (7.1%). Pairs where the later text is a strict prefix of the earlier (a deletion from the end), counted inside small edit or rewrite: 588.

Blank or whitespace-only finals by type: open response 87 of 9545 (0.9%); image questions 1484 of 2117 (70.1%), almost all of them a drawing with no text field (status image-text-absent, never coded).

Identical texts (C0b found general or pasted text in the development sample; measured here on string identity only, which says nothing about who wrote them): 37 distinct final texts of 50 characters or more are shared by two or more students (81 student-answers in all); 32 final texts of 50 characters or more appear, word for word after normalising, as one student's final answer to two or more of these questions (28 students). Identical texts are coded once (section 6), so these cost nothing extra.

Time between consecutive versions, all pairs: quartiles 5 s, 10 s, 23 s.

| gap | pairs (n) | % |
|---|---|---|
| 0 s to 5 s | 5032 | 24.9% |
| 5 s to 15 s | 7583 | 37.5% |
| 15 s to 30 s | 3748 | 18.5% |
| 30 s to 1 min | 1755 | 8.7% |
| 1 min to 2 min | 775 | 3.8% |
| 2 min to 5 min | 478 | 2.4% |
| 5 min to 15 min | 350 | 1.7% |
| 15 min to 1 h | 203 | 1.0% |
| 1 h to 1 d | 169 | 0.8% |
| 1 d to more | 146 | 0.7% |

Pairs with any simulation event between them: 1624 (8.0%); with a run-related event: 1010 (5.0%); with another question saved between: 1341 (6.6%).

## 2. Per question: answers and versions

| Q | page | type | students with a final (n) | versions (n) | distinct finals (n) | distinct all versions (n) | blank finals (n) | finals under 15 chars (n) | identical | extension | small edit | rewrite |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 22247 | a1p6 | open | 308 | 910 | 305 | 831 | 0 | 19 | 4.8% | 59.0% | 28.4% | 7.8% |
| 22250 | a1p7 | open | 308 | 911 | 299 | 812 | fewer than 5 | 23 | 3.5% | 65.0% | 22.7% | 8.8% |
| 22255 | a1p8 | open | 308 | 833 | 301 | 761 | fewer than 5 | 17 | 3.6% | 62.7% | 25.5% | 8.2% |
| 22256 | a1p8 | image | 300 | 633 | 94 | 96 | 202 | 17 | 74.2% | 25.5% | 0.0% | — |
| 22258 | a1p8 | open | 308 | 741 | 303 | 653 | fewer than 5 | 19 | 3.5% | 64.7% | 25.2% | 6.7% |
| 22260 | a1p8 | open | 308 | 837 | 301 | 745 | fewer than 5 | 21 | 3.8% | 66.5% | 23.8% | 5.9% |
| 22268 | a2p1 | open | 308 | 895 | 296 | 806 | fewer than 5 | 28 | 4.1% | 61.7% | 26.7% | 7.5% |
| 22269 | a2p1 | open | 308 | 579 | 236 | 439 | 0 | 74 | 4.1% | 61.6% | 21.0% | 13.3% |
| 22276 | a2p2 | open | 308 | 829 | 299 | 760 | 0 | 21 | 4.6% | 64.9% | 21.5% | 9.0% |
| 22293 | a2p5 | open | 308 | 750 | 300 | 661 | fewer than 5 | 19 | 5.9% | 66.5% | 19.0% | 8.6% |
| 22295 | a2p6 | open | 308 | 866 | 285 | 751 | 8 | 42 | 5.2% | 66.1% | 20.8% | 7.9% |
| 22301 | a2p6 | image | 303 | 717 | 128 | 142 | 170 | 12 | 67.4% | 29.2% | — | 2.7% |
| 22305 | a2p7 | open | 308 | 797 | 301 | 726 | 0 | 24 | 4.3% | 57.9% | 26.8% | 11.0% |
| 22320 | a3p3 | open | 308 | 938 | 298 | 848 | 0 | 23 | 2.1% | 64.9% | 24.6% | 8.4% |
| 22326 | a3p4 | open | 307 | 918 | 287 | 814 | 8 | 33 | 4.6% | 62.2% | 25.2% | 8.0% |
| 22327 | a3p4 | open | 308 | 965 | 292 | 874 | fewer than 5 | 29 | 3.2% | 65.6% | 22.1% | 9.1% |
| 22329 | a3p4 | open | 308 | 921 | 291 | 817 | 6 | 36 | 4.9% | 62.5% | 25.6% | 7.0% |
| 22332 | a3p5 | open | 307 | 1005 | 298 | 919 | fewer than 5 | 23 | 4.2% | 63.2% | 25.2% | 7.4% |
| 22348 | a4p3 | open | 308 | 893 | 299 | 815 | fewer than 5 | 22 | 3.1% | 61.9% | 26.8% | 8.2% |
| 22355 | a4p4 | open | 308 | 867 | 296 | 787 | fewer than 5 | 26 | 4.3% | 66.7% | 20.6% | 8.4% |
| 22357 | a4p5 | open | 308 | 898 | 300 | 821 | fewer than 5 | 27 | 2.9% | 60.7% | 25.6% | 10.8% |
| 22358 | a4p5 | open | 308 | 920 | 286 | 819 | 13 | 31 | 2.5% | 67.2% | 23.5% | 6.9% |
| 22360 | a4p5 | image | 302 | 708 | 112 | 116 | 185 | 13 | 70.2% | 28.8% | 0.0% | — |
| 22361 | a4p6 | open | 308 | 756 | 298 | 675 | 0 | 24 | 5.1% | 69.6% | 17.6% | 7.6% |
| 22362 | a4p6 | image | 304 | 674 | 63 | 65 | 235 | 21 | 80.8% | 18.9% | — | 0.0% |
| 22367 | a4p7 | open | 308 | 871 | 295 | 794 | fewer than 5 | 29 | 3.0% | 69.1% | 21.8% | 6.0% |
| 22368 | a4p7 | image | 302 | 734 | 113 | 122 | 185 | 22 | 70.8% | 27.3% | 1.2% | — |
| 22370 | a4p7 | open | 308 | 836 | 293 | 762 | 5 | 30 | 4.4% | 63.8% | 22.9% | 8.9% |
| 22376 | a5p2 | open | 308 | 820 | 295 | 738 | 0 | 29 | 4.9% | 62.9% | 23.6% | 8.6% |
| 22379 | a5p2 | open | 308 | 1006 | 301 | 919 | 0 | 26 | 5.6% | 61.7% | 24.6% | 8.0% |
| 22381 | a5p3 | image | 306 | 706 | 95 | 103 | 207 | 19 | 72.8% | 25.0% | — | 1.8% |
| 22384 | a5p4 | open | 308 | 930 | 296 | 862 | 0 | 26 | 3.4% | 65.9% | 23.3% | 7.4% |
| 22390 | a5p5 | open | 308 | 888 | 283 | 782 | 8 | 45 | 5.0% | 65.5% | 21.0% | 8.4% |
| 22392 | a5p5 | open | 308 | 660 | 287 | 581 | 8 | 40 | 4.0% | 60.8% | 28.4% | 6.8% |
| 22393 | a5p5 | open | 308 | 905 | 292 | 801 | 8 | 29 | 4.9% | 62.6% | 25.0% | 7.5% |
| 22394 | a5p5 | image | 300 | 713 | 0 | 0 | 300 | 0 | 100.0% | 0.0% | 0.0% | 0.0% |
| 22397 | a5p6 | open | 308 | 905 | 299 | 817 | fewer than 5 | 35 | 3.2% | 61.8% | 26.1% | 8.9% |
| 22403 | a5p7 | open | 307 | 1166 | 294 | 1061 | fewer than 5 | 29 | 4.9% | 61.5% | 27.1% | 6.5% |

The four kind columns are shares of the question's consecutive version pairs (its versions minus its students, roughly).

## 3. Per question: time gaps, simulation between versions, and real revisions

| Q | pairs (n) | gap q1 | gap median | gap q3 | any sim event between (n) | run-related event between (n) | other question saved between (n) | episodes (n) | real revisions (n) | students with one or more (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| 22247 | 602 | 5 s | 9 s | 18 s | 13 | 11 | 31 | 346 | 20 | 17 |
| 22250 | 603 | 5 s | 10 s | 24 s | 114 | 60 | 59 | 401 | 38 | 35 |
| 22255 | 525 | 5 s | 11 s | 21 s | 20 | 16 | 54 | 367 | 25 | 24 |
| 22256 | 333 | 6 s | 24 s | 55 s | fewer than 5 | fewer than 5 | 11 | 325 | fewer than 5 | fewer than 5 |
| 22258 | 433 | 5 s | 10 s | 20 s | 20 | 15 | 55 | 368 | 18 | 16 |
| 22260 | 529 | 5 s | 11 s | 24 s | 21 | 16 | 55 | 369 | 19 | 17 |
| 22268 | 587 | 5 s | 11 s | 23 s | 59 | 40 | 31 | 368 | 29 | 25 |
| 22269 | 271 | 5 s | 9 s | 22 s | 52 | 36 | 32 | 359 | 25 | 22 |
| 22276 | 521 | 4 s | 9 s | 18 s | 15 | 8 | 20 | 339 | 13 | 13 |
| 22293 | 442 | 5 s | 9 s | 20 s | 14 | 8 | 30 | 339 | 5 | 5 |
| 22295 | 558 | 5 s | 10 s | 23 s | 60 | 40 | 46 | 368 | 24 | 16 |
| 22301 | 414 | 5 s | 14 s | 39 s | 85 | 49 | 30 | 375 | 6 | 6 |
| 22305 | 489 | 5 s | 10 s | 22 s | 20 | 16 | 32 | 345 | 10 | 6 |
| 22320 | 630 | 5 s | 10 s | 19 s | 11 | 8 | 41 | 358 | 21 | 17 |
| 22326 | 611 | 5 s | 11 s | 22 s | 56 | 27 | 40 | 358 | 14 | 13 |
| 22327 | 657 | 5 s | 10 s | 21 s | 59 | 27 | 42 | 369 | 30 | 23 |
| 22329 | 613 | 5 s | 11 s | 22 s | 60 | 31 | 44 | 373 | 26 | 20 |
| 22332 | 698 | 5 s | 9 s | 19 s | 17 | 11 | 31 | 343 | 10 | 10 |
| 22348 | 585 | 6 s | 10 s | 20 s | 11 | 9 | 24 | 338 | 6 | 6 |
| 22355 | 559 | 5 s | 10 s | 18 s | 11 | 8 | 33 | 343 | 11 | 8 |
| 22357 | 590 | 5 s | 11 s | 22 s | 53 | 29 | 47 | 364 | 25 | 22 |
| 22358 | 612 | 4 s | 9 s | 19 s | 71 | 42 | 46 | 374 | 30 | 27 |
| 22360 | 406 | 5 s | 11 s | 40 s | 85 | 61 | 14 | 384 | fewer than 5 | fewer than 5 |
| 22361 | 448 | 5 s | 10 s | 21 s | 29 | 20 | 41 | 353 | 12 | 11 |
| 22362 | 370 | 7 s | 23 s | 49 s | 0 | 0 | 12 | 333 | fewer than 5 | fewer than 5 |
| 22367 | 563 | 5 s | 9 s | 18 s | 49 | 23 | 44 | 359 | 27 | 26 |
| 22368 | 432 | 4 s | 11 s | 45 s | 98 | 72 | 24 | 395 | 7 | 5 |
| 22370 | 528 | 5 s | 10 s | 22 s | 39 | 26 | 32 | 352 | 19 | 16 |
| 22376 | 512 | 5 s | 10 s | 22 s | 65 | 32 | 34 | 358 | 18 | 14 |
| 22379 | 698 | 6 s | 12 s | 23 s | 52 | 32 | 45 | 368 | 27 | 23 |
| 22381 | 400 | 9 s | 29 s | 1.1 min | 6 | 5 | 14 | 351 | fewer than 5 | fewer than 5 |
| 22384 | 622 | 6 s | 11 s | 22 s | 52 | 25 | 28 | 354 | 21 | 19 |
| 22390 | 580 | 5 s | 11 s | 21 s | 88 | 63 | 44 | 389 | 47 | 35 |
| 22392 | 352 | 5 s | 10 s | 25 s | 43 | 27 | 41 | 357 | 12 | 10 |
| 22393 | 597 | 5 s | 11 s | 22 s | 32 | 23 | 40 | 355 | 14 | 11 |
| 22394 | 413 | 4 s | 6 s | 17 s | 99 | 55 | 20 | 365 | 0 | 0 |
| 22397 | 597 | 6 s | 10 s | 20 s | 23 | 20 | 34 | 350 | 11 | 11 |
| 22403 | 859 | 5 s | 10 s | 19 s | 21 | 18 | 40 | 349 | 7 | 6 |

Overall: 634 real revisions under the proposed rule (gap 120 s), in 542 student-question answers of 11662.

## 4. Telling a revision from typing in progress (groundwork for C3; the rule is a proposal)

How consecutive versions change, by the time between them (all pairs; denominators in the first column). "Left the answer" = a run-related simulation event or a save of another question lies between the two saves.

| gap | pairs (n) | identical | extension | small edit | rewrite | left the answer (n) | left % |
|---|---|---|---|---|---|---|---|
| 0 s to 15 s | 12615 | 14.7% | 51.9% | 28.8% | 4.6% | 122 | 1.0% |
| 15 s to 30 s | 3748 | 9.3% | 68.7% | 9.4% | 12.6% | 137 | 3.7% |
| 30 s to 1 min | 1755 | 17.2% | 63.8% | 6.7% | 12.3% | 184 | 10.5% |
| 1 min to 2 min | 775 | 21.2% | 61.4% | 7.7% | 9.7% | 210 | 27.1% |
| 2 min to 5 min | 478 | 20.9% | 65.1% | 6.1% | 7.9% | 254 | 53.1% |
| 5 min to 15 min | 350 | 7.1% | 80.0% | 3.4% | 9.4% | 294 | 84.0% |
| 15 min to 1 h | 203 | 5.9% | 90.6% | 0.0% | 3.4% | 183 | 90.1% |
| 1 h to more | 315 | 7.6% | 81.6% | 5.7% | 5.1% | 293 | 93.0% |

**Proposed rule (inferred; thresholds stated).** Two consecutive saved versions of one answer belong to the same **episode** unless (1) at least 120 seconds separate them, or (2) a run-related simulation event on any Flood Explorer placement lies between them, or (3) the student saved an answer to another question between them. The last version of each episode is that episode's **settled answer**. A **real revision** is a change of normalised text between the settled answers of two consecutive episodes, both non-empty (a first fill after an empty save is not a revision). Everything inside an episode is treated as typing in progress and is not coded separately.

Why these thresholds (measured above): below 15 s about 1% of pairs, and from 15 to 30 s about 4%, have the student leaving the answer and most changes are extensions (typing that the autosave caught mid-sentence); from 2 minutes on, the share that left the answer rises steeply, and beyond 5 minutes most did. 120 s is where a pause is long enough that the student has usually stopped typing; the events catch the shorter returns after a run or another question.

Under the rule: 634 real revisions in 542 of 11662 student-question answers (4.6%); 13661 episodes in all. Per question in section 3.

Known error cases of the rule (measured where possible):

- **Rewrites inside an episode** (missed revisions): 1268 of 18240 within-episode pairs (7.0%) change most of the text (similarity under 0.8) without a pause or event between; what they are (retyping, pasting, deleting) is not measured here. The rule keeps only the episode's last version, so an intermediate text is never coded. Small edits can also flip meaning (in the development sample, fewer than 5 cases where one word, the name of a gauge or place, changed); those are coded correctly only if they survive to the episode's end.
- **Long pauses inside one sentence** (false revisions): 322 pairs become boundaries on the pause alone (no event, no other save); 206 of them are extensions of a text that did not end a sentence, the pattern of a student who stopped mid-thought and resumed. These are counted as real revisions only when the settled texts differ, so each would add one extra coded version, not a wrong code.
- **Clocks:** pauses are measured on the server's save times; events on the client clock (A0: 96.9% of events within 5 s of the server). An event within seconds of a save can fall on the wrong side.
- **Not used:** `focus in` / `focus out` log events (plan C3 names them) carry no question id (ORIENTATION section 6) and were not joined here; C3 may add them through `interactive_id` to tighten the rule.

Sensitivity of the real-revision count to the pause threshold (events and other saves always count):

| pause threshold G | real revisions (n) | answers with one or more (n) |
|---|---|---|
| 30 s | 2074 | 1540 |
| 60 s | 931 | 765 |
| 120 s | 634 | 542 |
| 300 s | 511 | 443 |
| 600 s | 489 | 427 |

Sensitivity of the boundary count to the gap threshold (boundaries = pairs with a gap at least G, or a run-related event, or another question saved between; denominator 20239 pairs):

| G | boundaries (n) | % of pairs |
|---|---|---|
| 30 s | 4135 | 20.4% |
| 60 s | 2564 | 12.7% |
| 120 s | 1999 | 9.9% |
| 300 s | 1775 | 8.8% |
| 600 s | 1733 | 8.6% |

## 5. Coding cost options for C1

Each option codes distinct normalised texts (identical texts once), first pass on all of them, second independent pass on a random 15% for agreement (plan C1). Token estimates are characters / 4. **Answer-text tokens** count only the answers; **with overheads** adds, per call, SCHEME.md (6580 tokens), the question's rubric JSON (its size / 4, 2,000 to 5,000 tokens) and 1000 tokens of instructions, with 20 answers per call, and 150 output tokens per coded answer (one compact coding record). These are assumptions for planning, stated so they can be changed; no model has been called and nothing has been spent. The per-call overhead (scheme, rubric, instructions) is the same for every call on one question, so it dominates the input and is the part a prompt cache would serve; the answer text itself is under a tenth of the input in every option.

| Option | texts, pass 1 (n) | answer tokens, pass 1 | calls, pass 1 (n) | input tokens with overheads, pass 1 | output tokens, pass 1 | texts, pass 2 on 15% (n) | input tokens with overheads, pass 2 | output tokens, pass 2 | total input | total output |
|---|---|---|---|---|---|---|---|---|---|---|
| A. Finals only | 9711 | 331157 | 501 | 5147620 | 1456650 | 1457 | 772143 | 218550 | 5919763 | 1675200 |
| B. Finals plus the settled answer of every episode (section 4 rule) | 10354 | 345978 | 533 | 5473709 | 1553100 | 1553 | 821057 | 232950 | 6294766 | 1786050 |
| C. Every saved version | 24895 | 732943 | 1264 | 12928731 | 3734250 | 3734 | 1939309 | 560100 | 14868040 | 4294350 |

Development students: 931 distinct final texts belong only to development students; they are coded in pass 1 like the rest but are never drawn into the 15% reliability sample (C0b).

- **A, finals only.** Enough for C1's distributions, C2's response types and D1. C3 gets no codes for revisions: only their timing and string kind (section 4), so "what changed in the student's thinking between versions" cannot be answered.
- **B, finals plus settled episode answers.** About 6.6% more texts than A. Every real revision (section 4) gets both sides coded, which is what C3 needs (the change in codes across a revision, by what happened between). Typing states are not coded.
- **C, every saved version.** About 2.6 times A. Most of the extra texts are half-typed states (section 1: 58% of consecutive pairs are extensions, most within seconds); coding them costs the most and adds noise (a half sentence coded as a claim stated or not).

**Recommendation: B.** It costs little more than A and is the only option that lets C3 measure revisions as the plan asks. If C3's rule is later tightened with focus events, the extra settled texts can be coded then (the coding table keeps every distinct text). Questions whose development answers had no text at all (22394: every development answer was a drawing without text) can be dropped from model coding with no loss.

## 6. Where the tables are (data side only)

- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/versions.jsonl`: one line per saved version and per final (student, run, question, index, time, text, length, development flag).
- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/coding-table.jsonl`: one line per distinct normalised text per question: an opaque text id, one original text, its normalised length, how many versions, finals and episode ends share it, how many students, how many of them development students. Identical texts are coded once; codes are joined back through the normalised text.
- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/episodes.jsonl`: each student-question's episodes under the rule of section 4 and its count of real revisions.

## 7. Known weaknesses

- Normalisation does not merge texts that differ by punctuation or spelling; the distinct counts are an upper bound on what a coder must read. A looser key (punctuation stripped) would merge more, at the risk of merging answers that differ in meaning by a negation sign or a number.
- Token estimates are characters / 4 for the answer text only; the rubric, instructions and the coder's output are added in section 5 as separate, stated assumptions.
- Simulation events come from B0's records, which hold only the nine Flood Explorer placements; a visit to a Lab water model page, a video or another page between saves is seen only through "another question saved between".
- The client clock (record `at`) and the server's `created_at` (history) are compared directly; A0 found 96.9% of events within 5 s of the server, so a boundary decided by an event within seconds of a save can be wrong.
