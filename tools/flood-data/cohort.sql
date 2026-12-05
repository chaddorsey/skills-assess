-- Cohort CTE from /Users/chaddorsey/hazbot-data/flood/ORIENTATION.md section 5, verbatim.
-- run.sh puts this in front of a query file. A query file continues the WITH list
-- (start it with ", name AS (...)") or starts directly with SELECT.
--   cohort_users     one row per student: use for LOGS (join USING (user_id))
--   cohort_endpoints one row per learner run (312): use for ANSWERS / HISTORY
--                    (join ON remote_endpoint = run_remote_endpoint)
WITH sel AS (
  SELECT unnest(student_ids) AS student_id
  FROM read_json('/Users/chaddorsey/hazbot-data/flood/flood-2517-completers-selection.json')),
cohort_users AS (
  SELECT m.user_id, any_value(m.student_id) AS student_id
  FROM a.student_id_mapping m JOIN sel USING (student_id)
  GROUP BY m.user_id),
cohort_endpoints AS (
  SELECT DISTINCT m.run_remote_endpoint, m.student_id, m.class_id
  FROM a.student_id_mapping m JOIN sel USING (student_id))
