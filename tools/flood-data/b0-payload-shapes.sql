-- B0: payload SHAPES of the simulation events on the nine placements, to compare with what our adapter records
-- (fixtures/flooding-model/*.jsonl). Key names and enumerated control values only (no text field exists on
-- these events; answer_text is never selected). Aggregate. Denominator: events of that name on the placements.
, s AS (SELECT e.event, e.pj, e.event_time, e.student_id FROM ev e JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer')
SELECT 'outcome_keys' AS what, event, array_to_string(list_sort(json_keys(pj, '$.outcome')), ',') AS shape, count(*) AS events
FROM s WHERE event IN ('SimulationEnded', 'SimulationStopped') AND json_exists(pj, '$.outcome') GROUP BY ALL
UNION ALL SELECT 'levee_item_keys', event, array_to_string(list_sort(json_keys(pj, '$.levees[0]')), ','), count(*)
FROM s WHERE event = 'SimulationStarted' AND json_array_length(pj, '$.levees') > 0 GROUP BY ALL
UNION ALL SELECT 'value', event, json_extract_string(pj, '$.value'), count(*)
FROM s WHERE event IN ('RainIntensityUpdated', 'StormDurationUpdated', 'StartingWaterLevelUpdated', 'SidePanelTabChanged', 'MapLayerChanged') GROUP BY ALL
UNION ALL SELECT 'simulationLength', event, json_extract_string(pj, '$.simulationLength'), count(*)
FROM s WHERE event = 'SimulationStarted' GROUP BY ALL
UNION ALL SELECT 'stormDuration_type', event, json_type(pj, '$.stormDuration'), count(*)
FROM s WHERE event = 'SimulationStarted' GROUP BY ALL
UNION ALL SELECT 'day_type', event, json_type(pj, '$.day'), count(*)
FROM s WHERE event = 'TimeSliderChanged' GROUP BY ALL
UNION ALL SELECT 'xy_type', event, json_type(pj, '$.x') || '/' || json_type(pj, '$.y'), count(*)
FROM s WHERE event IN ('LeveeAdded', 'LeveeRemoved') GROUP BY ALL
UNION ALL SELECT 'ended_reason_x_outcome_timeInDays_is_null', event, json_extract_string(pj, '$.reason') || ':' || (json_extract(pj, '$.outcome.timeInDays') IS NULL)::VARCHAR, count(*)
FROM s WHERE event = 'SimulationEnded' GROUP BY ALL
UNION ALL SELECT 'params_raw_is_null_or_empty', event, (pj IS NULL)::VARCHAR || '/' || coalesce((pj::VARCHAR = '{}')::VARCHAR, 'null'), count(*)
FROM s WHERE event IN ('SimulationRestarted', 'SimulationReloaded', 'TopBarReloadButtonClicked', 'AddRemoveLeveeModeEnabled', 'SimulationStarted', 'SimulationStopped') GROUP BY ALL
ORDER BY what, event, events DESC
