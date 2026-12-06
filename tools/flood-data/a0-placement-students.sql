-- Per Flood Explorer placement: students with any event, students with >=1 SimulationStarted,
-- and runs per student (run = one SimulationStarted event) among students with >=1 start.
-- Denominator for students: 307 cohort students with logs.
, per AS (
  SELECT p.page_id, ev.student_id,
         count(*) AS events,
         count(*) FILTER (WHERE event = 'SimulationStarted') AS runs,
         count(*) FILTER (WHERE event = 'SimulationStarted' AND pj::VARCHAR <> '{}' ) AS runs_with_params
  FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer'
  GROUP BY 1, 2)
SELECT page_id,
  count(*) AS students_any_event,
  count(*) FILTER (WHERE runs >= 1) AS students_with_start,
  min(runs) FILTER (WHERE runs >= 1) AS runs_min,
  quantile_cont(runs, 0.25) FILTER (WHERE runs >= 1) AS runs_q1,
  quantile_cont(runs, 0.5) FILTER (WHERE runs >= 1) AS runs_median,
  quantile_cont(runs, 0.75) FILTER (WHERE runs >= 1) AS runs_q3,
  max(runs) AS runs_max,
  round(avg(runs) FILTER (WHERE runs >= 1), 2) AS runs_mean,
  sum(runs) AS total_starts,
  sum(runs_with_params) AS total_starts_with_params
FROM per GROUP BY 1 ORDER BY 1
