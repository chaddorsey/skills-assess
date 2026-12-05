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

{{table a0-headline --count n}}

Notes. `learner_runs` exceeds `cohort_students` because a few students are enrolled in two classes. Joining the logs
per enrollment instead of per user would add the last row's number of events (the double count ORIENTATION warns
about). Students without logs, and students without history, are the small exceptions ORIENTATION section 3 records
(each group fewer than 5); every cohort student has final answers.

## 2. The nine Flood Explorer placements (measured)

### 2.1 Who ran what, how many runs, how runs end

Denominators: students = the 307 with logs; "any event" = any event carrying that placement's interactive id (mouse
enter and leave included); the median is over students with at least one run on the placement; the two last columns
use the placement's own Ended and Started event totals as denominators.

{{table a0-placement-summary --count students_any_event,students_with_start,started_events,ended_events,ended_by_itself}}

Runs per student, among students with at least one run on the placement (min, quartiles, max, mean):

{{table a0-placement-students --count students_any_event,students_with_start,total_starts,total_starts_with_params}}

Reading. The nine placements account for all 6,666 `SimulationStarted` events in the cohort. A natural end is the
minority of Ended events everywhere except `a3p4`, `a5p2` and `a5p4`; in total 1,087 of 6,666 runs (16.3%) end by themselves.
Only 47 `SimulationEnded` events exist per 100 `SimulationStarted` (all placements): a run that is stopped, paused or
left behind produces a `SimulationStopped` or nothing, not an Ended. So "share of runs ending ByItself" has two
honest denominators (Ended events, or Started events); both are shown. **measured**

### 2.2 `SimulationEnded` by reason

Denominator: `SimulationEnded` events on the placement (`ended_total`). `pct_of_started` divides by the placement's
`SimulationStarted` events.

{{table a0-placement-reasons --cols page_id,reason,ended_events,ended_total,pct_of_ended,started_events,pct_of_started --count ended_events,ended_total,started_events}}

### 2.3 Event counts by type, and students by type

First block: events. Second block: distinct students (denominator per placement is `students_any_event` above).
`all_placements` for students is distinct students over the nine placements. Mouse enter and leave are high volume and
low signal. Rows are the simulation event types of ORIENTATION section 6 (plus zoom and camera clicks).

{{table a0-placement-sim-events --count a1p7,a2p1,a2p6,a3p4,a4p5,a4p7,a5p2,a5p4,a5p5,all_placements}}

### 2.4 Settings on `SimulationStarted`

Counts of `SimulationStarted` events by value, per placement (rows: a setting and its value; columns: placements).
"(empty)" means the event carried no parameters (see section 8). `levees_placed` is the length of the `levees` list at
the start of the run, which can include levees the student placed earlier or levees the placement pre-places; it is
not "levees the student placed on this run". `stormDuration` is recorded as the numbers 1 to 4, not as words. For the
share within a placement and setting, divide by that placement's `started_events` (section 2.1).

{{table a0-placement-settings --cols page_id,setting,value,starts --pivot setting+value:page_id:starts}}

### 2.5 Time on the placement

Per student, first to last event on the placement (client clock, `event_time`), among students with any event on it.
`span` = last minus first. `active` = the sum of gaps between consecutive events that are at most 5 minutes (a stated
rule, not a measurement of attention). Minutes. The last column counts students whose span exceeds one day (a return
visit). Denominator: `students` on the row.

{{table a0-placement-duration --count students,students_span_over_1_day}}

Reading. Median active time on a placement is about 1 to 4 minutes; the shortest is `a5p4` (about 1 minute). **measured**. **inferred**: these are short sessions for inquiry; the data cannot say how long
students thought before acting.

### 2.6 Feature use (students)

Students who used each feature at least once on the placement. Denominator: `students_any_event` (section 2.1). Tab
names are as logged (`maps`, `graph`, `gauge1` to `gauge3`); a cell of 0 means no student, which can mean the tab or
tool does not exist on that placement (for example, `a1p7` and `a2p1` log only `maps` and `graph`; levee events appear
only on `a4p5`, `a4p7` and `a5p5`).

{{table a0-placement-features --cols feature,page_id,students --pivot feature:page_id:students}}

The same with event counts (all students pooled):

{{table a0-placement-features --cols feature,page_id,events --pivot feature:page_id:events}}

## 3. Dates (measured)

Event time is the client clock in UTC. Denominators: 805,717 events, 307 students with logs.

{{table a0-dates --count value}}

Reading. 65,682 events (8.2%) and 35 students fall before 2026-05-01, as ORIENTATION says (35 students; about 1,100
events from 2023 and 2024). Using the server clock (`received_time`) gives the same two numbers, so the clock choice
does not matter for this cut. The cohort rule keyed on each student's latest activity, so these students started
earlier and finished in May 2026 or later.

## 4. Lab water model placements and the video (measured)

Lab water model (a2p5 is activity 2 page 5; a3p2 is activity 3 page 2). Students and events, any event on the
placement; denominator 307 students with logs.

{{table a0-lab-totals --count events,students}}

By event name:

{{table a0-lab-video --cols page_id,event,events,students --count events,students}}

Video. The PBS video placement (`103716-MwInteractive`, activity 1 page 2) carries **no** events under its own
interactive id. Video events (`video started`, `video stopped`, `video time scrubber used`) appear under
`ManagedInteractive` ids instead (six distinct ids). So "students who watched the video" cannot be read from the
placement; it can be read from those events:

{{table a0-video --count events,students,distinct_interactive_ids,events_under_103716}}

## 5. Questions (measured)

The portal counts 128 questions; the authoring snapshot has 171 `ManagedInteractive` question rows. In the cohort,
**151** `question_id`s have a final answer: **128** are in the current authoring and **23** are not.
ORIENTATION says 153 and 25: those are the figures for all 984 learners in the 38 classes; restricted to the cohort
the two are 151 and 23 (query `a0-questions-by-activity.sql`, which also reproduces the 128 and the 39,353).
Each of the 23 non-current ids has fewer than 5 students, and none has any history version. The other 43 authoring
rows (171 minus 128) were answered by no cohort student.

By activity (activity from `flood-2517-interactives.csv`; "not in current authoring" are the 23 ids):

{{table a0-questions-by-activity --count authoring_question_rows,answered_question_ids,authoring_rows_never_answered,final_answers,history_versions}}

By type (denominators: 39,353 final answers; 83,584 history versions). Text length is `length(answer_text)` of the
final answer in characters, over final answers with non-empty text; `final_with_empty_text` counts the rest. The
image-question text is the written part of a drawing or snapshot answer; most image answers have none.

{{table a0-questions-summary --count question_ids,final_answers,history_versions,final_with_empty_text}}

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

{{table a0-questions --count students_final,students_with_history,history_versions,final_empty_text,students_submit_event}}

## 6. Events with `sequenceActivityIndex = 0` (measured)

ORIENTATION says the index is 0 for about 190,000 events across all students in the raw dataset. In the cohort it is 0
for 208,524 of 805,717 events (25.9%), from 263 of the 307 students. Placement rule used here, in order: (1) the
event's `interactive_id` looked up in `flood-2517-interactives.csv` gives the activity; (2) otherwise the session's
most recent `change_sequence_activity`; (3) otherwise unplaced.

{{table a0-seq-index-zero --count events,students}}

Reading. Method 1 places 190,412 of the 208,524 (91.3%). Method 2 adds almost nothing, because sessions that log index
0 mostly contain no `change_sequence_activity` event at all. The 18,111 unplaced events are navigation and session
events with no interactive id (top event names below), which never needed an activity to be useful. Cross-check of
method 1 against the index where the index is 1 to 5: they agree on all but a handful of events (see the `agree_check`
rows). All events on the nine Flood Explorer placements are placed by interactive id regardless of the index, so every
section 2 number is unaffected by the zero-index problem. A few events carry index 6 (the stray other-sequence event),
all from fewer than 5 students. **measured**

{{table a0-seq-index-zero-unplaced --count events,students}}

## 7. Duplicate events (measured)

Duplicate = same student, session, event name, client millisecond timestamp and parameters, with distinct event ids.
Denominator: 805,717 events. Top event names by surplus rows:

{{table a0-duplicates --count dup_groups,surplus_events,events_of_this_name}}

Reading. About 5,200 surplus rows (0.65%), nearly all scroll-visibility events. None among `SimulationStarted`,
`SimulationEnded` or `SimulationStopped`, so run counts are not inflated by duplicates. (Checking with the second-level
`event_time` instead of milliseconds finds about 147,000 surplus rows, almost all legitimate bursts of events in the
same second; the millisecond key is the stricter and sounder test.) **measured**

## 8. Surprises in the data's shape (measured)

`n` and `n2` are the two numbers named in `note`; "n2" is blank where unused.

{{table a0-anomalies --count n,n2}}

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
