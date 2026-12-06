// Plan 015 units C0b / C1: shared loading of the data-side answer extract and aggregate-table helpers.
// Reads /Users/chaddorsey/hazbot-data/flood/analysis/c1-text/raw-answers.jsonl (written by c1-prepare.mjs).
// Nothing here writes; callers write student-level output only under .../flood/analysis/.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const REPO = join(here, '..', '..');
export const DATA = '/Users/chaddorsey/hazbot-data/flood';
export const AN = join(DATA, 'analysis');

export function loadRubrics() {
  const dir = join(here, 'rubrics');
  const out = {};
  for (const f of readdirSync(dir)) if (/^managed_interactive_\d+\.json$/.test(f)) {
    const r = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    out[r.answer_question_id] = r;
  }
  return out;
}

export const deep = (s) => { let v = s; while (typeof v === 'string') { try { v = JSON.parse(v); } catch { break; } } return v; };

// Rule for the four two-class students (ORIENTATION sections 3 and 8): their answers are genuinely split across two
// learner runs. Per student and question we keep ONE learner run: the run whose final answer was saved last (ties: the
// run with more saved versions, then run 1). That run's saved versions form the student's version sequence; the other
// run's answer to the same question is counted as "set aside" and not used. Merging the two runs' histories would make
// edits in two separate answer boxes look like revisions of one answer.
// A final answer with no history row (B0: 1,905 cohort-wide) is treated as the student's only saved version.
export function loadAnswers(filterQ) {
  const rows = readFileSync(join(AN, 'c1-text/raw-answers.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
    .filter((r) => !filterQ || filterQ(r.question_id));
  const byRun = new Map();
  for (const r of rows) {
    const k = `${r.student_id}|${r.question_id}|${r.run_n}`;
    if (!byRun.has(k)) byRun.set(k, { student_id: r.student_id, class_id: r.class_id, run_n: r.run_n, question_id: r.question_id, question_type: r.question_type, final: null, history: [] });
    const e = byRun.get(k);
    if (r.src === 'final') e.final = r; else e.history.push(r);
  }
  for (const e of byRun.values()) e.history.sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
  const byStudent = new Map();
  let setAside = 0;
  for (const e of byRun.values()) {
    const k = `${e.student_id}|${e.question_id}`;
    const cur = byStudent.get(k);
    if (!cur) { byStudent.set(k, e); continue; }
    setAside++;
    const ft = (x) => (x.final ? x.final.t : '');
    const better = ft(e) > ft(cur) || (ft(e) === ft(cur) && (e.history.length > cur.history.length || (e.history.length === cur.history.length && e.run_n < cur.run_n)));
    if (better) byStudent.set(k, e);
  }
  const items = [];
  for (const e of byStudent.values()) {
    if (!e.final) continue; // never happens in the extract (every history key has a final); kept for safety
    e.versions = e.history.length ? e.history : [e.final];
    e.noHistory = !e.history.length;
    items.push(e);
  }
  return { items, setAside, rows: rows.length };
}

export function classOfStudent(items) {
  // a student's class for stratification: the class of the learner run with the most final answers
  const cnt = new Map();
  for (const e of items) { const k = `${e.student_id}|${e.class_id}`; cnt.set(k, (cnt.get(k) || 0) + 1); }
  const best = new Map();
  for (const [k, n] of cnt) { const [s, c] = k.split('|'); const b = best.get(s); if (!b || n > b.n || (n === b.n && c < b.c)) best.set(s, { c, n }); }
  return new Map([...best].map(([s, v]) => [s, v.c]));
}

// seeded PRNG (mulberry32) so every draw is reproducible
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- simulation events and other saves per student, from B0's converted records (analysis/records/)
export const RUN_EVENTS = /^(Simulation(Started|Ended|Stopped|Restarted|Reloaded)|RainIntensityUpdated|StormDurationUpdated|StartingWaterLevelUpdated|Levee(Added|Removed)|AddRemoveLeveeMode(Enabled|Disabled)|TimeSliderChanged|SidePanelTabChanged|MapLayerChanged)$/;
let keyMap = null;
const simCache = new Map();
export function simTimes(student) {
  if (!keyMap) keyMap = new Map(readFileSync(join(AN, 'records/key.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map((l) => { const [o, s] = l.split(','); return [s, o]; }));
  if (simCache.has(student)) return simCache.get(student);
  const o = keyMap.get(String(student)); const all = [], run = [], saves = [];
  if (o && existsSync(join(AN, 'records', o, 'record.jsonl'))) {
    for (const l of readFileSync(join(AN, 'records', o, 'record.jsonl'), 'utf8').split('\n')) {
      if (!l) continue; const e = JSON.parse(l);
      if (e.kind !== 'student-event') continue;
      all.push(e.at); if (RUN_EVENTS.test(e.name)) run.push(e.at);
    }
    for (const l of readFileSync(join(AN, 'records', o, 'answers.jsonl'), 'utf8').split('\n')) { if (!l) continue; const s = JSON.parse(l); saves.push([s.at, s.questionId]); }
  }
  all.sort((a, b) => a - b); run.sort((a, b) => a - b); saves.sort((a, b) => a[0] - b[0]);
  const v = { all, run, saves }; simCache.set(student, v); return v;
}
export const anyBetween = (arr, t0, t1) => { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= t0) lo = m + 1; else hi = m; } return lo < arr.length && arr[lo] < t1; };
export const otherSaveBetween = (saves, q, t0, t1) => saves.some(([t, qq]) => t > t0 && t < t1 && qq !== q);

// The revision rule proposed for unit C3 (C1-text-sizing.md section 4): consecutive saved versions belong to one
// EPISODE unless they are separated by a pause of at least GAP_S seconds, a run-related simulation event, or a save of
// another question. The last version of an episode is its settled answer. Returns an array of episodes (arrays of the
// student-question's versions, in time order).
export const GAP_S = Number(process.env.C1_GAP_S || 120);
export function boundary(e, a, b, gapS = GAP_S) {
  const t0 = Date.parse(a.t), t1 = Date.parse(b.t); const sim = simTimes(e.student_id);
  return (t1 - t0) / 1000 >= gapS || anyBetween(sim.run, t0, t1) || otherSaveBetween(sim.saves, e.question_id, t0, t1);
}
export function episodes(e, gapS = GAP_S) {
  const vs = e.versions; const ep = [[vs[0]]];
  for (let i = 1; i < vs.length; i++) { if (boundary(e, vs[i - 1], vs[i], gapS)) ep.push([vs[i]]); else ep[ep.length - 1].push(vs[i]); }
  return ep;
}

// ---- aggregate table helpers (repository side). A header ending " (n)" marks a count column (check-no-ids.mjs).
export const N = (n) => (n >= 1 && n <= 4 ? 'fewer than 5' : String(n));
export const P = (n, d) => (!d ? '—' : n >= 1 && n <= 4 ? '—' : `${((100 * n) / d).toFixed(1)}%`);
export function table(headers, rows) {
  const L = [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`];
  for (const r of rows) L.push(`| ${r.map((c) => String(c ?? '').replace(/\|/g, '\\|')).join(' | ')} |`);
  return L.join('\n');
}
export function quartiles(xs) {
  const a = [...xs].sort((x, y) => x - y);
  if (!a.length) return [null, null, null];
  const q = (p) => { const i = (a.length - 1) * p; const lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); };
  return [q(0.25), q(0.5), q(0.75)];
}
