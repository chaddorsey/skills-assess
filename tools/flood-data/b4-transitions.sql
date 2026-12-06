-- B4: event-to-next-event transitions on the Lab model placements (aggregate); first-event distribution
, lab AS (SELECT student_id, iid, event, event_time, event_id,
    row_number() OVER (PARTITION BY student_id, iid ORDER BY event_time, event_id) AS rn
  FROM ev WHERE iid IN ('103720-MwInteractive','103723-MwInteractive')),
pairs AS (SELECT a.iid, a.event AS e1, b.event AS e2, a.student_id FROM lab a JOIN lab b ON a.student_id=b.student_id AND a.iid=b.iid AND b.rn=a.rn+1),
firsts AS (SELECT iid, '(first)' AS e1, event AS e2, student_id FROM lab WHERE rn=1)
SELECT iid, e1, e2, count(*) AS n, count(DISTINCT student_id) AS students FROM (SELECT * FROM pairs UNION ALL SELECT * FROM firsts) GROUP BY ALL HAVING count(*)>=20 ORDER BY iid, e1, n DESC
