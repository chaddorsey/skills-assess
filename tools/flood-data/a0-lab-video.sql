-- Lab water model placements (a2p5, a3p2) and the video (a1p2): students and events by event name.
-- Page ids a2p5, a3p2, a1p2 are derived from ORIENTATION section 2 (activity and page).
SELECT p.page_id, p.kind, ev.event, count(*) AS events, count(DISTINCT student_id) AS students
FROM ev JOIN placements p USING (iid) WHERE p.kind <> 'Flood Explorer'
GROUP BY ALL ORDER BY p.page_id, events DESC
