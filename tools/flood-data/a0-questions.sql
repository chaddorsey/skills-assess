-- Per question_id (cohort final answers + history): type, activity/page (from flood-2517-interactives.csv),
-- students with a final answer, history versions per student (quartiles, max), and for open_response and
-- image_question the quartiles of LENGTH(answer_text) of the final answer (length only; text is never selected).
-- Quartile columns are blank where fewer than 5 students answered (disclosure rule).
-- 'in_authoring' = FALSE flags question ids not in the 2026-12-05 authoring snapshot.
-- 'submitted' is NULL for every cohort row (the column is empty), so share submitted cannot be computed;
-- students_submit_event counts students with a log 'focus out' on a submit button for the question's interactive.
, iq AS (
  SELECT answer_question_id AS question_id, activity_position, page_position, ref_id
  FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv') WHERE kind = 'question'),
fin AS (
  SELECT c.student_id, x.question_id, any_value(x.question_type) AS qtype, count(*) AS final_rows,
         max(length(x.answer_text)) AS final_len
  FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
  GROUP BY 1, 2),
hist AS (
  SELECT c.student_id, x.question_id, count(*) AS versions
  FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
  GROUP BY 1, 2),
sub AS (
  SELECT replace(iid, '-ManagedInteractive', '') AS qnum, count(DISTINCT student_id) AS students_submit_event
  FROM ev WHERE event = 'focus out' AND json_extract_string(pj, '$.target_type') = 'submit' AND iid LIKE '%-ManagedInteractive'
  GROUP BY 1),
q AS (
  SELECT f.question_id, any_value(f.qtype) AS question_type, count(DISTINCT f.student_id) AS students_final,
         count(DISTINCT h.student_id) AS students_with_history, sum(h.versions) AS history_versions,
         min(h.versions) AS v_min, quantile_cont(h.versions, 0.25) AS v_q1, quantile_cont(h.versions, 0.5) AS v_median,
         quantile_cont(h.versions, 0.75) AS v_q3, max(h.versions) AS v_max,
         count(*) FILTER (WHERE f.qtype IN ('open_response','image_question') AND coalesce(f.final_len,0) = 0) AS final_empty_text,
         quantile_cont(f.final_len, 0.25) FILTER (WHERE f.qtype IN ('open_response','image_question') AND f.final_len > 0) AS len_q1,
         quantile_cont(f.final_len, 0.5)  FILTER (WHERE f.qtype IN ('open_response','image_question') AND f.final_len > 0) AS len_median,
         quantile_cont(f.final_len, 0.75) FILTER (WHERE f.qtype IN ('open_response','image_question') AND f.final_len > 0) AS len_q3
  FROM fin f LEFT JOIN hist h USING (student_id, question_id) GROUP BY f.question_id)
SELECT q.question_id, q.question_type, (iq.question_id IS NOT NULL) AS in_authoring,
       iq.activity_position AS act, iq.page_position AS pg, q.students_final, q.students_with_history, q.history_versions,
       CASE WHEN q.students_final >= 5 THEN q.v_min END AS v_min, CASE WHEN q.students_final >= 5 THEN q.v_q1 END AS v_q1,
       CASE WHEN q.students_final >= 5 THEN q.v_median END AS v_median, CASE WHEN q.students_final >= 5 THEN q.v_q3 END AS v_q3,
       CASE WHEN q.students_final >= 5 THEN q.v_max END AS v_max, q.final_empty_text,
       CASE WHEN q.students_final >= 5 THEN q.len_q1 END AS len_q1, CASE WHEN q.students_final >= 5 THEN q.len_median END AS len_median,
       CASE WHEN q.students_final >= 5 THEN q.len_q3 END AS len_q3, sub.students_submit_event
FROM q LEFT JOIN iq USING (question_id) LEFT JOIN sub ON sub.qnum = replace(q.question_id, 'managed_interactive_', '')
ORDER BY iq.activity_position NULLS LAST, iq.page_position, q.question_id
