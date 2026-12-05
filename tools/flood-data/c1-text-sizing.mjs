#!/usr/bin/env node
// Plan 015 unit C1 (preparation) and groundwork for unit C3: build the text tables for the 38 text-coded questions and
// measure them WITHOUT coding anything.
// Writes student-level tables ONLY under /Users/chaddorsey/hazbot-data/flood/analysis/c1-text/:
//   versions.jsonl      every saved version and final answer (student, run, question, index, time, text, length, ...)
//   coding-table.jsonl  distinct normalised texts per question, with how many versions / finals / students share each
//   episodes.jsonl      each student-question's versions grouped into episodes by the revision rule (C3 groundwork)
// Writes the aggregate report docs/analysis/flood-data/C1-text-sizing.md. Never prints a text.
// Run from the repository root: node tools/flood-data/c1-text-sizing.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { loadRubrics, loadAnswers, deep, AN, REPO, N, P, table, quartiles, simTimes, anyBetween, otherSaveBetween, GAP_S } from './c1-lib.mjs';

const OUT = join(AN, 'c1-text');
mkdirSync(OUT, { recursive: true });
const rubrics = loadRubrics();
const textQs = Object.values(rubrics).filter((r) => r.tier !== 'mc-fill-in');
const textIds = new Set(textQs.map((r) => r.answer_question_id));
const { items, setAside } = loadAnswers((q) => textIds.has(q));

// ---- the revision rule's parameters (proposed for C3; see the report, section 4)
const SMALL_EDIT = 0.8;                                 // similarity (1 - Levenshtein / longer length) at or above: small edit
const SHORT = 15;                                       // "under 15 characters"
const TOK = (chars) => Math.round(chars / 4);

const dev = new Set(existsSync(join(AN, 'c0-dev/dev-students.csv'))
  ? readFileSync(join(AN, 'c0-dev/dev-students.csv'), 'utf8').split('\n').slice(1).filter(Boolean).map((l) => l.split(',')[0]) : []);

function textOf(v) {
  if (v.question_type === 'image_question') { const a = deep(v.answer_json); return a && typeof a === 'object' && a.text != null ? String(a.text) : null; }
  return v.answer_text == null ? null : String(v.answer_text);
}
const norm = (s) => (s == null ? '' : s.trim().replace(/\s+/g, ' ').toLowerCase());
const hash = (q, s) => createHash('sha1').update(`${q}\u0000${s}`).digest('hex').slice(0, 16);

function lev(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = new Int32Array(b.length + 1), cur = new Int32Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i; const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ai === b.charCodeAt(j - 1) ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[b.length];
}
function kind(a, b) { // a = previous normalised text, b = next
  if (a === b) return 'identical';
  if (a.length < b.length && b.startsWith(a)) return 'extension';
  const sim = 1 - lev(a, b) / Math.max(a.length, b.length);
  return sim >= SMALL_EDIT ? 'small-edit' : 'rewrite';
}

// ---- build
const versionsOut = [], episodesOut = [];
const coding = new Map(); // hash -> row
const Q = new Map();
for (const r of textQs) Q.set(r.answer_question_id, { r, students: 0, finals: 0, versions: 0, blankFinal: 0, shortFinal: 0, imageNoText: 0, kinds: { identical: 0, extension: 0, 'small-edit': 0, rewrite: 0 }, shortening: 0, gaps: [], pairs: 0, simAll: 0, simRun: 0, otherSave: 0, realRev: 0, studentsWithRealRev: 0, episodes: 0, distinctFinal: new Set(), distinctAll: new Set(), distinctSettled: new Set(), charsFinal: 0, charsAll: 0, charsSettled: 0, devStudents: 0, finalNorms: [], gapsG: {} });
const SENS = [30, 60, 120, 300, 600];
const SEQ = []; // per student-question: normalised texts and, per pair, gap / run event / other save
const PAIRS = []; // one per consecutive pair: gap, kind, run-related event, other save, previous text ends a sentence
const byStudentText = new Map(); // student -> normalised final text (>= 50 chars) -> set of questions
const blankByType = { open_response: [0, 0], image_question: [0, 0] }; // [blank finals, finals]
for (const e of items) {
  const s = Q.get(e.question_id); s.students++; s.finals++;
  const isDev = dev.has(String(e.student_id)); if (isDev) s.devStudents++;
  const ft = textOf(e.final); const fn = norm(ft);
  if (e.question_type === 'image_question' && ft == null) s.imageNoText++;
  if (!fn) s.blankFinal++; else if (fn.length < SHORT) s.shortFinal++;
  blankByType[e.question_type][1]++; if (!fn) blankByType[e.question_type][0]++;
  if (fn.length >= 50) { if (!byStudentText.has(e.student_id)) byStudentText.set(e.student_id, new Map()); const m = byStudentText.get(e.student_id); if (!m.has(fn)) m.set(fn, new Set()); m.get(fn).add(e.question_id); }
  const vs = e.versions.map((v, i) => { const t = textOf(v); return { i, t: Date.parse(v.t), text: t, n: norm(t) }; });
  s.versions += vs.length;
  vs.forEach((v) => versionsOut.push({ student_id: e.student_id, run_n: e.run_n, question_id: e.question_id, idx: v.i, src: e.noHistory ? 'final-only' : 'history', t: new Date(v.t).toISOString(), text: v.text, length: v.text == null ? 0 : v.text.length, dev: isDev }));
  versionsOut.push({ student_id: e.student_id, run_n: e.run_n, question_id: e.question_id, idx: 'final', src: 'final', t: e.final.t, text: ft, length: ft == null ? 0 : ft.length, dev: isDev });
  // coding table (distinct normalised texts per question; empty text never needs coding)
  const add = (n, raw, field) => {
    if (!n) return; const h = hash(e.question_id, n);
    if (!coding.has(h)) coding.set(h, { id: h, question_id: e.question_id, text: raw, norm_length: n.length, n_versions: 0, n_finals: 0, n_settled: 0, students: new Set(), dev_students: new Set() });
    const c = coding.get(h); c[field]++; c.students.add(e.student_id); if (isDev) c.dev_students.add(e.student_id);
  };
  for (const v of vs) { add(v.n, v.text, 'n_versions'); if (v.n) { s.distinctAll.add(v.n); } }
  add(fn, ft, 'n_finals'); if (fn) s.distinctFinal.add(fn);
  // consecutive pairs and episodes
  const sim = simTimes(e.student_id);
  const seq = { ns: vs.map((v) => v.n), p: [], q: e.question_id }; SEQ.push(seq);
  const ep = [[vs[0]]];
  for (let i = 1; i < vs.length; i++) {
    const a = vs[i - 1], b = vs[i]; s.pairs++;
    const k = kind(a.n, b.n); s.kinds[k]++;
    if (k !== 'identical' && b.n.length < a.n.length && a.n.startsWith(b.n)) s.shortening++;
    const gap = (b.t - a.t) / 1000; s.gaps.push(gap);
    const sa = anyBetween(sim.all, a.t, b.t), sr = anyBetween(sim.run, a.t, b.t), os = otherSaveBetween(sim.saves, e.question_id, a.t, b.t);
    if (sa) s.simAll++; if (sr) s.simRun++; if (os) s.otherSave++;
    for (const g of SENS) { const z = (s.gapsG[g] ??= { boundaries: 0 }); if (gap >= g || sr || os) z.boundaries++; }
    seq.p.push([gap, sr, os]);
    PAIRS.push({ gap, k, sr, os, endS: /[.!?]\s*$/.test(a.n), q: e.question_id, dev: isDev });
    const boundary = gap >= GAP_S || sr || os;
    if (boundary) ep.push([b]); else ep[ep.length - 1].push(b);
  }
  const settled = ep.map((x) => x[x.length - 1]);
  let rr = 0; for (let i = 1; i < settled.length; i++) if (settled[i].n && settled[i - 1].n && settled[i].n !== settled[i - 1].n) rr++; // a first fill after an empty save is not a revision
  s.realRev += rr; if (rr) s.studentsWithRealRev++; s.episodes += ep.length;
  // settled texts: the last version of every episode, plus the final
  const setTexts = new Set(settled.map((x) => x.n)); setTexts.add(fn);
  for (const n of setTexts) if (n) s.distinctSettled.add(n);
  for (const x of settled) add(x.n, x.text, 'n_settled');
  episodesOut.push({ student_id: e.student_id, run_n: e.run_n, question_id: e.question_id, dev: isDev, episodes: ep.map((x) => ({ from: new Date(x[0].t).toISOString(), to: new Date(x[x.length - 1].t).toISOString(), versions: x.length, settled_idx: x[x.length - 1].i })), real_revisions: rr });
}
for (const s of Q.values()) {
  for (const n of s.distinctFinal) s.charsFinal += n.length;
  for (const n of s.distinctAll) s.charsAll += n.length;
  for (const n of s.distinctSettled) s.charsSettled += n.length;
}
writeFileSync(join(OUT, 'versions.jsonl'), versionsOut.map((x) => JSON.stringify(x)).join('\n') + '\n');
writeFileSync(join(OUT, 'coding-table.jsonl'), [...coding.values()].map((c) => JSON.stringify({ ...c, students: c.students.size, dev_students: c.dev_students.size })).join('\n') + '\n');
writeFileSync(join(OUT, 'episodes.jsonl'), episodesOut.map((x) => JSON.stringify(x)).join('\n') + '\n');

// ---- report
const qs = [...Q.values()].sort((a, b) => (a.r.activity - b.r.activity) || (a.r.page_id < b.r.page_id ? -1 : a.r.page_id > b.r.page_id ? 1 : 0) || (a.r.answer_question_id < b.r.answer_question_id ? -1 : 1));
const sid = (q) => q.replace('managed_interactive_', '');
const sum = (f) => qs.reduce((t, s) => t + f(s), 0);
const T = {
  students: sum((s) => s.students), versions: sum((s) => s.versions), dFinal: sum((s) => s.distinctFinal.size), dAll: sum((s) => s.distinctAll.size), dSet: sum((s) => s.distinctSettled.size),
  cFinal: sum((s) => s.charsFinal), cAll: sum((s) => s.charsAll), cSet: sum((s) => s.charsSettled), pairs: sum((s) => s.pairs), realRev: sum((s) => s.realRev), withRR: sum((s) => s.studentsWithRealRev),
  blank: sum((s) => s.blankFinal), short: sum((s) => s.shortFinal), simAll: sum((s) => s.simAll), simRun: sum((s) => s.simRun), otherSave: sum((s) => s.otherSave), imgNoText: sum((s) => s.imageNoText), episodes: sum((s) => s.episodes),
};
const K = ['identical', 'extension', 'small-edit', 'rewrite']; const KT = Object.fromEntries(K.map((k) => [k, sum((s) => s.kinds[k])]));
const allGaps = qs.flatMap((s) => s.gaps);
const fmtQ = (q) => q.map((v) => (v == null ? '' : v < 60 ? `${v.toFixed(0)} s` : v < 3600 ? `${(v / 60).toFixed(1)} min` : v < 86400 ? `${(v / 3600).toFixed(1)} h` : `${(v / 86400).toFixed(1)} d`));
const hist = [[0, 5], [5, 15], [15, 30], [30, 60], [60, 120], [120, 300], [300, 900], [900, 3600], [3600, 86400], [86400, Infinity]];
const hl = (lo, hi) => `${lo < 60 ? lo + ' s' : lo < 3600 ? lo / 60 + ' min' : lo < 86400 ? lo / 3600 + ' h' : lo / 86400 + ' d'} to ${hi === Infinity ? 'more' : hi < 60 ? hi + ' s' : hi < 3600 ? hi / 60 + ' min' : hi < 86400 ? hi / 3600 + ' h' : hi / 86400 + ' d'}`;
const devN = new Set(items.filter((e) => dev.has(String(e.student_id))).map((e) => e.student_id)).size;

const L = [];
L.push('# C1, text sizing and preparation for model coding (no answer coded)');
L.push('');
L.push(`Plan 015, unit C1 (preparation) and groundwork for unit C3, run 2026-12-05 by the C0b/C1 agent (Claude Opus 5.5) in worktree \`~/.hazbot-worktrees/claims-map\`, branch \`flood-chooser\`. **Generated** by \`tools/flood-data/c1-text-sizing.mjs\`; do not edit by hand. Aggregates only: no student id, no class id, **no student text**; a count of 1 to 4 is written "fewer than 5"; a column whose header ends in " (n)" is a count column. All numbers are **measured** (string comparison, lengths and times; nothing here reads meaning). The revision rule of section 4 is **inferred** (a proposal with its thresholds), measured only in how many revisions it yields.`);
L.push('');
L.push('## Method');
L.push('');
L.push(`- **Questions:** the 38 open-response and image rubrics (21 tier 1, 11 tier 2, 6 optional). Image questions: the text typed with the drawing (\`answer.text\`); a version with no text field counts as empty.`);
L.push(`- **Data:** \`a.answers\` and \`a.history\` for the cohort (\`tools/flood-data/c1-answers.sql\` via \`c1-prepare.mjs\`). Versions ordered by \`created_at\`; a final with no history row is its own single version. Final answers equal the last saved version's text in every case with history except fewer than 20 (measured 18 of 19,462 across the 66 coded questions, where the final equals an earlier version).`);
L.push(`- **Two-class students:** per question, the learner run whose final was saved last; ${N(setAside)} student-question answers from their other run are set aside (as in C1-keyed-items.md).`);
L.push(`- **Normalised text** (for matching only): trimmed, whitespace runs collapsed to one space, lower-cased. Coders receive the original text of one representative per distinct normalised text.`);
L.push(`- **Consecutive versions** (each student-question's saved versions in time order): (a) identical: normalised texts equal; (b) extension: the earlier text is a strict prefix of the later; (c) small edit: otherwise, similarity at least ${SMALL_EDIT} where similarity = 1 − Levenshtein distance / length of the longer text (so at most a fifth of the characters changed); (d) rewrite: the rest.`);
L.push(`- **Simulation events between versions:** B0's converted records (\`analysis/records/\`, joined by student through \`key.csv\`): any \`student-event\` on any of the nine Flood Explorer placements with a time strictly between the two saves; and, separately, a **run-related** event (start, stop, end, restart, reload, a setting changed, a levee, the time slider, a side-panel tab, a map layer: everything except pointer movement and map clicks). **Another question saved between:** a save of any other question by the same student in B0's sidecar (a sign of leaving the answer and coming back).`);
L.push(`- Development students (${N(devN)} of the 308; \`analysis/c0-dev/dev-students.csv\`, unit C0b) are included in these sizes; they are flagged in the data-side tables so C1 can exclude them from the reliability sample.`);
L.push('');
L.push('## 1. Totals');
L.push('');
L.push(table(['Measure', 'value'], [
  ['questions', 38],
  ['student-question finals (n)', N(T.students)],
  ['saved versions, incl. finals with no history (n)', N(T.versions)],
  ['consecutive version pairs (n)', N(T.pairs)],
  ['distinct normalised texts among finals (n)', N(T.dFinal)],
  ['distinct normalised texts over all versions (n)', N(T.dAll)],
  [`distinct texts over finals plus episode ends (rule of section 4, gap ${GAP_S} s) (n)`, N(T.dSet)],
  ['characters, distinct finals', T.cFinal], ['est. tokens, distinct finals (chars / 4)', TOK(T.cFinal)],
  ['characters, distinct all versions', T.cAll], ['est. tokens, distinct all versions', TOK(T.cAll)],
  ['characters, distinct finals + episode ends', T.cSet], ['est. tokens, distinct finals + episode ends', TOK(T.cSet)],
  ['finals blank or whitespace-only (n)', N(T.blank)], ['finals blank %', P(T.blank, T.students)],
  ['finals non-blank but under 15 characters (n)', N(T.short)], ['finals under 15 characters %', P(T.short, T.students)],
  ['image finals with no text field at all (n)', N(T.imgNoText)],
]));
L.push('');
L.push(`Consecutive pairs by kind (denominator ${T.pairs}): identical ${N(KT.identical)} (${P(KT.identical, T.pairs)}), extension ${N(KT.extension)} (${P(KT.extension, T.pairs)}), small edit ${N(KT['small-edit'])} (${P(KT['small-edit'], T.pairs)}), rewrite ${N(KT.rewrite)} (${P(KT.rewrite, T.pairs)}). Pairs where the later text is a strict prefix of the earlier (a deletion from the end), counted inside small edit or rewrite: ${N(sum((s) => s.shortening))}.`);
L.push('');
L.push(`Blank or whitespace-only finals by type: open response ${N(blankByType.open_response[0])} of ${blankByType.open_response[1]} (${P(blankByType.open_response[0], blankByType.open_response[1])}); image questions ${N(blankByType.image_question[0])} of ${blankByType.image_question[1]} (${P(blankByType.image_question[0], blankByType.image_question[1])}), almost all of them a drawing with no text field (status image-text-absent, never coded).`);
L.push('');
{
  const shared = [...coding.values()].filter((c) => c.norm_length >= 50 && c.n_finals && c.students.size >= 2);
  const sharedStudents = shared.reduce((t, c) => t + c.students.size, 0);
  let crossQ = 0, crossStudents = 0; for (const m of byStudentText.values()) { let any = false; for (const qset of m.values()) if (qset.size > 1) { crossQ++; any = true; } if (any) crossStudents++; }
  L.push(`Identical texts (C0b found general or pasted text in the development sample; measured here on string identity only, which says nothing about who wrote them): ${N(shared.length)} distinct final texts of 50 characters or more are shared by two or more students (${N(sharedStudents)} student-answers in all); ${N(crossQ)} final texts of 50 characters or more appear, word for word after normalising, as one student's final answer to two or more of these questions (${N(crossStudents)} students). Identical texts are coded once (section 6), so these cost nothing extra.`);
}
L.push('');
L.push(`Time between consecutive versions, all pairs: quartiles ${fmtQ(quartiles(allGaps)).join(', ')}.`);
L.push('');
L.push(table(['gap', 'pairs (n)', '%'], hist.map(([lo, hi]) => { const n = allGaps.filter((g) => g >= lo && g < hi).length; return [hl(lo, hi), N(n), P(n, allGaps.length)]; })));
L.push('');
L.push(`Pairs with any simulation event between them: ${N(T.simAll)} (${P(T.simAll, T.pairs)}); with a run-related event: ${N(T.simRun)} (${P(T.simRun, T.pairs)}); with another question saved between: ${N(T.otherSave)} (${P(T.otherSave, T.pairs)}).`);
L.push('');
L.push('## 2. Per question: answers and versions');
L.push('');
L.push(table(['Q', 'page', 'type', 'students with a final (n)', 'versions (n)', 'distinct finals (n)', 'distinct all versions (n)', 'blank finals (n)', 'finals under 15 chars (n)', 'identical', 'extension', 'small edit', 'rewrite'],
  qs.map((s) => [sid(s.r.answer_question_id), s.r.page_id, s.r.type === 'image_question' ? 'image' : 'open', N(s.students), N(s.versions), N(s.distinctFinal.size), N(s.distinctAll.size), N(s.blankFinal), N(s.shortFinal), ...K.map((k) => P(s.kinds[k], s.pairs))])));
L.push('');
L.push('The four kind columns are shares of the question\'s consecutive version pairs (its versions minus its students, roughly).');
L.push('');
L.push('## 3. Per question: time gaps, simulation between versions, and real revisions');
L.push('');
L.push(table(['Q', 'pairs (n)', 'gap q1', 'gap median', 'gap q3', 'any sim event between (n)', 'run-related event between (n)', 'other question saved between (n)', 'episodes (n)', 'real revisions (n)', 'students with one or more (n)'],
  qs.map((s) => { const g = fmtQ(quartiles(s.gaps)); return [sid(s.r.answer_question_id), N(s.pairs), ...g, N(s.simAll), N(s.simRun), N(s.otherSave), N(s.episodes), N(s.realRev), N(s.studentsWithRealRev)]; })));
L.push('');
L.push(`Overall: ${N(T.realRev)} real revisions under the proposed rule (gap ${GAP_S} s), in ${N(T.withRR)} student-question answers of ${T.students}.`);
L.push('');
// ---- section 4: the revision rule
const rrAt = (G) => { let n = 0, items = 0; for (const x of SEQ) { const set = []; let cur = x.ns[0]; for (let i = 1; i < x.ns.length; i++) { const [gap, sr, os] = x.p[i - 1]; if (gap >= G || sr || os) { set.push(cur); } cur = x.ns[i]; } set.push(cur); let r = 0; for (let i = 1; i < set.length; i++) if (set[i] && set[i - 1] && set[i] !== set[i - 1]) r++; n += r; if (r) items++; } return [n, items]; };
const GB = [[0, 15], [15, 30], [30, 60], [60, 120], [120, 300], [300, 900], [900, 3600], [3600, Infinity]];
L.push('## 4. Telling a revision from typing in progress (groundwork for C3; the rule is a proposal)');
L.push('');
L.push('How consecutive versions change, by the time between them (all pairs; denominators in the first column). "Left the answer" = a run-related simulation event or a save of another question lies between the two saves.');
L.push('');
L.push(table(['gap', 'pairs (n)', 'identical', 'extension', 'small edit', 'rewrite', 'left the answer (n)', 'left %'], GB.map(([lo, hi]) => { const xs = PAIRS.filter((p) => p.gap >= lo && p.gap < hi); const c = (f) => xs.filter(f).length; const left = c((p) => p.sr || p.os); return [hl(lo, hi), N(xs.length), P(c((p) => p.k === 'identical'), xs.length), P(c((p) => p.k === 'extension'), xs.length), P(c((p) => p.k === 'small-edit'), xs.length), P(c((p) => p.k === 'rewrite'), xs.length), N(left), P(left, xs.length)]; })));
L.push('');
const within = PAIRS.filter((p) => !(p.gap >= GAP_S || p.sr || p.os));
const byGapOnly = PAIRS.filter((p) => p.gap >= GAP_S && !p.sr && !p.os);
const rw = within.filter((p) => p.k === 'rewrite').length;
const gapOnlyExtNoEnd = byGapOnly.filter((p) => p.k === 'extension' && !p.endS).length;
L.push('**Proposed rule (inferred; thresholds stated).** Two consecutive saved versions of one answer belong to the same **episode** unless (1) at least ' + GAP_S + ' seconds separate them, or (2) a run-related simulation event on any Flood Explorer placement lies between them, or (3) the student saved an answer to another question between them. The last version of each episode is that episode\'s **settled answer**. A **real revision** is a change of normalised text between the settled answers of two consecutive episodes, both non-empty (a first fill after an empty save is not a revision). Everything inside an episode is treated as typing in progress and is not coded separately.');
L.push('');
L.push('Why these thresholds (measured above): below 15 s about 1% of pairs, and from 15 to 30 s about 4%, have the student leaving the answer and most changes are extensions (typing that the autosave caught mid-sentence); from 2 minutes on, the share that left the answer rises steeply, and beyond 5 minutes most did. ' + GAP_S + ' s is where a pause is long enough that the student has usually stopped typing; the events catch the shorter returns after a run or another question.');
L.push('');
L.push(`Under the rule: ${N(T.realRev)} real revisions in ${N(T.withRR)} of ${T.students} student-question answers (${P(T.withRR, T.students)}); ${N(T.episodes)} episodes in all. Per question in section 3.`);
L.push('');
L.push('Known error cases of the rule (measured where possible):');
L.push('');
L.push(`- **Rewrites inside an episode** (missed revisions): ${N(rw)} of ${within.length} within-episode pairs (${P(rw, within.length)}) change most of the text (similarity under 0.8) without a pause or event between; what they are (retyping, pasting, deleting) is not measured here. The rule keeps only the episode's last version, so an intermediate text is never coded. Small edits can also flip meaning (in the development sample, fewer than 5 cases where one word, the name of a gauge or place, changed); those are coded correctly only if they survive to the episode's end.`);
L.push(`- **Long pauses inside one sentence** (false revisions): ${N(byGapOnly.length)} pairs become boundaries on the pause alone (no event, no other save); ${N(gapOnlyExtNoEnd)} of them are extensions of a text that did not end a sentence, the pattern of a student who stopped mid-thought and resumed. These are counted as real revisions only when the settled texts differ, so each would add one extra coded version, not a wrong code.`);
L.push('- **Clocks:** pauses are measured on the server\'s save times; events on the client clock (A0: 96.9% of events within 5 s of the server). An event within seconds of a save can fall on the wrong side.');
L.push('- **Not used:** `focus in` / `focus out` log events (plan C3 names them) carry no question id (ORIENTATION section 6) and were not joined here; C3 may add them through `interactive_id` to tighten the rule.');
L.push('');
L.push('Sensitivity of the real-revision count to the pause threshold (events and other saves always count):');
L.push('');
L.push(table(['pause threshold G', 'real revisions (n)', 'answers with one or more (n)'], SENS.map((g) => { const [n, it] = rrAt(g); return [`${g} s`, N(n), N(it)]; })));
L.push('');
L.push(`Sensitivity of the boundary count to the gap threshold (boundaries = pairs with a gap at least G, or a run-related event, or another question saved between; denominator ${T.pairs} pairs):`);
L.push('');
L.push(table(['G', 'boundaries (n)', '% of pairs'], SENS.map((g) => { const n = sum((s) => s.gapsG[g]?.boundaries || 0); return [`${g} s`, N(n), P(n, T.pairs)]; })));
L.push('');
L.push('## 5. Coding cost options for C1');
L.push('');
// ---- section 5: options
const schemeChars = readFileSync(join(REPO, 'tools/flood-data/rubrics/SCHEME.md'), 'utf8').length;
const rubricChars = (q) => readFileSync(join(REPO, 'tools/flood-data/rubrics', `${q}.json`), 'utf8').length;
const BATCH = 20, OUT_TOK = 150, INSTR = 1000;
const devTexts = { final: 0, set: 0, all: 0 };
for (const c of coding.values()) { if (c.dev_students.size === c.students.size) { if (c.n_finals) devTexts.final++; if (c.n_settled || c.n_finals) devTexts.set++; devTexts.all++; } }
const opt = (label, key, cKey) => {
  let texts = 0, tokText = 0, calls = 0, over = 0;
  for (const s of qs) { const n = s[key].size; const ch = s[cKey]; texts += n; tokText += TOK(ch); const k = Math.ceil(n / BATCH); calls += k; over += k * (TOK(schemeChars) + TOK(rubricChars(s.r.answer_question_id)) + INSTR); }
  const second = Math.round(texts * 0.15);
  const secTok = Math.round(tokText * 0.15), secCalls = Math.ceil(calls * 0.15), secOver = Math.round(over * 0.15);
  return { label, texts, tokText, calls, over, out: texts * OUT_TOK, second, secTok, secCalls, secOver, secOut: second * OUT_TOK };
};
const OPTS = [opt('A. Finals only', 'distinctFinal', 'charsFinal'), opt('B. Finals plus the settled answer of every episode (section 4 rule)', 'distinctSettled', 'charsSettled'), opt('C. Every saved version', 'distinctAll', 'charsAll')];
L.push(`Each option codes distinct normalised texts (identical texts once), first pass on all of them, second independent pass on a random 15% for agreement (plan C1). Token estimates are characters / 4. **Answer-text tokens** count only the answers; **with overheads** adds, per call, SCHEME.md (${TOK(schemeChars)} tokens), the question's rubric JSON (its size / 4, 2,000 to 5,000 tokens) and ${INSTR} tokens of instructions, with ${BATCH} answers per call, and ${OUT_TOK} output tokens per coded answer (one compact coding record). These are assumptions for planning, stated so they can be changed; no model has been called and nothing has been spent. The per-call overhead (scheme, rubric, instructions) is the same for every call on one question, so it dominates the input and is the part a prompt cache would serve; the answer text itself is under a tenth of the input in every option.`);
L.push('');
L.push(table(['Option', 'texts, pass 1 (n)', 'answer tokens, pass 1', 'calls, pass 1 (n)', 'input tokens with overheads, pass 1', 'output tokens, pass 1', 'texts, pass 2 on 15% (n)', 'input tokens with overheads, pass 2', 'output tokens, pass 2', 'total input', 'total output'],
  OPTS.map((o) => [o.label, N(o.texts), o.tokText, N(o.calls), o.tokText + o.over, o.out, N(o.second), o.secTok + o.secOver, o.secOut, o.tokText + o.over + o.secTok + o.secOver, o.out + o.secOut])));
L.push('');
L.push(`Development students: ${N(devTexts.final)} distinct final texts belong only to development students; they are coded in pass 1 like the rest but are never drawn into the 15% reliability sample (C0b).`);
L.push('');
L.push('- **A, finals only.** Enough for C1\'s distributions, C2\'s response types and D1. C3 gets no codes for revisions: only their timing and string kind (section 4), so "what changed in the student\'s thinking between versions" cannot be answered.');
L.push('- **B, finals plus settled episode answers.** About ' + P(OPTS[1].texts - OPTS[0].texts, OPTS[0].texts) + ' more texts than A. Every real revision (section 4) gets both sides coded, which is what C3 needs (the change in codes across a revision, by what happened between). Typing states are not coded.');
L.push('- **C, every saved version.** About ' + (OPTS[2].texts / OPTS[0].texts).toFixed(1) + ' times A. Most of the extra texts are half-typed states (section 1: 58% of consecutive pairs are extensions, most within seconds); coding them costs the most and adds noise (a half sentence coded as a claim stated or not).');
L.push('');
L.push('**Recommendation: B.** It costs little more than A and is the only option that lets C3 measure revisions as the plan asks. If C3\'s rule is later tightened with focus events, the extra settled texts can be coded then (the coding table keeps every distinct text). Questions whose development answers had no text at all (22394: every development answer was a drawing without text) can be dropped from model coding with no loss.');
L.push('');
L.push('## 6. Where the tables are (data side only)');
L.push('');
L.push('- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/versions.jsonl`: one line per saved version and per final (student, run, question, index, time, text, length, development flag).');
L.push('- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/coding-table.jsonl`: one line per distinct normalised text per question: an opaque text id, one original text, its normalised length, how many versions, finals and episode ends share it, how many students, how many of them development students. Identical texts are coded once; codes are joined back through the normalised text.');
L.push('- `/Users/chaddorsey/hazbot-data/flood/analysis/c1-text/episodes.jsonl`: each student-question\'s episodes under the rule of section 4 and its count of real revisions.');
L.push('');
L.push('## 7. Known weaknesses');
L.push('');
L.push('- Normalisation does not merge texts that differ by punctuation or spelling; the distinct counts are an upper bound on what a coder must read. A looser key (punctuation stripped) would merge more, at the risk of merging answers that differ in meaning by a negation sign or a number.');
L.push('- Token estimates are characters / 4 for the answer text only; the rubric, instructions and the coder\'s output are added in section 5 as separate, stated assumptions.');
L.push('- Simulation events come from B0\'s records, which hold only the nine Flood Explorer placements; a visit to a Lab water model page, a video or another page between saves is seen only through "another question saved between".');
L.push('- The client clock (record `at`) and the server\'s `created_at` (history) are compared directly; A0 found 96.9% of events within 5 s of the server, so a boundary decided by an event within seconds of a save can be wrong.');
const md = L.join('\n') + '\n';
const stats = { GAP_S, T, KT, perQ: qs.map((s) => ({ q: sid(s.r.answer_question_id), tier: s.r.tier, students: s.students, versions: s.versions, dFinal: s.distinctFinal.size, dAll: s.distinctAll.size, dSet: s.distinctSettled.size, cFinal: s.charsFinal, cAll: s.charsAll, cSet: s.charsSettled, realRev: s.realRev, devStudents: s.devStudents })) };
writeFileSync(join(OUT, 'sizing-stats.json'), JSON.stringify(stats, null, 1));
writeFileSync(join(REPO, 'docs/analysis/flood-data/C1-text-sizing.md'), md);
console.log(JSON.stringify({ GAP_S, ...T, KT }, null, 0));
