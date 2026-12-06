-- Per Flood Explorer placement: SimulationEnded events by reason (denominator = Ended events on the placement),
-- with SimulationStarted count on the placement for comparison (Ended is not 1:1 with Started).
, ends AS (
  SELECT p.page_id, coalesce(json_extract_string(pj, '$.reason'), '(none)') AS reason, count(*) AS n
  FROM ev JOIN placements p USING (iid) WHERE p.kind='Flood Explorer' AND event = 'SimulationEnded' GROUP BY 1, 2),
starts AS (
  SELECT p.page_id, count(*) AS starts FROM ev JOIN placements p USING (iid)
  WHERE p.kind='Flood Explorer' AND event = 'SimulationStarted' GROUP BY 1)
SELECT e.page_id, e.reason, e.n AS ended_events,
  sum(e.n) OVER (PARTITION BY e.page_id) AS ended_total,
  round(100.0 * e.n / sum(e.n) OVER (PARTITION BY e.page_id), 1) AS pct_of_ended,
  s.starts AS started_events,
  round(100.0 * e.n / s.starts, 1) AS pct_of_started
FROM ends e JOIN starts s USING (page_id) ORDER BY 1, 3 DESC
