-- Event-level view of the cohort logs (student-level: use only inside queries that aggregate).
-- Extracts ONLY non-text keys. Never selects parameters_json whole, never answer_text.
, placements AS (
  SELECT * FROM (VALUES
    ('103717-MwInteractive','a1p7','Flood Explorer',1,7),
    ('103719-MwInteractive','a2p1','Flood Explorer',2,1),
    ('103721-MwInteractive','a2p6','Flood Explorer',2,6),
    ('103724-MwInteractive','a3p4','Flood Explorer',3,4),
    ('103725-MwInteractive','a4p5','Flood Explorer',4,5),
    ('103726-MwInteractive','a4p7','Flood Explorer',4,7),
    ('103727-MwInteractive','a5p2','Flood Explorer',5,2),
    ('103728-MwInteractive','a5p4','Flood Explorer',5,4),
    ('103729-MwInteractive','a5p5','Flood Explorer',5,5),
    ('103720-MwInteractive','a2p5','Lab water model',2,5),
    ('103723-MwInteractive','a3p2','Lab water model',3,2),
    ('103716-MwInteractive','a1p2','video',1,2)
  ) AS t(iid, page_id, kind, act, pg)),
ev AS (
  SELECT c.student_id, e.id AS event_id, e.session, e.event, e.event_time, e.received_time, e.timestamp AS ts_ms,
         json_extract_string(e.extras_json, '$.interactive_id') AS iid,
         TRY_CAST(json_extract_string(e.extras_json, '$.sequenceActivityIndex') AS INTEGER) AS seq_idx,
         TRY_CAST(json_extract_string(e.extras_json, '$.activityPage') AS INTEGER) AS act_page,
         e.parameters_json AS pj
  FROM l.log_events e JOIN cohort_users c USING (user_id))
