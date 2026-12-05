-- One row per Flood Explorer placement: students with any event, students with >=1 start, median runs per starting
-- student, ByItself share of SimulationEnded events and of SimulationStarted events. Denominator: 307 students with logs.
, per AS (
  SELECT p.page_id, ev.student_id, count(*) FILTER (WHERE event = 'SimulationStarted') AS runs
  FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer' GROUP BY 1, 2),
a AS (SELECT page_id, count(*) AS students_any_event, count(*) FILTER (WHERE runs >= 1) AS students_with_start,
        quantile_cont(runs, 0.5) FILTER (WHERE runs >= 1) AS median_runs FROM per GROUP BY 1),
r AS (SELECT p.page_id,
        count(*) FILTER (WHERE event = 'SimulationStarted') AS started_events,
        count(*) FILTER (WHERE event = 'SimulationEnded') AS ended_events,
        count(*) FILTER (WHERE event = 'SimulationEnded' AND json_extract_string(pj, '$.reason') = 'ByItself') AS by_itself
      FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer' GROUP BY 1)
SELECT a.page_id, a.students_any_event, a.students_with_start,
  round(100.0 * a.students_with_start / a.students_any_event, 0) AS pct_any_who_started,
  a.median_runs, r.started_events, r.ended_events, r.by_itself AS ended_by_itself,
  round(100.0 * r.by_itself / r.ended_events, 1) AS pct_of_ended_by_itself,
  round(100.0 * r.by_itself / r.started_events, 1) AS pct_of_started_by_itself
FROM a JOIN r USING (page_id) ORDER BY 1
