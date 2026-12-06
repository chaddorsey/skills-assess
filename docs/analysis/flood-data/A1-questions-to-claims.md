# A1: the flood module's questions against our flood framework

Plan 015, unit A1. Written 2026-12-05 by the A1 agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`,
branch `flood-chooser`. **No student data was used.** The inputs are the authoring snapshot of sequence 678 (curriculum
text), the teacher materials, our flood store and the page table. Every mapping below is **inferred** (our reading of
curriculum text against our store). It is not measured and not coded. Nothing in `docs/pedagogy/store/` was changed. Every
framework change in section 6 is a **proposal for the owner** and has not been applied.

Machine-readable form: `tools/flood-data/question-map.json`, built and checked by
`tools/flood-data/build-question-map.mjs` (run it from the repository root; `--check` exits 1 on any failure). The
tables in sections 1 to 3 are printed from that file.

## Sources and the authoring copy used

- **Authoring.** The brief names `docs/research/sequence_678.json` and `activity_12807..12811.json`. **Those paths do not
  exist in this repository.** The repository's copy of the authoring is `docs/sims/flooding-model/inputs/concord-sequence-678.json`
  (committed 2026-11-30 in `b6df0f4`), from which `docs/pedagogy/flooding-model/PAGES.md` and the page table were
  generated. The data folder's `authoring/sequence_678.json` (fetched 2026-12-05) is **identical to it**: equal as parsed
  JSON, with the same byte size (797,744). Each `authoring/activity_<id>.json` equals the matching activity inside the
  sequence file in every key except `position`, which only the sequence adds. So it does not matter which copy is newer:
  the authoring did not change between 2026-11-30 and 2026-12-05. The build script reads the repository copy by default.
  With `--authoring` pointed at the data-folder copy it produces the same map, differing only in the recorded source path.
- **Teacher materials read:** the Teacher Edition tips inside the authoring (195 plugin embeddables: window shades and
  question wrappers carrying `correctExplanation`, `distractorsExplanation`, `exemplar` and `teacherTip`); in
  `docs/inputs/teacher/flooding-model/`: the Flood Module Introduction (`gdoc-1isNC…`), the Standards Alignment
  (`gdoc-1jjb3…`), the Summary Table guide (`gdoc-1DOya…`), Teaching Uncertainty and Risk (`gdoc-1IIZ0…`), the
  socioscientific-issues guide (`gdoc-1tfQw…`, opening only) and the hazard-construct learning goals (`gws-14dIf…`,
  flood table F1 to F8); in `docs/inputs/teacher/shared/`: the archived dashboard guide (opening only). From
  `docs/research/pedagogy/`: `3-publications.md` (Pallant et al. 2024, flood, secondary summary only) and
  `5-original-module-background.md` (the learning-goals note and the "28% of students created the necessary phenomena"
  finding). `4-activity-sequence.md` does not mention flood.
- **Store read:** `docs/pedagogy/store/authored/` `statements-flood.json` (ST-F-001..032), `claims-flood.json` (22 claim
  records, 10 "about" records), `misconceptions-flood.json` (26 nodes), `dependencies-flood.json` (17 experiences, 23
  edges), `knowledge-edges-flood.json` (25 edges), `reveal-flood.json`, `gaps-flood.json` (GAP-F-01..14),
  `lesson-flooding-model.json`, and `README.md`. `triads-flood.json`, `guidance-flooding-model.json` and
  `scaffolds-flooding-model.json` were checked for structure only; no mapping here depends on them.
- **Page table:** `packages/contracts/src/sims/flood-page-table.ts` and `apps/activity/src/sims/flooding-model/pages.json`.
  The script imports the page table directly, using Node's type stripping.
- **Data folder (allowed files only):** `ORIENTATION.md` sections 1, 2, 7 and 8, `flood-2517-interactives.csv` and
  `authoring/*.json`. Nothing else under `/Users/chaddorsey/hazbot-data/flood/` was opened.

## Counts

| | |
|---|---|
| `ManagedInteractive` embeddables in the authoring | **171** |
| of which questions | **128**: 62 multiple choice, 53 open response, 11 image question, 2 fill in the blank |
| of which not questions | **43**: 37 `Image Interactive` (pictures with captions) and 6 `Video Player` |
| hidden embeddables, sections or pages | **0** (no `is_hidden` is set anywhere in the five activities) |
| questions by activity | A1 33, A2 26, A3 21, A4 25, A5 23 |
| questions on a Flood Explorer page | 43 (21 MC, 17 OR, 4 IMG, 1 FIB) |
| questions on the page directly after one | 22 (10 MC, 9 OR, 3 IMG) |
| mapped to at least one claim or misconception of ours | **91** (best confidence: 46 direct, 39 partial, 6 loose) |
| "none of ours" | **37** (A1 14, A2 6, A3 6, A4 8, A5 3; 28 MC, 8 OR, 1 IMG) |
| MC questions with a keyed answer | 52 of 62 (6 of them key every option) |
| questions with "check answer" enabled / per-choice feedback / `required` | 22 / 13 / 0 |
| questions carrying a Teacher Edition wrapper | 123 |

**Why 171 and not 128.** The portal's 128 are exactly the four question types. The other 43 `ManagedInteractive`s are
pictures and videos built from the same library-interactive mechanism. **None is hidden.** `flood-2517-interactives.csv`
labels all 171 `kind=question`, so its "question" count includes the 43 non-questions. Its activity and page columns
agree with this extraction for all 128 questions.

**The 25 older question ids.** From ORIENTATION section 7 and 8 alone: the answer files hold 153 distinct
`question_id`s, of which 128 match the current authoring. Section 7 names `managed_interactive_22404` as a fill-in item.
It is not in the current authoring, so it is one of the 25. Its number sits between 22403 and 22405, both on page a5p7,
which suggests (an inference) that an a5p7 fill-in was removed. Section 8 adds that 23 log `interactive_id`s are not in
the snapshot either. Inside the 22229 to 22410 run the authoring has 17 unused numbers: 22283, 22284, 22296, 22302, 22315,
22316, 22321, 22386, 22387, 22391, 22399, 22402, 22404, 22406, 22407, 22408 and 22409. These are only candidates. The
other older ids may lie outside that run, and nothing here says which number was a question. The flood introduction
document's Activity 5 also describes a Climate Central interactive that the current authoring lacks. **Mapping the 25
needs the Student Answers report's prompt row (row 2 of `flood-2517-completers-student-answers.csv`), which is on the
student-data side. A1 did not open it.** ORIENTATION's aside that the report "also has columns such as
`managed_interactive_353043`" cannot refer to an older id: 353043 is current (the a1p1 grade question). The aside
probably illustrates the column naming only.

**Kinds of thinking.** The brief's eight kinds are used, plus five that A1 added where none of the eight fitted:
`explain-consequence` (impacts on people), `judge-risk` (where risk is highest, which combines likelihood and harm),
`rate-certainty`, `pose-question` and `self-report` (the demographic and experience items). Tallies over the 128
(a question can have several kinds): explain-cause 39, interpret-display 34, observe-report 23, recall 13, compare-runs
13, predict 12, judge-risk 12, design-decide 9, explain-consequence 8, self-report 6, rate-certainty 6, opinion-values 5,
pose-question 1.

**Confidence.** *Direct*: an answer to the question would state the claim, or a keyed or wrong option is the claim or
the misconception, and the Teacher Edition exemplar or key confirms it. *Partial*: the answer touches the claim but in a
different form, scope or medium (a photo rather than the model, duration rather than size, a picture rather than a run).
*Loose*: an answer could mention it, but the question does not ask for it.

## 1. Every question

Position on the page is the order of the question embeddables in the authoring file, which is the reading order the
Activity Player shows in practice. Two questions on a1p3 share `position` 2 in the authoring, so the file order breaks
the tie. Placement: **on** means the question shares a page with a Flood Explorer; "after aXpY (+n)" means it comes n
pages after the most recent placement in module order; "—" means no placement precedes it (a1p1 to a1p6). The page's
own Lab water model or video is named where there is one. Options are the authoring's text. Teacher Edition fields
present are listed; their full text, the hints and every placement's parsed URL are in the JSON. The configuration of
each placement is in section 4.

#### Activity 1: Go with the Flow (33 questions)

| Page.pos | `answer_question_id` | Type | Prompt (authoring text) | Options; key marked **(key)** | Check / feedback / TE | Placement |
|---|---|---|---|---|---|---|
| 1.1 | `managed_interactive_353043` | MC | What is your current grade in school? | 5th / 6th / 7th / 8th / 9th / 10th / 11th / 12th / College undergraduate / Other — no key | — | — |
| 1.2 | `managed_interactive_353045` | MC | I think of myself as: | Female / Male / Non-binary / Prefer not to answer — no key | — | — |
| 1.3 | `managed_interactive_353044` | MC | I think of myself as (select all that apply): | (select all) White / Hispanic, Latino, or Spanish origin / Black or African American / Asian / American Indian or Alaska Native / Middle Eastern or North African / Native Hawaiian or Other Pacific Islander / Some other race, ethnicity, or origin / Prefer not to answer — no key | — | — |
| 1.4 | `managed_interactive_353046` | MC | Is English your first language? | Yes / No — no key | — | — |
| 1.5 | `managed_interactive_353047` | MC | When it comes to science, which one of these best describes you? | Science is one of my best subjects and I usually make A’s in that class. / Science is OK, my grades are alright, but it is not my favorite subject. / I find science very difficult, I do the best I can, but would like to earn better grades than I do. — no key | — | — |
| 2.1 | `managed_interactive_22229` | MC | Watch the video that describes the 2019 floods in the Midwest of the United States. What are some ways that the people shown in this video were impacted by the flood? | (select all) They did not have access to fresh water **(key)** / Their homes were damaged by flood waters **(key)** / Farms, including animals and crops, were ruined **(key)** / People had to evacuate their homes **(key)** / Roads and bridges were closed or destroyed **(key)** | check; TE: correctExplanation | —; page has video |
| 2.2 | `managed_interactive_22230` | OR | Describe you or your family's experience with flooding, if any. |  | TE: exemplar, teacherTip | —; page has video |
| 3.1 | `managed_interactive_22231` | IMG | Click the button to enlarge the photograph. Examine the flooded area and land features around those areas. Shrink the photo and take a snapshot. Circle the areas that are flooded in 2019 that were not flooded in 2018. |  | TE: exemplar | — |
| 3.2 | `managed_interactive_22232` | OR | Think about the land features and flooded areas in the photo. Why do you think some areas of the land flooded and not others? |  | TE: exemplar | — |
| 3.3 | `managed_interactive_22233` | OR | Do you think the same areas are likely to flood again in the future? Why or why not? |  | TE: exemplar | — |
| 4.1 | `managed_interactive_22236` | MC | Which of the factors in the Flood Diamond include information about the slope of the land? | Precipitation- Rain and snow / Topography- The elevation of the land **(key)** / Permeability- The ease with which water can pass through a surface / Water Table- The upper surface of water in the ground | check; choice feedback; TE: correctExplanation | — |
| 4.2 | `managed_interactive_22237` | MC | Look at the photo to the right. What do you think happens to rain when it falls at the top of the hills near the city? Select all that apply. | (select all) It turns to ice and snow **(key)** / It flows down the mountain and into the river. **(key)** / It soaks into the ground. **(key)** / It evaporates into the air. **(key)** | check; TE: correctExplanation | — |
| 5.1 | `managed_interactive_22239` | MC | In which zone do you think water flows the fastest? | Zone 1 **(key)** / Zone 2 / Zone 3 / Water moves at the same speed in all three zones. | choice feedback; TE: correctExplanation | — |
| 5.2 | `managed_interactive_22240` | OR | Explain why water would move fastest in this zone. |  | TE: exemplar | — |
| 5.3 | `managed_interactive_22241` | MC | In which zone do you think flooding is most likely? | Zone 1 / Zone 2 / Zone 3 **(key)** | TE: correctExplanation | — |
| 5.4 | `managed_interactive_22242` | OR | How does the topography in the zone you chose affect how flood water is likely to spread? |  | TE: exemplar | — |
| 6.1 | `managed_interactive_22244` | MC | Which area on the map has the steepest slope? | A / B **(key)** / C / D | check; TE: correctExplanation | — |
| 6.2 | `managed_interactive_22245` | MC | Which area on the map is relatively flat? | A / B / C **(key)** / D | check; choice feedback; TE: correctExplanation | — |
| 6.3 | `managed_interactive_22246` | MC | Look at the map and make a prediction. If there was a large rain storm, and the river water began to rise, which area on the map do you think is likely to flood first? | A / B / C **(key)** / D | TE: correctExplanation | — |
| 6.4 | `managed_interactive_22247` | OR | Explain your prediction. What is it about the topography that made you choose this area as most likely to flood first? |  | hint; TE: exemplar | — |
| 7.1 | `managed_interactive_22249` | MC | Run the model and watch the area along the river. Did the area you predicted on the prior page flood in the model? | Yes / No — no key | TE: teacherTip | **on a1p7**; page has video |
| 7.2 | `managed_interactive_22250` | OR | More than one area on the map flooded. Explain why these areas flooded in addition to the one you predicted. |  | TE: exemplar | **on a1p7**; page has video |
| 7.3 | `managed_interactive_22251` | MC | Examine the graph. What is the maximum total area flooded? | 1000acres / 1200 acres / 1400 acres **(key)** / 1600 acres | check; choice feedback; TE: correctExplanation, teacherTip | **on a1p7**; page has video |
| 7.4 | `managed_interactive_22252` | MC | Examine the graph. Approximately how many days did Silverton experience flooding? | 2 days / 4 days **(key)** / 6 days / 8 days | check; choice feedback; TE: correctExplanation, teacherTip | **on a1p7**; page has video |
| 8.1 | `managed_interactive_22255` | OR | Using topography, explain why some areas along the river flooded and not others. |  | TE: exemplar | after a1p7 (+1) |
| 8.2 | `managed_interactive_22256` | IMG | Look at the satellite image to the right. Take a snapshot and circle the areas that give evidence for your explanation. |  | TE: exemplar, teacherTip | after a1p7 (+1) |
| 8.3 | `managed_interactive_22257` | MC | Is it likely that the same areas will flood again in the next heavy rainstorm? | Yes **(key)** / No | TE: correctExplanation | after a1p7 (+1) |
| 8.4 | `managed_interactive_22258` | OR | Explain why, or why not, these same areas are likely to flood in the future. |  | TE: exemplar | after a1p7 (+1) |
| 8.5 | `managed_interactive_22259` | MC | How certain are you about the likelihood of flooding in these areas? | Very certain / Somewhat certain / Somewhat uncertain / Very uncertain — no key | TE: correctExplanation, teacherTip | after a1p7 (+1) |
| 8.6 | `managed_interactive_22260` | OR | Using evidence from the photos, explain why you are certain or uncertain about the areas of future flooding. |  | TE: exemplar, teacherTip | after a1p7 (+1) |
| 9.1 | `managed_interactive_22262` | MC | Which regions of the United States have experienced an increase in large floods over the last 50 years (positive trends)? | (select all) The West / The Southwest / The Northeast **(key)** / The Midwest **(key)** | check; TE: correctExplanation | after a1p7 (+2) |
| 9.2 | `managed_interactive_22263` | OR | The topography of the US did not change much in the last 100 years. If the topography did not change, why are there changes in the size of floods? |  | TE: correctExplanation | after a1p7 (+2) |
| 9.3 | `managed_interactive_22264` | OR | What questions do you have about floods? |  | TE: teacherTip | after a1p7 (+2) |

#### Activity 2: Here Comes the Flood (26 questions)

| Page.pos | `answer_question_id` | Type | Prompt (authoring text) | Options; key marked **(key)** | Check / feedback / TE | Placement |
|---|---|---|---|---|---|---|
| 1.1 | `managed_interactive_22266` | MC | Run the model selecting heavy rain and a long duration storm. (Keep the Starting Water Level at medium.) What is the maximum number of acres flooded during the storm? | About 600 acres / About 1000 acres / About 1400 acres **(key)** / About 1800 acres | hint; TE: correctExplanation | **on a2p1** |
| 1.2 | `managed_interactive_22269` | OR | Set the amount of rain to heavy and starting water level to medium . Don’t change these! Experiment with different “storm durations” Under which storm duration does heavy rain not lead to flooding? |  | TE: exemplar | **on a2p1** |
| 1.3 | `managed_interactive_22267` | MC | Do other combinations of Amount of Rain and Storm Duration cause flooding? Which of these scenarios results in flooding? | Light rain with a very long duration / Medium amount of rain with a long duration **(key)** / Heavy rain with a short duration / None of these scenarios produce a flood | hint; TE: correctExplanation | **on a2p1** |
| 1.4 | `managed_interactive_22268` | OR | From the investigations you conducted with the model, how do the Amount of Rain and Storm Duration affect the likelihood that people in the Silverton area will experience flooding? |  | TE: exemplar | **on a2p1** |
| 2.1 | `managed_interactive_22272` | MC | Which flood covers a greater area? | 10-year flood / 500-year flood **(key)** | check; choice feedback; TE: correctExplanation | after a2p1 (+1) |
| 2.2 | `managed_interactive_22273` | MC | Which flood is more likely to occur? | 10-year flood **(key)** / 500-year flood | check; choice feedback; TE: correctExplanation | after a2p1 (+1) |
| 2.3 | `managed_interactive_22276` | OR | What do you think caused the Turkey River to flood at a 500-year level so many times? |  | TE: exemplar | after a2p1 (+1) |
| 3.1 | `managed_interactive_22278` | MC | Look at the map on the top. Which region has experienced increases in precipitation compared to the 1901-1960 average? | Southwest / Midwest **(key)** / Both regions / Neither region | TE: correctExplanation | after a2p1 (+2) |
| 3.2 | `managed_interactive_22282` | MC | Look at the map on the bottom. Which region has experienced decreases in large flooding events? | Southwest **(key)** / Midwest / Both regions / Neither region | TE: correctExplanation | after a2p1 (+2) |
| 3.3 | `managed_interactive_22279` | OR | Based on the two maps, what is the relationship between precipitation change and flood magnitude in the Midwest and the Southwest? |  | TE: exemplar | after a2p1 (+2) |
| 3.4 | `managed_interactive_22280` | OR | Use data from the map to explain your answer. |  | TE: exemplar | after a2p1 (+2) |
| 4.1 | `managed_interactive_22285` | MC | According to the video, how is the information from gauges used to help communities? Check all that apply. | (select all) To determine road closures and evacuations **(key)** / To decide when to lower the water level of nearby lakes **(key)** / To predict flooding **(key)** / To keep residents safe **(key)** | check; TE: correctExplanation | after a2p1 (+3); page has video |
| 4.2 | `managed_interactive_22287` | MC | Look at the photograph. Data from this gauge is used to help calculate a river&#x27;s discharge, or streamflow. Discharge is the volume of water moving down a river per unit of time, such as cubic feet per second or gallons per day. Which of the following would indicate a high likelihood of flooding? | A measurement lower than normal discharge / A measurement higher than normal discharge **(key)** / Discharge is unrelated to flood risk | check; choice feedback; TE: correctExplanation | after a2p1 (+3); page has video |
| 4.3 | `managed_interactive_22286` | OR | If scientists observe high gauge readings, how might this information help the community? |  | TE: exemplar | after a2p1 (+3); page has video |
| 5.1 | `managed_interactive_22290` | MC | Which of the following occurs when rain falls? | The water table level near the river increases / The water table level in the river increases / The water table both near and in the river increases **(key)** / The water table level in the river decreases / The water table both near and in the river decreases | TE: correctExplanation | after a2p1 (+4); page has lab water model |
| 5.2 | `managed_interactive_22291` | IMG | Run the model. Take a snapshot of the model when the river floods . Circle the water table. |  | TE: exemplar | after a2p1 (+4); page has lab water model |
| 5.3 | `managed_interactive_22292` | OR | Using the snapshot, explain why rain can no longer be absorbed into the ground when flooding occurs. |  | TE: exemplar | after a2p1 (+4); page has lab water model |
| 5.4 | `managed_interactive_22293` | OR | The Water Table is a factor in the Flood Diamond. How does the height of a water table contribute to the likelihood of flooding? |  | TE: exemplar | after a2p1 (+4); page has lab water model |
| 6.1 | `managed_interactive_22298` | MC | When the starting water level is low , which area(s) are likely to flood? Select all that apply. | (select all) Undeveloped area (gauge 1) / Hidden Valley Farm (gauge 2) / Near the edge of the town of Silverton (gauge 3) / No flooding occurs anywhere. **(key)** | hint; TE: correctExplanation | **on a2p6**; page has video |
| 6.2 | `managed_interactive_22299` | MC | When the starting water level is high , which area(s) are likely to flood? Select all that apply. | (select all) Undeveloped area (gauge 1) **(key)** / Hidden Valley Farm (gauge 2) **(key)** / Near the edge of the town of Silverton (gauge 3) **(key)** / No flooding occurs anywhere. | hint; TE: correctExplanation | **on a2p6**; page has video |
| 6.3 | `managed_interactive_22300` | MC | Which area would be at the highest risk of flood damage when the water level is medium ? Remember to check the water level at all three gauges! Consider both the likelihood of flooding and the damage flooding can cause in the area. | Undeveloped area (gauge 1) / Hidden Valley Farm (gauge 2) / Near the edge of the town of Silverton (gauge 3) **(key)** / No flooding risk anywhere. | TE: correctExplanation | **on a2p6**; page has video |
| 6.4 | `managed_interactive_22301` | IMG | Take a snapshot to support your answer to Question 21. Describe the drawing. |  | TE: exemplar | **on a2p6**; page has video |
| 6.5 | `managed_interactive_22295` | OR | Use the snapshot to explain your answer to Question 21. |  | TE: exemplar | **on a2p6**; page has video |
| 7.1 | `managed_interactive_22303` | MC | What could have caused the Turkey River to flood to a 500 year level four times in 27 years? Check all that apply. | (select all) The area received higher than normal amounts of rain **(key)** / The topography of the area changed / The water table was higher than normal **(key)** / The weather was much colder in the years of bad flooding | check; TE: correctExplanation | after a2p6 (+1) |
| 7.2 | `managed_interactive_22304` | MC | Based on the number of large floods in the recent past, do you think it is likely that the Turkey River will have another 500 year flood soon? | Yes **(key)** / No | TE: correctExplanation | after a2p6 (+1) |
| 7.3 | `managed_interactive_22305` | OR | Why or why not? |  | TE: exemplar | after a2p6 (+1) |

#### Activity 3: Permeability Problems (21 questions)

| Page.pos | `answer_question_id` | Type | Prompt (authoring text) | Options; key marked **(key)** | Check / feedback / TE | Placement |
|---|---|---|---|---|---|---|
| 1.1 | `managed_interactive_22308` | MC | What are some of the differences that you notice about Kansas City now as compared to the past? Check all that apply. | (select all) There are more buildings along the river. **(key)** / There are more people living and working along the river. **(key)** / There is less natural space (undeveloped) near the river. **(key)** | check; TE: correctExplanation | after a2p6 (+3) |
| 1.2 | `managed_interactive_22309` | OR | How do you think the additional buildings and roads near the river have changed flooding in the city? Consider both the likelihood of flooding and the damages to the people living in the city. |  | TE: exemplar, teacherTip | after a2p6 (+3) |
| 2.1 | `managed_interactive_22313` | IMG | After running the model for some time, take a snapshot of the model. Draw the path of a drop that falls on the farmland. Then, draw the path of a drop that falls on the paved area. |  | TE: exemplar | after a2p6 (+4); page has lab water model |
| 2.2 | `managed_interactive_22314` | MC | Remember, a high permeability surface allows water to move through it quickly. A low permeability surface slows down the movement of water through it. From the model run, which surface do you think is less permeable? | Farmland / Paved area **(key)** | choice feedback; TE: correctExplanation | after a2p6 (+4); page has lab water model |
| 2.3 | `managed_interactive_22312` | OR | Using the snapshot from Question 5, explain how rain moves when it falls on a paved area as compared to a farm. |  | TE: exemplar | after a2p6 (+4); page has lab water model |
| 3.1 | `managed_interactive_22318` | IMG | Take a snapshot of the new Silver City map. Circle the areas that have changed the most. |  | TE: exemplar, teacherTip | after a2p6 (+5) |
| 3.2 | `managed_interactive_22319` | OR | Describe the changes that you circled in your snapshot. |  | TE: exemplar | after a2p6 (+5) |
| 3.3 | `managed_interactive_22317` | MC | Which map, past or present, has more impermeable surfaces? | Past map of Silverton / Current map of Silver City **(key)** | TE: correctExplanation | after a2p6 (+5) |
| 3.4 | `managed_interactive_22320` | OR | Would the likelihood of flooding increase as a result of the development of urban areas in Silver City? Why or why not? |  | TE: exemplar | after a2p6 (+5) |
| 4.1 | `managed_interactive_22323` | MC | Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the flooding duration ( number of days flooded ) change between the two maps? | Flooding occurs for a longer duration in the past / Flooding occurs for a longer duration now **(key)** / Flooding occurs for the same duration now and in the past / No flooding occurs at both times | TE: correctExplanation | **on a3p4** |
| 4.2 | `managed_interactive_22324` | MC | Compare the Acres Flooded vs. Time graphs for Silverton in the past and Silver City now. How does the number of acres flooded change between the two? | More areas flooded now than the past **(key)** / Less areas flooded now than the past / Flooded areas remain the same between now and the past / No areas flooded now and in the past | TE: correctExplanation | **on a3p4** |
| 4.3 | `managed_interactive_22325` | MC | Based on the model run for Silver City and Silverton, during which time would people be at a greater risk of flood damage? | People living in Silverton in the past / People living in Silver City now **(key)** / Same risks at both times / No risk at all at both times | TE: correctExplanation | **on a3p4** |
| 4.4 | `managed_interactive_22327` | OR | Explain your answer to the previous question. Consider both changes in the likelihood of flooding and the people/properties resulting from urbanization. |  | TE: exemplar | **on a3p4** |
| 4.5 | `managed_interactive_22328` | MC | How certain are you that the people living in the time period that you chose in Question 14 are likely to experience a greater risk of flood damage? | Very certain / Somewhat certain / Somewhat uncertain / Very uncertain — no key | TE: correctExplanation, teacherTip | **on a3p4** |
| 4.6 | `managed_interactive_22329` | OR | Using evidence from the model, explain why you are certain or uncertain about the greater risk time period that you chose. |  | TE: exemplar | **on a3p4** |
| 4.7 | `managed_interactive_22326` | OR | During the flood in Silver City, what happens along Route 8 shown in the bottom right corner of the map? How does this affect people throughout the whole Silver City region? |  | TE: exemplar | **on a3p4** |
| 5.1 | `managed_interactive_22331` | MC | Think about the video. Why are flash floods more likely to occur in developed areas than farm land? (Hint: Think about the Flood Diamond!) Check all that apply. | (select all) Developed areas often have flatter topography. / Developed areas receive higher rainfall. / Developed areas tend to have lower water tables. / Developed areas have fewer permeable surfaces. **(key)** | check; TE: correctExplanation | after a3p4 (+1); page has video |
| 5.2 | `managed_interactive_22332` | OR | Explain how permeability relates to the likelihood of flash flooding. |  | TE: exemplar | after a3p4 (+1); page has video |
| 6.1 | `managed_interactive_22334` | MC | The picture on the right shows part of downtown St. Louis. Which of the following do you notice about the area between the river and the buildings? | The city buildings are right at the edge of the river / There is a grassy park between the river and the city **(key)** | TE: correctExplanation | after a3p4 (+2) |
| 6.2 | `managed_interactive_22335` | OR | Explain how the "green space" St. Louis developed between the river and the city helps to decrease the risk of damages caused by flooding. |  | TE: exemplar | after a3p4 (+2) |
| 6.3 | `managed_interactive_22336` | FIB | While any one factor in the Flood Diamond could cause a flood, what combination of conditions would produce the most extreme floods? Fill in the blanks with high or low . Precipitation must be [blank-1]. Level of terrain must be [blank-2]. Permeability must be [blank-3]. Water table must be [blank-4]. | blanks: [blank-1]=high, [blank-2]=low, [blank-3]=low, [blank-4]=high | hint; TE: exemplar | after a3p4 (+2) |

#### Activity 4: Flood Hazards (25 questions)

| Page.pos | `answer_question_id` | Type | Prompt (authoring text) | Options; key marked **(key)** | Check / feedback / TE | Placement |
|---|---|---|---|---|---|---|
| 1.1 | `managed_interactive_22339` | OR | Zoom into the photo of Pittsburgh. If there were a flood, how might the flood impact people living and working there? |  | TE: exemplar | after a3p4 (+4) |
| 1.2 | `managed_interactive_22340` | MC | Considering the likelihood for another flood in the area, why don&rsquo;t people move away from the flood prone areas pictured above? | (select all) Their jobs are there **(key)** / Their families are there **(key)** / Recreational activities are there **(key)** / Educational opportunities are there **(key)** | TE: correctExplanation | after a3p4 (+4) |
| 2.1 | `managed_interactive_22341` | MC | Look at the photo. The house is almost completely under water. What are some of the ways that inundation could impact the people living in this neighborhood? Check all that apply. | (select all) Furniture and clothes ruined **(key)** / Damage to cars and other vehicles **(key)** / Structure and walls soggy and unsafe **(key)** / Standing water can be polluted and make people sick **(key)** / Roads washed away **(key)** | check; choice feedback; TE: correctExplanation | after a3p4 (+5) |
| 2.2 | `managed_interactive_22344` | MC | Now, imagine a farm was inundated to this level. What could some of the harmful impacts be to that farm? | (select all) Animals would drown **(key)** / Crops and plants would be watered / The grown food cannot be sold **(key)** / Tractors and other equipment would be washed clean / Chemicals from the farm can spread to nearby areas **(key)** | check; TE: correctExplanation | after a3p4 (+5) |
| 2.3 | `managed_interactive_22343` | OR | If you live in an area that is likely to flood, what do you think you could do to protect yourself and your property from inundation? |  | TE: exemplar, teacherTip | after a3p4 (+5) |
| 2.4 | `managed_interactive_22342` | MC | It might seem like there are only negative impacts from flooding but there are some benefits, too! What benefits might flooding have for the environment? | (select all) Flooding provides good soil moisture for crops to grow **(key)** / Flooding provides nutrients to the soil **(key)** / Flooding replenishes water resources **(key)** / Flooding gives fisherman more areas to catch fish | check; TE: correctExplanation | after a3p4 (+5) |
| 3.1 | `managed_interactive_22346` | MC | What are some of the ways that this strong current may have harmful impacts to people in this community? Check all that apply. | (select all) Eroding the soil along the banks of the river **(key)** / Cleaning the roads / Knocking down houses **(key)** / Washing chemicals into the river **(key)** / Carrying cars and other objects into the river **(key)** | check; TE: correctExplanation | after a3p4 (+6); page has video |
| 3.2 | `managed_interactive_22348` | OR | A rainstorm caused this flood but it is sunny in the video. Explain how flooding can happen after it stops raining. |  | TE: exemplar, teacherTip | after a3p4 (+6); page has video |
| 3.3 | `managed_interactive_22350` | OR | Flood water can create strong currents in and around the river. What specific impacts were shown in the “Turn Around, Don&#x27;t Drown” video when strong currents occur? |  | TE: exemplar | after a3p4 (+6); page has video |
| 3.4 | `managed_interactive_22347` | OR | Why do you think that community leaders chose to create this video with a catchy song to warn people rather than a newspaper story? |  | TE: exemplar | after a3p4 (+6); page has video |
| 4.1 | `managed_interactive_22354` | MC | Which side of the Flood Diamond does building a levee change the most around the river? | It changes the precipitation that falls into the area / It changes the topography around the river **(key)** / It changes the permeability near the river / It changes the water table of the area | TE: correctExplanation | after a3p4 (+7) |
| 4.2 | `managed_interactive_22355` | OR | Using your answer to the previous question, explain how a levee can reduce flood damage. |  | TE: exemplar | after a3p4 (+7) |
| 5.1 | `managed_interactive_22359` | MC | Which of the following places are likely to have major flood damage in a long storm with heavy rain? Check all that apply. | (select all) Airport / Brookside University / Bend Elementary **(key)** / Grocery Store / Retirement Village **(key)** | TE: correctExplanation | **on a4p5** |
| 5.2 | `managed_interactive_22360` | IMG | After placing levees to protect the hospital, run the model. Make sure the Flood Explorer is set for a long storm with heavy rain and a high starting water level. Take a snapshot when the river is at its highest point during the flood. Describe the drawing. |  | TE: exemplar, teacherTip | **on a4p5** |
| 5.3 | `managed_interactive_22358` | OR | Using the evidence from the snapshot, explain how the location of the levees affected the hospital and the area across the river. |  | TE: exemplar | **on a4p5** |
| 5.4 | `managed_interactive_22356` | MC | Look again at the map of Silver City. If the city could only afford to build levees to protect one other location in Silver City, which location should they protect? | Bend Fields / Grocery Store / Bend Elementary / Retirement Village / Waterworks Park — no key | TE: correctExplanation | **on a4p5** |
| 5.5 | `managed_interactive_22357` | OR | Why would you choose that location to protect? Explain your answer. |  | TE: exemplar | **on a4p5** |
| 6.1 | `managed_interactive_22363` | MC | Examine the map to the right. What areas do you think the levee shown in red was built to protect? | Valley Park **(key)** / Fenton / Both places | choice feedback; TE: correctExplanation | after a4p5 (+1) |
| 6.2 | `managed_interactive_22361` | OR | How might the levees around Valley Park have made the impacts of flooding worse for Fenton? |  | TE: exemplar | after a4p5 (+1) |
| 6.3 | `managed_interactive_22362` | IMG | If you lived in Fenton, where would you place levees to protect your town? Click "Take Snapshot" and draw the levees onto the image. |  | TE: exemplar | after a4p5 (+1) |
| 7.1 | `managed_interactive_22366` | MC | Gauge 1 is installed on the river between Waterwork Park and Retirement Village. Where should the levees be built? | Side of Waterwork Park / Side of Retirement Village **(key)** / Both sides / No levees are needed | TE: correctExplanation | **on a4p7** |
| 7.2 | `managed_interactive_22368` | IMG | Add levees to the location(s) you choose in the prior question. Run the model. Take a snapshot of Gauge 1 when the water is at its highest level. Describe the drawing. |  | TE: exemplar, teacherTip | **on a4p7** |
| 7.3 | `managed_interactive_22367` | OR | Explain how the levees you built change the risk of flood damage on both sides of the river. |  | TE: exemplar | **on a4p7** |
| 7.4 | `managed_interactive_22369` | MC | How certain are you that levees minimized risks of flood damages in this area? | Very certain / Somewhat certain / Somewhat uncertain / Very uncertain — no key | TE: correctExplanation, teacherTip | **on a4p7** |
| 7.5 | `managed_interactive_22370` | OR | Using evidence from the model, explain why you are certain or uncertain that the levees you constructed would minimize the flood damage risks. |  | TE: exemplar | **on a4p7** |

#### Activity 5: Future Floods (23 questions)

| Page.pos | `answer_question_id` | Type | Prompt (authoring text) | Options; key marked **(key)** | Check / feedback / TE | Placement |
|---|---|---|---|---|---|---|
| 1.1 | `managed_interactive_22371` | MC | Look at the graph of global temperature anomalies on the left. An anomaly is the difference between the average in a specific year and the average temperature over many years. Based on this map, the temperature in the last 20 years has been: | Higher than the 30-year average temperature **(key)** / Lower than the 30-year average temperature / The same as the 30-year average temperature | check; choice feedback; TE: correctExplanation | after a4p7 (+2) |
| 1.2 | `managed_interactive_22372` | OR | According to the image on the right, a 1°F increase in temperature leads to 4% more water vapor in the atmosphere. How might more water vapor in the atmosphere affect the likelihood of precipitation (e.g. rainstorms)? |  | TE: exemplar | after a4p7 (+2) |
| 2.1 | `managed_interactive_22377` | FIB | Record the number of acres flooded in each experiment. In the heavy and long rainfall experiment, [blank-1] acres were flooded. In the extreme and very long rainfall experiment, [blank-2] acres were flooded. | blanks: [blank-2]=1800, [blank-1]=3250 | TE: exemplar | **on a5p2** |
| 2.2 | `managed_interactive_22378` | MC | How many days did the Silver City area stay flooded in each rainfall experiment? | 1 day vs. more than 5 days / 4 days vs. more than 11 days **(key)** / 6 days vs. more than 15 days | TE: correctExplanation | **on a5p2** |
| 2.3 | `managed_interactive_22375` | MC | In an extreme rainfall event, many places will flood. Which of the following places, if they flooded, are likely to impact the most people? Check all that apply. | (select all) Hospital **(key)** / Bend Elementary **(key)** / Airport **(key)** / Retirement Village **(key)** / Bend Fields / Hidden Valley Farms **(key)** | TE: correctExplanation | **on a5p2** |
| 2.4 | `managed_interactive_22379` | OR | Explain your answer. |  | TE: exemplar | **on a5p2** |
| 2.5 | `managed_interactive_22376` | OR | How might the extreme flood have impacted the people going to school or working at Brookside University? |  | TE: exemplar | **on a5p2** |
| 3.1 | `managed_interactive_22381` | IMG | Take a snapshot of the new Silver Metropolis map. Circle the areas that have changed the most. Describe the drawing. |  | TE: exemplar | after a5p2 (+1) |
| 3.2 | `managed_interactive_22382` | OR | Describe the changes that you circles in your snapshot. |  | TE: exemplar | after a5p2 (+1) |
| 4.1 | `managed_interactive_22388` | MC | Examine the graphs for both maps. Which map shows flooding over a larger area (number of acres flooded)? | Silver City Map / Silver Metropolis Map **(key)** / Both maps were flooded over the same amount of area | check; TE: correctExplanation | **on a5p4** |
| 4.2 | `managed_interactive_22383` | MC | Examine the graphs for both maps. Which map was flooded for a longer amount of time (number of days)? | Silver City Map / Silver Metropolis Map **(key)** / Both maps were flooded for the same amount of time | check; TE: correctExplanation | **on a5p4** |
| 4.3 | `managed_interactive_22385` | MC | Based on the model run for Silver Metropolis compared to Silver City, who would be at a greater risk of flood damage? | People living in Silver City currently / People living in Silver Metropolis in the future **(key)** / Same risks at both times / No risk at all at both times | TE: correctExplanation | **on a5p4** |
| 4.4 | `managed_interactive_22384` | OR | Explain your answer to the previous question. Consider both changes in the likelihood of flooding and the people/properties resulting from urbanization. |  | hint; TE: exemplar, teacherTip | **on a5p4** |
| 5.1 | `managed_interactive_22394` | IMG | Place the 10 levees to reduce the impacts of flooding to the most number of people. When you are satisfied with where you placed the levees, run the model. Take a snapshot showing the location of the levees that you placed. |  | TE: exemplar | **on a5p5** |
| 5.2 | `managed_interactive_22390` | OR | Were the levees you built effective in protecting the most number of people in the extreme rain experiment? Based on your snapshot, and your examination of all three gauges, explain your answer. |  | TE: exemplar | **on a5p5** |
| 5.3 | `managed_interactive_22392` | OR | Describe any unintended consequences by the levees you constructed. |  | TE: exemplar | **on a5p5** |
| 5.4 | `managed_interactive_22393` | OR | Explain how extreme rainfall and urbanization increases the challenge of protecting the people of Silver City from the flooding? |  | TE: exemplar | **on a5p5** |
| 6.1 | `managed_interactive_22395` | MC | In light of climate change, how might this hazard map look different in 100 years? | The 100 year floodplain would expand but not the 500 year floodplain / The 500 year floodplain would expand but not the 100 year floodplain / Both the 100 year and the 500 year floodplains would expand **(key)** / No significant changes would occur to the flood hazard map | choice feedback; TE: correctExplanation, teacherTip | after a5p5 (+1) |
| 6.2 | `managed_interactive_22396` | MC | Think about what you have learned in this module concerning climate change and flooding. Which of the following is likely to occur in Cedar Rapids in the future? | More frequent and more extensive flooding **(key)** / Less frequent and less extensive flooding / More frequent and less extensive flooding / Less frequent and more extensive flooding | TE: correctExplanation | after a5p5 (+1) |
| 6.3 | `managed_interactive_22397` | OR | If you were a city official in Cedar Rapids, what changes would you suggest to decrease the risk of flood impacts in the future? |  | TE: exemplar | after a5p5 (+1) |
| 7.1 | `managed_interactive_22400` | MC | According to the map, which region of the U.S. has experienced the largest decrease in flood magnitudes since the 1920s? | Northeast / Midwest / Southeast / Southwest **(key)** | TE: correctExplanation, teacherTip | after a5p5 (+2) |
| 7.2 | `managed_interactive_22401` | OR | Using relevant factors in the Flood Diamond (e.g., topography, permeability, precipitation, and water level), explain possible reasons for the decrease in the area you chose in Question 24. |  | TE: exemplar | after a5p5 (+2) |
| 7.3 | `managed_interactive_22403` | OR | In what ways do changes in climate, such as temperature and precipitation, affect the risk of experiencing flood damage in the U.S.? |  | TE: exemplar | after a5p5 (+2) |

### Problems in the authoring that matter for coding (all read from the authoring; none checked against student data)

- **`managed_interactive_22377` (a5p2, fill-in): the key looks swapped.** `[blank-1]` (the heavy and long run) matches
  `3250` and `[blank-2]` (the extreme and very long run) matches `1800`. The Teacher Edition exemplar gives "approximately
  1800 and 3250 acres respectively". A correctness code built from `matchTerm` would mark right answers wrong. The rubric
  (unit C0) must follow the exemplar, or the owner rules which.
- **`managed_interactive_22251` (a1p7):** the key is 1400 acres, but the keyed option's feedback says "The maximum flood
  area was around 2000 acres". Students who checked their answer were shown a number that contradicts the key. Our own
  measured a1p7 run peaked at 1,361 acres (`docs/completion/011-F6.md`, the orchestrator's check).
- **`managed_interactive_22267` (a2p1):** an option and the hint ask for "light rain with a very long duration". a2p1's
  URL sets `veryLongStorm=false` with a clean key, so **Very Long is not offered on a2p1**. The student cannot run that
  scenario and can only reason about it. Each of the three hinted runs also changes both settings at once.
- **`managed_interactive_22359` (a4p5):** the question names "a long storm with heavy rain" but not the starting water
  level, which the page's later text prescribes as high and on which the key depends. The question also comes first on
  the page, above the set-up text.
- **Question numbers in prompts.** "Question 21" (22301, 22295) matches the activity's order of questions. "Question 5"
  (22312), "Question 14" (22328) and "Question 24" (22401) do not: they point at 22313, 22325 and 22400, which are
  questions 3, 12 and 21 in their activities. Either the Activity Player numbers differently from the file order, or
  the prompts are stale. Not settled here.
- **Teacher Edition keys that loosen or justify oddly.** 22354: keyed "topography", but the Teacher Edition says
  permeability or water table are acceptable too. **22325: the keyed answer's explanation justifies the answer by
  population only** ("There are more people in Silver City … More people are now at risk"). That is the reasoning our
  store frames as the rival idea MC-R-risk-is-people-only (ST-F-016) on this same page (see section 6, item M2).
- **Multi-select with every option keyed** (22229, 22237, 22285, 22308, 22340, 22341). The key cannot tell answers apart
  except by how many options were ticked.

## 2. Question → framework

For each question: the claims an answer could state or bear on (`ST-F-*` with a claim node; misconception statements
are reached through their misconception node), the misconceptions a wrong answer could show, the experiences
(`EXP-F-*`) it presupposes or is part of, and the kinds of thinking it asks for. When a question touches none of ours,
the last column says what it asks instead. The learning points (`LP-F-*`) each question bears on are in the JSON.

#### Activity 1: Go with the Flow

| `answer_question_id` | Page | Thinking | Claims (confidence: reason) | Misconceptions | Experiences | Or: what it asks instead |
|---|---|---|---|---|---|---|
| `mi_353043` | a1p1 | self-report | — | — | — | **none of ours:** Demographic survey item (grade in school). |
| `mi_353045` | a1p1 | self-report | — | — | — | **none of ours:** Demographic survey item (gender). |
| `mi_353044` | a1p1 | self-report | — | — | — | **none of ours:** Demographic survey item (race and ethnicity, select all). |
| `mi_353046` | a1p1 | self-report | — | — | — | **none of ours:** Demographic survey item (first language). |
| `mi_353047` | a1p1 | self-report | — | — | — | **none of ours:** Self-rating of science achievement. |
| `mi_22229` | a1p2 | recall, observe-report | — | — | — | **none of ours:** Kinds of impact on people seen in the PBS video (every option is keyed correct); impacts, not a causal claim of ours. |
| `mi_22230` | a1p2 | self-report | — | — | — | **none of ours:** The student's or family's own experience of flooding (lived-experience elicitation, socioscientific framing). |
| `mi_22231` | a1p3 | observe-report, interpret-display | ST-F-001 (partial: circling the newly flooded land on a satellite photo locates the low land beside the river, without saying why) | — | — |  |
| `mi_22232` | a1p3 | explain-cause | ST-F-001 (direct: the TE exemplar expects lower-elevation areas near the river) | MC-F-rain-only-in-river (loose: a student may say only land the rain fell on, or only the river channel, floods) | — |  |
| `mi_22233` | a1p3 | predict, explain-cause | ST-F-001 (direct: the TE exemplar: low areas near the river are where flood water flows again) | MC-F-100yr-schedule (partial: a 'no, it already happened' answer is the schedule idea); MC-R-event-due (partial: same: a flood just happened so another is not due) | — |  |
| `mi_22236` | a1p4 | recall | — | — | EXP-F-met-flood-diamond (part-of) | **none of ours:** Vocabulary: which Flood Diamond factor is about slope (topography). |
| `mi_22237` | a1p4 | predict, recall | ST-F-001 (loose: only the 'flows down into the river' option touches where water goes) | — | — |  |
| `mi_22239` | a1p5 | predict | — | — | — | **none of ours:** Where water flows fastest on a stream-profile diagram (steep zone 1): flow speed against slope, which the Flood Explorer does not show. |
| `mi_22240` | a1p5 | explain-cause | — | — | — | **none of ours:** Why water moves fastest on the steep slope (gravity, slope); flow speed is not in our store or the model. |
| `mi_22241` | a1p5 | predict | ST-F-001 (partial: the low, flat zone 3 of a diagram, not a place on the model's map) | — | — |  |
| `mi_22242` | a1p5 | explain-cause | ST-F-001 (partial: the TE exemplar adds how far water spreads on flat low land, which ST-F-001 does not say) | — | — |  |
| `mi_22244` | a1p6 | interpret-display | — | — | — | **none of ours:** Map reading: which lettered area on the shaded-relief map of Silverton is steepest. |
| `mi_22245` | a1p6 | interpret-display | — | — | — | **none of ours:** Map reading: which lettered area is flat (prerequisite for ST-F-001). |
| `mi_22246` | a1p6 | predict | ST-F-001 (direct: the prediction the Flood Explorer page then tests; key C, the flat low area) | — | EXP-F-predicted-then-ran (part-of) |  |
| `mi_22247` | a1p6 | explain-cause | ST-F-001 (direct: explains the prediction by topography; TE exemplar names the flat area level with the river) | — | EXP-F-predicted-then-ran (part-of) |  |
| `mi_22249` | a1p7 | observe-report, compare-runs | ST-F-001 (partial: checking a prediction against the run, yes or no; no claim stated) | — | EXP-F-predicted-then-ran (presupposes); EXP-F-ran (presupposes); EXP-F-surprising-outcome (part-of) |  |
| `mi_22250` | a1p7 | explain-cause, observe-report | ST-F-001 (direct: TE exemplar: the other areas were also low-lying flat land next to the river); ST-F-004 (partial: the run's rain plus the land decide where water goes, if the student names both) | MC-F-one-place-floods (partial: the prompt itself states that more than one area flooded, so the idea is pre-empted, but an answer can still treat the extra areas as accidental) | EXP-F-ran (presupposes) |  |
| `mi_22251` | a1p7 | interpret-display | ST-F-003 (direct: the maximum of the Total Flood Area line is the most acres flooded) | MC-F-graph-map-reading (partial: wrong options are axis-reading errors (the feedback says check the vertical axis)) | EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22252` | a1p7 | interpret-display | ST-F-003 (partial: reads the flood line along the time axis (duration), not its peak); ST-F-032 (loose: the flood lasts longer than the storm, but the question does not ask about the rain's end) | MC-F-floods-stop-with-rain (loose: a student who counts only the rain days (3) would pick a shorter duration; not an option the key separates); MC-F-graph-map-reading (partial: wrong options are horizontal-axis reading errors) | EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes); EXP-F-saw-flood-after-rain (part-of) |  |
| `mi_22255` | a1p8 | explain-cause | ST-F-001 (direct: transfer to the Omaha photo; TE exemplar: low-lying flat areas near the river flooded) | — | EXP-F-ran (presupposes) |  |
| `mi_22256` | a1p8 | observe-report, interpret-display | ST-F-001 (partial: marks evidence on the photo for the topography explanation) | — | — |  |
| `mi_22257` | a1p8 | predict | ST-F-001 (partial: yes/no claim that the same low areas flood again) | MC-F-100yr-schedule (partial: a 'No' can come from thinking a big flood will not recur soon); MC-R-event-due (partial: as above) | — |  |
| `mi_22258` | a1p8 | explain-cause | ST-F-001 (direct: TE exemplar: close to the river and low, so water from higher ground flows there) | MC-R-event-due (partial: a reason of the form 'floods are rare/random' shows it) | — |  |
| `mi_22259` | a1p8 | rate-certainty | ST-F-018 (partial: the rating half of 'say how sure I am and explain') | — | — |  |
| `mi_22260` | a1p8 | rate-certainty, explain-cause | ST-F-018 (partial: explains certainty, but with evidence from photos, not from the model as ST-F-018 says); ST-F-025 (loose: an answer may say the photos or data are limited) | — | — |  |
| `mi_22262` | a1p9 | interpret-display | — | — | — | **none of ours:** Reading a real-data map of flood-magnitude trends (which regions show increases). |
| `mi_22263` | a1p9 | explain-cause | ST-F-026 (partial: TE: answers should discuss changes in precipitation (bigger storms, bigger floods)); ST-F-014 (loose: a student may name land development; valid but not the exemplar) | MC-R-climate-only-warming-or-weird (loose: possible in a free answer about why floods changed) | — |  |
| `mi_22264` | a1p9 | pose-question | — | — | — | **none of ours:** The student's own questions about floods (a wonder prompt, read by the teacher on the dashboard). |

#### Activity 2: Here Comes the Flood

| `answer_question_id` | Page | Thinking | Claims (confidence: reason) | Misconceptions | Experiences | Or: what it asks instead |
|---|---|---|---|---|---|---|
| `mi_22266` | a2p1 | interpret-display | ST-F-003 (direct: the peak of the flood line is the maximum acres) | MC-F-graph-map-reading (partial: wrong options are reading errors) | EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22269` | a2p1 | compare-runs, observe-report | ST-F-008 (direct: heavy rain does not flood when the storm is short: amount and length act together); ST-F-007 (partial: the prompt holds rain and water level fixed and varies duration (control of variables done for the student)) | MC-F-heavy-rain-always-floods (direct: an answer that heavy rain floods at every duration is this idea) | EXP-F-changed-one-setting (presupposes) |  |
| `mi_22267` | a2p1 | compare-runs | ST-F-008 (direct: only medium rain with a long storm floods among the three) | MC-F-heavy-rain-always-floods (direct: choosing 'heavy rain with a short duration'); MC-F-long-storm-always-floods (direct: choosing 'light rain with a very long duration') | EXP-F-ran (presupposes) |  |
| `mi_22268` | a2p1 | explain-cause, compare-runs | ST-F-008 (direct: TE exemplar: it takes a combination of amount and duration); ST-F-007 (loose: an answer may describe how the runs were controlled) | MC-F-heavy-rain-always-floods (partial: a one-factor answer about heavy rain); MC-F-long-storm-always-floods (partial: a one-factor answer about long storms) | EXP-F-changed-one-setting (presupposes) |  |
| `mi_22272` | a2p2 | interpret-display | — | — | — | **none of ours:** Comparing two simulated flood-extent images (10-year against 500-year): the larger flood is the rarer one. |
| `mi_22273` | a2p2 | recall, interpret-display | — | MC-F-100yr-schedule (partial: the wrong option's feedback addresses recurrence as frequency); MC-R-format-longer-likelier (loose: the '500-year' wording may read as more likely) | — |  |
| `mi_22276` | a2p2 | explain-cause | ST-F-026 (partial: TE exemplar names increasing precipitation); ST-F-014 (partial: TE exemplar names land use and impervious surfaces) | MC-F-100yr-schedule (partial: an answer that it was bad luck because floods come on a schedule); MC-R-event-due (loose: as above) | — |  |
| `mi_22278` | a2p3 | interpret-display | — | — | — | **none of ours:** Reading a precipitation-change map (Midwest increased). |
| `mi_22282` | a2p3 | interpret-display | — | — | — | **none of ours:** Reading a flood-trend map (Southwest decreased). |
| `mi_22279` | a2p3 | interpret-display, explain-cause | ST-F-026 (partial: more precipitation, larger floods, from real data, not from model runs) | — | — |  |
| `mi_22280` | a2p3 | interpret-display | ST-F-026 (partial: cites the two maps as evidence for the precipitation-flood relation) | MC-R-single-event-evidence (loose: could appear as citing one storm) | — |  |
| `mi_22285` | a2p4 | recall | — | — | — | **none of ours:** Uses of stream-gauge data named in the video (every option keyed correct). |
| `mi_22287` | a2p4 | recall, interpret-display | — | — | — | **none of ours:** Discharge above normal signals flooding. A gauge-reading claim (stage or discharge above normal means flood) is not in our store. |
| `mi_22286` | a2p4 | explain-consequence | — | — | — | **none of ours:** How high gauge readings help a community (warning, evacuation): flood warning as a human action that lowers impact. |
| `mi_22290` | a2p5 | observe-report | — | MC-F-rain-only-in-river (partial: choosing 'the water table in the river increases' only (not near it)); MC-F-groundwater-lake (loose: the idea of where underground water sits shapes the choice) | — |  |
| `mi_22291` | a2p5 | observe-report, interpret-display | — | MC-F-groundwater-lake (partial: what the student circles as the water table shows where they think underground water is) | — |  |
| `mi_22292` | a2p5 | explain-cause | ST-F-011 (partial: saturation is the mechanism behind 'a high water table lets a smaller storm flood') | MC-F-start-water-irrelevant (loose: an answer that ignores the ground already holding water) | — |  |
| `mi_22293` | a2p5 | explain-cause | ST-F-011 (direct: TE exemplar: a high water table means less absorption before saturation, so flooding is more likely) | MC-F-start-water-irrelevant (direct: the rival idea that how wet the ground already is does not matter) | — |  |
| `mi_22298` | a2p6 | compare-runs, interpret-display | ST-F-011 (direct: with a low starting level the same storm floods nowhere) | MC-F-start-water-irrelevant (partial: expecting the same flooding at every starting level) | EXP-F-changed-one-setting (presupposes); EXP-F-opened-gauge (presupposes) |  |
| `mi_22299` | a2p6 | compare-runs, interpret-display | ST-F-011 (direct: with a high starting level all three gauge areas flood) | MC-F-start-water-irrelevant (direct: with 22298, a student who reports the same areas at low and high shows it) | EXP-F-changed-one-setting (presupposes); EXP-F-opened-gauge (presupposes) |  |
| `mi_22300` | a2p6 | judge-risk | ST-F-013 (direct: the prompt asks for likelihood and damage together; key is the town (gauge 3)); ST-F-022 (partial: a flood where people live hurts more than one on empty land) | MC-R-risk-is-flood-size-only (direct: choosing gauge 1 (undeveloped, where the TE says flooding is as dramatic) is this idea) | EXP-F-opened-gauge (presupposes); EXP-F-ran (presupposes) |  |
| `mi_22301` | a2p6 | observe-report | ST-F-013 (partial: a snapshot as evidence for the risk choice) | — | EXP-F-opened-gauge (presupposes) |  |
| `mi_22295` | a2p6 | judge-risk, explain-cause | ST-F-013 (direct: TE exemplar: gauge 3 is where people live, so the most to lose); ST-F-022 (partial: homes, roads, the store); ST-F-011 (loose: TE exemplar adds a lower water table would spare the store) | MC-R-risk-is-flood-size-only (partial: a reason given only as 'it floods the most'); MC-R-risk-is-people-only (partial: a reason given only as 'people live there' without the flooding) | EXP-F-opened-gauge (presupposes) |  |
| `mi_22303` | a2p7 | explain-cause | ST-F-011 (partial: 'the water table was higher than normal' is keyed); ST-F-026 (partial: 'higher than normal amounts of rain' is keyed) | — | — |  |
| `mi_22304` | a2p7 | predict | — | MC-F-100yr-schedule (direct: 'No' (a 500-year flood cannot come again soon) is the schedule idea); MC-R-event-due (direct: same) | — |  |
| `mi_22305` | a2p7 | predict, explain-cause | ST-F-026 (loose: a reason may name heavier rain); ST-F-011 (loose: or a high water table) | MC-F-100yr-schedule (direct: the reason for a 'No'); MC-R-event-due (direct: same) | — |  |

#### Activity 3: Permeability Problems

| `answer_question_id` | Page | Thinking | Claims (confidence: reason) | Misconceptions | Experiences | Or: what it asks instead |
|---|---|---|---|---|---|---|
| `mi_22308` | a3p1 | observe-report | — | — | — | **none of ours:** Differences between two pictures of Kansas City (every option keyed correct): development and population. |
| `mi_22309` | a3p1 | predict, explain-cause | ST-F-014 (partial: before the model: buildings and roads change flooding); ST-F-013 (partial: the prompt asks for likelihood and damage together) | MC-R-risk-is-people-only (partial: the TE stresses population; an answer naming only people shows the rival idea) | — |  |
| `mi_22313` | a3p2 | observe-report | ST-F-014 (loose: drawn drop paths on pavement and farmland are the mechanism under ST-F-014) | — | — |  |
| `mi_22314` | a3p2 | observe-report, recall | — | — | — | **none of ours:** Which surface is less permeable (paved), from the Lab model run. |
| `mi_22312` | a3p2 | explain-cause | ST-F-014 (partial: the runoff mechanism (rain soaks into farmland, runs off pavement) behind 'paving makes floods bigger') | MC-F-sand-more-pore-space (loose: ideas about how much water a surface lets through) | — |  |
| `mi_22318` | a3p3 | interpret-display, observe-report | — | — | — | **none of ours:** Circle the areas of the Silver City map that changed most from Silverton (land-use change). |
| `mi_22319` | a3p3 | observe-report | — | — | — | **none of ours:** Describe the circled changes (roads, city blocks, suburbs replacing farmland). |
| `mi_22317` | a3p3 | interpret-display | — | — | — | **none of ours:** Which map has more impermeable surface (present): a prerequisite reading for ST-F-014. |
| `mi_22320` | a3p3 | predict, explain-cause | ST-F-014 (direct: TE exemplar: development adds impermeable surface next to the river, so more flooding) | MC-F-flood-size-fixed-by-storm (partial: a 'No' (the map does not change the flood) shows it) | — |  |
| `mi_22323` | a3p4 | compare-runs, interpret-display | ST-F-014 (partial: the present map floods longer (ST-F-014 says bigger, not longer)) | MC-F-flood-size-fixed-by-storm (direct: 'same duration now and in the past'); MC-F-graph-map-reading (loose: reading duration off two graphs) | EXP-F-compared-given-picture (presupposes); EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22324` | a3p4 | compare-runs, interpret-display | ST-F-014 (direct: more acres flood on the developed map in the same storm) | MC-F-flood-size-fixed-by-storm (direct: 'flooded areas remain the same') | EXP-F-compared-given-picture (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22325` | a3p4 | judge-risk | ST-F-013 (partial: risk is likelihood and what there is to lose); ST-F-014 (partial: the present map floods more) | MC-R-risk-is-people-only (partial: the keyed answer's TE explanation gives only the people reason ('more people are now at risk')) | — |  |
| `mi_22327` | a3p4 | judge-risk, explain-cause | ST-F-013 (direct: the prompt asks for likelihood and people/property together); ST-F-014 (direct: likelihood rises with urbanisation) | MC-R-risk-is-people-only (direct: ST-F-016's page; an answer naming only people (the TE exemplar itself names a hospital, an airport and impervious surfaces)); MC-F-flood-size-fixed-by-storm (partial: an answer that the flood is the same and only the people differ) | EXP-F-compared-given-picture (presupposes) |  |
| `mi_22328` | a3p4 | rate-certainty | ST-F-018 (partial: the rating half) | — | — |  |
| `mi_22329` | a3p4 | rate-certainty, explain-cause | ST-F-018 (direct: explain certainty with evidence from the model); ST-F-025 (partial: the TE exemplar: students may wonder whether parks or green space change it (what the model does and does not settle)) | MC-R-wait-for-certainty (loose: listed for a3p4 in our store; this prompt does not ask about acting) | EXP-F-ran (presupposes) |  |
| `mi_22326` | a3p4 | observe-report, explain-consequence | ST-F-022 (partial: who is hurt by a road being cut) | MC-F-only-flooded-places-affected (direct: ST-F-017's rival idea: the TE exemplar says people across the region are cut off from the airport and hospital) | EXP-F-ran (presupposes) |  |
| `mi_22331` | a3p5 | explain-cause | ST-F-014 (partial: fewer permeable surfaces, applied to flash floods) | — | — |  |
| `mi_22332` | a3p5 | explain-cause | ST-F-014 (partial: low permeability makes water build up quickly; the page names a second way floods happen (water staying on the surface), which no claim of ours names) | — | — |  |
| `mi_22334` | a3p6 | observe-report | — | — | — | **none of ours:** Noticing the grassy park between the river and downtown St. Louis. |
| `mi_22335` | a3p6 | explain-cause, design-decide | ST-F-014 (partial: the converse: permeable green space absorbs flood water); ST-F-019 (loose: keeping water away from what is protected, by a buffer rather than a levee) | — | — |  |
| `mi_22336` | a3p6 | recall | ST-F-028 (direct: all four factors at their extremes together give the worst flood) | — | — |  |

#### Activity 4: Flood Hazards

| `answer_question_id` | Page | Thinking | Claims (confidence: reason) | Misconceptions | Experiences | Or: what it asks instead |
|---|---|---|---|---|---|---|
| `mi_22339` | a4p1 | explain-consequence | ST-F-022 (loose: harm depends on who and what is there) | MC-F-only-flooded-places-affected (partial: the TE exemplar lists effects beyond the flooded buildings (blocked roads, pollution)) | — |  |
| `mi_22340` | a4p1 | opinion-values | — | — | — | **none of ours:** Why people stay in flood-prone places (jobs, family, recreation, education; every option keyed correct). |
| `mi_22341` | a4p2 | recall, explain-consequence | — | — | — | **none of ours:** Kinds of harm from inundation (every option keyed correct; each option's feedback says there are more). |
| `mi_22344` | a4p2 | explain-consequence | — | — | — | **none of ours:** Harmful impacts of inundation on a farm; the two unkeyed options are mock benefits ('crops watered', 'tractors washed clean'). |
| `mi_22343` | a4p2 | design-decide | ST-F-019 (loose: keeping water away from property (a levee is one of many answers)) | — | — |  |
| `mi_22342` | a4p2 | recall | — | — | — | **none of ours:** Benefits of floods (soil moisture, nutrients, replenished water): the flood as a natural phenomenon, not only a hazard. Our store has no claim for it (GAP-F-04 covers LP-F-C1, recommended 'leave out'). |
| `mi_22346` | a4p3 | recall, explain-consequence | — | — | — | **none of ours:** Harms of strong currents seen in the video (erosion, houses, chemicals, cars); unkeyed option 'cleaning the roads'. |
| `mi_22348` | a4p3 | explain-cause | ST-F-032 (direct: TE exemplar: water from upstream keeps flooding after the rain stops) | MC-F-floods-stop-with-rain (direct: the rival idea the prompt confronts) | — |  |
| `mi_22350` | a4p3 | recall, observe-report | — | — | — | **none of ours:** Impacts of strong currents shown in the 'Turn Around, Don't Drown' video. |
| `mi_22347` | a4p3 | opinion-values | — | — | — | **none of ours:** Why leaders used a catchy song rather than a newspaper story (risk communication). |
| `mi_22354` | a4p4 | recall, explain-cause | ST-F-019 (partial: how a levee works, via the Flood Diamond) | — | — |  |
| `mi_22355` | a4p4 | explain-cause | ST-F-019 (direct: how a levee reduces damage: TE exemplar, it raises the banks) | — | — |  |
| `mi_22359` | a4p5 | observe-report, interpret-display | ST-F-001 (partial: which places flood is read off the run on the present map); ST-F-022 (loose: the places listed are named for who uses them) | — | EXP-F-ran (presupposes) |  |
| `mi_22360` | a4p5 | observe-report, design-decide | ST-F-019 (direct: the snapshot shows whether the levees kept water from the hospital); ST-F-021 (partial: where the levees were placed) | — | EXP-F-placed-levee (presupposes); EXP-F-ran-with-levee (presupposes) |  |
| `mi_22358` | a4p5 | explain-cause, compare-runs | ST-F-019 (direct: levees blocked water from the hospital); ST-F-021 (direct: TE exemplar: levees must extend far enough up and down stream or water goes around); ST-F-023 (direct: the prompt asks about the area across the river) | MC-F-levee-no-side-effect (direct: an answer that the levee only helped) | EXP-F-ran-with-levee (presupposes); EXP-F-saw-other-bank-worse (presupposes) |  |
| `mi_22356` | a4p5 | design-decide, opinion-values | ST-F-022 (loose: the choice may rest on who is there) | — | — |  |
| `mi_22357` | a4p5 | judge-risk, opinion-values | ST-F-013 (partial: a justified choice may combine likelihood and what is at stake); ST-F-022 (partial: more people hurt at some places) | MC-R-risk-is-people-only (partial: a reason by importance alone, ignoring whether the place floods); MC-R-risk-is-flood-size-only (partial: a reason by flooding alone) | — |  |
| `mi_22363` | a4p6 | interpret-display | — | — | — | **none of ours:** Reading a map: which town the Valley Park levee protects. |
| `mi_22361` | a4p6 | explain-cause | ST-F-030 (direct: TE exemplar: the levee blocked water, which flowed on to Fenton downstream) | MC-F-levee-no-side-effect (direct: the rival idea the case confronts) | — |  |
| `mi_22362` | a4p6 | design-decide | ST-F-021 (partial: placement drawn on the Fenton map); ST-F-030 (loose: protecting the downstream town) | — | — |  |
| `mi_22366` | a4p7 | judge-risk, design-decide | ST-F-022 (direct: TE: the retirement village is vulnerable, the park uninhabited); ST-F-013 (partial: risk weighs who is there) | MC-R-risk-is-flood-size-only (loose: choosing by which bank floods more) | — |  |
| `mi_22368` | a4p7 | observe-report, interpret-display | ST-F-023 (partial: the gauge 1 cross-section at peak shows water on both banks) | — | EXP-F-placed-levee (presupposes); EXP-F-ran-with-levee (presupposes); EXP-F-opened-gauge (presupposes) |  |
| `mi_22367` | a4p7 | explain-cause, judge-risk | ST-F-023 (direct: TE exemplar: water fills the other side); ST-F-013 (partial: risk on both sides) | MC-F-levee-no-side-effect (direct: the rival idea) | EXP-F-saw-other-bank-worse (presupposes); EXP-F-ran-with-levee (presupposes) |  |
| `mi_22369` | a4p7 | rate-certainty | ST-F-018 (partial: the rating half) | — | — |  |
| `mi_22370` | a4p7 | rate-certainty, explain-cause | ST-F-018 (direct: explain certainty with evidence from the model); ST-F-025 (direct: TE exemplar: some students doubt the model's accuracy for levees) | MC-R-wait-for-certainty (partial: listed for a4p7; an answer that one cannot act without certainty); MC-F-levee-no-side-effect (loose: certainty resting on 'levees only help') | EXP-F-ran-with-levee (presupposes) |  |

#### Activity 5: Future Floods

| `answer_question_id` | Page | Thinking | Claims (confidence: reason) | Misconceptions | Experiences | Or: what it asks instead |
|---|---|---|---|---|---|---|
| `mi_22371` | a5p1 | interpret-display | — | — | — | **none of ours:** Reading a temperature-anomaly graph (recent years warmer). |
| `mi_22372` | a5p1 | explain-cause | ST-F-026 (partial: a warmer climate, more water vapour, heavier rain (the climate half of ST-F-026)) | MC-R-carbon-water-vapour (partial: the idea that water vapour does not matter); MC-R-ozone-hole-warming (loose: possible in a free answer); MC-R-climate-only-warming-or-weird (loose: as above) | — |  |
| `mi_22377` | a5p2 | interpret-display, compare-runs | ST-F-026 (direct: extreme, very long rain floods more acres); ST-F-003 (partial: reads the maximum of each run's flood line) | MC-F-graph-map-reading (loose: reading the peaks) | EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22378` | a5p2 | interpret-display, compare-runs | ST-F-026 (direct: bigger and longer: 4 days against more than 11); ST-F-032 (partial: the extreme flood lasts far beyond a 4-day storm) | MC-F-floods-stop-with-rain (partial: a student expecting the flood to end with the rain would pick the shortest pair) | EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes); EXP-F-saw-flood-after-rain (presupposes) |  |
| `mi_22375` | a5p2 | judge-risk | ST-F-022 (direct: TE: Bend Fields is the only unpopulated place) | MC-R-risk-is-flood-size-only (loose: choosing by which places flood) | — |  |
| `mi_22379` | a5p2 | judge-risk, explain-consequence | ST-F-022 (direct: justifies who is hurt most) | MC-F-only-flooded-places-affected (partial: the TE exemplar counts travellers, staff and families beyond the flooded buildings) | — |  |
| `mi_22376` | a5p2 | explain-consequence | ST-F-022 (partial: harm to people who are not flooded) | MC-F-only-flooded-places-affected (direct: TE: the university is not flooded but cut off by road closures) | EXP-F-ran (presupposes) |  |
| `mi_22381` | a5p3 | interpret-display, observe-report | ST-F-027 (loose: the land change behind the future-map claim) | — | — |  |
| `mi_22382` | a5p3 | observe-report | — | — | — | **none of ours:** Describe the changes from Silver City to Silver Metropolis (permeability falls with development). |
| `mi_22388` | a5p4 | compare-runs, interpret-display | ST-F-027 (direct: the same storm floods more acres on the future map) | MC-F-flood-size-fixed-by-storm (direct: 'the same amount of area') | EXP-F-compared-given-picture (presupposes); EXP-F-ran (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22383` | a5p4 | compare-runs, interpret-display | ST-F-027 (partial: longer, where ST-F-027 says 'worse') | MC-F-flood-size-fixed-by-storm (direct: 'the same amount of time') | EXP-F-compared-given-picture (presupposes); EXP-F-opened-graph (presupposes) |  |
| `mi_22385` | a5p4 | judge-risk | ST-F-013 (partial: likelihood and people together); ST-F-027 (partial: the future map floods worse) | MC-R-risk-is-people-only (partial: the TE explanation gives both reasons; a student may give only population) | — |  |
| `mi_22384` | a5p4 | judge-risk, explain-cause | ST-F-027 (direct: TE exemplar: the same storm floods more on the future map); ST-F-014 (direct: TE exemplar: permeability is the biggest factor); ST-F-013 (partial: the prompt asks for likelihood and people/property); ST-F-028 (partial: the exemplar reads the change against the Flood Diamond (other factors unchanged)) | MC-R-risk-is-people-only (direct: ST-F-016's other page); MC-F-flood-size-fixed-by-storm (partial: an answer that only the population changed) | EXP-F-compared-given-picture (presupposes) |  |
| `mi_22394` | a5p5 | design-decide, observe-report | ST-F-021 (partial: the snapshot records where the 10 levees went) | — | EXP-F-placed-levee (presupposes); EXP-F-ran-with-levee (presupposes) |  |
| `mi_22390` | a5p5 | design-decide, judge-risk, interpret-display | ST-F-031 (partial: TE exemplar: the city floods wherever the levees go, too much water and impermeable ground); ST-F-022 (partial: protecting the most people) | MC-F-levees-stop-all (direct: an answer that the levees kept everyone dry) | EXP-F-saw-levees-not-keep-dry (presupposes); EXP-F-opened-gauge (presupposes); EXP-F-ran-with-levee (presupposes) |  |
| `mi_22392` | a5p5 | explain-cause | ST-F-030 (direct: TE exemplar: protecting up river puts more water down river); ST-F-023 (partial: the other bank) | MC-F-levee-no-side-effect (direct: 'no unintended consequences') | EXP-F-saw-other-bank-worse (presupposes); EXP-F-ran-with-levee (presupposes) |  |
| `mi_22393` | a5p5 | explain-cause | ST-F-031 (direct: TE exemplar: extreme precipitation and low permeability together increase risk); ST-F-028 (partial: two of the four factors moving toward extremes) | MC-F-levees-stop-all (partial: an answer that levees solve it) | — |  |
| `mi_22395` | a5p6 | predict, interpret-display | ST-F-026 (partial: heavier rain, wider floodplains) | — | — |  |
| `mi_22396` | a5p6 | predict | ST-F-026 (partial: TE: more precipitation and more development); ST-F-027 (loose: development part of the TE explanation) | MC-F-100yr-schedule (loose: frequency reasoning) | — |  |
| `mi_22397` | a5p6 | design-decide, opinion-values | ST-F-019 (loose: levees are one suggestion); ST-F-014 (loose: reduced development in floodplains is another) | — | — |  |
| `mi_22400` | a5p7 | interpret-display | — | — | — | **none of ours:** Reading the flood-trend map (largest decrease: Southwest). |
| `mi_22401` | a5p7 | explain-cause | ST-F-028 (partial: uses several Flood Diamond factors); ST-F-026 (partial: less precipitation, smaller floods); ST-F-011 (loose: TE exemplar: a lower water table) | — | — |  |
| `mi_22403` | a5p7 | explain-cause | ST-F-026 (direct: TE exemplar: heavier downpours raise flood risk); ST-F-031 (loose: if the answer adds development); ST-F-011 (loose: TE exemplar: the water table never falls) | MC-R-climate-only-warming-or-weird (partial: a free answer about climate); MC-R-hedged-means-doubtful (loose: as above); MC-R-single-event-evidence (loose: as above) | — |  |

## 3. Framework → questions

### Claims (all 32 approved flood statements)

A misconception statement (ST-F-002, 005, 006, 009, 010, 012, 015, 016, 017, 020, 024, 029) is reached through its
misconception node ("via").

| Statement | Node | Approved wording | Questions (confidence, page; "via" = through its misconception node) |
|---|---|---|---|
| ST-F-001 | K-LP-F-C2 | The areas next to the river and lower than it are the ones that flood. | 22231 (p, a1p3), 22232 (d, a1p3), 22233 (d, a1p3), 22237 (l, a1p4), 22241 (p, a1p5), 22242 (p, a1p5), 22246 (d, a1p6), 22247 (d, a1p6), 22249 (p, a1p7), 22250 (d, a1p7), 22255 (d, a1p8), 22256 (p, a1p8), 22257 (p, a1p8), 22258 (d, a1p8), 22359 (p, a4p5) |
| ST-F-002 | MC-F-one-place-floods | Only the spot I picked will flood; the rest of the map stays dry. | 22250 (p, a1p7, via MC-F-one-place-floods) |
| ST-F-003 | K-LP-F-P3 | The highest point on the flood line is the most acres that flooded. | 22251 (d, a1p7), 22252 (p, a1p7), 22266 (d, a2p1), 22377 (p, a5p2) |
| ST-F-004 | K-LP-F-C4 | Where the flood goes depends on the rain and on how the land lies together. | 22250 (p, a1p7) |
| ST-F-005 | MC-F-heavy-rain-always-floods | Heavy rain always floods the town, even if the storm is short. | 22269 (d, a2p1, via MC-F-heavy-rain-always-floods), 22267 (d, a2p1, via MC-F-heavy-rain-always-floods), 22268 (p, a2p1, via MC-F-heavy-rain-always-floods) |
| ST-F-006 | MC-F-long-storm-always-floods | A long storm will flood the town even if the rain is light. | 22267 (d, a2p1, via MC-F-long-storm-always-floods), 22268 (p, a2p1, via MC-F-long-storm-always-floods) |
| ST-F-007 | K-LP-F-R3 | To see what the rain does, I should change only one setting at a time. | 22269 (p, a2p1), 22268 (l, a2p1) |
| ST-F-008 | K-LP-F-C4 | How much rain and how long it rains work together to decide how big the flood is. | 22269 (d, a2p1), 22267 (d, a2p1), 22268 (d, a2p1) |
| ST-F-009 | MC-F-floods-stop-with-rain | When the rain stops, the flood is over. | 22252 (l, a1p7, via MC-F-floods-stop-with-rain), 22348 (d, a4p3, via MC-F-floods-stop-with-rain), 22378 (p, a5p2, via MC-F-floods-stop-with-rain) |
| ST-F-010 | MC-F-start-water-irrelevant | How wet the ground already is does not matter; only the size of the storm does. | 22292 (l, a2p5, via MC-F-start-water-irrelevant), 22293 (d, a2p5, via MC-F-start-water-irrelevant), 22298 (p, a2p6, via MC-F-start-water-irrelevant), 22299 (d, a2p6, via MC-F-start-water-irrelevant) |
| ST-F-011 | K-LP-F-C4 | When the water table starts high, even a smaller storm can flood the land. | 22292 (p, a2p5), 22293 (d, a2p5), 22298 (d, a2p6), 22299 (d, a2p6), 22295 (l, a2p6), 22303 (p, a2p7), 22305 (l, a2p7), 22401 (l, a5p7), 22403 (l, a5p7) |
| ST-F-012 | MC-R-risk-is-flood-size-only | The place that floods the most is the place at the highest risk. | 22300 (d, a2p6, via MC-R-risk-is-flood-size-only), 22295 (p, a2p6, via MC-R-risk-is-flood-size-only), 22357 (p, a4p5, via MC-R-risk-is-flood-size-only), 22366 (l, a4p7, via MC-R-risk-is-flood-size-only), 22375 (l, a5p2, via MC-R-risk-is-flood-size-only) |
| ST-F-013 | K-LP-F-R1 | Risk is higher where a flood is likely and there is more to lose. | 22300 (d, a2p6), 22301 (p, a2p6), 22295 (d, a2p6), 22309 (p, a3p1), 22325 (p, a3p4), 22327 (d, a3p4), 22357 (p, a4p5), 22366 (p, a4p7), 22367 (p, a4p7), 22385 (p, a5p4), 22384 (p, a5p4) |
| ST-F-014 | K-LP-F-C7 | Building on farmland and paving it can make floods bigger. | 22263 (l, a1p9), 22276 (p, a2p2), 22309 (p, a3p1), 22313 (l, a3p2), 22312 (p, a3p2), 22320 (d, a3p3), 22323 (p, a3p4), 22324 (d, a3p4), 22325 (p, a3p4), 22327 (d, a3p4), 22331 (p, a3p5), 22332 (p, a3p5), 22335 (p, a3p6), 22384 (d, a5p4), 22397 (l, a5p6) |
| ST-F-015 | MC-F-flood-size-fixed-by-storm | The same storm makes the same flood on any map. | 22320 (p, a3p3, via MC-F-flood-size-fixed-by-storm), 22323 (d, a3p4, via MC-F-flood-size-fixed-by-storm), 22324 (d, a3p4, via MC-F-flood-size-fixed-by-storm), 22327 (p, a3p4, via MC-F-flood-size-fixed-by-storm), 22388 (d, a5p4, via MC-F-flood-size-fixed-by-storm), 22383 (d, a5p4, via MC-F-flood-size-fixed-by-storm), 22384 (p, a5p4, via MC-F-flood-size-fixed-by-storm) |
| ST-F-016 | MC-R-risk-is-people-only | Silver City is at more risk only because more people live there. | 22295 (p, a2p6, via MC-R-risk-is-people-only), 22309 (p, a3p1, via MC-R-risk-is-people-only), 22325 (p, a3p4, via MC-R-risk-is-people-only), 22327 (d, a3p4, via MC-R-risk-is-people-only), 22357 (p, a4p5, via MC-R-risk-is-people-only), 22385 (p, a5p4, via MC-R-risk-is-people-only), 22384 (d, a5p4, via MC-R-risk-is-people-only) |
| ST-F-017 | MC-F-only-flooded-places-affected | A flood only affects people whose buildings are under water. | 22326 (d, a3p4, via MC-F-only-flooded-places-affected), 22339 (p, a4p1, via MC-F-only-flooded-places-affected), 22379 (p, a5p2, via MC-F-only-flooded-places-affected), 22376 (d, a5p2, via MC-F-only-flooded-places-affected) |
| ST-F-018 | K-LP-F-R2 | I can say how sure I am and then explain why using what the model showed. | 22259 (p, a1p8), 22260 (p, a1p8), 22328 (p, a3p4), 22329 (d, a3p4), 22369 (p, a4p7), 22370 (d, a4p7) |
| ST-F-019 | K-LP-F-C7 | A levee can keep water away from the place it protects. | 22335 (l, a3p6), 22343 (l, a4p2), 22354 (p, a4p4), 22355 (d, a4p4), 22360 (d, a4p5), 22358 (d, a4p5), 22397 (l, a5p6) |
| ST-F-020 | MC-F-levee-no-side-effect | A levee only helps; it cannot make things worse anywhere else. | 22358 (d, a4p5, via MC-F-levee-no-side-effect), 22361 (d, a4p6, via MC-F-levee-no-side-effect), 22367 (d, a4p7, via MC-F-levee-no-side-effect), 22370 (l, a4p7, via MC-F-levee-no-side-effect), 22392 (d, a5p5, via MC-F-levee-no-side-effect) |
| ST-F-021 | K-LP-F-P5 | Where I put a levee matters, because water can go around the end of it. | 22360 (p, a4p5), 22358 (d, a4p5), 22362 (p, a4p6), 22394 (p, a5p5) |
| ST-F-022 | K-LP-F-C3 | A flood at the hospital would hurt more people than a flood in an empty field. | 22300 (p, a2p6), 22295 (p, a2p6), 22326 (p, a3p4), 22339 (l, a4p1), 22359 (l, a4p5), 22356 (l, a4p5), 22357 (p, a4p5), 22366 (d, a4p7), 22375 (d, a5p2), 22379 (d, a5p2), 22376 (p, a5p2), 22390 (p, a5p5) |
| ST-F-023 | K-LP-F-R6 | Protecting one side of the river can push more water onto the other side. | 22358 (d, a4p5), 22368 (p, a4p7), 22367 (d, a4p7), 22392 (p, a5p5) |
| ST-F-024 | MC-R-wait-for-certainty | If I cannot be completely sure the levees work, it is better to wait than to build them. | 22329 (l, a3p4, via MC-R-wait-for-certainty), 22370 (p, a4p7, via MC-R-wait-for-certainty) |
| ST-F-025 | K-LP-F-C5 | I can be fairly sure about what the model shows and still not sure about a real flood. | 22260 (l, a1p8), 22329 (p, a3p4), 22370 (d, a4p7) |
| ST-F-026 | K-LP-F-C8 | A heavier storm from a warmer climate can make floods bigger and longer. | 22263 (p, a1p9), 22276 (p, a2p2), 22279 (p, a2p3), 22280 (p, a2p3), 22303 (p, a2p7), 22305 (l, a2p7), 22372 (p, a5p1), 22377 (d, a5p2), 22378 (d, a5p2), 22395 (p, a5p6), 22396 (p, a5p6), 22401 (p, a5p7), 22403 (d, a5p7) |
| ST-F-027 | K-LP-F-R4 | The same storm on the future map will flood Silver Metropolis worse than Silver City today. | 22381 (l, a5p3), 22388 (d, a5p4), 22383 (p, a5p4), 22385 (p, a5p4), 22384 (d, a5p4), 22396 (l, a5p6) |
| ST-F-028 | K-LP-F-R5 | Rain, the shape of the land, the ground and the water table all decide the flood together. | 22336 (d, a3p6), 22384 (p, a5p4), 22393 (p, a5p5), 22401 (p, a5p7) |
| ST-F-029 | MC-F-levees-stop-all | With enough levees in the right places I can keep the city dry, even in extreme rain. | 22390 (d, a5p5, via MC-F-levees-stop-all), 22393 (p, a5p5, via MC-F-levees-stop-all) |
| ST-F-030 | K-LP-F-R6 | A levee that protects one place can mean more water farther down the river. | 22361 (d, a4p6), 22362 (l, a4p6), 22392 (d, a5p5) |
| ST-F-031 | K-LP-F-C8 | Extreme rain and more pavement together make the city harder to protect. | 22390 (p, a5p5), 22393 (d, a5p5), 22403 (l, a5p7) |
| ST-F-032 | K-LP-F-C4 | A flood can keep going after the rain stops, because water is still flowing down the river from upstream. | 22252 (l, a1p7), 22348 (d, a4p3), 22378 (p, a5p2) |

**Claims no question elicits:** none. Every one of the 32 statements has at least one question. **Claims no question
elicits directly:** ST-F-004 (rain and the lie of the land together decide where the flood goes; only partly, in
22250), ST-F-007 (change one setting at a time; the module does the control of variables for the student in its
prompts, as in 22269 and on a2p6, and never asks the student to state or choose it), ST-F-002 (only the picked spot
floods; 22250's own prompt says more than one area flooded, which pre-empts it) and ST-F-024 (wait for certainty; only
22370, partially).

**Where the module first elicits a claim directly**, by page: ST-F-001 a1p3 (photo, before any model use), ST-F-003
a1p7, ST-F-008 a2p1, **ST-F-011 a2p5 (Lab water model)**, ST-F-013 a2p6, **ST-F-014 a3p3 (a prediction, no simulation)**,
ST-F-018 a3p4, **ST-F-019 a4p4 (no simulation)**, ST-F-021 and ST-F-023 a4p5, ST-F-022 and ST-F-025 a4p7, ST-F-026
a5p2, ST-F-027 a5p4, **ST-F-028 a3p6 (fill-in, no simulation)**, **ST-F-030 a4p6 (case study, no simulation)**,
ST-F-031 a5p5, **ST-F-032 a4p3 (video, no simulation)**. Six of the 18 claims are first asked for directly on a page
with no Flood Explorer. Of the 44 direct claim mappings, 31 are on Flood Explorer pages and 13 are off them.

### Misconceptions

| Misconception | Questions that could surface it (confidence, page) |
|---|---|
| MC-F-groundwater-lake | 22290 (l, a2p5), 22291 (p, a2p5) |
| MC-F-100yr-schedule | 22233 (p, a1p3), 22257 (p, a1p8), 22273 (p, a2p2), 22276 (p, a2p2), 22304 (d, a2p7), 22305 (d, a2p7), 22396 (l, a5p6) |
| MC-F-rain-only-in-river | 22232 (l, a1p3), 22290 (p, a2p5) |
| MC-F-sand-more-pore-space | 22312 (l, a3p2) |
| MC-F-graph-map-reading | 22251 (p, a1p7), 22252 (p, a1p7), 22266 (p, a2p1), 22323 (l, a3p4), 22377 (l, a5p2) |
| MC-R-event-due | 22233 (p, a1p3), 22257 (p, a1p8), 22258 (p, a1p8), 22276 (l, a2p2), 22304 (d, a2p7), 22305 (d, a2p7) |
| MC-R-format-longer-likelier | 22273 (l, a2p2) |
| MC-R-wait-for-certainty | 22329 (l, a3p4), 22370 (p, a4p7) |
| MC-R-hedged-means-doubtful | 22403 (l, a5p7) |
| MC-R-ozone-hole-warming | 22372 (l, a5p1) |
| MC-R-ozone-blanket | **none** |
| MC-R-climate-only-warming-or-weird | 22263 (l, a1p9), 22372 (l, a5p1), 22403 (p, a5p7) |
| MC-R-single-event-evidence | 22280 (l, a2p3), 22403 (l, a5p7) |
| MC-R-plastic-recycling-climate | **none** |
| MC-R-carbon-water-vapour | 22372 (p, a5p1) |
| MC-F-floods-stop-with-rain | 22252 (l, a1p7), 22348 (d, a4p3), 22378 (p, a5p2) |
| MC-F-one-place-floods | 22250 (p, a1p7) |
| MC-F-heavy-rain-always-floods | 22269 (d, a2p1), 22267 (d, a2p1), 22268 (p, a2p1) |
| MC-F-long-storm-always-floods | 22267 (d, a2p1), 22268 (p, a2p1) |
| MC-F-start-water-irrelevant | 22292 (l, a2p5), 22293 (d, a2p5), 22298 (p, a2p6), 22299 (d, a2p6) |
| MC-R-risk-is-flood-size-only | 22300 (d, a2p6), 22295 (p, a2p6), 22357 (p, a4p5), 22366 (l, a4p7), 22375 (l, a5p2) |
| MC-R-risk-is-people-only | 22295 (p, a2p6), 22309 (p, a3p1), 22325 (p, a3p4), 22327 (d, a3p4), 22357 (p, a4p5), 22385 (p, a5p4), 22384 (d, a5p4) |
| MC-F-flood-size-fixed-by-storm | 22320 (p, a3p3), 22323 (d, a3p4), 22324 (d, a3p4), 22327 (p, a3p4), 22388 (d, a5p4), 22383 (d, a5p4), 22384 (p, a5p4) |
| MC-F-levee-no-side-effect | 22358 (d, a4p5), 22361 (d, a4p6), 22367 (d, a4p7), 22370 (l, a4p7), 22392 (d, a5p5) |
| MC-F-levees-stop-all | 22390 (d, a5p5), 22393 (p, a5p5) |
| MC-F-only-flooded-places-affected | 22326 (d, a3p4), 22339 (p, a4p1), 22379 (p, a5p2), 22376 (d, a5p2) |

**Misconceptions no question could surface:** MC-R-ozone-blanket and MC-R-plastic-recycling-climate (nothing in the
module asks about the ozone layer, plastics or personal climate actions). Only loosely, through a free answer:
MC-R-ozone-hole-warming, MC-R-hedged-means-doubtful, MC-R-format-longer-likelier and MC-F-sand-more-pore-space. The
seven climate-literature misconceptions (MC-R-*) can appear only in open answers on a1p9, a5p1 and a5p7, none of which
is a Flood Explorer page.

### Experiences

| Experience | Detectable | Questions (relation) |
|---|---|---|
| EXP-F-ran | today | 22249 (presupposes), 22250 (presupposes), 22251 (presupposes), 22252 (presupposes), 22255 (presupposes), 22266 (presupposes), 22267 (presupposes), 22300 (presupposes), 22323 (presupposes), 22329 (presupposes), 22326 (presupposes), 22359 (presupposes), 22377 (presupposes), 22378 (presupposes), 22376 (presupposes), 22388 (presupposes) |
| EXP-F-predicted-then-ran | never | 22246 (part-of), 22247 (part-of), 22249 (presupposes) |
| EXP-F-changed-one-setting | today | 22269 (presupposes), 22268 (presupposes), 22298 (presupposes), 22299 (presupposes) |
| EXP-F-repeated-setup | today | **none** |
| EXP-F-opened-graph | today | 22251 (presupposes), 22252 (presupposes), 22266 (presupposes), 22323 (presupposes), 22324 (presupposes), 22377 (presupposes), 22378 (presupposes), 22388 (presupposes), 22383 (presupposes) |
| EXP-F-opened-gauge | today | 22298 (presupposes), 22299 (presupposes), 22300 (presupposes), 22301 (presupposes), 22295 (presupposes), 22368 (presupposes), 22390 (presupposes) |
| EXP-F-moved-time-slider | today | **none** |
| EXP-F-opened-map-layer | today | **none** |
| EXP-F-placed-levee | today | 22360 (presupposes), 22368 (presupposes), 22394 (presupposes) |
| EXP-F-ran-with-levee | today | 22360 (presupposes), 22358 (presupposes), 22368 (presupposes), 22367 (presupposes), 22370 (presupposes), 22394 (presupposes), 22390 (presupposes), 22392 (presupposes) |
| EXP-F-saw-flood-after-rain | today | 22252 (part-of), 22378 (presupposes) |
| EXP-F-saw-other-bank-worse | never | 22358 (presupposes), 22367 (presupposes), 22392 (presupposes) |
| EXP-F-compared-given-picture | never | 22323 (presupposes), 22324 (presupposes), 22327 (presupposes), 22388 (presupposes), 22383 (presupposes), 22384 (presupposes) |
| EXP-F-met-flood-diamond | never | 22236 (part-of) |
| EXP-F-saw-levees-not-keep-dry | never | 22390 (presupposes) |
| EXP-F-answered-opening | today | **none** |
| EXP-F-surprising-outcome | never | 22249 (part-of) |

No question presupposes EXP-F-repeated-setup, EXP-F-moved-time-slider (only 22266's hint mentions the time slider, and
the peak snapshots of 22360 and 22368 are easier with it but do not need it), EXP-F-opened-map-layer (a3p4 and a5p4
*load* the permeability layer through `mapType`, so the student need not open it) or EXP-F-answered-opening (ours: the
module's nearest items are 22230 and 22264). **EXP-F-opened-graph is close to automatic**: every placement sets
`activeTab=graph`, so the graph tab is showing when the page loads. The experience, as our record detects it (a tab
*opening*), may not fire for a student who only reads the graph the page opened on. Unit B0 should check this.

## 4. The nine placements

### What each page asks, and how free it is

Every placement fixes the map (the `preset` hides the time-period buttons), so **no placement lets the student change the
time period**. Every placement offers all three starting water levels. "Offered" is from the URL and the page table;
"asked" is the page's own text.

| Page | What the page tells the student to do | Settings offered | Levees | Prescribed | Questions on the page |
|---|---|---|---|---|---|
| a1p7 Flood Explorer (Silverton, past) | Watch the intro video; set heavy rain, long storm, water level medium; run; check the a1p6 prediction; read the graph | rain L/M/H; storm S/M/L (Very Long: see the differences below); water L/M/H; tabs maps, graph | none | all three settings, one run | 22249 MC, 22250 OR, 22251 MC, 22252 MC |
| a2p1 Let it Rain (Silverton, past) | "Run the model with several different types of rain storms … adjust both the Amount of Rain and the Storm Duration (water level stays medium) … keep track of the investigations you run" | rain L/M/H; storm S/M/L; water L/M/H; maps, graph | none | water level only (by the page); the questions then prescribe heavy+long (22266), heavy with duration varied (22269) and three named scenarios (22267) | 22266 MC, 22269 OR, 22267 MC, 22268 OR |
| a2p6 Starting Water Level (Silverton, past) | Watch the gauge video; set heavy rain, medium storm; run three times at low, medium, high water level; examine all three gauges | rain L/M/H; storm S/M/L; water L/M/H; maps, graph, 3 gauges | none | all three settings; three runs, varied for the student | 22298 MC, 22299 MC, 22300 MC, 22301 IMG, 22295 OR |
| a3p4 Local effects (Silver City, present) | Look at a given snapshot of Silverton; run Silver City with heavy, long, high; compare map and graph | rain L/M/H; storm S/M/L; water L/M/H; maps, graph, 3 gauges; opens on the permeability layer | none | all three, one run, against a picture | 22323, 22324, 22325 MC; 22327 OR; 22328 MC; 22329 OR; 22326 OR |
| a4p5 Levees (Silver City) | Find what floods with heavy, long, high; place levees to protect the hospital; run; snapshot at the peak; choose one more place to protect | as a3p4, street map | up to 10, placed anywhere | the storm; levee *placement* is free toward a named target (the hospital) | 22359 MC, 22360 IMG, 22358 OR, 22356 MC, 22357 OR |
| a4p7 Can you protect everyone? (Silver City) | "Run several experiments" with heavy, long, medium; "place levees around the river to minimize flood damage risks" | as a4p5 | up to 10, either or both banks | the storm; the goal is open ("minimize risks"), then 22366 narrows it to gauge 1 | 22366 MC, 22368 IMG, 22367 OR, 22369 MC, 22370 OR |
| a5p2 Extreme Rainfall (Silver City) | Numbered steps: run heavy+long+high, record acres; run extreme+very long+high, record acres | rain L/M/H/Extreme; storm S/M/L/Very Long (both from upstream defaults); water L/M/H; 2D (no `view3d`) | none | everything, two runs | 22377 FIB, 22378 MC, 22375 MC, 22379 OR, 22376 OR |
| a5p4 Future problems (Silver Metropolis, future) | Look at a given snapshot of Silver City; run Silver Metropolis with heavy, long, high; compare graphs | rain L/M/H/Extreme; storm S/M/L/Very Long; water L/M/H; 3 gauges; `mapType=perm` | none | all three, one run, against a picture | 22388, 22383, 22385 MC; 22384 OR |
| a5p5 Future floods (Silver Metropolis) | "Add 10 levees to minimize the impacts of flooding for as many people as possible", extreme, long, medium; snapshot; judge effectiveness from three gauges | as a5p4, street map | exactly 10 asked (max 10) | the storm and the count; where the levees go and what "most people" means are the student's | 22394 IMG, 22390 OR, 22392 OR, 22393 OR |

### Does the authored configuration equal our page table?

**The page table matches the authoring on every field it states.** The script checks, for every row: `leveesMax` and
`leveesAvailable` against `maxLevees`; `displays` against `tabs`; the time period against `preset`; Extreme and Very Long
against `extremeRain` and `veryLongStorm` where the URL sets them; and every `askSources` quote of the row against the
current page text. All 9 rows pass with **zero differences**. The differences below all lie between **Concord's
authored URLs** and **what our page loads** (`pages.json`, the parameters our page passes). They matter for unit B0,
because the students ran Concord's URLs, not ours:

1. **Keys spelled with a question mark inside the name.** a1p7 `&?veryLongStorm=false`; a2p6 `&?veryLongStorm=false`,
   `&?view3d=true` and `&?rainStrength= [0.0025, 0.005, 0.009, 0.02]`; a5p4 and a5p5
   `&?rainStrength=[0.0025,0.005,0.0125,0.01]`. `pages.json` writes these keys clean, and
   `docs/completion/011-F6.md` 6(a) measured that our page applies them. **Whether Concord's page applied them is not
   verified.** If the simulation reads such a key literally (`?veryLongStorm`), then on Concord's pages a1p7 and a2p6
   offered **Very Long** (upstream default `true`), a2p6 ran the **default** rain strengths (heavy 0.0075, not 0.009)
   and opened in **2D** (upstream default `view3d: false`, read from the bundled simulation), and a5p4 and a5p5 ran the
   default rain strengths. Under the defaults, extreme rain raises the river more than heavy; under the authored values
   it is the other way round, as the page table's flags note. B0 can settle this from the logs: a `StormDurationUpdated`
   to Very Long, or a run with `stormDuration` 4, on a1p7 or a2p6.
2. **a2p6's URL contains a line break** between `veryLongStorm=false` and `&?view3d=true`. How Concord's player handled
   it is not known.
3. **a5p4 `mapType=perm`.** The simulation's layer names are `street`, `topo` and `permeability`, read from the bundled
   simulation in `apps/activity/public/sim/flooding-model/assets/`. Its map texture falls back to the permeability
   texture for any other name, but the permeability legend and the active map button check for `"permeability"`
   exactly. So on a5p4 (Concord's page and ours alike) the permeability picture probably shows with no legend and no
   map button marked active, and a logged layer name would be `perm`. This was read from code; it was not run.
4. **a5p2 sets none of `extremeRain`, `veryLongStorm` or `view3d`.** Extreme and Very Long are offered (upstream
   defaults), as the page table records. The page opens in 2D, unlike every other placement. Ours does the same.
5. **a4p5's URL has no `index.html`** (`https://flood.concord.org?preset=…`) and ends with line breaks. This is harmless.

The page table's existing flags already record items 1 and 4 from our page's side. Item 3 and the Concord-side reading
of item 1 are new.

### Ranking: most guided to most open

1. **a5p2** (most guided). Numbered steps, two fully prescribed runs, a fill-in that records their outcomes. The two runs
   change rain amount and storm length together.
2. **a2p6.** Three fully prescribed runs; the one variable is stepped through low, medium and high for the student.
   Gauges add something to look at, not something to choose.
3. **a1p7.** One fully prescribed run whose purpose is to check a prediction. The Teacher Edition's "digging deeper" tip
   suggests free play, but nothing on the page asks for it.
4. **a3p4.** One fully prescribed run, compared with a given picture.
5. **a5p4.** The same design as a3p4 on the future map.
6. **a4p5.** Storm prescribed. Levee placement is free but aimed at one named target (the hospital), followed by a
   values choice (22356 and 22357).
7. **a4p7.** Storm prescribed. "Run several experiments … place levees … to minimize flood damage risks" is an open
   design goal over several runs, but its first question (22366) narrows the task to which bank at gauge 1.
8. **a2p1.** **The only placement where the student chooses the storm**: rain amount and duration, 9 combinations, with
   the water level held, and the page asks them to "keep track of the investigations". It is the nearest thing in the
   module to open causal inquiry. It ranks below a5p5 because three of its four questions prescribe particular runs
   (22266, 22269, 22267), so the free exploration is framed by its questions.
9. **a5p5** (most open). A goal-only task: the storm is fixed, but where the 10 levees go, whom to protect ("as many
   people as possible") and how to judge success (three gauges) are the student's. There is no step list and no hint.
   Its three open responses ask for evaluation, side effects and synthesis. It is the nearest thing to **open design**
   inquiry.

**For the plan's question Q5:** open *causal* inquiry is nearest on **a2p1**; open *design* inquiry is nearest on
**a5p5**, then a4p7. No placement leaves the map free, so every cross-map claim (ST-F-014, ST-F-027, ST-F-031) can only
be compared against a given picture or across pages, never within a student's own set of runs.

## 5. The arc: learning goals and the order of ideas

### What the module says it teaches

- **Module** (Flood Module Introduction; the Teacher Edition framing on a1p2). The guiding question: *How will (or might)
  river flood risks and impacts change over the next 100 years?* The four scientific factors of the Flood Diamond
  (precipitation, topography, permeability, water table), plus human factors (development along rivers, population,
  mitigation such as dams and levees). Hazard, impact and risk, distinguished explicitly (Teacher Edition, a1p8). The
  learning goals F1 to F8 in the hazard-construct document, which our store holds verbatim as LP-F-C1..C8. The NGSS
  practices: models, argument from evidence, analysing data (LP-F-P1..P3). Uncertainty moving from personal toward
  scientific (the Teaching Uncertainty and Risk guide; LP-F-R2).
- **A1 Go with the Flow (topography and frequency).** The flood as a phenomenon and its impacts (video), the Flood
  Diamond introduced, then topography: low, flat land near rivers floods first; the floodplain. First Flood Explorer run
  (prediction checked). Real-data flood trends. The first certainty question.
- **A2 Here Comes the Flood (precipitation and water table).** Recurrence (10-year and 500-year floods), precipitation
  trends; in the model, the amount and duration of rain together; stream gauges and warnings; the water table (Lab
  model, then the Flood Explorer's gauges); risk as likelihood plus damage (a2p6); a case study (Turkey River)
  synthesising three factors.
- **A3 Permeability Problems.** Development near rivers; permeability (Lab model); Silverton against Silver City; risk;
  certainty; flash floods; green space as mitigation. The framing tip: "By working with all four factors of the Flood
  Diamond, students now have the tools to effectively reason through most any flood scenario".
- **A4 Flood Hazards.** Inundation and strong currents; impacts and benefits; flooding after rain stops; levees
  (topography); levee placement and values; unintended consequences downstream (Valley Park and Fenton) and across the
  river; certainty.
- **A5 Future Floods.** Warming, water vapour and precipitation; extreme rain in the model; impacts by population; the
  future map; levees against extreme rain; future hazard maps; the four factors applied to regional trends.

### Against `lesson-flooding-model.json` and `knowledge-edges-flood.json`

**Where the orders match.** The factor sequence topography (A1), then rain (A2), water table (A2), permeability (A3) is
the store's main route ("the four factors of the Flood Diamond, each first", `dependencies-flood.json` picture). The
store's edges follow it: ST-F-008 after ST-F-001, ST-F-011 requires ST-F-008, ST-F-014 after ST-F-011, ST-F-019 after
ST-F-014. Levees come before their side effects (ST-F-021, 023 and 030 require ST-F-019). The future map comes after
the heavier storm (ST-F-027 after ST-F-026), and both precede their combination (ST-F-031 requires both). Control of
variables (R3, a2p1 and a2p6) precedes comparison across maps (R4, a3p4), which precedes the Flood Diamond whole (R5).
Uncertainty (C5) precedes certainty-with-evidence (R2): both start at a1p8. The lesson's per-page learning points agree
with the questions on each Flood Explorer page. Each Flood Explorer page's direct elicitations fall under the
learning points the lesson lists for that page, with two exceptions (checked against `lesson-flooding-model.json`
`pages`): a3p4 asks for ST-F-013 directly (22327), but the lesson does not list LP-F-R1 for a3p4; a4p7 asks for ST-F-022
directly (22366), but the lesson does not list LP-F-C3 for a4p7. These are proposed as page additions in section 6, P1.

**Where the module asks before our edges say the claim is reachable, or in a different order:**

1. **The whole (ST-F-028) at a3p6.** `managed_interactive_22336` asks, as a keyed fill-in, for all four factors at
   their extremes. That is the "whole" claim, at the end of Activity 3. Our store places ST-F-028 at a5p4 and a5p5 with
   an order-only edge to ST-F-027 (a5p4, `basis: inferred`). The A3 framing tip states the module's intent that the
   four factors are reasoned together from the end of A3. The conceptual prerequisites ST-F-001, 008, 011 and 014 are
   all met by a3p4. Only the order-only edge to ST-F-027 is contradicted.
2. **The climate half of LP-F-C8 before LP-F-C7.** `K-LP-F-C8 requires K-LP-F-C7` (inferred: "F8 names land management,
   a human action covered by F7"). The module elicits the climate side of C8 (precipitation change, bigger floods) in
   A1 and A2 (22263 a1p9; 22276 a2p2; 22279 and 22280 a2p3; 22303 a2p7), before any human-action idea (A3). The edge
   holds for the land-management half only.
3. **ST-F-026 before ST-F-023.** The curricular-order edge ST-F-026 → ST-F-023 (order-only, implied by order) holds for
   the model version (a5p2 after a4p7). The module asks for the real-data version (more precipitation, bigger floods)
   from A1 onward (22263, 22279, 22280, 22303).
4. **First elicitations off the simulation pages.** ST-F-011 at a2p5 from the **Lab water model** (22293, direct), a
   page before a2p6. ST-F-014 at a3p2 and a3p3 (Lab permeability model, then a prediction) before a3p4. ST-F-019 at a4p4
   (no simulation). ST-F-030 at a4p6 (a case study) before a4p7 and a5p5. ST-F-032 at a4p3 (a video), where the
   Teacher Edition says the Flood Explorer "do[es] not address what happens up river". This contradicts no edge. But
   `statements-flood.json` `pages` and `reveal-flood.json` `availableOn` list Flood Explorer pages only (by design:
   GAP-F-14), so a student's first statement of these claims, in the module as it stands, is on a page our record
   never sees.
5. **ST-F-023 is asked at a4p5, not only a4p7.** 22358 asks how the levees "affected the hospital **and the area across
   the river**" (direct). The store lists ST-F-023 on a4p7 only (`statements-flood.json`). The order ST-F-023 (a4p5)
   then ST-F-030 (a4p6) is consistent with the edge ST-F-030 → ST-F-023. Only the page list is short.
6. **ST-F-014 hinted in A2.** 22276's exemplar (a2p2) names impervious surfaces, before ST-F-011 (a2p5 and a2p6). This
   is a partial elicitation; it does not contradict the order-only edge ST-F-014 → ST-F-011 in substance.

**The reverse (our store assumes a claim the module never gets to):** ST-F-007 (control of variables) is never asked of
the student. The module does the controlling for them: it prescribes the held settings (a2p1, a2p6) or changes two
settings at once (a5p2; 22267's hint). ST-F-004 (an interaction of rain and land) is never asked directly. ST-F-032's
approved wording keeps "because water is still flowing down the river from upstream", the mechanism the Teacher Edition
says the model does not show. The claim record already removes that reason (`claims-flood.json`, ST-F-032 truth
evidence), so this is recorded, not proposed.

## 6. Proposals for the owner (NOT applied)

Each item names its evidence. Wording below is ours, for discussion. It is not proposed statement text: new
statements go through the statement wording review.

### Claims the module clearly targets that our store lacks

- **C1. A flood affects people beyond the flooded places** (roads cut, services out of reach). This is the true side of
  ST-F-017 / MC-F-only-flooded-places-affected, which has no true counterpart: the same pattern as GAP-F-06, which the
  owner approved as ST-F-032. Evidence: 22326 (a3p4, Route 8; exemplar: "people may be cut off from the places they need
  to go"), 22376 (a5p2, Brookside University "will not experience direct flood risks but they will be impacted"),
  22379 (a5p2), 22339 (a4p1). Two of the questions are on Flood Explorer pages.
- **C2. Saturation: when the ground is already full of water, rain cannot soak in, so it runs off and floods.** This is
  the mechanism under ST-F-011. Evidence: 22292 and 22293 (a2p5) exemplars; the Summary Table guide ("When they both
  reached the top of the river the land flooded"). It bears on GAP-F-07 (flood has one true mechanism claim).
- **C3. Runoff: rain soaks into farmland but runs off pavement**, and floods come two ways (the river overflows, or rain
  stays on the surface). This is the mechanism under ST-F-014. Evidence: 22312 (a3p2) exemplar; the a3p5 page text "floods
  can occur in two ways: First, when rivers overflow and second, when rain water stays on the surface"; 22332.
- **C4. A levee raises the bank (it changes the topography), so more water is needed before the land behind it
  floods.** This is the mechanism under ST-F-019. Evidence: 22354 (keyed topography) and 22355 exemplar (a4p4); the
  Summary Table guide, Activity 4 row.
- **C5. Recurrence: a "500-year" flood is a likelihood, not a schedule; bigger floods are rarer; repeated large floods
  mean conditions changed.** The store has MC-F-100yr-schedule and MC-R-event-due as nodes with **no statement and no
  true claim**. The module keys them: 22304 ("Yes", another 500-year flood is likely soon), 22273 (the 10-year flood is
  more likely), 22272, and the a2p7 discussion tip.
- **C6. A permeable buffer (green space) between river and city lowers flood damage.** This is mitigation by land use.
  LP-F-C7 names "not building near flood-prone areas", and the A3 framing tip names green space as the mitigation the
  activity examines. Evidence: 22335 (a3p6) exemplar.
- **C7 (smaller).** Floods also bring benefits; a flood is a natural phenomenon that becomes a hazard near people
  (22342, a4p2; the a1p6 tip). GAP-F-04 already lists LP-F-C1 as "rival-only" with the recommendation "leave out". This
  evidence is for the owner's look at that gap.
- **C8 (smaller).** Reading a gauge: river stage or discharge above normal means flooding. This would be a
  representation "about" statement for the gauges, like ST-F-003 for the graph. Evidence: 22287 (a2p4); 22298 and 22299
  (a2p6) are answered from the gauges.
- **C9 (smaller).** Duration as an outcome. 22323 (a3p4) and 22383 (a5p4) ask whether the developed or future map floods
  **longer**. ST-F-014 says "bigger" and ST-F-027 says "worse". Either the claims' outcome could name duration, or the
  rubric could count duration under them.
- **Recorded, not proposed:** water flows faster on steep slopes and downhill to the river (22237, 22239, 22240). The
  Flood Explorer shows no flow speed (GAP-F-12 notes "flows" appears only as movement).

### Claims of ours the module never elicits directly

ST-F-004, ST-F-007, ST-F-002 and ST-F-024 (section 3). For ST-F-007 in particular, the module prescribes control of
variables rather than asking for it. If the engine is to elicit it, that is new elicitation, not a reading of the
module.

### Misconceptions the authoring's wrong options or feedback imply, which we lack

- **M1. "Floods only do harm."** 22342 (a4p2) opens "It might seem like there are only negative impacts from flooding";
  22344's distractors ("crops watered") are its mirror image.
- **M2 (a framework decision, not proposed as a node). The module's own key reasons the way our rival idea does.**
  22325's Teacher Edition explanation justifies "Silver City now" by population alone. Our store treats
  "Silver City is at more risk only because more people live there" (ST-F-016) as the rival idea on a3p4. Unit C0 needs
  the owner to rule: is a population-only justification on 22325 and 22327 coded as the misconception, or as correct
  per the module's key? **Bail-out item: a framework decision, not decided here.**
- **M3 (weak).** Water moves at the same speed everywhere (22239, option 4). Floods recur because the topography changed
  or the weather was colder (22303 distractors). Developed areas flash-flood because they are flatter, rainier, or have
  lower water tables (22331 distractors). Discharge is unrelated to flood risk (22287, option 3 and its feedback). Each
  is a single authored distractor with no Teacher Edition or literature support. They are recorded for C0, not proposed
  as nodes.

### Dependency edges the module's order contradicts

- **E1.** `ST-F-028 order-only → ST-F-027` (dependencies-flood.json, `inferred`): the module asks for the whole at a3p6
  (22336), and the A3 framing tip states that intent (section 5, item 1).
- **E2.** `K-LP-F-C8 requires K-LP-F-C7` (knowledge-edges-flood.json, `inferred`): holds for land management only; the
  climate half is asked in A1 and A2 (section 5, item 2).
- **E3 (soft).** `ST-F-026 curricular-order → ST-F-023`: holds for the model version only (section 5, item 3).

### Page assignments and the page table

- **P1.** ST-F-023's `pages` lacks a4p5 (22358 is direct). The lesson's a3p4 learning points lack LP-F-R1 (22327 asks
  ST-F-013 directly), and its a4p7 learning points lack LP-F-C3 (22366 asks ST-F-022 directly). ST-F-030's lacks a4p6 (22361; a non-simulation page, so this
  is recorded under GAP-F-14 rather than as a page). ST-F-011's first elicitation is a2p5 (the Lab model, outside our
  record).
- **P2.** The page table equals the authoring on every field it states (section 4). The **Concord-side** differences
  (question-mark keys on a1p7, a2p6, a5p4 and a5p5; a2p6's line break; a5p4 `mapType=perm`; a5p2 with no `view3d`)
  are not page-table errors. They are **things B0 must check in the logs**, because the students ran Concord's URLs.
  Proposed: one flag per affected row naming the Concord-side reading, once B0 settles it.

## 7. Recommended coding list (for the plan's owner decision Q3)

### Open-response and image questions on, or directly after, the Flood Explorer pages

33 questions meet the rule: on a placement page (24), or on the page directly after one (9). **32 are recommended**:
22382 (describe the map changes) carries no claim of ours and is left out. **Tier 1 (21 questions, at least one direct
claim or misconception), code first:**

| Question | Page | Type | Claims it could carry | Misconceptions it could show |
|---|---|---|---|---|
| 22250 | a1p7 | OR | ST-F-001 (d), ST-F-004 (p) | MC-F-one-place-floods (p) |
| 22255 | a1p8 | OR | ST-F-001 (d) | — |
| 22258 | a1p8 | OR | ST-F-001 (d) | MC-R-event-due (p) |
| 22269 | a2p1 | OR | ST-F-008 (d), ST-F-007 (p) | MC-F-heavy-rain-always-floods (d) |
| 22268 | a2p1 | OR | ST-F-008 (d), ST-F-007 (l) | MC-F-heavy-rain-always-floods (p), MC-F-long-storm-always-floods (p) |
| 22295 | a2p6 | OR | ST-F-013 (d), ST-F-022 (p), ST-F-011 (l) | MC-R-risk-is-flood-size-only (p), MC-R-risk-is-people-only (p) |
| 22305 | a2p7 | OR | ST-F-026 (l), ST-F-011 (l) | MC-F-100yr-schedule (d), MC-R-event-due (d) |
| 22327 | a3p4 | OR | ST-F-013 (d), ST-F-014 (d) | MC-R-risk-is-people-only (d), MC-F-flood-size-fixed-by-storm (p) |
| 22329 | a3p4 | OR | ST-F-018 (d), ST-F-025 (p) | MC-R-wait-for-certainty (l) |
| 22326 | a3p4 | OR | ST-F-022 (p); true side of ST-F-017 (proposal C1) | MC-F-only-flooded-places-affected (d) |
| 22360 | a4p5 | IMG | ST-F-019 (d), ST-F-021 (p) | — |
| 22358 | a4p5 | OR | ST-F-019 (d), ST-F-021 (d), ST-F-023 (d) | MC-F-levee-no-side-effect (d) |
| 22361 | a4p6 | OR | ST-F-030 (d) | MC-F-levee-no-side-effect (d) |
| 22367 | a4p7 | OR | ST-F-023 (d), ST-F-013 (p) | MC-F-levee-no-side-effect (d) |
| 22370 | a4p7 | OR | ST-F-018 (d), ST-F-025 (d) | MC-R-wait-for-certainty (p) |
| 22379 | a5p2 | OR | ST-F-022 (d) | MC-F-only-flooded-places-affected (p) |
| 22376 | a5p2 | OR | ST-F-022 (p); proposal C1 | MC-F-only-flooded-places-affected (d) |
| 22384 | a5p4 | OR | ST-F-027 (d), ST-F-014 (d), ST-F-013 (p), ST-F-028 (p) | MC-R-risk-is-people-only (d), MC-F-flood-size-fixed-by-storm (p) |
| 22390 | a5p5 | OR | ST-F-031 (p), ST-F-022 (p) | MC-F-levees-stop-all (d) |
| 22392 | a5p5 | OR | ST-F-030 (d), ST-F-023 (p) | MC-F-levee-no-side-effect (d) |
| 22393 | a5p5 | OR | ST-F-031 (d), ST-F-028 (p) | MC-F-levees-stop-all (p) |

**Tier 2 (11 questions, partial or loose only):** 22256 (a1p8 IMG, ST-F-001), 22260 (a1p8 OR, ST-F-018 and ST-F-025,
photo evidence), 22276 (a2p2 OR, ST-F-026 and ST-F-014; MC-F-100yr-schedule), 22301 (a2p6 IMG, ST-F-013), 22332 (a3p5
OR, ST-F-014; proposal C3), 22357 (a4p5 OR, ST-F-013 and ST-F-022; both risk misconceptions), 22362 (a4p6 IMG,
ST-F-021 and ST-F-030), 22368 (a4p7 IMG, ST-F-023), 22381 (a5p3 IMG, ST-F-027), 22394 (a5p5 IMG, ST-F-021), 22397 (a5p6
OR, ST-F-019 and ST-F-014). The seven image questions carry a drawing plus, for some, a description. Coding them needs
the snapshot as well as the text, and whether the snapshot is readable is a question for C0.

**Also worth coding, though not near a placement** (each is the module's first or only direct elicitation of a claim,
or a prediction a later run can revise): 22247 (a1p6, the prediction behind EXP-F-predicted-then-ran, ST-F-001), 22293
(a2p5, ST-F-011 and MC-F-start-water-irrelevant), 22320 (a3p3, the ST-F-014 prediction), 22348 (a4p3, the only direct
ST-F-032 and MC-F-floods-stop-with-rain), 22355 (a4p4, ST-F-019), 22403 (a5p7, ST-F-026 and the climate
misconceptions). Of these, 22247 and 22320 pair a stated prediction with a run on the next page, which suits unit C3's
revision analysis.

### Multiple-choice and fill-in questions whose options map onto a claim or a misconception

These are coded from the key alone (correctness from the authoring), with the option that carries each idea:

| Question | Page | Option → idea |
|---|---|---|
| 22246 | a1p6 | C (key) → ST-F-001 prediction; A, B, D → not low ground (no node of ours) |
| 22249 | a1p7 | no key; "No" → EXP-F-surprising-outcome (the prediction missed) |
| 22251, 22266 | a1p7, a2p1 | 1400 (key) → ST-F-003; others → MC-F-graph-map-reading (axis errors). 22251's key feedback is wrong (section 1) |
| 22252 | a1p7 | 4 days (key) → reading duration; 2 days → may be MC-F-floods-stop-with-rain or an axis error (the key cannot separate them) |
| **22267** | a2p1 | medium+long (key) → ST-F-008; heavy+short → **MC-F-heavy-rain-always-floods**; light+very long → **MC-F-long-storm-always-floods** (not runnable on a2p1) |
| 22273 | a2p2 | 500-year → MC-F-100yr-schedule / MC-R-format-longer-likelier |
| 22290 | a2p5 | "in the river" only → MC-F-rain-only-in-river (partial) |
| **22298 + 22299** | a2p6 | as a pair: a different answer at low and high → ST-F-011; the same flooding at both → **MC-F-start-water-irrelevant** |
| **22300** | a2p6 | gauge 3 (key) → ST-F-013; gauge 1 → **MC-R-risk-is-flood-size-only** |
| 22303 | a2p7 | rain and water table (keys) → ST-F-026 and ST-F-011 (partial) |
| **22304** | a2p7 | "No" → **MC-F-100yr-schedule / MC-R-event-due** |
| **22323, 22324** | a3p4 | "same" options → **MC-F-flood-size-fixed-by-storm**; keys → ST-F-014 |
| 22325 | a3p4 | key → ST-F-013 or ST-F-014 by the explanation (22327); see M2 |
| 22336 | a3p6 | fill-in high/low/low/high → ST-F-028 |
| 22354 | a4p4 | topography (key) → proposal C4; the Teacher Edition accepts the others |
| 22366, 22375 | a4p7, a5p2 | the populated places (keys) → ST-F-022 |
| 22377 | a5p2 | fill-in → ST-F-026, **key swapped** (section 1) |
| 22378 | a5p2 | 4 vs >11 (key) → ST-F-026 and ST-F-032 (partial); "1 day vs >5" → may be MC-F-floods-stop-with-rain |
| **22388, 22383** | a5p4 | "same" options → **MC-F-flood-size-fixed-by-storm**; keys → ST-F-027 |
| 22385 | a5p4 | key → ST-F-013 or ST-F-027 by the explanation (22384) |
| 22259, 22328, 22369 | a1p8, a3p4, a4p7 | certainty ratings (no key) → pair with 22260, 22329 and 22370 (ST-F-018) |

**Size of the recommended list:** 32 open-response and image questions (21 in tier 1, 11 in tier 2), plus 6 optional
off-placement ones, plus 28 multiple-choice and fill-in items (each member of a pair counted) coded from the key, three of them certainty ratings with no key.

## What this means for the engine (inferred)

- The engine's first chance to hear most claims is a question on a Flood Explorer page, but six claims are first asked
  for on pages our record does not see. If the engine elicits a claim on a simulation page, the student may already
  have stated it, from a photo, the Lab model or a video, earlier in the module.
- Control of variables (ST-F-007) is done *for* the student everywhere except a2p1. On a2p1, a stall detector for "two
  settings changed at once" has its only natural home.
- a5p5 and a2p1 are where unaided open behaviour can be observed. Every other placement prescribes its runs, so
  "followed the instruction or not" (B2) is most informative there.

## Not verified

- **Read:** every count, prompt, option, key, feedback text, Teacher Edition field and URL above comes from the
  authoring file, checked by the script. The equality of the two authoring copies was checked as parsed JSON. The page
  table and `pages.json` comparison was run by the script. The `mapType` fallback and the `view3d` default were read
  from the bundled simulation's minified code, not run.
- **Inferred:** every claim, misconception, experience and thinking-kind mapping, and its confidence; the ranking of
  placements; the arc comparisons; the proposals; the reading of 22404's position.
- **Not established:** how Concord's player and the simulation treated `?`-prefixed keys and a2p6's line break; whether
  the Activity Player's question numbers match the file order; which of the 17 numeric gaps were questions, and what the
  25 older ids asked; whether students saw this authoring (ORIENTATION section 8 says it may have drifted).
