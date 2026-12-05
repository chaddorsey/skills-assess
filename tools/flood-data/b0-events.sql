-- B0 (plan 015): STUDENT-LEVEL extraction for the log-to-record converter (b0-convert.mjs). Never print its output:
-- b0-convert.mjs reads it from cc-data's stdout and writes records only under /Users/chaddorsey/hazbot-data/flood/analysis/.
-- One row per event on the nine Flood Explorer placements, after dropping exact duplicates, with its page visit.
--
-- Order within a student (used everywhere in B0): client millisecond timestamp, then SimulationEnded before any other
-- event of the same millisecond (flood logs Ended{reason: SimulationRestarted} and then SimulationRestarted for one
-- press: fixtures/flooding-model/runs-start-restart.jsonl), then event id (a random string: a fixed, arbitrary tie-break).
--
-- Duplicate: same student, session, event name, millisecond timestamp and raw parameters (A0's rule); the copy with
-- the smallest event id is kept.
--
-- Page visit: every cohort event whose page is known is placed on a page (activity, page): by interactive id through
-- flood-2517-interactives.csv; else by extras sequenceActivityIndex 1..5 and activityPage; index 0 and events with
-- neither are unplaced and never break a visit. Over the student's placed events in the order above, a new segment
-- starts when the page or the Activity Player session changes. A placement event's `seg` is its segment number.
--
-- Text guard: the raw parameters are passed on only when they hold no answer_text key (no event on the placements
-- has one: b0-param-keys.sql); `has_answer_text` flags a row whose parameters were withheld, and the converter stops.
, iact AS (SELECT ref_id, activity_position, page_position FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv')),
raw AS (
  SELECT c.student_id, e.id AS event_id, e.session, e.event, e.timestamp AS ts_ms, e.parameters,
         json_exists(e.parameters_json, '$.answer_text') AS has_answer_text,
         json_extract_string(e.extras_json, '$.interactive_id') AS iid,
         TRY_CAST(json_extract_string(e.extras_json, '$.sequenceActivityIndex') AS INTEGER) AS seq_idx,
         TRY_CAST(json_extract_string(e.extras_json, '$.activityPage') AS INTEGER) AS act_page
  FROM l.log_events e JOIN cohort_users c USING (user_id)),
dedup AS (
  SELECT * FROM raw
  QUALIFY row_number() OVER (PARTITION BY student_id, session, event, ts_ms, md5(coalesce(parameters, ''))
                             ORDER BY event_id) = 1),
paged AS (
  SELECT d.*, coalesce(i.activity_position::VARCHAR || '/' || i.page_position::VARCHAR,
                       CASE WHEN d.seq_idx BETWEEN 1 AND 5 AND d.act_page IS NOT NULL
                            THEN d.seq_idx::VARCHAR || '/' || d.act_page::VARCHAR END) AS pk
  FROM dedup d LEFT JOIN iact i ON i.ref_id = d.iid),
ord AS (
  SELECT *, lag(pk) OVER w AS prev_pk, lag(session) OVER w AS prev_session
  FROM paged WHERE pk IS NOT NULL
  WINDOW w AS (PARTITION BY student_id ORDER BY ts_ms, (event <> 'SimulationEnded'), event_id)),
segd AS (
  SELECT *, sum(CASE WHEN prev_pk IS NULL OR pk <> prev_pk OR session <> prev_session THEN 1 ELSE 0 END)
              OVER (PARTITION BY student_id ORDER BY ts_ms, (event <> 'SimulationEnded'), event_id
                    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS seg
  FROM ord)
SELECT s.student_id, p.page_id, s.seg, s.session, s.ts_ms, s.event_id, s.event,
       CASE WHEN s.has_answer_text THEN NULL ELSE s.parameters END AS parameters, s.has_answer_text
FROM segd s JOIN placements p USING (iid)
WHERE p.kind = 'Flood Explorer'
ORDER BY s.student_id, s.ts_ms, (s.event <> 'SimulationEnded'), s.event_id
