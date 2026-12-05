# B4 (first half): how students used the Lab water model (aggregates only)

Plan 015, unit B4, first half (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`, section "Owner's
approval of the new statements, and the Lab water model"). Written 2026-12-05. Aggregates only: no student id, no class
id, no student text, a count of 1 to 4 written "fewer than 5"; a table column whose header ends in " (n)" is a count
column. Findings are tagged **measured** (a count from the logs) or **inferred** (our reasoning). No answer text was
read: the queries select only the non-text keys of Lab-model events (`id`, `property`, `label`, `selected`, `template`,
`rainProbability`, `startVal`, `endVal`, `minVal`, `maxVal`, `time`).

The second half of B4 (setting these features against the coded answers on saturation and runoff) waits for C1 coding
and is **not attempted here**; section 6 says what it will need.

## 1. Method

| Step | Where |
|---|---|
| Vocabulary: parameter keys, control ids, labels, options, value ranges | `tools/flood-data/b4-vocab-keys.sql`, `b4-vocab-values.sql` (aggregate to stdout) |
| Event order, gaps between events | `b4-transitions.sql`, `b4-gaps.sql`, `b4-slidertime.sql` |
| Per-student features (student-level, data side only) | `tools/flood-data/b4-features.sql` writes `analysis/b4-out/lab-features.csv`: one row per student x placement, 502 rows, no duplicate key |
| Aggregates and types | `node tools/flood-data/b4-aggregate.mjs` reads the features, writes `analysis/b4-out/lab-types.csv` (student-level) and `b4-aggregates.md` (counts) |
| Link to the Flood Explorer, all 307 students with logs | `tools/flood-data/b4-link.sql` (aggregate to stdout) |

Cohort and denominators: the 308-student cohort (ORIENTATION section 5 CTE, logs joined on one row per `user_id`), 307
students with logs. **Students with any event on the placement: 257 on a2p5, 245 on a3p2** (these equal A0 section 4,
which is the check that the new queries see the same events). Unless a table says otherwise the denominator is those
students; "ran" means the student pressed Start at least once (`StartedModel`): **247 of 257 on a2p5, 244 of 245 on
a3p2**. Both runs of `b4-features.sql` and `b4-aggregate.mjs` give identical bytes (md5 compared). Events from before
2026-05-01 are not removed (35 students have some; A0 section 3).

**How the features are defined (and why).**

- **Order.** Events of one student on one placement are ordered by device clock `event_time`, then event id.
- **Visit** (inferred from our reading of the log): a new visit starts at the student's first Lab event, when the
  Activity Player session changes, or when a `change_activity_page`, `change_sequence_activity` or
  `show_sequence_intro_page` event of that student falls between two Lab events.
- **Run.** `StartedModel` is the model's play button, not necessarily a fresh run: a Start straight after a
  `StoppedModel` is a resume. We therefore count a **run** as one stretch between resets (a `ReloadedModel`, a
  `ReloadedInteractive`, or a new visit) that holds at least one `StartedModel`. That a new visit restarts the model
  is inferred, not logged. **Setting of a run** = the `template` and `rainProbability` carried by its first
  `StartedModel`. Starts, runs, stops and reloads are all reported, so the reader can choose.
- **Rain values the model ran under** = the rain value at each Start, plus the end value of any rain-slider move made
  while a run was open (a Start with no later Stop or Reload, same visit).
- **Reload caused by the pulldown** = a `ReloadedModel` within one second of a `PulldownChanged` (measured: 199 of the
  207 `PulldownChanged` to `ReloadedModel` neighbours have a zero gap). The other reloads are **manual** (the model's
  own reload button; inferred).
- **Wall time on the model** = for each visit, last Lab event minus first, summed over visits. It is time between
  interactions, not time looking at the page.
- **Seconds the model was running** = Start to the next Stop or Reload within a visit (closed runs only).

## 2. What the Lab water model is (section 1 of the request)

**The two placements (measured, from `flood-2517-interactives.csv` and the authoring snapshot of 2026-12-05).**

| | a2p5 | a3p2 |
|---|---|---|
| Activity and page | 2 *Here Comes the Flood*, page 5 ("Water Model") | 3 *Permeability Problems*, page 2 ("That's how we flow") |
| `interactive_id` | 103720-MwInteractive | 103723-MwInteractive |
| URL (an `MwInteractive`, not a managed question) | `lab.concord.org/embeddable.html#interactives/water/water-table.json` | `lab.concord.org/branch/no-fingerprint/embeddable.html#interactives/water/water-permeability.json` |
| Template, as named by the URL (inferred from the file name) | the water-table model | the water-permeability model (a branch build) |
| Size, saves state | 576 x 435, `enable_learner_state` false | same |
| What the page asks (authoring text) | "How does precipitation affect the water table in and around a river? Run the model below. Try different starting water levels." Then a snapshot "when the river floods", circling the water table | "Run the model and follow several water droplets. Clicking the 'Follow water droplet' button will help you observe how droplets move on and below the two different surfaces." The green surface is a field or farm, the black one a paved area. Then a snapshot, drawing the path of a drop on each surface |
| Questions on the page | 22290 (MC, which water table rises), 22291 (snapshot), 22292 and 22293 (open response; A1: ST-F-011, saturation) | 22313 (snapshot), 22314 (MC, which surface is less permeable), 22312 (open response; A1: ST-F-014, runoff) |

The model files themselves (the `.json` at lab.concord.org) are not in the data root and the work was offline, so the
control list below is **what the logs show was used**; a control nobody touched would not appear (inferred caveat).

**Controls seen in the logs (measured).** Every `SliderChanged`, `PulldownChanged` and `ButtonClicked` has an `id`.

| Control | a2p5 | a3p2 | What it appears to be (inferred from the names) |
|---|---|---|---|
| `rainSlider` (property `rainProbability`) | yes: 594 moves, 231 students | yes: 219 moves, 125 students | the chance that it rains: a slider from 0 to 1. `startVal` and `endVal` are the ends of one drag, `minVal` and `maxVal` the extremes reached in it, `time` the length of the drag in seconds (median 0.7 s on both). Observed values run over the whole range 0 to 1 in steps of 0.02 |
| `templatePulldown`, label "Starting Water Level" | yes: 344 changes, 186 students; options Low, Medium, High (the files `water-table-low.json`, `-medium.json`, `-high.json` under `state/low-res/`) | **absent** (no `PulldownChanged` among 245 students) | the starting depth of the water table. Choosing an option reloads the model (346 of 422 reloads) |
| `followRainButton`, labels "Follow water droplet" and "Stop following" | yes: 284 and 270 clicks, 98 and 90 students | yes: 560 and 501 clicks, 140 and 118 students | marks one water drop and follows it through the surface and the ground; the second label turns it off |
| Start, Stop, Reload (the model's own toolbar) | `StartedModel` 576, `StoppedModel` 177, `ReloadedModel` 422 | 350, 140, 38 | play, pause, reset. Start/Stop events carry the current `rainProbability` (and on a2p5 the `template`) |
| Other | `ReloadedInteractive` 21 events (11 students); dialog and full-screen events, each fewer than 5 students | `ReloadedInteractive` 11 events (10 students) | the whole embed reloaded; about and credits dialogs |

- **No control for the surface or its permeability exists in the logs.** No `SliderChanged` or `PulldownChanged` on
  either placement has a property other than `rainProbability` (0 of 813 slider moves). On a3p2 the field and the
  paved surface are both on screen at once (page text), so the permeability comparison is *built into the model* and
  seen by following droplets, not set by the student (inferred). A `varied_surface_or_permeability` flag therefore
  cannot be defined; it is left out, not set to zero.
- **No model outcome is logged.** The events say what the student set and when; nothing says what the model showed
  (water-table height, whether the river flooded, where a droplet went). So "saw the river flood" cannot be read from
  the logs, only "ran with this setting" (measured as a limit; it matters in section 8).
- **Settings in force at each start (measured).** On a2p5, `template` at Start: Low 289 events, High 188, Medium 99;
  at the first Start of the 247 students who ran: Low 188, Medium 22, High 37. So **Low is the default** (inferred:
  most first runs use it, and Low was almost never chosen from the pulldown: 37 students, against 160 for High). Rain
  at Start: 0.5 in 210 of 576 starts (a2p5) and 244 of 350 (a3p2), so **0.5 is the default** (inferred), and 1.0 is
  the next most common (234 and 59 starts). The `rainProbability` values seen at Start span 0 to 1 on both pages.
- **What students did with the controls (measured, section 3):** the slider is moved to its top end far more often than
  its bottom end, which fits the a2p5 task ("when the river floods"; inferred, since rain probability 1 is the
  setting most likely to flood).

## 3. How students used it, per placement (measured)

All tables: the denominator is the students with any event on the placement (257 on a2p5, 245 on a3p2) unless the
first row says it is the 247 and 244 who ran.

**Who did what.**

| measure | a2p5 (n) | a3p2 (n) |
|---|---|---|
| students with any Lab-model event | 257 | 245 |
| pressed Start (ran) | 247 | 244 |
| moved the rain slider | 231 | 125 |
| changed the starting-water-level pulldown | 186 | 0 |
| clicked Follow water droplet | 98 | 140 |
| clicked Stop following | 90 | 118 |
| any reload | 196 | 29 |
| a manual reload (not caused by the pulldown) | 44 | 29 |
| any Stop (pause) | 106 | 92 |
| came back (more than one visit) | 14 | 12 |

**Event totals.** Starts 576 and 350; stops 177 and 140; reloads 422 and 38 (346 and 0 caused by the pulldown); slider
moves 594 and 219 (323 and 123 made while a run was open); pulldown changes 344 and 0; Follow clicks 284 and 560; Stop
following 270 and 501 (a2p5 and a3p2).

**Starts, runs and time**, among the students who ran: median (first quartile to third quartile).

| feature | a2p5 (247 ran) | a3p2 (244 ran) |
|---|---|---|
| starts per student | 2 (1 to 3) | 1 (1 to 2) |
| runs per student (reset-delimited) | 2 (1 to 3) | 1 (1 to 1) |
| stops | 0 (0 to 1); 106 had one | 0 (0 to 1); 92 had one |
| reloads | 1 (1 to 2) | 0 (0 to 0) |
| slider moves | 1 (1 to 3) | 1 (0 to 1) |
| Follow clicks | 0 (0 to 1) | 1 (0 to 3) |
| distinct rain values run under (0.1 bins) | 2 (1 to 3) | 1 (1 to 2) |
| wall time on the model (s) | 67 (30 to 138) | 25 (2 to 59) |
| seconds from the first Lab event of the visit to the first Start | 0 (0 to 4) | 0 (0 to 1) |
| seconds the model was running, closed runs (182 and 101 students have one) | 62 (35 to 121) | 37 (21 to 66) |

Starts per student, histogram among those who ran:

| starts | a2p5 (n) | a3p2 (n) |
|---|---|---|
| 1 | 75 | 174 |
| 2 | 86 | 46 |
| 3 | 53 | 18 |
| 4 | 20 | fewer than 5 |
| 5 | 6 | fewer than 5 |
| 6 or more | 7 | fewer than 5 |

**Water table (a2p5 only), 247 who ran.** First run at Low 188, Medium 22, High 37. Ran under Low at least once 197,
Medium 80, High 140. Ran under exactly one level 112, exactly two 100, all three 35; under both Low and High 99. By
the pulldown: selected Low 37 students, Medium 103, High 160.

**Rain slider, students who ran.**

| measure | a2p5 (n of 247) | a3p2 (n of 244) |
|---|---|---|
| moved the rain slider | 222 | 124 |
| reached 0.1 or lower | 39 | 10 |
| reached 0.9 or higher | 206 | 88 |
| both ends | 38 | 9 |
| ran under rain values spanning at least 0.2 (`varied_rain`) | 154 | 64 |
| ran under 2 or more rain values (0.1 bins) | 164 | 69 |
| ran under 3 or more rain values | 64 | 17 |
| moved the slider while a run was open | 145 | 73 |
| first run starts at rain 0.9 to 1 / 0.45 to 0.55 / other | 66 / 151 / 30 | 38 / 182 / 24 |

So "try one value, a few, or both ends" is: a2p5, 83 ran under one rain value, 100 under exactly two (164 minus 64),
64 under three or more; both ends of the slider only 38. a3p2: 175 ran under one rain value, 52 under two, 17 under
three or more; both ends 9.

**Order of actions, students who ran.**

| measure | a2p5 (n of 247) | a3p2 (n of 244) |
|---|---|---|
| changed a control (slider or pulldown) before the first Start | 112 | 67 |
| changed a control after the first Start | 197 | 75 |
| both before and after | 78 | 18 |
| ran first, changed nothing before, changed after | 119 | 57 |
| changed before, never after | 34 | 49 |
| changed no control at all | 16 | 120 |
| first Lab event was Start / slider / pulldown / button / other | 134 / 75 / 21 / 0 / 17 | 169 / 66 / 0 / fewer than 5 / 5 |
| clicked Follow water droplet before the first Start | 0 | 6 |
| clicked Follow water droplet after the first Start | 98 | 139 |

(a2p5 reading, inferred: 112 set something before the first run, and 197 of the 231 who changed anything did so after
seeing a first run, which is the "run, then try other levels" order the page text asks for.)

**Droplet clicks, students who ran** (Follow water droplet; Stop following is not counted).

| clicks | a2p5 (n) | a3p2 (n) |
|---|---|---|
| 0 | 149 | 104 |
| 1 | 60 | 47 |
| 2 | 15 | 24 |
| 3 to 5 | 13 | 33 |
| 6 to 10 | 7 | 25 |
| 11 or more | fewer than 5 | 11 |

The a3p2 page tells students to follow "several" droplets; 69 of 244 (28.3%) clicked three or more times, 140 (57.4%)
at least once. On a2p5 the button is not mentioned in the page text and 98 of 247 (39.7%) used it (measured).

## 4. Per-student features and flags (`lab-features.csv`, data side)

One row per student x placement with any event (257 + 245 = 502 rows). Columns, in groups:

- identity: `student_id`, `placement` (a2p5, a3p2); counts of any event and sessions (`n_events_any`, `n_sessions_any`).
- activity: `n_started`, `n_stopped`, `n_runs`, `n_reloaded`, `n_reload_by_pulldown`, `n_reload_manual`,
  `n_reloaded_interactive`, `n_slider`, `n_slider_while_running`, `n_slider_other` (0 everywhere), `n_pulldown`,
  `n_pulldown_low`, `n_pulldown_medium`, `n_pulldown_high`, `n_pulldown_distinct`, `n_follow`, `n_stop_following`.
- settings: `n_started_low`, `n_started_medium`, `n_started_high`, `n_templates_started`, `first_template`,
  `first_rain`, `rain_start_min`, `rain_start_max`, `rain_slider_min_end`, `rain_slider_max_end`,
  `rain_slider_distinct_end`, `rain_run_min`, `rain_run_max`, `rain_run_distinct`.
- order: `first_event`, `ctrl_before_first_start`, `ctrl_after_first_start`, `follow_before_first_start`,
  `follow_after_first_start`, `n_run_pairs`, `n_onefactor_pairs` (and `_water`, `_rain`).
- time: `n_visits`, `wall_s`, `time_to_first_start_s`, `n_closed_runs`, `running_s`.
- Flood Explorer link: `fe_page` (a2p6 or a3p4), `fe_any_event`, `fe_ran` (a `SimulationStarted` on it),
  `lab_start_before_fe_first_run`, `fe_first_run_minus_lab_first_start_s`.
- flags: below.

**Flags, rules and sizes** (denominator for every flag: students who ran, 247 on a2p5 and 244 on a3p2, except `ran`).

| flag | rule | why this rule | a2p5 true (n) | a3p2 true (n) |
|---|---|---|---|---|
| `ran` | at least one `StartedModel` | the model does nothing before Start | 247 of 257 | 244 of 245 |
| `varied_water_table` (a2p5 only) | `StartedModel` under two or more different `template` values | the page says "try different starting water levels" | 135 | not defined |
| `ran_all_three_water_levels` (a2p5 only) | `StartedModel` under all three templates | the strongest reading of the instruction | 35 | not defined |
| `varied_rain` | the rain values the model ran under (section 1) span at least 0.2 | a slider move of under 0.2 is within the noise of a drag, and 0.5 vs 1.0 is the common change | 154 | 64 |
| `compared_conditions` | at least one pair of runs (any two, not only consecutive) that differ in exactly one control: water table, or rain by at least 0.2 | the one-factor pair, as in B2; "ran, changed one thing, ran again" | 99 | 6 |
| `watched_droplet` | at least one Follow water droplet click | the page's own "watch the droplets" action | 98 | 140 |
| `followed_several_droplets` | three or more Follow clicks | a3p2 text says "several" | 23 | 69 |
| `changed_before_first_start` | a slider or pulldown event before the first Start | set-up before looking | 112 | 67 |
| `changed_after_first_start` | a slider or pulldown event after the first Start | changed after seeing a run | 197 | 75 |

`compared_conditions` splits as: a pair differing only in water level 87 (a2p5); a pair differing only in rain 27
(a2p5) and 6 (a3p2). Students with two or more runs at all: 158 and 39. There is no `varied_surface_or_permeability`
flag (section 2: no such control).

## 5. Rule-based types of Lab-model use (measured sizes)

As B2: explicit rules, the first that matches, sizes that sum to the denominator (257 on a2p5, 245 on a3p2).

| type | name | rule (first that matches, in this order) | a2p5 (n) | a3p2 (n) |
|---|---|---|---|---|
| L1 | looked, did not run | a Lab-model event of any kind, but no `StartedModel` | 10 | fewer than 5 |
| L2 | ran and watched, changed no control | at least one start, and no slider or pulldown event (droplet buttons, stops and reloads may occur) | 16 | 120 |
| L3 | compared two conditions | at least one pair of runs that differ in exactly one control (water table, or rain by 0.2 or more): `compared_conditions` | 99 | 6 |
| L4 | one run, rain changed while it ran | exactly one run, and a rain-slider move while that run was open | 38 | 59 |
| L5 | one run, set up before it started | exactly one run, with a slider or pulldown event but none while it ran | 37 | 45 |
| L6 | ran again under the same set-up | two or more runs, no one-control pair, all runs started on one water table with rain values within 0.2 of each other | 7 | 14 |
| L7 | changed several things at once | everything else: two or more runs and no one-control pair, but the runs differ | 50 | 0 |
| | **sum** | | 257 | 245 |

Sketches (our words, no student, no real time):

- **L1:** opened the model, moved or clicked something, never pressed Start.
- **L2:** pressed Start and let it run; on a3p2 usually followed a droplet or two; never touched rain or water level.
- **L3:** ran, changed one thing (a different starting water level, or a much different rain), ran again, and so held
  two runs that differ in that one thing. On a2p5 this is the type that does what the page asked.
- **L4:** one run, but dragged the rain slider while it ran, watching the model respond; no second run.
- **L5:** set rain or water level before starting, ran once, and stopped there.
- **L6:** ran, reloaded or restarted, and ran again with essentially the same set-up.
- **L7:** ran more than once and altered several things between runs (or water level together with rain), so no clean
  pair; on a2p5 this is the "changed several things at once" pattern B2 found on the Flood Explorer.

(Reading, inferred: on a3p2 the typical student ran once and looked; the comparison the page wants is surface against
surface, which is available without any control, so the type split there is mainly about how much they followed
droplets, not about controls. The droplet clicks are in `watched_droplet`, not in the types.)

## 6. The link to the Flood Explorer in time (measured)

Students with logs: 307. "Ran the Lab model" = a `StartedModel` on the placement; "ran the Flood Explorer" = a
`SimulationStarted` on the next Flood Explorer placement (a2p6 after a2p5; a3p4 after a3p2). Order compared on the
device clock; the server clock gives the same count.

| measure | a2p5 then a2p6 (n) | a3p2 then a3p4 (n) |
|---|---|---|
| students with logs | 307 | 307 |
| no event on the Lab placement | 50 | 62 |
| ran the Lab model | 247 | 244 |
| ran the Flood Explorer placement | 210 | 139 |
| ran both | 204 | 139 |
| ran both, Lab Start first | all but fewer than 5 of the 204 | all but fewer than 5 of the 139 |
| ran the Lab model, no Flood Explorer run | 43 | 105 |
| ran the Flood Explorer without having started the Lab model | 6 | 0 |
| ran neither | 54 | 63 |

So **almost every student who ran both did the Lab model first**, as the page order makes likely. The students who skip
are: on a2p5 to a2p6, 43 ran the Lab model and not the Flood Explorer (against 6 who ran the Flood Explorer without the
Lab model), and on a3p2 to a3p4, 105 of the 244 who ran the Lab model never started the Flood Explorer on a3p4 (B2
section 3 counts 104 student-pages on a3p4 with no run and no look; 139 of 281 started one).

## 7. What the second half of B4 will need (not attempted here)

- **Join key file, data side:** `/Users/chaddorsey/hazbot-data/flood/analysis/b4-out/lab-features.csv`, key
  (`student_id`, `placement`), plus `/Users/chaddorsey/hazbot-data/flood/analysis/b4-out/lab-types.csv` (same key, the
  type L1 to L7). The coded answers carry a learner run (`run_remote_endpoint`); `cohort_endpoints` in the cohort CTE
  maps it to `student_id`. Four students have two runs: both belong to the same `student_id`, their answers are split
  across the two, so a join must take the answer from whichever run holds it.
- **Questions to join:** a2p5: `managed_interactive_22292` and `22293` (saturation, ST-F-011; A1), `22290`/`22291` as
  observation checks. a3p2: `22312` (runoff, ST-F-014), `22313`, `22314`.
- **Feature columns:** a2p5: `varied_water_table`, `ran_all_three_water_levels`, `compared_conditions`,
  `changed_before_first_start`, `varied_rain`, `n_runs`, `n_started_low`/`_medium`/`_high`, `type`. a3p2:
  `watched_droplet`, `followed_several_droplets`, `n_follow`, `follow_after_first_start`, `varied_rain`, `n_runs`,
  `type`. Both: `wall_s`, `n_visits`.
- **Cautions for the join (inferred):** students who did more in the model probably also wrote more everywhere, so an
  association with a better answer is not an effect of the model; a2p5 has 10 students and a3p2 under 5 without a run,
  too few to compare; the groups in a3p2 beyond L2, L4 and L5 are small.

## Known weaknesses

- **The model's definition was not seen.** Control names, defaults and ranges come from events. An unused control is
  invisible; "no permeability control" means no student event on one, not proof there is none.
- **No model output is logged**, so what a student saw (whether the river flooded, how high the water table rose, where
  a droplet went) is unknown. Features describe set-up and action, not exposure to the mechanism.
- **`StartedModel` is play, not run.** Our run count depends on reload and visit boundaries; that a new visit restarts
  the model is inferred. Starts, stops and reloads are reported separately for that reason. A Start's rain value is the
  slider state at that moment, so a drag made after the Start shows only in the slider-while-running features.
- **Visits** depend on navigation events being logged; returns are few (14 and 12 students), and `sequenceActivityIndex`
  is not used, so a visit that the log does not show leaving is missed.
- **Wall time** is first to last interaction in a visit; reading without clicking, and idle time, are invisible. Time
  running is known only for runs closed by a Stop or Reload (182 of 247 and 101 of 244 students).
- **Ties:** a pulldown change and its reload share a clock tick (199 of 207 zero gaps), so their order is arbitrary;
  the features avoid depending on it.
- **Completers only**, from the 308 cohort; some events are from 2023 and 2024 (A0 section 3).
- **Authoring drift:** the URLs are the 2026-12-05 snapshot; a3p2 uses a branch build. Students may have seen earlier
  versions (ORIENTATION section 8).
- **Small-count disclosure:** a suppressed cell can sometimes be recovered by subtracting from a printed total (for
  example 245 with an event and 244 who ran); the check script does not detect it. Nothing here is below 5 except
  where marked.
- **Thresholds are ours:** 0.2 for a rain difference and 3 for "several" droplets are stated, not tuned on this data,
  but they are choices.

## What this means for the engine, and for adding the Lab model beside the Flood Explorer (inferred)

- **The Lab model can feed the same kind of fact as the Flood Explorer**, because each Start carries the water level
  (a2p5) and rain, and each event is placed by `interactive_id`. "Ran under two different starting water levels" is a
  checkable fact: 135 of 247 (54.7%) did so unprompted by us, 35 under all three. That is more than the Flood
  Explorer's a2p6 task, where 58 of 281 student-pages ran the prescribed three water levels (B2 section 2).
- **It cannot show what the model showed.** With no output event, a reveal condition for saturation can be "ran at a
  low and a high starting level", never "saw the ground saturate". The owner's choice of option 3 for saturation (the
  water-table line the Flood Explorer already draws) stands; the Lab model adds a second place to test, not proof.
- **a3p2 offers one thing to do, follow droplets.** 104 of 244 never used the button, 28.3% followed three or more.
  A support for the runoff claim has little to attach to except the droplet button and the rain slider (inferred),
  and the pre-built farm-and-pavement contrast must be pointed at, since no student action creates it.
- **Engagement is short**: median 25 s of interaction on a3p2 and 67 s on a2p5, 174 of 244 starting once on a3p2.
  Any tour or hint on these pages has to fit that, and trigger from events (a Start, a Follow click) rather than wait.
- **Linking the two:** almost all students who ran both did the Lab model first, so a Hazbot reference to "the water
  level you tried in the lab" (from `template` at Start) is available to nearly everyone who reaches the Flood
  Explorer on a2p6 (204 of 210 who ran it). On a3p4, 105 of 244 who ran the Lab model never started the Flood Explorer,
  so a link from the Lab model to the Flood Explorer needs an invitation, not an assumption that they will go.
- **Comparison and switching in the UI** (plan 016): only 99 of 247 on a2p5 (40.1%) and 6 of 244 on a3p2 held two
  runs that differed in exactly one control; on a2p5 another 50 changed several things at once. The same shortfall B2
  found on the Flood Explorer repeats in the Lab model, so a comparison aid has the same job in both places.
