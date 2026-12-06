# C2: response types from the coded answers (aggregates only)

Plan 015, unit C2 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`), run 2026-12-05 on the part
of the answer coding that exists ("Coding held part-way"). Written by the C2/C3/D1/D2/B4b agent (Claude Opus 5.5) in
worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. Aggregates only: no student id, no class id, no
student text; a count of 1 to 4 is written "fewer than 5"; "withheld" marks a second cell held back so that a "fewer
than 5" cell cannot be recovered from its row total; a column whose header ends in " (n)" is a count column. Tags:
**measured** (a count from the data), **coded** (rests on the C1 codes; reliability below), **inferred** (our reasoning).
No answer text was read for this unit: it works from the merged code table only.

## Method

- **Input.** `analysis/codes/merged/answer-codes.jsonl`, refreshed by `node tools/flood-data/c1-merge.mjs` at the start
  of this unit. Its coverage line: 24,658 answer-versions; 14,372 coded, 1,135 blank and 2,662 drawings without text set
  automatically, 6,489 without a code yet; 43 adjudicated values applied. One final answer per student and question (two-class
  students: the learner run whose final was saved last, as in `C1-text-sizing.md`).
- **Unit.** A student's **final** answer. Rates are over coded finals **with text** (an empty final, or a drawing with no
  text, is coded automatically; on a partly coded question those empties are complete while texts are a random sample, so
  pooling them would bias every share). Code distributions use the substantive answers among them.
- **Response type** (rule, first that matches; every field is a C1 code; `support` is the derived value of SCHEME section 7):

| type | name | rule |
|---|---|---|
| RT0 | no answer | status blank, dont-know, copied-prompt or joke-or-refusal, or correctness off-topic-or-blank |
| RT1 | cannot place | refers-elsewhere, unread non-English, or correctness cannot-tell |
| RT2 | named misconception | at least one misconception from the rubric's list (any correctness) |
| RT3 | incorrect, no named misconception | correctness incorrect |
| RT4 | correct, with reported evidence | correct, and support cites-comparison, cites-own-run or cites-given-material |
| RT5 | correct, mechanism only | correct, support mechanism-only |
| RT6 | correct, bare assertion | correct, support assertion-only |
| RT7 | partly correct, with reported evidence | partially-correct, support at evidence level 1 or more |
| RT8 | partly correct, no reported evidence | partially-correct, support mechanism-only or assertion-only |

  In words: RT4 is an answer that is right and says what the student saw (in a run, a picture or a comparison); RT5 is
  right and says how the water behaves, without pointing at anything seen; RT6 is right and only asserts; RT2 is any
  answer showing a named wrong idea. Each type is crossed with the claim stance of the answer (asserts at least one of the
  question's candidate claims; hedges only; denies; none addressed).
- **Per-student profile** over the 17 fully coded questions only (partly coded questions would make a student's profile
  depend on which of their texts fell in the sample).
- **Monitored counts (owner's ruling M2):** `m2_justification_basis` on 22327 and `risk_basis` on its analogues 22295,
  22357, 22384, with the count coded `MC-R-risk-is-people-only` (ST-F-016's rival idea).
- Commands: `node tools/flood-data/c2-types.mjs --report` (writes `analysis/c2-out/` and the generated part of this file).

## Main findings

- **The commonest correct answer rests on nothing reported** (coded). Over the 17 fully coded questions (4,411 answers
  with text): correct with reported evidence 586 (13%), correct with a mechanism only 794 (18%), correct and bare 888
  (20%), partly correct without reported evidence 849 (19%), a named misconception 244 (6%), no answer 442 (10%).
  Correct answers that say what the student saw are the smallest of the three correct types on 8 of the 17 questions
  (mostly questions asked away from a run: 22247, 22258, 22276, 22293, 22320, 22355), and the largest on the questions
  asked beside a run or a snapshot (22250, 22255, 22260, 22301).
- **Students do report observations, but rarely name the simulation as where they saw them, and almost never compare**
  (coded). Of 299 students with a substantive coded answer on the fully coded questions, 86% report an observation in at
  least one answer, 54% in three or more; 39% ever name the simulation (or a display of it) as the source; 14% ever set two
  conditions side by side; 91% ever state a mechanism.
- **Population-only risk justification is concentrated on one question** (coded, the owner's monitored count). On 22357
  (a4p5, fully coded) 61% (55% to 67%) of substantive answers justify risk by who lives there alone and are coded
  `MC-R-risk-is-people-only`, against 8% to 10% on 22295, 22327 and 22384 (partly coded samples). 22357 is the question
  that drives the activity-4 share of RT2. The opposite rival, risk judged by flood size alone
  (`MC-R-risk-is-flood-size-only`, ST-F-012), is shown by 42% (36% to 48%) of the 22295 sample (a2p6, partly coded).
- **The new claims are stated where the module asks for them** (coded): ST-F-034 (saturation) in 52% of 22293 answers,
  ST-F-035 (runoff) in 62% of 22320, ST-F-037 (recurrence as likelihood) in 81% of 22305, ST-F-036 (the levee raises the
  bank) in 39% of 22355 (all fully coded); ST-F-033 (beyond the flooded places) in 78% of 22376 and 51% of 22326 (partly
  coded samples). The provisional C8 (reading a gauge) is asserted in about a fifth of 22295 and 22301 answers; C6 and C9
  rest on small partly coded samples.
- **Correctness is moderately consistent within a student** (coded): the share correct on activity 1 against activity 2
  correlates at 0.40 (269 students with three or more scored answers in each); one student in six differs by half or more.

## Tables (generated)

<!-- BEGIN GENERATED TABLES -->

### Coverage, per question (final answers)

| Q | page | type | coding | students answered (n) | with text (n) | with text and coded (n) | share coded |
|---|---|---|---|---|---|---|---|
| 22247 | a1p6 | open | fully | 308 | 308 | 308 | 100% |
| 22250 | a1p7 | open | fully | 308 | 307 | 307 | 100% |
| 22255 | a1p8 | open | fully | 308 | 307 | 307 | 100% |
| 22256 | a1p8 | image | fully | 300 | 98 | 98 | 100% |
| 22258 | a1p8 | open | fully | 308 | 307 | 307 | 100% |
| 22260 | a1p8 | open | fully | 308 | 307 | 307 | 100% |
| 22268 | a2p1 | open | fully | 308 | 306 | 306 | 100% |
| 22269 | a2p1 | open | fully | 308 | 308 | 308 | 100% |
| 22276 | a2p2 | open | fully | 308 | 308 | 308 | 100% |
| 22293 | a2p5 | open | fully | 308 | 307 | 307 | 100% |
| 22295 | a2p6 | open | partly | 308 | 300 | 267 | 89% |
| 22301 | a2p6 | image | fully | 303 | 133 | 133 | 100% |
| 22305 | a2p7 | open | fully | 308 | 308 | 308 | 100% |
| 22320 | a3p3 | open | fully | 308 | 308 | 308 | 100% |
| 22326 | a3p4 | open | partly | 307 | 299 | 186 | 62% |
| 22327 | a3p4 | open | partly | 308 | 305 | 242 | 79% |
| 22329 | a3p4 | open | partly | 308 | 302 | 171 | 57% |
| 22332 | a3p5 | open | partly | 307 | 306 | 193 | 63% |
| 22348 | a4p3 | open | partly | 308 | 306 | 190 | 62% |
| 22355 | a4p4 | open | fully | 308 | 307 | 307 | 100% |
| 22357 | a4p5 | open | fully | 308 | 306 | 306 | 100% |
| 22358 | a4p5 | open | partly | 308 | 295 | 224 | 76% |
| 22360 | a4p5 | image | fully | 302 | 117 | 117 | 100% |
| 22361 | a4p6 | open | partly | 308 | 308 | 269 | 87% |
| 22362 | a4p6 | image | fully | 304 | 69 | 69 | 100% |
| 22367 | a4p7 | open | partly | 308 | 306 | 137 | 45% |
| 22368 | a4p7 | image | partly | 302 | 117 | 30 | 26% |
| 22370 | a4p7 | open | partly | 308 | 303 | 99 | 33% |
| 22376 | a5p2 | open | partly | 308 | 308 | 111 | 36% |
| 22379 | a5p2 | open | partly | 308 | 308 | 131 | 43% |
| 22384 | a5p4 | open | partly | 308 | 308 | 101 | 33% |
| 22390 | a5p5 | open | partly | 308 | 300 | 65 | 22% |
| 22392 | a5p5 | open | partly | 308 | 300 | 37 | 12% |
| 22393 | a5p5 | open | partly | 308 | 300 | 37 | 12% |
| 22397 | a5p6 | open | partly | 308 | 307 | 40 | 13% |
| 22403 | a5p7 | open | partly | 307 | 303 | 14 | 5% |

### Response types per question (denominator: coded final answers WITH text; empty answers and drawings without text are counted in the coverage table, not here)

| Q | coding | coded with text (n) | RT0 no answer (n) | RT1 cannot place (n) | RT2 named misconception (n) | RT3 incorrect, no named misconception (n) | RT4 correct, with reported evidence (n) | RT5 correct, mechanism only (n) | RT6 correct, bare assertion (n) | RT7 partly correct, with reported evidence (n) | RT8 partly correct, no reported evidence (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 22247 | fully | 308 | 26 (8%) | withheld | 0 | 23 (7%) | fewer than 5 | 117 (38%) | 113 (37%) | 0 | 18 (6%) |
| 22250 | fully | 307 | 33 (11%) | 13 (4%) | 0 | 67 (22%) | 95 (31%) | 19 (6%) | 45 (15%) | 19 (6%) | 16 (5%) |
| 22255 | fully | 307 | 20 (7%) | 19 (6%) | 0 | 24 (8%) | 109 (36%) | 38 (12%) | 43 (14%) | 10 (3%) | 44 (14%) |
| 22256 | fully | 98 | 19 (19%) | withheld | 0 | 8 (8%) | 30 (31%) | fewer than 5 | 17 (17%) | 9 (9%) | 7 (7%) |
| 22258 | fully | 307 | 30 (10%) | 12 (4%) | fewer than 5 | withheld | 10 (3%) | 52 (17%) | 137 (45%) | 13 (4%) | 47 (15%) |
| 22260 | fully | 307 | 32 (10%) | fewer than 5 | 0 | withheld | 100 (33%) | 7 (2%) | 40 (13%) | 27 (9%) | 92 (30%) |
| 22268 | fully | 306 | 34 (11%) | 26 (8%) | 15 (5%) | 9 (3%) | 7 (2%) | fewer than 5 | 26 (8%) | withheld | 180 (59%) |
| 22269 | fully | 308 | 39 (13%) | 26 (8%) | fewer than 5 | 7 (2%) | 23 (7%) | 30 (10%) | 177 (57%) | fewer than 5 | fewer than 5 |
| 22276 | fully | 308 | 20 (6%) | fewer than 5 | fewer than 5 | fewer than 5 | 14 (5%) | 40 (13%) | 92 (30%) | 13 (4%) | 122 (40%) |
| 22293 | fully | 307 | 23 (7%) | withheld | 0 | 21 (7%) | fewer than 5 | 99 (32%) | 15 (5%) | 0 | 133 (43%) |
| 22295 | partly | 267 | 46 (17%) | 14 (5%) | 117 (44%) | 33 (12%) | 32 (12%) | 0 | 11 (4%) | 7 (3%) | 7 (3%) |
| 22301 | fully | 133 | 22 (17%) | 5 (4%) | 0 | fewer than 5 | 66 (50%) | 0 | fewer than 5 | 26 (20%) | 9 (7%) |
| 22305 | fully | 308 | 25 (8%) | withheld | 13 (4%) | fewer than 5 | 88 (29%) | 10 (3%) | 95 (31%) | 5 (2%) | 66 (21%) |
| 22320 | fully | 308 | 25 (8%) | withheld | 0 | 14 (5%) | fewer than 5 | 170 (55%) | 38 (12%) | 0 | 52 (17%) |
| 22326 | partly | 186 | 29 (16%) | 13 (7%) | fewer than 5 | 6 (3%) | 70 (38%) | 10 (5%) | fewer than 5 | 33 (18%) | 21 (11%) |
| 22327 | partly | 242 | 23 (10%) | 10 (4%) | 21 (9%) | 33 (14%) | 14 (6%) | 32 (13%) | 29 (12%) | 25 (10%) | 55 (23%) |
| 22329 | partly | 171 | 22 (13%) | 7 (4%) | 0 | 13 (8%) | 64 (37%) | 0 | 0 | 11 (6%) | 54 (32%) |
| 22332 | partly | 193 | 21 (11%) | withheld | 0 | 15 (8%) | 0 | 90 (47%) | 0 | fewer than 5 | 55 (28%) |
| 22348 | partly | 190 | 9 (5%) | 8 (4%) | fewer than 5 | fewer than 5 | 0 | 105 (55%) | 7 (4%) | 0 | 56 (29%) |
| 22355 | fully | 307 | 27 (9%) | 7 (2%) | 0 | 17 (6%) | 0 | 196 (64%) | 21 (7%) | 0 | 39 (13%) |
| 22357 | fully | 306 | 30 (10%) | 5 (2%) | 212 (69%) | 13 (4%) | 22 (7%) | fewer than 5 | 22 (7%) | fewer than 5 | 0 |
| 22358 | partly | 224 | 40 (18%) | 12 (5%) | fewer than 5 | 11 (5%) | 55 (25%) | fewer than 5 | 0 | 75 (33%) | 24 (11%) |
| 22360 | fully | 117 | 18 (15%) | withheld | 0 | 36 (31%) | 12 (10%) | 0 | 0 | 43 (37%) | fewer than 5 |
| 22361 | partly | 269 | 24 (9%) | 15 (6%) | fewer than 5 | 13 (5%) | 43 (16%) | 77 (29%) | fewer than 5 | 22 (8%) | 69 (26%) |
| 22362 | fully | 69 | 19 (28%) | 11 (16%) | 0 | fewer than 5 | fewer than 5 | 9 (13%) | 6 (9%) | 0 | 18 (26%) |
| 22367 | partly | 137 | 15 (11%) | 19 (14%) | 9 (7%) | 8 (6%) | 10 (7%) | 20 (15%) | 8 (6%) | 14 (10%) | 34 (25%) |
| 22368 | partly | 30 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 8 (27%) | 0 | 0 | 12 (40%) | fewer than 5 |
| 22370 | partly | 99 | 7 (7%) | 7 (7%) | fewer than 5 | fewer than 5 | 38 (38%) | 0 | 0 | 5 (5%) | 37 (37%) |
| 22376 | partly | 111 | 9 (8%) | fewer than 5 | fewer than 5 | fewer than 5 | 13 (12%) | 29 (26%) | 39 (35%) | 0 | 16 (14%) |
| 22379 | partly | 131 | 11 (8%) | 6 (5%) | 21 (16%) | 8 (6%) | fewer than 5 | 16 (12%) | 62 (47%) | 0 | fewer than 5 |
| 22384 | partly | 101 | 15 (15%) | fewer than 5 | 7 (7%) | 10 (10%) | withheld | 16 (16%) | 6 (6%) | 14 (14%) | 24 (24%) |
| 22390 | partly | 65 | 5 (8%) | 5 (8%) | 0 | 0 | 20 (31%) | 0 | 0 | 20 (31%) | 15 (23%) |
| 22392 | partly | 37 | fewer than 5 | fewer than 5 | 0 | 5 (14%) | 10 (27%) | 7 (19%) | fewer than 5 | 6 (16%) | fewer than 5 |
| 22393 | partly | 37 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 10 (27%) | fewer than 5 | fewer than 5 | 16 (43%) |
| 22397 | partly | 40 | 6 (15%) | 0 | 0 | fewer than 5 | 0 | 12 (30%) | fewer than 5 | 0 | 20 (50%) |
| 22403 | partly | 14 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 0 | 0 | 0 | 0 | 8 (57%) |

### Response types per activity (answers, not students; fully coded and partly coded questions in separate rows)

| activity | coding | questions | answers (n) | RT0 | RT1 | RT2 | RT3 | RT4 | RT5 | RT6 | RT7 | RT8 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | fully | 22247, 22250, 22255, 22256, 22258, 22260 | 1634 | 10% | 4% | fewer than 5 | 8% | 21% | 14% | 24% | 5% | 14% |
| 2 | fully | 22268, 22269, 22276, 22293, 22301, 22305 | 1670 | 10% | 5% | 2% | 3% | 12% | 11% | 24% | 3% | 31% |
| 2 | partly | 22295 | 267 | 17% | 5% | 44% | 12% | 12% | 0 | 4% | 3% | 3% |
| 3 | fully | 22320 | 308 | 8% | 2% | 0 | 5% | fewer than 5 | 55% | 12% | 0 | 17% |
| 3 | partly | 22326, 22327, 22329, 22332 | 792 | 12% | 5% | 3% | 8% | 19% | 17% | 4% | 9% | 23% |
| 4 | fully | 22355, 22357, 22360, 22362 | 799 | 12% | 4% | 27% | 9% | 5% | 26% | 6% | 6% | 8% |
| 4 | partly | 22348, 22358, 22361, 22367, 22368, 22370 | 949 | 10% | 7% | 2% | 4% | 16% | 22% | 2% | 13% | 24% |
| 5 | partly | 22376, 22379, 22384, 22390, 22392, 22393, 22397, 22403 | 536 | 10% | 4% | 6% | 6% | 10% | 17% | 21% | 8% | 19% |

### Claim stance against response type (fully coded questions only; answers with text)

| type | asserts (n) | hedged only (n) | denies (n) | asserts and denies (n) | none addressed (n) |
|---|---|---|---|---|---|
| RT0 no answer | 0 | 0 | 0 | 0 | 442 |
| RT1 cannot place | 6 | fewer than 5 | 0 | 0 | 166 |
| RT2 named misconception | 128 | fewer than 5 | 20 | 0 | 94 |
| RT3 incorrect, no named misconception | fewer than 5 | fewer than 5 | 34 | fewer than 5 | 216 |
| RT4 correct, with reported evidence | 521 | fewer than 5 | 0 | fewer than 5 | 61 |
| RT5 correct, mechanism only | 774 | 13 | 0 | 0 | 7 |
| RT6 correct, bare assertion | 804 | 25 | 0 | 0 | 59 |
| RT7 partly correct, with reported evidence | 77 | fewer than 5 | 0 | 0 | 92 |
| RT8 partly correct, no reported evidence | 496 | 19 | fewer than 5 | 0 | 332 |

### Code distributions per question (coded final answers with text that are substantive; rates with 95% Wilson intervals)

| Q | coding | substantive (n) | correct | partly | incorrect | reports observation | names the simulation | compares conditions | states a mechanism | named misconception |
|---|---|---|---|---|---|---|---|---|---|---|
| 22247 | fully | 290 | 80% (75%–84%) | 6% (4%–10%) | 8% (5%–12%) | — | 0% (0%–1%) | 0% (0%–1%) | 47% (41%–52%) | 0% (0%–1%) |
| 22250 | fully | 283 | 56% (50%–62%) | 12% (9%–17%) | 24% (19%–29%) | 54% (49%–60%) | 2% (1%–5%) | 0% (0%–1%) | 43% (37%–49%) | 0% (0%–1%) |
| 22255 | fully | 290 | 66% (60%–71%) | 19% (15%–24%) | 8% (6%–12%) | 44% (38%–50%) | — | 0% (0%–1%) | 40% (35%–46%) | 0% (0%–1%) |
| 22256 | fully | 82 | 60% (49%–70%) | 20% (12%–29%) | 10% (5%–18%) | 54% (43%–64%) | 7% (3%–15%) | 6% (3%–13%) | 17% (10%–27%) | 0% (0%–4%) |
| 22258 | fully | 289 | 69% (63%–74%) | 21% (16%–26%) | 2% (1%–4%) | 9% (6%–12%) | — | — | 24% (20%–29%) | — |
| 22260 | fully | 285 | 52% (46%–57%) | 42% (36%–48%) | 2% (1%–5%) | 45% (39%–50%) | 2% (1%–5%) | 8% (5%–12%) | 17% (13%–22%) | 0% (0%–1%) |
| 22268 | fully | 281 | 13% (10%–18%) | 66% (60%–71%) | 8% (6%–12%) | 5% (3%–9%) | 4% (2%–6%) | 2% (1%–5%) | 28% (23%–34%) | 5% (3%–9%) |
| 22269 | fully | 285 | 81% (76%–85%) | — | 3% (2%–6%) | 9% (6%–13%) | 2% (1%–5%) | 2% (1%–5%) | 12% (9%–17%) | — |
| 22276 | fully | 293 | 50% (44%–56%) | 46% (40%–52%) | — | 10% (7%–13%) | 0% (0%–1%) | 0% (0%–1%) | 25% (20%–30%) | — |
| 22293 | fully | 289 | 40% (35%–46%) | 46% (40%–52%) | 7% (5%–11%) | — | — | 0% (0%–1%) | 49% (44%–55%) | 0% (0%–1%) |
| 22295 | partly | 232 | 19% (14%–24%) | 23% (18%–29%) | 47% (41%–54%) | 63% (57%–69%) | 47% (41%–54%) | 0% (0%–2%) | 9% (6%–13%) | 50% (44%–57%) |
| 22301 | fully | 116 | 58% (49%–66%) | 30% (23%–39%) | — | 82% (74%–88%) | 61% (52%–70%) | 0% (0%–3%) | — | 0% (0%–3%) |
| 22305 | fully | 285 | 68% (62%–73%) | 25% (20%–30%) | 5% (3%–8%) | 33% (28%–39%) | — | 0% (0%–1%) | 6% (3%–9%) | 5% (3%–8%) |
| 22320 | fully | 286 | 73% (68%–78%) | 18% (14%–23%) | 5% (3%–8%) | — | — | — | 63% (57%–68%) | 0% (0%–1%) |
| 22326 | partly | 168 | 49% (41%–56%) | 33% (26%–40%) | 4% (2%–8%) | 64% (56%–71%) | 3% (1%–7%) | 0% (0%–2%) | 63% (55%–69%) | — |
| 22327 | partly | 222 | 34% (28%–40%) | 43% (37%–50%) | 17% (13%–23%) | 22% (17%–27%) | 5% (3%–9%) | 16% (12%–21%) | 39% (33%–46%) | 9% (6%–14%) |
| 22329 | partly | 156 | 41% (34%–49%) | 42% (34%–50%) | 8% (5%–14%) | 51% (44%–59%) | 42% (34%–50%) | 26% (20%–34%) | 15% (11%–22%) | 0% (0%–2%) |
| 22332 | partly | 174 | 52% (44%–59%) | 32% (26%–39%) | 9% (5%–14%) | — | 0% (0%–2%) | 0% (0%–2%) | 77% (70%–83%) | 0% (0%–2%) |
| 22348 | partly | 182 | 62% (54%–68%) | 31% (25%–38%) | 3% (1%–6%) | 0% (0%–2%) | 0% (0%–2%) | 0% (0%–2%) | 79% (73%–84%) | — |
| 22355 | fully | 284 | 76% (71%–81%) | 14% (10%–18%) | 6% (4%–9%) | 0% (0%–1%) | 0% (0%–1%) | 0% (0%–1%) | 70% (65%–75%) | 0% (0%–1%) |
| 22357 | fully | 282 | 16% (12%–21%) | 76% (70%–80%) | 5% (3%–8%) | 17% (13%–22%) | 5% (3%–8%) | 0% (0%–1%) | 2% (1%–5%) | 75% (70%–80%) |
| 22358 | partly | 202 | 29% (23%–35%) | 49% (42%–56%) | 7% (5%–12%) | 70% (63%–76%) | 11% (7%–16%) | 3% (1%–6%) | 41% (35%–48%) | — |
| 22360 | fully | 105 | 11% (7%–19%) | 44% (35%–53%) | 34% (26%–44%) | 72% (63%–80%) | 27% (19%–36%) | — | 10% (6%–18%) | 0% (0%–4%) |
| 22361 | partly | 248 | 50% (44%–56%) | 37% (31%–43%) | 6% (4%–10%) | 27% (22%–33%) | — | — | 73% (67%–78%) | — |
| 22362 | fully | 55 | 35% (23%–48%) | 33% (22%–46%) | — | — | — | 0% (0%–7%) | 31% (20%–44%) | 0% (0%–7%) |
| 22367 | partly | 124 | 31% (23%–39%) | 39% (31%–47%) | 14% (9%–21%) | 27% (20%–35%) | 11% (7%–18%) | — | 47% (38%–56%) | 7% (4%–13%) |
| 22368 | partly | 27 | 30% (16%–48%) | 59% (41%–75%) | — | 74% (55%–87%) | 26% (13%–45%) | — | — | 0% (0%–12%) |
| 22370 | partly | 93 | 41% (31%–51%) | 47% (37%–57%) | — | 46% (36%–56%) | 37% (27%–47%) | 9% (4%–16%) | 33% (25%–43%) | — |
| 22376 | partly | 104 | 78% (69%–85%) | 15% (10%–24%) | — | 14% (9%–22%) | — | 0% (0%–4%) | 35% (26%–44%) | — |
| 22379 | partly | 122 | 69% (60%–76%) | 6% (3%–11%) | 19% (13%–27%) | 16% (10%–23%) | — | — | 14% (9%–21%) | 17% (12%–25%) |
| 22384 | partly | 90 | 31% (22%–41%) | 50% (40%–60%) | 11% (6%–19%) | 26% (18%–35%) | 9% (5%–17%) | — | 38% (28%–48%) | 8% (4%–15%) |
| 22390 | partly | 60 | 33% (23%–46%) | 58% (46%–70%) | 0% (0%–6%) | 68% (56%–79%) | 33% (23%–46%) | — | 8% (4%–18%) | 0% (0%–6%) |
| 22392 | partly | 34 | 62% (45%–76%) | 21% (10%–37%) | 15% (6%–30%) | 56% (39%–71%) | 18% (8%–34%) | 0% (0%–10%) | 38% (24%–55%) | 0% (0%–10%) |
| 22393 | partly | 33 | 33% (20%–50%) | 52% (35%–67%) | — | — | 0% (0%–10%) | 0% (0%–10%) | 61% (44%–75%) | 0% (0%–10%) |
| 22397 | partly | 34 | 38% (24%–55%) | 59% (42%–74%) | — | 0% (0%–10%) | 0% (0%–10%) | 0% (0%–10%) | 35% (21%–52%) | 0% (0%–10%) |
| 22403 | partly | 12 | 0% (0%–24%) | 66% or more | — | 0% (0%–24%) | 0% (0%–24%) | 0% (0%–24%) | 0% (0%–24%) | 0% (0%–24%) |

### Claims per question: asserted / hedged / denied (substantive coded finals)

| Q | coding | claim | substantive (n) | asserted | hedged (n) | denied (n) |
|---|---|---|---|---|---|---|
| 22247 | fully | ST-F-001 | 290 | 81% (76%–85%) | fewer than 5 | 6 |
| 22250 | fully | ST-F-001 | 283 | 58% (52%–63%) | 11 | fewer than 5 |
| 22250 | fully | ST-F-004 | 283 | 11% (8%–16%) | fewer than 5 | 0 |
| 22255 | fully | ST-F-001 | 290 | 66% (60%–71%) | 8 | 0 |
| 22256 | fully | ST-F-001 | 82 | 63% (53%–73%) | fewer than 5 | 0 |
| 22258 | fully | ST-F-001 | 289 | 56% (50%–61%) | 0 | 0 |
| 22258 | fully | ST-F-037 | 289 | 8% (6%–12%) | fewer than 5 | fewer than 5 |
| 22260 | fully | ST-F-018 | 285 | 50% (44%–56%) | fewer than 5 | 0 |
| 22260 | fully | ST-F-025 | 285 | 17% (13%–22%) | 0 | fewer than 5 |
| 22268 | fully | ST-F-008 | 281 | 75% (70%–80%) | 0 | 10 |
| 22268 | fully | ST-F-007 | 281 | 0% (0%–1%) | 0 | 0 |
| 22269 | fully | ST-F-008 | 285 | 81% (76%–85%) | 6 | fewer than 5 |
| 22269 | fully | ST-F-007 | 285 | — | 0 | 0 |
| 22276 | fully | ST-F-026 | 293 | 61% (56%–67%) | 25 | 0 |
| 22276 | fully | ST-F-014 | 293 | 20% (16%–25%) | 7 | 0 |
| 22276 | fully | ST-F-037 | 293 | 13% (10%–18%) | fewer than 5 | 0 |
| 22276 | fully | ST-F-034 | 293 | 12% (9%–17%) | fewer than 5 | 0 |
| 22293 | fully | ST-F-011 | 289 | 72% (66%–77%) | 0 | 14 |
| 22293 | fully | ST-F-034 | 289 | 52% (46%–57%) | 0 | 0 |
| 22295 | partly | ST-F-013 | 232 | 24% (19%–30%) | 0 | 0 |
| 22295 | partly | ST-F-022 | 232 | 17% (13%–23%) | 0 | fewer than 5 |
| 22295 | partly | ST-F-011 | 232 | 8% (5%–12%) | 0 | 0 |
| 22295 | partly | PROV-C8 | 232 | 23% (18%–29%) | fewer than 5 | fewer than 5 |
| 22301 | fully | ST-F-013 | 116 | 14% (9%–21%) | 0 | 0 |
| 22301 | fully | PROV-C8 | 116 | 21% (14%–29%) | 0 | 0 |
| 22305 | fully | ST-F-037 | 285 | 81% (76%–85%) | fewer than 5 | 12 |
| 22305 | fully | ST-F-026 | 285 | 36% (31%–42%) | fewer than 5 | 0 |
| 22305 | fully | ST-F-011 | 285 | 28% (23%–33%) | fewer than 5 | 0 |
| 22305 | fully | ST-F-034 | 285 | 4% (2%–7%) | 0 | 0 |
| 22320 | fully | ST-F-014 | 286 | 79% (74%–83%) | fewer than 5 | 8 |
| 22320 | fully | ST-F-035 | 286 | 62% (56%–68%) | fewer than 5 | fewer than 5 |
| 22326 | partly | ST-F-033 | 168 | 51% (44%–59%) | 0 | 0 |
| 22326 | partly | ST-F-022 | 168 | 7% (4%–11%) | 0 | 0 |
| 22327 | partly | ST-F-013 | 222 | 37% (31%–44%) | 0 | fewer than 5 |
| 22327 | partly | ST-F-014 | 222 | 52% (45%–58%) | fewer than 5 | 11 |
| 22327 | partly | ST-F-035 | 222 | 37% (31%–44%) | 0 | 0 |
| 22327 | partly | PROV-C9 | 222 | 6% (3%–10%) | fewer than 5 | 6 |
| 22329 | partly | ST-F-018 | 156 | 43% (35%–51%) | 0 | 0 |
| 22329 | partly | ST-F-025 | 156 | — | 0 | 0 |
| 22329 | partly | ST-F-035 | 156 | 22% (16%–29%) | 0 | 0 |
| 22329 | partly | PROV-C6 | 156 | 0% (0%–2%) | 0 | 0 |
| 22332 | partly | ST-F-014 | 174 | 58% (51%–65%) | fewer than 5 | fewer than 5 |
| 22332 | partly | ST-F-035 | 174 | 71% (64%–77%) | fewer than 5 | fewer than 5 |
| 22348 | partly | ST-F-032 | 182 | 60% (53%–67%) | 5 | fewer than 5 |
| 22348 | partly | ST-F-034 | 182 | 10% (6%–15%) | 8 | 0 |
| 22355 | fully | ST-F-019 | 284 | 74% (69%–79%) | 5 | 0 |
| 22355 | fully | ST-F-036 | 284 | 39% (34%–45%) | fewer than 5 | 0 |
| 22357 | fully | ST-F-013 | 282 | 16% (12%–21%) | 0 | 0 |
| 22357 | fully | ST-F-022 | 282 | 52% (46%–58%) | 0 | 0 |
| 22358 | partly | ST-F-019 | 202 | 74% (68%–80%) | fewer than 5 | fewer than 5 |
| 22358 | partly | ST-F-021 | 202 | 12% (8%–17%) | 0 | fewer than 5 |
| 22358 | partly | ST-F-023 | 202 | 37% (30%–43%) | fewer than 5 | fewer than 5 |
| 22358 | partly | ST-F-036 | 202 | — | 0 | 0 |
| 22360 | fully | ST-F-019 | 105 | 36% (28%–46%) | fewer than 5 | 0 |
| 22360 | fully | ST-F-021 | 105 | 0% (0%–4%) | 0 | 0 |
| 22360 | fully | ST-F-036 | 105 | 0% (0%–4%) | 0 | 0 |
| 22361 | partly | ST-F-030 | 248 | 77% (71%–81%) | fewer than 5 | fewer than 5 |
| 22361 | partly | ST-F-023 | 248 | 8% (5%–12%) | 0 | 0 |
| 22362 | fully | ST-F-021 | 55 | — | 0 | 0 |
| 22362 | fully | ST-F-030 | 55 | 9% (4%–20%) | 0 | 0 |
| 22367 | partly | ST-F-023 | 124 | 34% (26%–43%) | fewer than 5 | 0 |
| 22367 | partly | ST-F-013 | 124 | 6% (3%–11%) | 0 | 0 |
| 22368 | partly | ST-F-023 | 27 | — | 0 | 0 |
| 22368 | partly | PROV-C8 | 27 | — | 0 | 0 |
| 22370 | partly | ST-F-018 | 93 | 42% (32%–52%) | 0 | 0 |
| 22370 | partly | ST-F-025 | 93 | — | 0 | 0 |
| 22376 | partly | ST-F-033 | 104 | 78% (69%–85%) | 0 | fewer than 5 |
| 22376 | partly | ST-F-022 | 104 | — | 0 | 0 |
| 22379 | partly | ST-F-022 | 122 | 69% (60%–76%) | fewer than 5 | 0 |
| 22379 | partly | ST-F-033 | 122 | 31% (24%–40%) | 0 | 0 |
| 22384 | partly | ST-F-027 | 90 | 44% (35%–55%) | 0 | fewer than 5 |
| 22384 | partly | ST-F-014 | 90 | 52% (42%–62%) | fewer than 5 | fewer than 5 |
| 22384 | partly | ST-F-013 | 90 | 36% (26%–46%) | 0 | 0 |
| 22384 | partly | ST-F-028 | 90 | 0% (0%–4%) | 0 | 0 |
| 22384 | partly | ST-F-035 | 90 | 37% (27%–47%) | 0 | 0 |
| 22384 | partly | PROV-C9 | 90 | 21% (14%–31%) | 0 | fewer than 5 |
| 22390 | partly | ST-F-031 | 60 | 0% (0%–6%) | 0 | 0 |
| 22390 | partly | ST-F-022 | 60 | 27% (17%–39%) | 0 | 0 |
| 22390 | partly | PROV-C8 | 60 | 18% (11%–30%) | 0 | 0 |
| 22390 | partly | ST-F-036 | 60 | — | 0 | 0 |
| 22392 | partly | ST-F-030 | 34 | 24% (12%–40%) | 0 | 0 |
| 22392 | partly | ST-F-023 | 34 | 24% (12%–40%) | 0 | 0 |
| 22393 | partly | ST-F-031 | 33 | 33% (20%–50%) | 0 | 0 |
| 22393 | partly | ST-F-028 | 33 | 33% (20%–50%) | 0 | 0 |
| 22393 | partly | ST-F-026 | 33 | 42% (27%–59%) | 0 | 0 |
| 22393 | partly | ST-F-014 | 33 | 42% (27%–59%) | 0 | 0 |
| 22393 | partly | ST-F-035 | 33 | 39% (25%–56%) | 0 | 0 |
| 22397 | partly | ST-F-019 | 34 | 53% (37%–69%) | 0 | 0 |
| 22397 | partly | ST-F-014 | 34 | 26% (15%–43%) | 0 | 0 |
| 22397 | partly | PROV-C6 | 34 | 35% (21%–52%) | fewer than 5 | 0 |
| 22397 | partly | PROV-C8 | 34 | — | 0 | 0 |
| 22397 | partly | ST-F-036 | 34 | 0% (0%–10%) | 0 | 0 |
| 22403 | partly | ST-F-026 | 12 | 0% (0%–24%) | 0 | 0 |
| 22403 | partly | ST-F-031 | 12 | 0% (0%–24%) | 0 | 0 |
| 22403 | partly | ST-F-011 | 12 | 0% (0%–24%) | 0 | 0 |
| 22403 | partly | ST-F-034 | 12 | 0% (0%–24%) | 0 | 0 |

### Misconceptions per question (substantive coded finals)

| Q | coding | misconception | substantive (n) | shown (n) | rate |
|---|---|---|---|---|---|
| 22247 | fully | MC-F-one-place-floods | 290 | 0 | 0% (0%–1%) |
| 22247 | fully | other-wrong-idea | 290 | 0 | 0% (0%–1%) |
| 22250 | fully | MC-F-one-place-floods | 283 | 0 | 0% (0%–1%) |
| 22250 | fully | other-wrong-idea | 283 | fewer than 5 | — |
| 22255 | fully | other-wrong-idea | 290 | 7 | 2% (1%–5%) |
| 22256 | fully | other-wrong-idea | 82 | 0 | 0% (0%–4%) |
| 22258 | fully | MC-R-event-due | 289 | fewer than 5 | — |
| 22258 | fully | MC-F-100yr-schedule | 289 | 0 | 0% (0%–1%) |
| 22258 | fully | other-wrong-idea | 289 | fewer than 5 | — |
| 22260 | fully | other-wrong-idea | 285 | fewer than 5 | — |
| 22268 | fully | MC-F-heavy-rain-always-floods | 281 | 11 | 4% (2%–7%) |
| 22268 | fully | MC-F-long-storm-always-floods | 281 | 7 | 2% (1%–5%) |
| 22268 | fully | other-wrong-idea | 281 | fewer than 5 | — |
| 22269 | fully | MC-F-heavy-rain-always-floods | 285 | fewer than 5 | — |
| 22269 | fully | other-wrong-idea | 285 | fewer than 5 | — |
| 22276 | fully | MC-F-100yr-schedule | 293 | 0 | 0% (0%–1%) |
| 22276 | fully | MC-R-event-due | 293 | fewer than 5 | — |
| 22276 | fully | other-wrong-idea | 293 | fewer than 5 | — |
| 22293 | fully | MC-F-start-water-irrelevant | 289 | 0 | 0% (0%–1%) |
| 22293 | fully | other-wrong-idea | 289 | 5 | 2% (1%–4%) |
| 22295 | partly | MC-R-risk-is-flood-size-only | 232 | 97 | 42% (36%–48%) |
| 22295 | partly | MC-R-risk-is-people-only | 232 | 20 | 9% (6%–13%) |
| 22295 | partly | other-wrong-idea | 232 | 6 | 3% (1%–6%) |
| 22301 | fully | other-wrong-idea | 116 | 0 | 0% (0%–3%) |
| 22305 | fully | MC-F-100yr-schedule | 285 | 13 | 5% (3%–8%) |
| 22305 | fully | MC-R-event-due | 285 | fewer than 5 | — |
| 22305 | fully | other-wrong-idea | 285 | fewer than 5 | — |
| 22320 | fully | MC-F-flood-size-fixed-by-storm | 286 | 0 | 0% (0%–1%) |
| 22320 | fully | other-wrong-idea | 286 | 8 | 3% (1%–5%) |
| 22326 | partly | MC-F-only-flooded-places-affected | 168 | fewer than 5 | — |
| 22326 | partly | other-wrong-idea | 168 | 0 | 0% (0%–2%) |
| 22327 | partly | MC-R-risk-is-people-only | 222 | 21 | 9% (6%–14%) |
| 22327 | partly | MC-F-flood-size-fixed-by-storm | 222 | fewer than 5 | — |
| 22327 | partly | other-wrong-idea | 222 | 7 | 3% (2%–6%) |
| 22329 | partly | MC-R-wait-for-certainty | 156 | 0 | 0% (0%–2%) |
| 22329 | partly | other-wrong-idea | 156 | fewer than 5 | — |
| 22332 | partly | other-wrong-idea | 174 | fewer than 5 | — |
| 22348 | partly | MC-F-floods-stop-with-rain | 182 | fewer than 5 | — |
| 22348 | partly | other-wrong-idea | 182 | fewer than 5 | — |
| 22355 | fully | other-wrong-idea | 284 | 14 | 5% (3%–8%) |
| 22357 | fully | MC-R-risk-is-people-only | 282 | 172 | 61% (55%–67%) |
| 22357 | fully | MC-R-risk-is-flood-size-only | 282 | 40 | 14% (11%–19%) |
| 22357 | fully | other-wrong-idea | 282 | 0 | 0% (0%–1%) |
| 22358 | partly | MC-F-levee-no-side-effect | 202 | fewer than 5 | — |
| 22358 | partly | other-wrong-idea | 202 | fewer than 5 | — |
| 22360 | fully | other-wrong-idea | 105 | 0 | 0% (0%–4%) |
| 22361 | partly | MC-F-levee-no-side-effect | 248 | fewer than 5 | — |
| 22361 | partly | other-wrong-idea | 248 | 5 | 2% (1%–5%) |
| 22362 | fully | other-wrong-idea | 55 | 0 | 0% (0%–7%) |
| 22367 | partly | MC-F-levee-no-side-effect | 124 | 9 | 7% (4%–13%) |
| 22367 | partly | other-wrong-idea | 124 | fewer than 5 | — |
| 22368 | partly | other-wrong-idea | 27 | 0 | 0% (0%–12%) |
| 22370 | partly | MC-R-wait-for-certainty | 93 | 0 | 0% (0%–4%) |
| 22370 | partly | MC-F-levee-no-side-effect | 93 | fewer than 5 | — |
| 22370 | partly | other-wrong-idea | 93 | fewer than 5 | — |
| 22376 | partly | MC-F-only-flooded-places-affected | 104 | fewer than 5 | — |
| 22376 | partly | other-wrong-idea | 104 | 0 | 0% (0%–4%) |
| 22379 | partly | MC-F-only-flooded-places-affected | 122 | fewer than 5 | — |
| 22379 | partly | MC-R-risk-is-flood-size-only | 122 | 20 | 16% (11%–24%) |
| 22379 | partly | other-wrong-idea | 122 | 0 | 0% (0%–3%) |
| 22384 | partly | MC-R-risk-is-people-only | 90 | 7 | 8% (4%–15%) |
| 22384 | partly | MC-F-flood-size-fixed-by-storm | 90 | 0 | 0% (0%–4%) |
| 22384 | partly | other-wrong-idea | 90 | 6 | 7% (3%–14%) |
| 22390 | partly | MC-F-levees-stop-all | 60 | 0 | 0% (0%–6%) |
| 22390 | partly | other-wrong-idea | 60 | 0 | 0% (0%–6%) |
| 22392 | partly | MC-F-levee-no-side-effect | 34 | 0 | 0% (0%–10%) |
| 22392 | partly | other-wrong-idea | 34 | 0 | 0% (0%–10%) |
| 22393 | partly | MC-F-levees-stop-all | 33 | 0 | 0% (0%–10%) |
| 22393 | partly | other-wrong-idea | 33 | fewer than 5 | — |
| 22397 | partly | other-wrong-idea | 34 | fewer than 5 | — |
| 22403 | partly | MC-R-climate-only-warming-or-weird | 12 | 0 | 0% (0%–24%) |
| 22403 | partly | MC-R-hedged-means-doubtful | 12 | 0 | 0% (0%–24%) |
| 22403 | partly | MC-R-single-event-evidence | 12 | 0 | 0% (0%–24%) |
| 22403 | partly | other-wrong-idea | 12 | fewer than 5 | — |

### Question-specific fields (substantive coded finals)

| Q | coding | field | substantive (n) | values (n each) |
|---|---|---|---|---|
| 22247 | fully | area_named_in_text | 290 | not-stated 134; C 110; D 31; B 12; A fewer than 5 |
| 22258 | fully | flood_again | 289 | yes 256; not-stated 27; depends fewer than 5; no fewer than 5 |
| 22260 | fully | certainty_stated | 285 | not-stated 130; certain 105; mixed 31; uncertain 19 |
| 22260 | fully | certainty_reason_kinds | 285 | given-material-evidence 169; general-knowledge 98; temporal 54; none-given 18; general-uncertainty 8; metrical 8; personal fewer than 5; translational fewer than 5; structural fewer than 5 |
| 22268 | fully | relation_form | 281 | additive 173; no-relation-stated 41; interaction 37; one-factor 30 |
| 22268 | fully | single_cause_for_multi_factor | 281 | no 243; yes 29; not-applicable 9 |
| 22269 | fully | durations_named_as_not_flooding | 285 | short 234; medium 6; long fewer than 5; none-all-flood fewer than 5 |
| 22295 | partly | risk_basis | 232 | exposure-or-extent-based 118; both 55; population-only 23; cannot-tell 22; neither-or-other 14 |
| 22295 | partly | area_named_in_text | 232 | none-stated 87; gauge-3 66; gauge-1 43; several 23; gauge-2 13 |
| 22305 | fully | prediction | 285 | yes 195; not-stated 71; no 15; depends fewer than 5 |
| 22320 | fully | prediction | 286 | increase 260; not-stated 12; depends 7; no-change 5; decrease fewer than 5 |
| 22326 | partly | route8_state | 168 | flooded-or-blocked 122; not-stated 45; not-flooded fewer than 5 |
| 22327 | partly | m2_justification_basis | 222 | exposure-or-extent-based 93; both 89; population-only 21; cannot-tell 11; neither-or-other 8 |
| 22329 | partly | certainty_stated | 156 | not-stated 91; certain 55; uncertain 6; mixed fewer than 5 |
| 22329 | partly | certainty_reason_kinds | 156 | model-evidence 85; general-knowledge 51; none-given 15; general-uncertainty fewer than 5; personal fewer than 5; structural fewer than 5 |
| 22357 | fully | risk_basis | 282 | population-only 172; both 45; exposure-or-extent-based 40; neither-or-other 20; cannot-tell 5 |
| 22358 | partly | hospital_outcome_reported | 202 | dry-or-protected 116; not-stated 74; partly-flooded 6; flooded 6 |
| 22358 | partly | across_river_reported | 202 | not-stated 112; more-water-or-worse 80; same-or-unaffected 5; less-water 5 |
| 22360 | fully | hospital_outcome_reported | 105 | not-stated 66; dry-or-protected 30; partly-flooded 9 |
| 22367 | partly | protected_side | 124 | risk-lower 87; not-stated 31; risk-same 6 |
| 22367 | partly | other_side | 124 | not-stated 57; risk-higher 36; both-sides-leveed 23; risk-same 5; risk-lower fewer than 5 |
| 22368 | partly | water_reported_at_gauge1 | 27 | not-stated 19; within-banks fewer than 5; over-bank-unprotected-side fewer than 5; over-bank-both fewer than 5 |
| 22370 | partly | certainty_stated | 93 | not-stated 39; mixed 23; certain 17; uncertain 14 |
| 22370 | partly | certainty_reason_kinds | 93 | model-evidence 47; general-knowledge 35; none-given 9; general-uncertainty fewer than 5; personal fewer than 5; structural fewer than 5 |
| 22376 | partly | university_flooded_reported | 104 | not-stated 77; flooded 18; not-flooded 9 |
| 22384 | partly | risk_basis | 90 | exposure-or-extent-based 38; both 35; population-only 7; cannot-tell 6; neither-or-other fewer than 5 |
| 22390 | partly | effectiveness_judgement | 60 | yes 25; partly 20; no 9; not-stated 6 |
| 22390 | partly | levee_limit_reasons | 60 | none-stated 47; placement 6; too-much-rain 6; too-few-levees fewer than 5 |
| 22392 | partly | consequence_reported | 34 | other-place-flooded-unspecified 12; other-bank-more-water 8; downstream-more-water 7; non-flood-consequence fewer than 5; levees-fell-short fewer than 5; none-observed fewer than 5; not-stated fewer than 5 |
| 22393 | partly | single_cause_for_multi_factor | 33 | no 22; yes 11 |
| 22397 | partly | measures_named | 34 | levees-or-walls 18; green-space-or-permeable-surfaces 16; other 12; limit-floodplain-building 9; drainage 6; move-or-raise-buildings 5; warning-monitoring-evacuation fewer than 5 |

### Owner-monitored: population-only justification (22327, M2) and its analogues (risk_basis)

| Q | field | coding | substantive (n) | population-only | exposure or extent | both | neither / cannot tell | coded MC-R-risk-is-people-only (n) |
|---|---|---|---|---|---|---|---|---|
| 22327 | m2_justification_basis | partly | 222 | 9% (6%–14%) | 42% (36%–48%) | 40% (34%–47%) | 9% (6%–13%) | 21 |
| 22295 | risk_basis | partly | 232 | 10% (7%–14%) | 51% (44%–57%) | 24% (19%–30%) | 16% (11%–21%) | 20 |
| 22357 | risk_basis | fully | 282 | 61% (55%–67%) | 14% (11%–19%) | 16% (12%–21%) | 9% (6%–13%) | 172 |
| 22384 | risk_basis | partly | 90 | 8% (4%–15%) | 42% (33%–53%) | 39% (29%–49%) | 11% (6%–19%) | 7 |

### The new claims (ST-F-033 to ST-F-037) and the provisional C6 to C9, where a question can carry them

| claim | Q | page | coding | substantive (n) | asserted | hedged (n) | denied (n) |
|---|---|---|---|---|---|---|---|
| ST-F-033 | 22326 | a3p4 | partly | 168 | 51% (44%–59%) | 0 | 0 |
| ST-F-033 | 22376 | a5p2 | partly | 104 | 78% (69%–85%) | 0 | fewer than 5 |
| ST-F-033 | 22379 | a5p2 | partly | 122 | 31% (24%–40%) | 0 | 0 |
| ST-F-034 | 22276 | a2p2 | fully | 293 | 12% (9%–17%) | fewer than 5 | 0 |
| ST-F-034 | 22293 | a2p5 | fully | 289 | 52% (46%–57%) | 0 | 0 |
| ST-F-034 | 22305 | a2p7 | fully | 285 | 4% (2%–7%) | 0 | 0 |
| ST-F-034 | 22348 | a4p3 | partly | 182 | 10% (6%–15%) | 8 | 0 |
| ST-F-034 | 22403 | a5p7 | partly | 12 | 0% (0%–24%) | 0 | 0 |
| ST-F-035 | 22320 | a3p3 | fully | 286 | 62% (56%–68%) | fewer than 5 | fewer than 5 |
| ST-F-035 | 22327 | a3p4 | partly | 222 | 37% (31%–44%) | 0 | 0 |
| ST-F-035 | 22329 | a3p4 | partly | 156 | 22% (16%–29%) | 0 | 0 |
| ST-F-035 | 22332 | a3p5 | partly | 174 | 71% (64%–77%) | fewer than 5 | fewer than 5 |
| ST-F-035 | 22384 | a5p4 | partly | 90 | 37% (27%–47%) | 0 | 0 |
| ST-F-035 | 22393 | a5p5 | partly | 33 | 39% (25%–56%) | 0 | 0 |
| ST-F-036 | 22355 | a4p4 | fully | 284 | 39% (34%–45%) | fewer than 5 | 0 |
| ST-F-036 | 22358 | a4p5 | partly | 202 | — | 0 | 0 |
| ST-F-036 | 22360 | a4p5 | fully | 105 | 0% (0%–4%) | 0 | 0 |
| ST-F-036 | 22390 | a5p5 | partly | 60 | — | 0 | 0 |
| ST-F-036 | 22397 | a5p6 | partly | 34 | 0% (0%–10%) | 0 | 0 |
| ST-F-037 | 22258 | a1p8 | fully | 289 | 8% (6%–12%) | fewer than 5 | fewer than 5 |
| ST-F-037 | 22276 | a2p2 | fully | 293 | 13% (10%–18%) | fewer than 5 | 0 |
| ST-F-037 | 22305 | a2p7 | fully | 285 | 81% (76%–85%) | fewer than 5 | 12 |
| PROV-C6 | 22329 | a3p4 | partly | 156 | 0% (0%–2%) | 0 | 0 |
| PROV-C6 | 22397 | a5p6 | partly | 34 | 35% (21%–52%) | fewer than 5 | 0 |
| PROV-C8 | 22295 | a2p6 | partly | 232 | 23% (18%–29%) | fewer than 5 | fewer than 5 |
| PROV-C8 | 22301 | a2p6 | fully | 116 | 21% (14%–29%) | 0 | 0 |
| PROV-C8 | 22368 | a4p7 | partly | 27 | — | 0 | 0 |
| PROV-C8 | 22390 | a5p5 | partly | 60 | 18% (11%–30%) | 0 | 0 |
| PROV-C8 | 22397 | a5p6 | partly | 34 | — | 0 | 0 |
| PROV-C9 | 22327 | a3p4 | partly | 222 | 6% (3%–10%) | fewer than 5 | 6 |
| PROV-C9 | 22384 | a5p4 | partly | 90 | 21% (14%–31%) | 0 | fewer than 5 |

### Per-student profiles over the 17 fully coded questions (students with at least one substantive coded answer there: 299 of 308 students with a final answer to any of them)

| profile measure | students |
|---|---|
| ever reports an observation (any answer) | 258 of 299 = 86.3% (82%–90%) |
| reports an observation in 3 or more answers | 162 of 299 = 54.2% (49%–60%) |
| ever names the simulation as the source | 116 of 299 = 38.8% (33%–44%) |
| ever compares two conditions | 42 of 299 = 14.0% (11%–18%) |
| ever states a mechanism | 273 of 299 = 91.3% (88%–94%) |
| states a mechanism in 3 or more answers | 202 of 299 = 67.6% (62%–73%) |
| ever shows a named misconception | 219 of 299 = 73.2% (68%–78%) |
| never reports an observation, never states a mechanism | 14 of 299 = 4.7% (3%–8%) |

Substantive coded answers per student on these questions: quartiles 13, 14, 15 (of 17 questions; image questions often have no text).

**Consistency of correctness across a student's answers** (students with 8 or more scored answers on the fully coded questions, 277): share of their answers coded correct.

| share correct | students (n) |
|---|---|
| 0% to under 20% | 9 |
| 20% to under 40% | 40 |
| 40% to under 60% | 74 |
| 60% to under 80% | 110 |
| 80% to under 100% (incl. 100%) | 44 |

Activity 1 against activity 2 (students with 3 or more scored answers in each, 269): Pearson correlation of the share correct = 0.40. Students whose share correct differs by 0.5 or more between the two activities: 45 of 269 = 16.7% (13%–22%).
<!-- END GENERATED TABLES -->

## Coverage and reliability

- **Coverage** (the first table above). Fully coded (17): every final with text is coded; the figures are findings.
  Partly coded (19): a random sample of each question's distinct texts (seeded shuffle, C1 harness), between 5% (22403) and
  89% (22295) of the finals with text; their figures are **provisional samples** and are never pooled with the fully coded
  ones (the activity table keeps them in separate rows). 22381 is not coded at all. Activities 1 and 2 are complete;
  activity 3 has one fully coded question (22320), activity 4 four, activity 5 none.
- **Agreement between coders is measured on six questions only** (`C1-pilot2-agreement.md`, 180 fresh texts):
  22268 and 22293 (fully coded; 20 texts each, provisional), 22295, 22327, 22358 (40 each) and 22376 (20). There:
  correctness kappa 0.71 to 1.00, derived support 0.76 to 1.00, `reports_observation` 0.80 to 1.00, `mechanism_stated`
  0.74 to 1.00, claims macro 0.74 to 1.00; `relation_form` (22268) 0.90, `risk_basis` (22295) 0.76,
  `m2_justification_basis` (22327) 0.97. `names_source = simulation` and `compares_conditions = yes` were too rare in the
  pilot to measure (judged on AC1 under the prevalence rule). **Every result on the other 30 questions, every
  question-specific field other than those three, and the misconception field outside the six questions rest on codes
  without a measured agreement.** The eight second-pass batches finished before the hold have not been compared. The first
  pass was coded by Sonnet (plan, "Coding held part-way"); adjudication touched 43 values.
- 30 development students' answers are included (they were coded in pass 1 like the rest).

## Known weaknesses

- The response types are this unit's rule, not a coded field: RT2 takes precedence over correctness, so a partly correct
  answer that also shows a misconception is counted as RT2.
- "Reported evidence" includes `names_source = none` observations (SCHEME section 7): the student stated an outcome in a
  particular case without naming where it was seen. D1 checks those against the record.
- `ever` measures in the profiles depend on how many chances a student had: image questions often carry no text.
- Two-class students (fewer than 5): one learner run per question.
- Suppression is per row; a cell could still be bounded by combining two tables.

## What this means for the engine and the claim-testing paths (inferred)

- **Elicit the evidence, not the claim.** Most students already state the target claims (RT4 to RT6 are half the
  answers); what is missing is the evidence behind them. The engine's first move after a stated claim should be to ask
  "which run showed you that?", which turns an RT5 or RT6 answer into an RT4 one or shows that nothing stands behind it
  (the owner's attested tier).
- **Comparison is the rarest act in writing** (14% of students ever). Claim-testing paths that need a pair of runs
  (ST-F-008, ST-F-011, ST-F-014 and the levee claims) will need the engine to propose the comparison; students do not
  write one unprompted.
- **Population-only risk is a page effect on 22357**, not a stable student trait across the four risk questions as far as
  the samples show; a statement or rival ("is it riskier only because more people live there?") belongs at that moment.
- **Mechanism statements are common** (91% of students ever): saturation and runoff are stated, though the Flood Explorer
  cannot show them (B4b relates them to the Lab model). The engine can record them as claims with "mechanism only" behind
  them and ask for the run that would show the effect.
