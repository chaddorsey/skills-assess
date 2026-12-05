# A0: data profile of the flood cohort (no student text)

Plan 015, unit A0. Aggregates only. Rendered by `tools/flood-data/build-a0-profile.mjs` from the CSV outputs of the
`tools/flood-data/a0-*.sql` files; do not edit by hand (edit the template and re-run). Every table says what its
denominator is. Cells that would show a count of 1 to 4 read "fewer than 5", and a column marked "(n)" in its header
is a count column (the convention `check-no-ids.mjs` checks). Findings are tagged **measured** (a count from the
data), **coded** (rests on response coding; none here, no text was read) or **inferred** (our reasoning).

## Method

- Query tool: `cc-data query` (DuckDB) over `flood-2517-completers` (logs) and `flood-2517-completers-answers`
  (answers, history), run by `tools/flood-data/run.sh`, which puts the cohort CTE of ORIENTATION section 5
  (`cohort.sql`, verbatim) and an event view (`events-cte.sql`) in front of each `a0-*.sql` file.
- Logs join on distinct `user_id` (one row per student); answers and history join on `run_remote_endpoint`
  (312 learner runs for 308 students).
- A **placement** is one of the nine Flood Explorer `interactive_id`s of ORIENTATION section 2, named by our page ids
  (`a1p7`, `a2p1`, `a2p6`, `a3p4`, `a4p5`, `a4p7`, `a5p2`, `a5p4`, `a5p5` for activity and page). An event is on a
  placement when `extras.interactive_id` equals that placement's ref id.
- A **run** is one `SimulationStarted` event. A simulation **end** is one `SimulationEnded` event. These are not 1:1
  (see section 2.1).
- Not read, by construction: `answer_text`, `answer`, `interactive_state_raw`, the `answer_text` key of event
  parameters, every teacher column. Text appears only as `length(answer_text)`.
- The event parameters read are `rainIntensity`, `stormDuration`, `startingWaterLevel`, `presetName`,
  `activeTimePeriod`, `levees` (length only), `reason`, `value` (tab and map-layer names), `target_type`: none is text.

## 1. Headline counts (measured)

All four ORIENTATION counts are reproduced exactly. Denominator: the 308-student cohort.

| measure | n (n) |
|---|---|
| cohort_log_events | 805717 |
| students_with_logs | 307 |
| cohort_students | 308 |
| learner_runs | 312 |
| final_answers | 39353 |
| students_with_final_answers | 308 |
| history_versions | 83584 |
| students_with_history | 307 |
| events_double_counted_if_per_enrollment | 13562 |

Notes. `learner_runs` exceeds `cohort_students` because a few students are enrolled in two classes. Joining the logs
per enrollment instead of per user would add the last row's number of events (the double count ORIENTATION warns
about). Students without logs, and students without history, are the small exceptions ORIENTATION section 3 records
(each group fewer than 5); every cohort student has final answers.

## 2. The nine Flood Explorer placements (measured)

### 2.1 Who ran what, how many runs, how runs end

Denominators: students = the 307 with logs; "any event" = any event carrying that placement's interactive id (mouse
enter and leave included); the median is over students with at least one run on the placement; the two last columns
use the placement's own Ended and Started event totals as denominators.

| page_id | students_any_event (n) | students_with_start (n) | pct_any_who_started | median_runs | started_events (n) | ended_events (n) | ended_by_itself (n) | pct_of_ended_by_itself | pct_of_started_by_itself |
|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 284 | 244 | 86 | 4 | 1006 | 322 | 133 | 41.3 | 13.2 |
| a2p1 | 291 | 227 | 78 | 5 | 1149 | 633 | 161 | 25.4 | 14 |
| a2p6 | 281 | 210 | 75 | 4 | 1058 | 509 | 152 | 29.9 | 14.4 |
| a3p4 | 281 | 139 | 49 | 2 | 336 | 133 | 72 | 54.1 | 21.4 |
| a4p5 | 283 | 220 | 78 | 2 | 781 | 332 | 82 | 24.7 | 10.5 |
| a4p7 | 279 | 197 | 71 | 2 | 725 | 316 | 57 | 18 | 7.9 |
| a5p2 | 284 | 214 | 75 | 3 | 807 | 481 | 261 | 54.3 | 32.3 |
| a5p4 | 250 | 123 | 49 | 1 | 190 | 90 | 68 | 75.6 | 35.8 |
| a5p5 | 282 | 195 | 69 | 2 | 614 | 329 | 101 | 30.7 | 16.4 |

Runs per student, among students with at least one run on the placement (min, quartiles, max, mean):

| page_id | students_any_event (n) | students_with_start (n) | runs_min | runs_q1 | runs_median | runs_q3 | runs_max | runs_mean | total_starts (n) | total_starts_with_params (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 284 | 244 | 1 | 2 | 4 | 5 | 23 | 4.12 | 1006 | 871 |
| a2p1 | 291 | 227 | 1 | 2 | 5 | 7 | 20 | 5.06 | 1149 | 936 |
| a2p6 | 281 | 210 | 1 | 3 | 4 | 6 | 30 | 5.04 | 1058 | 859 |
| a3p4 | 281 | 139 | 1 | 1 | 2 | 3 | 11 | 2.42 | 336 | 308 |
| a4p5 | 283 | 220 | 1 | 1 | 2 | 4 | 26 | 3.55 | 781 | 763 |
| a4p7 | 279 | 197 | 1 | 1 | 2 | 4 | 40 | 3.68 | 725 | 700 |
| a5p2 | 284 | 214 | 1 | 2 | 3 | 5 | 19 | 3.77 | 807 | 805 |
| a5p4 | 250 | 123 | 1 | 1 | 1 | 2 | 8 | 1.54 | 190 | 190 |
| a5p5 | 282 | 195 | 1 | 1 | 2 | 4 | 50 | 3.15 | 614 | 613 |

Reading. The nine placements account for all 6,666 `SimulationStarted` events in the cohort. A natural end is the
minority of Ended events everywhere except `a3p4`, `a5p2` and `a5p4`; in total 1,087 of 6,666 runs (16.3%) end by themselves.
Only 47 `SimulationEnded` events exist per 100 `SimulationStarted` (all placements): a run that is stopped, paused or
left behind produces a `SimulationStopped` or nothing, not an Ended. So "share of runs ending ByItself" has two
honest denominators (Ended events, or Started events); both are shown. **measured**

### 2.2 `SimulationEnded` by reason

Denominator: `SimulationEnded` events on the placement (`ended_total`). `pct_of_started` divides by the placement's
`SimulationStarted` events.

| page_id | reason | ended_events (n) | ended_total (n) | pct_of_ended | started_events (n) | pct_of_started |
|---|---|---|---|---|---|---|
| a1p7 | ByItself | 133 | 322 | 41.3 | 1006 | 13.2 |
| a1p7 | SimulationRestarted | 122 | 322 | 37.9 | 1006 | 12.1 |
| a1p7 | SimulationReloaded | 61 | 322 | 18.9 | 1006 | 6.1 |
| a1p7 | TopBarReloadButtonClicked | 6 | 322 | 1.9 | 1006 | 0.6 |
| a2p1 | SimulationRestarted | 280 | 633 | 44.2 | 1149 | 24.4 |
| a2p1 | SimulationReloaded | 187 | 633 | 29.5 | 1149 | 16.3 |
| a2p1 | ByItself | 161 | 633 | 25.4 | 1149 | 14 |
| a2p1 | TopBarReloadButtonClicked | 5 | 633 | 0.8 | 1149 | 0.4 |
| a2p6 | SimulationRestarted | 242 | 509 | 47.5 | 1058 | 22.9 |
| a2p6 | ByItself | 152 | 509 | 29.9 | 1058 | 14.4 |
| a2p6 | SimulationReloaded | 111 | 509 | 21.8 | 1058 | 10.5 |
| a2p6 | TopBarReloadButtonClicked | fewer than 5 | 509 | 0.8 | 1058 | 0.4 |
| a3p4 | ByItself | 72 | 133 | 54.1 | 336 | 21.4 |
| a3p4 | SimulationRestarted | 29 | 133 | 21.8 | 336 | 8.6 |
| a3p4 | SimulationReloaded | 29 | 133 | 21.8 | 336 | 8.6 |
| a3p4 | TopBarReloadButtonClicked | fewer than 5 | 133 | 2.3 | 336 | 0.9 |
| a4p5 | SimulationRestarted | 151 | 332 | 45.5 | 781 | 19.3 |
| a4p5 | SimulationReloaded | 92 | 332 | 27.7 | 781 | 11.8 |
| a4p5 | ByItself | 82 | 332 | 24.7 | 781 | 10.5 |
| a4p5 | TopBarReloadButtonClicked | 7 | 332 | 2.1 | 781 | 0.9 |
| a4p7 | SimulationRestarted | 181 | 316 | 57.3 | 725 | 25 |
| a4p7 | SimulationReloaded | 76 | 316 | 24.1 | 725 | 10.5 |
| a4p7 | ByItself | 57 | 316 | 18 | 725 | 7.9 |
| a4p7 | TopBarReloadButtonClicked | fewer than 5 | 316 | 0.6 | 725 | 0.3 |
| a5p2 | ByItself | 261 | 481 | 54.3 | 807 | 32.3 |
| a5p2 | SimulationRestarted | 135 | 481 | 28.1 | 807 | 16.7 |
| a5p2 | SimulationReloaded | 83 | 481 | 17.3 | 807 | 10.3 |
| a5p2 | TopBarReloadButtonClicked | fewer than 5 | 481 | 0.4 | 807 | 0.2 |
| a5p4 | ByItself | 68 | 90 | 75.6 | 190 | 35.8 |
| a5p4 | SimulationReloaded | 12 | 90 | 13.3 | 190 | 6.3 |
| a5p4 | SimulationRestarted | 10 | 90 | 11.1 | 190 | 5.3 |
| a5p5 | SimulationRestarted | 165 | 329 | 50.2 | 614 | 26.9 |
| a5p5 | ByItself | 101 | 329 | 30.7 | 614 | 16.4 |
| a5p5 | SimulationReloaded | 61 | 329 | 18.5 | 614 | 9.9 |
| a5p5 | TopBarReloadButtonClicked | fewer than 5 | 329 | 0.6 | 614 | 0.3 |

### 2.3 Event counts by type, and students by type

First block: events. Second block: distinct students (denominator per placement is `students_any_event` above).
`all_placements` for students is distinct students over the nine placements. Mouse enter and leave are high volume and
low signal. Rows are the simulation event types of ORIENTATION section 6 (plus zoom and camera clicks).

| block | event | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) | all_placements (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| events | AddRemoveLeveeModeDisabled | 0 | 0 | 0 | 0 | 235 | 207 | 0 | 0 | 217 | 659 |
| events | AddRemoveLeveeModeEnabled | 0 | 0 | 0 | 0 | 511 | 449 | 0 | 0 | 488 | 1448 |
| events | CameraResetClicked | 44 | 19 | 22 | 20 | 33 | 27 | 13 | 5 | 21 | 204 |
| events | LeveeAdded | 0 | 0 | 0 | 0 | 1707 | 2135 | 0 | 0 | 3188 | 7030 |
| events | LeveeRemoved | 0 | 0 | 0 | 0 | 495 | 866 | 0 | 0 | 777 | 2138 |
| events | MapLayerChanged | 166 | 39 | 20 | 53 | 22 | fewer than 5 | 0 | fewer than 5 | 17 | 325 |
| events | RainIntensityUpdated | 315 | 685 | 300 | 246 | 320 | 276 | 620 | 156 | 290 | 3208 |
| events | SidePanelTabChanged | 288 | 75 | 3072 | 550 | 464 | 307 | 214 | 94 | 711 | 5775 |
| events | SimulationClicked | 467 | 133 | 491 | 181 | 2136 | 2179 | 300 | 67 | 2553 | 8507 |
| events | SimulationEnded | 322 | 633 | 509 | 133 | 332 | 316 | 481 | 90 | 329 | 3145 |
| events | SimulationMouseEnter | 3740 | 4448 | 4406 | 2807 | 3771 | 3108 | 4192 | 1594 | 3166 | 31232 |
| events | SimulationMouseLeave | 3210 | 3482 | 4078 | 2580 | 3146 | 2583 | 3305 | 1368 | 2646 | 26398 |
| events | SimulationReloaded | 136 | 308 | 184 | 80 | 138 | 107 | 147 | 14 | 92 | 1206 |
| events | SimulationRestarted | 222 | 495 | 407 | 229 | 203 | 250 | 240 | 14 | 207 | 2267 |
| events | SimulationStarted | 1006 | 1149 | 1058 | 336 | 781 | 725 | 807 | 190 | 614 | 6666 |
| events | SimulationStopped | 311 | 326 | 397 | 115 | 391 | 379 | 327 | 71 | 276 | 2593 |
| events | StartingWaterLevelUpdated | 200 | 138 | 636 | 229 | 296 | 123 | 327 | 128 | 72 | 2149 |
| events | StormDurationUpdated | 278 | 760 | 89 | 202 | 281 | 257 | 540 | 135 | 254 | 2796 |
| events | TimeSliderChanged | 972 | 431 | 623 | 235 | 450 | 440 | 316 | 52 | 328 | 3847 |
| events | TopBarReloadButtonClicked | 6 | 8 | fewer than 5 | 18 | 7 | 6 | fewer than 5 | 0 | fewer than 5 | 54 |
| events | ZoomInClicked | 90 | 49 | 41 | 51 | 65 | 33 | 11 | 13 | 13 | 366 |
| events | ZoomOutClicked | 65 | 36 | 42 | 51 | 35 | 24 | 17 | 10 | 9 | 289 |
| students | AddRemoveLeveeModeDisabled | 0 | 0 | 0 | 0 | 108 | 77 | 0 | 0 | 93 | 173 |
| students | AddRemoveLeveeModeEnabled | 0 | 0 | 0 | 0 | 192 | 172 | 0 | 0 | 212 | 228 |
| students | CameraResetClicked | 27 | 11 | 14 | 15 | 24 | 18 | 9 | 5 | 14 | 65 |
| students | LeveeAdded | 0 | 0 | 0 | 0 | 145 | 134 | 0 | 0 | 183 | 194 |
| students | LeveeRemoved | 0 | 0 | 0 | 0 | 88 | 87 | 0 | 0 | 128 | 167 |
| students | MapLayerChanged | 45 | 11 | 9 | 17 | 9 | fewer than 5 | 0 | fewer than 5 | 6 | 79 |
| students | RainIntensityUpdated | 189 | 208 | 152 | 143 | 192 | 173 | 204 | 116 | 176 | 246 |
| students | SidePanelTabChanged | 118 | 33 | 153 | 82 | 92 | 131 | 36 | 22 | 111 | 225 |
| students | SimulationClicked | 86 | 33 | 52 | 52 | 133 | 114 | 45 | 33 | 156 | 240 |
| students | SimulationEnded | 163 | 164 | 148 | 92 | 153 | 129 | 200 | 74 | 129 | 252 |
| students | SimulationMouseEnter | 254 | 256 | 249 | 253 | 272 | 270 | 280 | 240 | 281 | 302 |
| students | SimulationMouseLeave | 251 | 254 | 248 | 251 | 269 | 269 | 277 | 237 | 280 | 302 |
| students | SimulationReloaded | 83 | 109 | 73 | 41 | 76 | 57 | 90 | 11 | 53 | 201 |
| students | SimulationRestarted | 117 | 142 | 134 | 60 | 100 | 93 | 123 | 11 | 69 | 217 |
| students | SimulationStarted | 244 | 227 | 210 | 139 | 220 | 197 | 214 | 123 | 195 | 274 |
| students | SimulationStopped | 135 | 131 | 121 | 69 | 140 | 120 | 117 | 42 | 108 | 236 |
| students | StartingWaterLevelUpdated | 100 | 60 | 181 | 138 | 183 | 80 | 183 | 110 | 46 | 238 |
| students | StormDurationUpdated | 184 | 196 | 53 | 135 | 186 | 168 | 200 | 115 | 171 | 240 |
| students | TimeSliderChanged | 194 | 130 | 124 | 68 | 129 | 106 | 94 | 20 | 79 | 265 |
| students | TopBarReloadButtonClicked | 6 | fewer than 5 | fewer than 5 | 16 | 6 | fewer than 5 | fewer than 5 | 0 | fewer than 5 | 33 |
| students | ZoomInClicked | 37 | 16 | 14 | 25 | 24 | 17 | 7 | 8 | 9 | 97 |
| students | ZoomOutClicked | 26 | 13 | 14 | 22 | 12 | 14 | 9 | 6 | 7 | 80 |

### 2.4 Settings on `SimulationStarted`

Counts of `SimulationStarted` events by value, per placement (rows: a setting and its value; columns: placements).
"(empty)" means the event carried no parameters (see section 8). `levees_placed` is the length of the `levees` list at
the start of the run, which can include levees the student placed earlier or levees the placement pre-places; it is
not "levees the student placed on this run". `stormDuration` is recorded as the numbers 1 to 4, not as words. For the
share within a placement and setting, divide by that placement's `started_events` (section 2.1).

| setting | value | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) |
|---|---|---|---|---|---|---|---|---|---|---|
| activeTimePeriod | past | 871 | 936 | 859 | 0 | 0 | 0 | 0 | 0 | 0 |
| activeTimePeriod | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| levees_placed | 0 | 871 | 936 | 859 | 308 | 389 | 214 | 805 | 190 | 168 |
| levees_placed | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| presetName | past | 871 | 936 | 859 | 0 | 0 | 0 | 0 | 0 | 0 |
| presetName | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| rainIntensity | heavy | 526 | 568 | 539 | 239 | 616 | 598 | 333 | 157 | 38 |
| rainIntensity | medium | 344 | 265 | 317 | 69 | 142 | 102 | 39 | 21 | 87 |
| rainIntensity | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| rainIntensity | light | fewer than 5 | 103 | fewer than 5 | 0 | 5 | 0 | fewer than 5 | 0 | fewer than 5 |
| startingWaterLevel | medium | 647 | 876 | 382 | 68 | 166 | 512 | 161 | 29 | 565 |
| startingWaterLevel | high | 217 | 41 | 219 | 240 | 597 | 188 | 638 | 161 | 47 |
| startingWaterLevel | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| startingWaterLevel | low | 7 | 19 | 258 | 0 | 0 | 0 | 6 | 0 | fewer than 5 |
| stormDuration | 3 | 484 | 416 | 87 | 232 | 606 | 588 | 343 | 157 | 481 |
| stormDuration | 2 | 366 | 292 | 768 | 74 | 155 | 110 | 47 | 21 | 94 |
| stormDuration | (empty) | 135 | 213 | 199 | 28 | 18 | 25 | fewer than 5 | 0 | fewer than 5 |
| stormDuration | 1 | 21 | 228 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | fewer than 5 | 0 | fewer than 5 |
| activeTimePeriod | present | 0 | 0 | 0 | 308 | 763 | 700 | 805 | 0 | 0 |
| presetName | present | 0 | 0 | 0 | 308 | 763 | 700 | 805 | 0 | 0 |
| levees_placed | 10 | 0 | 0 | 0 | 0 | 97 | 81 | 0 | 0 | 374 |
| levees_placed | 2 | 0 | 0 | 0 | 0 | 72 | 25 | 0 | 0 | fewer than 5 |
| levees_placed | 4 | 0 | 0 | 0 | 0 | 54 | 86 | 0 | 0 | 5 |
| levees_placed | 3 | 0 | 0 | 0 | 0 | 34 | 71 | 0 | 0 | fewer than 5 |
| levees_placed | 1 | 0 | 0 | 0 | 0 | 34 | 15 | 0 | 0 | fewer than 5 |
| levees_placed | 5 | 0 | 0 | 0 | 0 | 20 | 45 | 0 | 0 | fewer than 5 |
| levees_placed | 8 | 0 | 0 | 0 | 0 | 17 | 28 | 0 | 0 | 12 |
| levees_placed | 9 | 0 | 0 | 0 | 0 | 16 | 21 | 0 | 0 | 29 |
| levees_placed | 7 | 0 | 0 | 0 | 0 | 16 | 50 | 0 | 0 | 10 |
| levees_placed | 6 | 0 | 0 | 0 | 0 | 12 | 64 | 0 | 0 | fewer than 5 |
| levees_placed | 11 | 0 | 0 | 0 | 0 | fewer than 5 | 0 | 0 | 0 | fewer than 5 |
| rainIntensity | extreme | 0 | 0 | 0 | 0 | 0 | 0 | 432 | 12 | 487 |
| stormDuration | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 411 | 12 | 36 |
| activeTimePeriod | future | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 190 | 613 |
| presetName | future | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 190 | 613 |
| levees_placed | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | fewer than 5 |

### 2.5 Time on the placement

Per student, first to last event on the placement (client clock, `event_time`), among students with any event on it.
`span` = last minus first. `active` = the sum of gaps between consecutive events that are at most 5 minutes (a stated
rule, not a measurement of attention). Minutes. The last column counts students whose span exceeds one day (a return
visit). Denominator: `students` on the row.

| page_id | students (n) | span_q1_min | span_median_min | span_q3_min | active_q1_min | active_median_min | active_q3_min | students_span_over_1_day (n) |
|---|---|---|---|---|---|---|---|---|
| a1p7 | 284 | 1.8 | 3.9 | 8.6 | 1.7 | 3.5 | 6.1 | 19 |
| a2p1 | 291 | 1.5 | 4.4 | 12.4 | 1.3 | 3.8 | 6.8 | 19 |
| a2p6 | 281 | 1.9 | 4.2 | 9.4 | 1.7 | 3.8 | 6 | 18 |
| a3p4 | 281 | 1.3 | 4.8 | 12.5 | 1 | 3.1 | 6.3 | 15 |
| a4p5 | 283 | 1.6 | 4.3 | 11.9 | 1.4 | 3.4 | 6.6 | 17 |
| a4p7 | 279 | 1 | 2.7 | 7 | 0.8 | 2.4 | 5.1 | 9 |
| a5p2 | 284 | 1.6 | 3.2 | 6.8 | 1.4 | 2.8 | 5 | 11 |
| a5p4 | 250 | 0.3 | 1.2 | 2.9 | 0.3 | 1.1 | 2.1 | 8 |
| a5p5 | 282 | 1.2 | 3.1 | 7.5 | 1 | 2.7 | 5.5 | 7 |

Reading. Median active time on a placement is about 1 to 4 minutes; the shortest is `a5p4` (about 1 minute). **measured**. **inferred**: these are short sessions for inquiry; the data cannot say how long
students thought before acting.

### 2.6 Feature use (students)

Students who used each feature at least once on the placement. Denominator: `students_any_event` (section 2.1). Tab
names are as logged (`maps`, `graph`, `gauge1` to `gauge3`); a cell of 0 means no student, which can mean the tab or
tool does not exist on that placement (for example, `a1p7` and `a2p1` log only `maps` and `graph`; levee events appear
only on `a4p5`, `a4p7` and `a5p5`).

| feature | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) |
|---|---|---|---|---|---|---|---|---|---|
| layer:any | 45 | 11 | 9 | 17 | 9 | fewer than 5 | 0 | fewer than 5 | 6 |
| layer:permeability | 38 | 9 | 5 | 10 | 6 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| layer:street | 39 | 11 | 8 | 12 | 5 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| layer:topo | 34 | 8 | 5 | 14 | 9 | fewer than 5 | 0 | fewer than 5 | fewer than 5 |
| tab:any | 118 | 33 | 153 | 82 | 92 | 131 | 36 | 22 | 111 |
| tab:graph | 105 | 30 | 82 | 65 | 69 | 48 | 32 | 17 | 84 |
| tab:maps | 117 | 32 | 44 | 50 | 45 | 22 | 10 | 12 | 38 |
| time_slider | 194 | 130 | 124 | 68 | 129 | 106 | 94 | 20 | 79 |
| tab:gauge1 | 0 | 0 | 149 | 61 | 48 | 114 | 27 | 14 | 69 |
| tab:gauge2 | 0 | 0 | 145 | 53 | 46 | 15 | 22 | 10 | 63 |
| tab:gauge3 | 0 | 0 | 142 | 58 | 45 | 14 | 24 | 9 | 58 |
| levee_added | 0 | 0 | 0 | 0 | 145 | 134 | 0 | 0 | 183 |
| levee_mode_enabled | 0 | 0 | 0 | 0 | 192 | 172 | 0 | 0 | 212 |
| levee_removed | 0 | 0 | 0 | 0 | 88 | 87 | 0 | 0 | 128 |

The same with event counts (all students pooled):

| feature | a1p7 (n) | a2p1 (n) | a2p6 (n) | a3p4 (n) | a4p5 (n) | a4p7 (n) | a5p2 (n) | a5p4 (n) | a5p5 (n) |
|---|---|---|---|---|---|---|---|---|---|
| layer:any | 166 | 39 | 20 | 53 | 22 | fewer than 5 | 0 | fewer than 5 | 17 |
| layer:permeability | 50 | 11 | 5 | 13 | 7 | fewer than 5 | 0 | fewer than 5 | 5 |
| layer:street | 53 | 15 | 9 | 17 | 5 | fewer than 5 | 0 | fewer than 5 | 5 |
| layer:topo | 63 | 13 | 6 | 23 | 10 | fewer than 5 | 0 | fewer than 5 | 7 |
| tab:any | 288 | 75 | 3072 | 550 | 464 | 307 | 214 | 94 | 711 |
| tab:graph | 134 | 36 | 190 | 146 | 112 | 75 | 52 | 28 | 184 |
| tab:maps | 154 | 39 | 98 | 89 | 60 | 25 | 12 | 16 | 61 |
| time_slider | 972 | 431 | 623 | 235 | 450 | 440 | 316 | 52 | 328 |
| tab:gauge1 | 0 | 0 | 1027 | 123 | 111 | 166 | 64 | 21 | 180 |
| tab:gauge2 | 0 | 0 | 968 | 100 | 96 | 23 | 44 | 19 | 174 |
| tab:gauge3 | 0 | 0 | 789 | 92 | 85 | 18 | 42 | 10 | 112 |
| levee_added | 0 | 0 | 0 | 0 | 1707 | 2135 | 0 | 0 | 3188 |
| levee_mode_enabled | 0 | 0 | 0 | 0 | 511 | 449 | 0 | 0 | 488 |
| levee_removed | 0 | 0 | 0 | 0 | 495 | 866 | 0 | 0 | 777 |

## 3. Dates (measured)

Event time is the client clock in UTC. Denominators: 805,717 events, 307 students with logs.

| measure | value (n) |
|---|---|
| events_before_2026 | 32684 |
| events_before_2026_05_01 | 65682 |
| events_before_2026_05_01_by_received_time | 65682 |
| max_event_time | 2026-12-03 21:04:35 |
| max_received_time | 2026-12-03 21:04:44.117 |
| min_event_time | 2023-02-11 04:45:31 |
| min_received_time | 2023-02-11 04:45:30.786 |
| month_2023-02 | 1030 events / fewer than 5 students |
| month_2024-09 | 55 events / fewer than 5 students |
| month_2024-10 | fewer than 5 events / fewer than 5 students |
| month_2025-06 | 5 events / fewer than 5 students |
| month_2025-09 | 8920 events / 28 students |
| month_2025-10 | 22385 events / 29 students |
| month_2025-11 | 287 events / fewer than 5 students |
| month_2026-01 | 10127 events / 27 students |
| month_2026-02 | 3853 events / fewer than 5 students |
| month_2026-03 | 4646 events / 13 students |
| month_2026-04 | 14372 events / 16 students |
| month_2026-05 | 183981 events / 111 students |
| month_2026-06 | 66900 events / 67 students |
| month_2026-07 | 20882 events / 5 students |
| month_2026-08 | 11353 events / 12 students |
| month_2026-09 | 139487 events / 78 students |
| month_2026-10 | 125084 events / 52 students |
| month_2026-11 | 188420 events / 64 students |
| month_2026-12 | 3928 events / 7 students |
| students_before_2026_05_01_by_received_time | 35 |
| students_with_all_events_before_2026_05_01 | fewer than 5 |
| students_with_event_before_2026_05_01 | 35 |

Reading. 65,682 events (8.2%) and 35 students fall before 2026-05-01, as ORIENTATION says (35 students; about 1,100
events from 2023 and 2024). Using the server clock (`received_time`) gives the same two numbers, so the clock choice
does not matter for this cut. The cohort rule keyed on each student's latest activity, so these students started
earlier and finished in May 2026 or later.

## 4. Lab water model placements and the video (measured)

Lab water model (a2p5 is activity 2 page 5; a3p2 is activity 3 page 2). Students and events, any event on the
placement; denominator 307 students with logs.

| page_id | kind | events (n) | students (n) |
|---|---|---|---|
| a2p5 | Lab water model | 2698 | 257 |
| a3p2 | Lab water model | 1825 | 245 |

By event name:

| page_id | event | events (n) | students (n) |
|---|---|---|---|
| a2p5 | SliderChanged | 594 | 231 |
| a2p5 | StartedModel | 576 | 247 |
| a2p5 | ButtonClicked | 554 | 98 |
| a2p5 | ReloadedModel | 422 | 196 |
| a2p5 | PulldownChanged | 344 | 186 |
| a2p5 | StoppedModel | 177 | 106 |
| a2p5 | ReloadedInteractive | 21 | 11 |
| a2p5 | FullScreenStarted | fewer than 5 | fewer than 5 |
| a2p5 | AboutDialogOpened | fewer than 5 | fewer than 5 |
| a2p5 | AboutDialogClosed | fewer than 5 | fewer than 5 |
| a2p5 | CreditsDialogOpened | fewer than 5 | fewer than 5 |
| a2p5 | CreditsDialogClosed | fewer than 5 | fewer than 5 |
| a3p2 | ButtonClicked | 1061 | 140 |
| a3p2 | StartedModel | 350 | 244 |
| a3p2 | SliderChanged | 219 | 125 |
| a3p2 | StoppedModel | 140 | 92 |
| a3p2 | ReloadedModel | 38 | 29 |
| a3p2 | ReloadedInteractive | 11 | 10 |
| a3p2 | FullScreenStarted | 6 | 5 |

Video. The PBS video placement (`103716-MwInteractive`, activity 1 page 2) carries **no** events under its own
interactive id. Video events (`video started`, `video stopped`, `video time scrubber used`) appear under
`ManagedInteractive` ids instead (six distinct ids). So "students who watched the video" cannot be read from the
placement; it can be read from those events:

| event | events (n) | students (n) | distinct_interactive_ids (n) | events_under_103716 (n) |
|---|---|---|---|---|
| video time scrubber used | 5949 | 112 | 6 | 0 |
| video started | 1519 | 223 | 6 | 0 |
| video stopped | 1442 | 210 | 6 | 0 |

## 5. Questions (measured)

The portal counts 128 questions; the authoring snapshot has 171 `ManagedInteractive` question rows. In the cohort,
**151** `question_id`s have a final answer: **128** are in the current authoring and **23** are not.
ORIENTATION says 153 and 25: those are the figures for all 984 learners in the 38 classes; restricted to the cohort
the two are 151 and 23 (query `a0-questions-by-activity.sql`, which also reproduces the 128 and the 39,353).
Each of the 23 non-current ids has fewer than 5 students, and none has any history version. The other 43 authoring
rows (171 minus 128) were answered by no cohort student.

By activity (activity from `flood-2517-interactives.csv`; "not in current authoring" are the 23 ids):

| activity | authoring_question_rows (n) | answered_question_ids (n) | authoring_rows_never_answered (n) | final_answers (n) | history_versions (n) |
|---|---|---|---|---|---|
| 1 | 42 | 33 | 9 | 10040 | 19193 |
| 2 | 38 | 26 | 12 | 8025 | 15011 |
| 3 | 28 | 21 | 7 | 6486 | 15324 |
| 4 | 34 | 25 | 9 | 7699 | 18419 |
| 5 | 29 | 23 | 6 | 7080 | 15637 |
| not in current authoring | 0 | 23 | 0 | 23 | 0 |

By type (denominators: 39,353 final answers; 83,584 history versions). Text length is `length(answer_text)` of the
final answer in characters, over final answers with non-empty text; `final_with_empty_text` counts the rest. The
image-question text is the written part of a drawing or snapshot answer; most image answers have none.

| question_type | in_authoring | question_ids (n) | final_answers (n) | history_versions (n) | final_with_empty_text (n) | len_q1 | len_median | len_q3 |
|---|---|---|---|---|---|---|---|---|
| iframe_interactive | false | fewer than 5 | fewer than 5 | 0 | 0 |  |  |  |
| iframe_interactive | true | fewer than 5 | 615 | 1556 | 0 |  |  |  |
| image_question | true | 11 | 3354 | 7592 | 2462 | 23 | 61.5 | 120 |
| multiple_choice | false | 14 | 14 | 0 | 0 |  |  |  |
| multiple_choice | true | 62 | 18982 | 28466 | 0 |  |  |  |
| open_response | false | 8 | 8 | 0 | 0 | 1 | 1 | 1 |
| open_response | true | 53 | 16379 | 45970 | 154 | 51 | 102 | 179 |

**Share `submitted`: not computable.** The `submitted` column is NULL in every one of the 39,353 final answers and
83,584 history rows, and the `answer` and `report_state` JSON carry no `submitted` key (checked by key names only).
The last column of the per-question table, `students_submit_event`, is a proxy only: students with a log
`focus out` event on a submit button for that question's interactive (it exists only for questions with a submit
button, and a student can press submit without that being a final state).

Per question. `act` and `pg` are the activity and authored page position. `students_final` = students with a final
answer (denominator: 308). Versions per student are over students with at least one history version
(`students_with_history`); `v_*` are min, quartiles, max of versions per student. `len_*` are quartiles of final text
length for open response and image questions (blank for other types, and for any question with fewer than 5
students). `in_authoring` false marks the 23 ids not in the current authoring.

| question_id | question_type | in_authoring | act | pg | students_final (n) | students_with_history (n) | history_versions (n) | v_min | v_q1 | v_median | v_q3 | v_max | final_empty_text (n) | len_q1 | len_median | len_q3 | students_submit_event (n) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| managed_interactive_353043 | multiple_choice | true | 1 | 1 | 286 | 256 | 267 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_353044 | multiple_choice | true | 1 | 1 | 284 | 254 | 290 | 1 | 1 | 1 | 1 | 7 | 0 |  |  |  |  |
| managed_interactive_353045 | multiple_choice | true | 1 | 1 | 285 | 255 | 266 | 1 | 1 | 1 | 1 | 6 | 0 |  |  |  |  |
| managed_interactive_353046 | multiple_choice | true | 1 | 1 | 285 | 255 | 261 | 1 | 1 | 1 | 1 | 2 | 0 |  |  |  |  |
| managed_interactive_353047 | multiple_choice | true | 1 | 1 | 284 | 254 | 279 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22229 | multiple_choice | true | 1 | 2 | 292 | 262 | 910 | 1 | 2 | 3 | 4 | 17 | 0 |  |  |  | 225 |
| managed_interactive_22230 | open_response | true | 1 | 2 | 308 | 278 | 833 | 1 | 1 | 2 | 3 | 24 | 23 | 25 | 61 | 138 |  |
| managed_interactive_22231 | image_question | true | 1 | 3 | 306 | 276 | 677 | 1 | 2 | 2 | 3 | 15 | 220 | 16.25 | 51 | 98.25 | 241 |
| managed_interactive_22232 | open_response | true | 1 | 3 | 308 | 278 | 969 | 1 | 1 | 2 | 4 | 30 | 19 | 55 | 100 | 159 |  |
| managed_interactive_22233 | open_response | true | 1 | 3 | 308 | 279 | 868 | 1 | 1 | 2 | 4 | 23 | 0 | 59.75 | 98.5 | 163 |  |
| managed_interactive_22236 | multiple_choice | true | 1 | 4 | 308 | 278 | 382 | 1 | 1 | 1 | 1 | 9 | 0 |  |  |  | 232 |
| managed_interactive_22237 | multiple_choice | true | 1 | 4 | 308 | 278 | 997 | 1 | 2 | 3 | 4 | 22 | 0 |  |  |  | 236 |
| managed_interactive_22239 | multiple_choice | true | 1 | 5 | 307 | 277 | 336 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22240 | open_response | true | 1 | 5 | 308 | 278 | 757 | 1 | 1 | 2 | 3 | 26 | 0 | 48 | 86 | 124 |  |
| managed_interactive_22241 | multiple_choice | true | 1 | 5 | 307 | 277 | 290 | 1 | 1 | 1 | 1 | 2 | 0 |  |  |  |  |
| managed_interactive_22242 | open_response | true | 1 | 5 | 308 | 278 | 838 | 1 | 1 | 2 | 4 | 19 | fewer than 5 | 55.5 | 95 | 145 |  |
| managed_interactive_22244 | multiple_choice | true | 1 | 6 | 308 | 278 | 435 | 1 | 1 | 1 | 2 | 5 | 0 |  |  |  | 236 |
| managed_interactive_22245 | multiple_choice | true | 1 | 6 | 308 | 278 | 463 | 1 | 1 | 2 | 2 | 5 | 0 |  |  |  | 238 |
| managed_interactive_22246 | multiple_choice | true | 1 | 6 | 308 | 278 | 341 | 1 | 1 | 1 | 1 | 5 | 0 |  |  |  |  |
| managed_interactive_22247 | open_response | true | 1 | 6 | 308 | 278 | 882 | 1 | 1 | 2 | 4 | 35 | 0 | 51 | 93 | 150 |  |
| managed_interactive_22249 | multiple_choice | true | 1 | 7 | 306 | 276 | 302 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22250 | open_response | true | 1 | 7 | 308 | 278 | 883 | 1 | 1 | 2 | 4 | 26 | fewer than 5 | 49 | 86 | 147 |  |
| managed_interactive_22251 | multiple_choice | true | 1 | 7 | 307 | 277 | 384 | 1 | 1 | 1 | 2 | 5 | 0 |  |  |  | 236 |
| managed_interactive_22252 | multiple_choice | true | 1 | 7 | 306 | 277 | 400 | 1 | 1 | 1 | 2 | 7 | 0 |  |  |  | 238 |
| managed_interactive_22255 | open_response | true | 1 | 8 | 308 | 278 | 804 | 1 | 1 | 2 | 3 | 20 | fewer than 5 | 63 | 103 | 172.5 |  |
| managed_interactive_22256 | image_question | true | 1 | 8 | 300 | 271 | 606 | 1 | 2 | 2 | 2 | 6 | 202 | 25.25 | 68 | 121.5 | 235 |
| managed_interactive_22257 | multiple_choice | true | 1 | 8 | 306 | 276 | 283 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22258 | open_response | true | 1 | 8 | 308 | 278 | 712 | 1 | 1 | 2 | 3 | 23 | fewer than 5 | 50.5 | 92 | 160 |  |
| managed_interactive_22259 | multiple_choice | true | 1 | 8 | 307 | 277 | 315 | 1 | 1 | 1 | 1 | 5 | 0 |  |  |  |  |
| managed_interactive_22260 | open_response | true | 1 | 8 | 308 | 278 | 809 | 1 | 1 | 2 | 4 | 22 | fewer than 5 | 68 | 110 | 179 |  |
| managed_interactive_22262 | multiple_choice | true | 1 | 9 | 307 | 277 | 940 | 1 | 2 | 2 | 4 | 32 | 0 |  |  |  | 232 |
| managed_interactive_22263 | open_response | true | 1 | 9 | 307 | 277 | 829 | 1 | 1 | 2 | 3 | 21 | 0 | 50 | 93 | 160.5 |  |
| managed_interactive_22264 | open_response | true | 1 | 9 | 307 | 277 | 585 | 1 | 1 | 1 | 2 | 14 | 6 | 7 | 42 | 95 |  |
| managed_interactive_22266 | multiple_choice | true | 2 | 1 | 308 | 278 | 301 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22267 | multiple_choice | true | 2 | 1 | 308 | 278 | 340 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22268 | open_response | true | 2 | 1 | 308 | 278 | 868 | 1 | 1 | 2 | 4 | 24 | fewer than 5 | 69.25 | 124 | 194 |  |
| managed_interactive_22269 | open_response | true | 2 | 1 | 308 | 278 | 555 | 1 | 1 | 1 | 2 | 16 | 0 | 15 | 47 | 73.25 |  |
| managed_interactive_22272 | multiple_choice | true | 2 | 2 | 307 | 277 | 296 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  | 237 |
| managed_interactive_22273 | multiple_choice | true | 2 | 2 | 307 | 277 | 291 | 1 | 1 | 1 | 1 | 2 | 0 |  |  |  | 236 |
| managed_interactive_22276 | open_response | true | 2 | 2 | 308 | 278 | 801 | 1 | 1 | 1.5 | 3 | 30 | 0 | 49 | 102 | 172.5 |  |
| managed_interactive_22278 | multiple_choice | true | 2 | 3 | 308 | 278 | 317 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22279 | open_response | true | 2 | 3 | 308 | 278 | 934 | 1 | 1 | 2 | 4 | 26 | fewer than 5 | 54.5 | 95 | 166 |  |
| managed_interactive_22280 | open_response | true | 2 | 3 | 308 | 278 | 1039 | 1 | 1 | 2 | 5 | 34 | fewer than 5 | 76 | 134 | 222 |  |
| managed_interactive_22282 | multiple_choice | true | 2 | 3 | 308 | 278 | 290 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22285 | multiple_choice | true | 2 | 4 | 308 | 278 | 572 | 1 | 1 | 2 | 3 | 11 | 0 |  |  |  | 239 |
| managed_interactive_22286 | open_response | true | 2 | 4 | 308 | 278 | 712 | 1 | 1 | 1 | 3 | 20 | 0 | 56 | 97 | 158.75 |  |
| managed_interactive_22287 | multiple_choice | true | 2 | 4 | 308 | 278 | 316 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  | 235 |
| managed_interactive_22290 | multiple_choice | true | 2 | 5 | 308 | 278 | 374 | 1 | 1 | 1 | 2 | 5 | 0 |  |  |  |  |
| managed_interactive_22291 | image_question | true | 2 | 5 | 306 | 276 | 705 | 1 | 2 | 2 | 3 | 11 | 259 | 7.5 | 38 | 78 | 241 |
| managed_interactive_22292 | open_response | true | 2 | 5 | 308 | 278 | 714 | 1 | 1 | 1 | 3 | 23 | fewer than 5 | 58 | 95 | 149 |  |
| managed_interactive_22293 | open_response | true | 2 | 5 | 308 | 278 | 722 | 1 | 1 | 1 | 3 | 23 | fewer than 5 | 61 | 103 | 158.5 |  |
| managed_interactive_22295 | open_response | true | 2 | 6 | 308 | 279 | 839 | 1 | 1 | 1 | 3 | 39 | 7 | 39 | 91 | 167 |  |
| managed_interactive_22298 | multiple_choice | true | 2 | 6 | 308 | 278 | 428 | 1 | 1 | 1 | 2 | 8 | 0 |  |  |  |  |
| managed_interactive_22299 | multiple_choice | true | 2 | 6 | 308 | 278 | 404 | 1 | 1 | 1 | 2 | 6 | 0 |  |  |  |  |
| managed_interactive_22300 | multiple_choice | true | 2 | 6 | 308 | 278 | 366 | 1 | 1 | 1 | 1 | 5 | 0 |  |  |  |  |
| managed_interactive_22301 | image_question | true | 2 | 6 | 303 | 273 | 689 | 1 | 2 | 2 | 3 | 8 | 170 | 34 | 63 | 117 | 238 |
| managed_interactive_22303 | multiple_choice | true | 2 | 7 | 308 | 278 | 1067 | 1 | 2 | 2 | 4 | 24 | 0 |  |  |  | 237 |
| managed_interactive_22304 | multiple_choice | true | 2 | 7 | 308 | 278 | 302 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22305 | open_response | true | 2 | 7 | 308 | 278 | 769 | 1 | 1 | 2 | 3 | 32 | 0 | 54.75 | 108 | 170.25 |  |
| managed_interactive_22308 | multiple_choice | true | 3 | 1 | 308 | 305 | 566 | 1 | 1 | 1 | 2 | 11 | 0 |  |  |  | 232 |
| managed_interactive_22309 | open_response | true | 3 | 1 | 308 | 306 | 1177 | 1 | 1 | 2 | 5 | 34 | 0 | 76.75 | 145.5 | 229 |  |
| managed_interactive_22312 | open_response | true | 3 | 2 | 308 | 306 | 981 | 1 | 1 | 2 | 4 | 18 | 0 | 68 | 130.5 | 207 |  |
| managed_interactive_22313 | image_question | true | 3 | 2 | 306 | 304 | 692 | 1 | 2 | 2 | 2 | 5 | 244 | 30.5 | 90.5 | 144.25 | 241 |
| managed_interactive_22314 | multiple_choice | true | 3 | 2 | 308 | 306 | 326 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22317 | multiple_choice | true | 3 | 3 | 308 | 306 | 321 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22318 | image_question | true | 3 | 3 | 307 | 305 | 684 | 1 | 2 | 2 | 2 | 7 | 246 | 11 | 35 | 109 | 241 |
| managed_interactive_22319 | open_response | true | 3 | 3 | 308 | 306 | 921 | 1 | 1 | 1.5 | 3 | 21 | fewer than 5 | 37 | 76.5 | 146.5 |  |
| managed_interactive_22320 | open_response | true | 3 | 3 | 308 | 306 | 943 | 1 | 1 | 2 | 4 | 24 | 0 | 62.5 | 114.5 | 192.75 |  |
| managed_interactive_22323 | multiple_choice | true | 3 | 4 | 304 | 302 | 380 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22324 | multiple_choice | true | 3 | 4 | 304 | 302 | 335 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22325 | multiple_choice | true | 3 | 4 | 306 | 304 | 331 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22326 | open_response | true | 3 | 4 | 307 | 305 | 925 | 1 | 1 | 2 | 4 | 22 | 7 | 50.5 | 100.5 | 194.25 |  |
| managed_interactive_22327 | open_response | true | 3 | 4 | 308 | 306 | 971 | 1 | 1 | 2 | 4 | 39 | fewer than 5 | 64 | 133 | 204 |  |
| managed_interactive_22328 | multiple_choice | true | 3 | 4 | 306 | 304 | 326 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22329 | open_response | true | 3 | 4 | 308 | 306 | 924 | 1 | 1 | 2 | 4 | 25 | 5 | 52.5 | 115 | 194.5 |  |
| managed_interactive_22331 | multiple_choice | true | 3 | 5 | 306 | 304 | 1528 | 1 | 1 | 3 | 6 | 41 | 0 |  |  |  | 238 |
| managed_interactive_22332 | open_response | true | 3 | 5 | 307 | 305 | 1008 | 1 | 1 | 2 | 4 | 23 | fewer than 5 | 70.25 | 129 | 208.75 |  |
| managed_interactive_22334 | multiple_choice | true | 3 | 6 | 306 | 304 | 335 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22335 | open_response | true | 3 | 6 | 307 | 305 | 773 | 1 | 1 | 1 | 3 | 33 | fewer than 5 | 67.25 | 113 | 202 |  |
| managed_interactive_22336 | iframe_interactive | true | 3 | 6 | 306 | 304 | 877 | 1 | 2 | 3 | 4 | 8 | 0 |  |  |  |  |
| managed_interactive_22339 | open_response | true | 4 | 1 | 308 | 306 | 1099 | 1 | 1 | 2 | 4 | 44 | fewer than 5 | 66.5 | 122 | 192.5 |  |
| managed_interactive_22340 | multiple_choice | true | 4 | 1 | 307 | 305 | 422 | 1 | 1 | 1 | 2 | 4 | 0 |  |  |  |  |
| managed_interactive_22341 | multiple_choice | true | 4 | 2 | 307 | 305 | 544 | 1 | 1 | 1 | 2 | 16 | 0 |  |  |  | 238 |
| managed_interactive_22342 | multiple_choice | true | 4 | 2 | 307 | 305 | 918 | 1 | 1 | 2 | 3 | 29 | 0 |  |  |  | 237 |
| managed_interactive_22343 | open_response | true | 4 | 2 | 308 | 306 | 1027 | 1 | 1 | 2 | 4 | 45 | fewer than 5 | 48.5 | 109 | 199.5 |  |
| managed_interactive_22344 | multiple_choice | true | 4 | 2 | 307 | 305 | 1496 | 1 | 2 | 3 | 6 | 41 | 0 |  |  |  | 235 |
| managed_interactive_22346 | multiple_choice | true | 4 | 3 | 307 | 305 | 804 | 1 | 1 | 2 | 3 | 42 | 0 |  |  |  | 237 |
| managed_interactive_22347 | open_response | true | 4 | 3 | 308 | 306 | 762 | 1 | 1 | 1 | 3 | 20 | fewer than 5 | 51 | 106 | 178 |  |
| managed_interactive_22348 | open_response | true | 4 | 3 | 308 | 306 | 892 | 1 | 1 | 2 | 3 | 38 | fewer than 5 | 62 | 107 | 180.25 |  |
| managed_interactive_22350 | open_response | true | 4 | 3 | 308 | 306 | 759 | 1 | 1 | 2 | 3 | 16 | fewer than 5 | 44 | 86 | 144 |  |
| managed_interactive_22354 | multiple_choice | true | 4 | 4 | 308 | 306 | 378 | 1 | 1 | 1 | 1 | 6 | 0 |  |  |  |  |
| managed_interactive_22355 | open_response | true | 4 | 4 | 308 | 306 | 866 | 1 | 1 | 2 | 3 | 15 | fewer than 5 | 66 | 107 | 179.5 |  |
| managed_interactive_22356 | multiple_choice | true | 4 | 5 | 308 | 306 | 376 | 1 | 1 | 1 | 1 | 6 | 0 |  |  |  |  |
| managed_interactive_22357 | open_response | true | 4 | 5 | 308 | 306 | 898 | 1 | 1 | 2 | 3 | 35 | fewer than 5 | 52.5 | 104 | 181.5 |  |
| managed_interactive_22358 | open_response | true | 4 | 5 | 308 | 306 | 920 | 1 | 1 | 2 | 3.75 | 43 | 13 | 54.5 | 107 | 172 |  |
| managed_interactive_22359 | multiple_choice | true | 4 | 5 | 306 | 304 | 631 | 1 | 1 | 2 | 3 | 7 | 0 |  |  |  |  |
| managed_interactive_22360 | image_question | true | 4 | 5 | 302 | 300 | 708 | 1 | 2 | 2 | 3 | 7 | 185 | 36 | 71 | 123 | 239 |
| managed_interactive_22361 | open_response | true | 4 | 6 | 308 | 306 | 756 | 1 | 1 | 1 | 3 | 19 | 0 | 48 | 104.5 | 164.5 |  |
| managed_interactive_22362 | image_question | true | 4 | 6 | 304 | 302 | 674 | 1 | 2 | 2 | 2 | 6 | 235 | 6 | 52 | 147 | 241 |
| managed_interactive_22363 | multiple_choice | true | 4 | 6 | 306 | 304 | 341 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22366 | multiple_choice | true | 4 | 7 | 308 | 306 | 370 | 1 | 1 | 1 | 1 | 5 | 0 |  |  |  |  |
| managed_interactive_22367 | open_response | true | 4 | 7 | 308 | 306 | 871 | 1 | 1 | 1 | 3 | 48 | fewer than 5 | 49.25 | 109.5 | 192.25 |  |
| managed_interactive_22368 | image_question | true | 4 | 7 | 302 | 300 | 735 | 1 | 2 | 2 | 3 | 8 | 184 | 30.25 | 75 | 126 | 241 |
| managed_interactive_22369 | multiple_choice | true | 4 | 7 | 307 | 305 | 335 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22370 | open_response | true | 4 | 7 | 308 | 306 | 837 | 1 | 1 | 2 | 3 | 30 | fewer than 5 | 55 | 122 | 201 |  |
| managed_interactive_22371 | multiple_choice | true | 5 | 1 | 308 | 307 | 345 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  | 225 |
| managed_interactive_22372 | open_response | true | 5 | 1 | 308 | 307 | 815 | 1 | 1 | 2 | 3 | 18 | 0 | 49 | 95 | 168.5 |  |
| managed_interactive_22375 | multiple_choice | true | 5 | 2 | 308 | 307 | 677 | 1 | 1 | 2 | 3 | 7 | 0 |  |  |  |  |
| managed_interactive_22376 | open_response | true | 5 | 2 | 308 | 307 | 821 | 1 | 1 | 1 | 3 | 19 | 0 | 54.75 | 110.5 | 193.5 |  |
| managed_interactive_22377 | iframe_interactive | true | 5 | 2 | 306 | 305 | 679 | 1 | 2 | 2 | 2 | 8 | 0 |  |  |  |  |
| managed_interactive_22378 | multiple_choice | true | 5 | 2 | 307 | 306 | 363 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22379 | open_response | true | 5 | 2 | 308 | 307 | 1006 | 1 | 1 | 2 | 4 | 44 | 0 | 58 | 115 | 225.5 |  |
| managed_interactive_22381 | image_question | true | 5 | 3 | 306 | 305 | 707 | 1 | 2 | 2 | 2 | 6 | 207 | 21 | 50 | 106 | 242 |
| managed_interactive_22382 | open_response | true | 5 | 3 | 308 | 307 | 854 | 1 | 1 | 1 | 3 | 29 | fewer than 5 | 35 | 74 | 158 |  |
| managed_interactive_22383 | multiple_choice | true | 5 | 4 | 307 | 306 | 415 | 1 | 1 | 1 | 2 | 4 | 0 |  |  |  | 234 |
| managed_interactive_22384 | open_response | true | 5 | 4 | 308 | 307 | 932 | 1 | 1 | 2 | 4 | 27 | 0 | 64 | 120 | 217.25 |  |
| managed_interactive_22385 | multiple_choice | true | 5 | 4 | 308 | 307 | 362 | 1 | 1 | 1 | 1 | 5 | 0 |  |  |  |  |
| managed_interactive_22388 | multiple_choice | true | 5 | 4 | 303 | 302 | 411 | 1 | 1 | 1 | 2 | 5 | 0 |  |  |  | 232 |
| managed_interactive_22390 | open_response | true | 5 | 5 | 308 | 307 | 890 | 1 | 1 | 2 | 3 | 22 | 8 | 44.75 | 103 | 198 |  |
| managed_interactive_22392 | open_response | true | 5 | 5 | 308 | 307 | 660 | 1 | 1 | 1 | 2 | 26 | 8 | 32.75 | 80 | 173 |  |
| managed_interactive_22393 | open_response | true | 5 | 5 | 308 | 307 | 905 | 1 | 1 | 2 | 3 | 34 | 8 | 62 | 132.5 | 220 |  |
| managed_interactive_22394 | image_question | true | 5 | 5 | 300 | 299 | 715 | 1 | 2 | 2 | 3 | 8 | 300 |  |  |  | 238 |
| managed_interactive_22395 | multiple_choice | true | 5 | 6 | 306 | 305 | 354 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22396 | multiple_choice | true | 5 | 6 | 307 | 306 | 322 | 1 | 1 | 1 | 1 | 3 | 0 |  |  |  |  |
| managed_interactive_22397 | open_response | true | 5 | 6 | 308 | 307 | 905 | 1 | 1 | 2 | 4 | 17 | fewer than 5 | 51 | 116 | 203.5 |  |
| managed_interactive_22400 | multiple_choice | true | 5 | 7 | 305 | 304 | 349 | 1 | 1 | 1 | 1 | 4 | 0 |  |  |  |  |
| managed_interactive_22401 | open_response | true | 5 | 7 | 307 | 306 | 984 | 1 | 1 | 2 | 4 | 29 | fewer than 5 | 52.75 | 114 | 194.5 |  |
| managed_interactive_22403 | open_response | true | 5 | 7 | 307 | 306 | 1166 | 1 | 1 | 2 | 5 | 45 | fewer than 5 | 73.75 | 129.5 | 235.25 |  |
| managed_interactive_22222 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22223 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22224 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22225 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22226 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22227 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22228 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22283 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22284 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22296 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22302 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22315 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22316 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22386 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22387 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22391 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22399 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22402 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22404 | iframe_interactive | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22406 | multiple_choice | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22407 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22408 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |
| managed_interactive_22409 | open_response | false |  |  | fewer than 5 | 0 |  |  |  |  |  |  | 0 |  |  |  |  |

## 6. Events with `sequenceActivityIndex = 0` (measured)

ORIENTATION says the index is 0 for about 190,000 events across all students in the raw dataset. In the cohort it is 0
for 208,524 of 805,717 events (25.9%), from 263 of the 307 students. Placement rule used here, in order: (1) the
event's `interactive_id` looked up in `flood-2517-interactives.csv` gives the activity; (2) otherwise the session's
most recent `change_sequence_activity`; (3) otherwise unplaced.

| measure | events (n) | students (n) |
|---|---|---|
| events_seq0 | 208524 | 263 |
| seq0_placed_by_interactive_id | 190412 | 239 |
| seq0_placed_by_session_last_change | fewer than 5 | fewer than 5 |
| seq0_unplaced | 18111 | 261 |
| seq0_with_interactive_id_not_in_authoring_csv | 0 | 0 |
| agree_check_seq0_both_methods | 0 | 0 |
| agree_check_seq0_both_methods_equal | 0 | 0 |
| agree_check_seq1to5_iid_vs_seqidx_total | 520470 | 307 |
| agree_check_seq1to5_iid_vs_seqidx_equal | 520460 | 307 |
| events_seq_other_than_0_to_5 | 11 | fewer than 5 |
| seq0_sim_started_events | 1773 | 172 |
| seq0_events_on_the_nine_placements | 31042 | 216 |

Reading. Method 1 places 190,412 of the 208,524 (91.3%). Method 2 adds almost nothing, because sessions that log index
0 mostly contain no `change_sequence_activity` event at all. The 18,111 unplaced events are navigation and session
events with no interactive id (top event names below), which never needed an activity to be useful. Cross-check of
method 1 against the index where the index is 1 to 5: they agree on all but a handful of events (see the `agree_check`
rows). All events on the nine Flood Explorer placements are placed by interactive id regardless of the index, so every
section 2 number is unaffected by the zero-index problem. A few events carry index 6 (the stray other-sequence event),
all from fewer than 5 students. **measured**

| event | events (n) | students (n) |
|---|---|---|
| EMBEDDABLE_VISIBILITY_CHANGE | 13285 | 63 |
| change_activity_page | 4012 | 242 |
| show_sequence_intro_page | 285 | 157 |
| show_idle_warning | 209 | 94 |
| session_timeout | 92 | 53 |
| click_summary_page_question_link | 84 | 48 |
| continue_session | 55 | 22 |
| toggle_read_aloud | 26 | 11 |
| toggle_hint | 25 | fewer than 5 |
| read_aloud | 23 | 6 |
| go_back_to_portal | 14 | 7 |
| read_aloud_canceled | fewer than 5 | fewer than 5 |

## 7. Duplicate events (measured)

Duplicate = same student, session, event name, client millisecond timestamp and parameters, with distinct event ids.
Denominator: 805,717 events. Top event names by surplus rows:

| event | dup_groups (n) | surplus_events (n) | events_of_this_name (n) |
|---|---|---|---|
| scrolled out of view | 3197 | 3386 | 194433 |
| scrolled into view | 1645 | 1669 | 174202 |
| video time scrubber used | 70 | 84 | 5949 |
| SimulationMouseEnter | 23 | 23 | 31232 |
| TimeSliderChanged | 13 | 14 | 3847 |
| focus in | 10 | 10 | 99106 |
| SimulationClicked | fewer than 5 | fewer than 5 | 8507 |
| SidePanelTabChanged | fewer than 5 | fewer than 5 | 5775 |
| SimulationReloaded | fewer than 5 | fewer than 5 | 1206 |
| LeveeAdded | fewer than 5 | fewer than 5 | 7030 |
| LeveeRemoved | fewer than 5 | fewer than 5 | 2138 |
| image zoomed in | fewer than 5 | fewer than 5 | 1001 |
| SimulationRestarted | fewer than 5 | fewer than 5 | 2267 |
| ButtonClicked | fewer than 5 | fewer than 5 | 1615 |

Reading. About 5,200 surplus rows (0.65%), nearly all scroll-visibility events. None among `SimulationStarted`,
`SimulationEnded` or `SimulationStopped`, so run counts are not inflated by duplicates. (Checking with the second-level
`event_time` instead of milliseconds finds about 147,000 surplus rows, almost all legitimate bursts of events in the
same second; the millisecond key is the stricter and sounder test.) **measured**

## 8. Surprises in the data's shape (measured)

`n` and `n2` are the two numbers named in `note`; "n2" is blank where unused.

| measure | n (n) | n2 (n) | note |
|---|---|---|---|
| start_events_total | 6666 | 621 | n2 = with empty parameters |
| start_events_empty_params_first_month | 2025-09 |  | earliest month with an empty-parameter start |
| start_events_empty_params_last_month | 2026-03 |  | latest month with an empty-parameter start |
| empty_start_students | 31 |  | students with at least one empty-parameter start |
| empty_params_all_events | 396425 | 307 | events whose parameters are {} or null (all event types) |
| duplicate_groups_same_student_session_event_ms_timestamp_params | 4971 | 5203 | n2 = surplus rows in those groups |
| duplicate_groups_excluding_mouse_enter_leave | 4948 | 5180 | same, mouse enter/leave excluded |
| event_ids_distinct_vs_rows | 805717 | 805717 | distinct ids vs rows |
| received_minus_event_negative_over_60s | 8035 | fewer than 5 | client clock ahead of server by >60 s |
| received_minus_event_over_1_hour | fewer than 5 | fewer than 5 | event reached server >1 h after its client time |
| received_minus_event_over_1_day | 0 | 0 | event reached server >1 day after its client time |
| received_minus_event_abs_le_5s | 781138 | 300 | clock agrees within 5 s |
| events_null_event_time | 0 | 0 | event_time is null |
| events_no_session | 0 | 0 | session null |
| events_no_interactive_id | 94744 | 307 | extras has no interactive_id |
| events_interactive_id_not_in_authoring | 91 | fewer than 5 | interactive_id not in interactives csv |
| distinct_interactive_ids_not_in_authoring | 23 |  | distinct interactive_id values not in csv |
| students_no_simulation_start_anywhere | 33 |  | of 307 with logs |
| final_answers_without_history_for_same_run_question | 1905 | 30 | final answer rows with no history row (same run, question) |
| history_run_questions_without_final_answer | 0 | 0 | distinct (run, question) in history with no final answer |
| two_learner_run_students | fewer than 5 |  | students with 2 learner runs |
| answers_total_rows_vs_distinct_run_question | 39353 | 39353 | duplicates in final answers |
| ended_events_per_start_ratio_x100 | 47 |  | Ended per 100 Started (all placements) |

Reading.

- **Empty-parameter runs.** 621 of 6,666 `SimulationStarted` events (9.3%) carry no parameters, from 31 students,
  between September 2025 and March 2026 only. That looks like an earlier build of the simulation, before parameters
  were logged on start (**inferred**; the dates are measured). ORIENTATION's "none (621)" preset is these events. They
  count as runs (their ends are logged normally) but their settings are unknown; settings tables show them as
  "(empty)". Any replay that needs the settings of a run loses those 621.
- **Clock.** The client and server clocks agree within 5 seconds for 781,138 of 805,717 events (96.9%). About 8,000
  events from fewer than 5 students have a client clock more than 60 seconds ahead of the server's; fewer than 5 events
  arrive more than an hour late and none more than a day. Within-student durations use the client clock and are safe
  except for those few students.
- **No Ended for most runs** (47 per 100 Started), as in section 2.1. A replay must not treat a missing Ended as an
  error, and must close an unended run at the next `SimulationStarted`, a reload or a page change.
- **33 of 307 students have no `SimulationStarted` anywhere**, though they have other events; in the placement table
  the share of students on a placement who started a run is 49% (`a3p4`, `a5p4`) to 86% (`a1p7`).
- **Final answers without history.** 1,905 final answer rows (30 students) have no history version for the same run
  and question; no history (run, question) lacks a final answer. History is therefore a subset view of what students
  saved: any revision analysis (C3) covers only questions that have history rows.
- **Two learner runs** for a few students: their answers and history are split across two runs, not duplicated.
- **Interactive ids outside the authoring:** 91 events, from fewer than 5 students, with 23 distinct ids
  (ORIENTATION: 23).

## 9. What this means for the engine (inferred, from measured counts)

- The module is run in short bursts: median active time on a Flood Explorer placement is about 1 to 4 minutes, with a
  median of 1 to 5 runs per student who ran it. A flood policy calibrated to wildfire-length sessions would almost never act; thresholds such as
  "after N runs" must be tested against these distributions (plan E2).
- Starting a run is not universal: between 14% and 51% of students on a placement never start one (`a3p4` and `a5p4`
  have the lowest start shares). A trigger that waits for a run will not reach them; facts about "visited, did not
  run" are therefore needed.
- Most runs are cut short (restart or reload), not seen to the end. A natural end is a plausible "saw the whole
  outcome" signal but covers only 16% of runs.
- Feature use differs sharply by placement (side-panel tab changes: from 11% of students on `a2p1` to 54% on `a2p6`; map
  layers: at most 16% of students anywhere, on `a1p7`). That is partly the placement configuration (A1 will say which tabs each has).
- The 621 empty-start runs and the missing video and Ended events are limits on any replay (B0 must say how each is
  treated).

## 10. Known weaknesses

- Logs record clicks and settings, not what the student read or concluded; time between events is not thinking time.
- Placement of an event is by `interactive_id`; a placement visited in two sessions is pooled.
- Students are not independent (38 classes); no inferential statistics are attempted in A0.
- `submitted` is empty, so how many answers were "submitted" in the portal's sense is unknown from this data.
- The 128 current questions equal the portal's count, but 43 authoring question rows were never answered by anyone
  in the cohort (hidden, conditional or not counted); A1 will say which.
- Aggregates with a cell of 1 to 4 are suppressed, but a suppressed cell can sometimes be recovered from a total
  shown next to it; this is not guarded.
