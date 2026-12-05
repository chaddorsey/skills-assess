-- B4: Lab model vs Flood Explorer, all students with logs (AGGREGATE output: counts only, no ids).
-- Pairs: a2p5 (103720) -> a2p6 (103721); a3p2 (103723) -> a3p4 (103724). "Ran the Lab model" = any StartedModel; "ran the Flood Explorer" = any SimulationStarted.
-- Order is compared on the device clock (event_time) and, as a check, on the server clock (received_time).
, students AS (SELECT DISTINCT student_id FROM ev),
pairs AS (SELECT * FROM (VALUES ('a2p5->a2p6','103720-MwInteractive','103721-MwInteractive'),('a3p2->a3p4','103723-MwInteractive','103724-MwInteractive')) t(pair, lab_iid, fe_iid)),
per AS (
  SELECT s.student_id, p.pair,
    (SELECT count(*) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.lab_iid) AS lab_events,
    (SELECT min(event_time) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.lab_iid AND e.event='StartedModel') AS lab_t,
    (SELECT min(received_time) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.lab_iid AND e.event='StartedModel') AS lab_r,
    (SELECT count(*) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.fe_iid) AS fe_events,
    (SELECT min(event_time) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.fe_iid AND e.event='SimulationStarted') AS fe_t,
    (SELECT min(received_time) FROM ev e WHERE e.student_id=s.student_id AND e.iid=p.fe_iid AND e.event='SimulationStarted') AS fe_r
  FROM students s CROSS JOIN pairs p)
SELECT pair, count(*) AS students_with_logs,
  count(*) FILTER (WHERE lab_events=0) AS lab_no_event,
  count(*) FILTER (WHERE lab_events>0 AND lab_t IS NULL) AS lab_events_no_start,
  count(*) FILTER (WHERE lab_t IS NOT NULL) AS lab_ran,
  count(*) FILTER (WHERE fe_t IS NOT NULL) AS fe_ran,
  count(*) FILTER (WHERE lab_t IS NOT NULL AND fe_t IS NOT NULL) AS both_ran,
  count(*) FILTER (WHERE lab_t IS NOT NULL AND fe_t IS NOT NULL AND lab_t < fe_t) AS both_lab_first_device,
  count(*) FILTER (WHERE lab_t IS NOT NULL AND fe_t IS NOT NULL AND lab_t >= fe_t) AS both_fe_first_or_tie_device,
  count(*) FILTER (WHERE lab_r IS NOT NULL AND fe_r IS NOT NULL AND lab_r < fe_r) AS both_lab_first_server,
  count(*) FILTER (WHERE lab_t IS NOT NULL AND fe_t IS NULL) AS lab_ran_fe_not,
  count(*) FILTER (WHERE lab_t IS NULL AND fe_t IS NOT NULL) AS fe_ran_lab_not_started,
  count(*) FILTER (WHERE lab_events=0 AND fe_t IS NOT NULL) AS fe_ran_lab_no_event,
  count(*) FILTER (WHERE lab_t IS NULL AND fe_t IS NULL) AS neither_ran,
  count(*) FILTER (WHERE fe_events>0 AND fe_t IS NULL) AS fe_events_no_run
FROM per GROUP BY pair ORDER BY pair
