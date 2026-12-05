-- Per question_type x in-current-authoring: question ids, cohort final answers, history versions, and the
-- distribution over (student, question) of LENGTH(final answer_text) for open_response / image_question.
-- Denominators: 39,353 final answers; 83,584 versions.
, iq AS (SELECT DISTINCT answer_question_id AS question_id FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv') WHERE kind = 'question'),
fa AS (SELECT x.question_id, x.question_type, length(x.answer_text) AS len, x.remote_endpoint FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint),
hv AS (SELECT x.question_id, count(*) AS v FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint GROUP BY 1)
SELECT fa.question_type, (iq.question_id IS NOT NULL) AS in_authoring, count(DISTINCT fa.question_id) AS question_ids, count(*) AS final_answers,
  coalesce((SELECT sum(v) FROM hv WHERE hv.question_id IN (SELECT question_id FROM fa f2 WHERE f2.question_type = fa.question_type) AND ((hv.question_id IN (SELECT question_id FROM iq)) = (iq.question_id IS NOT NULL))), 0) AS history_versions,
  count(*) FILTER (WHERE fa.question_type IN ('open_response','image_question') AND coalesce(len,0) = 0) AS final_with_empty_text,
  quantile_cont(len, 0.25) FILTER (WHERE fa.question_type IN ('open_response','image_question') AND len > 0) AS len_q1,
  quantile_cont(len, 0.5)  FILTER (WHERE fa.question_type IN ('open_response','image_question') AND len > 0) AS len_median,
  quantile_cont(len, 0.75) FILTER (WHERE fa.question_type IN ('open_response','image_question') AND len > 0) AS len_q3
FROM fa LEFT JOIN iq USING (question_id) GROUP BY 1, 2 ORDER BY 1, 2
