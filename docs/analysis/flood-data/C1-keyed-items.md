# C1, keyed items: multiple choice and fill-in scored from the key

Plan 015, unit C1 (key-scored part), run 2026-12-05 by the C0b/C1 agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Generated** by `tools/flood-data/c1-keyed.mjs`; do not edit by hand. Aggregates only: no student id, no class id, no student text; a count of 1 to 4 is written "fewer than 5" and its percentage "—"; a column whose header ends in " (n)" is a count column. All numbers are **measured** (mechanical scoring by the rubric keys of `tools/flood-data/rubrics/`, no judgment).

## Rescored 2026-12-05: item 22366 under the owner's ruling k3

On 2026-12-05 the owner ruled option 3 of 22366 ("Both sides") a defensible design, not wrong (`docs/completion/OWNER-ANSWERS-2026-12-05.md`, item k3, answer "Treat as defensible"; rubric reading `owner-k3` in `tools/flood-data/rubrics/content-mc.mjs`). This document now scores 22366 under that reading. **The earlier versions of this document (commit `8ce5213` and before) used the literal key (option 2 only); their figures for 22366, the pooled totals and the 22369 certainty table are superseded.** The old values below are recomputed by this tool under the literal key, from the same data. Nothing else in the document depends on 22366's key.

| figure | literal key (superseded) | owner-k3 (now) |
|---|---|---|
| 22366 correct at the first saved version (of 308) | 144 (46.8%) | 278 (90.3%) |
| 22366 correct at the first settled answer (of 308) | 143 (46.4%) | 282 (91.6%) |
| 22366 correct at final (of 308) | 141 (45.8%) | 281 (91.2%) |
| 22366 changes: wrong→right (n) | 17 | 8 |
| 22366 changes: right→wrong (n) | 20 | 5 |
| 22366 changes: wrong→wrong (n) | 0 | 0 |
| 22366 changes within one correctness level (n) | 8 | 32 |
| all keyed items pooled, correct at the first saved version (of 7367) | 4029 (54.7%) | 4163 (56.5%) |
| all keyed items pooled, correct at the first settled answer (of 7367) | 4913 (66.7%) | 5052 (68.6%) |
| all keyed items pooled, correct at final (of 7367) | 5154 (70.0%) | 5294 (71.9%) |
| items without a check-answer button, correct at the first saved version (of 5529) | 50.5% | 52.9% |
| items without a check-answer button, correct at the first settled answer (of 5529) | 57.0% | 59.5% |
| items without a check-answer button, correct at final (of 5529) | 60.6% | 63.1% |

The 22369 certainty table (section 3), paired item correct, literal key (superseded):

**22369 certainty against 22366 correct, literal key (superseded)**

| Rating at final | students (n) | with the paired keyed item (n) | paired item correct (n) | correct % |
|---|---|---|---|---|
| Very certain | 81 | 81 | 44 | 54.3% |
| Somewhat certain | 145 | 145 | 63 | 43.4% |
| Somewhat uncertain | 51 | 51 | 18 | 35.3% |
| Very uncertain | 30 | 30 | 15 | 50.0% |

## Method

- **Items:** the 28 rubrics of tier `mc-fill-in` (26 multiple choice, 2 fill-in; 3 certainty ratings and 22249 have no key). Rubric version: the C0 draft keys, unchanged by C0b (C0b revised open rubrics only).
- **Data:** `a.answers` (final) and `a.history` (every saved version) through the cohort CTE (`tools/flood-data/c1-answers.sql`, run by `c1-prepare.mjs`). Only choice ids and fill-in blanks are read. Versions are ordered by `created_at` (the `version` column is 1 on every row and does not order anything).
- **Denominator:** students (of 308) with a final answer to the item, stated per item. A final with no history row counts as the student's only version.
- **Two-class students** (fewer than 5 students; ORIENTATION sections 3 and 8): for each question the learner run whose final answer was saved last is used; the other run's answer to the same question is set aside (33 student-question answers set aside across the 28 items). Merging the two runs would make two separate answer boxes look like revisions.
- **The 23 older question ids** in the cohort's final answers (ORIENTATION section 7 says 25 for all 984 learners; A0 measured 23 for the cohort) are not among the 66 coded questions, have fewer than 5 students each and no history; they are excluded. None stands in for a keyed item here.
- **First version:** the first saved version with something chosen (a version with nothing chosen is a cleared answer). **Final:** the final answer. **Changed:** the final differs from the first; **chose more than one:** any two versions differ.
- **Correctness:** single answer, keyed option correct; select-all, exactly the keyed set correct, some keyed option partially-correct, none incorrect (SCHEME section 11). Items with two readings report both.
- Student-level output (data side only): `/Users/chaddorsey/hazbot-data/flood/analysis/c1-mc/keyed.jsonl`.

## 1. Headline

Over the 24 keyed items (22377 under its `exemplar` reading), summing student-item pairs: **56.5% correct at the first saved version, 68.6% at the first settled answer, and 71.9% at the final** (4163, 5052 and 5294 of 7367). The **first settled answer** is the last version of the first episode under the revision rule of C1-text-sizing.md section 4 (a pause of 120 s, a run-related simulation event or another question saved ends an episode); it removes the clicks of a select-all item or the half-typed blanks of a fill-in that the first saved version catches. Items with the authoring's **check-answer** button (the student can check and change until right) are marked; their movement is feedback-driven.

| Item | page | check answer | students (n) | correct first saved | correct first settled | correct final | ended on a different answer (n) | wrong→right (n) | right→wrong (n) | wrong→wrong (n) | most chosen final option |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 22303 | a2p7 | yes | 308 | 25.0% | 91.9% | 93.8% | 226 | 212 | 0 | fewer than 5 | 1 (correct) |
| 22336 | a3p6 | no | 306 | 14.7% | 73.5% | 74.2% | 188 | 182 | 0 | 6 | — |
| 22375 | a5p2 | no | 308 | — | 3.9% | 3.6% | 186 | 9 | 0 | fewer than 5 | 1 (correct) |
| 22377 | a5p2 | no | 306 | — | 2.9% | 48.0% | 185 | 146 | 0 | 39 | exemplar reading |
| 22252 | a1p7 | yes | 306 | 66.7% | 94.8% | 98.7% | 100 | 99 | fewer than 5 | 0 | 2 (correct) |
| 22251 | a1p7 | yes | 307 | 69.7% | 93.5% | 98.7% | 89 | 89 | 0 | 0 | 3 (correct) |
| 22299 | a2p6 | no | 308 | 31.5% | 42.9% | 50.6% | 80 | 60 | fewer than 5 | fewer than 5 | 1 (correct) |
| 22388 | a5p4 | yes | 303 | 72.9% | 98.3% | 99.0% | 79 | 79 | 0 | 0 | 2 (correct) |
| 22383 | a5p4 | yes | 307 | 74.6% | 97.7% | 99.3% | 76 | 76 | 0 | 0 | 2 (correct) |
| 22290 | a2p5 | no | 308 | 51.9% | 65.9% | 67.2% | 71 | 52 | 5 | 0 | 3 (correct) |
| 22298 | a2p6 | no | 308 | 39.0% | 40.6% | 43.2% | 68 | 20 | 7 | fewer than 5 | 4 (correct) |
| 22300 | a2p6 | no | 308 | 45.8% | 45.8% | 45.1% | 55 | 20 | 22 | 0 | 3 (correct) |
| 22354 | a4p4 | no | 308 | 62.7% | 70.5% | 71.4% | 52 | 37 | 10 | 0 | 2 (correct) |
| 22323 | a3p4 | no | 304 | 43.8% | 46.4% | 45.7% | 51 | 23 | 17 | 0 | 2 (correct) |
| 22267 | a2p1 | no | 308 | 71.4% | 74.0% | 75.6% | 45 | 27 | 14 | 0 | 2 (correct) |
| 22366 | a4p7 | no | 308 | 90.3% | 91.6% | 91.2% | 45 | 8 | 5 | 0 | 2 (correct) |
| 22246 | a1p6 | no | 308 | 58.1% | 62.0% | 64.6% | 43 | 27 | 7 | 0 | 3 (correct) |
| 22385 | a5p4 | no | 308 | 76.0% | 82.8% | 83.4% | 38 | 29 | 6 | 0 | 2 (correct) |
| 22378 | a5p2 | no | 307 | 67.1% | 66.4% | 68.7% | 34 | 18 | 13 | 0 | 2 (correct) |
| 22324 | a3p4 | no | 304 | 70.1% | 71.7% | 71.1% | 20 | 10 | 6 | 0 | 1 (correct) |
| 22325 | a3p4 | no | 306 | 72.9% | 75.5% | 75.8% | 19 | 14 | fewer than 5 | 0 | 2 (correct) |
| 22266 | a2p1 | no | 308 | 68.5% | 69.5% | 72.1% | 18 | 13 | fewer than 5 | 0 | 3 (correct) |
| 22304 | a2p7 | no | 308 | 87.0% | 84.4% | 84.1% | 17 | fewer than 5 | 13 | 0 | 1 (correct) |
| 22273 | a2p2 | yes | 307 | 95.8% | 99.7% | 99.7% | 12 | 12 | 0 | 0 | 1 (correct) |

With a check-answer button (6 items): correct first saved 67.4%, final 98.2%. Without (18 items): first saved 52.9%, first settled 59.5%, final 63.1%.

Sorted by how many students ended on a different answer from their first. "Most chosen final option" is the option position with the most final choices and its key.

## 2. Items where the data suggests the key or the options are misread

Mechanical rule (the most chosen final option is not keyed, or under 40% correct at final): **22375**: under 40% correct at final (3.6%).

Read against the data (inferred):

- **22377 (key swapped: confirmed by the data).** Students typed what the Teacher Edition exemplar says, not what the authoring key says: in the heavy-and-long blank 156 of 306 final answers are within 10% of 1800, and in the extreme blank 187 are within 10% of 3250; under the literal key (matchTerm) 0 are correct. The exemplar reading should be used. Separately, 55 answers hold blanks carried over from the 22336 fill-in (section 4): a storage problem of the fill-in interactive, not students' readings.
- **22375 (the exact-key rule does not fit the item).** Every option except Bend Fields is keyed, including Hidden Valley Farms; only 79 of 308 students ticked the farms, so the exact-set rule scores 3.6% correct. The Teacher Edition says answers may differ. Recommend scoring this item by the rubric's derived `bend_fields_selected` (the ST-F-022 signal, 23.1% ticked Bend Fields) and treating exact-key correctness as not meaningful. **Owner's call.**
- **22246 with 22249 (the yes/no may be read as "did anything flood?").** 306 students answered 22249; among those who predicted area A, B or D (uphill, per the Teacher Edition), more said their area flooded than did not (section 3). Either many runs flooded those areas, or students read 22249 as "did it flood?". Unit D1 can settle which from the runs; until then 22249 should not be read as a report on the predicted area.
- **22298 (low water level, key: no flooding anywhere).** 43.2% correct at final; 114 students ticked the undeveloped area (gauge 1). B0 found a2p6's authored heavy rain strength was in force, so the key should hold for students who ran the prescribed low-water storm; whether these students' own runs flooded gauge 1 is a run question for D1 (run-dependent). Not a misread key on present evidence, but the item with the largest gap between key and choices.
- **22323 (flood duration, past against now).** 45.7% chose "longer now"; about a quarter each chose "same duration" and "longer in the past". The difference in duration between the given snapshot and the student's run may be small in the model; fewer than 5 development answers (C0b) said in words that the durations were about the same. Check the logged run durations (B1) before reading the other options as misconceptions.
- **22366 (where to put levees at gauge 1; ruled by the owner, k3, 2026-12-05).** "Both sides" (140) is chosen about as often as the keyed Retirement Village side (141). With enough levees, protecting both banks is a defensible design (the open answers 22367 show many such students reasoning about both sides); the key encodes the Teacher Edition's point that the park is uninhabited and should take the water. This document flagged it for the owner; the owner ruled "Both sides" a defensible design (answer "Treat as defensible"), and 22366 is now scored under the reading `owner-k3` (options 2 and 3 correct): 91.2% correct at final. Option 3 still carries no claim indication.
- **22300 and 22304** move in both directions (22300: 20 wrong→right against 22 right→wrong; 22304: 13 students moved from yes to no). Nothing suggests a misread key; these are the items where students changed their minds against the key most often.
- **22251** (feedback says about 2000 acres, key 1400): no sign of the contradiction in the choices; 98.7% end on the key (check-answer item).

## 3. Pairs and certainty ratings (final answers)

| Pair | Result | students with both (n) |
|---|---|---|
| 22298 with 22299 (areas flooding at low vs high water level) | same areas chosen at both: 29 (MC-F-start-water-irrelevant shown, ST-F-011 denied); more areas at high, low set contained in high set: 217 (ST-F-011 asserted); other: 62 | 308 |
| 22246 with 22249 (prediction, then "did it flood?") | predicted C and said yes: 178; predicted C and said no (pair_flag predicted-C-reported-not-flooded, inconsistent with the model): 20; predicted A, B or D and said no (the expected surprise): 20; predicted A, B or D and said yes: 88 | 306 |

**22328 certainty (about the time period chosen in 22325), against 22325 correct**

| Rating at final | students (n) | with the paired keyed item (n) | paired item correct (n) | correct % |
|---|---|---|---|---|
| Very certain | 175 | 175 | 152 | 86.9% |
| Somewhat certain | 94 | 94 | 66 | 70.2% |
| Somewhat uncertain | 25 | 25 | 7 | 28.0% |
| Very uncertain | 11 | 11 | 7 | 63.6% |

**22369 certainty (that levees minimised risk), against 22366 correct**

| Rating at final | students (n) | with the paired keyed item (n) | paired item correct (n) | correct % |
|---|---|---|---|---|
| Very certain | 81 | 81 | 75 | 92.6% |
| Somewhat certain | 145 | 145 | 136 | 93.8% |
| Somewhat uncertain | 51 | 51 | 41 | 80.4% |
| Very uncertain | 30 | 30 | 28 | 93.3% |

**22259 certainty (about the likelihood of flooding in these areas; its paired yes/no 22257 is not a coded item)**

| Rating at final | students (n) |
|---|---|
| Very certain | 154 |
| Somewhat certain | 119 |
| Somewhat uncertain | 25 |
| Very uncertain | 9 |

The certainty ratings' own first-to-final distributions are in section 4. Whether a rating is justified is read in the paired open answers (22260, 22329, 22370), coded in C1 proper.

## 4. Per item

### 22246 (a1p6, multiple choice; correctness mode `key`)

Prompt (curriculum text): Look at the map and make a prediction. If there was a large rain storm, and the river water began to rise, which area on the map do you think is likely to flood first?

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | A | incorrect | ST-F-001 denied (partial) | 18 | 5.8% | 13 | 4.2% |
| 2 | B | incorrect | ST-F-001 denied (partial) | 49 | 15.9% | 43 | 14.0% |
| 3 | C | correct | ST-F-001 asserted (direct) | 179 | 58.1% | 199 | 64.6% |
| 4 | D | incorrect | ST-F-001 denied (partial) | 62 | 20.1% | 53 | 17.2% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 179 | 58.1% | 199 | 64.6% |
| incorrect | 129 | 41.9% | 109 | 35.4% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 49 of 308 students chose more than one answer across their saved versions; 43 ended on a different answer from their first. Of those: wrong→right 27, right→wrong 7, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

### 22249 (a1p7, multiple choice; correctness mode `no-key`)

Prompt (curriculum text): Run the model and watch the area along the river. Did the area you predicted on the prior page flood in the model?

Denominator: 306 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Yes | no-key | — | 257 | 84.0% | 266 | 86.9% |
| 2 | No | no-key | EXP-F-surprising-outcome experience (partial) | 49 | 16.0% | 40 | 13.1% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


No key (SCHEME section 11). 19 of 306 students chose more than one answer across their versions; 15 ended on a different answer from their first.

- Run-dependent: scored against the prescribed set-up (Silverton; heavy, long, medium.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22251 (a1p7, multiple choice; correctness mode `key`)

Prompt (curriculum text): Examine the graph. What is the maximum total area flooded?

Denominator: 307 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | 1000acres | incorrect | MC-F-graph-map-reading shown (partial) | 13 | 4.2% | fewer than 5 | — |
| 2 | 1200 acres | incorrect | MC-F-graph-map-reading shown (partial) | 30 | 9.8% | fewer than 5 | — |
| 3 | 1400 acres | correct | ST-F-003 asserted (direct) | 214 | 69.7% | 303 | 98.7% |
| 4 | 1600 acres | incorrect | MC-F-graph-map-reading shown (partial) | 50 | 16.3% | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 214 | 69.7% | 303 | 98.7% |
| incorrect | 93 | 30.3% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 89 of 307 students chose more than one answer across their saved versions; 89 ended on a different answer from their first. Of those: wrong→right 89, right→wrong 0, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: the keyed option's feedback says "around 2000 acres", contradicting the key (1400) (A1 section 1).

- Authoring flag from the rubric: question-mark URL key on a1p7 (`&?veryLongStorm=false`, A1 section 4 item 1).

- Run-dependent: scored against the prescribed set-up (Silverton; heavy rain, long storm, medium starting water level.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22252 (a1p7, multiple choice; correctness mode `key`)

Prompt (curriculum text): Examine the graph. Approximately how many days did Silverton experience flooding?

Denominator: 306 of 308 students with a final answer; 29 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | 2 days | incorrect | MC-F-graph-map-reading shown (partial); MC-F-floods-stop-with-rain shown (loose) | 52 | 17.0% | fewer than 5 | — |
| 2 | 4 days | correct | ST-F-003 asserted (partial) | 204 | 66.7% | 302 | 98.7% |
| 3 | 6 days | incorrect | MC-F-graph-map-reading shown (partial) | 35 | 11.4% | fewer than 5 | — |
| 4 | 8 days | incorrect | MC-F-graph-map-reading shown (partial) | 15 | 4.9% | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 204 | 66.7% | 302 | 98.7% |
| incorrect | 102 | 33.3% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 101 of 306 students chose more than one answer across their saved versions; 100 ended on a different answer from their first. Of those: wrong→right 99, right→wrong fewer than 5, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark URL key on a1p7 (`&?veryLongStorm=false`, A1 section 4 item 1).

- Run-dependent: scored against the prescribed set-up (Silverton; heavy, long, medium.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22259 (a1p8, multiple choice; correctness mode `no-key`)

Prompt (curriculum text): How certain are you about the likelihood of flooding in these areas?

Denominator: 307 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Very certain | no-key | — | 157 | 51.1% | 154 | 50.2% |
| 2 | Somewhat certain | no-key | — | 115 | 37.5% | 119 | 38.8% |
| 3 | Somewhat uncertain | no-key | — | 27 | 8.8% | 25 | 8.1% |
| 4 | Very uncertain | no-key | — | 8 | 2.6% | 9 | 2.9% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


No key (SCHEME section 11). 28 of 307 students chose more than one answer across their versions; 24 ended on a different answer from their first.

### 22266 (a2p1, multiple choice; correctness mode `key`)

Prompt (curriculum text): Run the model selecting heavy rain and a long duration storm. (Keep the Starting Water Level at medium.) What is the maximum number of acres flooded during the storm?

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | About 600 acres | incorrect | MC-F-graph-map-reading shown (partial) | 23 | 7.5% | 20 | 6.5% |
| 2 | About 1000 acres | incorrect | MC-F-graph-map-reading shown (partial) | 33 | 10.7% | 29 | 9.4% |
| 3 | About 1400 acres | correct | ST-F-003 asserted (direct) | 211 | 68.5% | 222 | 72.1% |
| 4 | About 1800 acres | incorrect | MC-F-graph-map-reading shown (partial) | 41 | 13.3% | 37 | 12.0% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 211 | 68.5% | 222 | 72.1% |
| incorrect | 97 | 31.5% | 86 | 27.9% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 20 of 308 students chose more than one answer across their saved versions; 18 ended on a different answer from their first. Of those: wrong→right 13, right→wrong fewer than 5, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silverton; heavy, long, medium.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22267 (a2p1, multiple choice; correctness mode `key-two-readings`)

Prompt (curriculum text): Do other combinations of Amount of Rain and Storm Duration cause flooding? Which of these scenarios results in flooding?

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Light rain with a very long duration | incorrect | MC-F-long-storm-always-floods shown (direct); ST-F-008 denied (partial) | 30 | 9.7% | 24 | 7.8% |
| 2 | Medium amount of rain with a long duration | correct | ST-F-008 asserted (direct) | 220 | 71.4% | 233 | 75.6% |
| 3 | Heavy rain with a short duration | incorrect | MC-F-heavy-rain-always-floods shown (direct); ST-F-008 denied (partial) | 43 | 14.0% | 34 | 11.0% |
| 4 | None of these scenarios produce a flood | incorrect | ST-F-008 denied (loose) | 15 | 4.9% | 17 | 5.5% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 220 | 71.4% | 233 | 75.6% |
| incorrect | 88 | 28.6% | 75 | 24.4% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 49 of 308 students chose more than one answer across their saved versions; 45 ended on a different answer from their first. Of those: wrong→right 27, right→wrong 14, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

Reading `runnable-only`: 24 of 308 final answers chose option 1 (a storm a2p1 does not offer), recorded as an untested belief rather than a reading of a run.

- Authoring flag from the rubric: option 1 and the hint name a storm (Very Long) that a2p1 does not offer (A1 section 1); each hinted run also changes both settings at once.

- Run-dependent: scored against the prescribed set-up (Silverton; medium water level; three scenarios named in the hint.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22273 (a2p2, multiple choice; correctness mode `key`)

Prompt (curriculum text): Which flood is more likely to occur?

Denominator: 307 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | 10-year flood | correct | ST-F-037 asserted (partial); ST-F-041 asserted (partial) | 294 | 95.8% | 306 | 99.7% |
| 2 | 500-year flood | incorrect | MC-F-100yr-schedule shown (partial); MC-R-format-longer-likelier shown (loose); ST-F-037 denied (partial); ST-F-041 denied (partial) | 13 | 4.2% | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 294 | 95.8% | 306 | 99.7% |
| incorrect | 13 | 4.2% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 13 of 307 students chose more than one answer across their saved versions; 12 ended on a different answer from their first. Of those: wrong→right 12, right→wrong 0, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

### 22290 (a2p5, multiple choice; correctness mode `key`)

Prompt (curriculum text): Which of the following occurs when rain falls?

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | The water table level near the river increases | incorrect | MC-F-groundwater-lake shown (loose) | 59 | 19.2% | 32 | 10.4% |
| 2 | The water table level in the river increases | incorrect | MC-F-rain-only-in-river shown (partial) | 52 | 16.9% | 46 | 14.9% |
| 3 | The water table both near and in the river increases | correct | — | 160 | 51.9% | 207 | 67.2% |
| 4 | The water table level in the river decreases | incorrect | — | 20 | 6.5% | 13 | 4.2% |
| 5 | The water table both near and in the river decreases | incorrect | — | 17 | 5.5% | 10 | 3.2% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 160 | 51.9% | 207 | 67.2% |
| incorrect | 148 | 48.1% | 101 | 32.8% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 74 of 308 students chose more than one answer across their saved versions; 71 ended on a different answer from their first. Of those: wrong→right 52, right→wrong 5, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

### 22298 (a2p6, multiple choice, select all that apply; correctness mode `key`)

Prompt (curriculum text): When the starting water level is low , which area(s) are likely to flood? Select all that apply.

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | incorrect | — | 113 | 36.7% | 114 | 37.0% |
| 2 | Hidden Valley Farm (gauge 2) | incorrect | — | 56 | 18.2% | 58 | 18.8% |
| 3 | Near the edge of the town of Silverton (gauge 3) | incorrect | — | 81 | 26.3% | 80 | 26.0% |
| 4 | No flooding occurs anywhere. | correct | ST-F-011 asserted (partial) | 129 | 41.9% | 145 | 47.1% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |

Select-all item: an option's count is the students who ticked it, so a column sums to more than the denominator.

| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 120 | 39.0% | 133 | 43.2% |
| partially-correct | 9 | 2.9% | 12 | 3.9% |
| incorrect | 179 | 58.1% | 163 | 52.9% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 75 of 308 students chose more than one answer across their saved versions; 68 ended on a different answer from their first. Of those: wrong→right 20, right→wrong 7, wrong→wrong fewer than 5, other changes within the same correctness level 39. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2).

- Run-dependent: scored against the prescribed set-up (Silverton; heavy rain, medium storm, low starting water level.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22299 (a2p6, multiple choice, select all that apply; correctness mode `key`)

Prompt (curriculum text): When the starting water level is high , which area(s) are likely to flood? Select all that apply.

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | correct | ST-F-011 asserted (partial) | 220 | 71.4% | 234 | 76.0% |
| 2 | Hidden Valley Farm (gauge 2) | correct | ST-F-011 asserted (partial) | 181 | 58.8% | 221 | 71.8% |
| 3 | Near the edge of the town of Silverton (gauge 3) | correct | ST-F-011 asserted (partial) | 170 | 55.2% | 227 | 73.7% |
| 4 | No flooding occurs anywhere. | incorrect | MC-F-start-water-irrelevant shown (partial) | 22 | 7.1% | 17 | 5.5% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |

Select-all item: an option's count is the students who ticked it, so a column sums to more than the denominator.

| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 97 | 31.5% | 156 | 50.6% |
| partially-correct | 201 | 65.3% | 143 | 46.4% |
| incorrect | 10 | 3.2% | 9 | 2.9% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 82 of 308 students chose more than one answer across their saved versions; 80 ended on a different answer from their first. Of those: wrong→right 60, right→wrong fewer than 5, wrong→wrong fewer than 5, other changes within the same correctness level 17. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2).

- Run-dependent: scored against the prescribed set-up (Silverton; heavy rain, medium storm, high starting water level.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22300 (a2p6, multiple choice; correctness mode `key`)

Prompt (curriculum text): Which area would be at the highest risk of flood damage when the water level is medium ? Remember to check the water level at all three gauges! Consider both the likelihood of flooding and the damage flooding can cause …

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Undeveloped area (gauge 1) | incorrect | MC-R-risk-is-flood-size-only shown (direct); ST-F-013 denied (partial) | 84 | 27.3% | 92 | 29.9% |
| 2 | Hidden Valley Farm (gauge 2) | incorrect | — | 56 | 18.2% | 50 | 16.2% |
| 3 | Near the edge of the town of Silverton (gauge 3) | correct | ST-F-013 asserted (direct); ST-F-022 asserted (partial) | 141 | 45.8% | 139 | 45.1% |
| 4 | No flooding risk anywhere. | incorrect | — | 27 | 8.8% | 27 | 8.8% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 141 | 45.8% | 139 | 45.1% |
| incorrect | 167 | 54.2% | 169 | 54.9% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 65 of 308 students chose more than one answer across their saved versions; 55 ended on a different answer from their first. Of those: wrong→right 20, right→wrong 22, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark URL keys and a line break on a2p6 (A1 section 4 items 1 and 2).

- Run-dependent: scored against the prescribed set-up (Silverton; heavy, medium storm, medium starting water level.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22303 (a2p7, multiple choice, select all that apply; correctness mode `key`)

Prompt (curriculum text): What could have caused the Turkey River to flood to a 500 year level four times in 27 years? Check all that apply.

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | The area received higher than normal amounts of rain | correct | ST-F-026 asserted (partial) | 263 | 85.4% | 301 | 97.7% |
| 2 | The topography of the area changed | incorrect | — | 86 | 27.9% | 12 | 3.9% |
| 3 | The water table was higher than normal | correct | ST-F-011 asserted (partial); ST-F-034 asserted (loose) | 166 | 53.9% | 299 | 97.1% |
| 4 | The weather was much colder in the years of bad flooding | incorrect | — | 60 | 19.5% | 9 | 2.9% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |

Select-all item: an option's count is the students who ticked it, so a column sums to more than the denominator.

| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 77 | 25.0% | 289 | 93.8% |
| partially-correct | 213 | 69.2% | 15 | 4.9% |
| incorrect | 18 | 5.8% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 227 of 308 students chose more than one answer across their saved versions; 226 ended on a different answer from their first. Of those: wrong→right 212, right→wrong 0, wrong→wrong fewer than 5, other changes within the same correctness level 10. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

### 22304 (a2p7, multiple choice; correctness mode `key`)

Prompt (curriculum text): Based on the number of large floods in the recent past, do you think it is likely that the Turkey River will have another 500 year flood soon?

Denominator: 308 of 308 students with a final answer; 30 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Yes | correct | ST-F-037 asserted (direct) | 268 | 87.0% | 259 | 84.1% |
| 2 | No | incorrect | MC-F-100yr-schedule shown (direct); MC-R-event-due shown (direct); ST-F-037 denied (direct) | 40 | 13.0% | 49 | 15.9% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 268 | 87.0% | 259 | 84.1% |
| incorrect | 40 | 13.0% | 49 | 15.9% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 19 of 308 students chose more than one answer across their saved versions; 17 ended on a different answer from their first. Of those: wrong→right fewer than 5, right→wrong 13, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

### 22323 (a3p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the flooding duration ( number of days flooded ) change between the two maps?

Denominator: 304 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Flooding occurs for a longer duration in the past | incorrect | PROV-C9 denied (partial) | 89 | 29.3% | 80 | 26.3% |
| 2 | Flooding occurs for a longer duration now | correct | PROV-C9 asserted (direct); ST-F-014 asserted (partial) | 133 | 43.8% | 139 | 45.7% |
| 3 | Flooding occurs for the same duration now and in the past | incorrect | MC-F-flood-size-fixed-by-storm shown (direct) | 78 | 25.7% | 82 | 27.0% |
| 4 | No flooding occurs at both times | incorrect | MC-F-graph-map-reading shown (loose) | fewer than 5 | — | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | fewer than 5 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 133 | 43.8% | 139 | 45.7% |
| incorrect | 171 | 56.3% | 164 | 53.9% |
| off-topic-or-blank | 0 | 0.0% | fewer than 5 | — |

Changes: 59 of 304 students chose more than one answer across their saved versions; 51 ended on a different answer from their first. Of those: wrong→right 23, right→wrong 17, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silver City; heavy, long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22324 (a3p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the number of acres flooded change between the two?

Denominator: 304 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | More areas flooded now than the past | correct | ST-F-014 asserted (direct) | 213 | 70.1% | 216 | 71.1% |
| 2 | Less areas flooded now than the past | incorrect | ST-F-014 denied (direct) | 43 | 14.1% | 41 | 13.5% |
| 3 | Flooded areas remain the same between now and the past | incorrect | MC-F-flood-size-fixed-by-storm shown (direct); ST-F-014 denied (direct) | 40 | 13.2% | 38 | 12.5% |
| 4 | No areas flooded now and in the past | incorrect | — | 8 | 2.6% | 8 | 2.6% |
| — | (nothing chosen) |  |  | 0 |  | fewer than 5 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 213 | 70.1% | 216 | 71.1% |
| incorrect | 91 | 29.9% | 87 | 28.6% |
| off-topic-or-blank | 0 | 0.0% | fewer than 5 | — |

Changes: 24 of 304 students chose more than one answer across their saved versions; 20 ended on a different answer from their first. Of those: wrong→right 10, right→wrong 6, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silver City; heavy, long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22325 (a3p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Based on the model run for Silver City and Silverton, during which time would people be at a greater risk of flood damage?

Denominator: 306 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | People living in Silverton in the past | incorrect | ST-F-014 denied (loose) | 53 | 17.3% | 43 | 14.1% |
| 2 | People living in Silver City now | correct | ST-F-013 asserted (partial); ST-F-014 asserted (partial) | 223 | 72.9% | 232 | 75.8% |
| 3 | Same risks at both times | incorrect | MC-F-flood-size-fixed-by-storm shown (loose) | 23 | 7.5% | 24 | 7.8% |
| 4 | No risk at all at both times | incorrect | — | 7 | 2.3% | 6 | 2.0% |
| — | (nothing chosen) |  |  | 0 |  | fewer than 5 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 223 | 72.9% | 232 | 75.8% |
| incorrect | 83 | 27.1% | 73 | 23.9% |
| off-topic-or-blank | 0 | 0.0% | fewer than 5 | — |

Changes: 20 of 306 students chose more than one answer across their saved versions; 19 ended on a different answer from their first. Of those: wrong→right 14, right→wrong fewer than 5, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silver City; heavy, long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22328 (a3p4, multiple choice; correctness mode `no-key`)

Prompt (curriculum text): How certain are you that the people living in the time period that you chose in Question 14 are likely to experience a greater risk of flood damage?

Denominator: 306 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Very certain | no-key | — | 170 | 55.6% | 175 | 57.2% |
| 2 | Somewhat certain | no-key | — | 96 | 31.4% | 94 | 30.7% |
| 3 | Somewhat uncertain | no-key | — | 29 | 9.5% | 25 | 8.2% |
| 4 | Very uncertain | no-key | — | 11 | 3.6% | 11 | 3.6% |
| — | (nothing chosen) |  |  | 0 |  | fewer than 5 |  |


No key (SCHEME section 11). 18 of 306 students chose more than one answer across their versions; 18 ended on a different answer from their first.

- Authoring flag from the rubric: the prompt says "Question 14", which does not match the file order (A1 section 1); it plainly means 22325.

### 22336 (a3p6, fill in; correctness mode `key`)

Prompt (curriculum text): While any one factor in the Flood Diamond could cause a flood, what combination of conditions would produce the most extreme floods? Fill in the blanks with high or low . Precipitation must be [blank-1]. Level of terrai…

Denominator: 306 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| Correctness (four blanks: high, low, low, high) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 45 | 14.7% | 227 | 74.2% |
| partially-correct | 217 | 70.9% | 54 | 17.6% |
| incorrect | 44 | 14.4% | 25 | 8.2% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

| Blank | Key | key word (n) | opposite word (n) | empty (n) | other text (n) |
|---|---|---|---|---|---|
| [blank-1] precipitation | high | 271 | 10 | 0 | 25 |
| [blank-2] level of terrain | low | 268 | 13 | 0 | 25 |
| [blank-3] permeability | low | 252 | 29 | fewer than 5 | 24 |
| [blank-4] water table | high | 250 | 33 | fewer than 5 | 22 |

21 of 306 final answers have words other than high or low in all four blanks (other text, numbers, or words that belong to another question; see the 22377 note on carried-over blanks). The rubric does not auto-accept near-synonyms ("flat" for terrain); the other-text cells are where those would be.

Changes in correctness level, first non-empty version against final: 188 of 306; wrong→right 182, right→wrong 0, between the two wrong levels 6. (Versions of a fill-in include half-typed states, so a first version is often incomplete: see C1-text-sizing.md on telling revisions from typing.)

### 22354 (a4p4, multiple choice; correctness mode `key-two-readings`)

Prompt (curriculum text): Which side of the Flood Diamond does building a levee change the most around the river?

Denominator: 308 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | It changes the precipitation that falls into the area | incorrect | — | 23 | 7.5% | 10 | 3.2% |
| 2 | It changes the topography around the river | correct | ST-F-036 asserted (direct); ST-F-019 asserted (partial) | 193 | 62.7% | 220 | 71.4% |
| 3 | It changes the permeability near the river | incorrect | — | 44 | 14.3% | 30 | 9.7% |
| 4 | It changes the water table of the area | incorrect | — | 48 | 15.6% | 48 | 15.6% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 193 | 62.7% | 220 | 71.4% |
| incorrect | 115 | 37.3% | 88 | 28.6% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 56 of 308 students chose more than one answer across their saved versions; 52 ended on a different answer from their first. Of those: wrong→right 37, right→wrong 10, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

Second reading (`teacher-edition`: topography, permeability or water table acceptable): correct at first 285 (92.5%), at final 298 (96.8%) of 308.

- Authoring flag from the rubric: key narrower than the Teacher Edition (A1 section 1).

### 22366 (a4p7, multiple choice; correctness mode `key-two-readings`)

Prompt (curriculum text): Gauge 1 is installed on the river between Waterwork Park and Retirement Village. Where should the levees be built?

Denominator: 308 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Side of Waterwork Park | incorrect | MC-R-risk-is-flood-size-only shown (loose) | 18 | 5.8% | 17 | 5.5% |
| 2 | Side of Retirement Village | correct | ST-F-022 asserted (direct); ST-F-013 asserted (partial) | 144 | 46.8% | 141 | 45.8% |
| 3 | Both sides | correct (literal key: incorrect) | — | 134 | 43.5% | 140 | 45.5% |
| 4 | No levees are needed | incorrect | — | 12 | 3.9% | 10 | 3.2% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 278 | 90.3% | 281 | 91.2% |
| incorrect | 30 | 9.7% | 27 | 8.8% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 49 of 308 students chose more than one answer across their saved versions; 45 ended on a different answer from their first. Of those: wrong→right 8, right→wrong 5, wrong→wrong 0, other changes within the same correctness level 32. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

Scored under the reading `owner-k3` (the owner's ruling of 2026-12-05: options 2 and 3 correct). The Key column gives that reading, with the literal key where it differs; the literal key's figures are in the note "Rescored 2026-12-05" at the top.

- Authoring flag from the rubric: key narrower than a defensible design: with enough levees, protecting both banks is defensible (C1-keyed-items.md section 2 flagged it; the owner ruled k3, 2026-12-05).

- Run-dependent: scored against the prescribed set-up (Silver City; heavy, long, medium.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22369 (a4p7, multiple choice; correctness mode `no-key`)

Prompt (curriculum text): How certain are you that levees minimized risks of flood damages in this area?

Denominator: 307 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Very certain | no-key | — | 86 | 28.0% | 81 | 26.4% |
| 2 | Somewhat certain | no-key | — | 141 | 45.9% | 145 | 47.2% |
| 3 | Somewhat uncertain | no-key | — | 51 | 16.6% | 51 | 16.6% |
| 4 | Very uncertain | no-key | — | 29 | 9.4% | 30 | 9.8% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


No key (SCHEME section 11). 23 of 307 students chose more than one answer across their versions; 22 ended on a different answer from their first.

### 22375 (a5p2, multiple choice, select all that apply; correctness mode `key`)

Prompt (curriculum text): In an extreme rainfall event, many places will flood. Which of the following places, if they flooded, are likely to impact the most people? Check all that apply.

Denominator: 308 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Hospital | correct | — | 249 | 80.8% | 276 | 89.6% |
| 2 | Bend Elementary | correct | — | 160 | 51.9% | 237 | 76.9% |
| 3 | Airport | correct | — | 137 | 44.5% | 218 | 70.8% |
| 4 | Retirement Village | correct | — | 150 | 48.7% | 260 | 84.4% |
| 5 | Bend Fields | incorrect | ST-F-022 denied (loose) | 54 | 17.5% | 71 | 23.1% |
| 6 | Hidden Valley Farms | correct | — | 48 | 15.6% | 79 | 25.6% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |

Select-all item: an option's count is the students who ticked it, so a column sums to more than the denominator.

| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | fewer than 5 | — | 11 | 3.6% |
| partially-correct | 302 | 98.1% | 295 | 95.8% |
| incorrect | fewer than 5 | — | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 188 of 308 students chose more than one answer across their saved versions; 186 ended on a different answer from their first. Of those: wrong→right 9, right→wrong 0, wrong→wrong fewer than 5, other changes within the same correctness level 175. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

Derived `bend_fields_selected` (the rubric's ST-F-022 signal): 71 of 308 final answers (23.1%) ticked Bend Fields.

### 22377 (a5p2, fill in; correctness mode `key-two-readings`)

Prompt (curriculum text): Record the number of acres flooded in each experiment. In the heavy and long rainfall experiment, [blank-1] acres were flooded. In the extreme and very long rainfall experiment, [blank-2] acres were flooded.

Denominator: 306 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| Correctness at final | reading `exemplar` (n) | exemplar % | reading `matchTerm` (n) | matchTerm % | exemplar at first version (n) |
|---|---|---|---|---|---|
| correct | 147 | 48.0% | 0 | 0.0% | fewer than 5 |
| partially-correct | 49 | 16.0% | 5 | 1.6% | 136 |
| incorrect | 110 | 35.9% | 301 | 98.4% | 169 |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% | 0 |

| Blank | sentence | parsed a number (n) | q1 | median | q3 | within 10% of 1800 (n) | within 10% of 3250 (n) |
|---|---|---|---|---|---|---|---|
| [blank-1] | heavy and long | 234 | 1400 | 1800 | 1800 | 156 | fewer than 5 |
| [blank-2] | extreme and very long | 232 | 3200 | 3250 | 3300 | fewer than 5 | 187 |

Derived `order` at final: blank2-greater (the extreme storm flooded more: ST-F-026 asserted) 218, blank1-greater 6, equal 6, unparsed 76, of 306.

**Carried-over blanks (data problem, measured):** in 55 of 306 final answers at least one blank holds exactly the text the same student typed in the same-numbered blank of the 22336 fill-in (mostly the words high or low, which make no sense as acres). Both fill-ins name their blanks `[blank-1]`, `[blank-2]`, ..., and the stored state looks shared between them for these students. These answers are scored as they stand (mostly unparsed or incorrect under both readings); they should not be read as students' acre readings.

- Authoring flag from the rubric: fill-in key looks swapped (A1 section 1).

- Run-dependent: scored against the prescribed set-up (Silver City; run 1 heavy, long, high; run 2 extreme, very long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22378 (a5p2, multiple choice; correctness mode `key`)

Prompt (curriculum text): How many days did the Silver City area stay flooded in each rainfall experiment?

Denominator: 307 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | 1 day vs. more than 5 days | incorrect | MC-F-floods-stop-with-rain shown (partial) | 58 | 18.9% | 48 | 15.6% |
| 2 | 4 days vs. more than 11 days | correct | ST-F-026 asserted (direct); ST-F-032 asserted (partial) | 206 | 67.1% | 211 | 68.7% |
| 3 | 6 days vs. more than 15 days | incorrect | MC-F-graph-map-reading shown (loose) | 43 | 14.0% | 48 | 15.6% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 206 | 67.1% | 211 | 68.7% |
| incorrect | 101 | 32.9% | 96 | 31.3% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 42 of 307 students chose more than one answer across their saved versions; 34 ended on a different answer from their first. Of those: wrong→right 18, right→wrong 13, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silver City; heavy, long, high; then extreme, very long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22383 (a5p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Examine the graphs for both maps. Which map was flooded for a longer amount of time (number of days)?

Denominator: 307 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Silver City Map | incorrect | PROV-C9 denied (partial) | 40 | 13.0% | fewer than 5 | — |
| 2 | Silver Metropolis Map | correct | PROV-C9 asserted (direct); ST-F-027 asserted (partial) | 229 | 74.6% | 305 | 99.3% |
| 3 | Both maps were flooded for the same amount of time | incorrect | MC-F-flood-size-fixed-by-storm shown (direct) | 38 | 12.4% | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 229 | 74.6% | 305 | 99.3% |
| incorrect | 78 | 25.4% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 77 of 307 students chose more than one answer across their saved versions; 76 ended on a different answer from their first. Of those: wrong→right 76, right→wrong 0, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark `?rainStrength` on a5p4 (A1 section 4 item 1).

- Run-dependent: scored against the prescribed set-up (Silver Metropolis; heavy, long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22385 (a5p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Based on the model run for Silver Metropolis compared to Silver City, who would be at a greater risk of flood damage?

Denominator: 308 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | People living in Silver City currently | incorrect | ST-F-027 denied (loose) | 48 | 15.6% | 30 | 9.7% |
| 2 | People living in Silver Metropolis in the future | correct | ST-F-013 asserted (partial); ST-F-027 asserted (partial) | 234 | 76.0% | 257 | 83.4% |
| 3 | Same risks at both times | incorrect | MC-F-flood-size-fixed-by-storm shown (loose) | 20 | 6.5% | 14 | 4.5% |
| 4 | No risk at all at both times | incorrect | — | 6 | 1.9% | 7 | 2.3% |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 234 | 76.0% | 257 | 83.4% |
| incorrect | 74 | 24.0% | 51 | 16.6% |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 40 of 308 students chose more than one answer across their saved versions; 38 ended on a different answer from their first. Of those: wrong→right 29, right→wrong 6, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Run-dependent: scored against the prescribed set-up (Silver Metropolis; heavy, long, high.); whether a "wrong" choice matches the student's own run is unit D1's check.

### 22388 (a5p4, multiple choice; correctness mode `key`)

Prompt (curriculum text): Examine the graphs for both maps. Which map shows flooding over a larger area (number of acres flooded)?

Denominator: 303 of 308 students with a final answer; fewer than 5 of them have no saved version in `history` (the final is their only version).

| # | Option | Key | Indicates (rubric) | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|---|---|---|
| 1 | Silver City Map | incorrect | ST-F-027 denied (direct) | 37 | 12.2% | fewer than 5 | — |
| 2 | Silver Metropolis Map | correct | ST-F-027 asserted (direct) | 221 | 72.9% | 300 | 99.0% |
| 3 | Both maps were flooded over the same amount of area | incorrect | MC-F-flood-size-fixed-by-storm shown (direct); ST-F-027 denied (direct) | 45 | 14.9% | fewer than 5 | — |
| — | (nothing chosen) |  |  | 0 |  | 0 |  |


| Correctness | first version (n) | first % | final (n) | final % |
|---|---|---|---|---|
| correct | 221 | 72.9% | 300 | 99.0% |
| incorrect | 82 | 27.1% | fewer than 5 | — |
| off-topic-or-blank | 0 | 0.0% | 0 | 0.0% |

Changes: 79 of 303 students chose more than one answer across their saved versions; 79 ended on a different answer from their first. Of those: wrong→right 79, right→wrong 0, wrong→wrong 0. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)

- Authoring flag from the rubric: question-mark `?rainStrength` on a5p4 (A1 section 4 item 1).

- Run-dependent: scored against the prescribed set-up (Silver Metropolis; heavy, long, high; against the given Silver City snapshot.); whether a "wrong" choice matches the student's own run is unit D1's check.

## 5. Known weaknesses

- "First saved version" is the first save the history holds. Students who answered before history was kept, or whose first click was not saved, start later; a final with no history row is its own first version.
- A change of choice is not shown to be a considered revision: some are mis-clicks corrected within seconds. C1-text-sizing.md proposes the rule for telling revisions apart (it applies to these items as well).
- Run-dependent items are scored against the prescribed set-up, not the student's own runs (unit D1 joins the runs). Where students' runs did not follow the set-up, "wrong" may be a correct reading of a different run.
- Option text in the tables is the authoring's (curriculum text), shortened.
