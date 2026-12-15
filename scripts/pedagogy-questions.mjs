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
//
// Plan 023, unit EC2 (decision D8): Evolution Readiness's central questions, every one PROPOSED (D3). Plan 028, unit SQ
// (docs/completion/028-SQ.md): one per REAL Concord activity, keyed a1 to a10 (was one per plan 023 investigation, i1 to
// i4, withdrawn by the owner's ruling of 2026-12-10, plan 028 section 8a point 2).
// Input: docs/pedagogy/store/authored/questions-evo.json (rows {id: CQ-E-a<n>, activity: a<n>, pages, text (what a
// student sees), status: "proposed", teacherText (the full real question) with basis, source and locator}; open.pages);
// the page table packages/contracts/src/sims/evolution-readiness-page-table.ts (ER_PAGE_TABLE: each page's
// `sourceActivity` and `open`). Output: packages/contracts/src/statements/questions-evo.ts (EVO_QUESTIONS,
// EVO_QUESTION_PAGES, EVO_QUESTION_OPEN_PAGES).
// Fails if: the file's status is not PROPOSED; a row is not proposed; an id is not CQ-E-<activity> or is repeated; an
// activity is not a<n> of an activity with a non-open page, or has two rows; the rows are neither none (not yet
// written) nor exactly one per such activity; a row's pages are not exactly the page table's non-open pages of its
// activity, in the table's order; a row has no teacherText, or its basis is not verbatim or its source or locator is
// missing; open.pages is not the table's open pages (or, with no rows, empty); a forbidden word is in a question. The
// reading bar (plan 023 D9) is checked by scripts/pedagogy-check.mjs's E2 line (with its one owner exception).
//
// Plan 031, unit W1 (docs/plans/2026-12-14-031-feat-pinned-claims-and-tour-refinement-plan.md, last section; the owner,
// 2026-12-14: "Add questions and slides to wildfire and use for pills."): wildfire's central question, ONE for its
// Activity 2 (all three wildfire pages, a2p3, a2p4, a2p5, are Activity 2), PROPOSED: drafted by unit W, never approved by
// an agent; shown only with drafts=1 until the owner approves it on the sheet.
// Input: docs/pedagogy/store/authored/questions-wildfire.json (rows {id: CQ-W-a<n>, activity, pages, text (the
// recommended draft), status "proposed" (or "approved" with approvedBy naming the sheet and the answer), teacherText (the
// source sentence, verbatim) with basis "verbatim", source and locator, textBasis and paraphraseOf, and `alternatives`
// (the other candidate wordings, each with its source)}; open.pages); the wildfire page table
// packages/contracts/src/sims/wildfire-page-table.ts (WILDFIRE_PAGE_TABLE). Output:
// packages/contracts/src/statements/questions-wildfire.ts (WILDFIRE_QUESTIONS, WILDFIRE_QUESTION_PAGES,
// WILDFIRE_QUESTION_OPEN_PAGES).
// Fails if: the file's status is not PROPOSED; a row is neither proposed (with no approvedBy) nor approved with an
// approvedBy naming the sheet and the answer; an id is not CQ-W-<activity> or is repeated; an activity has two rows; a
// page is not a<n>p<m> of its own activity, or is in two activities; a row names a page the table does not have, or a page of the table in an activity that has a question is not in its pages
// (the table's later activities, a3 to a5, have pages the app does not serve and no question); teacherText is not found verbatim in its source file; a paraphrase names no
// paraphraseOf that is part of teacherText; the text or an alternative is over the reading bar (one sentence ending in
// "?", at most 15 words: the flood sheet's criterion 3) or holds a forbidden word; the sheet is not under
// docs/pedagogy/review/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { FORBIDDEN, evoOwnerMarked } from './pedagogy-scaffold-wording.mjs'; // Plan 028 AP: + evoOwnerMarked

export const AUTHORED = 'docs/pedagogy/store/authored/questions-flood.json';
export const TS_OUT = 'packages/contracts/src/statements/questions-flood.ts';
export const ID = /^CQ-F-a\d+$/;
export const ACTIVITY = /^a\d+$/;

export const VARIABLES_AUTHORED = 'docs/pedagogy/store/authored/question-variables-flood.json';
export const VARIABLES_TS_OUT = 'packages/contracts/src/statements/question-variables-flood.ts';
const WORDING = 'docs/pedagogy/store/authored/scaffold-wording-flood.json';
export const STEM = /^[a-z0-9]+( [a-z0-9]+)*$/;

const { FLOOD_PAGE_IDS } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/flooding-model.ts')).href);

// Plan 023, unit EC2: Evolution Readiness.
export const EVO_AUTHORED = 'docs/pedagogy/store/authored/questions-evo.json';
export const EVO_TS_OUT = 'packages/contracts/src/statements/questions-evo.ts';
export const EVO_ID = /^CQ-E-a\d+$/; // plan 028 SQ (was /^CQ-E-i\d+$/)
const { ER_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/evolution-readiness-page-table.ts')).href);
export const ER_PAGE_TABLE_FOR_TESTS = ER_PAGE_TABLE;

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// Plan 031, unit W1: wildfire.
export const WILDFIRE_AUTHORED = 'docs/pedagogy/store/authored/questions-wildfire.json';
export const WILDFIRE_TS_OUT = 'packages/contracts/src/statements/questions-wildfire.ts';
export const WILDFIRE_ID = /^CQ-W-a\d+$/;
export const WILDFIRE_READING_BAR = { maxWords: 15 };
const { WILDFIRE_PAGE_TABLE } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/wildfire-page-table.ts')).href);
export const WILDFIRE_PAGE_IDS_FOR_TESTS = WILDFIRE_PAGE_TABLE.map((r) => r.id);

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

// Plan 023, unit EC2: the checks of the Evolution Readiness table (see the header). Plan 028 SQ: by real activity.
// The activities a question is wanted for: every `a<sourceActivity>` with a non-open page, in the table's order.
export const evoQuestionActivities = (table = ER_PAGE_TABLE) => [...new Set(table.filter((r) => !r.open).map((r) => `a${r.sourceActivity}`))];

export function checkEvoQuestions(doc, table = ER_PAGE_TABLE) {
  const errs = [];
  const e = (m) => errs.push(`CQ-E: ${m}`);
  const activities = evoQuestionActivities(table);
  if (doc.status !== 'PROPOSED') e(`status is "${doc.status}", not PROPOSED (plan 023 D3)`);
  const rows = doc.questions ?? [];
  if (!Array.isArray(rows)) { e('questions is not a list'); return errs; }
  const ids = new Set();
  const acts = new Set();
  for (const q of rows) {
    if (!EVO_ID.test(q.id ?? '')) e(`id "${q.id}" is not CQ-E-a<n>`);
    if (ids.has(q.id)) e(`id ${q.id} appears twice`);
    ids.add(q.id);
    if (!activities.includes(q.activity)) e(`${q.id}: activity "${q.activity}" is not an activity of the page table with a non-open page (${activities.join(', ')})`);
    if (acts.has(q.activity)) e(`${q.id}: activity ${q.activity} has a second question`);
    acts.add(q.activity);
    if (q.id !== `CQ-E-${q.activity}`) e(`${q.id}: id is not CQ-E-${q.activity}`);
    // Plan 028, unit AP (G-Q1; the owner's DEC-guards yes, 2026-12-10): a row is proposed, or approved with the owner's
    // mark (evoOwnerMarked: approvedBy names docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, which names the row).
    // Old value: every row proposed, and no row with approvedBy. The file stays PROPOSED (the marks are per row).
    if (q.status === 'approved') { if (!evoOwnerMarked(q)) e(`${q.id}: status "approved" without the owner's mark (plan 023 D3)`); }
    else if (q.status !== 'proposed') e(`${q.id}: status "${q.status}" is not proposed (plan 023 D3)`);
    else if ('approvedBy' in q) e(`${q.id}: has approvedBy (only the owner approves)`);
    if (typeof q.text !== 'string' || !q.text.trim()) e(`${q.id}: no text`);
    else for (const f of FORBIDDEN) if (new RegExp(`\\b${f}\\b`, 'i').test(q.text)) e(`${q.id}: forbidden word "${f}"`);
    // Plan 028 SQ: the full real question and its provenance (the student's `text` may be a part of it, or the owner's
    // paraphrase).
    if (typeof q.teacherText !== 'string' || !q.teacherText.trim()) e(`${q.id}: no teacherText (the full real question)`);
    if (q.basis !== 'verbatim' || typeof q.source !== 'string' || !q.source || typeof q.locator !== 'string' || !q.locator) e(`${q.id}: teacherText needs basis "verbatim", a source and a locator`);
    if (!['verbatim', 'paraphrase'].includes(q.textBasis)) e(`${q.id}: textBasis "${q.textBasis}" is neither verbatim nor paraphrase`);
    else if (q.textBasis === 'verbatim' && typeof q.teacherText === 'string' && !q.teacherText.includes(q.text)) e(`${q.id}: text is "verbatim" but is not a part of teacherText`);
    else if (q.textBasis === 'paraphrase' && (typeof q.paraphraseOf !== 'string' || !String(q.teacherText).includes(q.paraphraseOf))) e(`${q.id}: a paraphrase names no paraphraseOf that is a part of teacherText`);
    const want = table.filter((r) => !r.open && `a${r.sourceActivity}` === q.activity).map((r) => r.id);
    if (JSON.stringify(q.pages) !== JSON.stringify(want)) e(`${q.id}: pages ${JSON.stringify(q.pages)} are not the page table's non-open pages of ${q.activity} ${JSON.stringify(want)}, in its order`);
  }
  if (rows.length && rows.length !== activities.length) e(`${rows.length} questions; want none (not yet written) or one per activity (${activities.length})`);
  const open = table.filter((r) => r.open).map((r) => r.id);
  if (!Array.isArray(doc.open?.pages)) e('open.pages is not a list');
  else if (JSON.stringify(doc.open.pages) !== JSON.stringify(open) && !(rows.length === 0 && doc.open.pages.length === 0)) e(`open.pages ${JSON.stringify(doc.open.pages)} is not the page table's open pages ${JSON.stringify(open)}`);
  return errs;
}

export function renderEvoTs(doc) {
  const rows = doc.questions ?? [];
  const pages = rows.flatMap((q) => q.pages.map((p) => [p, q.activity]));
  // Plan 028, unit AP: once every row is approved (the owner's marks), the table is flood's type, CentralQuestionRow,
  // and the curriculum reads it with no cast. Old value: always ProposedCentralQuestionRow.
  const allApproved = rows.length > 0 && rows.every((q) => q.status === 'approved');
  if (allApproved) {
    return [
      '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
      `// \`${EVO_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
      '//',
      '// Plan 028, unit SQ (was plan 023 D8\'s four investigation questions i1 to i4): Evolution Readiness\'s central questions,',
      '// one per real Concord activity (a1 to a10). Plan 028, unit AP: every one APPROVED by the owner (the rulings of plan 028',
      '// sections 8a and 8b; docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md). `text` is what a student sees; the full real',
      '// question (teacherText) stays in the authored table. Pages are the page table\'s',
      '// (packages/contracts/src/sims/evolution-readiness-page-table.ts).',
      '',
      'import type { CentralQuestionRow } from "./questions-flood";',
      '',
      '// A central question row whose words are proposed (CentralQuestionRow\'s status is "approved"). Kept for a later',
      '// proposed row; no row here is one.',
      'export type ProposedCentralQuestionRow = Omit<CentralQuestionRow, "status"> & { readonly status: "proposed" };',
      '',
      'export const EVO_QUESTIONS: readonly CentralQuestionRow[] = [',
      ...rows.map((q) => `  ${JSON.stringify({ id: q.id, activity: q.activity, text: q.text, status: q.status, pages: q.pages })},`),
      '];',
      '',
      '// Every non-open curriculum page -> its real activity (each in exactly one).',
      'export const EVO_QUESTION_PAGES: Readonly<Record<string, string>> = {',
      ...pages.map(([p, a]) => `  ${JSON.stringify(p)}: ${JSON.stringify(a)},`),
      '};',
      '',
      '// The open pages: no fixed question; the student writes one (the default) or chooses one of EVO_QUESTIONS.',
      `export const EVO_QUESTION_OPEN_PAGES: readonly string[] = ${JSON.stringify(doc.open?.pages ?? [])};`,
      '',
    ].join('\n');
  }
  const L = [
    '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
    `// \`${EVO_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 028, unit SQ (was plan 023 D8\'s four investigation questions i1 to i4): Evolution Readiness\'s central questions,',
    '// one per real Concord activity (a1 to a10), every one PROPOSED, NOT APPROVED (plan 023 D3): shown only with drafts=1',
    '// (the curriculum lists `questions` in `drafts`). `text` is what a student sees; the full real question (teacherText)',
    '// stays in the authored table. Pages are the page table\'s (packages/contracts/src/sims/evolution-readiness-page-table.ts).',
    '',
    'import type { CentralQuestionRow } from "./questions-flood";',
    '',
    '// A central question row whose words are proposed (CentralQuestionRow\'s status is "approved").',
    'export type ProposedCentralQuestionRow = Omit<CentralQuestionRow, "status"> & { readonly status: "proposed" };',
    '',
    'export const EVO_QUESTIONS: readonly ProposedCentralQuestionRow[] = [',
    ...rows.map((q) => `  ${JSON.stringify({ id: q.id, activity: q.activity, text: q.text, status: q.status, pages: q.pages })},`),
    '];',
    '',
    '// Every non-open curriculum page -> its real activity (each in exactly one).',
    'export const EVO_QUESTION_PAGES: Readonly<Record<string, string>> = {',
    ...pages.map(([p, a]) => `  ${JSON.stringify(p)}: ${JSON.stringify(a)},`),
    '};',
    '',
    '// The open pages: no fixed question; the student writes one (the default) or chooses one of EVO_QUESTIONS.',
    `export const EVO_QUESTION_OPEN_PAGES: readonly string[] = ${JSON.stringify(doc.open?.pages ?? [])};`,
    '',
  ];
  return L.join('\n');
}

// Plan 023, unit EC8: Evolution Readiness's keyword table (plan 021 OX3's mechanism), PROPOSED (plan 023 D3).
// Input: docs/pedagogy/store/authored/question-variables-evo.json and the starter rows of scaffold-wording-evo.json
// (`starters`, W-ST-variable-<id>). Output: packages/contracts/src/statements/question-variables-evo.ts
// (EVO_QUESTION_VARIABLES). Checked by checkVariables (flood's rules: the variables are exactly the starter vocabulary,
// in order; every stem lower-case words; no stem twice), and the status is PROPOSED.
export const EVO_VARIABLES_AUTHORED = 'docs/pedagogy/store/authored/question-variables-evo.json';
export const EVO_VARIABLES_TS_OUT = 'packages/contracts/src/statements/question-variables-evo.ts';
const EVO_WORDING = 'docs/pedagogy/store/authored/scaffold-wording-evo.json';

export function evoStarterVariables(readFile = readRoot) {
  const w = JSON.parse(readFile(EVO_WORDING));
  return (w.starters ?? []).map((r) => r.id).filter((id) => id.startsWith('W-ST-variable-')).map((id) => id.slice('W-ST-variable-'.length));
}

// Plan 028, unit AP (G-Q2; the owner's DEC-guards yes): a variable may carry the owner's mark (status "approved",
// approvedBy with row QV-<variable>); the file stays PROPOSED, and the generated table says APPROVED once every
// variable is marked (evoVariablesStatus). Old value: the file PROPOSED, and no mark.
export const evoVariablesStatus = (doc) => ((doc.variables ?? []).length > 0 && doc.variables.every((v) => v.status === 'approved') ? 'APPROVED' : doc.status);
export function checkEvoVariables(doc, vocabulary) {
  const errs = checkVariables(doc, vocabulary).map((x) => x.replace(/^OX3: /, 'EC8: '));
  if (doc.status !== 'PROPOSED') errs.push(`EC8: status is "${doc.status}", not PROPOSED (plan 023 D3)`);
  for (const v of doc.variables ?? []) {
    if (v.status === undefined && v.approvedBy === undefined) continue;
    if (v.status !== 'approved' || !evoOwnerMarked(v)) errs.push(`EC8: ${v.variable}: status ${JSON.stringify(v.status)} without the owner's mark (plan 023 D3)`);
  }
  return errs;
}

export function renderEvoVariablesTs(doc) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
    `// \`${EVO_VARIABLES_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 023, unit EC8: the keyword table that pre-selects the variable chips under a question the student wrote on an',
    evoVariablesStatus(doc) === 'APPROVED'
      ? '// open page of Evolution Readiness. Status APPROVED: every variable approved by the owner (plan 028 unit AP;\n// docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, rows QV-*).'
      : `// open page of Evolution Readiness (a10p8, a10p9). Status ${doc.status}: NOT APPROVED, the owner reviews it (plan 023 D3).`,
    '// Never shown to a student. The rule is apps/activity/src/evidence/question-variables.ts `questionVariables`, as for',
    '// flood\'s table (question-variables-flood.ts).',
    '',
    'import type { QuestionVariablesTable } from "./question-variables-flood";',
    '',
    'export const EVO_QUESTION_VARIABLES: QuestionVariablesTable = {',
    `  status: ${JSON.stringify(evoVariablesStatus(doc))},`,
    '  variables: [',
    ...doc.variables.map((v) => `    ${JSON.stringify({ variable: v.variable, stems: v.stems })},`),
    '  ],',
    '};',
    '',
  ];
  return L.join('\n');
}

// ---- Plan 031, unit W1: wildfire's central question (see the header) ------------------------------------------------
export const wordCount = (t) => String(t).trim().split(/\s+/).filter(Boolean).length;
function wildfireReading(t, where, e) {
  if (typeof t !== 'string' || !t.trim()) return e(`${where}: no text`);
  if (!/\?$/.test(t) || /[.?!]\s+\S/.test(t)) e(`${where}: "${t}" is not one question sentence ending in "?"`);
  if (wordCount(t) > WILDFIRE_READING_BAR.maxWords) e(`${where}: "${t}" has ${wordCount(t)} words (at most ${WILDFIRE_READING_BAR.maxWords})`);
  for (const f of FORBIDDEN) if (new RegExp(`\\b${f}\\b`, 'i').test(t)) e(`${where}: forbidden word "${f}"`);
}
export function checkWildfireQuestions(doc, readFile = readRoot, pageIds = WILDFIRE_PAGE_TABLE.map((r) => r.id)) {
  const errs = [];
  const e = (m) => errs.push(`CQ-W: ${m}`);
  if (doc.status !== 'PROPOSED') e(`status is "${doc.status}", not PROPOSED (an agent drafts; only the owner approves, row by row)`);
  if (typeof doc.sheet !== 'string' || !doc.sheet.startsWith('docs/pedagogy/review/')) e(`sheet "${doc.sheet}" is not under docs/pedagogy/review/`);
  const rows = doc.questions ?? [];
  if (!Array.isArray(rows)) { e('questions is not a list'); return errs; }
  const ids = new Set();
  const acts = new Set();
  const pageOf = new Map();
  for (const q of rows) {
    if (!WILDFIRE_ID.test(q.id ?? '')) e(`id "${q.id}" is not CQ-W-a<n>`);
    if (ids.has(q.id)) e(`id ${q.id} appears twice`);
    ids.add(q.id);
    if (!ACTIVITY.test(q.activity ?? '')) e(`${q.id}: activity "${q.activity}" is not a<n>`);
    if (acts.has(q.activity)) e(`${q.id}: activity ${q.activity} has a second question (one per activity)`);
    acts.add(q.activity);
    if (q.id !== `CQ-W-${q.activity}`) e(`${q.id}: id is not CQ-W-${q.activity}`);
    if (q.status === 'approved') {
      const by = q.approvedBy;
      if (!by || by.sheet !== doc.sheet || typeof by.answer !== 'string' || !by.answer) e(`${q.id}: approved with no approvedBy naming the sheet and the answer`);
    } else if (q.status !== 'proposed') e(`${q.id}: status "${q.status}" is neither proposed nor approved`);
    else if ('approvedBy' in q) e(`${q.id}: has approvedBy (only the owner approves)`);
    wildfireReading(q.text, q.id, e);
    for (const [i, a] of (q.alternatives ?? []).entries()) {
      wildfireReading(a.text, `${q.id} alternative ${i + 1}`, e);
      if (typeof a.source !== 'string' || !a.source) e(`${q.id} alternative ${i + 1}: no source`);
    }
    if (typeof q.teacherText !== 'string' || !q.teacherText.trim()) e(`${q.id}: no teacherText (the source sentence)`);
    if (q.basis !== 'verbatim' || typeof q.source !== 'string' || !q.source || typeof q.locator !== 'string' || !q.locator) e(`${q.id}: teacherText needs basis "verbatim", a source and a locator`);
    else {
      let src = '';
      try { src = readFile(q.source); } catch { e(`${q.id}: source ${q.source} cannot be read`); }
      if (src && typeof q.teacherText === 'string' && !src.includes(q.teacherText)) e(`${q.id}: teacherText is not in ${q.source} verbatim`);
    }
    if (q.textBasis === 'verbatim') { if (typeof q.teacherText === 'string' && !q.teacherText.includes(q.text)) e(`${q.id}: text is "verbatim" but is not a part of teacherText`); }
    else if (q.textBasis === 'paraphrase') { if (typeof q.paraphraseOf !== 'string' || !String(q.teacherText).includes(q.paraphraseOf)) e(`${q.id}: a paraphrase names no paraphraseOf that is a part of teacherText`); }
    else e(`${q.id}: textBasis "${q.textBasis}" is neither verbatim nor paraphrase`);
    if (!Array.isArray(q.pages) || !q.pages.length) e(`${q.id}: no pages`);
    for (const p of q.pages ?? []) {
      if (!new RegExp(`^${q.activity}p\\d+$`).test(p)) e(`${q.id}: page "${p}" is not a page of activity ${q.activity}`);
      if (pageOf.has(p)) e(`page ${p} is in two activities (${pageOf.get(p)}, ${q.activity})`);
      pageOf.set(p, q.activity);
      if (!pageIds.includes(p)) e(`${q.id}: page ${p} is not a page of the wildfire page table`);
    }
  }
  // Every page of the table in an activity that has a question is in that question's pages (the table also lists pages
  // of later activities, a3 to a5, that the app does not serve yet and that have no question).
  for (const p of pageIds) {
    const act = /^(a\d+)p\d+$/.exec(p)?.[1];
    if (act !== undefined && acts.has(act) && pageOf.get(p) !== act) e(`wildfire page ${p} of activity ${act} is not in ${act}'s question's pages`);
  }
  if (!Array.isArray(doc.open?.pages)) e('open.pages is not a list');
  else for (const p of doc.open.pages) if (pageOf.has(p)) e(`open page ${p} is also an activity page`);
  return errs;
}

export function renderWildfireTs(doc) {
  const rows = doc.questions ?? [];
  const pages = rows.flatMap((q) => q.pages.map((p) => [p, q.activity]));
  return [
    '// GENERATED by `node scripts/pedagogy-questions.mjs` from',
    `// \`${WILDFIRE_AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    '// Plan 031, unit W1 (the owner, 2026-12-14: "Add questions and slides to wildfire and use for pills."): wildfire\'s',
    '// central question, one for its Activity 2 (pages a2p3, a2p4, a2p5). A "proposed" row is a draft by unit W, NOT',
    '// APPROVED: the question feature shows it only with drafts=1, marked (apps/activity/src/features/question-switch.ts',
    `// \`questionPlace\`). The owner's sheet is ${doc.sheet}; the alternatives and sources`,
    '// stay in the authored table.',
    '',
    'import type { CentralQuestionRow } from "./questions-flood";',
    'import type { ProposedCentralQuestionRow } from "./questions-evo";',
    '',
    'export const WILDFIRE_QUESTIONS: readonly (CentralQuestionRow | ProposedCentralQuestionRow)[] = [',
    ...rows.map((q) => `  ${JSON.stringify({ id: q.id, activity: q.activity, text: q.text, status: q.status, pages: q.pages })},`),
    '];',
    '',
    '// Every wildfire page -> its activity (each in exactly one).',
    'export const WILDFIRE_QUESTION_PAGES: Readonly<Record<string, string>> = {',
    ...pages.map(([p, a]) => `  ${JSON.stringify(p)}: ${JSON.stringify(a)},`),
    '};',
    '',
    '// The pages with no fixed question (none on wildfire).',
    `export const WILDFIRE_QUESTION_OPEN_PAGES: readonly string[] = ${JSON.stringify(doc.open?.pages ?? [])};`,
    '',
  ].join('\n');
}

export function buildWildfire(readFile = readRoot) {
  const doc = JSON.parse(readFile(WILDFIRE_AUTHORED));
  const errs = checkWildfireQuestions(doc, readFile);
  if (errs.length) throw new Error(errs.join('\n'));
  return { doc, ts: renderWildfireTs(doc) };
}

export function buildEvo(readFile = readRoot) {
  const doc = JSON.parse(readFile(EVO_AUTHORED));
  const errs = checkEvoQuestions(doc);
  // Plan 023, unit EC8: and the keyword table (was: the questions only; `vars` and `varsTs` are new fields).
  const vars = JSON.parse(readFile(EVO_VARIABLES_AUTHORED));
  errs.push(...checkEvoVariables(vars, evoStarterVariables(readFile)));
  if (errs.length) throw new Error(errs.join('\n'));
  return { doc, ts: renderEvoTs(doc), vars, varsTs: renderEvoVariablesTs(vars) };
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
  // Plan 023, unit EC2: and questions-evo.ts (was the two flood files only).
  const evo = buildEvo(readFile);
  // Plan 023, unit EC8: and question-variables-evo.ts (was the three files without it).
  // Plan 031, unit W1: and questions-wildfire.ts (was the four files without it).
  const wildfire = buildWildfire(readFile);
  for (const [f, t] of [[TS_OUT, ts], [VARIABLES_TS_OUT, varsTs], [EVO_TS_OUT, evo.ts], [EVO_VARIABLES_TS_OUT, evo.varsTs], [WILDFIRE_TS_OUT, wildfire.ts]]) {
    mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
    writeFileSync(path.join(root, f), t);
  }
  return [TS_OUT, VARIABLES_TS_OUT, EVO_TS_OUT, EVO_VARIABLES_TS_OUT, WILDFIRE_TS_OUT];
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
  // Plan 023, unit EC2: questions-evo.ts.
  let evo;
  try {
    evo = buildEvo(readFile);
  } catch (err) {
    return [...errs, ...String(err.message).split('\n')];
  }
  let have = null;
  try { have = readFile(EVO_TS_OUT); } catch { /* missing */ }
  if (have !== evo.ts) errs.push(`CQ-E: ${EVO_TS_OUT} differs from what the generator writes (rerun node scripts/pedagogy-questions.mjs)`);
  // Plan 023, unit EC8: question-variables-evo.ts.
  let haveVars = null;
  try { haveVars = readFile(EVO_VARIABLES_TS_OUT); } catch { /* missing */ }
  if (haveVars !== evo.varsTs) errs.push(`EC8: ${EVO_VARIABLES_TS_OUT} differs from what the generator writes (rerun node scripts/pedagogy-questions.mjs)`);
  // Plan 031, unit W1: questions-wildfire.ts.
  let wildfire;
  try {
    wildfire = buildWildfire(readFile);
  } catch (err) {
    return [...errs, ...String(err.message).split('\n')];
  }
  let haveWildfire = null;
  try { haveWildfire = readFile(WILDFIRE_TS_OUT); } catch { /* missing */ }
  if (haveWildfire !== wildfire.ts) errs.push(`CQ-W: ${WILDFIRE_TS_OUT} differs from what the generator writes (rerun node scripts/pedagogy-questions.mjs)`);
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
