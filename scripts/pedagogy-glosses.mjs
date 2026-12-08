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

const { WILDFIRE_ANCHORS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-model.ts')).href);
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);
export const ANCHORS = Object.keys(WILDFIRE_ANCHORS);
export const PAGES = WILDFIRE_PAGE_TABLE.map((r) => r.id);

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function load(readFile = readRoot) {
  const doc = JSON.parse(readFile(AUTHORED));
  const wording = JSON.parse(readFile(doc.wording));
  const affordances = JSON.parse(readFile(doc.affordances));
  return { doc, wording, affordances };
}

export function checkGlosses({ doc, wording, affordances }, { anchors = ANCHORS, pages = PAGES } = {}) {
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
  const out = [[TS_OUT, ts], [input.doc.sheet, sheet]];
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
  return errs;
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
