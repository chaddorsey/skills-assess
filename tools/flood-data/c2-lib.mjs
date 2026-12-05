// Plan 015 units C2, C3, D1, D2, B4b: shared loaders and helpers over the coded answers (no answer text is read here).
// Reads only data-side files under /Users/chaddorsey/hazbot-data/flood/analysis/ and repository rubrics / maps.
// Student-level results go to analysis/<unit>-out/ only; repository output is aggregates (N() prints 1..4 as
// "fewer than 5"; a rate whose numerator or denominator is 1..4 is not printed).
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AN, REPO, N, table } from './c1-lib.mjs';
export { AN, REPO, N, table };

// ---------------------------------------------------------------- coverage of the coding (plan 015, "Coding held part-way")
export const FULLY = ['22247', '22250', '22255', '22256', '22258', '22260', '22268', '22269', '22276', '22293', '22301', '22305',
  '22320', '22355', '22357', '22360', '22362'];
export const PARTLY = ['22295', '22361', '22327', '22358', '22326', '22332', '22348', '22329', '22367', '22379', '22370', '22376',
  '22384', '22390', '22368', '22392', '22393', '22397', '22403'];
export const NOT_STARTED = ['22381'];
// questions whose two-pass agreement has been measured (C1-pilot2-agreement.md; plan "Coding held part-way")
export const AGREEMENT_MEASURED = ['22268', '22293', '22295', '22327', '22358', '22376'];
export const status = (q) => (FULLY.includes(q) ? 'fully' : PARTLY.includes(q) ? 'partly' : NOT_STARTED.includes(q) ? 'not coded' : 'n/a');
export const qid = (q) => String(q).replace('managed_interactive_', '');
export const FE_PAGES = ['a1p7', 'a2p1', 'a2p6', 'a3p4', 'a4p5', 'a4p7', 'a5p2', 'a5p4', 'a5p5'];
export const LAB_PAGES = ['a2p5', 'a3p2'];

// ---------------------------------------------------------------- rubrics, aliases, page order
const RUB = join(REPO, 'tools/flood-data/rubrics');
const aliases = JSON.parse(readFileSync(join(RUB, 'prov-aliases.json'), 'utf8')).aliases;
export const alias = (id) => (aliases[id] ? aliases[id].id : id);
const rubCache = new Map();
export function rubric(q) {
  q = qid(q);
  if (!rubCache.has(q)) {
    const f = join(RUB, `managed_interactive_${q}.json`);
    rubCache.set(q, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
  }
  return rubCache.get(q);
}
export const candidateClaims = (q) => (rubric(q)?.claims || []).map((c) => alias(c.id || c.claim));
export const pageOf = (q) => rubric(q)?.page_id;
export const placementOf = (q) => rubric(q)?.placement || null; // {relation, page_id}
export const pageOrder = (p) => { const m = /^a(\d+)p(\d+)$/.exec(p || ''); return m ? Number(m[1]) * 100 + Number(m[2]) : null; };
export const ACT = (q) => Number((pageOf(q) || 'a0').slice(1, 2));

// ---------------------------------------------------------------- merged codes (C1)
export function loadCodes() {
  const rows = readFileSync(join(AN, 'codes/merged/answer-codes.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  for (const r of rows) {
    r.q = qid(r.question_id);
    r.coded = r.code_source !== 'missing' && !!r.codes;
    r.empty = r.code_source === 'auto-blank' || r.code_source === 'auto-image-text-absent';
    r.ms = Date.parse(r.t);
    if (r.codes && r.codes.claims) {
      const c = {}; for (const [k, v] of Object.entries(r.codes.claims)) c[alias(k)] = v; r.codes.claims = c;
    }
  }
  return rows;
}
export const isSubst = (c) => !!c && (c.response_status === 'substantive' || (c.response_status === 'non-english' && c.correctness !== 'cannot-tell'));
export const EVID = { 'cites-comparison': 3, 'cites-own-run': 2, 'cites-given-material': 1, 'mechanism-only': 0, 'assertion-only': 0, none: 0 };
export const CORR = { incorrect: 0, 'partially-correct': 1, correct: 2 };
export const namedMisc = (c) => (c?.misconceptions || []).filter((m) => m !== 'other-wrong-idea');

/** Coverage line for a question over final answers: students answered, with text, with text and coded. */
export function coverage(rows, q) {
  const f = rows.filter((r) => r.q === q && r.role === 'final');
  const withText = f.filter((r) => !r.empty);
  const codedText = withText.filter((r) => r.coded);
  return { q, status: status(q), finals: f.length, withText: withText.length, codedText: codedText.length, codedAll: f.filter((r) => r.coded).length };
}
export const covCell = (c) => `${c.status}; ${N(c.codedText)} of ${N(c.withText)} with text`;

// ---------------------------------------------------------------- rates with a Wilson interval
export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null];
  const p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [(c - h) / d, (c + h) / d];
}
const pct = (x) => `${Math.max(0, Math.min(100, Math.round(100 * x)))}%`;
/** "k of n = p% (lo-hi%)", suppressed when k or n is 1..4 (or n-k is 1..4 while n is small enough to recover k). */
export function rate(k, n) {
  if (!n) return '—';
  if (n >= 1 && n <= 4) return 'n fewer than 5';
  if (k >= 1 && k <= 4) return `fewer than 5 of ${n}`;
  if (n - k >= 1 && n - k <= 4) return `all but fewer than 5 of ${n}`; // the complement is a cell too
  const [lo, hi] = wilson(k, n);
  return `${k} of ${n} = ${(100 * k / n).toFixed(1)}% (${pct(lo)}–${pct(hi)})`;
}
export function rateShort(k, n) {
  if (!n || (n >= 1 && n <= 4) || (k >= 1 && k <= 4)) return '—';
  if (n - k >= 1 && n - k <= 4) return `${Math.floor((100 * (n - 4)) / n)}% or more`; // complement of 1..4 withheld
  const [lo, hi] = wilson(k, n);
  return `${(100 * k / n).toFixed(0)}% (${pct(lo)}–${pct(hi)})`;
}

// ---------------------------------------------------------------- class (for grouping checks; never printed)
let classMap = null;
export function classOf(student) {
  if (!classMap) {
    classMap = new Map(); const cnt = new Map();
    for (const l of readFileSync(join(AN, 'c1-mc/keyed.jsonl'), 'utf8').split('\n')) {
      if (!l) continue; const r = JSON.parse(l); const k = `${r.student_id}|${r.class_id}`; cnt.set(k, (cnt.get(k) || 0) + 1);
    }
    const best = new Map();
    for (const [k, n] of cnt) { const [s, c] = k.split('|'); const b = best.get(s); if (!b || n > b.n) best.set(s, { c, n }); }
    for (const [s, v] of best) classMap.set(s, v.c);
  }
  return classMap.get(String(student)) || 'unknown';
}
/** Mantel-Haenszel odds ratio of outcome y on exposure x, stratified by class; also how many classes with at least
 * `minN` units point the same way. units: [{x:bool, y:bool, s:student}] */
export function byClass(units, minN = 10) {
  const g = new Map();
  for (const u of units) { const c = classOf(u.s); if (!g.has(c)) g.set(c, []); g.get(c).push(u); }
  let num = 0, den = 0, big = 0, same = 0, opp = 0, tie = 0;
  const all = tab(units);
  const dirAll = Math.sign(all.p1 - all.p0);
  for (const us of g.values()) {
    const t = tab(us); const n = us.length;
    num += (t.a * t.d) / n; den += (t.b * t.c) / n;
    if (n >= minN && t.n1 >= 3 && t.n0 >= 3) { big++; const d = Math.sign(t.p1 - t.p0); if (d === dirAll) same++; else if (d === 0) tie++; else opp++; }
  }
  return { orMH: den && num ? num / den : null, classesCompared: big, sameDirection: same, opposite: opp, tie, crudeOR: all.b * all.c ? (all.a * all.d) / (all.b * all.c) : null };
}
function tab(us) {
  let a = 0, b = 0, c = 0, d = 0;
  for (const u of us) { if (u.x && u.y) a++; else if (u.x) b++; else if (u.y) c++; else d++; }
  return { a, b, c, d, n1: a + b, n0: c + d, p1: a + b ? a / (a + b) : 0, p0: c + d ? c / (c + d) : 0 };
}
export const fmtOR = (x) => (x == null || !isFinite(x) ? '—' : x.toFixed(2));

// ---------------------------------------------------------------- B0 records, B1 and B2 outputs (opaque ids)
let opaqueByStudent = null;
export function opaqueOf(student) {
  if (!opaqueByStudent) opaqueByStudent = new Map(readFileSync(join(AN, 'records/key.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map((l) => { const [o, s] = l.split(','); return [s, o]; }));
  return opaqueByStudent.get(String(student)) || null;
}
const recCache = new Map();
/** One student's converted record (B0): entries with seq and at (client ms); index by seq. */
export function record(student) {
  const o = opaqueOf(student); if (!o) return null;
  if (recCache.has(o)) return recCache.get(o);
  const f = join(AN, 'records', o, 'record.jsonl');
  if (!existsSync(f)) { recCache.set(o, null); return null; }
  const entries = readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const atOfSeq = new Map(entries.map((e) => [e.seq, e.at]));
  const v = { opaque: o, entries, atOfSeq };
  recCache.set(o, v); return v;
}
let b1 = null;
export function b1Student(student) {
  if (!b1) b1 = new Map(readFileSync(join(AN, 'b1-out/students.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { const x = JSON.parse(l); return [x.opaque, x]; }));
  const o = opaqueOf(student); return o ? b1.get(o) || null : null;
}
function readCsv(f) {
  const [h, ...ls] = readFileSync(f, 'utf8').split('\n').filter(Boolean);
  const H = h.split(','); return ls.map((l) => { const v = l.split(','); return Object.fromEntries(H.map((k, i) => [k, v[i]])); });
}
let b2f = null, b2t = null;
export function b2(student, page) {
  if (!b2f) {
    b2f = new Map(readCsv(join(AN, 'b2-out/features.csv')).map((r) => [`${r.opaque}|${r.page}`, r]));
    b2t = new Map(readCsv(join(AN, 'b2-out/types.csv')).map((r) => [`${r.opaque}|${r.page}`, r.type]));
  }
  const o = opaqueOf(student); if (!o) return null;
  const f = b2f.get(`${o}|${page}`); if (!f) return { type: 'no-event', f: null };
  return { type: b2t.get(`${o}|${page}`), f };
}
export const B2_NAMES = { T1: 'did not run, did not look', T2: 'looked or set up without running', T3: 'ran, no outcome seen', T4: 'designed with levees iteratively', T5: 'varied one factor, watched both', T6: 'changed several things at once', T7: 'repeated one set-up', T8: 'ran one set-up and watched it', 'no-event': 'no event on the placement' };
export const B2_ORDER = ['no-event', 'T1', 'T2', 'T3', 'T8', 'T7', 'T6', 'T5', 'T4'];
export { readCsv };

// ---------------------------------------------------------------- seen-enough groups (B1-replay.md section 2)
export const SEEN_GROUP = {
  'ST-F-004': 'A', 'ST-F-005': 'A', 'ST-F-006': 'A', 'ST-F-008': 'A', 'ST-F-014': 'A', 'ST-F-019': 'A', 'ST-F-021': 'A', 'ST-F-023': 'A',
  'ST-F-027': 'A', 'ST-F-028': 'A', 'ST-F-030': 'A', 'ST-F-031': 'A', 'ST-F-001': 'B', 'ST-F-002': 'B', 'ST-F-009': 'C', 'ST-F-032': 'C',
  'ST-F-015': 'D', 'ST-F-026': 'D', 'ST-F-010': 'E', 'ST-F-011': 'E', 'ST-F-020': 'E', 'ST-F-029': 'E',
};
// ST-F-020 and ST-F-023 have a seen-enough group but their produced heading cannot be derived by our readers under any
// lens (levees on one bank; B1-replay.md section 2), so they are not treated as revealable here.
export const NOT_DERIVABLE = ['ST-F-020', 'ST-F-023'];
export const revealable = (c) => !!SEEN_GROUP[c] && !NOT_DERIVABLE.includes(c);
/** When (client ms) a claim was first produced under a lens (B1 claimFirstProduced seq -> record at), or null. */
export function firstProducedAt(student, claim, lens = 'L3') {
  const s = b1Student(student); const r = record(student); if (!s || !r) return null;
  const seq = s.lenses?.[lens]?.claimFirstProduced?.[claim]; if (seq == null) return null;
  return r.atOfSeq.get(seq) ?? null;
}
export const producedOnPage = (student, claim, page, lens = 'L3') => !!b1Student(student)?.lenses?.[lens]?.pages?.[page]?.produced?.[claim];
export const attended = (student, claim) => (b1Student(student)?.attended?.[claim] || []).length > 0;

/** Runs on Flood Explorer placements from the record: [{page, startAt, endAt, how:'natural'|'cut'|'open', seen:{A..E}}].
 * seen = natural end (every lens reads it) or a cut whose outcome met the group's condition (B1 cuts). */
export function runs(student) {
  const r = record(student); const s = b1Student(student); if (!r) return [];
  const cutsByStart = new Map((s?.cuts || []).map((c) => [c.startedSeq, c]));
  // mirrors apps/activity/src/sims/flooding-model/run-lifecycle.ts, one tracker per page (the facts fold reads one
  // page's entries, across visits): a Start while a run is open, or after a natural end before any reset, is not a
  // new run; a reset or a non-natural end abandons the open run.
  const out = []; const T = new Map();
  const RESETS = new Set(['SimulationRestarted', 'SimulationReloaded', 'TopBarReloadButtonClicked']);
  const tr = (p) => { if (!T.has(p)) T.set(p, { open: null, finished: false }); return T.get(p); };
  const reset = (t, e) => { t.finished = false; if (t.open) { if (!t.open.endAt) t.open.endAt = e.at; t.open = null; } };
  for (const e of r.entries) {
    if (e.kind !== 'student-event') continue;
    const t = tr(e.rung);
    if (e.name === 'SimulationStarted') {
      if (t.open || t.finished) continue;
      const run = { page: e.rung, startSeq: e.seq, startAt: e.at, endAt: null, how: 'open', seen: {} };
      const c = cutsByStart.get(e.seq);
      if (c) { run.how = 'cut'; run.seen = c.seen || {}; run.endAt = r.atOfSeq.get(c.endedSeq) ?? null; }
      t.open = run; out.push(run);
    } else if (e.name === 'SimulationEnded') {
      if ((e.data?.reason || '') !== 'ByItself') { reset(t, e); continue; }
      t.finished = true;
      if (t.open) { t.open.how = 'natural'; t.open.endAt = e.at; t.open.seen = { A: true, B: true, C: true, D: true, E: true }; t.open = null; }
    } else if (RESETS.has(e.name)) reset(t, e);
  }
  return out;
}

/** Counts that partition a printed total: 1..4 -> "fewer than 5"; when exactly one cell is suppressed, the smallest
 * other cell of 5 or more is also withheld ("withheld"), so the suppressed cell cannot be recovered from the total. */
export function partition(counts) {
  const out = counts.map(N);
  const small = counts.map((c, i) => (c >= 1 && c <= 4 ? i : -1)).filter((i) => i >= 0);
  if (small.length === 1) {
    let j = -1; counts.forEach((c, i) => { if (i !== small[0] && c >= 5 && (j < 0 || c < counts[j])) j = i; });
    if (j >= 0) out[j] = 'withheld';
  }
  return out;
}

/** Replace the generated part of a repository document (between the two markers) with `body`. Only with --report. */
export function splice(docRel, body) {
  if (!process.argv.includes('--report')) return false;
  const f = join(REPO, docRel); const d = readFileSync(f, 'utf8');
  const A = '<!-- BEGIN GENERATED TABLES -->', B = '<!-- END GENERATED TABLES -->';
  const i = d.indexOf(A), j = d.indexOf(B);
  if (i < 0 || j < 0) throw new Error(`markers missing in ${docRel}`);
  writeFileSync(f, d.slice(0, i + A.length) + '\n' + body + '\n' + d.slice(j));
  return true;
}
