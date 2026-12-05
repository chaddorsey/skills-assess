-- B0 (plan 015), the orchestrator's addition after unit A1: which setting values, tabs and map layers students
-- actually had on each placement (Concord's URLs, not ours). Distinct values with event and student counts. Control
-- words only (no text field exists on these events). Aggregate. Denominator: events of that name on the placement.
, s AS (SELECT p.page_id, e.event, e.pj, e.student_id FROM ev e JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer')
SELECT page_id, 'start:' || k AS what, v AS value, count(*) AS events, count(DISTINCT student_id) AS students FROM (
  SELECT page_id, student_id, 'rainIntensity' AS k, json_extract_string(pj, '$.rainIntensity') AS v FROM s WHERE event = 'SimulationStarted'
  UNION ALL SELECT page_id, student_id, 'stormDuration', json_extract_string(pj, '$.stormDuration') FROM s WHERE event = 'SimulationStarted'
  UNION ALL SELECT page_id, student_id, 'startingWaterLevel', json_extract_string(pj, '$.startingWaterLevel') FROM s WHERE event = 'SimulationStarted'
  UNION ALL SELECT page_id, student_id, 'activeTimePeriod', json_extract_string(pj, '$.activeTimePeriod') FROM s WHERE event = 'SimulationStarted')
GROUP BY ALL
UNION ALL
SELECT page_id, event, json_extract_string(pj, '$.value'), count(*), count(DISTINCT student_id) FROM s
WHERE event IN ('RainIntensityUpdated', 'StormDurationUpdated', 'StartingWaterLevelUpdated', 'SidePanelTabChanged', 'MapLayerChanged')
GROUP BY ALL
UNION ALL
SELECT page_id, event, NULL, count(*), count(DISTINCT student_id) FROM s
WHERE event IN ('PlacesLayerShow', 'PlacesLayerHidden', 'POILayerShown', 'POILayerHidden', 'AddRemoveLeveeModeEnabled', 'FullscreenEnabled')
GROUP BY ALL
ORDER BY page_id, what, value
