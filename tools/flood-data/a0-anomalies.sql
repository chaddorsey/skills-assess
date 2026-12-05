-- Shape checks, all aggregates. Denominators: 805,717 events / 307 students with logs; 39,353 final answers; 83,584 versions.
-- Duplicates = same student, session, event name, client millisecond timestamp and parameter hash (distinct event ids).
, startrows AS (
  SELECT p.page_id, strftime(date_trunc('month', event_time), '%Y-%m') AS ym, (pj::VARCHAR = '{}' OR pj IS NULL) AS empty_params
  FROM ev JOIN placements p USING (iid) WHERE event = 'SimulationStarted'),
dups AS (
  SELECT student_id, session, event, ts_ms, md5(coalesce(pj::VARCHAR, '')) AS h, count(*) AS c
  FROM ev GROUP BY ALL HAVING count(*) > 1),
skew AS (
  SELECT epoch(received_time - event_time) AS d, student_id FROM ev),
fa AS (SELECT c.student_id, x.question_id, x.remote_endpoint FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint),
hi AS (SELECT c.student_id, x.question_id, x.remote_endpoint FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint)
SELECT 'start_events_total' AS measure, count(*) AS n, count(*) FILTER (WHERE empty_params) AS n2, 'n2 = with empty parameters' AS note FROM startrows
UNION ALL SELECT 'start_events_empty_params_first_month', min(ym) FILTER (WHERE empty_params)::VARCHAR, NULL, 'earliest month with an empty-parameter start' FROM startrows
UNION ALL SELECT 'start_events_empty_params_last_month', max(ym) FILTER (WHERE empty_params)::VARCHAR, NULL, 'latest month with an empty-parameter start' FROM startrows
UNION ALL SELECT 'empty_start_students', count(DISTINCT student_id), NULL, 'students with at least one empty-parameter start' FROM ev JOIN placements p USING (iid) WHERE event = 'SimulationStarted' AND (pj::VARCHAR = '{}' OR pj IS NULL)
UNION ALL SELECT 'empty_params_all_events', count(*), count(DISTINCT student_id), 'events whose parameters are {} or null (all event types)' FROM ev WHERE pj IS NULL OR pj::VARCHAR IN ('{}', 'null', '')
UNION ALL SELECT 'duplicate_groups_same_student_session_event_ms_timestamp_params', count(*), sum(c - 1), 'n2 = surplus rows in those groups' FROM dups
UNION ALL SELECT 'duplicate_groups_excluding_mouse_enter_leave', count(*) FILTER (WHERE event NOT LIKE 'SimulationMouse%'), sum(c - 1) FILTER (WHERE event NOT LIKE 'SimulationMouse%'), 'same, mouse enter/leave excluded' FROM dups
UNION ALL SELECT 'event_ids_distinct_vs_rows', count(DISTINCT event_id), count(*), 'distinct ids vs rows' FROM ev
UNION ALL SELECT 'received_minus_event_negative_over_60s', count(*), count(DISTINCT student_id), 'client clock ahead of server by >60 s' FROM skew WHERE d < -60
UNION ALL SELECT 'received_minus_event_over_1_hour', count(*), count(DISTINCT student_id), 'event reached server >1 h after its client time' FROM skew WHERE d > 3600
UNION ALL SELECT 'received_minus_event_over_1_day', count(*), count(DISTINCT student_id), 'event reached server >1 day after its client time' FROM skew WHERE d > 86400
UNION ALL SELECT 'received_minus_event_abs_le_5s', count(*), count(DISTINCT student_id), 'clock agrees within 5 s' FROM skew WHERE abs(d) <= 5
UNION ALL SELECT 'events_null_event_time', count(*), count(DISTINCT student_id), 'event_time is null' FROM ev WHERE event_time IS NULL
UNION ALL SELECT 'events_no_session', count(*), count(DISTINCT student_id), 'session null' FROM ev WHERE session IS NULL
UNION ALL SELECT 'events_no_interactive_id', count(*), count(DISTINCT student_id), 'extras has no interactive_id' FROM ev WHERE iid IS NULL
UNION ALL SELECT 'events_interactive_id_not_in_authoring', count(*), count(DISTINCT student_id), 'interactive_id not in interactives csv' FROM ev WHERE iid IS NOT NULL AND iid NOT IN (SELECT ref_id FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv'))
UNION ALL SELECT 'distinct_interactive_ids_not_in_authoring', count(DISTINCT iid), NULL, 'distinct interactive_id values not in csv' FROM ev WHERE iid IS NOT NULL AND iid NOT IN (SELECT ref_id FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv'))
UNION ALL SELECT 'students_no_simulation_start_anywhere', count(*), NULL, 'of 307 with logs' FROM (SELECT student_id FROM ev GROUP BY 1 HAVING count(*) FILTER (WHERE event = 'SimulationStarted') = 0)
UNION ALL SELECT 'final_answers_without_history_for_same_run_question', count(*), count(DISTINCT student_id), 'final answer rows with no history row (same run, question)' FROM fa WHERE NOT EXISTS (SELECT 1 FROM hi WHERE hi.remote_endpoint = fa.remote_endpoint AND hi.question_id = fa.question_id)
UNION ALL SELECT 'history_run_questions_without_final_answer', count(*), count(DISTINCT student_id), 'distinct (run, question) in history with no final answer' FROM (SELECT DISTINCT student_id, question_id, remote_endpoint FROM hi) h WHERE NOT EXISTS (SELECT 1 FROM fa WHERE fa.remote_endpoint = h.remote_endpoint AND fa.question_id = h.question_id)
UNION ALL SELECT 'two_learner_run_students', count(*), NULL, 'students with 2 learner runs' FROM (SELECT student_id FROM cohort_endpoints GROUP BY 1 HAVING count(*) > 1)
UNION ALL SELECT 'answers_total_rows_vs_distinct_run_question', count(*), count(DISTINCT (remote_endpoint, question_id)), 'duplicates in final answers' FROM fa
UNION ALL SELECT 'ended_events_per_start_ratio_x100', round(100.0 * count(*) FILTER (WHERE event = 'SimulationEnded') / count(*) FILTER (WHERE event = 'SimulationStarted'))::BIGINT, NULL, 'Ended per 100 Started (all placements)' FROM ev
