-- B4: gaps (seconds) between consecutive Lab events of one student on one placement, by transition; plus slider time field
, lab AS (SELECT student_id, iid, event, event_time, event_id, session,
    row_number() OVER (PARTITION BY student_id, iid ORDER BY event_time, event_id) AS rn,
    TRY_CAST(json_extract_string(pj,'$.time') AS DOUBLE) AS st
  FROM ev WHERE iid IN ('103720-MwInteractive','103723-MwInteractive') AND event IN ('StartedModel','StoppedModel','ReloadedModel','SliderChanged','PulldownChanged','ButtonClicked')),
pairs AS (SELECT a.iid, a.event AS e1, b.event AS e2, epoch(b.event_time)-epoch(a.event_time) AS gap, (a.session=b.session) AS same_session FROM lab a JOIN lab b ON a.student_id=b.student_id AND a.iid=b.iid AND b.rn=a.rn+1)
SELECT iid, e1, e2, count(*) AS n, round(quantile_cont(gap,0.1),2) AS p10, round(quantile_cont(gap,0.25),2) AS p25, round(quantile_cont(gap,0.5),2) AS p50, round(quantile_cont(gap,0.75),2) AS p75, round(quantile_cont(gap,0.9),2) AS p90, sum(CASE WHEN gap=0 THEN 1 ELSE 0 END) AS zero_gap, sum(CASE WHEN gap<0 THEN 1 ELSE 0 END) AS neg
FROM pairs WHERE (e1,e2) IN (('ReloadedModel','StartedModel'),('PulldownChanged','ReloadedModel'),('ReloadedModel','PulldownChanged'),('StartedModel','StoppedModel'),('StoppedModel','StartedModel'),('PulldownChanged','StartedModel'),('SliderChanged','StartedModel'),('StartedModel','ReloadedModel'))
GROUP BY ALL ORDER BY 1,2,3
