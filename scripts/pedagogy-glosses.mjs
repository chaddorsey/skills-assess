#!/usr/bin/env node
// Plan 019, unit F3: wildfire's glosses (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md, "F3").
//   node scripts/pedagogy-glosses.mjs            writes the curriculum's gloss table and the owner's review sheet
//   node scripts/pedagogy-glosses.mjs --check    checks the authored file and that both outputs are current
//
// Inputs (read, never written):
//  - docs/pedagogy/store/authored/glosses-wildfire.json (F3, PROPOSED): one entry per gloss, with the logged
//    student-event that brings it (`when`: event, and the data key naming the control), the anchor it stands beside,
//    the wording rows it shows, and the approved affordance that records the event;
//  - docs/pedagogy/store/authored/scaffold-wording-wildfire.json, its `glosses` (rows W4-W-*, all draft; generated into
//    contracts by scripts/pedagogy-scaffold-wording.mjs);
//  - docs/pedagogy/store/authored/affordances-wildfire.json (plan 012 G14, APPROVED by the owner 2026-12-04): each
//    affordance's `use` (the event, and the data key, the record shows its use by) and its targets;
//  - packages/contracts/src/sims/wildfire-model.ts (WILDFIRE_ANCHORS) and wildfire-page-table.ts (the pages).
// Outputs:
//  - apps/activity/src/curricula/wildfire-830/glosses.ts (GENERATED): WILDFIRE_GLOSSES, the wildfire curriculum's
//    `glosses` member (K7), in flood's GlossSpec shape (curricula/geo-flood-678/glosses.ts); ids, rows, anchors and
//    triggers only, no words;
//  - docs/pedagogy/review/glosses-wildfire.md (GENERATED): the owner's sheet, one section per gloss with its options, the
//    best guess and an empty owner line. The owner's marks are entered in the authored files, never in the sheet.
//
// Fails (exit 1), naming the entry, if: the file is not PROPOSED with reviewed_by_owner false, or APPROVED with true;
// a gloss id is repeated or not lower-case words; a row is not a W4-W row of the wording table's `glosses`, or is used
// twice; the anchor is not a wildfire anchor; the affordance is not in the approved table, or its `use` is not a
// student-event with this event and data key (so: an event wildfire does not log, by the owner-approved record, is
// refused), or its targets do not name the anchor; the affordance is on none of the curriculum's pages. Unit M1 (the
// owner's G2 marks, 2026-12-07; docs/completion/019-M1.md): a gloss's `owner` (the owner's mark, as the sheet's Owner line
// shows it) is a non-empty string; an APPROVED file has an owner mark on every gloss, a `review` record (date, by, how,
// the owner's answer verbatim, how it was applied) and no draft row among its glosses' rows; a PROPOSED file has neither
// mark nor record. Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const AUTHORED = 'docs/pedagogy/store/authored/glosses-wildfire.json';
export const TS_OUT = 'apps/activity/src/curricula/wildfire-830/glosses.ts';
export const GLOSS_ROW = /^W4-W-[a-z0-9-]+$/;

const { WILDFIRE_ANCHORS, WILDFIRE_STUDENT_ACTS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-model.ts')).href);
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);
export const ANCHORS = Object.keys(WILDFIRE_ANCHORS);
export const PAGES = WILDFIRE_PAGE_TABLE.map((r) => r.id);
export const STUDENT_ACTS = [...WILDFIRE_STUDENT_ACTS];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function load(readFile = readRoot) {
  const doc = JSON.parse(readFile(AUTHORED));
  const wording = JSON.parse(readFile(doc.wording));
  const affordances = JSON.parse(readFile(doc.affordances));
  return { doc, wording, affordances };
}

// Plan 031, unit G (G1; docs/completion/031-G.md): a file's `tourGlosses`, the owner's round-12 CONTROL glosses
// (2026-12-15). Each entry: {id, rows, anchors, when, anchorByValue?, owner}. Every row is of the file's row form, in
// the wording table's `glosses`, APPROVED (only the owner's words are shown), and used once across the file; every
// anchor is the simulation's.
// Plan 031, unit K (K1; the owner, 2026-12-15, verbatim in the plan's "Iteration 4": "Are they intended to be first-use
// notes? If so, let's return that functionality and not show them on tours."; docs/completion/031-K.md): these are
// FIRST-USE glosses now, like every other gloss (features/glosses.ts, glosses=1), not tour glosses (tours show captions
// only). The key keeps its name (the rows were first drafted for the tours). Each entry now names `when`: the student
// act (one of the simulation's student acts, `events`) that is the control's first use, with `field` / `values` read
// as everywhere else; with `anchorByValue` (keys exactly `when.values`, each value one of `anchors`) the box stands
// beside the control the act's value names (flood's gauge-tab form). Without it the box stands beside the first of
// `anchors` that is on screen (`orAt`: one control with a different id on different incarnations, Evolution
// Readiness's seed and grass buttons). Was: `when: {tour: true}`, shown only by a page tour beside the ringed control.
export function checkTourGlosses(list, { rows, rowRe, rowShape, anchors, events, used, e, ids }) {
  if (list === undefined) return;
  if (!Array.isArray(list)) return void e('tourGlosses is not a list');
  for (const g of list) {
    const id = g.id;
    if (typeof id !== 'string' || !/^tour-[a-z0-9-]+$/.test(id)) e(`tour gloss id "${id}" is not tour-<words>`);
    if (ids.has(id)) e(`gloss ${id} appears twice`);
    ids.add(id);
    if (!Array.isArray(g.rows) || g.rows.length === 0) e(`${id}: no rows`);
    for (const r of g.rows || []) {
      if (!rowRe.test(r)) e(`${id}: row ${r} is not ${rowShape}`);
      else if (!rows.has(r)) e(`${id}: row ${r} is not in the wording table's glosses`);
      else if (rows.get(r).status !== 'approved') e(`${id}: row ${r} is ${rows.get(r).status}, not approved (only the owner's words are shown)`);
      if (used.has(r)) e(`${id}: row ${r} is used by two glosses`);
      used.add(r);
    }
    if (!Array.isArray(g.anchors) || g.anchors.length === 0) e(`${id}: no anchors`);
    for (const a of g.anchors || []) if (!anchors.includes(a)) e(`${id}: anchor ${a} is not the simulation's`);
    // Unit K (K1): the first-use trigger.
    const w = g.when;
    if (typeof w !== 'object' || w === null || Array.isArray(w)) e(`${id}: no when (the first use's student act)`);
    else {
      if (typeof w.event !== 'string' || !events.includes(w.event)) e(`${id}: when.event "${w.event}" is not one of the simulation's student acts`);
      for (const k of Object.keys(w)) if (!['event', 'field', 'values'].includes(k)) e(`${id}: when.${k} is not read`);
      if (w.field !== undefined && (typeof w.field !== 'string' || !w.field)) e(`${id}: when.field is not a data key`);
      if (w.values !== undefined && (!Array.isArray(w.values) || w.values.length === 0 || w.values.some((v) => typeof v !== 'string' || !v))) e(`${id}: when.values is not a list of values`);
    }
    if (g.anchorByValue !== undefined) {
      const m = g.anchorByValue;
      const keys = typeof m === 'object' && m !== null ? Object.keys(m) : [];
      if (JSON.stringify([...keys].sort()) !== JSON.stringify([...(w?.values ?? [])].sort())) e(`${id}: anchorByValue's keys are not exactly when.values`);
      for (const k of keys) if (!(g.anchors || []).includes(m[k])) e(`${id}: anchorByValue.${k} (${m[k]}) is not one of its anchors`);
    }
    if (typeof g.owner !== 'string' || !g.owner) e(`${id}: no owner mark`);
  }
}
// Unit K (K1): one first-use GlossSpec per entry (was: one per anchor, `when: {tour: true}`).
export const tourGlossSpecs = (list) =>
  (list ?? []).map((g) =>
    g.anchorByValue !== undefined
      ? { id: g.id, lines: g.rows.map((row) => ({ row })), anchor: g.anchorByValue, when: g.when }
      : { id: g.id, lines: g.rows.map((row) => ({ row })), anchor: g.anchors[0], ...(g.anchors.length > 1 ? { orAt: g.anchors.slice(1) } : {}), when: g.when },
  );

export function checkGlosses({ doc, wording, affordances }, { anchors = ANCHORS, pages = PAGES, acts = STUDENT_ACTS } = {}) {
  const errs = [];
  const e = (m) => errs.push(`F3: ${m}`);
  if (doc.sim !== 'wildfire-model') e(`sim "${doc.sim}" is not wildfire-model`);
  const proposed = doc.status === 'PROPOSED' && doc.reviewed_by_owner === false;
  const approved = doc.status === 'APPROVED' && doc.reviewed_by_owner === true;
  if (!proposed && !approved) e(`status ${doc.status} with reviewed_by_owner ${doc.reviewed_by_owner}: PROPOSED goes with false, APPROVED with true`);
  if (typeof doc.sheet !== 'string' || !doc.sheet.startsWith('docs/pedagogy/review/')) e(`sheet "${doc.sheet}" is not under docs/pedagogy/review/`);
  if (affordances.status !== 'APPROVED') e(`${doc.affordances} is ${affordances.status}, not APPROVED`);
  const rows = new Map((Array.isArray(wording.glosses) ? wording.glosses : []).map((r) => [r.id, r]));
  const byAff = new Map((affordances.affordances || []).map((a) => [a.id, a]));
  const ids = new Set();
  const used = new Set();
  if (!Array.isArray(doc.glosses) || doc.glosses.length === 0) e('no glosses');
  for (const g of doc.glosses || []) {
    const id = g.id;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) e(`gloss id "${id}" is not lower-case words`);
    if (ids.has(id)) e(`gloss ${id} appears twice`);
    ids.add(id);
    if (!Array.isArray(g.rows) || g.rows.length === 0) e(`${id}: no rows`);
    for (const r of g.rows || []) {
      if (!GLOSS_ROW.test(r)) e(`${id}: row ${r} is not W4-W-<name>`);
      else if (!rows.has(r)) e(`${id}: row ${r} is not in ${doc.wording} (glosses)`);
      if (used.has(r)) e(`${id}: row ${r} is used by two glosses`);
      used.add(r);
    }
    if (!anchors.includes(g.anchor)) e(`${id}: anchor ${g.anchor} is not a wildfire anchor`);
    const w = g.when || {};
    if (typeof w.event !== 'string' || !w.event) e(`${id}: when has no event`);
    if (w.field !== undefined && (typeof w.field !== 'string' || !w.field)) e(`${id}: when.field is not a data key`);
    for (const k of Object.keys(w)) if (!['event', 'field'].includes(k)) e(`${id}: when.${k} is not read`);
    const a = byAff.get(g.affordance);
    if (!a) {
      e(`${id}: affordance ${g.affordance} is not in ${doc.affordances}`);
      continue;
    }
    const use = a.use || {};
    if (use.kind !== 'student-event') e(`${id}: affordance ${a.id} is ${use.kind}: wildfire logs no event for it`);
    else if (use.event !== w.event || (use.dataKey ?? undefined) !== w.field) e(`${id}: when ${w.event}${w.field ? `.${w.field}` : ''} is not affordance ${a.id}'s use (${use.event}${use.dataKey ? `.${use.dataKey}` : ''})`);
    if (!(a.targets || []).includes(`anchor:${g.anchor}`)) e(`${id}: anchor ${g.anchor} is not among affordance ${a.id}'s targets`);
    if (!(a.pages || []).some((p) => pages.includes(p))) e(`${id}: affordance ${a.id} is on none of the curriculum's pages`);
    if (typeof g.bestGuess !== 'string' || !g.bestGuess) e(`${id}: no best guess`);
  }
  // Plan 031, unit G: the round-12 control glosses (unit K: first-use).
  checkTourGlosses(doc.tourGlosses, { rows, rowRe: GLOSS_ROW, rowShape: 'W4-W-<name>', anchors, events: acts, used, e, ids });
  for (const r of rows.keys()) if (!used.has(r)) e(`row ${r} is used by no gloss`);
  // Unit M1: the owner's marks.
  for (const g of doc.glosses || []) {
    if (g.owner !== undefined && (typeof g.owner !== 'string' || !g.owner)) e(`${g.id}: owner is not the owner's mark`);
    if (approved && g.owner === undefined) e(`${g.id}: APPROVED with no owner mark`);
    if (proposed && g.owner !== undefined) e(`${g.id}: an owner mark on a PROPOSED file`);
    if (approved) for (const r of g.rows || []) if (rows.get(r)?.status === 'draft') e(`${g.id}: row ${r} is still a draft in an APPROVED file`);
  }
  const rv = doc.review;
  const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
  if (approved && (!isObj(rv) || ['date', 'by', 'how', 'answer', 'applied'].some((k) => typeof rv[k] !== 'string' || !rv[k]))) e('APPROVED with no review record (date, by, how, answer, applied)');
  if (proposed && rv !== undefined) e('a review record on a PROPOSED file');
  return errs;
}

export function renderTs({ doc }) {
  const line = (g) => `  ${JSON.stringify({ id: g.id, lines: g.rows.map((row) => ({ row })), anchor: g.anchor, when: g.when })},`;
  return [
    '// GENERATED by `node scripts/pedagogy-glosses.mjs` from',
    `// \`${AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    `// Plan 019, unit F3: wildfire's glosses (${doc.status}; reviewed by the owner: ${doc.reviewed_by_owner ? 'yes' : 'no'}), the wildfire curriculum's`,
    '// `glosses` member (K7), read by apps/activity/src/features/glosses.ts behind glosses=1. Each line names a wording row',
    '// (contracts WILDFIRE_GLOSS_WORDS, rows W4-W-*), shown only as that row allows (approved: shown; drafts only with',
    '// drafts=1, marked).',
    '// Data only: this file imports a type and nothing else.',
    '',
    'import type { GlossSpec } from "../geo-flood-678/glosses";',
    '',
    'export const WILDFIRE_GLOSSES: readonly GlossSpec[] = [',
    ...doc.glosses.map(line),
    // Plan 031, unit G: the round-12 control glosses (`tourGlosses`); unit K: first-use.
    ...tourGlossSpecs(doc.tourGlosses).map((g) => `  ${JSON.stringify(g)},`),
    '];',
    '',
  ].join('\n');
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');

export function renderSheet({ doc, wording }) {
  const rows = new Map(wording.glosses.map((r) => [r.id, r]));
  const L = [
    `# Wildfire glosses: review sheet (plan 019, unit F3), generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-glosses.mjs\` from \`${AUTHORED}\` and the rows W4-W-* of`,
    `\`${doc.wording}\` (its \`glosses\`). Do not edit by hand: the owner's marks are entered in those files and the sheet is`,
    'generated again.',
    '',
    ...(doc.review
      ? [
          `**Status:** ${doc.status}; reviewed by the owner: yes. Every row is **approved**: with \`glosses=1\` its words show on a`,
          'wildfire page without `drafts=1`, unmarked.',
          '',
          `**The owner's review** (${doc.review.date}, ${doc.review.by}): ${doc.review.how} The owner's answer, verbatim: ${doc.review.answer} Applied: ${doc.review.applied}`,
        ]
      : [
          `**Status:** ${doc.status}; reviewed by the owner: ${doc.reviewed_by_owner ? 'yes' : 'no'}. Every row is a **draft**: no student sees`,
          'these words. They show only on a wildfire page with `glosses=1&drafts=1`, each line marked "[draft]".',
        ]),
    '',
    '**What a gloss is** (plan 018 P3, `apps/activity/src/features/glosses.ts`): a small caption beside one control or display,',
    'shown the first time in a page visit that the student uses it, never again in that visit, never over a control, and',
    'never Hazbot speaking. It ends at the student\'s next act of another kind, or when its control is gone.',
    '',
    '**How to answer.** On each `- **Owner:**` line write one of: **A**, **B**, **edit:** followed by the exact words,',
    '**drop** (no gloss there), or a question. A line left blank stays draft.',
    '',
  ];
  for (const g of doc.glosses) {
    const w = g.when.field ? `${g.when.event} with a \`${g.when.field}\` key` : g.when.event;
    L.push('---', '', `## ${g.id}`, '');
    L.push(`- **When:** the student's first ${w} in a page visit (affordance \`${g.affordance}\` of the approved affordance table).`);
    L.push(`- **Where:** beside anchor \`${g.anchor}\`.`);
    L.push(`- **Why this event and anchor:** ${g.basis}`);
    for (const id of g.rows) {
      const r = rows.get(id);
      L.push(`- **Row** \`${id}\` (${r.status}). ${r.where}`);
      L.push(`  - **A:** ${r.a}`);
      L.push(`  - **B:** ${r.b || '(none)'}`);
      L.push('  - **C:** drop (no gloss here).');
      L.push(`  - **Source:** ${r.source}`);
      L.push(`  - **Flag:** ${r.flag}`);
    }
    L.push(`- **Best guess:** ${g.bestGuess}`);
    // Unit M1: the owner's mark on its line (empty while PROPOSED).
    L.push(g.owner ? `- **Owner:** ${g.owner}` : '- **Owner:**', '');
  }
  L.push('---', '', '## Not built (for the record; nothing to answer unless you want one)', '');
  L.push('| What | Why not |', '|---|---|');
  for (const n of doc.notBuilt || []) L.push(`| ${cell(n.what)} | ${cell(n.why)} |`);
  L.push('');
  return L.join('\n');
}

export function build(readFile = readRoot) {
  const input = load(readFile);
  const errs = checkGlosses(input);
  if (errs.length) throw new Error(errs.join('\n'));
  return { input, ts: renderTs(input), sheet: renderSheet(input) };
}

export function run(readFile = readRoot, root = ROOT) {
  const { input, ts, sheet } = build(readFile);
  // Plan 023, unit EC8: and Evolution Readiness's two outputs (was: `[[TS_OUT, ts], [input.doc.sheet, sheet]]`).
  const evo = buildEvo(readFile);
  // Plan 028, unit OG: and evo's vocabulary glosses (was: the four outputs above only).
  const vocab = buildEvoVocabulary(readFile);
  const out = [[TS_OUT, ts], [input.doc.sheet, sheet], [EVO_TS_OUT, evo.ts], [evo.input.doc.sheet, evo.sheet], [EVO_VOCAB_TS_OUT, vocab.ts]];
  for (const [f, t] of out) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  return out.map(([f]) => f);
}

export function checkCommitted(readFile = readRoot) {
  let out;
  try {
    out = build(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  const errs = [];
  for (const [f, t] of [[TS_OUT, out.ts], [out.input.doc.sheet, out.sheet]]) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`F3: ${f} differs from what the generator writes (rerun node scripts/pedagogy-glosses.mjs)`);
  }
  // Plan 023, unit EC8: Evolution Readiness's outputs (was: `return errs;` here).
  // Plan 028, unit OG: and evo's vocabulary output (was: `[...errs, ...checkEvoCommitted(readFile)]`).
  return [...errs, ...checkEvoCommitted(readFile), ...checkEvoVocabularyCommitted(readFile)];
}

// ---- Plan 023, unit EC8: the Evolution Readiness glosses ----------------------------------------------------------
//
// Plan 023 section 2.3 and unit EC8: a gloss introduces a scientist's word, and one is present IF AND ONLY IF the word
// occurs in a statement, a central question or a wording row. The list of words is the plan's (EVO_GLOSS_WORDS_LIST).
// Inputs (read, never written): docs/pedagogy/store/authored/glosses-evo.json (PROPOSED, reviewed_by_owner false) and
// the three files it names: the wording table (its `glosses` rows W4-E-* are the glosses' words; every other row is
// counted), statements-evo.json and questions-evo.json.
// Outputs: apps/activity/src/curricula/evolution-readiness/glosses.ts (ER_GLOSSES, the curriculum's K7 member, in
// flood's GlossSpec shape) and the owner's sheet the file names.
// Fails if: the file is not PROPOSED with reviewed_by_owner false; `words` is not the plan's list, in order, each with
// the plain word used instead; a word that occurs has no gloss, or a gloss's word does not occur (or is not on the
// list, or has two glosses); a gloss's rows are not W4-E rows of the wording table, each used once; its anchor is not
// an Evolution Readiness anchor or its event not an Evolution Readiness event; it has no best guess; a W4-E row is
// used by no gloss.
export const EVO_AUTHORED = 'docs/pedagogy/store/authored/glosses-evo.json';
export const EVO_TS_OUT = 'apps/activity/src/curricula/evolution-readiness/glosses.ts';
export const EVO_GLOSS_ROW = /^W4-E-[a-z0-9-]+$/;
export const EVO_GLOSS_WORDS_LIST = ['species', 'offspring', 'extinct', 'environment', 'population', 'trait', 'predator', 'prey'];
const { ER_ANCHORS, ER_EVENTS, ER_STUDENT_ACTS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness.ts')).href);
// The lists of the wording table whose rows a student could read, the gloss rows left out (they hold the word by design).
// Plan 031, unit R (was: the list ended at 'context'): + `tourWords`, our words at a control's first tour encounter.
const EVO_COUNTED_LISTS = ['rows', 'starters', 'questionWords', 'notebook', 'claimCards', 'prove', 'context', 'tourWords'];

export function loadEvo(readFile = readRoot) {
  const doc = JSON.parse(readFile(EVO_AUTHORED));
  return { doc, wording: JSON.parse(readFile(doc.wording)), statements: JSON.parse(readFile(doc.statements)), questions: JSON.parse(readFile(doc.questions)) };
}

// Plan 028, unit SQ: the real Concord curriculum's own words. The rule above is about OUR words (plan 023 section 2.3:
// our rows use the plain word); a central question or a wording row whose words are the real unit's (the owner's ruling
// of 2026-12-10, plan 028 sections 8 and 8a: the real curriculum takes precedence) is not ours and is not counted. Real:
// a basis of "verbatim" or "paraphrase" with a source file of the real unit (docs/pedagogy/evolution-readiness/ or
// docs/inputs/teacher/evolution-readiness/). A question is read by `textBasis` and `source`, a row by `basis` and
// `realSource`. Everything else (our statements, our rows, our alt texts) is counted as before.
export const EVO_REAL_SOURCE = /^docs\/(pedagogy|inputs\/teacher)\/evolution-readiness\//;
export const evoRealText = (basis, source) => (basis === 'verbatim' || basis === 'paraphrase') && typeof source === 'string' && EVO_REAL_SOURCE.test(source);

// Where a word occurs (it, or a longer word beginning with it, at a word boundary; any case): [{in, id, text}].
export function evoOccurrences(word, { wording, statements, questions }) {
  const re = new RegExp(`\\b${word}`, 'i');
  const out = [];
  for (const s of statements.statements ?? []) if (re.test(String(s.text ?? ''))) out.push({ in: 'statement', id: s.id, text: s.text });
  for (const q of questions.questions ?? []) if (!evoRealText(q.textBasis, q.source) && re.test(String(q.text ?? ''))) out.push({ in: 'question', id: q.id, text: q.text });
  for (const k of EVO_COUNTED_LISTS) for (const r of wording[k] ?? []) if (!evoRealText(r.basis, r.realSource)) for (const t of [r.text, ...(r.parts ?? [])]) if (typeof t === 'string' && re.test(t)) out.push({ in: 'wording row', id: r.id, text: t });
  return out;
}

export function checkEvoGlosses(input, { anchors = Object.keys(ER_ANCHORS), events = ER_EVENTS, acts = ER_STUDENT_ACTS } = {}) {
  const { doc, wording } = input;
  const errs = [];
  const e = (m) => errs.push(`EC8: ${m}`);
  if (doc.sim !== 'evolution-readiness') e(`sim "${doc.sim}" is not evolution-readiness`);
  if (doc.status !== 'PROPOSED' || doc.reviewed_by_owner !== false) e(`status ${doc.status} with reviewed_by_owner ${doc.reviewed_by_owner}: PROPOSED with false (plan 023 D3)`);
  if (typeof doc.sheet !== 'string' || !doc.sheet.startsWith('docs/pedagogy/review/')) e(`sheet "${doc.sheet}" is not under docs/pedagogy/review/`);
  const words = (doc.words ?? []).map((w) => w.word);
  if (JSON.stringify(words) !== JSON.stringify(EVO_GLOSS_WORDS_LIST)) e(`words ${JSON.stringify(words)} are not the plan's list ${JSON.stringify(EVO_GLOSS_WORDS_LIST)}`);
  for (const w of doc.words ?? []) if (typeof w.plain !== 'string' || !w.plain) e(`${w.word}: no plain word`);
  const rows = new Map((Array.isArray(wording.glosses) ? wording.glosses : []).map((r) => [r.id, r]));
  const glosses = Array.isArray(doc.glosses) ? doc.glosses : [];
  if (!Array.isArray(doc.glosses)) e('glosses is not a list');
  const ids = new Set();
  const used = new Set();
  const glossed = new Set();
  for (const g of glosses) {
    const id = g.id;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) e(`gloss id "${id}" is not lower-case words`);
    if (ids.has(id)) e(`gloss ${id} appears twice`);
    ids.add(id);
    if (!EVO_GLOSS_WORDS_LIST.includes(g.word)) e(`${id}: word "${g.word}" is not on the plan's list`);
    if (glossed.has(g.word)) e(`${id}: a second gloss for "${g.word}"`);
    glossed.add(g.word);
    if (!Array.isArray(g.rows) || g.rows.length === 0) e(`${id}: no rows`);
    for (const r of g.rows || []) {
      if (!EVO_GLOSS_ROW.test(r)) e(`${id}: row ${r} is not W4-E-<name>`);
      else if (!rows.has(r)) e(`${id}: row ${r} is not in ${doc.wording} (glosses)`);
      if (used.has(r)) e(`${id}: row ${r} is used by two glosses`);
      used.add(r);
    }
    if (!anchors.includes(g.anchor)) e(`${id}: anchor ${g.anchor} is not an Evolution Readiness anchor`);
    const w = g.when || {};
    if (typeof w.event !== 'string' || !events.includes(w.event)) e(`${id}: when.event "${w.event}" is not an Evolution Readiness event`);
    for (const k of Object.keys(w)) if (!['event', 'field', 'values'].includes(k)) e(`${id}: when.${k} is not read`);
    if (typeof g.bestGuess !== 'string' || !g.bestGuess) e(`${id}: no best guess`);
    if (g.owner !== undefined) e(`${id}: an owner mark on a PROPOSED file`);
  }
  // Plan 031, unit G: the round-12 control glosses (unit K: first-use; not scientist's words: the rule below does not apply to them).
  checkTourGlosses(doc.tourGlosses, { rows, rowRe: EVO_GLOSS_ROW, rowShape: 'W4-E-<name>', anchors, events: acts, used, e, ids });
  for (const r of rows.keys()) if (!used.has(r)) e(`row ${r} is used by no gloss`);
  // The rule: a gloss if and only if the word occurs.
  for (const word of EVO_GLOSS_WORDS_LIST) {
    const n = evoOccurrences(word, input).length;
    if (n > 0 && !glossed.has(word)) e(`"${word}" occurs ${n} time(s) (first: ${evoOccurrences(word, input)[0].id}) and has no gloss`);
    if (n === 0 && glossed.has(word)) e(`"${word}" has a gloss and occurs in no statement, question or wording row`);
  }
  if (doc.review !== undefined) e('a review record on a PROPOSED file');
  return errs;
}

export function renderEvoTs({ doc }) {
  const line = (g) => `  ${JSON.stringify({ id: g.id, lines: g.rows.map((row) => ({ row })), anchor: g.anchor, when: g.when })},`;
  return [
    '// GENERATED by `node scripts/pedagogy-glosses.mjs` from',
    `// \`${EVO_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 023, unit EC8: the Evolution Readiness curriculum\'s `glosses` member (K7), PROPOSED (plan 023 D3). A gloss',
    '// introduces a scientist\'s word (species, offspring, extinct, environment, population, trait, predator, prey), and is',
    '// present if and only if the word occurs in a statement, a central question or a wording row. The statements and',
    `// rows use the plain word, so the table holds ${doc.glosses.length} gloss(es). Each line would name a wording row W4-E-* of`,
    '// contracts EVO_GLOSS_WORDS.',
    `// Plan 031, unit G: and ${tourGlossSpecs(doc.tourGlosses).length} control gloss entries (\`tourGlosses\`), the owner\'s round-12 words (rows`,
    '// W4-E-tour-*, approved). Plan 031, unit K (K1): FIRST-USE glosses (glosses=1), each at its control\'s student act;',
    '// tours show captions only. Was: tour-only entries (`when: {tour: true}`), one per anchor.',
    '// Data only: this file imports a type and nothing else.',
    '',
    'import type { GlossSpec } from "../geo-flood-678/glosses";',
    '',
    'export const ER_GLOSSES: readonly GlossSpec[] = [',
    ...doc.glosses.map(line),
    // Plan 031, unit G: the control glosses (`tourGlosses`); unit K: first-use.
    ...tourGlossSpecs(doc.tourGlosses).map((g) => `  ${JSON.stringify(g)},`),
    '];',
    '',
  ].join('\n');
}

export function renderEvoSheet(input) {
  const { doc, wording } = input;
  const rows = new Map((wording.glosses ?? []).map((r) => [r.id, r]));
  const L = [
    `# Evolution Readiness glosses: review sheet (plan 023, unit EC8), generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-glosses.mjs\` from \`${EVO_AUTHORED}\`, the rows W4-E-* of \`${doc.wording}\``,
    `(its \`glosses\`), \`${doc.statements}\` and \`${doc.questions}\`. Do not edit by hand: the owner's marks are entered in the`,
    'authored files and the sheet is generated again.',
    '',
    '**Status: PROPOSED;** reviewed by the owner: no.',
    '',
    '**The rule** (plan 023 section 2.3, unit EC8): the words a fourth grader uses come first; a scientist\'s word is',
    'introduced by a gloss, never assumed. A gloss is present if and only if its word occurs in a statement, a central',
    'question or a wording row.',
    '',
    '## The eight words',
    '',
    '| Scientist\'s word | The plain word used instead | Times it occurs | Gloss |',
    '|---|---|---|---|',
    ...doc.words.map((w) => `| ${w.word} | ${cell(w.plain)} | ${evoOccurrences(w.word, input).length} | ${doc.glosses.find((g) => g.word === w.word)?.id ?? 'none'} |`),
    '',
    `**Result:** ${doc.glosses.length} gloss(es).`,
    '',
    '**How to answer.** To bring a scientist\'s word in, write it on the `- **Owner:**` line below with the place a student',
    'should first meet it; a gloss row is then drafted for that word. A line left blank keeps the plain words only.',
    '',
    '- **Owner:**',
    '',
  ];
  for (const g of doc.glosses) {
    const w = g.when.field ? `${g.when.event} with a \`${g.when.field}\` key` : g.when.event;
    L.push('---', '', `## ${g.id} ("${g.word}")`, '', `- **When:** the student's first ${w} in a page visit.`, `- **Where:** beside anchor \`${g.anchor}\`.`);
    for (const id of g.rows) {
      const r = rows.get(id);
      L.push(`- **Row** \`${id}\` (${r.status}). ${r.where}`, `  - **A:** ${r.a}`, `  - **B:** ${r.b || '(none)'}`, '  - **C:** drop (no gloss here).');
    }
    L.push(`- **Best guess:** ${g.bestGuess}`, '- **Owner:**', '');
  }
  L.push('---', '', '## Not built (for the record)', '', '| What | Why not |', '|---|---|');
  for (const n of doc.notBuilt || []) L.push(`| ${cell(n.what)} | ${cell(n.why)} |`);
  L.push('');
  return L.join('\n');
}

export function buildEvo(readFile = readRoot) {
  const input = loadEvo(readFile);
  const errs = checkEvoGlosses(input);
  if (errs.length) throw new Error(errs.join('\n'));
  return { input, ts: renderEvoTs(input), sheet: renderEvoSheet(input) };
}

export function checkEvoCommitted(readFile = readRoot) {
  let out;
  try {
    out = buildEvo(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  const errs = [];
  for (const [f, t] of [[EVO_TS_OUT, out.ts], [out.input.doc.sheet, out.sheet]]) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`EC8: ${f} differs from what the generator writes (rerun node scripts/pedagogy-glosses.mjs)`);
  }
  return errs;
}

// ---- Plan 028, unit OG: Evolution Readiness's vocabulary glosses (anchored by term in rendered text) ---------------
//
// Plan 028 section 10 (the owner, 2026-12-11: "Fix what's needed to show glosses."), with C-terms = yes (plan 028
// section 8e: "our text may use a real-curriculum term ... once its gloss is approved"). Input (read, never written):
// the twelve glosses of plan 028 unit RC, docs/pedagogy/store/authored/glosses-evo.proposed-2026-12-10.json (each with
// its own `status`; the owner approved all twelve in round 2, docs/completion/028-AP2.md), and the three files the EC8
// input names (to count OUR words). Output: apps/activity/src/curricula/evolution-readiness/vocabulary.ts
// (ER_VOCABULARY, the curriculum's `vocabulary`, contracts VocabularyGloss), read by features/vocabulary.ts. Wildfire's
// and the eight-word EC8 outputs above are not touched.
// Forms: the store lists none, so the term and its simple plural (the term + "s"), and only the term for a term ending
// in "s" ("hypothesis": "hypotheses" is not derived; docs/completion/028-OG.md lists the misses). No other form is
// invented.
// Fails if: a gloss's id is not GL-E-<words> or repeats; its word is empty or repeats; its text is empty; its status is
// neither approved (then with an `approvedBy` naming the owner's answer) nor draft; or a term occurs in OUR words (as
// EC8 counts them: statements, the questions and wording rows that are not the real curriculum's text) while its gloss
// is not approved (C-terms: our text may use a term only once its gloss is approved).
export const EVO_VOCAB_AUTHORED = 'docs/pedagogy/store/authored/glosses-evo.proposed-2026-12-10.json';
export const EVO_VOCAB_TS_OUT = 'apps/activity/src/curricula/evolution-readiness/vocabulary.ts';
export const evoVocabForms = (term) => (/s$/i.test(term) ? [term] : [term, `${term}s`]);
const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The whole-word, any-case pattern of a term's forms (a space in a term matches one or more spaces).
export const evoVocabPattern = (forms) => new RegExp(`\\b(?:${forms.map((f) => reEscape(f).replace(/ /g, '\\s+')).join('|')})\\b`, 'i');
const vocabGlosses = (vocab) => (Array.isArray(vocab.glosses) ? vocab.glosses : []);

export function loadEvoVocabulary(readFile = readRoot) {
  return { vocab: JSON.parse(readFile(EVO_VOCAB_AUTHORED)), ...loadEvo(readFile) };
}

// Where a term's forms occur in OUR words (EC8's counting, `evoOccurrences`'s sources, real text left out): [{in, id, text}].
export function evoVocabOurOccurrences(forms, { wording, statements, questions }) {
  const re = evoVocabPattern(forms);
  const out = [];
  for (const s of statements.statements ?? []) if (re.test(String(s.text ?? ''))) out.push({ in: 'statement', id: s.id, text: s.text });
  for (const q of questions.questions ?? []) if (!evoRealText(q.textBasis, q.source) && re.test(String(q.text ?? ''))) out.push({ in: 'question', id: q.id, text: q.text });
  for (const k of EVO_COUNTED_LISTS) for (const r of wording[k] ?? []) if (!evoRealText(r.basis, r.realSource)) for (const t of [r.text, ...(r.parts ?? [])]) if (typeof t === 'string' && re.test(t)) out.push({ in: 'wording row', id: r.id, text: t });
  return out;
}

export function checkEvoVocabulary(input) {
  const errs = [];
  const e = (m) => errs.push(`OG: ${m}`);
  const glosses = vocabGlosses(input.vocab);
  if (glosses.length === 0) e(`${EVO_VOCAB_AUTHORED}: no glosses`);
  const ids = new Set();
  const words = new Set();
  for (const g of glosses) {
    if (typeof g.id !== 'string' || !/^GL-E-[a-z0-9-]+$/.test(g.id)) e(`gloss id "${g.id}" is not GL-E-<words>`);
    if (ids.has(g.id)) e(`gloss ${g.id} appears twice`);
    ids.add(g.id);
    if (typeof g.word !== 'string' || !g.word.trim()) e(`${g.id}: no word`);
    else if (words.has(g.word.toLowerCase())) e(`${g.id}: a second gloss for "${g.word}"`);
    words.add(String(g.word).toLowerCase());
    if (typeof g.text !== 'string' || !g.text.trim()) e(`${g.id}: no text`);
    if (g.status !== 'approved' && g.status !== 'draft') e(`${g.id}: status "${g.status}" is neither approved nor draft`);
    if (g.status === 'approved' && (typeof g.approvedBy?.answer !== 'string' || !g.approvedBy.answer)) e(`${g.id}: approved with no approvedBy.answer (the owner's answer)`);
    if (typeof g.word === 'string' && g.word.trim() && g.status !== 'approved') {
      const found = evoVocabOurOccurrences(evoVocabForms(g.word), input);
      if (found.length > 0) e(`"${g.word}" occurs in our words (first: ${found[0].id}) and its gloss ${g.id} is not approved`);
    }
  }
  return errs;
}

export function renderEvoVocabularyTs({ vocab }) {
  const line = (g) => `  ${JSON.stringify({ id: g.id, term: g.word, forms: evoVocabForms(g.word), text: g.text, status: g.status })},`;
  return [
    '// GENERATED by `node scripts/pedagogy-glosses.mjs` from',
    `// \`${EVO_VOCAB_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 028, unit OG: the Evolution Readiness curriculum\'s `vocabulary` (contracts VocabularyGloss): glosses anchored by',
    '// term in the text the page renders, read by apps/activity/src/features/vocabulary.ts behind glosses=1. Only an',
    '// approved gloss is shown. Forms: the term and its simple plural (none for a term ending in "s").',
    '// Data only: this file imports a type and nothing else.',
    '',
    'import type { VocabularyGloss } from "@hazbot/contracts";',
    '',
    'export const ER_VOCABULARY: readonly VocabularyGloss[] = [',
    ...vocabGlosses(vocab).map(line),
    '];',
    '',
  ].join('\n');
}

export function buildEvoVocabulary(readFile = readRoot) {
  const input = loadEvoVocabulary(readFile);
  const errs = checkEvoVocabulary(input);
  if (errs.length) throw new Error(errs.join('\n'));
  return { input, ts: renderEvoVocabularyTs(input) };
}

export function checkEvoVocabularyCommitted(readFile = readRoot) {
  let out;
  try {
    out = buildEvoVocabulary(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  let have = null;
  try { have = readFile(EVO_VOCAB_TS_OUT); } catch { /* missing */ }
  return have === out.ts ? [] : [`OG: ${EVO_VOCAB_TS_OUT} differs from what the generator writes (rerun node scripts/pedagogy-glosses.mjs)`];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const errs = checkCommitted();
    for (const x of errs) console.error(x);
    process.exit(errs.length ? 1 : 0);
  }
  try {
    for (const f of run()) console.log(`wrote ${f}`);
  } catch (err) {
    console.error(`pedagogy-glosses: ${err.message}`);
    process.exit(1);
  }
}
