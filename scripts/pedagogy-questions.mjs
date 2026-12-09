#!/usr/bin/env node
// Plan 020, unit CQ1 (docs/plans/2026-12-08-020-feat-central-question-and-notebook-plan.md, section A, "Owner's answers"
// and "Units"): the flood curriculum's central questions, one per activity, from the authored table to the generated
// table the common feature reads.
//   node scripts/pedagogy-questions.mjs           write the output
//   node scripts/pedagogy-questions.mjs --check   exit 1 if the table fails its checks or the output would change
//
// Input (read, never written): docs/pedagogy/store/authored/questions-flood.json (APPROVED: the five questions of the
// review sheet docs/pedagogy/review/central-questions-flood-2026-12-08.md, section "Owner's answers (2026-12-08,
// verbatim) — APPROVED"); the sheet itself (read only, to check each question's words against its approved table); and
// packages/contracts/src/sims/flooding-model.ts (FLOOD_PAGE_IDS, the nine curriculum pages).
// Output: packages/contracts/src/statements/questions-flood.ts: FLOOD_QUESTIONS (id, activity, text, status, pages),
// FLOOD_QUESTION_PAGES (page -> activity) and FLOOD_QUESTION_OPEN_PAGES (the pages with no fixed question, where the
// student writes or chooses one). The flood curriculum's `questions` member (apps/activity/src/curricula/geo-flood-678)
// names them; apps/activity/src/features/question.ts shows them.
//
// Fails (with every problem named) if: the file is not APPROVED; an id is repeated or is not CQ-F-<activity>; an
// activity is repeated or is not a<n>; a row is not approved, or has no approvedBy naming the sheet and the answer; the
// sheet's approved table does not hold exactly the row's text for its activity ("| <n>, <title> | <text>"); a page is
// not a<n>p<m> of its own activity, or is in two activities; a curriculum page is in no activity; an open page is also
// an activity page; a forbidden word (scaffold-wording's FORBIDDEN) is in a question. Output bytes depend on the inputs
// only.
//
// Plan 021, unit OX3 (docs/plans/2026-12-09-021-feat-open-exploration-plan.md, section 4.3 item 2 (a)): also the keyword
// table that pre-selects the variable chips under a written question on the open page.
// Input: docs/pedagogy/store/authored/question-variables-flood.json (PROPOSED until the owner approves it) and the
// starter rows of docs/pedagogy/store/authored/scaffold-wording-flood.json (`starters`, W-ST-variable-<id>: the variable
// vocabulary). Output: packages/contracts/src/statements/question-variables-flood.ts (FLOOD_QUESTION_VARIABLES).
// Fails if: the status is neither PROPOSED nor APPROVED; the variables are not exactly the starter vocabulary, in its
// order; a variable has no stem; a stem is not lower-case words of letters and digits separated by one space; a stem
// appears twice anywhere in the table.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { FORBIDDEN } from './pedagogy-scaffold-wording.mjs';

export const AUTHORED = 'docs/pedagogy/store/authored/questions-flood.json';
export const TS_OUT = 'packages/contracts/src/statements/questions-flood.ts';
export const ID = /^CQ-F-a\d+$/;
export const ACTIVITY = /^a\d+$/;

export const VARIABLES_AUTHORED = 'docs/pedagogy/store/authored/question-variables-flood.json';
export const VARIABLES_TS_OUT = 'packages/contracts/src/statements/question-variables-flood.ts';
const WORDING = 'docs/pedagogy/store/authored/scaffold-wording-flood.json';
export const STEM = /^[a-z0-9]+( [a-z0-9]+)*$/;

const { FLOOD_PAGE_IDS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/flooding-model.ts')).href);

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function checkQuestions(doc, readFile = readRoot, pageIds = FLOOD_PAGE_IDS) {
  const errs = [];
  const e = (m) => errs.push(`CQ1: ${m}`);
  if (doc.status !== 'APPROVED') e(`status is "${doc.status}", not APPROVED`);
  let sheet = '';
  try { sheet = readFile(doc.sheet); } catch { e(`sheet ${doc.sheet} cannot be read`); }
  const approvedTable = sheet.split('## Owner\'s answers (2026-12-08, verbatim) — APPROVED')[1] ?? '';
  if (sheet && !approvedTable) e(`sheet ${doc.sheet} has no "Owner's answers ... APPROVED" section`);
  const ids = new Set();
  const acts = new Set();
  const pageOf = new Map();
  for (const q of doc.questions ?? []) {
    if (!ID.test(q.id ?? '')) e(`id "${q.id}" is not CQ-F-a<n>`);
    if (ids.has(q.id)) e(`id ${q.id} appears twice`);
    ids.add(q.id);
    if (!ACTIVITY.test(q.activity ?? '')) e(`${q.id}: activity "${q.activity}" is not a<n>`);
    if (acts.has(q.activity)) e(`${q.id}: activity ${q.activity} has a second question (one per activity: the owner's Q-A1)`);
    acts.add(q.activity);
    if (q.id !== `CQ-F-${q.activity}`) e(`${q.id}: id is not CQ-F-${q.activity}`);
    if (q.status !== 'approved') e(`${q.id}: status "${q.status}" is not approved`);
    const by = q.approvedBy;
    if (!by || by.sheet !== doc.sheet || typeof by.answer !== 'string' || !by.answer) e(`${q.id}: no approvedBy naming the sheet and the answer`);
    if (typeof q.text !== 'string' || !q.text) e(`${q.id}: no text`);
    else {
      const n = String(q.activity).slice(1);
      if (approvedTable && !approvedTable.includes(`| ${n}, ${q.title} | ${q.text} |`) && !approvedTable.includes(`| ${n}, ${q.title} | ${q.text} *(`)) {
        e(`${q.id}: the sheet's approved table does not hold "${q.text}" for activity ${n}, ${q.title}`);
      }
      for (const f of FORBIDDEN) if (new RegExp(`\\b${f}\\b`, 'i').test(q.text)) e(`${q.id}: forbidden word "${f}"`);
    }
    if (!Array.isArray(q.pages) || !q.pages.length) e(`${q.id}: no pages`);
    for (const p of q.pages ?? []) {
      if (!new RegExp(`^${q.activity}p\\d+$`).test(p)) e(`${q.id}: page "${p}" is not a page of activity ${q.activity}`);
      if (pageOf.has(p)) e(`page ${p} is in two activities (${pageOf.get(p)}, ${q.activity})`);
      pageOf.set(p, q.activity);
    }
  }
  for (const p of pageIds) if (!pageOf.has(p)) e(`curriculum page ${p} is in no activity`);
  for (const p of pageOf.keys()) if (!pageIds.includes(p)) e(`page ${p} is not a curriculum page (FLOOD_PAGE_IDS)`);
  for (const p of doc.open?.pages ?? []) if (pageOf.has(p)) e(`open page ${p} is also an activity page`);
  if (!Array.isArray(doc.open?.pages)) e('open.pages is not a list');
  return errs;
}

export function renderTs(doc) {
  const pages = doc.questions.flatMap((q) => q.pages.map((p) => [p, q.activity]));
  const L = [
    '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
    `// \`${AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 020, unit CQ1: the flood curriculum\'s central questions, one per activity (the owner\'s Q-A1), each APPROVED',
    `// (${doc.sheet}, "Owner's answers (2026-12-08, verbatim) — APPROVED").`,
    '// The flood curriculum\'s `questions` member (contracts curriculum.ts `CurriculumQuestions`) names these tables;',
    '// apps/activity/src/features/question.ts shows the page\'s activity question at the top centre (question=1).',
    '',
    'export interface CentralQuestionRow {',
    '  // CQ-F-<activity>.',
    '  readonly id: string;',
    '  // The activity id (a<n>), as the page ids begin.',
    '  readonly activity: string;',
    '  // The approved words, shown as they are (plain font; never restyled).',
    '  readonly text: string;',
    '  readonly status: "approved";',
    '  readonly pages: readonly string[];',
    '}',
    '',
    'export const FLOOD_QUESTIONS: readonly CentralQuestionRow[] = [',
    ...doc.questions.map((q) => `  ${JSON.stringify({ id: q.id, activity: q.activity, text: q.text, status: q.status, pages: q.pages })},`),
    '];',
    '',
    '// Every curriculum page -> its activity (each in exactly one).',
    'export const FLOOD_QUESTION_PAGES: Readonly<Record<string, string>> = {',
    ...pages.map(([p, a]) => `  ${JSON.stringify(p)}: ${JSON.stringify(a)},`),
    '};',
    '',
    '// The pages with no fixed question: the student writes one (the default) or chooses one of FLOOD_QUESTIONS.',
    `export const FLOOD_QUESTION_OPEN_PAGES: readonly string[] = ${JSON.stringify(doc.open.pages)};`,
    '',
  ];
  return L.join('\n');
}

// The starter vocabulary's variable ids, in order (rows W-ST-variable-<id> of the wording table's `starters`).
export function starterVariables(readFile = readRoot) {
  const w = JSON.parse(readFile(WORDING));
  return (w.starters ?? []).map((r) => r.id).filter((id) => id.startsWith('W-ST-variable-')).map((id) => id.slice('W-ST-variable-'.length));
}

export function checkVariables(doc, vocabulary) {
  const errs = [];
  const e = (m) => errs.push(`OX3: ${m}`);
  if (doc.status !== 'PROPOSED' && doc.status !== 'APPROVED') e(`status is "${doc.status}", neither PROPOSED nor APPROVED`);
  const ids = (doc.variables ?? []).map((v) => v.variable);
  if (JSON.stringify(ids) !== JSON.stringify(vocabulary)) e(`variables ${JSON.stringify(ids)} are not the starter vocabulary ${JSON.stringify(vocabulary)}, in its order`);
  const seen = new Map();
  for (const v of doc.variables ?? []) {
    if (!Array.isArray(v.stems) || !v.stems.length) e(`${v.variable}: no stems`);
    for (const s of v.stems ?? []) {
      if (typeof s !== 'string' || !STEM.test(s)) e(`${v.variable}: stem ${JSON.stringify(s)} is not lower-case words of letters and digits`);
      if (seen.has(s)) e(`stem "${s}" appears twice (${seen.get(s)}, ${v.variable})`);
      seen.set(s, v.variable);
    }
  }
  return errs;
}

export function renderVariablesTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
    `// \`${VARIABLES_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    `// Plan 021, unit OX3: the keyword table that pre-selects the variable chips under a question the student wrote on the`,
    `// open flood page (section 4.3 item 2 (a)). Status ${doc.status}${doc.status === 'PROPOSED' ? ': NOT APPROVED, the owner reviews it' : ''}. Never shown to a student.`,
    '// The rule (apps/activity/src/evidence/question-variables.ts `questionVariables`): lower-case, split at every character',
    '// that is not a letter or a digit; a stem matches a word that begins with it (a stem of several words, that many',
    '// consecutive words); the variables named, in this table\'s order. No fuzzy matching, no model.',
    '',
    'export interface QuestionVariableRow {',
    '  // A variable id of the simulation\'s starter vocabulary (= the claim map\'s `causes` ids).',
    '  readonly variable: string;',
    '  readonly stems: readonly string[];',
    '}',
    '',
    'export interface QuestionVariablesTable {',
    '  readonly status: "PROPOSED" | "APPROVED";',
    '  readonly variables: readonly QuestionVariableRow[];',
    '}',
    '',
    'export const FLOOD_QUESTION_VARIABLES: QuestionVariablesTable = {',
    `  status: ${JSON.stringify(doc.status)},`,
    '  variables: [',
    ...doc.variables.map((v) => `    ${JSON.stringify({ variable: v.variable, stems: v.stems })},`),
    '  ],',
    '};',
    '',
  ];
  return L.join('\n');
}

export function build(readFile = readRoot) {
  const doc = JSON.parse(readFile(AUTHORED));
  const errs = checkQuestions(doc, readFile);
  const vars = JSON.parse(readFile(VARIABLES_AUTHORED));
  errs.push(...checkVariables(vars, starterVariables(readFile)));
  if (errs.length) throw new Error(errs.join('\n'));
  return { doc, ts: renderTs(doc), vars, varsTs: renderVariablesTs(vars) };
}

export function run(readFile = readRoot, root = ROOT) {
  const { ts, varsTs } = build(readFile);
  for (const [f, t] of [[TS_OUT, ts], [VARIABLES_TS_OUT, varsTs]]) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  return [TS_OUT, VARIABLES_TS_OUT];
}

export function checkCommitted(readFile = readRoot) {
  let out;
  try {
    out = build(readFile);
  } catch (err) {
    return String(err.message).split('\n');
  }
  const errs = [];
  for (const [f, t, unit] of [[TS_OUT, out.ts, 'CQ1'], [VARIABLES_TS_OUT, out.varsTs, 'OX3']]) {
    let have = null;
    try { have = readFile(f); } catch { /* missing */ }
    if (have !== t) errs.push(`${unit}: ${f} differs from what the generator writes (rerun node scripts/pedagogy-questions.mjs)`);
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
    console.error(`pedagogy-questions: ${err.message}`);
    process.exit(1);
  }
}
