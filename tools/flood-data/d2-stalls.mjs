#!/usr/bin/env node
// Plan 015 unit D2: situations in which a student's inquiry stops short, each defined in terms our record (and, where
// named, the coded answer) can detect, with its count, denominator and what followed; and, from C3, what precedes an
// improvement. Reads B1/B2 outputs, the C1 codes, d1-out/units.jsonl and c3-out/revisions.jsonl. No answer text.
// Student-level output: analysis/d2-out/situations.jsonl. Aggregates: analysis/d2-out/tables.md (source of
// docs/analysis/flood-data/D2-stalls.md). Run after c3-revisions.mjs and d1-interactions.mjs.
//   node tools/flood-data/d2-stalls.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, loadCodes, status, FULLY, PARTLY, candidateClaims, isSubst, EVID, namedMisc, rate, rateShort, placementOf, FE_PAGES, b2, b1Student, revealable, firstProducedAt, opaqueOf, rubric, splice } from './c2-lib.mjs';

const OUT = join(AN, 'd2-out'); mkdirSync(OUT, { recursive: true });
const rows = loadCodes();
const finals = rows.filter((r) => r.role === 'final');
const QS = [...FULLY, ...PARTLY].sort();
const units = readFileSync(join(AN, 'd1-out/units.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const revs = readFileSync(join(AN, 'c3-out/revisions.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const revised = new Set(revs.map((r) => `${r.s}|${r.q}`)); // any real revision, coded or not
const students = [...new Set(finals.map((r) => r.student_id))];
const sameQ = (p) => QS.filter((q) => placementOf(q)?.relation === 'same-page' && placementOf(q)?.page_id === p);
const afterQ = (p) => QS.filter((q) => placementOf(q)?.page_id === p);
const fin = new Map(finals.map((r) => [`${r.student_id}|${r.q}`, r]));
const T = []; const H = (s) => T.push(`\n${s}\n`);
const out = [];
const f = (x, k) => Number(x?.f?.[k] || 0);

// what followed on the placement: ran again on a later visit, revised an answer to one of the page's questions, or neither
function followed(s, p) {
  const x = b2(s, p); const again = f(x, 'return_with_new_runs') > 0;
  const rev = afterQ(p).some((q) => revised.has(`${s}|${q}`));
  return { again, rev, left: !again && !rev };
}
function situation(id, name, perPage, detect, scaffold, strength) {
  const recs = [];
  for (const p of FE_PAGES) for (const s of students) {
    const x = b2(s, p); if (!x || x.type === 'no-event') continue; // denominator: students with an event on the placement
    const hit = perPage(s, p, x); if (hit == null) continue;
    recs.push({ id, s, p, hit: !!hit, ...followed(s, p) });
  }
  out.push(...recs.filter((r) => r.hit));
  return { id, name, recs, detect, scaffold, strength };
}

// ---------------------------------------------------------------- the situations
const S = [];
// S1 ran, never saw an outcome (B2 T3)
S.push(situation('S1', 'ran, but no run reached an outcome on record (B2 type T3: every run cut before its peak, cut with no outcome, or left open without a pause past the peak)', (s, p, x) => x.type === 'T3', 'record only (B1 cuts, B2 type)', 'run-completion: point at the run in progress ("let it finish, then look at ..."); after a cut, ask what the run showed so far', 'measured'));
// S2 runs that cannot reveal the claims the page's question asks about
S.push(situation('S2', 'ran, and no run on the page (L3) revealed any revealable claim the page\'s own questions carry', (s, p, x) => {
  const cl = [...new Set(sameQ(p).flatMap((q) => candidateClaims(q)).filter(revealable))]; if (!cl.length) return null;
  if (f(x, 'runs_started') === 0) return null;
  const prod = b1Student(s)?.lenses?.L3?.pages?.[p]?.produced || {};
  return !cl.some((c) => prod[c]);
}, 'record only (B1 per-page produced headings under L3; reveal-flood.json)', 'suggest a comparison: name the second run the claim needs ("now try it with ... changed")', 'measured'));
// S3 several settings changed at once, no one-factor pair readable
S.push(situation('S3', 'changed several settings at once between runs and never held a one-factor pair it watched (B2 type T6)', (s, p, x) => (f(x, 'runs_started') >= 2 ? x.type === 'T6' : null), 'record only (facts floodDifferences between consecutive runs)', 'suggest a comparison: "change one thing and run again"; then pose a rival ("was it the rain or the storm length?")', 'measured'));
// S4 no display consulted
S.push(situation('S4', 'ran at least once and never opened a tab, a map layer or moved the time slider on the page', (s, p, x) => (f(x, 'runs_started') >= 1 ? ['graph_tab', 'gauge_tab', 'maps_tab', 'map_layer', 'slider'].every((k) => f(x, k) === 0) : null), 'record only (tab, layer and slider events; the graph tab is open on load, so graph reading is invisible)', 'point at a display: the graph line or a gauge that reads the claim', 'measured'));
// S5 no run at all on the page, yet the page's questions answered
S.push(situation('S5', 'no run started on the page (B2 T1, T2), yet a substantive answer saved to one of the page\'s own questions', (s, p, x) => {
  if (!['T1', 'T2'].includes(x.type)) return false;
  return sameQ(p).some((q) => { const r = fin.get(`${s}|${q}`); return r && r.coded && !r.empty && isSubst(r.codes); }) || null;
}, 'record (no Start) plus an answer save; the coded content is not needed to detect it', 'elicit the evidence: "which run shows that?"; offer to run it', 'measured'));
const T_S = S.map((x) => x);

H('### Situations per placement (denominator: students with any event on the placement)');
T.push(table(['situation', 'a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5', 'students, any placement (n)'], T_S.map((x) => [x.id, ...FE_PAGES.map((p) => { const r = x.recs.filter((y) => y.p === p); const k = r.filter((y) => y.hit).length; return k >= 1 && k <= 4 ? `fewer than 5 of ${r.length}` : `${k} of ${r.length}`; }), N(new Set(x.recs.filter((y) => y.hit).map((y) => y.s)).size)])));
H('### What followed each situation (student-pages in the situation)');
T.push(table(['situation', 'student-pages (n)', 'ran again on a later visit', 'revised an answer to a question on or after the page', 'neither (left)'], T_S.map((x) => { const h = x.recs.filter((y) => y.hit); return [x.id, N(h.length), rate(h.filter((y) => y.again).length, h.length), rate(h.filter((y) => y.rev).length, h.length), rate(h.filter((y) => y.left).length, h.length)]; })));

// ---------------------------------------------------------------- answer-based situations (need the coded answer)
H('### How the answers code, inside and outside the record-only situations (same-page questions, coded substantive finals)');
const ansRows = [];
for (const x of T_S) for (const st of ['fully', 'partly']) {
  const inS = [], outS = [];
  for (const r of x.recs) for (const q of sameQ(r.p).filter((q) => status(q) === st)) { const a = fin.get(`${r.s}|${q}`); if (!a || !a.coded || a.empty || !isSubst(a.codes)) continue; (r.hit ? inS : outS).push(a); }
  if (!inS.length) continue;
  const c = (s, g) => rate(s.filter(g).length, s.length);
  ansRows.push([x.id, st, N(inS.length), c(inS, (a) => a.codes.correctness === 'correct'), c(outS, (a) => a.codes.correctness === 'correct'), c(inS, (a) => a.codes.reports_observation), c(outS, (a) => a.codes.reports_observation), c(inS, (a) => a.codes.names_source === 'simulation'), c(outS, (a) => a.codes.names_source === 'simulation')]);
}
T.push(table(['situation', 'coding', 'answers in the situation (n)', 'correct, in', 'correct, not in', 'reports an observation, in', 'reports an observation, not in', 'names the simulation, in', 'names the simulation, not in'], ansRows));

// S6 single-cause answer after several changes at once (a2p1, 22268; a5p5, 22393)
H('### S6: several settings changed at once, then a single-cause answer');
const s6 = [];
for (const [p, q] of [['a2p1', '22268'], ['a5p5', '22393']]) {
  const base = students.map((s) => ({ s, x: b2(s, p), a: fin.get(`${s}|${q}`) })).filter((u) => u.x && u.x.type !== 'no-event' && u.a && u.a.coded && !u.a.empty && isSubst(u.a.codes));
  const several = (u) => f(u.x, 'pairs_several') > 0 && f(u.x, 'onefactor_pairs_L3') === 0;
  const single = (u) => u.a.codes.single_cause_for_multi_factor === 'yes' || u.a.codes.question_fields?.relation_form === 'one-factor';
  const A = base.filter(several), B = base.filter((u) => !several(u));
  s6.push([p, q, status(q), N(base.length), N(A.length), rate(A.filter(single).length, A.length), rate(B.filter(single).length, B.length), N(A.filter(single).filter((u) => revised.has(`${u.s}|${q}`)).length)]);
  out.push(...A.filter(single).map((u) => ({ id: 'S6', s: u.s, p })));
}
T.push(table(['placement', 'Q', 'coding', 'students with a coded answer and an event on the page (n)', 'changed several at once, no watched one-factor pair (n)', 'single-cause answer, among them', 'single-cause answer, others', 'of those single-cause, revised (n)'], s6));
T.push('\nSingle-cause = `single_cause_for_multi_factor` yes, or (22268 only) `relation_form` one-factor. "Changed several at once" = at least one consecutive pair of runs differing in two or more settings (`pairs_several`) and no one-factor pair among the runs readable under L3 (`onefactor_pairs_L3` = 0).');

// S7 exposed, never stated; S8 stated, nothing behind it; S9 contradicted by a later seen-enough run, never revised
H('### S7 to S9: situations that need the coded answer (D1 units: student x question x revealable claim; coded finals with text)');
const uq = (pred, st) => units.filter((u) => (st === 'fully' ? FULLY : PARTLY).includes(u.q) && pred(u));
const s79 = [];
for (const st of ['fully', 'partly']) {
  const all = uq(() => true, st);
  const S7 = uq((u) => u.exposed && !u.stated && !u.hedged, st);
  const S8 = uq((u) => u.stated && !u.exposed && !u.obs, st);
  const S8np = S8.filter((u) => !u.pageSource);
  const neverRev = (xs) => xs.filter((u) => { const t = firstProducedAt(u.s, u.claim); const a = fin.get(`${u.s}|${u.q}`); return a && t != null && a.ms < t; });
  const S9b = neverRev(uq((u) => u.exposedLater && !u.stated && !u.denied, st));
  // S9: the answer denies a carried claim, or shows a misconception whose own statement is revealable, and the student's
  // own seen-enough run for that claim or statement came only AFTER the answer's last save
  const S9 = [];
  for (const a of finals) {
    if (!(st === 'fully' ? FULLY : PARTLY).includes(a.q) || !a.coded || a.empty || !isSubst(a.codes)) continue;
    const targets = [];
    for (const c of candidateClaims(a.q).filter(revealable)) if (a.codes.claims?.[c] === 'denied') targets.push(c);
    for (const m of rubric(a.q).misconceptions || []) { const stmt = m.statement?.id || m.statement; if ((a.codes.misconceptions || []).includes(m.id) && revealable(stmt)) targets.push(stmt); }
    for (const c of targets) { const t = firstProducedAt(a.student_id, c); if (t != null && t > a.ms) S9.push({ s: a.student_id, q: a.q, claim: c }); }
  }
  s79.push(['S7 exposed (L3, before the save), claim not stated', st, N(all.length), N(S7.length), N(new Set(S7.map((u) => u.s)).size), rateShort(S7.length, uq((u) => u.exposed, st).length) + ' of exposed units']);
  s79.push(['S8 claim stated, no exposure before the save and no observation reported', st, N(all.length), N(S8.length), N(new Set(S8.map((u) => u.s)).size), `${N(S8np.length)} with no page source for the claim`]);
  s79.push(['S9 answer denies a carried claim or shows a misconception whose statement is revealable; the student\'s own seen-enough run for it came only after the answer\'s last save (so never revised after it)', st, 'all coded answers', N(S9.length), N(new Set(S9.map((u) => u.s)).size), '']);
  s79.push(['S9b claim not addressed; a seen-enough run for it came only after the answer\'s last save', st, N(all.length), N(S9b.length), N(new Set(S9b.map((u) => u.s)).size), '']);
  out.push(...S7.map((u) => ({ id: 'S7', s: u.s, q: u.q, claim: u.claim })), ...S8.map((u) => ({ id: 'S8', s: u.s, q: u.q, claim: u.claim })), ...S9.map((u) => ({ id: 'S9', ...u })), ...S9b.map((u) => ({ id: 'S9b', s: u.s, q: u.q, claim: u.claim })));
}
T.push(table(['situation', 'coding', 'units (n)', 'units in the situation (n)', 'students (n)', 'note'], s79));
H('### S7 and S8 per claim (fully coded questions only)');
const cl = [...new Set(units.filter((u) => FULLY.includes(u.q)).map((u) => u.claim))].sort();
T.push(table(['claim', 'units (n)', 'S7 exposed, not stated (n)', 'S8 stated, nothing behind it (n)', 'S8 with no page source (n)'], cl.map((c) => { const xs = units.filter((u) => FULLY.includes(u.q) && u.claim === c); return [c, N(xs.length), N(xs.filter((u) => u.exposed && !u.stated && !u.hedged).length), N(xs.filter((u) => u.stated && !u.exposed && !u.obs).length), N(xs.filter((u) => u.stated && !u.exposed && !u.obs && !u.pageSource).length)]; })));

// ---------------------------------------------------------------- a2p1, the free-choice page (fully coded 22268, 22269)
H('### a2p1, the free-choice page: interaction type against the two fully coded answers');
const a2 = [];
const TY = ['T1', 'T2', 'T3', 'T5', 'T6', 'T7', 'T8'];
for (const t of TY) {
  const ss = students.filter((s) => b2(s, 'a2p1')?.type === t);
  const ans = (q) => ss.map((s) => fin.get(`${s}|${q}`)).filter((a) => a && a.coded && !a.empty && isSubst(a.codes));
  const A = ans('22268'), B = ans('22269');
  a2.push([t, N(ss.length), N(A.length), rateShort(A.filter((a) => a.codes.claims?.['ST-F-008'] === 'asserted').length, A.length), rateShort(A.filter((a) => a.codes.question_fields?.relation_form === 'interaction').length, A.length), rateShort(A.filter((a) => a.codes.question_fields?.relation_form === 'one-factor').length, A.length), rateShort(A.filter((a) => a.codes.reports_observation).length, A.length), N(B.length), rateShort(B.filter((a) => a.codes.correctness === 'correct').length, B.length), rateShort(B.filter((a) => a.codes.reports_observation).length, B.length)]);
}
T.push(table(['B2 type on a2p1', 'students (n)', '22268 coded (n)', 'ST-F-008 asserted', 'relation: interaction', 'relation: one factor', 'reports an observation', '22269 coded (n)', '22269 correct', '22269 reports an observation'], a2));

// ---------------------------------------------------------------- from C3: what precedes an improvement
H('### From C3: which simulation activity precedes an improvement (coded revisions; fully coded questions, then partly)');
const C = ['nothing recorded', 'another page or question', 'Lab-model visit', 'Flood Explorer visit, no run', 'new runs'];
const cr = revs.filter((r) => r.coded);
const imp = (set) => [N(set.length), rate(set.filter((r) => r.d.dir === 'improved').length, set.length), rate(set.filter((r) => r.d.dir === 'no code change').length, set.length), rate(set.filter((r) => r.d.dir === 'worsened').length, set.length)];
T.push(table(['before the revision', 'coding', 'revisions (n)', 'improved', 'no code change', 'worsened'], [
  ...C.flatMap((c) => [['fully', FULLY], ['partly', PARTLY]].map(([k, L]) => [c, k, ...imp(cr.filter((r) => r.cat === c && L.includes(r.q)))])),
  ['new runs with a seen-enough run for a carried claim', 'fully', ...imp(cr.filter((r) => r.seenEnough === true && FULLY.includes(r.q)))],
  ['new runs with an attended signal', 'fully', ...imp(cr.filter((r) => r.cat === 'new runs' && r.attended && FULLY.includes(r.q)))],
  ['any simulation event (new runs or a visit)', 'fully', ...imp(cr.filter((r) => ['new runs', 'Flood Explorer visit, no run'].includes(r.cat) && FULLY.includes(r.q)))],
  ['no simulation event', 'fully', ...imp(cr.filter((r) => !['new runs', 'Flood Explorer visit, no run'].includes(r.cat) && FULLY.includes(r.q)))],
]));
// revisions are rare: how many students revise at all after a situation
H('### Revising at all');
const answered = new Set(finals.filter((r) => QS.includes(r.q) && !r.empty).map((r) => `${r.student_id}|${r.q}`)).size;
T.push(`Student-question answers with text on the 36 coded questions: ${answered}. With at least one real revision (coded or not): ${revised.size} (${(100 * revised.size / answered).toFixed(1)}%). Students with at least one: ${new Set(revs.map((r) => r.s)).size} of ${students.length}.`);

writeFileSync(join(OUT, 'situations.jsonl'), out.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeFileSync(join(OUT, 'tables.md'), T.join('\n') + '\n');
splice('docs/analysis/flood-data/D2-stalls.md', T.join('\n'));
console.log(`d2: ${out.length} student-situation rows; tables -> ${join(OUT, 'tables.md')}`);
