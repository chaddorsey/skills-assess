-- Per placement x event name: events and distinct students. Denominator for "students": 307 with logs.
SELECT p.page_id, p.kind, ev.event, count(*) AS events, count(DISTINCT student_id) AS students
FROM ev JOIN placements p USING (iid)
GROUP BY ALL ORDER BY p.page_id, events DESC
