-- Per Flood Explorer placement: how many students used each feature (denominator: students with any event
-- on the placement), plus events. Tabs and layers by value.
, base AS (
  SELECT p.page_id, ev.student_id, ev.event, json_extract_string(pj, '$.value') AS value
  FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer'),
denom AS (SELECT page_id, count(DISTINCT student_id) AS students_on_placement FROM base GROUP BY 1),
feat AS (
  SELECT page_id, student_id,
    CASE WHEN event = 'SidePanelTabChanged' THEN 'tab:' || coalesce(value,'(none)')
         WHEN event = 'MapLayerChanged' THEN 'layer:' || coalesce(value,'(none)')
         WHEN event = 'TimeSliderChanged' THEN 'time_slider'
         WHEN event = 'LeveeAdded' THEN 'levee_added'
         WHEN event = 'LeveeRemoved' THEN 'levee_removed'
         WHEN event = 'AddRemoveLeveeModeEnabled' THEN 'levee_mode_enabled' END AS feature
  FROM base
  UNION ALL
  SELECT page_id, student_id, 'tab:any' FROM base WHERE event = 'SidePanelTabChanged'
  UNION ALL
  SELECT page_id, student_id, 'layer:any' FROM base WHERE event = 'MapLayerChanged')
SELECT f.page_id, f.feature, count(DISTINCT f.student_id) AS students, count(*) AS events,
  d.students_on_placement
FROM feat f JOIN denom d USING (page_id) WHERE f.feature IS NOT NULL
GROUP BY f.page_id, f.feature, d.students_on_placement ORDER BY 1, 2
