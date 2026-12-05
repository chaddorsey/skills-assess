, s AS (SELECT iid, TRY_CAST(json_extract_string(pj,'$.time') AS DOUBLE) AS st FROM ev WHERE event='SliderChanged' AND iid IN ('103720-MwInteractive','103723-MwInteractive'))
SELECT iid, count(*), min(st), quantile_cont(st,0.5) med, max(st) FROM s GROUP BY iid
