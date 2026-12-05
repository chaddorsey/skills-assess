#!/usr/bin/env node
// Plan 015 unit C2: response types from the coded answers (C1 merged table), per question and activity, the owner's
// monitored counts, the new claims, and per-student profiles. Reads codes only (never answer text).
// Student-level output: /Users/chaddorsey/hazbot-data/flood/analysis/c2-out/ (answer-types.jsonl, student-profiles.jsonl).
// Aggregate output: data-side c2-out/tables.md, which docs/analysis/flood-data/C2-response-types.md is written from.
//   node tools/flood-data/c2-types.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, loadCodes, coverage, FULLY, PARTLY, status, rubric, candidateClaims, isSubst, EVID, namedMisc, rate, rateShort, ACT, pageOf, wilson, partition, splice } from './c2-lib.mjs';

const OUT = join(AN, 'c2-out'); mkdirSync(OUT, { recursive: true });
const rows = loadCodes();
const finals = rows.filter((r) => r.role === 'final');
const QS = [...FULLY, ...PARTLY].sort();

// ---------------------------------------------------------------- the response-type rule (first that matches)
export const RT = [
  ['RT0', 'no answer', 'empty text, or status blank / dont-know / copied-prompt / joke-or-refusal, or correctness off-topic-or-blank'],
  ['RT1', 'cannot place', 'refers-elsewhere, unread non-English, or correctness cannot-tell'],
  ['RT2', 'named misconception', 'shows at least one misconception from the rubric list (any correctness)'],
  ['RT3', 'incorrect, no named misconception', 'correctness incorrect'],
  ['RT4', 'correct, with reported evidence', 'correct, and derived support is cites-comparison, cites-own-run or cites-given-material'],
  ['RT5', 'correct, mechanism only', 'correct, support mechanism-only'],
  ['RT6', 'correct, bare assertion', 'correct, support assertion-only'],
  ['RT7', 'partly correct, with reported evidence', 'partially-correct, support at evidence level 1 or more'],
  ['RT8', 'partly correct, no reported evidence', 'partially-correct, support mechanism-only or assertion-only'],
];
export function rtype(r) {
  if (r.code_source === 'auto-image-text-absent') return 'IMG';
  const c = r.codes;
  if (r.empty || ['blank', 'dont-know', 'copied-prompt', 'joke-or-refusal'].includes(c.response_status) || c.correctness === 'off-topic-or-blank') return 'RT0';
  if (!isSubst(c) || c.correctness === 'cannot-tell') return 'RT1';
  if (namedMisc(c).length) return 'RT2';
  if (c.correctness === 'incorrect') return 'RT3';
  const ev = EVID[c.support] >= 1;
  if (c.correctness === 'correct') return ev ? 'RT4' : c.support === 'mechanism-only' ? 'RT5' : 'RT6';
  if (c.correctness === 'partially-correct') return ev ? 'RT7' : 'RT8';
  return 'RT1';
}
export function stance(r, claims) {
  const v = claims.map((k) => r.codes.claims?.[k]).filter(Boolean);
  if (v.includes('asserted')) return v.includes('denied') ? 'asserts and denies' : 'asserts';
  if (v.includes('denied')) return 'denies';
  if (v.includes('hedged')) return 'hedged only';
  return 'none addressed';
}

const T = []; // markdown chunks
const H = (s) => T.push(`\n${s}\n`);
const types = [];

// ---------------------------------------------------------------- coverage
H('### Coverage, per question (final answers)');
const covRows = [];
for (const q of QS) {
  const c = coverage(rows, q);
  covRows.push([q, pageOf(q), rubric(q).type.replace('_question', '').replace('_response', ''), status(q), N(c.finals), N(c.withText), N(c.codedText), c.withText ? `${(100 * c.codedText / c.withText).toFixed(0)}%` : '—']);
}
T.push(table(['Q', 'page', 'type', 'coding', 'students answered (n)', 'with text (n)', 'with text and coded (n)', 'share coded'], covRows));

// ---------------------------------------------------------------- per question: types, stance, fields
const typeCounts = {};
for (const r of finals) {
  if (!QS.includes(r.q) || !r.coded || r.empty) continue;
  const t = rtype(r); const s = r.codes && !r.empty ? stance(r, candidateClaims(r.q)) : 'none addressed';
  types.push({ student_id: r.student_id, q: r.q, type: t, stance: s });
  (typeCounts[r.q] ||= {})[t] = (typeCounts[r.q][t] || 0) + 1;
}
writeFileSync(join(OUT, 'answer-types.jsonl'), types.map((x) => JSON.stringify(x)).join('\n') + '\n');

H('### Response types per question (denominator: coded final answers WITH text; empty answers and drawings without text are counted in the coverage table, not here)');
const tRows = [];
for (const q of QS) {
  const c = typeCounts[q] || {}; const d = RT.reduce((s, [k]) => s + (c[k] || 0), 0);
  const cells = partition(RT.map(([k]) => c[k] || 0));
  tRows.push([q, status(q), N(d), ...RT.map(([k], i) => (d ? `${cells[i]}${cells[i] !== 'withheld' && c[k] >= 5 ? ` (${(100 * c[k] / d).toFixed(0)}%)` : ''}` : '—'))]);
}
T.push(table(['Q', 'coding', 'coded with text (n)', ...RT.map(([k, n]) => `${k} ${n} (n)`)], tRows));

// per activity, fully and partly coded never pooled
H('### Response types per activity (answers, not students; fully coded and partly coded questions in separate rows)');
const aRows = [];
for (const a of [1, 2, 3, 4, 5]) for (const st of ['fully', 'partly']) {
  const qs = QS.filter((q) => ACT(q) === a && status(q) === st); if (!qs.length) continue;
  const c = {}; let d = 0;
  for (const q of qs) for (const [k] of RT) { c[k] = (c[k] || 0) + ((typeCounts[q] || {})[k] || 0); d += (typeCounts[q] || {})[k] || 0; }
  aRows.push([a, st, qs.join(', '), N(d), ...RT.map(([k]) => (d && c[k] >= 5 ? `${(100 * c[k] / d).toFixed(0)}%` : N(c[k] || 0)))]);
}
T.push(table(['activity', 'coding', 'questions', 'answers (n)', ...RT.map(([k]) => k)], aRows));

// stance x type, fully coded only
H('### Claim stance against response type (fully coded questions only; answers with text)');
const stances = ['asserts', 'hedged only', 'denies', 'asserts and denies', 'none addressed'];
const sRows = []; const st = {};
for (const x of types) { if (!FULLY.includes(x.q) || x.type === 'IMG') continue; (st[x.type] ||= {})[x.stance] = (st[x.type][x.stance] || 0) + 1; }
for (const [k, n] of RT) sRows.push([`${k} ${n}`, ...stances.map((s) => N((st[k] || {})[s] || 0))]);
T.push(table(['type', ...stances.map((s) => `${s} (n)`)], sRows));

// ---------------------------------------------------------------- per question code distributions
H('### Code distributions per question (coded final answers with text that are substantive; rates with 95% Wilson intervals)');
const dRows = [];
for (const q of QS) {
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes));
  const n = xs.length; const k = (f) => xs.filter(f).length;
  dRows.push([q, status(q), N(n), rateShort(k((r) => r.codes.correctness === 'correct'), n), rateShort(k((r) => r.codes.correctness === 'partially-correct'), n), rateShort(k((r) => r.codes.correctness === 'incorrect'), n),
    rateShort(k((r) => r.codes.reports_observation), n), rateShort(k((r) => r.codes.names_source === 'simulation'), n), rateShort(k((r) => r.codes.compares_conditions), n), rateShort(k((r) => r.codes.mechanism_stated), n), rateShort(k((r) => namedMisc(r.codes).length > 0), n)]);
}
T.push(table(['Q', 'coding', 'substantive (n)', 'correct', 'partly', 'incorrect', 'reports observation', 'names the simulation', 'compares conditions', 'states a mechanism', 'named misconception'], dRows));

H('### Claims per question: asserted / hedged / denied (substantive coded finals)');
const cRows = [];
for (const q of QS) {
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes));
  for (const cl of candidateClaims(q)) {
    const k = (v) => xs.filter((r) => r.codes.claims?.[cl] === v).length;
    cRows.push([q, status(q), cl, N(xs.length), rateShort(k('asserted'), xs.length), N(k('hedged')), N(k('denied'))]);
  }
}
T.push(table(['Q', 'coding', 'claim', 'substantive (n)', 'asserted', 'hedged (n)', 'denied (n)'], cRows));

H('### Misconceptions per question (substantive coded finals)');
const mRows = [];
for (const q of QS) {
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes));
  const ids = [...(rubric(q).misconceptions || []).map((m) => m.id), 'other-wrong-idea'];
  for (const m of ids) { const k = xs.filter((r) => (r.codes.misconceptions || []).includes(m)).length; mRows.push([q, status(q), m, N(xs.length), N(k), rateShort(k, xs.length)]); }
}
T.push(table(['Q', 'coding', 'misconception', 'substantive (n)', 'shown (n)', 'rate'], mRows));

H('### Question-specific fields (substantive coded finals)');
const fRows = [];
for (const q of QS) {
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes));
  for (const f of rubric(q).question_fields || []) {
    const name = f.name || f.id || f.field; const cnt = {};
    for (const r of xs) { const v = r.codes.question_fields?.[name]; for (const x of Array.isArray(v) ? v : [v]) if (x != null) cnt[x] = (cnt[x] || 0) + 1; }
    fRows.push([q, status(q), name, N(xs.length), Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([v, c]) => `${v} ${N(c)}`).join('; ')]);
  }
  const sc = rubric(q).single_cause_for_multi_factor;
  if (sc && sc.applicable) { const cnt = {}; for (const r of xs) cnt[r.codes.single_cause_for_multi_factor] = (cnt[r.codes.single_cause_for_multi_factor] || 0) + 1; fRows.push([q, status(q), 'single_cause_for_multi_factor', N(xs.length), Object.entries(cnt).map(([v, c]) => `${v} ${N(c)}`).join('; ')]); }
}
T.push(table(['Q', 'coding', 'field', 'substantive (n)', 'values (n each)'], fRows));

// ---------------------------------------------------------------- owner-monitored counts (ruling M2)
H('### Owner-monitored: population-only justification (22327, M2) and its analogues (risk_basis)');
const oRows = [];
for (const [q, f] of [['22327', 'm2_justification_basis'], ['22295', 'risk_basis'], ['22357', 'risk_basis'], ['22384', 'risk_basis']]) {
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes)); const n = xs.length;
  const k = (v) => xs.filter((r) => r.codes.question_fields?.[f] === v).length;
  const mc = xs.filter((r) => (r.codes.misconceptions || []).includes('MC-R-risk-is-people-only')).length;
  oRows.push([q, f, status(q), N(n), rateShort(k('population-only'), n), rateShort(k('exposure-or-extent-based'), n), rateShort(k('both'), n), rateShort(k('neither-or-other') + k('cannot-tell'), n), N(mc)]);
}
T.push(table(['Q', 'field', 'coding', 'substantive (n)', 'population-only', 'exposure or extent', 'both', 'neither / cannot tell', 'coded MC-R-risk-is-people-only (n)'], oRows));

// ---------------------------------------------------------------- new claims
H('### The new claims (ST-F-033 to ST-F-037) and the provisional C6 to C9, where a question can carry them');
const NEW = ['ST-F-033', 'ST-F-034', 'ST-F-035', 'ST-F-036', 'ST-F-037', 'PROV-C6', 'PROV-C8', 'PROV-C9'];
const nRows = [];
for (const cl of NEW) for (const q of QS) {
  if (!candidateClaims(q).includes(cl)) continue;
  const xs = finals.filter((r) => r.q === q && r.coded && !r.empty && isSubst(r.codes)); const k = (v) => xs.filter((r) => r.codes.claims?.[cl] === v).length;
  nRows.push([cl, q, pageOf(q), status(q), N(xs.length), rateShort(k('asserted'), xs.length), N(k('hedged')), N(k('denied'))]);
}
T.push(table(['claim', 'Q', 'page', 'coding', 'substantive (n)', 'asserted', 'hedged (n)', 'denied (n)'], nRows));

// ---------------------------------------------------------------- per-student profiles (fully coded questions only)
const prof = new Map();
for (const r of finals) {
  if (!FULLY.includes(r.q) || !r.coded || r.empty || !isSubst(r.codes)) continue;
  const p = prof.get(r.student_id) || { s: r.student_id, n: 0, obs: 0, sim: 0, cmp: 0, mech: 0, misc: 0, scored: 0, correct: 0, partial: 0, a1: [0, 0], a2: [0, 0] };
  const c = r.codes; p.n++; if (c.reports_observation) p.obs++; if (c.names_source === 'simulation') p.sim++; if (c.compares_conditions) p.cmp++; if (c.mechanism_stated) p.mech++; if (namedMisc(c).length) p.misc++;
  if (['correct', 'partially-correct', 'incorrect'].includes(c.correctness)) {
    p.scored++; if (c.correctness === 'correct') p.correct++; if (c.correctness === 'partially-correct') p.partial++;
    const a = ACT(r.q); if (a === 1 || a === 2) { p[`a${a}`][0]++; if (c.correctness === 'correct') p[`a${a}`][1]++; }
  }
  prof.set(r.student_id, p);
}
const P = [...prof.values()];
writeFileSync(join(OUT, 'student-profiles.jsonl'), P.map((x) => JSON.stringify(x)).join('\n') + '\n');
const students = new Set(finals.filter((r) => FULLY.includes(r.q)).map((r) => r.student_id)).size;
H(`### Per-student profiles over the 17 fully coded questions (students with at least one substantive coded answer there: ${P.length} of ${students} students with a final answer to any of them)`);
const pr = (f) => rate(P.filter(f).length, P.length);
T.push(table(['profile measure', 'students'], [
  ['ever reports an observation (any answer)', pr((p) => p.obs > 0)],
  ['reports an observation in 3 or more answers', pr((p) => p.obs >= 3)],
  ['ever names the simulation as the source', pr((p) => p.sim > 0)],
  ['ever compares two conditions', pr((p) => p.cmp > 0)],
  ['ever states a mechanism', pr((p) => p.mech > 0)],
  ['states a mechanism in 3 or more answers', pr((p) => p.mech >= 3)],
  ['ever shows a named misconception', pr((p) => p.misc > 0)],
  ['never reports an observation, never states a mechanism', pr((p) => p.obs === 0 && p.mech === 0)],
]));
const ns = P.map((p) => p.n).sort((a, b) => a - b); const q = (a, f) => a[Math.floor((a.length - 1) * f)];
T.push(`\nSubstantive coded answers per student on these questions: quartiles ${q(ns, 0.25)}, ${q(ns, 0.5)}, ${q(ns, 0.75)} (of 17 questions; image questions often have no text).`);
const bins = [[0, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.01]];
const elig = P.filter((p) => p.scored >= 8);
T.push(`\n**Consistency of correctness across a student's answers** (students with 8 or more scored answers on the fully coded questions, ${N(elig.length)}): share of their answers coded correct.`);
T.push('\n' + table(['share correct', 'students (n)'], bins.map(([lo, hi]) => [`${(lo * 100).toFixed(0)}% to under ${Math.min(100, hi * 100).toFixed(0)}%${hi > 1 ? ' (incl. 100%)' : ''}`, N(elig.filter((p) => p.correct / p.scored >= lo && p.correct / p.scored < hi).length)])));
// split-half: activity 1 vs activity 2 share correct
const pairs = P.filter((p) => p.a1[0] >= 3 && p.a2[0] >= 3).map((p) => [p.a1[1] / p.a1[0], p.a2[1] / p.a2[0]]);
const corr = (xy) => { const n = xy.length, mx = xy.reduce((s, [x]) => s + x, 0) / n, my = xy.reduce((s, [, y]) => s + y, 0) / n; let sxy = 0, sxx = 0, syy = 0; for (const [x, y] of xy) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; } return sxy / Math.sqrt(sxx * syy); };
const rr = corr(pairs);
T.push(`\nActivity 1 against activity 2 (students with 3 or more scored answers in each, ${N(pairs.length)}): Pearson correlation of the share correct = ${rr.toFixed(2)}. Students whose share correct differs by 0.5 or more between the two activities: ${rate(pairs.filter(([x, y]) => Math.abs(x - y) >= 0.5).length, pairs.length)}.`);

writeFileSync(join(OUT, 'tables.md'), T.join('\n') + '\n');
splice('docs/analysis/flood-data/C2-response-types.md', T.join('\n'));
// headline numbers for the document
const tot = {}; for (const x of types) if (FULLY.includes(x.q)) tot[x.type] = (tot[x.type] || 0) + 1;
writeFileSync(join(OUT, 'headline.json'), JSON.stringify({ fullyTypes: tot, profiles: P.length, students, corrA1A2: rr, pairs: pairs.length }, null, 1));
console.log(`c2: ${types.length} coded finals typed; ${P.length} student profiles; tables -> ${join(OUT, 'tables.md')}`);
