#!/usr/bin/env node
// Plan 019, unit F4: wildfire's situations member (docs/plans/2026-12-06-019-feat-affordances-across-simulations-plan.md,
// "F4"; section 6a, OD6 reversed).
//   node scripts/pedagogy-situations.mjs            writes the curriculum's situations table and the owner's review sheet
//   node scripts/pedagogy-situations.mjs --check    checks the authored file and that both outputs are current
//
// Input (read, never written):
//  - docs/pedagogy/store/authored/situations-wildfire.json (F4, PROPOSED): the parameters (`defaults`, flood's D3 to D10
//    in flood's shape) with a basis, options and a best guess for each (`defaultsBasis`); the rows (flood's row shape),
//    each with what it raises, its basis, options and a best guess; how the table and the causal engine coexist
//    (`coexistence`); and what was not built (`notBuilt`).
// Outputs:
//  - apps/activity/src/curricula/wildfire-830/situations.ts (GENERATED): WILDFIRE_SCAFFOLD_DEFAULTS,
//    WILDFIRE_SITUATION_ROWS and WILDFIRE_SITUATIONS, the wildfire curriculum's `situations` member (K10); ids, closed
//    names and numbers only, no words;
//  - docs/pedagogy/review/situations-wildfire.md (GENERATED): the owner's sheet, one section for the coexistence rule,
//    one per row and one per parameter, each with its options, the best guess and an empty owner line. The owner's marks
//    are entered in the authored file, never in the sheet.
//
// Fails (exit 1), naming the entry, if: the file is not PROPOSED with reviewed_by_owner false, or APPROVED with true;
// the parameters are not exactly d3 to d10 in flood's shape, or d8.pausedPastPeak is not false (a fire has no peak), or
// d7.signs is not "never" (single signs are retired on wildfire); a parameter has no basis, options or best guess; a row
// id is repeated or is not one of the common row ids (the scheduler's, flood-scheduler.ts); a row is raised by a trigger
// wildfire's reader does not fire (WILDFIRE_TRIGGERS), or names a move wildfire's carrier cannot carry
// (WILDFIRE_ROW_MOVES: the engine card's existing pose:card; apps/activity's test checks it is a move of contracts'
// MOVES with the `rule` channel and approved-table words); a row has a point to drop (wildfire raises no point), a new
// move, or no options or best guess; the coexistence rule has no options or best guess. Unit M1 (the owner's G2 marks,
// 2026-12-07; docs/completion/019-M1.md): an `owner` (the owner's mark, as the sheet's Owner line shows it) on the
// coexistence rule, a row or a parameter is a non-empty string; an APPROVED file has an owner mark on every one of them
// and a `review` record (date, by, how, the owner's answer verbatim, how it was applied); a PROPOSED file has neither.
// Output bytes depend on the input only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';

export const AUTHORED = 'docs/pedagogy/store/authored/situations-wildfire.json';
export const TS_OUT = 'apps/activity/src/curricula/wildfire-830/situations.ts';
// The row ids the common scheduler orders (curricula/geo-flood-678/situations.ts FloodSituationRowId).
export const COMMON_ROW_IDS = ['R-revisit', 'R-card', 'R-suggest', 'R-display', 'R-slider', 'R-first-run'];
// What apps/activity/src/engine/external/wildfire-situations.ts raises candidates at.
export const WILDFIRE_TRIGGERS = ['seen-enough'];
// What its carrier (engine/external/propose.ts carryRule) carries: the engine card's posing.
export const WILDFIRE_ROW_MOVES = ['pose:card'];
export const DECISIONS = ['d3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd10'];

const readRoot = (f) => readFileSync(path.join(ROOT, f), 'utf8');

export function load(readFile = readRoot) {
  return { doc: JSON.parse(readFile(AUTHORED)) };
}

const isObj = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);
const hasChoices = (x) => Array.isArray(x.options) && x.options.length >= 2 && x.options.every((o) => typeof o === 'string' && o) && typeof x.bestGuess === 'string' && x.bestGuess !== '';

export function checkDefaults(d) {
  const errs = [];
  const e = (m) => errs.push(`F4: defaults: ${m}`);
  if (!isObj(d)) return ['F4: defaults: not an object'];
  const keys = Object.keys(d).sort();
  if (JSON.stringify(keys) !== JSON.stringify([...DECISIONS].sort())) e(`keys ${keys.join(', ')} are not ${DECISIONS.join(', ')}`);
  if (!['moment', 'reach'].includes(d.d3)) e(`d3 "${d.d3}" is not moment or reach`);
  const d4 = d.d4 ?? {};
  for (const k of ['maxMoves', 'maxCards', 'quietMs']) if (!Number.isInteger(d4[k]) || d4[k] < 0) e(`d4.${k} is not a whole number`);
  if (typeof d4.promptsCount !== 'boolean') e('d4.promptsCount is not true or false');
  if (d4.per !== undefined && !['visit', 'run'].includes(d4.per)) e(`d4.per "${d4.per}" is not visit or run`);
  if (!['priority', 'first-come'].includes(d.d5)) e(`d5 "${d.d5}" is not priority or first-come`);
  if (!['run-can-bear', 'always'].includes(d.d6)) e(`d6 "${d.d6}" is not run-can-bear or always`);
  if (!['knowledge', 'rival'].includes(d.d7?.side)) e(`d7.side "${d.d7?.side}" is not knowledge or rival`);
  if (d.d7?.signs !== 'never') e(`d7.signs "${d.d7?.signs}" is not never (single signs are retired on wildfire)`);
  if (d.d8?.pausedPastPeak !== false) e('d8.pausedPastPeak is not false (a fire has no peak; wildfire facts have no pausedPastPeak)');
  if (typeof d.d8?.heldToNextEntry !== 'boolean') e('d8.heldToNextEntry is not true or false');
  if (!['first-act', 'returned-only'].includes(d.d9)) e(`d9 "${d.d9}" is not first-act or returned-only`);
  if (!['approved', 'withheld'].includes(d.d10)) e(`d10 "${d.d10}" is not approved or withheld`);
  return errs;
}

export function checkSituations({ doc }) {
  const errs = [];
  const e = (m) => errs.push(`F4: ${m}`);
  if (doc.sim !== 'wildfire-model') e(`sim "${doc.sim}" is not wildfire-model`);
  if (doc.curriculum !== 'wildfire-830') e(`curriculum "${doc.curriculum}" is not wildfire-830`);
  const proposed = doc.status === 'PROPOSED' && doc.reviewed_by_owner === false;
  const approved = doc.status === 'APPROVED' && doc.reviewed_by_owner === true;
  if (!proposed && !approved) e(`status ${doc.status} with reviewed_by_owner ${doc.reviewed_by_owner}: PROPOSED goes with false, APPROVED with true`);
  if (typeof doc.sheet !== 'string' || !doc.sheet.startsWith('docs/pedagogy/review/')) e(`sheet "${doc.sheet}" is not under docs/pedagogy/review/`);
  const c = doc.coexistence;
  if (!isObj(c) || typeof c.rule !== 'string' || !c.rule || !hasChoices(c)) e('coexistence has no rule, options or best guess');
  errs.push(...checkDefaults(doc.defaults));
  const basis = Array.isArray(doc.defaultsBasis) ? doc.defaultsBasis : [];
  for (const k of DECISIONS) {
    const b = basis.filter((x) => x.decision === k);
    if (b.length !== 1) e(`defaultsBasis: ${k} appears ${b.length} times`);
    else if (typeof b[0].basis !== 'string' || !b[0].basis || !hasChoices(b[0])) e(`defaultsBasis: ${k} has no basis, options or best guess`);
  }
  for (const b of basis) if (!DECISIONS.includes(b.decision)) e(`defaultsBasis: ${b.decision} is not a decision`);
  if (!Array.isArray(doc.rows) || doc.rows.length === 0) e('no rows');
  const ids = new Set();
  for (const r of doc.rows || []) {
    const id = r.id;
    if (!COMMON_ROW_IDS.includes(id)) e(`row ${id} is not a common row id (${COMMON_ROW_IDS.join(', ')})`);
    if (ids.has(id)) e(`row ${id} appears twice`);
    ids.add(id);
    if (typeof r.situation !== 'string' || !r.situation) e(`${id}: no situation`);
    if (!Array.isArray(r.folds) || !r.folds.every((f) => typeof f === 'string')) e(`${id}: folds is not a list of names`);
    if (!Array.isArray(r.when) || r.when.length === 0) e(`${id}: no trigger`);
    for (const w of r.when || []) if (!WILDFIRE_TRIGGERS.includes(w)) e(`${id}: trigger ${w} is not one wildfire's reader fires (${WILDFIRE_TRIGGERS.join(', ')})`);
    if (!WILDFIRE_ROW_MOVES.includes(r.move)) e(`${id}: move ${r.move} is not one wildfire's carrier carries (${WILDFIRE_ROW_MOVES.join(', ')})`);
    if (typeof r.card !== 'boolean') e(`${id}: card is not true or false`);
    if (!Number.isInteger(r.priority) || r.priority < 1) e(`${id}: priority is not a whole number from 1`);
    if (!['moment', 'reach'].includes(r.check)) e(`${id}: check "${r.check}" is not moment or reach`);
    if (r.dropWhen !== null) e(`${id}: dropWhen "${r.dropWhen}": wildfire raises no point to drop`);
    if (r.newMove !== false) e(`${id}: newMove is not false (wildfire's rows use existing moves only)`);
    for (const k of ['what', 'basis']) if (typeof r[k] !== 'string' || !r[k]) e(`${id}: no ${k}`);
    if (!hasChoices(r)) e(`${id}: no options or best guess`);
  }
  if (!Array.isArray(doc.notBuilt)) e('notBuilt is not a list');
  // Unit M1: the owner's marks. Each answerable entry (coexistence, every row, every parameter) carries its mark when
  // the file is APPROVED, and none while it is PROPOSED.
  const answerable = [['coexistence', c ?? {}], ...(doc.rows || []).map((r) => [r.id, r]), ...basis.map((b) => [b.decision, b])];
  for (const [name, x] of answerable) {
    if (x.owner !== undefined && (typeof x.owner !== 'string' || !x.owner)) e(`${name}: owner is not the owner's mark`);
    if (approved && x.owner === undefined) e(`${name}: APPROVED with no owner mark`);
    if (proposed && x.owner !== undefined) e(`${name}: an owner mark on a PROPOSED file`);
  }
  const rv = doc.review;
  if (approved && (!isObj(rv) || ['date', 'by', 'how', 'answer', 'applied'].some((k) => typeof rv[k] !== 'string' || !rv[k]))) e('APPROVED with no review record (date, by, how, answer, applied)');
  if (proposed && rv !== undefined) e('a review record on a PROPOSED file');
  return errs;
}

// The member's data: the row fields the scheduler and the reader use (flood's FloodSituationRow), in a fixed order.
const ROW_FIELDS = ['id', 'situation', 'folds', 'when', 'move', 'card', 'priority', 'check', 'dropWhen', 'newMove'];
const rowData = (r) => Object.fromEntries(ROW_FIELDS.map((k) => [k, r[k]]));
const defaultsData = (d) => ({
  d3: d.d3,
  // Plan 020, unit PA1: `per` (what the budget counts over) is written explicitly, "visit" when the authored table names
  // none, so wildfire keeps plan 018's per-visit budget when flood's defaults (which wildfire's merge with) say "run".
  d4: { maxMoves: d.d4.maxMoves, maxCards: d.d4.maxCards, quietMs: d.d4.quietMs, promptsCount: d.d4.promptsCount, per: d.d4.per ?? 'visit' },
  d5: d.d5,
  d6: d.d6,
  d7: { side: d.d7.side, signs: d.d7.signs },
  d8: { pausedPastPeak: d.d8.pausedPastPeak, heldToNextEntry: d.d8.heldToNextEntry },
  d9: d.d9,
  d10: d.d10,
});

export function renderTs({ doc }) {
  return [
    '// GENERATED by `node scripts/pedagogy-situations.mjs` from',
    `// \`${AUTHORED}\`. Do not edit by hand: change the authored table and rerun the script.`,
    '//',
    `// Plan 019, unit F4: wildfire's situations table (${doc.status}; reviewed by the owner: ${doc.reviewed_by_owner ? 'yes' : 'no'}), the wildfire`,
    "// curriculum's `situations` member (K10): the parameters (flood's D3 to D10, read for wildfire) and the rows, in",
    "// flood's shapes. Read by apps/activity/src/features/engine.ts (mountSituations) behind situations=1 with engine=causal",
    '// and claims=1; the candidates are raised by apps/activity/src/engine/external/wildfire-situations.ts and decided by the',
    '// common scheduler (engine/external/flood-scheduler.ts). Ids, closed names and numbers only: no words.',
    '// Data only: this file imports types and nothing else.',
    '',
    'import type { FloodScaffoldDecisions, FloodSituationRow } from "../geo-flood-678/situations";',
    '',
    `export const WILDFIRE_SITUATIONS_STATUS = ${JSON.stringify(doc.status)} as const;`,
    '',
    `export const WILDFIRE_SCAFFOLD_DEFAULTS: FloodScaffoldDecisions = ${JSON.stringify(defaultsData(doc.defaults))};`,
    '',
    'export const WILDFIRE_SITUATION_ROWS: readonly FloodSituationRow[] = [',
    ...doc.rows.map((r) => `  ${JSON.stringify(rowData(r))},`),
    '];',
    '',
    'export const WILDFIRE_SITUATIONS = { status: WILDFIRE_SITUATIONS_STATUS, defaults: WILDFIRE_SCAFFOLD_DEFAULTS, rows: WILDFIRE_SITUATION_ROWS } as const;',
    '',
  ].join('\n');
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');
const letters = (options, L) => {
  for (const o of options) L.push(`  - ${o}`);
};
const show = (v) => (typeof v === 'object' ? JSON.stringify(v) : String(v));
// Unit M1: the owner's mark on its line (empty while PROPOSED).
const ownerLine = (x) => (x.owner ? `- **Owner:** ${x.owner}` : '- **Owner:**');

export function renderSheet({ doc }) {
  const L = [
    `# Wildfire situations table: review sheet (plan 019, unit F4), generated ${doc.date}`,
    '',
    `**Generated** by \`node scripts/pedagogy-situations.mjs\` from \`${AUTHORED}\`. Do not edit by hand: the owner's marks`,
    'are entered in that file and the sheet is generated again.',
    '',
    `**Status:** ${doc.status}; reviewed by the owner: ${doc.reviewed_by_owner ? 'yes' : 'no'}. Nothing here runs without \`situations=1\` on a`,
    'wildfire page (with `engine=causal` and `claims=1`), and `situations=1` is in no defaults profile for wildfire.',
    '',
    ...(doc.review ? [`**The owner's review** (${doc.review.date}, ${doc.review.by}): ${doc.review.how} The owner's answer, verbatim: ${doc.review.answer} Applied: ${doc.review.applied}`, ''] : []),
    "**What the table is** (plan 019, section 6a: OD6 reversed, \"wildfire moves onto the common situations framework\"):",
    "flood's situations scheduler (plan 018 S1, S2) run over wildfire's facts. Rows raise candidates at moments; the",
    'scheduler decides which are delivered under the budget. No row has words of its own: a card poses an owner-approved',
    "wildfire statement in the approved table's words, through the engine's existing card.",
    '',
    '**How to answer.** On each `- **Owner:**` line write a letter, **edit:** followed by what you want instead, **drop**,',
    'or a question. A line left blank stays as proposed.',
    '',
    '---',
    '',
    '## The causal engine and the table: which one chooses',
    '',
    `- **Built:** ${doc.coexistence.rule}`,
    '- **Options:**',
  ];
  letters(doc.coexistence.options, L);
  L.push(`- **Best guess:** ${doc.coexistence.bestGuess}`, ownerLine(doc.coexistence), '');
  for (const r of doc.rows) {
    L.push('---', '', `## Row ${r.id} (${r.situation})`, '');
    L.push(`- **Raised at:** ${r.when.join(', ')}; **move:** \`${r.move}\`; **card:** ${r.card ? 'yes' : 'no'}; **priority:** ${r.priority}; **check:** ${r.check}.`);
    L.push(`- **What it does:** ${r.what}`);
    L.push(`- **Why:** ${r.basis}`);
    L.push('- **Options:**');
    letters(r.options, L);
    L.push(`- **Best guess:** ${r.bestGuess}`, ownerLine(r), '');
  }
  L.push('---', '', "## The parameters (flood's decisions D3 to D10, read for wildfire)", '');
  for (const b of doc.defaultsBasis) {
    L.push(`### ${b.decision.toUpperCase()}: ${show(doc.defaults[b.decision])}`, '');
    L.push(`- **Why:** ${b.basis}`);
    L.push('- **Options:**');
    letters(b.options, L);
    L.push(`- **Best guess:** ${b.bestGuess}`, ownerLine(b), '');
  }
  L.push('---', '', '## Not built (for the record; nothing to answer unless you want one)', '');
  L.push('| What | Why not |', '|---|---|');
  for (const n of doc.notBuilt || []) L.push(`| ${cell(n.what)} | ${cell(n.why)} |`);
  L.push('');
  return L.join('\n');
}

export function build(readFile = readRoot) {
  const input = load(readFile);
  const errs = checkSituations(input);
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
    if (have !== t) errs.push(`F4: ${f} differs from what the generator writes (rerun node scripts/pedagogy-situations.mjs)`);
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
    console.error(`pedagogy-situations: ${err.message}`);
    process.exit(1);
  }
}
