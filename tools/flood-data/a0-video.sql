-- Video events: the PBS video placement 103716-MwInteractive (a1p2) carries NO events under its own interactive_id;
-- video events appear under ManagedInteractive ids. By event name: events, students, distinct interactive ids.
SELECT event, count(*) AS events, count(DISTINCT student_id) AS students, count(DISTINCT iid) AS distinct_interactive_ids,
  count(*) FILTER (WHERE iid = '103716-MwInteractive') AS events_under_103716
FROM ev WHERE event LIKE 'video%' GROUP BY event ORDER BY events DESC
