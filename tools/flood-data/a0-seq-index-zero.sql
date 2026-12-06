-- Events with sequenceActivityIndex = 0 (denominator: all 805,717 cohort events) and how they are placed:
--  1. by interactive_id -> activity_position in flood-2517-interactives.csv (ref_id);
--  2. else by the session's most recent change_sequence_activity new_activity_index (event_time order within session);
--  3. else unplaced.
-- Also an agreement check of method 2 against method 1 on seq0 events that have both.
, iact AS (SELECT ref_id, activity_position FROM read_csv('/Users/chaddorsey/hazbot-data/flood/flood-2517-interactives.csv')),
withprev AS (
  SELECT ev.*, 
    last_value(CASE WHEN event = 'change_sequence_activity' THEN TRY_CAST(json_extract_string(pj, '$.new_activity_index') AS INTEGER) END IGNORE NULLS)
      OVER (PARTITION BY session ORDER BY event_time, event_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS prev_chg
  FROM ev),
z AS (
  SELECT w.*, i.activity_position AS by_iid FROM withprev w LEFT JOIN iact i ON i.ref_id = w.iid),
s0 AS (SELECT * FROM z WHERE seq_idx = 0)
SELECT 'events_seq0' AS measure, count(*) AS events, count(DISTINCT student_id) AS students FROM s0
UNION ALL SELECT 'seq0_placed_by_interactive_id', count(*), count(DISTINCT student_id) FROM s0 WHERE by_iid IS NOT NULL
UNION ALL SELECT 'seq0_placed_by_session_last_change', count(*), count(DISTINCT student_id) FROM s0 WHERE by_iid IS NULL AND prev_chg IS NOT NULL
UNION ALL SELECT 'seq0_unplaced', count(*), count(DISTINCT student_id) FROM s0 WHERE by_iid IS NULL AND prev_chg IS NULL
UNION ALL SELECT 'seq0_with_interactive_id_not_in_authoring_csv', count(*), count(DISTINCT student_id) FROM s0 WHERE iid IS NOT NULL AND by_iid IS NULL
UNION ALL SELECT 'agree_check_seq0_both_methods', count(*), count(DISTINCT student_id) FROM s0 WHERE by_iid IS NOT NULL AND prev_chg IS NOT NULL
UNION ALL SELECT 'agree_check_seq0_both_methods_equal', count(*), count(DISTINCT student_id) FROM s0 WHERE by_iid IS NOT NULL AND prev_chg = by_iid
UNION ALL SELECT 'agree_check_seq1to5_iid_vs_seqidx_total', count(*), count(DISTINCT student_id) FROM z WHERE seq_idx BETWEEN 1 AND 5 AND by_iid IS NOT NULL
UNION ALL SELECT 'agree_check_seq1to5_iid_vs_seqidx_equal', count(*), count(DISTINCT student_id) FROM z WHERE seq_idx BETWEEN 1 AND 5 AND by_iid = seq_idx
UNION ALL SELECT 'events_seq_other_than_0_to_5', count(*), count(DISTINCT student_id) FROM ev WHERE seq_idx IS NULL OR seq_idx NOT BETWEEN 0 AND 5
UNION ALL SELECT 'seq0_sim_started_events', count(*), count(DISTINCT student_id) FROM s0 WHERE event = 'SimulationStarted'
UNION ALL SELECT 'seq0_events_on_the_nine_placements', count(*), count(DISTINCT student_id) FROM s0 JOIN placements p USING (iid) WHERE p.kind = 'Flood Explorer'
