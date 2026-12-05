-- Per placement: per-student time from first to last event on the placement (event_time, client clock),
-- among students with >=1 event on it; and "active minutes" = sum of gaps between consecutive events
-- that are <= 5 minutes (a stated rule, not a measurement of attention). Mouse enter/leave included.
, ordered AS (
  SELECT p.page_id, ev.student_id, ev.event_time,
         lag(ev.event_time) OVER (PARTITION BY p.page_id, ev.student_id ORDER BY ev.event_time, ev.event_id) AS prev
  FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer'),
per AS (
  SELECT page_id, student_id,
    epoch(max(event_time) - min(event_time)) / 60.0 AS span_min,
    sum(CASE WHEN prev IS NOT NULL AND epoch(event_time - prev) BETWEEN 0 AND 300 THEN epoch(event_time - prev) ELSE 0 END) / 60.0 AS active_min
  FROM ordered GROUP BY 1, 2)
SELECT page_id, count(*) AS students,
  round(quantile_cont(span_min, 0.25), 1) AS span_q1_min, round(quantile_cont(span_min, 0.5), 1) AS span_median_min,
  round(quantile_cont(span_min, 0.75), 1) AS span_q3_min,
  round(quantile_cont(active_min, 0.25), 1) AS active_q1_min, round(quantile_cont(active_min, 0.5), 1) AS active_median_min,
  round(quantile_cont(active_min, 0.75), 1) AS active_q3_min,
  count(*) FILTER (WHERE span_min > 1440) AS students_span_over_1_day
FROM per GROUP BY 1 ORDER BY 1
