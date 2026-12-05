-- Per Flood Explorer placement: distribution of SimulationStarted settings, as counts of SimulationStarted events.
-- "(empty)" = the event carried no parameters. Levee count = length of the levees list.
, st AS (
  SELECT p.page_id, pj FROM ev JOIN placements p USING (iid) WHERE p.kind='Flood Explorer' AND event = 'SimulationStarted'),
long AS (
  SELECT page_id, 'rainIntensity' AS setting, coalesce(json_extract_string(pj,'$.rainIntensity'),'(empty)') AS value FROM st
  UNION ALL SELECT page_id, 'stormDuration', coalesce(json_extract_string(pj,'$.stormDuration'),'(empty)') FROM st
  UNION ALL SELECT page_id, 'startingWaterLevel', coalesce(json_extract_string(pj,'$.startingWaterLevel'),'(empty)') FROM st
  UNION ALL SELECT page_id, 'presetName', coalesce(json_extract_string(pj,'$.presetName'),'(empty)') FROM st
  UNION ALL SELECT page_id, 'activeTimePeriod', coalesce(json_extract_string(pj,'$.activeTimePeriod'),'(empty)') FROM st
  UNION ALL SELECT page_id, 'levees_placed', coalesce(CAST(json_array_length(json_extract(pj,'$.levees')) AS VARCHAR),'(empty)') FROM st)
, agg AS (SELECT page_id, setting, value, count(*) AS starts FROM long GROUP BY 1, 2, 3)
SELECT page_id, setting, value, starts,
  round(100.0 * starts / sum(starts) OVER (PARTITION BY page_id, setting), 1) AS pct
FROM agg ORDER BY page_id, setting, starts DESC
