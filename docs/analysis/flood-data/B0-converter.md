# B0: the log-to-record converter (aggregates only)

Plan 015, unit B0 (`docs/plans/2026-12-05-015-feat-flood-data-informed-scaffolding-plan.md`). Written 2026-12-05.
Aggregates only: no student id, no class id, no student text; a count of 1 to 4 is written "fewer than 5"; a column
whose header ends in " (n)" is a count column. Findings are tagged **measured** (a count from the data), **inferred**
(our reasoning) or **verified** (a check that passed). No student answer text was read: answer saves are represented
by question id, time, type, version and text length only.

## 1. What was built, and where things are

| Thing | Where |
|---|---|
| Converter | `tools/flood-data/b0-convert.mjs` (Node 24, no dependencies); reads `b0-events.sql`, `b0-answers.sql` through `cc-data` |
| Independent run counts (SQL) | `tools/flood-data/b0-runcounts.sql` |
| Shape and value queries (aggregate) | `tools/flood-data/b0-param-keys.sql`, `b0-payload-shapes.sql`, `b0-offered-values.sql` |
| Verification harness | `apps/activity/src/sims/flooding-model/data-replay/b0-records.test.ts`, skipped unless `HAZBOT_FLOOD_DATA` names the data root (unit E9's pattern) |
| Converted records (student-level, data side only) | `/Users/chaddorsey/hazbot-data/flood/analysis/records/<opaque>/record.jsonl` and `answers.jsonl`; `key.csv` maps opaque ids to students; `manifest.json` |
| Harness output (aggregates, data side) | `/Users/chaddorsey/hazbot-data/flood/analysis/b0-out/b0-harness.json` |

Regenerate (from the worktree root):

```bash
node tools/flood-data/b0-convert.mjs
tools/flood-data/run.sh tools/flood-data/b0-runcounts.sql /Users/chaddorsey/hazbot-data/flood/analysis/b0-out/sql-runcounts.csv
cd apps/activity && HAZBOT_FLOOD_DATA=/Users/chaddorsey/hazbot-data/flood npx vitest run --maxWorkers=3 src/sims/flooding-model/data-replay/b0-records.test.ts
```

The converter takes about 3 seconds for the whole cohort, so it converts everyone, not only a sample.

## 2. Method: what a converted record is

**One record per student, all nine placements in one file, as our page keeps one record per simulation across pages.**
The claims readers (`apps/activity/src/claims/runs.ts` `readRecord`, `experiences.ts`) read a whole record across pages,
so per-placement files would have hidden cross-page structure from unit B1. The flood facts fold reads one page of it
(entries whose `rung` is the page), exactly as it does on our page.

Each record holds, in the order `createRecord` (`apps/activity/src/evidence/record.ts`) would append them for the same
stream:

- a **`session`** entry each time a visit begins in a different Activity Player session from the previous visit (a page
  load), with `persisted: true`, `sim: "flooding-model"` and a made-up `sessionId` (`b0-<opaque>-<n>`; the Activity
  Player's session id is not copied); its `rung` is the record's current rung, as `createRecord` sets it;
- a **`rung`** entry at the start of every page visit (our page's `setRung` on entering a page);
- one **`student-event`** per log event on the placement: `name` = the log's event name, `data` = the log's parameters
  verbatim (absent when they are empty, as our host's stream has no `data` for a parameterless event, e.g.
  `fixtures/flooding-model/runs-start-restart.jsonl`), `actor: "student"`, `causeSeq: null`, `assistance: "unaided"`,
  `supportSeq: null`;
- an **`abandoned`** entry right after the event that resets an open run, decided by flood's own run lifecycle tracked
  over the whole record (as `createRecord` tracks it, across pages and page loads).

`at` is the event's client millisecond timestamp; a `session` or `rung` entry takes the time of the visit's first event.

**Page visit (defined for B0).** Every cohort event whose page is known is placed on a page: by interactive id through
`flood-2517-interactives.csv`, else by `sequenceActivityIndex` 1 to 5 with `activityPage`; events with index 0 and no
interactive id are unplaced and never break a visit. Over a student's placed events in time order, a new visit begins
when the page or the Activity Player session changes. Questions on the placement's own page do not break a visit.
**measured**: 3,400 visits to the nine placements in all (a1p7 389, a2p1 379, a2p6 388, a3p4 418, a4p5 385, a4p7 371,
a5p2 376, a5p4 318, a5p5 376).

**Answer saves: a sidecar, not an evidence kind.** No existing entry kind can carry a neutral answer save: a
`student-event` is by contract one event of the simulation's stream, and run trackers, uptake rules, quiet intervals and
consulted-display folds read every `student-event`; a content line needs a content piece (`picture`, `state`,
`replay`). No evidence kind was added. Each student's saved versions (from `history`) go to `answers.jsonl` beside
the record, one line per save: `at` (`created_at`, ms), `questionId`, `questionType`, `version`, `textLength`,
`activity`, `page` (null for question ids outside the current authoring) and `afterSeq` (the seq of the last record
entry at or before the save, 0 if none), so a reader can interleave saves with the record. 83,584 saves, all of
`history`. Final answers with no history row (1,905, unit A0) are not saves and are not in the sidecar.

### Decisions (each a rule applied to every student)

| Question | Decision | Measured basis |
|---|---|---|
| Order within a student | client millisecond timestamp; within one millisecond `SimulationEnded` first (flood logs Ended{reason: Restarted} then SimulationRestarted for one press); then event id | the client order equals the server-receipt order for all 13,338 run-state events on the placements; same-millisecond ties among run-state events: 69 groups, every one a pair (or triple) of reset events, so no tie can change a run count |
| Clock anomalies | none corrected; the client clock is used as it is | A0: 96.9% of events agree with the server within 5 s; the students whose clock runs ahead do so for whole sessions, which keeps order |
| Exact duplicates (same student, session, name, millisecond, parameters) | one kept (smallest event id) | 52 dropped from 112,413 placement events; none among Started, Ended or Stopped (A0) |
| `SimulationStarted` with empty parameters (621) | kept, `data` absent: the lifecycle counts the run; its settings read as null (unknown) | 621 of 6,666 starts; 31 students; September 2025 to March 2026 (A0) |
| `SimulationStopped` with empty parameters (165) | kept, `data` absent (a pause with no outcome) | 165 of 2,593 |
| Starts with no matching end | nothing invented. Flood's lifecycle decides: a resume or a re-watch is not a run; a run cut by Restart or Reload is abandoned; a run still open at the end of the record is `inProgress` | section 4 |
| `sequenceActivityIndex = 0` | irrelevant to placement (placement is by interactive id); for visits, index 0 without an interactive id is "page unknown" and breaks nothing | A0 section 6 |
| Two-class students | one record per student (logs are per user); answer saves of both learner runs in one sidecar | fewer than 5 such students |
| Mouse enter / leave, clicks on the map | kept: our page records them too (`log-stream-a2p1.jsonl`); no reader of ours reads them | 57,630 events, about half of all placement events |
| Events before 2026-05-01 | kept: a record is the student's whole record, not a date window; dates are in `at` for anyone who wants to cut | 7,236 placement events before 2026-05-01 |
| Assistance | every student act is `unaided` with `supportSeq: null` | there was no Hazbot and no scaffolding of ours |
| Students with saves but no placement event | an empty record, the sidecar kept | fewer than 5 |

**Converted volume (measured):** 307 records (fewer than 5 of them empty), 119,253 entries, 83,584 answer saves.

## 3. Verification (verified)

| Check | Seeded sample of 20 | All records |
|---|---|---|
| (a) Loads through `parseExport` (`apps/activity/src/evidence/export.ts`) | 20 of 20, 0 refusals | 306 of 306 non-empty records, 0 refusals |
| Byte-identical to the record the app's own `createRecord` writes for the same stream (each `session` entry a page load over the entries so far, each `rung` a `setRung`, each event an `appendStreamEvent`, flood's lifecycle) | 20 of 20 | 306 of 306 |
| (b) Per student and placement, the lifecycle's counts equal the independent SQL (`b0-runcounts.sql`): raw starts, raw natural ends, run starts, completed runs, abandoned runs | 171 of 171 student-placements | 2,515 of 2,515 student-placements, every count equal |
| (c) Determinism: two converter runs, sha256 over every file under `records/` | identical | identical |

The sample is the first 20 non-empty records in sha256 order of `015-B0-sample-v1:<opaque id>`; the ids stay on the
data side.

**The run counts, reconciled (measured; the SQL and the lifecycle agree on every term).** "Raw" counts are log events;
"runs" are what flood's lifecycle (`apps/activity/src/sims/flooding-model/run-lifecycle.ts`) counts on one placement.

| page_id | raw_starts (n) | runs_started (n) | resumes_after_stop (n) | starts_after_natural_end (n) | raw_natural_ends (n) | runs_completed (n) | natural_ends_with_no_run_open | runs_abandoned (n) |
|---|---|---|---|---|---|---|---|---|
| a1p7 | 1006 | 539 | 370 | 97 | 133 | 132 | fewer than 5 | 238 |
| a2p1 | 1149 | 938 | 196 | 15 | 161 | 158 | fewer than 5 | 610 |
| a2p6 | 1058 | 758 | 267 | 33 | 152 | 152 | 0 | 457 |
| a3p4 | 336 | 217 | 83 | 36 | 72 | 69 | fewer than 5 | 57 |
| a4p5 | 781 | 488 | 258 | 35 | 82 | 80 | fewer than 5 | 239 |
| a4p7 | 725 | 486 | 217 | 22 | 57 | 57 | 0 | 269 |
| a5p2 | 807 | 577 | 164 | 66 | 261 | 257 | fewer than 5 | 219 |
| a5p4 | 190 | 145 | 37 | 8 | 68 | 67 | fewer than 5 | 18 |
| a5p5 | 614 | 438 | 139 | 37 | 101 | 99 | fewer than 5 | 216 |
| all | 6666 | 4586 | 1731 | 349 | 1087 | 1071 | 16 | 2323 |

So "starts" differ from "runs" for two causes only: 1,731 Starts resume a paused run, and 349 Starts follow a natural end
with no Restart or Reload (a re-watch; the lifecycle's K6 rule). "Natural ends" differ from "completed runs" by 16 natural
ends that arrive with no run open. Every run the lifecycle starts is completed, abandoned or still open at the end of
the record (for example a1p7: 132 + 238 + 169 = 539).

**A correction, with its evidence.** The first SQL judged each event by the one run-state event before it. The harness
disagreed on 89 student-placements (abandoned) and 15 (completed). The cause was in the SQL: after a natural end a Start
opens nothing, so "natural end, Start, Restart" abandons nothing and "natural end, Start, natural end" completes nothing.
The SQL now also uses the latest non-Start state event; after that, 2,515 of 2,515 agree. (`LOG.md`, B0 batch 3.)

## 4. The mapping tables

### 4.1 Every log event seen on the nine placements (32 names)

Our page embeds the same Flood Explorer and appends each event its stream delivers as a `student-event` with the same
name and payload, so every event maps by name and payload. Payload keys and control words were compared with our
captures (`fixtures/flooding-model/*.jsonl`): identical key sets, identical words (`Heavy`, `Med`, `Light`, `Ext`;
`Short`, `Medium`, `Long`, `Very Long`; `High`, `Med`, `Low`; `maps`, `graph`, `gauge1`..`gauge3`; `topo`, `street`,
`permeability`), `stormDuration` as days 1 to 4, `simulationLength` 14, outcomes with the same ten keys. Caveats common
to all rows: `at` is the student's device clock; `actor` is always the student.

| Event | Events (n) | Mapping | Caveat |
|---|---|---|---|
| SimulationStarted | 6666 | with caveat | 621 have no parameters (an older build): the run counts, its settings are null |
| SimulationEnded | 3145 | exact | reason and outcome as captured; cross sections kept in `data` |
| SimulationStopped | 2593 | with caveat | 165 have no parameters (no outcome at the pause) |
| SimulationRestarted, SimulationReloaded, TopBarReloadButtonClicked | 2267, 1206, 54 | exact | |
| RainIntensityUpdated, StormDurationUpdated, StartingWaterLevelUpdated | 3208, 2796, 2149 | exact | |
| LeveeAdded, LeveeRemoved | 7030, 2138 | exact | |
| AddRemoveLeveeModeEnabled, AddRemoveLeveeModeDisabled | 1448, 659 | exact | |
| TimeSliderChanged | 3847 | exact | `day` is whole or fractional |
| SidePanelTabChanged | 5775 | with caveat | the tab shown after a page reload is not logged; readers that carry the current tab across visits can misjudge "changed" (section 4.2, consulted) |
| MapLayerChanged | 325 | exact | |
| PlacesLayerShow, PlacesLayerHidden, POILayerShown, POILayerHidden | 8, 11, 12, 13 | exact | |
| SimulationClicked, SimulationMouseEnter, SimulationMouseLeave | 8507, 31232, 26398 | exact | noise; no reader of ours reads them |
| ZoomInClicked, ZoomOutClicked, CameraResetClicked | 366, 289, 204 | exact | |
| FullscreenEnabled, FullscreenDisabled, AboutDialogOpened, ShareDialogOpened | 40, 23, fewer than 5, fewer than 5 | with caveat | whether our page shows these controls was not checked |

Summary: of 32 event names, **25 map exactly, 7 with a caveat, 0 cannot be produced**. Nothing in the logs maps to an
entry kind other than `student-event` (and the `session`, `rung` and `abandoned` entries the record makes itself).

What the record can hold that the logs cannot give: `time-course` entries (our page reads the simulation's own series at
a natural end; the logs carry no series); `thinking`, `statement`, `opening`, `elicitation` (no such interface existed);
`support`, `uptake`, `action-*`, `hold-*`, `intent-refused`, `sign-pick` (no Hazbot, no family); `saved`, `unsaved`,
`attachment`, `replay` (no shelf); an assistance stamp other than unaided (no help existed, so unaided is exact, not
assumed); an `actor: "hazbot"` echo (none possible). Answer saves have no place in the record (section 2: sidecar).

### 4.2 Every fact our flood fold derives, and the readers built on it

| Fact (`deriveFloodFacts`, `packages/contracts/src/sims/flood-facts.ts`) | Mapping | Caveat or reason |
|---|---|---|
| `runs` (completed runs) | with caveat | counts verified against SQL; but run state is carried across page visits (section 5): 27 completed runs have their Start in an earlier visit of the page, so they carry that visit's settings |
| `runs[].settings` (rain, storm days, water level, time period, levees) | with caveat | null for runs started by an empty-parameter Start (621 starts; whether completed or not) |
| `runs[].leveesAddedDuringRun`, `leveeEventSeqsDuringRun` | exact | |
| `runs[].differsFromPrevious`, `repeatOfPrevious`, `identicalInARow` (differences between runs) | with caveat | "previous" is the previous completed run on the page, across visits and days; only 23% of runs complete (section 6), so most consecutive pairs the student actually ran are never compared |
| `runs[].outcome` `endedAtDay`, `floodAreaAcresAtEnd`, `gauges` | exact | from the natural end's outcome |
| `runs[].outcome.timeCourse` | cannot | the logs carry no series; always `FLOOD_TIME_COURSE_NOT_IN_RECORD` |
| `abandoned` (with `endedBy`, settings) | exact | verified against SQL. Their outcome at the cut is in the record but no fact reads it (section 6) |
| `inProgress` | with caveat | a run left open when the student leaves the page stays "in progress" through later visits, and a later Start there is read as a resume (section 5) |
| `coverage` (settings used, offered, prescribed, one-setting and several-setting changes) | exact given `runs` | rests on the page table; section 7 finds the table's offered values agree with what students had |
| `consulted` (graph tab, gauge tabs, time slider, map layer, places, points of interest, levee mode, pause mid-run) | with caveat | each from its event, exact; but the fold carries the current tab across visits, so a tab reopened after returning to the page is not counted if it was the last tab of the earlier visit (not measured). Gauge opened from the map and displays on screen without an event are not observable (as on our page) |
| `thinking` | cannot | no words box existed; always empty |
| `notObservable` | exact | a constant |

Readers built on the facts:

| Reader | Mapping |
|---|---|
| Experiences (`claims/experiences.ts`): EXP-F-ran, changed-one-setting, repeated-setup, opened-graph, opened-gauge, moved-time-slider, opened-map-layer, placed-levee, ran-with-levee | produced from the facts above, with their caveats |
| EXP-F-saw-flood-after-rain | cannot: needs a time course |
| EXP-F-answered-opening | cannot: no opening existed |
| EXP-F-predicted-then-ran, saw-other-bank-worse, compared-given-picture, met-flood-diamond, saw-levees-not-keep-dry, surprising-outcome | cannot: not observable in our own record either (`experiences.ts` says why) |
| Flood triggers (`engine/external/flood-triggers.ts`): run-started, run-ended, setting-changed, graph-shown, tab-shown, map-layer-shown, levee-added | produced; the trigger reader resets run state and tab at every `rung` entry (each visit), unlike the fold (section 5) |
| thinking-saved | cannot: no words box |

Summary of facts and readers: **5 exact, 5 with a caveat, 2 cannot** among the fold's fields; among experiences, **9
produced, 8 cannot** (6 of them cannot on our own page either); among triggers, **7 produced, 1 cannot**.

## 5. A reader inconsistency the real sessions expose (measured; a product question, not decided here)

When a student leaves a page and comes back, the simulation frame reloads (in the Activity Player and on our page
alike) and nothing is logged. Our readers treat that differently:

- The facts fold, `deriveRunCores`, and so claims, experiences and `createRecord`'s `abandoned` entries, track the run
  state over **all of a page's entries**, across visits. `run-lifecycle.ts` names this limit ("a browser reload of our
  page appends a session entry ... it neither abandons an open run nor ends the finished state").
- The flood triggers reset the run state at **every `rung` entry**, so they count per visit.

On the real sessions: of the Starts that open a run within their visit, **102** are read by the fold as a resume
(a run left open in an earlier visit) and **33** as a re-watch (a natural end in an earlier visit), so the triggers see
4,721 run starts where the facts see 4,586. **27** completed runs are credited by the fold with a Start in an earlier
visit (and so with that visit's settings). The triggers' run-ended count differs from the facts' completed count by a
net 9 (1,080 against 1,071; fewer than 5 on every placement). **1,322** runs are left open at the end of a visit (the
student left mid-run). Facts and triggers therefore disagree about which runs exist on about 3% of runs. Making them
agree (a visit boundary that closes or abandons an open run, in the lifecycle or in the readers) is a product change:
**reported, not decided.**

## 6. The natural-end finding (measured unless tagged)

Our flood facts and the `run-ended` trigger count natural ends only (the owner's ruling of 2026-12-04, "yes, natural
ends only"; plan 011's lifecycle treats Restart and Reload as abandoning a run). On real sessions:

| page_id | students_any_event (n) | students_started_a_run (n) | students_completed_a_run (n) | students_started_none_completed (n) | runs_started (n) | runs_completed (n) | pct_completed | runs_abandoned (n) | runs_open_at_end_of_record (n) |
|---|---|---|---|---|---|---|---|---|---|
| a1p7 | 284 | 244 | 99 | 145 | 539 | 132 | 24.5 | 238 | 169 |
| a2p1 | 291 | 227 | 86 | 141 | 938 | 158 | 16.8 | 610 | 170 |
| a2p6 | 281 | 210 | 77 | 133 | 758 | 152 | 20.1 | 457 | 149 |
| a3p4 | 281 | 139 | 64 | 75 | 217 | 69 | 31.8 | 57 | 91 |
| a4p5 | 283 | 220 | 65 | 155 | 488 | 80 | 16.4 | 239 | 169 |
| a4p7 | 279 | 197 | 49 | 148 | 486 | 57 | 11.7 | 269 | 160 |
| a5p2 | 284 | 214 | 155 | 59 | 577 | 257 | 44.5 | 219 | 101 |
| a5p4 | 250 | 123 | 65 | 58 | 145 | 67 | 46.2 | 18 | 60 |
| a5p5 | 282 | 195 | 78 | 117 | 438 | 99 | 22.6 | 216 | 123 |
| all | | | | | 4586 | 1071 | 23.4 | 2323 | 1192 |

Denominators: students with any event on the placement; runs as the lifecycle counts them (section 3). Counting raw
Starts instead, 1,087 of 6,666 (16.3%) end naturally, A0's figure.

- **What the readers see.** On every placement except a5p2 and a5p4, more than half of the students who started a run
  have **no completed run**, so every fact and experience that rests on `runs` (settings compared, one-setting changes,
  repeats, ran-with-levee, the `run-ended` trigger) is empty for them on that page. Across the whole record, 274
  students started a run somewhere and **63 of them completed none anywhere** (23%).
- **How long abandoned runs lasted.** Wall time from Start to the cut: quartiles **22 s, 37 s, 69 s** (2,323 abandoned
  runs). Simulated time at the cut, where the record holds it: quartiles **day 3.8, 4.8, 7.3** of 14 (1,724 runs).
  Per placement the medians run from day 4.2 (a4p5, a4p7, a5p4, a5p5) to day 6.6 (a5p2).
- **Is the outcome at the cut available, and what does it hold?** Yes for most: an abandoning `SimulationEnded`
  (reason Restarted, Reloaded or TopBarReload) carries the full outcome at that moment (`timeInDays`, `timeInHours`,
  `floodAreaAcres`, baseline and current gauge depths, cross sections, levee water levels): 1,596 abandoned runs. For 128
  more, the last `SimulationStopped` before the cut carries the outcome at that pause. **599** abandoned runs have no
  outcome at all (abandoned by a bare Restart or Reload event, with no Ended logged). Of the 1,724 with an outcome, **990
  (57%) were cut while the flooded area was above zero**. `run-data.ts` reads the outcome of natural ends only, so none of
  this reaches a fact.
- **Runs left behind.** 1,322 runs were open when the student left the page; wall time from Start to the visit's last
  event: quartiles 20 s, 50 s, 107 s.
- **inferred:** the median abandoned run was cut after simulated day 4.8, which is after the rain has stopped for every
  storm up to Long (rain stops at hour 96, day 4, for Long; the page table's `rainStopHour`). So a typical abandoned run
  had already shown the rise of the river and the flood; the student restarted once they had seen what they came for,
  and our readers discard that run because the drain-down to day 14 was not watched.

## 7. Settings students actually had, against our page table (the orchestrator's addition after unit A1)

Unit A1 (section 4, item 1; proposal P2) found Concord's URLs spell some keys with a question mark inside
(`?veryLongStorm` on a1p7 and a2p6, `?view3d` on a2p6, `?rainStrength` on a2p6, a5p4 and a5p5), a line break in a2p6's
URL, and `mapType=perm` on a5p4. Query: `tools/flood-data/b0-offered-values.sql`; rain strength from the harness's
gauge tallies. The page table was not changed.

**(1) Values seen, per placement (measured).** Values on `SimulationStarted` (rain / storm days / water level), and on
the `*Updated` events; "rare" means fewer than 5 starts.

| page_id | Starts (n) | rain on Start | storm days on Start | water on Start | Very Long or Ext ever chosen | Page table offers |
|---|---|---|---|---|---|---|
| a1p7 | 1006 | heavy, medium; light rare | 1, 2, 3 | low, medium, high | **never** | L/M/H; Short/Medium/Long |
| a2p1 | 1149 | heavy, medium, light | 1, 2, 3 | low, medium, high | never | L/M/H; Short/Medium/Long |
| a2p6 | 1058 | heavy, medium; light rare | 1 rare, 2, 3 | low, medium, high | **never** | L/M/H; Short/Medium/Long |
| a3p4 | 336 | heavy, medium | 1 rare, 2, 3 | medium, high | never | L/M/H; Short/Medium/Long |
| a4p5 | 781 | heavy, medium, light | 1 rare, 2, 3 | medium, high | never | L/M/H; Short/Medium/Long |
| a4p7 | 725 | heavy, medium | 1 rare, 2, 3 | medium, high | never | L/M/H; Short/Medium/Long |
| a5p2 | 807 | extreme, heavy, medium; light rare | 1 rare, 2, 3, 4 | low, medium, high | yes (Ext 289, Very Long 265 updates) | L/M/H/Extreme; Short/Medium/Long/Very Long |
| a5p4 | 190 | heavy, medium, extreme | 2, 3, 4 | medium, high | yes (Ext 21, Very Long 17 updates) | L/M/H/Extreme; Short/Medium/Long/Very Long |
| a5p5 | 614 | extreme, medium, heavy; light rare | 1 rare, 2, 3, 4 | low rare, medium, high | yes (Ext 234, Very Long 35 updates) | L/M/H/Extreme; Short/Medium/Long/Very Long |

- **Very Long on a1p7 and a2p6: never** (no `StormDurationUpdated` "Very Long", no Start with 4 days, over 2,064
  Starts and 367 storm updates). So `?veryLongStorm=false` took effect on Concord's pages, as it does on ours.
  **measured**
- **Rain strength on a2p6: the authored strengths were in force.** The logs carry the rain word, not its strength.
  End-of-run gauge depths cannot tell (at day 14 they depend only on the starting water level: completed levee-free
  runs with the same starting water level end at the same three depths on every placement, all but fewer than 5). Mid-run outcomes can: at the same
  map, rain, storm, water level and simulated hour, a2p6's heavy-rain runs read **higher** at gauge 3 than a1p7's and
  a2p1's (which set no `rainStrength`) in 34 of 38 matched cells and equal in 4 (hours where depth is at its floor);
  its medium-rain runs are equal in 27 of 27. That is the authored heavy strength (0.009 against the default 0.0075;
  medium is 0.005 in both). So `?rainStrength` was applied on a2p6, as on our page. **measured** (the reading of
  "higher" as "authored strength" is **inferred** from the two strength arrays)
- **Rain strength on a5p4 and a5p5: not settled.** Fewer than 5 comparable cells exist (heavy and extreme at the same
  storm, water level and hour on the future map); in them extreme reads lower than heavy, which is what the authored
  values predict (heavy 0.0125 > extreme 0.01), but that is too few to rest on. On a5p2 (no `rainStrength`, defaults)
  extreme reads higher than heavy in all 7 comparable cells, as the defaults predict. **measured, weak**

**(2) Map layers and tabs on a5p4 and a2p6 (measured).** On a5p4 students logged tabs `gauge1`..`gauge3`, `graph` and
`maps`, and map layers `permeability`, `street` and `topo` (fewer than 5 layer events in all); the layer shown at load
is never logged, so `mapType=perm` and the missing legend A1 inferred from code cannot be seen in the logs. On a2p6
students logged all five tabs (gauges 1 to 3, graph, maps; gauge tabs 2,784 events) and the three map layers.
Whether a2p6 opened in 3D cannot be told: zoom and camera-reset events occur on a2p6 and on the 2D page a5p2 alike.

**(3) Would our readers misread a real session because of this? (inferred, from the measurements)**

- Settings offered and prescribed (`coverage`, `prescribed`): **no**. On every placement the values students used are
  within the page table's offered values, and Very Long, the one value in doubt, never occurs where the table does not
  offer it.
- Reveal conditions and cross-page claims: **no misread from rain strength**, because by the owner's ruling 3 on G3
  (`apps/activity/src/claims/reveal.ts`) runs on two pages are never joined into one revealing comparison. Within a page,
  "heavy" means one strength throughout. The physical difference remains true and worth knowing: heavy rain on a2p6 is
  stronger than heavy rain on a1p7 and a2p1, so any analysis that pools "heavy" runs across those pages (B1, B2) must not
  pool their outcomes. On a5p4 and a5p5 the table's flag (heavy raises the river more than extreme) is consistent with the
  little evidence there is.
- `mapType=perm` on a5p4: no reader reads the layer at load; nothing to misread.

## 8. Known weaknesses

- The visit rule is ours. A student with two browser tabs, or whose page events are unplaced (index 0, no interactive
  id), can get visits split or merged; this changes `rung` and `session` entries only, never run counts by the fold
  (which ignores visits), but it does change the triggers' per-visit counts and section 5's numbers.
- `at` is the device clock. Fine for order (verified for run-state events), less so for durations on the few students
  whose clock jumps.
- The 621 empty-parameter Starts (and 165 Stops) come from an older build; their runs count but their settings are
  unknown. Whether that build's other events equal today's was not checked beyond key names.
- The byte-identity check proves the converter writes what `createRecord` writes for the stream we chose; it cannot
  prove the stream is what our page's host would have delivered (for example, whether our page shows the fullscreen
  and share controls).
- Answer-save times are server save times (`created_at`); log times are device times. `afterSeq` mixes the two clocks.
- Abandoned-run quartiles pool students: a few students with many restarts weigh more.

## 9. What this means for the engine (inferred, from measured counts)

- **Natural ends only leaves most real inquiry unread.** 77% of the runs our lifecycle opens never complete, and on seven
  of nine placements most students who ran something have no completed run at all. A flood engine whose facts,
  experiences and `run-ended` trigger rest on natural ends would be silent for those students. The abandoned runs are
  not empty: most were cut after the rain and while the map was flooded, and their outcome at the cut is in the record.
  A design that reads "a run watched past the rain" (from an abandoning Ended's outcome, or a Stop's) would see far more
  of what students did. This would revisit the owner's ruling of 2026-12-04 and plan 011's lifecycle, so it is the
  owner's decision (E1).
- **Visits must mean the same thing to every reader.** The facts and the triggers disagree on about 3% of runs because
  one resets at a page visit and the other does not (section 5). The engine design should fix one rule.
- **Settings are mostly trustworthy, outcomes are thin.** Settings are known for 91% of Starts; outcomes exist for every
  natural end and for 74% of abandoned runs; no time course exists anywhere in the logs. Experiences that need the time
  course (EXP-F-saw-flood-after-rain) cannot be measured on this cohort at all.
- **The converted records are a faithful input for B1 and E2**: they parse, they are what our own record would hold, and
  the run counts are reconciled to the logs term by term.
