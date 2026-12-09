#!/usr/bin/env node
// Plan 007, T1: write the approved wildfire statements as a contracts table.
//   node scripts/pedagogy-statements-table.mjs [--module wildfire|flood] [approved.json] [statements.json] [out.ts]
// Defaults: docs/pedagogy/store/approved-statements.json, docs/pedagogy/store/statements.json,
// packages/contracts/src/statements/wildfire.ts. With `--module flood`: approved-statements-flood.json -> flood.ts.
// Only rows whose decision is `approve` or `edit` enter the table; the words are the reviewer's
// `new_wording` for `edit`, else the original. Fails (exit 1) if an approved statement is not in
// statements.json or its `original` differs from that file's text. Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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

export function buildTable(approved, statements, rungIds, mod = 'wildfire') {
  const flood = mod === 'flood';
  const idRe = flood ? /^ST-F-/ : /^ST-[WX]-/;
  const pageOf = flood ? floodPageOf : rungOf;
  const byId = new Map(statements.statements.map((s) => [s.id, s]));
  const rows = [];
  for (const r of approved.rows) {
    if (!idRe.test(r.id)) continue;
    if (r.decision !== 'approve' && r.decision !== 'edit') continue;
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

export function run(approvedPath = DEFAULT_APPROVED, statementsPath = DEFAULT_STATEMENTS, out = DEFAULT_OUT, mod = 'wildfire') {
  const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const flood = mod === 'flood';
  const ids = new Set(j(flood ? FLOOD_PAGES_JSON : RUNGS_JSON).map((r) => r.id));
  const rows = buildTable(j(approvedPath), j(statementsPath), ids, mod);
  const text = flood ? renderFlood(rows, buildFloodProposals(j(FLOOD_TRIADS_JSON))) : render(rows);
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const i = args.indexOf('--module');
    const mod = i >= 0 ? args.splice(i, 2)[1] : 'wildfire';
    if (mod !== 'wildfire' && mod !== 'flood') throw new Error(`unknown module "${mod}" (wildfire or flood)`);
    const [a, s, o] = args;
    const flood = mod === 'flood';
    console.log(`wrote ${path.relative(ROOT, run(a || (flood ? FLOOD_APPROVED : DEFAULT_APPROVED), s || DEFAULT_STATEMENTS, o || (flood ? FLOOD_OUT : DEFAULT_OUT), mod))}`);
  } catch (e) {
    console.error(`pedagogy-statements-table: ${e.message}`);
    process.exit(1);
  }
}
