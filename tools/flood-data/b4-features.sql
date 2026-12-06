-- B4: per-student x Lab-model-placement interaction features (STUDENT-LEVEL: write only under analysis/b4-out/).
-- Usage: tools/flood-data/run.sh tools/flood-data/b4-features.sql /Users/chaddorsey/hazbot-data/flood/analysis/b4-out/lab-features.csv
-- Reads only non-text keys of Lab model events (id, property, label, selected, template, rainProbability, startVal, endVal).
-- Lab model: a2p5 = 103720 (water-table.json: rain slider, Starting Water Level pulldown, Follow water droplet button);
--            a3p2 = 103723 (water-permeability.json: rain slider, Follow water droplet button).
, anyev AS (
  SELECT student_id, iid, count(*) AS n_events_any, count(DISTINCT session) AS n_sessions_any
  FROM ev WHERE iid IN ('103720-MwInteractive','103723-MwInteractive') GROUP BY ALL),
nav AS (SELECT student_id, event_time, event_id FROM ev WHERE event IN ('change_activity_page','change_sequence_activity','show_sequence_intro_page')),
lab0 AS (
  SELECT student_id, iid, event, event_time, event_id, session,
    json_extract_string(pj,'$.template') AS tmpl,
    TRY_CAST(json_extract_string(pj,'$.rainProbability') AS DOUBLE) AS rainp,
    json_extract_string(pj,'$.property') AS prop,
    json_extract_string(pj,'$.selected') AS sel,
    json_extract_string(pj,'$.label') AS lbl,
    TRY_CAST(json_extract_string(pj,'$.endVal') AS DOUBLE) AS endv
  FROM ev
  WHERE iid IN ('103720-MwInteractive','103723-MwInteractive')
    AND event IN ('StartedModel','StoppedModel','ReloadedModel','ReloadedInteractive','SliderChanged','PulldownChanged','ButtonClicked')
    AND pj IS NOT NULL AND json_valid(pj) AND pj LIKE '{%'),
lab1 AS (
  SELECT l.*, row_number() OVER (PARTITION BY student_id, iid ORDER BY event_time, event_id) AS rn,
    (SELECT count(*) FROM nav n WHERE n.student_id=l.student_id AND n.event_time < l.event_time) AS navs_before
  FROM lab0 l),
lab2a AS (
  SELECT *, (rn=1 OR navs_before <> lag(navs_before) OVER w OR session <> lag(session) OVER w) AS new_visit
  FROM lab1 WINDOW w AS (PARTITION BY student_id, iid ORDER BY rn)),
lab2 AS (
  SELECT *, sum(CASE WHEN new_visit THEN 1 ELSE 0 END) OVER (PARTITION BY student_id, iid ORDER BY rn) AS visit FROM lab2a),
lab3a AS (
  SELECT *, (event IN ('ReloadedModel','ReloadedInteractive') OR new_visit) AS new_seg FROM lab2),
lab3 AS (
  SELECT *, sum(CASE WHEN new_seg THEN 1 ELSE 0 END) OVER (PARTITION BY student_id, iid ORDER BY rn) AS seg,
    last_value(CASE WHEN event IN ('StartedModel','StoppedModel','ReloadedModel','ReloadedInteractive') THEN event END IGNORE NULLS)
      OVER (PARTITION BY student_id, iid, visit ORDER BY rn ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS prev_ctl
  FROM lab3a),
lab4 AS (
  SELECT *, (event='SliderChanged' AND prev_ctl='StartedModel') AS slider_while_running,
    (event='ReloadedModel' AND EXISTS (SELECT 1 FROM lab3 p WHERE p.student_id=lab3.student_id AND p.iid=lab3.iid AND p.event='PulldownChanged' AND abs(epoch(p.event_time)-epoch(lab3.event_time))<=1)) AS reload_by_pulldown
  FROM lab3),
first_start AS (SELECT student_id, iid, min(rn) AS fs_rn FROM lab4 WHERE event='StartedModel' GROUP BY ALL),
-- one row per run = segment with at least one StartedModel; setting = payload of its first StartedModel
runs AS (
  SELECT student_id, iid, seg, arg_min(tmpl, rn) AS tmpl, arg_min(rainp, rn) AS rainp
  FROM lab4 WHERE event='StartedModel' GROUP BY ALL),
pairs AS (
  SELECT a.student_id, a.iid,
    (a.tmpl IS NOT NULL AND b.tmpl IS NOT NULL AND a.tmpl <> b.tmpl) AS dt,
    (a.rainp IS NOT NULL AND b.rainp IS NOT NULL AND abs(a.rainp-b.rainp) >= 0.2) AS dr
  FROM runs a JOIN runs b ON a.student_id=b.student_id AND a.iid=b.iid AND a.seg < b.seg),
pair_agg AS (SELECT student_id, iid, count(*) AS n_run_pairs, sum(CASE WHEN dt AND NOT dr THEN 1 WHEN dr AND NOT dt THEN 1 ELSE 0 END) AS n_onefactor_pairs,
  sum(CASE WHEN dt AND NOT dr THEN 1 ELSE 0 END) AS n_onefactor_pairs_water, sum(CASE WHEN dr AND NOT dt THEN 1 ELSE 0 END) AS n_onefactor_pairs_rain FROM pairs GROUP BY ALL),
-- closed running time: a Start followed (same visit) by the next Stop/Reload
ctl AS (SELECT student_id, iid, visit, event, event_time,
    lead(event) OVER (PARTITION BY student_id, iid, visit ORDER BY rn) AS nxt, lead(event_time) OVER (PARTITION BY student_id, iid, visit ORDER BY rn) AS nxt_time
  FROM lab4 WHERE event IN ('StartedModel','StoppedModel','ReloadedModel','ReloadedInteractive')),
ctl_agg AS (SELECT student_id, iid, count(*) AS n_closed_runs_ctl, sum(epoch(nxt_time)-epoch(event_time)) AS running_s
  FROM ctl WHERE event='StartedModel' AND nxt IN ('StoppedModel','ReloadedModel','ReloadedInteractive') GROUP BY ALL),
visits AS (SELECT student_id, iid, visit, min(event_time) AS t0, max(event_time) AS t1 FROM lab4 GROUP BY ALL),
visit_agg AS (SELECT student_id, iid, count(*) AS n_visits, sum(epoch(t1)-epoch(t0)) AS wall_s, min(t0) AS first_lab_time FROM visits GROUP BY ALL),
-- rain values the model ran under: at each Start, plus the end value of a slider move made while a run was open
rain_run AS (SELECT student_id, iid, min(v) AS rain_run_min, max(v) AS rain_run_max, count(DISTINCT round(v,1)) AS rain_run_distinct FROM (
    SELECT student_id, iid, rainp AS v FROM lab4 WHERE event='StartedModel' AND rainp IS NOT NULL
    UNION ALL SELECT student_id, iid, endv FROM lab4 WHERE slider_while_running AND prop='rainProbability' AND endv IS NOT NULL) GROUP BY ALL),
agg AS (
  SELECT student_id, iid,
    count(*) FILTER (WHERE event='StartedModel') AS n_started,
    count(*) FILTER (WHERE event='StoppedModel') AS n_stopped,
    count(*) FILTER (WHERE event='ReloadedModel') AS n_reloaded,
    count(*) FILTER (WHERE event='ReloadedModel' AND reload_by_pulldown) AS n_reload_by_pulldown,
    count(*) FILTER (WHERE event='ReloadedModel' AND NOT reload_by_pulldown) AS n_reload_manual,
    count(*) FILTER (WHERE event='ReloadedInteractive') AS n_reloaded_interactive,
    count(*) FILTER (WHERE event='SliderChanged') AS n_slider,
    count(*) FILTER (WHERE event='SliderChanged' AND slider_while_running) AS n_slider_while_running,
    count(*) FILTER (WHERE event='PulldownChanged') AS n_pulldown,
    count(*) FILTER (WHERE event='PulldownChanged' AND sel='Low') AS n_pulldown_low,
    count(*) FILTER (WHERE event='PulldownChanged' AND sel='Medium') AS n_pulldown_medium,
    count(*) FILTER (WHERE event='PulldownChanged' AND sel='High') AS n_pulldown_high,
    count(DISTINCT sel) FILTER (WHERE event='PulldownChanged') AS n_pulldown_distinct,
    count(*) FILTER (WHERE event='ButtonClicked' AND lbl='Follow water droplet') AS n_follow,
    count(*) FILTER (WHERE event='ButtonClicked' AND lbl='Stop following') AS n_stop_following,
    count(*) FILTER (WHERE event='StartedModel' AND tmpl LIKE '%water-table-low%') AS n_started_low,
    count(*) FILTER (WHERE event='StartedModel' AND tmpl LIKE '%water-table-medium%') AS n_started_medium,
    count(*) FILTER (WHERE event='StartedModel' AND tmpl LIKE '%water-table-high%') AS n_started_high,
    count(DISTINCT tmpl) FILTER (WHERE event='StartedModel') AS n_templates_started,
    min(endv) FILTER (WHERE event='SliderChanged' AND prop='rainProbability') AS rain_slider_min_end,
    max(endv) FILTER (WHERE event='SliderChanged' AND prop='rainProbability') AS rain_slider_max_end,
    count(DISTINCT round(endv,1)) FILTER (WHERE event='SliderChanged' AND prop='rainProbability') AS rain_slider_distinct_end,
    count(*) FILTER (WHERE event='SliderChanged' AND prop <> 'rainProbability') AS n_slider_other,
    min(rainp) FILTER (WHERE event='StartedModel') AS rain_start_min,
    max(rainp) FILTER (WHERE event='StartedModel') AS rain_start_max,
    count(*) AS n_events_lab,
    first(event ORDER BY rn) AS first_event
  FROM lab4 GROUP BY ALL),
fs AS (
  SELECT f.student_id, f.iid,
    count(*) FILTER (WHERE l.event IN ('SliderChanged','PulldownChanged') AND l.rn < f.fs_rn) AS ctrl_before_first_start,
    count(*) FILTER (WHERE l.event IN ('SliderChanged','PulldownChanged') AND l.rn > f.fs_rn) AS ctrl_after_first_start,
    count(*) FILTER (WHERE l.event='ButtonClicked' AND l.lbl='Follow water droplet' AND l.rn < f.fs_rn) AS follow_before_first_start,
    count(*) FILTER (WHERE l.event='ButtonClicked' AND l.lbl='Follow water droplet' AND l.rn > f.fs_rn) AS follow_after_first_start,
    min(l.event_time) FILTER (WHERE l.rn = f.fs_rn) AS first_start_time,
    arg_min(l.tmpl, l.rn) FILTER (WHERE l.event='StartedModel') AS first_template,
    arg_min(l.rainp, l.rn) FILTER (WHERE l.event='StartedModel') AS first_rain
  FROM first_start f JOIN lab4 l ON l.student_id=f.student_id AND l.iid=f.iid GROUP BY ALL),
-- seconds from the first lab event of the visit holding the first start, to that start
t2s AS (SELECT f.student_id, f.iid, epoch(min(l.event_time) FILTER (WHERE l.rn=f.fs_rn)) - epoch(min(l.event_time) FILTER (WHERE l.visit = (SELECT visit FROM lab4 x WHERE x.student_id=f.student_id AND x.iid=f.iid AND x.rn=f.fs_rn))) AS time_to_first_start_s
  FROM first_start f JOIN lab4 l ON l.student_id=f.student_id AND l.iid=f.iid GROUP BY ALL),
runs_agg AS (SELECT student_id, iid, count(*) AS n_runs FROM runs GROUP BY ALL),
-- the paired Flood Explorer placement: a2p6 (103721) after a2p5; a3p4 (103724) after a3p2
fe AS (SELECT student_id, iid AS fe_iid, min(event_time) AS fe_first_run_time FROM ev WHERE event='SimulationStarted' AND iid IN ('103721-MwInteractive','103724-MwInteractive') GROUP BY ALL),
fe_any AS (SELECT student_id, iid AS fe_iid, count(*) AS fe_events FROM ev WHERE iid IN ('103721-MwInteractive','103724-MwInteractive') GROUP BY ALL)
SELECT a.student_id,
  CASE a.iid WHEN '103720-MwInteractive' THEN 'a2p5' ELSE 'a3p2' END AS placement,
  a.n_events_any, a.n_sessions_any,
  coalesce(g.n_events_lab,0) AS n_events_lab, coalesce(g.n_started,0) AS n_started, coalesce(g.n_stopped,0) AS n_stopped,
  coalesce(r.n_runs,0) AS n_runs, coalesce(g.n_reloaded,0) AS n_reloaded, coalesce(g.n_reload_by_pulldown,0) AS n_reload_by_pulldown,
  coalesce(g.n_reload_manual,0) AS n_reload_manual, coalesce(g.n_reloaded_interactive,0) AS n_reloaded_interactive,
  coalesce(g.n_slider,0) AS n_slider, coalesce(g.n_slider_while_running,0) AS n_slider_while_running, coalesce(g.n_slider_other,0) AS n_slider_other,
  coalesce(g.n_pulldown,0) AS n_pulldown, coalesce(g.n_pulldown_low,0) AS n_pulldown_low, coalesce(g.n_pulldown_medium,0) AS n_pulldown_medium,
  coalesce(g.n_pulldown_high,0) AS n_pulldown_high, coalesce(g.n_pulldown_distinct,0) AS n_pulldown_distinct,
  coalesce(g.n_follow,0) AS n_follow, coalesce(g.n_stop_following,0) AS n_stop_following,
  coalesce(g.n_started_low,0) AS n_started_low, coalesce(g.n_started_medium,0) AS n_started_medium, coalesce(g.n_started_high,0) AS n_started_high,
  coalesce(g.n_templates_started,0) AS n_templates_started,
  g.rain_slider_min_end, g.rain_slider_max_end, coalesce(g.rain_slider_distinct_end,0) AS rain_slider_distinct_end,
  g.rain_start_min, g.rain_start_max, rr.rain_run_min, rr.rain_run_max, coalesce(rr.rain_run_distinct,0) AS rain_run_distinct,
  g.first_event, s.first_template, s.first_rain,
  coalesce(s.ctrl_before_first_start,0) AS ctrl_before_first_start, coalesce(s.ctrl_after_first_start,0) AS ctrl_after_first_start,
  coalesce(s.follow_before_first_start,0) AS follow_before_first_start, coalesce(s.follow_after_first_start,0) AS follow_after_first_start,
  coalesce(pa.n_run_pairs,0) AS n_run_pairs, coalesce(pa.n_onefactor_pairs,0) AS n_onefactor_pairs,
  coalesce(pa.n_onefactor_pairs_water,0) AS n_onefactor_pairs_water, coalesce(pa.n_onefactor_pairs_rain,0) AS n_onefactor_pairs_rain,
  coalesce(c.n_closed_runs_ctl,0) AS n_closed_runs, round(c.running_s,1) AS running_s,
  coalesce(v.n_visits,0) AS n_visits, round(v.wall_s,1) AS wall_s, round(t.time_to_first_start_s,1) AS time_to_first_start_s,
  -- flags
  (coalesce(g.n_started,0) >= 1) AS ran,
  CASE WHEN a.iid='103720-MwInteractive' THEN (coalesce(g.n_templates_started,0) >= 2) END AS varied_water_table,
  CASE WHEN a.iid='103720-MwInteractive' THEN (coalesce(g.n_templates_started,0) >= 3) END AS ran_all_three_water_levels,
  (rr.rain_run_max - rr.rain_run_min >= 0.2) AS varied_rain,
  (coalesce(pa.n_onefactor_pairs,0) >= 1) AS compared_conditions,
  (coalesce(g.n_follow,0) >= 1) AS watched_droplet,
  (coalesce(g.n_follow,0) >= 3) AS followed_several_droplets,
  (coalesce(s.ctrl_before_first_start,0) >= 1) AS changed_before_first_start,
  (coalesce(s.ctrl_after_first_start,0) >= 1) AS changed_after_first_start,
  CASE WHEN a.iid='103720-MwInteractive' THEN '103721-MwInteractive' ELSE '103724-MwInteractive' END AS fe_iid_paired,
  CASE WHEN a.iid='103720-MwInteractive' THEN 'a2p6' ELSE 'a3p4' END AS fe_page,
  (fa.fe_events IS NOT NULL) AS fe_any_event, (fe.fe_first_run_time IS NOT NULL) AS fe_ran,
  CASE WHEN s.first_start_time IS NOT NULL AND fe.fe_first_run_time IS NOT NULL THEN (s.first_start_time < fe.fe_first_run_time) END AS lab_start_before_fe_first_run,
  round(epoch(fe.fe_first_run_time) - epoch(s.first_start_time),1) AS fe_first_run_minus_lab_first_start_s
FROM anyev a
LEFT JOIN agg g USING (student_id, iid) LEFT JOIN runs_agg r USING (student_id, iid) LEFT JOIN rain_run rr USING (student_id, iid)
LEFT JOIN fs s USING (student_id, iid) LEFT JOIN pair_agg pa USING (student_id, iid) LEFT JOIN ctl_agg c USING (student_id, iid)
LEFT JOIN visit_agg v USING (student_id, iid) LEFT JOIN t2s t USING (student_id, iid)
LEFT JOIN fe ON fe.student_id=a.student_id AND fe.fe_iid = (CASE WHEN a.iid='103720-MwInteractive' THEN '103721-MwInteractive' ELSE '103724-MwInteractive' END)
LEFT JOIN fe_any fa ON fa.student_id=a.student_id AND fa.fe_iid = (CASE WHEN a.iid='103720-MwInteractive' THEN '103721-MwInteractive' ELSE '103724-MwInteractive' END)
ORDER BY placement, a.student_id
