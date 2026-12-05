-- A0 headline counts (ORIENTATION section 3). Denominator: cohort of 308 students.
SELECT 'cohort_log_events' AS measure, count(*) AS n FROM l.log_events e JOIN cohort_users c USING (user_id)
UNION ALL SELECT 'students_with_logs', count(DISTINCT c.student_id) FROM l.log_events e JOIN cohort_users c USING (user_id)
UNION ALL SELECT 'cohort_students', count(*) FROM sel
UNION ALL SELECT 'learner_runs', count(*) FROM cohort_endpoints
UNION ALL SELECT 'final_answers', count(*) FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
UNION ALL SELECT 'students_with_final_answers', count(DISTINCT c.student_id) FROM a.answers x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
UNION ALL SELECT 'history_versions', count(*) FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
UNION ALL SELECT 'students_with_history', count(DISTINCT c.student_id) FROM a.history x JOIN cohort_endpoints c ON x.remote_endpoint = c.run_remote_endpoint
UNION ALL SELECT 'events_double_counted_if_per_enrollment', (SELECT count(*) FROM l.log_events e JOIN (SELECT DISTINCT user_id, student_id, class_id FROM a.student_id_mapping JOIN sel USING (student_id)) d USING (user_id)) - (SELECT count(*) FROM l.log_events e JOIN cohort_users c USING (user_id))
