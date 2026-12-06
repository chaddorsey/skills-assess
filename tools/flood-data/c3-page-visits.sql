-- Plan 015 unit C3: every cohort student's page visits over the whole module (STUDENT-LEVEL output: run only with
-- an output file under analysis/, e.g. analysis/c3-out/page-visits.csv). Used to say what a student did between two
-- saved versions of an answer: a Lab water model visit, another page, a Flood Explorer placement.
-- A visit = consecutive events (client clock, then event id) on one page; the page is read from the event's
-- interactive id through flood-2517-interactives.csv, else from sequenceActivityIndex 1..5 with activityPage
-- (index 0 is unknown: such events are dropped). Pointer movement and map clicks are dropped (no page signal of
-- their own). Selects no answer text and no teacher column: only event names, times and page positions.
, inter AS (
  SELECT ref_id, TRY_CAST(activity_position AS INTEGER) AS act, TRY_CAST(page_position AS INTEGER) AS pg
  FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv', all_varchar = true)),
pe AS (
  SELECT ev.student_id, ev.event_id, ev.ts_ms, ev.event,
         COALESCE(i.act, CASE WHEN ev.seq_idx BETWEEN 1 AND 5 THEN ev.seq_idx END) AS act,
         CASE WHEN i.act IS NOT NULL THEN i.pg WHEN ev.seq_idx BETWEEN 1 AND 5 THEN ev.act_page END AS pg
  FROM ev LEFT JOIN inter i ON i.ref_id = ev.iid
  WHERE ev.event NOT IN ('SimulationMouseEnter', 'SimulationMouseLeave', 'SimulationClicked')),
pp AS (SELECT student_id, event_id, ts_ms, event, 'a' || act || 'p' || pg AS page FROM pe WHERE act IS NOT NULL AND pg IS NOT NULL),
marked AS (
  SELECT *, CASE WHEN page IS DISTINCT FROM lag(page) OVER (PARTITION BY student_id ORDER BY ts_ms, event_id) THEN 1 ELSE 0 END AS nv
  FROM pp),
numbered AS (
  SELECT *, sum(nv) OVER (PARTITION BY student_id ORDER BY ts_ms, event_id ROWS UNBOUNDED PRECEDING) AS vno FROM marked)
SELECT student_id, vno, any_value(page) AS page, min(ts_ms) AS t0, max(ts_ms) AS t1, count(*) AS n_events,
       count(*) FILTER (WHERE event = 'StartedModel') AS lab_starts,
       count(*) FILTER (WHERE event = 'SimulationStarted') AS fe_starts
FROM numbered GROUP BY student_id, vno ORDER BY student_id, vno
