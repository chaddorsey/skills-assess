-- Per Flood Explorer placement: event count by simulation event type (events), and the same as distinct students
-- in a second block (block = 'events' | 'students'). Denominators: students with any event on the placement
-- are in a0-placement-students.sql.
, base AS (SELECT p.page_id, ev.event, ev.student_id FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer'),
ty AS (SELECT * FROM (VALUES ('SimulationStarted'),('SimulationEnded'),('SimulationStopped'),('SimulationRestarted'),('SimulationReloaded'),
  ('TopBarReloadButtonClicked'),('RainIntensityUpdated'),('StormDurationUpdated'),('StartingWaterLevelUpdated'),('TimeSliderChanged'),
  ('SidePanelTabChanged'),('MapLayerChanged'),('LeveeAdded'),('LeveeRemoved'),('AddRemoveLeveeModeEnabled'),('AddRemoveLeveeModeDisabled'),
  ('SimulationClicked'),('SimulationMouseEnter'),('SimulationMouseLeave'),('ZoomInClicked'),('ZoomOutClicked'),('CameraResetClicked')) t(event))
SELECT 'events' AS block, ty.event, 
  count(*) FILTER (WHERE page_id='a1p7') AS a1p7, count(*) FILTER (WHERE page_id='a2p1') AS a2p1, count(*) FILTER (WHERE page_id='a2p6') AS a2p6,
  count(*) FILTER (WHERE page_id='a3p4') AS a3p4, count(*) FILTER (WHERE page_id='a4p5') AS a4p5, count(*) FILTER (WHERE page_id='a4p7') AS a4p7,
  count(*) FILTER (WHERE page_id='a5p2') AS a5p2, count(*) FILTER (WHERE page_id='a5p4') AS a5p4, count(*) FILTER (WHERE page_id='a5p5') AS a5p5, count(*) AS all_placements
FROM ty LEFT JOIN base USING (event) GROUP BY ty.event
UNION ALL
SELECT 'students', ty.event,
  count(DISTINCT student_id) FILTER (WHERE page_id='a1p7'), count(DISTINCT student_id) FILTER (WHERE page_id='a2p1'), count(DISTINCT student_id) FILTER (WHERE page_id='a2p6'),
  count(DISTINCT student_id) FILTER (WHERE page_id='a3p4'), count(DISTINCT student_id) FILTER (WHERE page_id='a4p5'), count(DISTINCT student_id) FILTER (WHERE page_id='a4p7'),
  count(DISTINCT student_id) FILTER (WHERE page_id='a5p2'), count(DISTINCT student_id) FILTER (WHERE page_id='a5p4'), count(DISTINCT student_id) FILTER (WHERE page_id='a5p5'), count(DISTINCT student_id)
FROM ty LEFT JOIN base USING (event) GROUP BY ty.event
ORDER BY 1, 2
