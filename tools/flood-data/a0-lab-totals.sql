-- Students and events per Lab water model placement (any event). Denominator: 307 students with logs.
SELECT p.page_id, p.kind, count(*) AS events, count(DISTINCT student_id) AS students
FROM ev JOIN placements p USING (iid) WHERE p.kind = 'Lab water model' GROUP BY ALL ORDER BY 1
