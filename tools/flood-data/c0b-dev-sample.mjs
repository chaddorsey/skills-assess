#!/usr/bin/env node
// Plan 015 unit C0b (the second half of C0): draw the development set of 30 cohort students and write, on the data side
// only, one reading sheet per open/image rubric with those students' final answers (and, for the five rubrics chosen as
// hardest, their earlier versions: the last version of each episode, as c1-text-sizing.mjs defines episodes).
// The development students are used ONLY for rubric development and are excluded from every later reliability sample.
// Writes ONLY under /Users/chaddorsey/hazbot-data/flood/analysis/c0-dev/. Prints counts only.
// Run from the repository root: node tools/flood-data/c0b-dev-sample.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadRubrics, loadAnswers, classOfStudent, rng, deep, AN, episodes } from './c1-lib.mjs';

const SEED = 20261205;
const SIZE = 30;
const CAP = 3; // no class contributes more than 3 of the 30 (10%)
export const HARDEST = ['22268', '22295', '22327', '22329', '22384'];
const OUT = join(AN, 'c0-dev');
mkdirSync(OUT, { recursive: true });

const rubrics = loadRubrics();
const { items } = loadAnswers();
const cls = classOfStudent(items);
const byClass = new Map();
for (const [s, c] of [...cls].sort((a, b) => (a[0] < b[0] ? -1 : 1))) { if (!byClass.has(c)) byClass.set(c, []); byClass.get(c).push(s); }
const classes = [...byClass.keys()].sort();
const total = cls.size;
// proportional allocation (largest remainder), capped, remainder redistributed to uncapped classes by size
const alloc = new Map(classes.map((c) => [c, Math.min(CAP, Math.floor((SIZE * byClass.get(c).length) / total))]));
const rand = rng(SEED);
const rem = classes.map((c) => ({ c, r: (SIZE * byClass.get(c).length) / total - Math.floor((SIZE * byClass.get(c).length) / total), tie: rand() }))
  .sort((a, b) => b.r - a.r || a.tie - b.tie);
let left = SIZE - [...alloc.values()].reduce((a, b) => a + b, 0);
for (let pass = 0; left > 0 && pass < 10; pass++) for (const { c } of rem) { if (left <= 0) break; if (alloc.get(c) < Math.min(CAP, byClass.get(c).length)) { alloc.set(c, alloc.get(c) + 1); left--; } }
const chosen = [];
for (const c of classes) {
  const pool = [...byClass.get(c)];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  for (const s of pool.slice(0, alloc.get(c))) chosen.push({ s, c });
}
chosen.sort((a, b) => (a.s < b.s ? -1 : 1));
writeFileSync(join(OUT, 'dev-students.csv'), 'student_id,class_id,dev_label\n' + chosen.map((x, i) => `${x.s},${x.c},D${String(i + 1).padStart(2, '0')}`).join('\n') + '\n');
const label = new Map(chosen.map((x, i) => [String(x.s), `D${String(i + 1).padStart(2, '0')}`]));

// reading sheets
const textOf = (v) => (v.question_type === 'image_question' ? (() => { const a = deep(v.answer_json); return a && typeof a === 'object' && a.text != null ? String(a.text) : null; })() : v.answer_text);
const choiceOf = (e, r) => { if (!e) return '(no answer)'; const a = deep(e.final.answer_json); const ids = (a && a.choice_ids) || []; return ids.map((id) => { const o = r?.options?.find((x) => x.option_id === id); return o ? `${o.position}:${o.text.slice(0, 40)}` : id; }).join(' + ') || '(nothing chosen)'; };
const idx = new Map(items.map((e) => [`${e.student_id}|${e.question_id}`, e]));
let sheets = 0, lines = 0;
for (const r of Object.values(rubrics)) {
  if (r.tier === 'mc-fill-in') continue;
  const q = r.answer_question_id; const qid = q.replace('managed_interactive_', '');
  const L = [`# ${qid} ${r.page_id} ${r.type} ${r.tier}  (DATA SIDE ONLY: real answers; never copy out)`, `PROMPT: ${r.prompt}`, ''];
  for (const x of chosen) {
    const e = idx.get(`${x.s}|${q}`);
    const pairs = (r.paired_with || []).map((p) => { const pr = rubrics[p.answer_question_id]; const pe = idx.get(`${x.s}|${p.answer_question_id}`); return pr && pr.tier === 'mc-fill-in' ? `[pair ${p.answer_question_id.slice(20)}: ${choiceOf(pe, pr)}]` : ''; }).filter(Boolean).join(' ');
    if (!e) { L.push(`${label.get(String(x.s))} (no final answer)`); continue; }
    L.push(`${label.get(String(x.s))} ${pairs}`);
    if (HARDEST.includes(qid) && e.versions.length > 1) {
      const eps = episodes(e);
      eps.slice(0, -1).forEach((ep, i) => { const v = ep[ep.length - 1]; L.push(`   earlier ep${i + 1}/${eps.length}: ${JSON.stringify(textOf(v) ?? null)}`); lines++; });
    }
    L.push(`   FINAL: ${JSON.stringify(textOf(e.final) ?? null)}`); lines++;
  }
  writeFileSync(join(OUT, `sheet-${qid}.txt`), L.join('\n') + '\n'); sheets++;
}
const perClass = [...alloc.values()].filter((v) => v > 0);
console.log(`dev students ${chosen.length} from ${perClass.length} classes (max ${Math.max(...perClass)} per class); ${sheets} sheets, ${lines} answer lines`);
