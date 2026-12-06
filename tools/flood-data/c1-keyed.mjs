#!/usr/bin/env node
// Plan 015 unit C1, key-scored part: score the 28 multiple-choice and fill-in rubrics (tools/flood-data/rubrics,
// tier mc-fill-in) on every cohort student's final answer and every saved version. No model, no judgment.
// Reads the data-side extract (c1-prepare.mjs). Writes student-level results ONLY to
// /Users/chaddorsey/hazbot-data/flood/analysis/c1-mc/, and the aggregate report docs/analysis/flood-data/C1-keyed-items.md.
// Reads choice ids and fill-in blanks only; never prints an answer. Run from the repository root:
//   node tools/flood-data/c1-keyed.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { loadRubrics, loadAnswers, deep, AN, REPO, N, P, table, quartiles, episodes, GAP_S } from './c1-lib.mjs';
const qmap = JSON.parse(readFileSync(join(REPO, 'tools/flood-data/question-map.json'), 'utf8')).questions;

const OUT = join(AN, 'c1-mc');
mkdirSync(OUT, { recursive: true });
const rubrics = loadRubrics();
const keyed = Object.values(rubrics).filter((r) => r.tier === 'mc-fill-in');
const keyedIds = new Set(keyed.map((r) => r.answer_question_id));
const { items, setAside } = loadAnswers((q) => keyedIds.has(q));
const COHORT = 308;
const LEVEL = { incorrect: 0, 'partially-correct': 1, correct: 2 };

// ---------- scoring
function choices(v) { const a = deep(v.answer_json); return a && Array.isArray(a.choice_ids) ? [...a.choice_ids].sort() : []; }
function scoreSet(r, set, accept) {
  if (!set.length) return 'off-topic-or-blank';
  const K = accept || r.options.filter((o) => o.key === 'correct').map((o) => o.option_id);
  if (!K.length) return null; // no-key item
  if (!r.multiple_answers) return set.length === 1 && K.includes(set[0]) ? 'correct' : 'incorrect';
  const hit = set.filter((c) => K.includes(c)).length;
  if (hit === K.length && set.length === K.length) return 'correct';
  return hit > 0 ? 'partially-correct' : 'incorrect';
}
const pos = (r, id) => r.options.find((o) => o.option_id === id)?.position;
// Plan 015 unit K3 (run under plan 018, 2026-12-05): the owner's ruling k3 on 22366 ("Treat as defensible",
// docs/completion/OWNER-ANSWERS-2026-12-05.md; rubric reading `owner-k3` in tools/flood-data/rubrics/content-mc.mjs):
// options 2 (Side of Retirement Village) and 3 (Both sides) correct. That reading is the one scored (`c`); the literal
// key is kept beside it (`c_key`) so the superseded figures can be shown next to the new ones.
const READ_AS = { managed_interactive_22366: { reading: 'owner-k3', positions: [2, 3], ruled: '2026-12-05' } };
for (const [q, ra] of Object.entries(READ_AS)) {
  if (!(rubrics[q]?.correctness?.readings || []).some((x) => x.id === ra.reading)) throw new Error(`${q}: the rubric has no reading ${ra.reading}`);
}
const acceptOf = (r) => (READ_AS[r.answer_question_id] ? r.options.filter((o) => READ_AS[r.answer_question_id].positions.includes(o.position)).map((o) => o.option_id) : undefined);
const keyLabel = (r, o) => (READ_AS[r.answer_question_id] ? (READ_AS[r.answer_question_id].positions.includes(o.position) ? 'correct' : 'incorrect') : o.key);

function blanks(v) {
  const a = deep(v.answer_json); const s = a && deep(a.interactiveState);
  const o = {}; for (const b of (s && s.blanks) || []) o[b.id] = String(b.response ?? '').trim().toLowerCase();
  return o;
}
function num(s) { const m = String(s || '').replace(/,/g, '').match(/-?\d+(\.\d+)?/); return m ? Number(m[0]) : null; }
const near = (x, v) => x != null && Math.abs(x - v) <= 0.1 * v;
function score22336(b) {
  const key = { '[blank-1]': 'high', '[blank-2]': 'low', '[blank-3]': 'low', '[blank-4]': 'high' };
  const vals = Object.keys(key).map((k) => b[k] || '');
  if (vals.every((x) => !x)) return { c: 'off-topic-or-blank', match: 0, other: 0 };
  const match = Object.entries(key).filter(([k, v]) => b[k] === v).length;
  const other = Object.keys(key).filter((k) => b[k] && !['high', 'low'].includes(b[k])).length;
  return { c: match === 4 ? 'correct' : match > 0 ? 'partially-correct' : 'incorrect', match, other };
}
function score22377(b, b36) {
  const x1 = num(b['[blank-1]']), x2 = num(b['[blank-2]']);
  const empty = !b['[blank-1]'] && !b['[blank-2]'];
  // carry-over check: a blank whose text equals the same blank id's text in the student's 22336 answer
  const carried = !!b36 && ['[blank-1]', '[blank-2]'].some((k) => b[k] && b[k] === b36[k]);
  const rd = (v1, v2) => (empty ? 'off-topic-or-blank' : near(x1, v1) && near(x2, v2) ? 'correct' : near(x1, v1) || near(x2, v2) ? 'partially-correct' : 'incorrect');
  const order = x1 == null || x2 == null ? 'unparsed' : x2 > x1 ? 'blank2-greater' : x1 > x2 ? 'blank1-greater' : 'equal';
  return { exemplar: rd(1800, 3250), matchTerm: rd(3250, 1800), x1, x2, order, carried, empty };
}

// ---------- per student and item
const recs = [];
const b36ByStudent = new Map();
for (const e of items) if (e.question_id.endsWith('22336')) b36ByStudent.set(e.student_id, blanks(e.final));
for (const e of items) {
  const r = rubrics[e.question_id];
  const rec = { student_id: e.student_id, class_id: e.class_id, run_n: e.run_n, question_id: e.question_id, n_versions: e.versions.length, no_history: e.noHistory };
  if (r.type === 'multiple_choice') {
    const seq = e.versions.map(choices);
    const nonEmpty = seq.filter((s) => s.length);
    const first = nonEmpty[0] || [];
    const fin = choices(e.final);
    const acc = acceptOf(r);
    const withKey = (o, set) => (acc ? { ...o, c_key: scoreSet(r, set) } : o);
    rec.first = withKey({ choices: first, positions: first.map((c) => pos(r, c)), c: scoreSet(r, first, acc) }, first);
    const settledSeq = episodes(e).map((ep) => choices(ep[ep.length - 1])).filter((x) => x.length);
    const sf = settledSeq[0] || [];
    rec.settled_first = withKey({ choices: sf, positions: sf.map((c) => pos(r, c)), c: scoreSet(r, sf, acc) }, sf);
    rec.final = withKey({ choices: fin, positions: fin.map((c) => pos(r, c)), c: scoreSet(r, fin, acc) }, fin);
    rec.versions = seq.map((s) => withKey({ positions: s.map((c) => pos(r, c)), c: scoreSet(r, s, acc) }, s));
    const distinct = new Set(nonEmpty.map((s) => s.join(',')));
    rec.ever_changed = distinct.size > 1;
    rec.final_differs_from_first = first.join(',') !== fin.join(',') && fin.length > 0 && first.length > 0;
    if (e.question_id.endsWith('22354')) {
      const te = r.options.filter((o) => [2, 3, 4].includes(o.position)).map((o) => o.option_id);
      rec.first.c_teacher_edition = scoreSet(r, first, te); rec.final.c_teacher_edition = scoreSet(r, fin, te);
    }
    if (e.question_id.endsWith('22267')) rec.final.untested_belief = rec.final.positions.includes(1);
    if (e.question_id.endsWith('22375')) rec.final.bend_fields_selected = rec.final.positions.includes(5);
  } else {
    const seq = e.versions.map(blanks);
    const fb = blanks(e.final);
    if (e.question_id.endsWith('22336')) {
      rec.versions = seq.map(score22336); rec.final = score22336(fb);
      rec.first = rec.versions.find((x) => x.c !== 'off-topic-or-blank') || rec.versions[0];
      rec.settled_first = episodes(e).map((ep) => score22336(blanks(ep[ep.length - 1]))).find((x) => x.c !== 'off-topic-or-blank') || rec.first;
      rec.final.blank_values = fb; // kept data-side only: words typed in a fill-in blank
    } else {
      const b36 = b36ByStudent.get(e.student_id);
      rec.versions = seq.map((b) => score22377(b, b36)); rec.final = score22377(fb, b36);
      rec.first = rec.versions.find((x) => !x.empty) || rec.versions[0];
      rec.settled_first = episodes(e).map((ep) => score22377(blanks(ep[ep.length - 1]), b36)).find((x) => !x.empty) || rec.first;
    }
  }
  recs.push(rec);
}
writeFileSync(join(OUT, 'keyed.jsonl'), recs.map((x) => JSON.stringify(x)).join('\n') + '\n');

// ---------- aggregate report
const byQ = new Map();
for (const x of recs) { if (!byQ.has(x.question_id)) byQ.set(x.question_id, []); byQ.get(x.question_id).push(x); }
const order = keyed.sort((a, b) => (a.activity - b.activity) || (a.page_id < b.page_id ? -1 : a.page_id > b.page_id ? 1 : 0) || (a.answer_question_id < b.answer_question_id ? -1 : 1));
const L = [];
const sid = (q) => q.replace('managed_interactive_', '');
const short = (s, n = 60) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const ind = (o) => (o.indicates || []).map((i) => `${i.id} ${i.as} (${i.strength})`).join('; ') || '—';
const dir = (a, b) => {
  if (a == null || b == null) return null;
  if (a === b) return 'same-level';
  if (b === 'correct') return 'wrong→right';
  if (a === 'correct') return 'right→wrong';
  return 'wrong→wrong';
};

const summary = [];
const superseded = []; // K3: per item read under a ruling, the literal-key figures beside the new ones
let totFirstC = 0, totFinalC = 0, totDen = 0;
const sections = [];
for (const r of order) {
  const q = r.answer_question_id; const xs = byQ.get(q) || [];
  const d = xs.length; const S = [];
  S.push(`### ${sid(q)} (${r.page_id}, ${r.type.replace('_', ' ')}${r.multiple_answers ? ', select all that apply' : ''}; correctness mode \`${r.correctness.mode}\`)`);
  S.push('');
  S.push(`Prompt (curriculum text): ${short(r.prompt, 220)}`);
  S.push('');
  S.push(`Denominator: ${N(d)} of ${COHORT} students with a final answer; ${N(xs.filter((x) => x.no_history).length)} of them have no saved version in \`history\` (the final is their only version).`);
  S.push('');
  let firstC = 0, finalC = 0, hasKey = true;
  if (r.type === 'multiple_choice') {
    const keyedOpts = r.options.filter((o) => keyLabel(r, o) === 'correct');
    hasKey = keyedOpts.length > 0;
    const rows = r.options.map((o) => {
      const f1 = xs.filter((x) => x.first.positions.includes(o.position)).length;
      const ff = xs.filter((x) => x.final.positions.includes(o.position)).length;
      return [o.position, short(o.text, 70), keyLabel(r, o) === o.key ? o.key : `${keyLabel(r, o)} (literal key: ${o.key})`, ind(o), N(f1), P(f1, d), N(ff), P(ff, d)];
    });
    const blankF = xs.filter((x) => !x.final.choices.length).length;
    rows.push(['—', '(nothing chosen)', '', '', N(xs.filter((x) => !x.first.choices.length).length), '', N(blankF), '']);
    S.push(table(['#', 'Option', 'Key', 'Indicates (rubric)', 'first version (n)', 'first %', 'final (n)', 'final %'], rows));
    S.push('');
    if (r.multiple_answers) S.push('Select-all item: an option\'s count is the students who ticked it, so a column sums to more than the denominator.');
    if (hasKey) {
      const lv = (k) => ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c) => xs.filter((x) => x[k].c === c).length);
      const a = lv('first'), b = lv('final');
      firstC = a[0]; finalC = b[0];
      S.push('');
      S.push(table(['Correctness', 'first version (n)', 'first %', 'final (n)', 'final %'],
        ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c, i) => [c, N(a[i]), P(a[i], d), N(b[i]), P(b[i], d)]).filter((row, i) => r.multiple_answers || i !== 1)));
      S.push('');
      const ch = xs.filter((x) => x.final_differs_from_first);
      const ev = xs.filter((x) => x.ever_changed).length;
      const dd = {}; for (const x of ch) { const k = dir(x.first.c, x.final.c); dd[k] = (dd[k] || 0) + 1; }
      S.push(`Changes: ${N(ev)} of ${d} students chose more than one answer across their saved versions; ${N(ch.length)} ended on a different answer from their first. Of those: wrong→right ${N(dd['wrong→right'] || 0)}, right→wrong ${N(dd['right→wrong'] || 0)}, wrong→wrong ${N(dd['wrong→wrong'] || 0)}${r.multiple_answers || READ_AS[q] ? `, other changes within the same correctness level ${N(dd['same-level'] || 0)}` : ''}. (Direction is by correctness level, first saved version against final; on a select-all item "wrong" means not exactly the keyed set.)`);
      const counts = r.options.map((o) => ({ n: xs.filter((x) => x.final.positions.includes(o.position)).length, pos: o.position, key: keyLabel(r, o) }));
      const sc = xs.filter((x) => x.settled_first.c === 'correct').length;
      if (READ_AS[q]) {
        const kc = (k) => xs.filter((x) => x[k].c_key === 'correct').length;
        const dk = {}; for (const x of ch) { const k = dir(x.first.c_key, x.final.c_key); dk[k] = (dk[k] || 0) + 1; }
        superseded.push({ q, d, reading: READ_AS[q].reading, ruled: READ_AS[q].ruled, check: !!qmap[q]?.check_answer_enabled,
          first: [kc('first'), firstC], settled: [kc('settled_first'), sc], final: [kc('final'), finalC],
          up: [dk['wrong→right'] || 0, dd['wrong→right'] || 0], down: [dk['right→wrong'] || 0, dd['right→wrong'] || 0], lateral: [dk['wrong→wrong'] || 0, dd['wrong→wrong'] || 0], same: [dk['same-level'] || 0, dd['same-level'] || 0] });
      }
      summary.push({ q, page: r.page_id, d, firstC, settledC: sc, finalC, changed: ch.length, ever: ev, up: dd['wrong→right'] || 0, down: dd['right→wrong'] || 0, lateral: dd['wrong→wrong'] || 0, modalFinal: counts.reduce((m, c) => (c.n > m.n ? c : m), { n: -1 }), check: !!qmap[q]?.check_answer_enabled });
      totFirstC += firstC; totFinalC += finalC; totDen += d;
    } else {
      const ch = xs.filter((x) => x.final_differs_from_first).length;
      S.push('');
      S.push(`No key (SCHEME section 11). ${N(xs.filter((x) => x.ever_changed).length)} of ${d} students chose more than one answer across their versions; ${N(ch)} ended on a different answer from their first.`);
    }
    // readings and derived fields
    if (q.endsWith('22354')) {
      const a = xs.filter((x) => x.first.c_teacher_edition === 'correct').length, b = xs.filter((x) => x.final.c_teacher_edition === 'correct').length;
      S.push('');
      S.push(`Second reading (\`teacher-edition\`: topography, permeability or water table acceptable): correct at first ${N(a)} (${P(a, d)}), at final ${N(b)} (${P(b, d)}) of ${d}.`);
    }
    if (READ_AS[q]) { S.push(''); S.push(`Scored under the reading \`${READ_AS[q].reading}\` (the owner's ruling of ${READ_AS[q].ruled}: options ${READ_AS[q].positions.join(' and ')} correct). The Key column gives that reading, with the literal key where it differs; the literal key's figures are in the note "Rescored ${READ_AS[q].ruled}" at the top.`); }
    if (q.endsWith('22267')) { const u = xs.filter((x) => x.final.untested_belief).length; S.push(''); S.push(`Reading \`runnable-only\`: ${N(u)} of ${d} final answers chose option 1 (a storm a2p1 does not offer), recorded as an untested belief rather than a reading of a run.`); }
    if (q.endsWith('22375')) { const u = xs.filter((x) => x.final.bend_fields_selected).length; S.push(''); S.push(`Derived \`bend_fields_selected\` (the rubric's ST-F-022 signal): ${N(u)} of ${d} final answers (${P(u, d)}) ticked Bend Fields.`); }
  } else if (q.endsWith('22336')) {
    const lv = (k) => ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c) => xs.filter((x) => x[k].c === c).length);
    const a = lv('first'), b = lv('final'); firstC = a[0]; finalC = b[0];
    S.push(table(['Correctness (four blanks: high, low, low, high)', 'first version (n)', 'first %', 'final (n)', 'final %'], ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c, i) => [c, N(a[i]), P(a[i], d), N(b[i]), P(b[i], d)])));
    S.push('');
    const perBlank = ['[blank-1]', '[blank-2]', '[blank-3]', '[blank-4]'].map((k, i) => {
      const key = ['high', 'low', 'low', 'high'][i]; const label = ['precipitation', 'level of terrain', 'permeability', 'water table'][i];
      const vals = xs.map((x) => x.final.blank_values[k] || '');
      const m = vals.filter((v) => v === key).length, opp = vals.filter((v) => v === (key === 'high' ? 'low' : 'high')).length, e = vals.filter((v) => !v).length;
      return [`${k} ${label}`, key, N(m), N(opp), N(e), N(d - m - opp - e)];
    });
    S.push(table(['Blank', 'Key', 'key word (n)', 'opposite word (n)', 'empty (n)', 'other text (n)'], perBlank));
    S.push('');
    const allOther = xs.filter((x) => x.final.other === 4).length;
    S.push(`${N(allOther)} of ${d} final answers have words other than high or low in all four blanks (other text, numbers, or words that belong to another question; see the 22377 note on carried-over blanks). The rubric does not auto-accept near-synonyms ("flat" for terrain); the other-text cells are where those would be.`);
    const ch = xs.filter((x) => x.first.c !== x.final.c); const dd = {}; for (const x of ch) { const k = dir(x.first.c, x.final.c); dd[k] = (dd[k] || 0) + 1; }
    S.push('');
    S.push(`Changes in correctness level, first non-empty version against final: ${N(ch.length)} of ${d}; wrong→right ${N(dd['wrong→right'] || 0)}, right→wrong ${N(dd['right→wrong'] || 0)}, between the two wrong levels ${N(dd['wrong→wrong'] || 0)}. (Versions of a fill-in include half-typed states, so a first version is often incomplete: see C1-text-sizing.md on telling revisions from typing.)`);
    summary.push({ q, page: r.page_id, d, firstC, settledC: xs.filter((x) => x.settled_first.c === 'correct').length, finalC, changed: ch.length, ever: ch.length, up: dd['wrong→right'] || 0, down: dd['right→wrong'] || 0, lateral: dd['wrong→wrong'] || 0, check: !!qmap[q]?.check_answer_enabled });
    totFirstC += firstC; totFinalC += finalC; totDen += d;
  } else {
    // 22377
    const f = xs.map((x) => x.final);
    const lv = (rd, arr) => ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c) => arr.filter((x) => x[rd] === c).length);
    const ex = lv('exemplar', f), mt = lv('matchTerm', f), ex1 = lv('exemplar', xs.map((x) => x.first));
    S.push(table(['Correctness at final', 'reading `exemplar` (n)', 'exemplar %', 'reading `matchTerm` (n)', 'matchTerm %', 'exemplar at first version (n)'], ['correct', 'partially-correct', 'incorrect', 'off-topic-or-blank'].map((c, i) => [c, N(ex[i]), P(ex[i], d), N(mt[i]), P(mt[i], d), N(ex1[i])])));
    S.push('');
    const q1 = quartiles(f.map((x) => x.x1).filter((v) => v != null)), q2 = quartiles(f.map((x) => x.x2).filter((v) => v != null));
    const n1 = f.filter((x) => x.x1 != null).length, n2 = f.filter((x) => x.x2 != null).length;
    S.push(table(['Blank', 'sentence', 'parsed a number (n)', 'q1', 'median', 'q3', 'within 10% of 1800 (n)', 'within 10% of 3250 (n)'], [
      ['[blank-1]', 'heavy and long', N(n1), ...q1.map((v) => Math.round(v)), N(f.filter((x) => near(x.x1, 1800)).length), N(f.filter((x) => near(x.x1, 3250)).length)],
      ['[blank-2]', 'extreme and very long', N(n2), ...q2.map((v) => Math.round(v)), N(f.filter((x) => near(x.x2, 1800)).length), N(f.filter((x) => near(x.x2, 3250)).length)],
    ]));
    S.push('');
    const ord = {}; for (const x of f) ord[x.order] = (ord[x.order] || 0) + 1;
    S.push(`Derived \`order\` at final: blank2-greater (the extreme storm flooded more: ST-F-026 asserted) ${N(ord['blank2-greater'] || 0)}, blank1-greater ${N(ord['blank1-greater'] || 0)}, equal ${N(ord.equal || 0)}, unparsed ${N(ord.unparsed || 0)}, of ${d}.`);
    const car = f.filter((x) => x.carried).length;
    S.push('');
    S.push(`**Carried-over blanks (data problem, measured):** in ${N(car)} of ${d} final answers at least one blank holds exactly the text the same student typed in the same-numbered blank of the 22336 fill-in (mostly the words high or low, which make no sense as acres). Both fill-ins name their blanks \`[blank-1]\`, \`[blank-2]\`, ..., and the stored state looks shared between them for these students. These answers are scored as they stand (mostly unparsed or incorrect under both readings); they should not be read as students' acre readings.`);
    firstC = ex1[0]; finalC = ex[0];
    const dd = {}; const chg = xs.filter((x) => x.first.exemplar !== x.final.exemplar); for (const x of chg) { const k = dir(x.first.exemplar, x.final.exemplar); dd[k] = (dd[k] || 0) + 1; }
    summary.push({ q, page: r.page_id, d, firstC, settledC: xs.filter((x) => x.settled_first.exemplar === 'correct').length, finalC, changed: chg.length, ever: chg.length, up: dd['wrong→right'] || 0, down: dd['right→wrong'] || 0, lateral: dd['wrong→wrong'] || 0, note: 'exemplar reading', check: !!qmap[q]?.check_answer_enabled });
    totFirstC += firstC; totFinalC += finalC; totDen += d;
  }
  for (const a of r.authoring_flags || []) S.push(`\n- Authoring flag from the rubric: ${a.issue}.`);
  if (r.run_dependent) S.push(`\n- Run-dependent: scored against the prescribed set-up (${r.prescribed_setup}); whether a "wrong" choice matches the student's own run is unit D1's check.`);
  S.push('');
  sections.push(S.join('\n'));
}

// pair rules (final answers)
const fin = (q) => new Map((byQ.get(`managed_interactive_${q}`) || []).map((x) => [x.student_id, x]));
const p298 = fin('22298'), p299 = fin('22299'), p246 = fin('22246'), p249 = fin('22249'), p325 = fin('22325'), p328 = fin('22328'), p366 = fin('22366'), p369 = fin('22369'), p259 = fin('22259');
const pairs = [];
{
  let same = 0, larger = 0, other = 0, den = 0;
  for (const [s, a] of p298) { const b = p299.get(s); if (!b || !a.final.choices.length || !b.final.choices.length) continue; den++;
    const A = a.final.positions.filter((p) => p !== 4), B = b.final.positions.filter((p) => p !== 4);
    if (A.sort().join() === B.sort().join()) same++; else if (B.length > A.length && A.every((p) => B.includes(p))) larger++; else other++; }
  pairs.push(['22298 with 22299 (areas flooding at low vs high water level)', `same areas chosen at both: ${N(same)} (MC-F-start-water-irrelevant shown, ST-F-011 denied); more areas at high, low set contained in high set: ${N(larger)} (ST-F-011 asserted); other: ${N(other)}`, den]);
}
{
  let cNo = 0, cYes = 0, oNo = 0, oYes = 0, den = 0;
  for (const [s, a] of p246) { const b = p249.get(s); if (!b || !a.final.choices.length || !b.final.choices.length) continue; den++;
    const C = a.final.positions[0] === 3, yes = b.final.positions[0] === 1;
    if (C && yes) cYes++; else if (C) cNo++; else if (yes) oYes++; else oNo++; }
  pairs.push(['22246 with 22249 (prediction, then "did it flood?")', `predicted C and said yes: ${N(cYes)}; predicted C and said no (pair_flag predicted-C-reported-not-flooded, inconsistent with the model): ${N(cNo)}; predicted A, B or D and said no (the expected surprise): ${N(oNo)}; predicted A, B or D and said yes: ${N(oYes)}`, den]);
}
const certCross = (pc, pk, label, field = 'c') => {
  const rows = []; const lab = ['Very certain', 'Somewhat certain', 'Somewhat uncertain', 'Very uncertain'];
  for (let i = 1; i <= 4; i++) {
    const xs = [...pc.values()].filter((x) => x.final.positions[0] === i);
    const withK = xs.map((x) => pk && pk.get(x.student_id)).filter((y) => y && y.final.choices.length);
    const c = withK.filter((y) => y.final[field] === 'correct').length;
    rows.push([lab[i - 1], N(xs.length), pk ? N(withK.length) : '', pk ? N(c) : '', pk ? P(c, withK.length) : '']);
  }
  return `**${label}**\n\n` + table(['Rating at final', 'students (n)', pk ? 'with the paired keyed item (n)' : '', pk ? 'paired item correct (n)' : '', pk ? 'correct %' : ''].filter(Boolean), rows.map((r) => (pk ? r : r.slice(0, 2))));
};

L.push('# C1, keyed items: multiple choice and fill-in scored from the key');
L.push('');
L.push('Plan 015, unit C1 (key-scored part), run 2026-12-05 by the C0b/C1 agent (Claude Opus 5.5) in worktree `~/.hazbot-worktrees/claims-map`, branch `flood-chooser`. **Generated** by `tools/flood-data/c1-keyed.mjs`; do not edit by hand. Aggregates only: no student id, no class id, no student text; a count of 1 to 4 is written "fewer than 5" and its percentage "—"; a column whose header ends in " (n)" is a count column. All numbers are **measured** (mechanical scoring by the rubric keys of `tools/flood-data/rubrics/`, no judgment).');
L.push('');
L.push('@@RESCORED@@');
L.push('');
L.push('## Method');
L.push('');
L.push(`- **Items:** the 28 rubrics of tier \`mc-fill-in\` (26 multiple choice, 2 fill-in; 3 certainty ratings and 22249 have no key). Rubric version: the C0 draft keys, unchanged by C0b (C0b revised open rubrics only).`);
L.push(`- **Data:** \`a.answers\` (final) and \`a.history\` (every saved version) through the cohort CTE (\`tools/flood-data/c1-answers.sql\`, run by \`c1-prepare.mjs\`). Only choice ids and fill-in blanks are read. Versions are ordered by \`created_at\` (the \`version\` column is 1 on every row and does not order anything).`);
L.push(`- **Denominator:** students (of ${COHORT}) with a final answer to the item, stated per item. A final with no history row counts as the student's only version.`);
L.push(`- **Two-class students** (fewer than 5 students; ORIENTATION sections 3 and 8): for each question the learner run whose final answer was saved last is used; the other run's answer to the same question is set aside (${N(setAside)} student-question answers set aside across the 28 items). Merging the two runs would make two separate answer boxes look like revisions.`);
L.push('- **The 23 older question ids** in the cohort\'s final answers (ORIENTATION section 7 says 25 for all 984 learners; A0 measured 23 for the cohort) are not among the 66 coded questions, have fewer than 5 students each and no history; they are excluded. None stands in for a keyed item here.');
L.push('- **First version:** the first saved version with something chosen (a version with nothing chosen is a cleared answer). **Final:** the final answer. **Changed:** the final differs from the first; **chose more than one:** any two versions differ.');
L.push('- **Correctness:** single answer, keyed option correct; select-all, exactly the keyed set correct, some keyed option partially-correct, none incorrect (SCHEME section 11). Items with two readings report both.');
L.push(`- Student-level output (data side only): \`/Users/chaddorsey/hazbot-data/flood/analysis/c1-mc/keyed.jsonl\`.`);
L.push('');
L.push('## 1. Headline');
L.push('');
const totSet = summary.reduce((t, s) => t + s.settledC, 0);
L.push(`Over the ${summary.length} keyed items (22377 under its \`exemplar\` reading), summing student-item pairs: **${P(totFirstC, totDen)} correct at the first saved version, ${P(totSet, totDen)} at the first settled answer, and ${P(totFinalC, totDen)} at the final** (${totFirstC}, ${totSet} and ${totFinalC} of ${totDen}). The **first settled answer** is the last version of the first episode under the revision rule of C1-text-sizing.md section 4 (a pause of ${GAP_S} s, a run-related simulation event or another question saved ends an episode); it removes the clicks of a select-all item or the half-typed blanks of a fill-in that the first saved version catches. Items with the authoring's **check-answer** button (the student can check and change until right) are marked; their movement is feedback-driven.`);
L.push('');
const srt = [...summary].sort((a, b) => b.changed - a.changed);
L.push(table(['Item', 'page', 'check answer', 'students (n)', 'correct first saved', 'correct first settled', 'correct final', 'ended on a different answer (n)', 'wrong→right (n)', 'right→wrong (n)', 'wrong→wrong (n)', 'most chosen final option'],
  srt.map((s) => [sid(s.q), s.page, s.check ? 'yes' : 'no', N(s.d), P(s.firstC, s.d), P(s.settledC, s.d), P(s.finalC, s.d), N(s.changed), N(s.up), N(s.down), N(s.lateral), s.modalFinal ? `${s.modalFinal.pos} (${s.modalFinal.key})` : (s.note || '—')])));
const fb = summary.filter((s) => s.check), nf = summary.filter((s) => !s.check);
const agg = (xs, k) => [xs.reduce((t, s) => t + s[k], 0), xs.reduce((t, s) => t + s.d, 0)];
L.push('');
L.push(`With a check-answer button (${fb.length} items): correct first saved ${P(...agg(fb, 'firstC'))}, final ${P(...agg(fb, 'finalC'))}. Without (${nf.length} items): first saved ${P(...agg(nf, 'firstC'))}, first settled ${P(...agg(nf, 'settledC'))}, final ${P(...agg(nf, 'finalC'))}.`);
L.push('');
L.push('Sorted by how many students ended on a different answer from their first. "Most chosen final option" is the option position with the most final choices and its key.');
L.push('');
L.push('## 2. Items where the data suggests the key or the options are misread');
L.push('');
L.push('@@FLAGS@@');
L.push('');
L.push('## 3. Pairs and certainty ratings (final answers)');
L.push('');
L.push(table(['Pair', 'Result', 'students with both (n)'], pairs.map((p) => [p[0], p[1], N(p[2])])));
L.push('');
L.push(certCross(p328, p325, '22328 certainty (about the time period chosen in 22325), against 22325 correct'));
L.push('');
L.push(certCross(p369, p366, '22369 certainty (that levees minimised risk), against 22366 correct'));
L.push('');
L.push(certCross(p259, null, '22259 certainty (about the likelihood of flooding in these areas; its paired yes/no 22257 is not a coded item)'));
L.push('');
L.push('The certainty ratings\' own first-to-final distributions are in section 4. Whether a rating is justified is read in the paired open answers (22260, 22329, 22370), coded in C1 proper.');
L.push('');
L.push('## 4. Per item');
L.push('');
L.push(sections.join('\n'));
L.push('## 5. Known weaknesses');
L.push('');
L.push('- "First saved version" is the first save the history holds. Students who answered before history was kept, or whose first click was not saved, start later; a final with no history row is its own first version.');
L.push('- A change of choice is not shown to be a considered revision: some are mis-clicks corrected within seconds. C1-text-sizing.md proposes the rule for telling revisions apart (it applies to these items as well).');
L.push('- Run-dependent items are scored against the prescribed set-up, not the student\'s own runs (unit D1 joins the runs). Where students\' runs did not follow the set-up, "wrong" may be a correct reading of a different run.');
L.push('- Option text in the tables is the authoring\'s (curriculum text), shortened.');
const md = L.join('\n') + '\n';
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
// flags section is filled by hand-written analysis? No: computed below from simple rules, then written.
const flags = [];
for (const s of summary) {
  if (s.modalFinal && s.modalFinal.key === 'incorrect') flags.push(`- **${sid(s.q)}**: the option most chosen at final is not keyed (option ${s.modalFinal.pos}); correct at final ${P(s.finalC, s.d)}.`);
  else if (s.finalC / s.d < 0.4) flags.push(`- **${sid(s.q)}**: under 40% correct at final (${P(s.finalC, s.d)}).`);
}
// Items read against the data (inferred, from the measured tables of this report). Numbers are computed here.
const S = (q) => summary.find((x) => x.q === `managed_interactive_${q}`);
const finals = (q) => byQ.get(`managed_interactive_${q}`).map((x) => x.final);
const cnt = (q, f) => (byQ.get(`managed_interactive_${q}`) || []).filter(f).length;
const f77 = finals("22377"); const d77 = f77.length;
const near1800b1 = f77.filter((x) => near(x.x1, 1800)).length, near3250b2 = f77.filter((x) => near(x.x2, 3250)).length;
const notes = [
  `- **22377 (key swapped: confirmed by the data).** Students typed what the Teacher Edition exemplar says, not what the authoring key says: in the heavy-and-long blank ${N(near1800b1)} of ${d77} final answers are within 10% of 1800, and in the extreme blank ${N(near3250b2)} are within 10% of 3250; under the literal key (matchTerm) ${N(f77.filter((x) => x.matchTerm === 'correct').length)} are correct. The exemplar reading should be used. Separately, ${N(f77.filter((x) => x.carried).length)} answers hold blanks carried over from the 22336 fill-in (section 4): a storage problem of the fill-in interactive, not students' readings.`,
  `- **22375 (the exact-key rule does not fit the item).** Every option except Bend Fields is keyed, including Hidden Valley Farms; only ${N(cnt('22375', (x) => x.final.positions.includes(6)))} of ${S('22375').d} students ticked the farms, so the exact-set rule scores ${P(S('22375').finalC, S('22375').d)} correct. The Teacher Edition says answers may differ. Recommend scoring this item by the rubric's derived \`bend_fields_selected\` (the ST-F-022 signal, ${P(cnt('22375', (x) => x.final.bend_fields_selected), S('22375').d)} ticked Bend Fields) and treating exact-key correctness as not meaningful. **Owner's call.**`,
  `- **22246 with 22249 (the yes/no may be read as "did anything flood?").** ${N(cnt('22249', (x) => true))} students answered 22249; among those who predicted area A, B or D (uphill, per the Teacher Edition), more said their area flooded than did not (section 3). Either many runs flooded those areas, or students read 22249 as "did it flood?". Unit D1 can settle which from the runs; until then 22249 should not be read as a report on the predicted area.`,
  `- **22298 (low water level, key: no flooding anywhere).** ${P(S('22298').finalC, S('22298').d)} correct at final; ${N(cnt('22298', (x) => x.final.positions.includes(1)))} students ticked the undeveloped area (gauge 1). B0 found a2p6's authored heavy rain strength was in force, so the key should hold for students who ran the prescribed low-water storm; whether these students' own runs flooded gauge 1 is a run question for D1 (run-dependent). Not a misread key on present evidence, but the item with the largest gap between key and choices.`,
  `- **22323 (flood duration, past against now).** ${P(S('22323').finalC, S('22323').d)} chose "longer now"; about a quarter each chose "same duration" and "longer in the past". The difference in duration between the given snapshot and the student's run may be small in the model; fewer than 5 development answers (C0b) said in words that the durations were about the same. Check the logged run durations (B1) before reading the other options as misconceptions.`,
  `- **22366 (where to put levees at gauge 1; ruled by the owner, k3, 2026-12-05).** "Both sides" (${N(cnt('22366', (x) => x.final.positions.includes(3)))}) is chosen about as often as the keyed Retirement Village side (${N(cnt('22366', (x) => x.final.positions.includes(2)))}). With enough levees, protecting both banks is a defensible design (the open answers 22367 show many such students reasoning about both sides); the key encodes the Teacher Edition's point that the park is uninhabited and should take the water. This document flagged it for the owner; the owner ruled "Both sides" a defensible design (answer "Treat as defensible"), and 22366 is now scored under the reading \`owner-k3\` (options 2 and 3 correct): ${P(S('22366').finalC, S('22366').d)} correct at final. Option 3 still carries no claim indication.`,
  `- **22300 and 22304** move in both directions (22300: ${N(S('22300').up)} wrong→right against ${N(S('22300').down)} right→wrong; 22304: ${N(S('22304').down)} students moved from yes to no). Nothing suggests a misread key; these are the items where students changed their minds against the key most often.`,
  `- **22251** (feedback says about 2000 acres, key 1400): no sign of the contradiction in the choices; ${P(S('22251').finalC, S('22251').d)} end on the key (check-answer item).`,
];
// K3: the dated note on superseded figures (old values recomputed here under the literal key).
const R = [];
for (const x of superseded) {
  const pr = ([o, n]) => [`${N(o)} (${P(o, x.d)})`, `${N(n)} (${P(n, x.d)})`];
  const cn = ([o, n]) => [N(o), N(n)];
  R.push(`## Rescored ${x.ruled}: item ${sid(x.q)} under the owner's ruling k3`);
  R.push('');
  R.push(`On ${x.ruled} the owner ruled option 3 of ${sid(x.q)} ("Both sides") a defensible design, not wrong (\`docs/completion/OWNER-ANSWERS-2026-12-05.md\`, item k3, answer "Treat as defensible"; rubric reading \`${x.reading}\` in \`tools/flood-data/rubrics/content-mc.mjs\`). This document now scores ${sid(x.q)} under that reading. **The earlier versions of this document (commit \`8ce5213\` and before) used the literal key (option 2 only); their figures for ${sid(x.q)}, the pooled totals and the 22369 certainty table are superseded.** The old values below are recomputed by this tool under the literal key, from the same data. Nothing else in the document depends on ${sid(x.q)}'s key.`);
  R.push('');
  const tot = (k, t) => [t - x[k][1] + x[k][0], t];
  const totS = summary.reduce((t, s) => t + s.settledC, 0);
  const nfx = summary.filter((s) => !s.check); const nfD = nfx.reduce((t, s) => t + s.d, 0);
  const nfT = (k) => nfx.reduce((t, s) => t + s[k], 0);
  const rows = [
    [`${sid(x.q)} correct at the first saved version (of ${x.d})`, ...pr(x.first)],
    [`${sid(x.q)} correct at the first settled answer (of ${x.d})`, ...pr(x.settled)],
    [`${sid(x.q)} correct at final (of ${x.d})`, ...pr(x.final)],
    [`${sid(x.q)} changes: wrong→right (n)`, ...cn(x.up)],
    [`${sid(x.q)} changes: right→wrong (n)`, ...cn(x.down)],
    [`${sid(x.q)} changes: wrong→wrong (n)`, ...cn(x.lateral)],
    [`${sid(x.q)} changes within one correctness level (n)`, ...cn(x.same)],
    [`all keyed items pooled, correct at the first saved version (of ${totDen})`, ...tot('first', totFirstC).map((v) => `${v} (${P(v, totDen)})`)],
    [`all keyed items pooled, correct at the first settled answer (of ${totDen})`, ...tot('settled', totS).map((v) => `${v} (${P(v, totDen)})`)],
    [`all keyed items pooled, correct at final (of ${totDen})`, ...tot('final', totFinalC).map((v) => `${v} (${P(v, totDen)})`)],
  ];
  if (!x.check) rows.push(
    [`items without a check-answer button, correct at the first saved version (of ${nfD})`, ...[nfT('firstC') - x.first[1] + x.first[0], nfT('firstC')].map((v) => P(v, nfD))],
    [`items without a check-answer button, correct at the first settled answer (of ${nfD})`, ...[nfT('settledC') - x.settled[1] + x.settled[0], nfT('settledC')].map((v) => P(v, nfD))],
    [`items without a check-answer button, correct at final (of ${nfD})`, ...[nfT('finalC') - x.final[1] + x.final[0], nfT('finalC')].map((v) => P(v, nfD))],
  );
  R.push(table(['figure', 'literal key (superseded)', `${x.reading} (now)`], rows));
  R.push('');
  R.push('The 22369 certainty table (section 3), paired item correct, literal key (superseded):');
  R.push('');
  R.push(certCross(p369, p366, '22369 certainty against 22366 correct, literal key (superseded)', 'c_key'));
}
writeFileSync(join(REPO, 'docs/analysis/flood-data/C1-keyed-items.md'), md.replace('@@RESCORED@@', R.join('\n')).replace('@@FLAGS@@', 'Mechanical rule (the most chosen final option is not keyed, or under 40% correct at final): ' + (flags.length ? flags.map((f) => f.replace(/^- /, '')).join(' ') : 'none') + '\n\nRead against the data (inferred):\n\n' + notes.join('\n')));
console.log(`scored ${recs.length} student-item answers over ${byQ.size} items; set aside ${setAside}; first ${totFirstC}/${totDen}, final ${totFinalC}/${totDen}`);
console.log(flags.join('\n'));
