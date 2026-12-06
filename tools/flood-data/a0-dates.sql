-- Date range of cohort log events (event_time, client clock), and events/students before 2026-05-01.
-- Denominator: 805,717 events, 307 students with logs. Second block: by year-month.
SELECT 'min_event_time' AS measure, CAST(min(event_time) AS VARCHAR) AS value FROM ev
UNION ALL SELECT 'max_event_time', CAST(max(event_time) AS VARCHAR) FROM ev
UNION ALL SELECT 'min_received_time', CAST(min(received_time) AS VARCHAR) FROM ev
UNION ALL SELECT 'max_received_time', CAST(max(received_time) AS VARCHAR) FROM ev
UNION ALL SELECT 'events_before_2026_05_01', CAST(count(*) AS VARCHAR) FROM ev WHERE event_time < TIMESTAMP '2026-05-01'
UNION ALL SELECT 'students_with_event_before_2026_05_01', CAST(count(DISTINCT student_id) AS VARCHAR) FROM ev WHERE event_time < TIMESTAMP '2026-05-01'
UNION ALL SELECT 'events_before_2026_05_01_by_received_time', CAST(count(*) AS VARCHAR) FROM ev WHERE received_time < TIMESTAMP '2026-05-01'
UNION ALL SELECT 'students_before_2026_05_01_by_received_time', CAST(count(DISTINCT student_id) AS VARCHAR) FROM ev WHERE received_time < TIMESTAMP '2026-05-01'
UNION ALL SELECT 'events_before_2026', CAST(count(*) AS VARCHAR) FROM ev WHERE event_time < TIMESTAMP '2026-01-01'
UNION ALL SELECT 'students_with_all_events_before_2026_05_01', CASE WHEN count(*) < 5 THEN 'fewer than 5' ELSE CAST(count(*) AS VARCHAR) END FROM (SELECT student_id FROM ev GROUP BY 1 HAVING max(event_time) < TIMESTAMP '2026-05-01')
UNION ALL SELECT 'month_' || strftime(date_trunc('month', event_time), '%Y-%m'), CASE WHEN count(*) < 5 THEN 'fewer than 5' ELSE CAST(count(*) AS VARCHAR) END || ' events / ' || CASE WHEN count(DISTINCT student_id) < 5 THEN 'fewer than 5' ELSE CAST(count(DISTINCT student_id) AS VARCHAR) END || ' students' FROM ev GROUP BY date_trunc('month', event_time)
ORDER BY 1
