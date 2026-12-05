-- Duplicate events (same student, session, event name, client millisecond timestamp, parameter hash; distinct ids):
-- groups and surplus rows per event name, top 15 by surplus. Denominator: 805,717 events.
, d AS (
  SELECT event, count(*) AS c FROM ev GROUP BY student_id, session, event, ts_ms, md5(coalesce(pj::VARCHAR, '')) HAVING count(*) > 1)
SELECT event, count(*) AS dup_groups, sum(c - 1) AS surplus_events,
  (SELECT count(*) FROM ev e2 WHERE e2.event = d.event) AS events_of_this_name
FROM d GROUP BY event ORDER BY surplus_events DESC LIMIT 15
