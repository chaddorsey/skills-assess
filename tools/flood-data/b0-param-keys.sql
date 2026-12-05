-- B0: every event name seen on the nine Flood Explorer placements, with its parameter KEY sets (key names only,
-- never values; never answer_text). Aggregate. Denominator: events on the nine placements.
SELECT e.event, coalesce(array_to_string(list_sort(json_keys(e.pj)), ','), '(null)') AS param_keys,
       count(*) AS events, count(DISTINCT e.student_id) AS students
FROM ev e JOIN placements p USING (iid)
WHERE p.kind = 'Flood Explorer'
GROUP BY ALL ORDER BY event, events DESC
