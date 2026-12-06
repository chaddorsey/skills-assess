-- B4: vocabulary of Lab model controls and settings (no free text keys)
, lab AS (SELECT *, json_extract_string(pj,'$.id') AS pid, json_extract_string(pj,'$.property') AS prop,
    json_extract_string(pj,'$.label') AS lbl, json_extract_string(pj,'$.selected') AS sel, json_extract_string(pj,'$.value') AS val,
    json_extract_string(pj,'$.template') AS tmpl, json_extract_string(pj,'$.rainProbability') AS rainp,
    TRY_CAST(json_extract_string(pj,'$.startVal') AS DOUBLE) AS sv, TRY_CAST(json_extract_string(pj,'$.endVal') AS DOUBLE) AS evl,
    TRY_CAST(json_extract_string(pj,'$.minVal') AS DOUBLE) AS mn, TRY_CAST(json_extract_string(pj,'$.maxVal') AS DOUBLE) AS mx
  FROM ev WHERE iid IN ('103720-MwInteractive','103723-MwInteractive') AND pj IS NOT NULL AND json_valid(pj) AND pj LIKE '{%')
SELECT 'slider' AS what, iid, pid AS a, prop AS b, concat('min=',min(mn),' max=',max(mx),' endVal ',min(evl),'..',max(evl),' startVal ',min(sv),'..',max(sv),' distinct_min/max=',count(DISTINCT mn),'/',count(DISTINCT mx)) AS c, count(*) AS events, count(DISTINCT student_id) AS students FROM lab WHERE event='SliderChanged' GROUP BY iid,pid,prop
UNION ALL SELECT 'pulldown', iid, pid, concat(prop,' | ',lbl), concat('selected=',sel,' value=',val), count(*), count(DISTINCT student_id) FROM lab WHERE event='PulldownChanged' GROUP BY iid,pid,prop,lbl,sel,val
UNION ALL SELECT 'button', iid, pid, lbl, '', count(*), count(DISTINCT student_id) FROM lab WHERE event='ButtonClicked' GROUP BY iid,pid,lbl
UNION ALL SELECT 'template', iid, event, tmpl, '', count(*), count(DISTINCT student_id) FROM lab WHERE event IN ('StartedModel','StoppedModel','ReloadedModel','ReloadedInteractive') GROUP BY iid,event,tmpl
UNION ALL SELECT 'rain', iid, event, rainp, '', count(*), count(DISTINCT student_id) FROM lab WHERE event IN ('StartedModel','StoppedModel','ReloadedModel','ReloadedInteractive') GROUP BY iid,event,rainp
ORDER BY 1,2,3,4,5
