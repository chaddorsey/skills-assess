#!/usr/bin/env node
// Plan 015 unit C3: real revisions of coded answers (the episode rule of C1-text-sizing.md section 4), the change in
// codes, and what the student did between the two saves (B0 records, B1 cuts, page visits from c3-page-visits.sql).
// Also multiple-choice choice changes (C1-keyed-items data) against what happened between.
// Reads codes, events and times. Answer text is touched ONLY mechanically, to tell an extension from an edit or a
// rewrite between the two settled texts (prefix test and edit similarity, as C1-text-sizing.md did); no text is
// printed or written. Student-level output: analysis/c3-out/revisions.jsonl, mc-changes.jsonl. Aggregates:
// analysis/c3-out/tables.md (the source of docs/analysis/flood-data/C3-revisions.md).
// Needs analysis/c3-out/page-visits.csv: tools/flood-data/run.sh tools/flood-data/c3-page-visits.sql <that file>
//   node tools/flood-data/c3-revisions.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { AN, N, table, loadCodes, status, FULLY, PARTLY, rubric, candidateClaims, isSubst, EVID, namedMisc, rate, rateShort, pageOf, record, runs, readCsv, FE_PAGES, LAB_PAGES, SEEN_GROUP, alias, opaqueOf, partition, splice } from './c2-lib.mjs';
import { loadAnswers, episodes } from './c1-lib.mjs';

const OUT = join(AN, 'c3-out'); mkdirSync(OUT, { recursive: true });
const rows = loadCodes();

// ---------------------------------------------------------------- page visits and other saves, per student
const visits = new Map();
for (const v of readCsv(join(AN, 'c3-out/page-visits.csv'))) {
  const s = v.student_id; if (!visits.has(s)) visits.set(s, []);
  visits.get(s).push({ page: v.page, t0: Number(v.t0), t1: Number(v.t1), lab: Number(v.lab_starts) });
}
const savesCache = new Map();
function saves(student) {
  if (savesCache.has(student)) return savesCache.get(student);
  const o = opaqueOf(student); let out = [];
  if (o) { try { out = readFileSync(join(AN, 'records', o, 'answers.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { const x = JSON.parse(l); return [x.at, x.questionId.replace('managed_interactive_', '')]; }); } catch { out = []; } }
  savesCache.set(student, out); return out;
}
const ATTEND = new Set(['TimeSliderChanged', 'SidePanelTabChanged', 'MapLayerChanged', 'SimulationStopped']);

/** What the student did between two saves (t0, t1 in ms) of question q carrying claims. */
export function between(student, q, claims, t0, t1) {
  const rec = record(student); const page = pageOf(q);
  const ev = rec ? rec.entries.filter((e) => e.kind === 'student-event' && e.at > t0 && e.at < t1) : [];
  const rs = runs(student).filter((r) => r.startAt > t0 && r.startAt < t1);
  const groups = [...new Set(claims.map((c) => SEEN_GROUP[c]).filter(Boolean))];
  const seenRun = rs.filter((r) => groups.some((g) => r.seen[g]));
  const vs = (visits.get(String(student)) || []).filter((v) => v.t0 < t1 && v.t1 > t0);
  const lab = vs.some((v) => LAB_PAGES.includes(v.page));
  const otherPage = vs.some((v) => v.page !== page && !FE_PAGES.includes(v.page) && !LAB_PAGES.includes(v.page)) || saves(student).some(([t, qq]) => t > t0 && t < t1 && qq !== q);
  let cat;
  if (rs.length) cat = 'new runs';
  else if (ev.length) cat = 'Flood Explorer visit, no run';
  else if (lab) cat = 'Lab-model visit';
  else if (otherPage) cat = 'another page or question';
  else cat = 'nothing recorded';
  return {
    cat, runs: rs.length, runsOwnPage: rs.filter((r) => r.page === page).length, seenEnough: groups.length ? seenRun.length > 0 : null,
    seenEnoughOwnPage: groups.length ? seenRun.some((r) => r.page === page) : null, natural: rs.filter((r) => r.how === 'natural').length,
    attended: ev.some((e) => ATTEND.has(e.name)), lab, otherPage, gapS: (t1 - t0) / 1000,
  };
}
export const CATS = ['nothing recorded', 'another page or question', 'Lab-model visit', 'Flood Explorer visit, no run', 'new runs'];

// ---------------------------------------------------------------- text keys -> normalised key (no text kept)
const normOf = new Map(); const textOf = new Map();
for (const l of readFileSync(join(AN, 'c1-batches/texts.jsonl'), 'utf8').split('\n')) {
  if (!l) continue; const t = JSON.parse(l); normOf.set(t.key, t.norm_key); textOf.set(t.key, t.text);
}
const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
function lev(a, b) {
  if (a.length > 3000 || b.length > 3000) return Math.max(a.length, b.length);
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function kind(ka, kb) {
  const a = norm(textOf.get(ka)), b = norm(textOf.get(kb));
  if (b.startsWith(a)) return 'extension';
  const sim = 1 - lev(a, b) / Math.max(a.length, b.length, 1);
  return sim >= 0.8 ? 'small edit' : 'rewrite';
}

// ---------------------------------------------------------------- code change between two code sets (SCHEME section 10)
const lvl = (c) => (c.correctness === 'off-topic-or-blank' || !isSubst(c) && c.response_status !== 'refers-elsewhere' ? 'blank' : c.correctness === 'cannot-tell' ? 'x' : { incorrect: 0, 'partially-correct': 1, correct: 2 }[c.correctness]);
export function change(A, B, claims) {
  const d = { claim: {}, flags: {} };
  for (const k of claims) {
    const a = A.claims?.[k] || 'not-addressed', b = B.claims?.[k] || 'not-addressed';
    let v = 'same';
    if (a !== b) {
      if (a === 'not-addressed') v = 'added'; else if (b === 'not-addressed') v = 'dropped';
      else if ((a === 'asserted' && b === 'denied') || (a === 'denied' && b === 'asserted')) v = 'reversed';
      else if (a === 'hedged') v = 'firmed'; else v = 'softened';
    }
    d.claim[k] = v;
  }
  const ca = lvl(A), cb = lvl(B);
  d.corr = ca === 'x' || cb === 'x' ? 'unclassifiable' : ca === 'blank' && cb === 'blank' ? 'same' : ca === 'blank' ? 'from-blank' : cb === 'blank' ? 'to-blank' : cb > ca ? 'up' : cb < ca ? 'down' : 'same';
  const ea = EVID[A.support] ?? 0, eb = EVID[B.support] ?? 0, ma = !!A.mechanism_stated, mb = !!B.mechanism_stated;
  d.support = eb > ea ? (mb < ma ? 'mixed' : 'strengthened') : eb < ea ? (mb > ma ? 'mixed' : 'weakened') : mb > ma ? 'strengthened' : mb < ma ? 'weakened' : 'same';
  const msA = new Set(namedMisc(A)), msB = new Set(namedMisc(B));
  d.miscAppeared = [...msB].some((m) => !msA.has(m)); d.miscGone = [...msA].some((m) => !msB.has(m));
  const pa = Object.values(A.completeness || {}).filter(Boolean).length, pb = Object.values(B.completeness || {}).filter(Boolean).length;
  d.compl = pb > pa ? 'more' : pb < pa ? 'fewer' : JSON.stringify(A.completeness) === JSON.stringify(B.completeness) ? 'same' : 'different';
  d.obsAdded = !A.reports_observation && !!B.reports_observation; d.obsDropped = !!A.reports_observation && !B.reports_observation;
  d.simAdded = A.names_source !== 'simulation' && B.names_source === 'simulation';
  d.mechAdded = !ma && mb; d.mechDropped = ma && !mb;
  const cv = Object.values(d.claim);
  d.claimAdded = cv.includes('added'); d.claimDropped = cv.includes('dropped'); d.claimReversed = cv.includes('reversed'); d.claimFirmSoft = cv.includes('firmed') || cv.includes('softened');
  const other = JSON.stringify([A.factors_named, A.question_fields, A.single_cause_for_multi_factor, A.names_source, A.compares_conditions, A.reports_observation, A.response_status]) !== JSON.stringify([B.factors_named, B.question_fields, B.single_cause_for_multi_factor, B.names_source, B.compares_conditions, B.reports_observation, B.response_status]);
  d.label = d.claimReversed ? 'claim-reversed' : d.claimAdded || d.claimDropped ? 'claim-added-or-dropped' : d.claimFirmSoft ? 'claim-firmed-or-softened' : d.miscAppeared || d.miscGone ? 'misconception-changed' : d.corr !== 'same' ? 'correctness-changed' : d.support !== 'same' ? 'support-changed' : d.compl !== 'same' ? 'completeness-changed' : other ? 'other-field-changed' : 'no-code-change';
  // direction (exclusive): this unit's summary of the above
  const better = d.support === 'strengthened' || (d.miscGone && !d.miscAppeared) || d.compl === 'more';
  const worse = d.support === 'weakened' || (d.miscAppeared && !d.miscGone) || d.compl === 'fewer';
  d.dir = d.corr === 'unclassifiable' ? 'unclassifiable' : d.corr === 'up' || d.corr === 'from-blank' ? 'improved' : d.corr === 'down' || d.corr === 'to-blank' ? 'worsened'
    : better && !worse ? 'improved' : worse && !better ? 'worsened' : better && worse ? 'mixed' : d.claimAdded || d.claimDropped || d.claimReversed || d.claimFirmSoft ? 'claim changed, no better or worse' : d.label === 'no-code-change' ? 'no code change' : 'other field changed only';
  return d;
}
export const DIRS = ['improved', 'worsened', 'mixed', 'claim changed, no better or worse', 'other field changed only', 'no code change', 'unclassifiable'];

// ---------------------------------------------------------------- the revisions
const by = new Map();
for (const r of rows) { if (r.role !== 'settled') continue; const k = `${r.student_id}|${r.q}`; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
const revs = []; let pairsAll = 0, pairsNonEmptyDiff = 0;
const ruleCount = {}; // per q: revisions under the rule
for (const [k, list] of by) {
  list.sort((a, b) => a.episode - b.episode);
  for (let i = 1; i < list.length; i++) {
    const A = list[i - 1], B = list[i]; pairsAll++;
    if (A.empty || B.empty || !A.text_key || !B.text_key) continue;
    if (normOf.get(A.text_key) === normOf.get(B.text_key)) continue;
    pairsNonEmptyDiff++; ruleCount[A.q] = (ruleCount[A.q] || 0) + 1;
    if (!A.coded || !B.coded) { revs.push({ s: A.student_id, q: A.q, coded: false }); continue; }
    const claims = candidateClaims(A.q);
    const btw = between(A.student_id, A.q, claims, A.ms, B.ms);
    const d = change(A.codes, B.codes, claims);
    // boundary cause, as the rule decides it
    const cause = btw.runs || (record(A.student_id)?.entries || []).some((e) => e.kind === 'student-event' && e.at > A.ms && e.at < B.ms && /^(Simulation|Rain|Storm|Starting|Levee|AddRemove|TimeSlider|SidePanel|MapLayer)/.test(e.name)) ? 'simulation event' : saves(A.student_id).some(([t, qq]) => t > A.ms && t < B.ms && qq !== A.q) ? 'another question saved' : 'pause only';
    revs.push({ s: A.student_id, q: A.q, coded: true, ...btw, cause, kind: kind(A.text_key, B.text_key), d: { dir: d.dir, label: d.label, corr: d.corr, support: d.support, claim: d.claim, obsAdded: d.obsAdded, mechAdded: d.mechAdded, simAdded: d.simAdded, miscAppeared: d.miscAppeared, miscGone: d.miscGone }, aSubst: isSubst(A.codes), bSubst: isSubst(B.codes) });
  }
}
writeFileSync(join(OUT, 'revisions.jsonl'), revs.map((x) => JSON.stringify(x)).join('\n') + '\n');

const T = []; const H = (s) => T.push(`\n${s}\n`);
const QS = [...new Set(revs.map((r) => r.q))].sort();
const coded = revs.filter((r) => r.coded);
H(`### Coverage of revisions\n\nConsecutive settled answers (episode ends) in the merged table: ${pairsAll}. Real revisions (both non-empty, normalised text differs): ${pairsNonEmptyDiff}. With both versions coded: ${coded.length}.`);
T.push(table(['Q', 'coding', 'real revisions (n)', 'both versions coded (n)', 'students with a coded revision (n)'], QS.map((q) => [q, status(q), N(ruleCount[q] || 0), N(coded.filter((r) => r.q === q).length), N(new Set(coded.filter((r) => r.q === q).map((r) => r.s)).size)])));

// ---- change flags
H('### What changed in the codes (coded revisions; flags are not exclusive)');
const fl = (set, f) => N(set.filter(f).length);
const flagRows = (label, set) => [label, N(set.length), fl(set, (r) => r.d.claimAdded || Object.values(r.d.claim).includes('added')), fl(set, (r) => Object.values(r.d.claim).includes('dropped')), fl(set, (r) => Object.values(r.d.claim).includes('reversed')),
  fl(set, (r) => r.d.corr === 'up' || r.d.corr === 'from-blank'), fl(set, (r) => r.d.corr === 'down' || r.d.corr === 'to-blank'), fl(set, (r) => r.d.corr === 'same'), fl(set, (r) => r.d.support === 'strengthened'), fl(set, (r) => r.d.support === 'weakened'), fl(set, (r) => r.d.support === 'same'), fl(set, (r) => r.d.obsAdded), fl(set, (r) => r.d.simAdded), fl(set, (r) => r.d.mechAdded), fl(set, (r) => r.d.label === 'no-code-change')];
const fh = ['', 'revisions (n)', 'claim added (n)', 'claim dropped (n)', 'claim reversed (n)', 'correctness up (n)', 'correctness down (n)', 'correctness same (n)', 'support strengthened (n)', 'support weakened (n)', 'support same (n)', 'observation added (n)', 'simulation named, added (n)', 'mechanism added (n)', 'no code change (n)'];
T.push(table(fh, [flagRows('fully coded questions', coded.filter((r) => FULLY.includes(r.q))), flagRows('partly coded questions (sample)', coded.filter((r) => PARTLY.includes(r.q))), ...QS.map((q) => flagRows(`${q} (${status(q)})`, coded.filter((r) => r.q === q)))]));

// ---- error cases of the episode rule, checked against the codes
H('### The episode rule against the codes (its error cases)');
T.push(table(['boundary decided by', 'string change', 'coded revisions (n)', 'no code change (n)', 'share with no code change'], ['pause only', 'another question saved', 'simulation event'].flatMap((c) => ['extension', 'small edit', 'rewrite'].map((k) => { const s = coded.filter((r) => r.cause === c && r.kind === k); return [c, k, N(s.length), N(s.filter((r) => r.d.label === 'no-code-change').length), rateShort(s.filter((r) => r.d.label === 'no-code-change').length, s.length)]; }))));

// ---- cross-tables
function cross(set, title) {
  H(title);
  T.push(table(['what happened between', 'revisions (n)', ...DIRS.map((d) => `${d} (n)`)], [...CATS.map((c) => { const s = set.filter((r) => r.cat === c); return [c, N(s.length), ...partition(DIRS.map((d) => s.filter((r) => r.d.dir === d).length))]; }),
    ['all', N(set.length), ...partition(DIRS.map((d) => set.filter((r) => r.d.dir === d).length))]]));
}
cross(coded.filter((r) => FULLY.includes(r.q)), '### Cross-table, fully coded questions: what happened between the two saves, by direction of change');
cross(coded.filter((r) => PARTLY.includes(r.q)), '### Cross-table, partly coded questions (random sample of texts; provisional)');
H('### Per question: what happened between (rows) and improved / worsened / no change (cells: improved · worsened · no code change · other)');
T.push(table(['Q', 'coding', ...CATS.map((c) => `${c}`)], QS.map((q) => [q, status(q), ...CATS.map((c) => { const s = coded.filter((r) => r.q === q && r.cat === c); if (!s.length) return '0'; const f = (d) => N(s.filter((r) => r.d.dir === d).length); return `${f('improved')} · ${f('worsened')} · ${f('no code change')} · ${N(s.filter((r) => !['improved', 'worsened', 'no code change'].includes(r.d.dir)).length)}`; })])));

// ---- restricted to seen-enough runs between
const se = coded.filter((r) => r.seenEnough === true);
H(`### Revisions that followed a seen-enough run (L3) for a claim the question carries\n\nOf ${coded.filter((r) => r.cat === 'new runs').length} coded revisions with new runs between the saves, ${se.length} had a run between that met the seen-enough condition of at least one claim the question carries (natural end, or a cut whose outcome met the claim's group condition, B1 section 2); ${se.filter((r) => r.seenEnoughOwnPage).length} of those on the question's own placement. Questions carrying no revealable claim are left out (seen-enough undefined).`);
T.push(table(['', 'revisions (n)', ...DIRS.map((d) => `${d} (n)`)], [
  ['new runs, seen-enough for a carried claim', N(se.length), ...DIRS.map((d) => N(se.filter((r) => r.d.dir === d).length))],
  ['new runs, none seen-enough', N(coded.filter((r) => r.cat === 'new runs' && r.seenEnough === false).length), ...DIRS.map((d) => N(coded.filter((r) => r.cat === 'new runs' && r.seenEnough === false && r.d.dir === d).length))],
  ['new runs, attended signal between', N(coded.filter((r) => r.cat === 'new runs' && r.attended).length), ...DIRS.map((d) => N(coded.filter((r) => r.cat === 'new runs' && r.attended && r.d.dir === d).length))],
  ['new runs, no attended signal', N(coded.filter((r) => r.cat === 'new runs' && !r.attended).length), ...DIRS.map((d) => N(coded.filter((r) => r.cat === 'new runs' && !r.attended && r.d.dir === d).length))],
]));
T.push('\n' + table(['questions in the seen-enough rows', 'coding', 'revisions (n)'], [...new Set(se.map((r) => r.q))].sort().map((q) => [q, status(q), N(se.filter((r) => r.q === q).length)])));
// improvement rate by category (all coded, fully + partly reported apart)
H('### Share improved, by what happened between (rates with Wilson intervals)');
T.push(table(['what happened between', 'fully coded: improved', 'fully coded: no code change', 'partly coded: improved'], [...CATS, 'new runs, seen-enough for a carried claim'].map((c) => {
  const pick = (set) => (c.startsWith('new runs, seen') ? set.filter((r) => r.seenEnough === true) : set.filter((r) => r.cat === c));
  const F = pick(coded.filter((r) => FULLY.includes(r.q))), P = pick(coded.filter((r) => PARTLY.includes(r.q)));
  return [c, rate(F.filter((r) => r.d.dir === 'improved').length, F.length), rate(F.filter((r) => r.d.dir === 'no code change').length, F.length), rate(P.filter((r) => r.d.dir === 'improved').length, P.length)];
})));

// ---------------------------------------------------------------- multiple choice: choice changes between settled answers
const mcRub = new Map();
for (const l of readFileSync(join(AN, 'c1-mc/keyed.jsonl'), 'utf8').split('\n')) { if (!l) continue; const r = JSON.parse(l); mcRub.set(`${r.student_id}|${r.question_id}`, r); }
const mcQs = [...new Set([...mcRub.values()].map((r) => r.question_id))];
const { items } = loadAnswers((q) => mcQs.includes(q));
const mc = [];
for (const e of items) {
  const k = mcRub.get(`${e.student_id}|${e.question_id}`); if (!k || !k.versions) continue;
  const vers = JSON.parse(typeof k.versions === 'string' ? k.versions : JSON.stringify(k.versions));
  if (vers.length !== e.versions.length) continue;
  const q = e.question_id.replace('managed_interactive_', ''); const r = rubric(q); if (!r || !r.options) continue;
  const claims = [...new Set(r.options.flatMap((o) => (o.indicates || []).map((x) => alias(x.id)).filter((x) => x.startsWith('ST-F-'))))];
  const eps = episodes(e);
  const settled = eps.map((ep) => ({ v: ep[ep.length - 1], i: e.versions.indexOf(ep[ep.length - 1]) }));
  for (let j = 1; j < settled.length; j++) {
    const a = vers[settled[j - 1].i], b = vers[settled[j].i];
    if (!a || !b || !a.positions?.length || !b.positions?.length) continue;
    if (JSON.stringify(a.positions) === JSON.stringify(b.positions)) continue;
    const L = { correct: 'right', incorrect: 'wrong', 'partially-correct': 'partly' };
    const dirn = a.c && b.c && L[a.c] && L[b.c] ? `${L[a.c]}→${L[b.c]}` : 'no key';
    mc.push({ s: e.student_id, q, dir: dirn, ...between(e.student_id, q, claims, Date.parse(settled[j - 1].v.t), Date.parse(settled[j].v.t)) });
  }
}
writeFileSync(join(OUT, 'mc-changes.jsonl'), mc.map((x) => JSON.stringify(x)).join('\n') + '\n');
H(`### Multiple choice and fill-in: choice changes between settled answers (same episode rule), by what happened between\n\nChoice changes between consecutive settled answers on keyed items: ${mc.length}, by ${new Set(mc.map((x) => x.s)).size} students, on ${new Set(mc.map((x) => x.q)).size} items. Fill-in items are left out (no choice set).`);
// K3 (2026-12-05): with two correct options on 22366 (reading owner-k3, c1-keyed.mjs), a change between them is
// right→right; the column appears only when such a change exists, so the table still partitions its row total.
const MD = ['wrong→right', 'partly→right', 'wrong→partly', 'right→wrong', 'right→partly', 'partly→wrong', 'wrong→wrong', 'partly→partly', ...(mc.some((x) => x.dir === 'right→right') ? ['right→right'] : []), 'no key'];
T.push(table(['what happened between', 'changes (n)', ...MD.map((d) => `${d} (n)`)], [...CATS.map((c) => { const s = mc.filter((x) => x.cat === c); return [c, N(s.length), ...MD.map((d) => N(s.filter((x) => x.dir === d).length))]; }), ['new runs, seen-enough for a claim the item indicates', N(mc.filter((x) => x.seenEnough).length), ...MD.map((d) => N(mc.filter((x) => x.seenEnough && x.dir === d).length))], ['all', N(mc.length), ...MD.map((d) => N(mc.filter((x) => x.dir === d).length))]]));
T.push('\n' + table(['item', 'changes (n)', 'wrong→right (n)', 'right→wrong (n)', 'with new runs between (n)'], [...new Set(mc.map((x) => x.q))].sort().map((q) => { const s = mc.filter((x) => x.q === q); return [q, N(s.length), N(s.filter((x) => x.dir === 'wrong→right').length), N(s.filter((x) => x.dir === 'right→wrong').length), N(s.filter((x) => x.cat === 'new runs').length)]; })));

writeFileSync(join(OUT, 'tables.md'), T.join('\n') + '\n');
splice('docs/analysis/flood-data/C3-revisions.md', T.join('\n'));
console.log(`c3: ${pairsNonEmptyDiff} real revisions, ${coded.length} coded; ${mc.length} MC choice changes; tables -> ${join(OUT, 'tables.md')}`);
