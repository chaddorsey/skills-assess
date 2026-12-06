-- B4: which parameter keys exist on Lab model events (key names only)
, lab AS (SELECT * FROM ev WHERE iid IN ('103720-MwInteractive','103723-MwInteractive') AND pj IS NOT NULL AND json_valid(pj) AND pj LIKE '{%')
SELECT iid, event, k AS param_key, count(*) AS events, count(DISTINCT student_id) AS students
FROM lab, unnest(json_keys(pj)) AS t(k)
GROUP BY ALL ORDER BY iid, event, k
