-- seq=0 events with no interactive_id (unplaced by method 1): top event names. Denominator: see a0-seq-index-zero.sql.
SELECT event, count(*) AS events, count(DISTINCT student_id) AS students FROM ev
WHERE seq_idx = 0 AND iid IS NULL GROUP BY event ORDER BY events DESC LIMIT 12
