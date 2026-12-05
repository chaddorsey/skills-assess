#!/usr/bin/env node
// Plan 015 unit D1: interactions (B2 types, B1 facts) against response codes (C1), and the owner's three-way evidence
// table per claim (exposed x stated x cited). Codes, events and B1/B2 outputs only; no answer text.
// Student-level output: analysis/d1-out/units.jsonl (one row per student x question x claim). Aggregates:
// analysis/d1-out/tables.md, the source of docs/analysis/flood-data/D1-interactions-and-responses.md.
//   node tools/flood-data/d1-interactions.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AN, REPO, N, table, loadCodes, status, FULLY, PARTLY, rubric, candidateClaims, isSubst, EVID, namedMisc, rate, rateShort, pageOf, placementOf, pageOrder, FE_PAGES, b2, B2_NAMES, firstProducedAt, producedOnPage, attended, revealable, byClass, fmtOR, SEEN_GROUP, partition, splice } from './c2-lib.mjs';

const OUT = join(AN, 'd1-out'); mkdirSync(OUT, { recursive: true });
const rows = loadCodes();
const finals = rows.filter((r) => r.role === 'final' && r.coded);
const QS = [...FULLY, ...PARTLY].sort();
const feQ = QS.filter((q) => { const p = placementOf(q); return p && FE_PAGES.includes(p.page_id); });
const T = []; const H = (s) => T.push(`\n${s}\n`);

// ---------------------------------------------------------------- 1. B2 interaction type on the placement x response codes
const GROUPS = [['no run', ['no-event', 'T1', 'T2']], ['ran, no outcome seen', ['T3']], ['ran one set-up and watched (T7, T8)', ['T7', 'T8']], ['changed several at once (T6)', ['T6']], ['varied one factor / iterated levees (T5, T4)', ['T5', 'T4']]];
const grp = (t) => (GROUPS.find(([, ts]) => ts.includes(t)) || ['?'])[0];
H('### 1. Interaction on the placement against the answer (coded finals with text, substantive; one row per question and interaction group)');
T.push('Interaction group from B2\'s type on the question\'s placement (relation same-page or follows, A1). "Correct with reported evidence" = correct and support cites a comparison, the own run or given material. "Claim with nothing behind it" = asserts at least one revealable candidate claim, reports no observation, and had no L3 exposure for any asserted revealable claim before the save.');
const r1 = []; const pooled = [];
for (const q of feQ) {
  const pl = placementOf(q).page_id; const claims = candidateClaims(q).filter(revealable);
  const xs = finals.filter((r) => r.q === q && !r.empty && isSubst(r.codes));
  for (const [g] of GROUPS) {
    const s = xs.filter((r) => grp(b2(r.student_id, pl)?.type || 'no-event') === g); if (!s.length) { r1.push([q, pl, status(q), g, '0', '—', '—', '—', '—']); continue; }
    const k = (f) => s.filter(f).length;
    const nothing = (r) => { const as = claims.filter((c) => r.codes.claims?.[c] === 'asserted'); return as.length > 0 && !r.codes.reports_observation && as.every((c) => { const t = firstProducedAt(r.student_id, c); return t == null || t > r.ms; }); };
    r1.push([q, pl, status(q), g, N(s.length), rateShort(k((r) => r.codes.correctness === 'correct'), s.length), rateShort(k((r) => r.codes.correctness === 'correct' && EVID[r.codes.support] >= 1), s.length), rateShort(k((r) => namedMisc(r.codes).length > 0), s.length), claims.length ? rateShort(k(nothing), s.length) : 'n/a']);
  }
  for (const r of xs) pooled.push({ q, s: r.student_id, g: grp(b2(r.student_id, pl)?.type || 'no-event'), correct: r.codes.correctness === 'correct', ev: EVID[r.codes.support] >= 1, misc: namedMisc(r.codes).length > 0, complete: Object.values(r.codes.completeness || {}).length > 0 && Object.values(r.codes.completeness).every(Boolean), obs: !!r.codes.reports_observation });
}
T.push('\n' + table(['Q', 'placement', 'coding', 'interaction group', 'answers (n)', 'correct', 'correct with reported evidence', 'named misconception', 'claim with nothing behind it'], r1));

H('### 1b. Pooled over the fully coded questions that follow a placement, with a check by class');
const fq = pooled.filter((u) => FULLY.includes(u.q));
const watched = (u) => ['ran one set-up and watched (T7, T8)', 'changed several at once (T6)', 'varied one factor / iterated levees (T5, T4)'].includes(u.g);
T.push(table(['interaction group', 'answers (n)', 'correct', 'correct and complete (every rubric part present)', 'correct with reported evidence', 'reports an observation', 'named misconception'], GROUPS.map(([g]) => { const s = fq.filter((u) => u.g === g); return [g, N(s.length), rate(s.filter((u) => u.correct).length, s.length), rate(s.filter((u) => u.correct && u.complete).length, s.length), rate(s.filter((u) => u.correct && u.ev).length, s.length), rate(s.filter((u) => u.obs).length, s.length), rate(s.filter((u) => u.misc).length, s.length)]; })));
const cls1 = byClass(fq.map((u) => ({ s: u.s, x: watched(u), y: u.correct && u.ev })));
const cls2 = byClass(fq.map((u) => ({ s: u.s, x: watched(u), y: u.correct })));
T.push(`\nClass check (exposure "a run seen on the placement", groups T4 to T8, against outcome): for "correct with reported evidence", crude odds ratio ${fmtOR(cls1.crudeOR)}, Mantel-Haenszel odds ratio stratified by class ${fmtOR(cls1.orMH)}; of ${cls1.classesCompared} classes with 10 or more answers and at least 3 in each arm, ${cls1.sameDirection} point the same way as the pooled difference and ${cls1.opposite} the other way. For "correct" alone: crude ${fmtOR(cls2.crudeOR)}, stratified ${fmtOR(cls2.orMH)}; same direction in ${cls2.sameDirection} of ${cls2.classesCompared} classes, opposite in ${cls2.opposite}. Answers are pooled over questions, so a student counts once per question; these are associations among unscaffolded students, not effects.`);

// ---------------------------------------------------------------- 2. the three-way table per claim
const qmap = JSON.parse(readFileSync(join(REPO, 'tools/flood-data/question-map.json'), 'utf8'));
const f2q = qmap.framework_to_questions.claims;
function pageSource(claim, q) {
  const o = pageOrder(pageOf(q));
  return (f2q[claim] || []).some((x) => !FE_PAGES.includes(x.page_id) && pageOrder(x.page_id) <= o);
}
const units = [];
for (const r of finals) {
  if (!QS.includes(r.q) || r.empty) continue; // empty finals (no text, or a drawing without text) are not units: for partly coded questions they are coded automatically in full while texts are sampled
  for (const c of candidateClaims(r.q).filter(revealable)) {
    const t3 = firstProducedAt(r.student_id, c, 'L3'), t1 = firstProducedAt(r.student_id, c, 'L1');
    const pl = placementOf(r.q)?.page_id;
    const v = r.codes.claims?.[c] || 'not-addressed';
    units.push({ s: r.student_id, q: r.q, claim: c, exposed: t3 != null && t3 <= r.ms, exposedL1: t1 != null && t1 <= r.ms, exposedLater: t3 != null && t3 > r.ms,
      onPlacement: pl && FE_PAGES.includes(pl) ? producedOnPage(r.student_id, c, pl) : null, stated: v === 'asserted', hedged: v === 'hedged', denied: v === 'denied',
      obs: !r.empty && !!r.codes.reports_observation, sim: !r.empty && r.codes.names_source === 'simulation', attended: attended(r.student_id, c), pageSource: pageSource(c, r.q), empty: r.empty || !isSubst(r.codes) });
  }
}
writeFileSync(join(OUT, 'units.jsonl'), units.map((u) => JSON.stringify(u)).join('\n') + '\n');
const cells = (s) => {
  const E = s.filter((u) => u.exposed), nE = s.filter((u) => !u.exposed);
  return {
    n: s.length, esc: E.filter((u) => u.stated && u.obs).length, escSim: E.filter((u) => u.stated && u.sim).length, esn: E.filter((u) => u.stated && !u.obs).length,
    seNot: nE.filter((u) => u.stated).length, seNotPage: nE.filter((u) => u.stated && u.pageSource).length, seNotNoPage: nE.filter((u) => u.stated && !u.pageSource).length,
    eNotS: E.filter((u) => !u.stated).length, neither: nE.filter((u) => !u.stated).length, E: E.length, EL1: s.filter((u) => u.exposedL1).length, hedged: s.filter((u) => u.hedged).length, denied: s.filter((u) => u.denied).length,
  };
};
const claimsAll = [...new Set(units.map((u) => u.claim))].sort();
H('### 2. The three-way table, per claim and question (exposed before the save under L3 x stated x cited)');
T.push('Unit: a student\'s coded final answer WITH TEXT to a question that carries the claim (empty finals and drawings without text are left out, because on partly coded questions they are coded in full while texts are sampled; non-substantive texts such as "I don\'t know" are included and state nothing). **Exposed** = the claim\'s L3 seen-enough evidence was first produced (B1, any placement) before the answer\'s save time; L1 (natural ends only) alongside. **Stated** = the claim coded `asserted` (hedged and denied are counted apart and are "not stated"). **Cited** = `reports_observation` yes; "names the sim" = additionally `names_source` simulation. "From a page" = the claim is elicited on a page without a Flood Explorer at or before this question\'s page (A1 section 3), so a statement without exposure could come from the page.');
const head = ['claim', 'Q', 'coding', 'units (n)', 'exposed L3 (n)', 'exposed L1 (n)', 'exposed + stated + cited (n)', 'of which names the sim (n)', 'exposed + stated, not cited (n)', 'stated, not exposed (n)', 'of which from a page (n)', 'exposed, not stated (n)', 'neither (n)', 'hedged (n)', 'denied (n)'];
const rowsT = [];
for (const c of claimsAll) for (const q of [...new Set(units.filter((u) => u.claim === c).map((u) => u.q))].sort()) {
  const x = cells(units.filter((u) => u.claim === c && u.q === q));
  const pc = partition([x.esc, x.esn, x.seNot, x.eNotS, x.neither]);
  rowsT.push([c, q, status(q), N(x.n), N(x.E), N(x.EL1), pc[0], pc[0] === 'withheld' ? 'withheld' : N(x.escSim), pc[1], pc[2], pc[2] === 'withheld' ? 'withheld' : N(x.seNotPage), pc[3], pc[4], N(x.hedged), N(x.denied)]);
}
T.push('\n' + table(head, rowsT));

// claims with the most data: totals over fully coded questions, and separately over partly coded ones
H('### 2b. Per claim, fully coded questions pooled (and, apart, partly coded questions), ranked by units');
const rank = claimsAll.map((c) => ({ c, F: cells(units.filter((u) => u.claim === c && FULLY.includes(u.q))), P: cells(units.filter((u) => u.claim === c && PARTLY.includes(u.q))) })).sort((a, b) => b.F.n - a.F.n || b.P.n - a.P.n);
T.push(table(['claim', 'seen-enough group', 'coding', 'questions', 'units (n)', 'exposed L3 (n)', 'exposed + stated + cited (n)', 'names the sim (n)', 'exposed + stated, not cited (n)', 'stated, not exposed (n)', 'from a page (n)', 'exposed, not stated (n)', 'neither (n)'],
  rank.flatMap(({ c, F, P }) => [['F', F], ['P', P]].filter(([, x]) => x.n).map(([k, x]) => { const pc = partition([x.esc, x.esn, x.seNot, x.eNotS, x.neither]); return [c, SEEN_GROUP[c], k === 'F' ? 'fully' : 'partly', [...new Set(units.filter((u) => u.claim === c && (k === 'F' ? FULLY : PARTLY).includes(u.q)).map((u) => u.q))].join(', '), N(x.n), N(x.E), pc[0], pc[0] === 'withheld' ? 'withheld' : N(x.escSim), pc[1], pc[2], pc[2] === 'withheld' ? 'withheld' : N(x.seNotPage), pc[3], pc[4]]; }))));

// attended against citing, among exposed + stated
H('### 2c. The "attended" signal (B1 section 8) against citing, among exposed and stated units');
T.push(table(['claim', 'coding', 'exposed + stated (n)', 'attended (n)', 'attended and cited (n)', 'cited, if attended', 'not attended, cited (n)', 'cited, if not attended'], rank.flatMap(({ c }) => ['fully', 'partly'].map((k) => {
  const s = units.filter((u) => u.claim === c && (k === 'fully' ? FULLY : PARTLY).includes(u.q) && u.exposed && u.stated); if (!s.length) return null;
  const A = s.filter((u) => u.attended), nA = s.filter((u) => !u.attended);
  return [c, k, N(s.length), N(A.length), N(A.filter((u) => u.obs).length), rateShort(A.filter((u) => u.obs).length, A.length), N(nA.filter((u) => u.obs).length), rateShort(nA.filter((u) => u.obs).length, nA.length)];
}).filter(Boolean))));

// stated rate by exposure, with class check, fully coded
H('### 2d. Stated, by exposed or not (fully coded questions; rates with Wilson intervals; class check)');
T.push(table(['claim', 'questions', 'stated, if exposed', 'stated, if not exposed', 'cited, if exposed and stated', 'MH odds ratio (class) stated on exposed', 'classes same / opposite'], rank.filter(({ F }) => F.n >= 30).map(({ c }) => {
  const s = units.filter((u) => u.claim === c && FULLY.includes(u.q)); const E = s.filter((u) => u.exposed), nE = s.filter((u) => !u.exposed);
  const b = byClass(s.map((u) => ({ s: u.s, x: u.exposed, y: u.stated })));
  return [c, [...new Set(s.map((u) => u.q))].join(', '), rate(E.filter((u) => u.stated).length, E.length), rate(nE.filter((u) => u.stated).length, nE.length), rate(E.filter((u) => u.stated && u.obs).length, E.filter((u) => u.stated).length), fmtOR(b.orMH), `${b.sameDirection} / ${b.opposite} of ${b.classesCompared}`];
})));

writeFileSync(join(OUT, 'tables.md'), T.join('\n') + '\n');
splice('docs/analysis/flood-data/D1-interactions-and-responses.md', T.join('\n'));
writeFileSync(join(OUT, 'rank.json'), JSON.stringify(rank.map(({ c, F, P }) => ({ c, F, P })), null, 1));
console.log(`d1: ${feQ.length} questions after a placement; ${units.length} claim units; tables -> ${join(OUT, 'tables.md')}`);
