#!/usr/bin/env node
// Plan 007, T1: write the approved wildfire statements as a contracts table.
//   node scripts/pedagogy-statements-table.mjs [--module wildfire|flood] [approved.json] [statements.json] [out.ts]
// Defaults: docs/pedagogy/store/approved-statements.json, docs/pedagogy/store/statements.json,
// packages/contracts/src/statements/wildfire.ts. With `--module flood`: approved-statements-flood.json -> flood.ts.
// Only rows whose decision is `approve` or `edit` enter the table; the words are the reviewer's
// `new_wording` for `edit`, else the original. Fails (exit 1) if an approved statement is not in
// statements.json or its `original` differs from that file's text. Output bytes depend on the inputs only.
//
// Plan 023, unit EC2: `--module evo` writes packages/contracts/src/statements/evolution.ts (EVO_PROPOSED_STATEMENTS)
// from docs/pedagogy/store/proposed-statements-evo.json (rows `{id, decision: "proposed", original, reviewer, review}`,
// written by plan 023 unit EC4; absent: no rows) and statements.json. Every row is PROPOSED (plan 023 D3): only the
// decision `proposed` enters the table, and an `approve` or `edit` row is an error (only the owner approves, and the
// owner's decisions are read by pedagogy-review-read.mjs into approved-statements-evo.json, a different file). Pages are
// the curriculum page ids of packages/contracts/src/sims/evolution-readiness-page-table.ts (`lesson:E:a1p2` -> `a1p2`).
// `--check` (any module): exit 1 if the output would change, writing nothing.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT, STORE } from './pedagogy/lib.mjs';

// Plan 020, unit PA3: the one alias table of retired flood pages (a page id -> the page that now serves it), from
// packages/contracts/src/sims/flooding-model.ts.
const { FLOOD_RETIRED_PAGES } = await import(pathToFileURL(path.join(ROOT, 'packages/contracts/src/sims/flooding-model.ts')).href);

export const DEFAULT_APPROVED = path.join(STORE, 'approved-statements.json');
export const DEFAULT_STATEMENTS = path.join(STORE, 'statements.json');
export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'wildfire.ts');
const RUNGS_JSON = path.join(ROOT, 'apps', 'activity', 'src', 'rungs', 'rungs.json');
const FLOOD_PAGES_JSON = path.join(ROOT, 'apps', 'activity', 'src', 'sims', 'flooding-model', 'pages.json');
export const FLOOD_APPROVED = path.join(STORE, 'approved-statements-flood.json');
export const FLOOD_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'flood.ts');
// Plan 018, unit FT2: the triad bank's approved flood proposals (the owner's answer 4 of 2026-12-06).
export const FLOOD_TRIADS_JSON = path.join(STORE, 'authored', 'triads-flood.json');
// Plan 023, unit EC2: Evolution Readiness's proposed rows and its generated table.
export const EVO_PROPOSED = path.join(STORE, 'proposed-statements-evo.json');
// Plan 028, unit AP (G-ST1; the owner's DEC-guards yes, 2026-12-10): the owner's decisions, written by
// `node scripts/pedagogy-review-read.mjs --module evo` from docs/pedagogy/review/evo-statements.md. When it exists the
// evo table is built from it (approve and edit enter, drop is left out); the agent review (EVO_PROPOSED) is the input
// only while it does not. Old value: the table was always built from EVO_PROPOSED.
export const EVO_APPROVED = path.join(STORE, 'approved-statements-evo.json');
export const EVO_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'evolution.ts');
const EVO_PAGE_TABLE = path.join(ROOT, 'packages', 'contracts', 'src', 'sims', 'evolution-readiness-page-table.ts');
export const MODULES = ['wildfire', 'flood', 'evo'];
// Plan 012, unit G15: 'opinion, cannot test' -> `opinion` (the card's fourth answer).
const RESPONSE = { 'agree and support': 'agree', 'disagree and refute': 'disagree', 'wonder and test': 'wonder', 'opinion, cannot test': 'opinion' };

// `lesson:W:a2p5` -> `a2p5` when that is a rung id of the app; any other page (a flood or
// Connected Bio page, or a wildfire page with no rung) has no rung id and is left out.
export function rungOf(page, rungIds) {
  const m = /^lesson:W:(a\d+p\d+)$/.exec(page);
  return m && rungIds.has(m[1]) ? m[1] : null;
}

// `lesson:F:a2p1` -> `a2p1` when that is a page id of the Flood Explorer (pages.json); else left out.
// Plan 020, unit PA3: a lesson page whose Flood Explorer page is retired (`retired`, contracts FLOOD_RETIRED_PAGES)
// -> the page that now serves it (`lesson:F:a4p7` -> `a4p5`, `lesson:F:a5p4` -> `a5p5`), so a statement of a retired
// page is posed on the combined page (the union of the two pages' statements). Was: left out once not in pages.json.
export function floodPageOf(page, pageIds, retired = FLOOD_RETIRED_PAGES) {
  const m = /^lesson:F:(a\d+p\d+)$/.exec(page);
  if (!m) return null;
  const id = Object.hasOwn(retired, m[1]) ? retired[m[1]] : m[1];
  return pageIds.has(id) ? id : null;
}

// Plan 023, unit EC2: `lesson:E:a1p2` -> `a1p2` when that is a curriculum page of the Evolution Readiness page table.
export function evoPageOf(page, pageIds) {
  const m = /^lesson:E:(a\d+p\d+)$/.exec(page);
  return m && pageIds.has(m[1]) ? m[1] : null;
}

export function buildTable(approved, statements, rungIds, mod = 'wildfire') {
  const flood = mod === 'flood';
  const evo = mod === 'evo';
  const idRe = flood ? /^ST-F-/ : evo ? /^ST-E-/ : /^ST-[WX]-/;
  const pageOf = flood ? floodPageOf : evo ? evoPageOf : rungOf;
  const byId = new Map(statements.statements.map((s) => [s.id, s]));
  const rows = [];
  // Plan 028, unit AP: an evo input is all proposed (the agent review) or all the owner's decisions.
  if (evo) { const ds = approved.rows.filter((x) => idRe.test(x.id)); for (const x of ds) if (!['proposed', 'approve', 'edit', 'drop'].includes(x.decision)) throw new Error(`${x.id}: decision "${x.decision}" is neither "proposed" nor the owner's approve, edit or drop (plan 023 D3)`); const p = ds.filter((x) => x.decision === 'proposed'); if (p.length && p.length < ds.length) throw new Error(`${(ds.find((x) => x.decision !== 'proposed') ?? ds[0]).id}: an input mixes proposed rows and the owner's decisions`); }
  for (const r of approved.rows) {
    if (!idRe.test(r.id)) continue;
    // Plan 023, unit EC2 (D3): an Evolution Readiness row is `proposed` (the agent review) or, since plan 028 unit AP,
    // the owner's decision from approved-statements-evo.json (approve, edit, drop). The two never mix in one input.
    // Old value: any evo decision but "proposed" threw.
    if (evo && !['proposed', 'approve', 'edit', 'drop'].includes(r.decision)) throw new Error(`${r.id}: decision "${r.decision}" is neither "proposed" nor the owner's approve, edit or drop (plan 023 D3)`);
    if (evo && (r.decision === 'proposed') !== (approved.rows.find((x) => idRe.test(x.id))?.decision === 'proposed')) throw new Error(`${r.id}: an input mixes proposed rows and the owner's decisions`);
    if ((!evo || r.decision !== 'proposed') && r.decision !== 'approve' && r.decision !== 'edit') continue;
    const s = byId.get(r.id);
    if (!s) throw new Error(`${r.id}: approved statement is not in statements.json`);
    if (r.original !== s.text) throw new Error(`${r.id}: original in approved-statements.json differs from statements.json`);
    const words = r.decision === 'edit' ? r.new_wording : r.original;
    if (typeof words !== 'string' || !words.trim()) throw new Error(`${r.id}: no wording`);
    const nodeId = s.knowledge || s.misconception;
    if (!nodeId) throw new Error(`${r.id}: no knowledge or misconception node`);
    const responses = (s.responses || []).map((x) => {
      if (!RESPONSE[x]) throw new Error(`${r.id}: unknown response "${x}"`);
      return RESPONSE[x];
    });
    rows.push({
      id: r.id, words, nodeId, nodeKind: s.knowledge ? 'knowledge' : 'misconception',
      // PA3: deduplicated, first occurrence kept (a retired page and its survivor name one page).
      pages: [...new Set((s.pages || []).map((p) => pageOf(p, rungIds)).filter(Boolean))], responses,
    });
    if (flood) {
      const row = rows[rows.length - 1];
      if (!!r.claim === !!r.about) throw new Error(`${r.id}: needs exactly one of claim or about`);
      row.tag = r.claim ? { claim: r.claim } : { about: r.about };
    }
  }
  return rows.sort((a, b) => (a.id < b.id ? -1 : 1));
}

const arr = (xs) => `[${xs.map((x) => JSON.stringify(x)).join(', ')}]`;

export function render(rows) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-statements-table.mjs` from',
    '// `docs/pedagogy/store/approved-statements.json` and `docs/pedagogy/store/statements.json`.',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// The approved wildfire statements only (decision `approve` or `edit`; words are the reviewer\'s',
    '// wording). `pages` are the app\'s rung ids (apps/activity/src/rungs/rungs.json); a page with no',
    '// rung id (flood, Connected Bio) is not listed. Plan 007, unit T1.',
    '',
    'import type { StatementRow } from "../engine";',
    '',
    'export const WILDFIRE_STATEMENTS = [',
  ];
  for (const r of rows) {
    L.push('  {', `    id: ${JSON.stringify(r.id)},`, `    words: ${JSON.stringify(r.words)},`,
      `    nodeId: ${JSON.stringify(r.nodeId)},`, `    nodeKind: ${JSON.stringify(r.nodeKind)},`,
      `    pages: ${arr(r.pages)},`, `    responses: ${arr(r.responses)},`, '  },');
  }
  L.push('] as const satisfies readonly StatementRow[];', '',
    `export const WILDFIRE_STATEMENT_IDS = ${arr(rows.map((r) => r.id))} as const;`, '');
  return L.join('\n');
}

// Plan 018, unit FT2 (plan 018 amendments "(owner's triad answers T1-T10; FT2 restated)", answer 4: "Approve the
// wordings and the opinion answer -- we can move ahead with these"): the triad bank's approved flood proposals
// (`proposals` of docs/pedagogy/store/authored/triads-flood.json whose `approved` is true), as statement rows the
// triad poser and the card can pose. Words exactly the bank's `words` (owner-approved 2026-12-03); `pages` empty (posed
// only through a triad whose target the page may pose, the owner's answer 1 of 2026-12-06); `responses` the card's
// three, and `opinion` ("Can't test -- this statement is an opinion.", unit G15) on an opinion. A proposal has no
// knowledge or misconception node (`nodeKind: "proposal"`, `nodeId` null) and no claim record.
export function buildFloodProposals(triadsFlood) {
  const props = Array.isArray(triadsFlood?.proposals) ? triadsFlood.proposals : [];
  const rows = [];
  for (const p of props) {
    if (p.approved !== true) continue;
    if (!/^PROP-F-[A-Z]\d+$/.test(p.id)) throw new Error(`${p.id}: not a flood proposal id`);
    if (typeof p.words !== 'string' || !p.words.trim()) throw new Error(`${p.id}: no wording`);
    if (p.kind !== 'claim' && p.kind !== 'opinion') throw new Error(`${p.id}: unknown proposal kind "${p.kind}"`);
    rows.push({ id: p.id, words: p.words, proposalKind: p.kind, responses: p.kind === 'opinion' ? ['agree', 'disagree', 'wonder', 'opinion'] : ['agree', 'disagree', 'wonder'] });
  }
  return rows.sort((a, b) => (a.id < b.id ? -1 : 1));
}

export function renderFlood(rows, proposals = []) {
  const tag = (t) => `{ ${Object.entries(t).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')} }`;
  const L = [
    '// GENERATED by `node scripts/pedagogy-statements-table.mjs --module flood` from',
    '// `docs/pedagogy/store/approved-statements-flood.json` and `docs/pedagogy/store/statements.json`.',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    '// The approved flood statements only (decision `approve` or `edit`; words are the reviewer\'s',
    '// wording). `pages` are the Flood Explorer\'s page ids (apps/activity/src/sims/flooding-model/pages.json).',
    '// `FLOOD_STATEMENT_KIND` gives each statement its claim kind or its "about" label, never both.',
    '// Data only: nothing reads it yet. Plan 010, unit C12.',
    '',
    'import type { StatementRow } from "../engine";',
    '',
    'export type FloodStatementKind = { readonly claim: string } | { readonly about: string };',
    '',
    'export const FLOOD_STATEMENTS = [',
  ];
  for (const r of rows) {
    L.push('  {', `    id: ${JSON.stringify(r.id)},`, `    words: ${JSON.stringify(r.words)},`,
      `    nodeId: ${JSON.stringify(r.nodeId)},`, `    nodeKind: ${JSON.stringify(r.nodeKind)},`,
      `    pages: ${arr(r.pages)},`, `    responses: ${arr(r.responses)},`, '  },');
  }
  L.push('] as const satisfies readonly StatementRow[];', '',
    `export const FLOOD_STATEMENT_IDS = ${arr(rows.map((r) => r.id))} as const;`, '',
    'export const FLOOD_STATEMENT_KIND: Readonly<Record<string, FloodStatementKind>> = {');
  for (const r of rows) L.push(`  ${JSON.stringify(r.id)}: ${tag(r.tag)},`);
  L.push('};', '');
  if (proposals.length > 0) {
    L.push(
      '// Plan 018, unit FT2: the triad bank\'s approved flood proposals (docs/pedagogy/store/authored/triads-flood.json',
      '// `proposals`, `approved: true`), words exactly the bank\'s. Posed only through a triad (`pages` empty: a triad comes',
      '// up where its target may be posed, the owner\'s answer 1 of 2026-12-06). No idea node and no claim record; kept',
      '// apart from FLOOD_STATEMENTS, whose readers (reach, menus, ideas, schemas, the reporting lenses) are unchanged.',
      'export interface FloodProposalStatementRow {',
      '  readonly id: string;',
      '  readonly words: string;',
      '  readonly nodeId: null;',
      '  readonly nodeKind: "proposal";',
      '  readonly proposalKind: "claim" | "opinion";',
      '  readonly pages: readonly string[];',
      '  readonly responses: readonly StatementRow["responses"][number][];',
      '}',
      '',
      'export const FLOOD_PROPOSAL_STATEMENTS = [',
    );
    for (const r of proposals) {
      L.push('  {', `    id: ${JSON.stringify(r.id)},`, `    words: ${JSON.stringify(r.words)},`, '    nodeId: null,', '    nodeKind: "proposal",',
        `    proposalKind: ${JSON.stringify(r.proposalKind)},`, '    pages: [],', `    responses: ${arr(r.responses)},`, '  },');
    }
    L.push('] as const satisfies readonly FloodProposalStatementRow[];', '',
      '// The table a flood triad and its card pose from: the approved statements, then the approved proposals.',
      'export const FLOOD_TRIAD_STATEMENTS: readonly ((typeof FLOOD_STATEMENTS)[number] | FloodProposalStatementRow)[] = [...FLOOD_STATEMENTS, ...FLOOD_PROPOSAL_STATEMENTS];', '');
  }
  return L.join('\n');
}

// Plan 023, unit EC2: the Evolution Readiness table. Every row PROPOSED; shown to a student only with drafts=1 (the
// curriculum lists `statements` in `drafts`). Plan 028, unit AP: built from the owner's decisions once they exist
// (`approved` true): every row then APPROVED, words the owner's. The export names are kept (their consumers are many;
// a rename is a separate refactor, APPLY.md 1(c)).
export function renderEvo(rows, approved = false) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-statements-table.mjs --module evo` from',
    approved ? '// `docs/pedagogy/store/approved-statements-evo.json` and `docs/pedagogy/store/statements.json`.' : '// `docs/pedagogy/store/proposed-statements-evo.json` and `docs/pedagogy/store/statements.json`.',
    '// Do not edit by hand: change the inputs and rerun the script.',
    '//',
    ...(approved
      ? [
          '// Evolution Readiness\'s statements, every one APPROVED by the owner on 2026-12-10 (plan 028 unit AP: the owner\'s',
          '// answers, docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md, entered in docs/pedagogy/review/evo-statements.md and its',
          '// additions). Words are the owner\'s (`edit`) or the store\'s (`approve`); a dropped statement is not here. The export',
          '// names keep "PROPOSED" from plan 023 (their consumers are many). `pages` are the curriculum page ids of',
          '// packages/contracts/src/sims/evolution-readiness-page-table.ts. Plan 023, units EC2 (the generator) and EC4 (the rows).',
        ]
      : [
          '// Evolution Readiness\'s statements, every one PROPOSED, NOT APPROVED (plan 023 D3, D4: reviewed by an agent, never',
          '// by the owner; the curriculum lists `statements` in `drafts`, so nothing here is shown without drafts=1). Words are',
          '// the store\'s. `pages` are the curriculum page ids of packages/contracts/src/sims/evolution-readiness-page-table.ts',
          '// (PROVISIONAL, plan 023 D11). Plan 023, units EC2 (the generator) and EC4 (the rows).',
        ]),
    '',
    'import type { StatementRow } from "../engine";',
    '',
    rows.length ? 'export const EVO_PROPOSED_STATEMENTS = [' : 'export const EVO_PROPOSED_STATEMENTS: readonly StatementRow[] = [',
  ];
  for (const r of rows) {
    L.push('  {', `    id: ${JSON.stringify(r.id)},`, `    words: ${JSON.stringify(r.words)},`,
      `    nodeId: ${JSON.stringify(r.nodeId)},`, `    nodeKind: ${JSON.stringify(r.nodeKind)},`,
      `    pages: ${arr(r.pages)},`, `    responses: ${arr(r.responses)},`, '  },');
  }
  L.push(rows.length ? '] as const satisfies readonly StatementRow[];' : '];', '',
    `export const EVO_PROPOSED_STATEMENT_IDS: readonly string[] = ${arr(rows.map((r) => r.id))};`, '');
  return L.join('\n');
}

const evoPageIds = async () => new Set((await import(pathToFileURL(EVO_PAGE_TABLE).href)).ER_PAGE_TABLE.map((r) => r.id));

// The text the generator writes for a module (nothing written).
export async function generate(approvedPath = DEFAULT_APPROVED, statementsPath = DEFAULT_STATEMENTS, mod = 'wildfire') {
  const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const flood = mod === 'flood';
  if (mod === 'evo') {
    const proposed = existsSync(approvedPath) ? j(approvedPath) : { rows: [] };
    return renderEvo(buildTable(proposed, j(statementsPath), await evoPageIds(), mod), proposed.rows.length > 0 && proposed.rows[0].decision !== 'proposed');
  }
  const ids = new Set(j(flood ? FLOOD_PAGES_JSON : RUNGS_JSON).map((r) => r.id));
  const rows = buildTable(j(approvedPath), j(statementsPath), ids, mod);
  return flood ? renderFlood(rows, buildFloodProposals(j(FLOOD_TRIADS_JSON))) : render(rows);
}

export function run(approvedPath = DEFAULT_APPROVED, statementsPath = DEFAULT_STATEMENTS, out = DEFAULT_OUT, mod = 'wildfire') {
  const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const flood = mod === 'flood';
  if (mod === 'evo') throw new Error('run() writes wildfire and flood; for evo use runEvo() (it reads the page table, asynchronously)');
  const ids = new Set(j(flood ? FLOOD_PAGES_JSON : RUNGS_JSON).map((r) => r.id));
  const rows = buildTable(j(approvedPath), j(statementsPath), ids, mod);
  const text = flood ? renderFlood(rows, buildFloodProposals(j(FLOOD_TRIADS_JSON))) : render(rows);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  return out;
}

// Plan 023, unit EC2: write evolution.ts.
export async function runEvo(proposedPath = defaultsOf("evo").approved, statementsPath = DEFAULT_STATEMENTS, out = EVO_OUT) {
  const text = await generate(proposedPath, statementsPath, 'evo');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  return out;
}

// Plan 028, unit AP: evo reads the owner's decisions when they exist (old value: always EVO_PROPOSED).
export const defaultsOf = (mod) => (mod === 'flood' ? { approved: FLOOD_APPROVED, out: FLOOD_OUT } : mod === 'evo' ? { approved: existsSync(EVO_APPROVED) ? EVO_APPROVED : EVO_PROPOSED, out: EVO_OUT } : { approved: DEFAULT_APPROVED, out: DEFAULT_OUT });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const i = args.indexOf('--module');
    const mod = i >= 0 ? args.splice(i, 2)[1] : 'wildfire';
    // Plan 023, unit EC2: evo, and --check (was: wildfire or flood, and no --check).
    if (!MODULES.includes(mod)) throw new Error(`unknown module "${mod}" (${MODULES.join(', ')})`);
    const c = args.indexOf('--check');
    const check = c >= 0 && args.splice(c, 1).length > 0;
    const [a, s, o] = args;
    const d = defaultsOf(mod);
    const out = o || d.out;
    if (check) {
      const want = await generate(a || d.approved, s || DEFAULT_STATEMENTS, mod);
      if (!existsSync(out) || readFileSync(out, 'utf8') !== want) { console.error(`would change: ${path.relative(ROOT, out)}`); process.exit(1); }
      console.log(`${path.relative(ROOT, out)} is what the generator writes`);
    } else console.log(`wrote ${path.relative(ROOT, mod === 'evo' ? await runEvo(a || d.approved, s || DEFAULT_STATEMENTS, out) : run(a || d.approved, s || DEFAULT_STATEMENTS, out, mod))}`);
  } catch (e) {
    console.error(`pedagogy-statements-table: ${e.message}`);
    process.exit(1);
  }
}
