-- Per activity (from flood-2517-interactives.csv): question ids answered in the cohort, final answers, history versions,
-- and the authoring's question rows that no cohort student answered. Denominators: 39,353 final answers; 83,584 versions.
, iq AS (SELECT answer_question_id AS question_id, activity_position FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv') WHERE kind = 'question'),
fa AS (SELECT x.question_id, count(*) AS n FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint GROUP BY 1),
hv AS (SELECT x.question_id, count(*) AS n FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint GROUP BY 1)
SELECT coalesce(CAST(iq.activity_position AS VARCHAR), 'not in current authoring') AS activity,
  count(DISTINCT iq.question_id) AS authoring_question_rows,
  count(DISTINCT fa.question_id) AS answered_question_ids,
  count(DISTINCT iq.question_id) FILTER (WHERE fa.question_id IS NULL) AS authoring_rows_never_answered,
  coalesce(sum(fa.n), 0) AS final_answers, coalesce(sum(hv.n), 0) AS history_versions
FROM iq FULL JOIN fa USING (question_id) LEFT JOIN hv ON hv.question_id = coalesce(iq.question_id, fa.question_id)
GROUP BY ALL ORDER BY 1
