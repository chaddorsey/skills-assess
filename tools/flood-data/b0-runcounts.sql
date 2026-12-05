-- B0 (plan 015): STUDENT-LEVEL independent run counts, written with run.sh to
-- /Users/chaddorsey/hazbot-data/flood/analysis/b0-out/sql-runcounts.csv (never to stdout in a shared place).
-- Written from the logs alone, without the converter, to check what our run lifecycle derives from converted records.
--
-- Per student and placement, over the "state" events (SimulationStarted, SimulationEnded of any reason,
-- SimulationRestarted, SimulationReloaded, TopBarReloadButtonClicked), after the same duplicate rule and in the same
-- order as b0-events.sql. Classes: start / natural = Ended ByItself / reset = every other state event. Each event is
-- judged by `prev`, the class of the state event just before it, and `last_end`, the class of the latest NON-start
-- state event before it (natural or reset; none before = reset). A start while `last_end` is natural opens nothing
-- (the simulation is finished until a reset), so a run is open exactly when last_end = reset and prev = start.
--   raw_starts            every SimulationStarted
--   raw_natural_ends      every SimulationEnded with reason ByItself
--   new_runs              a start with last_end reset and prev reset (or first) = what the lifecycle calls a run start
--   starts_resume         a start with last_end reset and prev start (a resume after Stop) = not a new run
--   starts_after_natural  a start with last_end natural (re-watch; no reset since the natural end) = not a new run
--   completed             a natural end while a run is open (last_end reset, prev start)
--   natural_no_open       any other natural end (no run open)
--   abandoned             a reset while a run is open (last_end reset, prev start)
-- The lifecycle in apps/activity/src/sims/flooding-model/run-lifecycle.ts has three states: finished (last_end =
-- natural), open (last_end = reset, a start since), neither (last_end = reset, no start since).
-- Correction (2026-12-05, LOG.md B0 batch 3): a first version judged by `prev` alone; that wrongly counted the
-- sequence natural, start, reset as an abandoned run and natural, start, natural as a completed one.
, st AS (
  SELECT c.student_id, p.page_id, e.id AS event_id, e.event, e.timestamp AS ts_ms, e.session,
         CASE WHEN e.event = 'SimulationStarted' THEN 'start'
              WHEN e.event = 'SimulationEnded' AND json_extract_string(e.parameters_json, '$.reason') = 'ByItself' THEN 'natural'
              ELSE 'reset' END AS cls
  FROM l.log_events e JOIN cohort_users c USING (user_id)
  JOIN placements p ON p.iid = json_extract_string(e.extras_json, '$.interactive_id')
  WHERE p.kind = 'Flood Explorer'
    AND e.event IN ('SimulationStarted', 'SimulationEnded', 'SimulationRestarted', 'SimulationReloaded', 'TopBarReloadButtonClicked')
  QUALIFY row_number() OVER (PARTITION BY c.student_id, e.session, e.event, e.timestamp, md5(coalesce(e.parameters, ''))
                             ORDER BY e.id) = 1),
k AS (
  SELECT *, coalesce(lag(cls) OVER w, 'reset') AS prev,
         coalesce(last_value(CASE WHEN cls <> 'start' THEN cls END IGNORE NULLS)
                    OVER (w ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 'reset') AS last_end
  FROM st WINDOW w AS (PARTITION BY student_id, page_id ORDER BY ts_ms, (event <> 'SimulationEnded'), event_id))
SELECT student_id, page_id,
  count(*) FILTER (WHERE cls = 'start') AS raw_starts,
  count(*) FILTER (WHERE cls = 'natural') AS raw_natural_ends,
  count(*) FILTER (WHERE cls = 'start' AND last_end = 'reset' AND prev = 'reset') AS new_runs,
  count(*) FILTER (WHERE cls = 'start' AND last_end = 'reset' AND prev = 'start') AS starts_resume,
  count(*) FILTER (WHERE cls = 'start' AND last_end = 'natural') AS starts_after_natural,
  count(*) FILTER (WHERE cls = 'natural' AND last_end = 'reset' AND prev = 'start') AS completed,
  count(*) FILTER (WHERE cls = 'natural' AND NOT (last_end = 'reset' AND prev = 'start')) AS natural_no_open,
  count(*) FILTER (WHERE cls = 'reset' AND last_end = 'reset' AND prev = 'start') AS abandoned
FROM k GROUP BY ALL ORDER BY student_id, page_id
