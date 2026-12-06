-- B0 (plan 015): STUDENT-LEVEL extraction of answer SAVES for the converter's sidecar files. Never print its output.
-- One row per saved version in `history` (both learner runs of a two-class student), with ONLY: question id, type,
-- save time (created_at, ISO, UTC), version, and the LENGTH of answer_text. No text, no `answer`, no
-- `interactive_state_raw`, no teacher column. Activity and page from flood-2517-interactives.csv (null for the
-- question ids outside the current authoring).
, iq AS (SELECT answer_question_id, any_value(activity_position) AS act, any_value(page_position) AS pg
         FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv')
         WHERE answer_question_id IS NOT NULL GROUP BY 1)
SELECT c.student_id, x.question_id, x.question_type, x.created_at, x.version,
       coalesce(length(x.answer_text), 0) AS text_length, q.act, q.pg
FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
LEFT JOIN iq q ON q.answer_question_id = x.question_id
ORDER BY c.student_id, x.created_at, x.question_id, x.version
