#!/usr/bin/env node
// Plan 007, T5: write what plan 006's stores say about each node of the approved
// statement table, as a contracts table the statement policy and the shown-by
// predicates read.
//   node scripts/pedagogy-statement-nodes-table.mjs [--module wildfire|flood] [approved.json] [statements.json] [misconceptions.json] [knowledge.json] [out.ts] [statement-kinds.json]
// Defaults: the four files in docs/pedagogy/store/,
// packages/contracts/src/statements/wildfire-nodes.ts and
// docs/pedagogy/store/authored/statement-kinds.json. With `--module flood` (plan 012, G5):
// approved-statements-flood.json -> flood-nodes.ts; see renderFlood for what a flood row holds.
//
// For every node an approved statement is about (T1's table, built by
// scripts/pedagogy-statements-table.mjs from the same inputs) it writes:
//  - `test`: the node's wildfire `tested_by` (misconceptions.json), as `usable`
//    (an experiment with actions and targets), `needs`, `none_possible`, or `none`
//    (no wildfire entry; every knowledge node);
//  - `competesWith`: the nodes joined to it by `competes-with`, either direction, sorted;
//  - `procedure`: whether the authored statement-kinds.json names it as a procedure node
//    (plan 007 amendment 18); the script fails if that file names a node the stores lack;
//  - `shownBy`: its `shown-by` edges on wildfire pages (as rung ids), each with the
//    engine-facts predicate that realises it, or null and the reason it is not built.
// The predicate assignment and the reasons are in BUILT and SKIPPED below; an edge
// that neither covers fails the script, so a change in the store is never passed
// over silently. Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, STORE } from './pedagogy/lib.mjs';
import { buildTable, rungOf, floodPageOf, DEFAULT_APPROVED, DEFAULT_STATEMENTS, FLOOD_APPROVED } from './pedagogy-statements-table.mjs';

export const DEFAULT_MISCONCEPTIONS = path.join(STORE, 'misconceptions.json');
export const DEFAULT_KNOWLEDGE = path.join(STORE, 'knowledge.json');
export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'wildfire-nodes.ts');
export const DEFAULT_KINDS = path.join(STORE, 'authored', 'statement-kinds.json');
const RUNGS_JSON = path.join(ROOT, 'apps', 'activity', 'src', 'rungs', 'rungs.json');
const SIM = 'wildfire-model';
const FLOOD_SIM = 'flooding-model';
export const FLOOD_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'flood-nodes.ts');
const FLOOD_PAGES_JSON = path.join(ROOT, 'apps', 'activity', 'src', 'sims', 'flooding-model', 'pages.json');

// The shown-by edges whose observable is a set-up pattern the engine's facts can
// see (apps/activity/src/engine/state/shown-by.ts implements each name). Matched
// on node, page and the observable's exact opening words.
export const BUILT = [
  {
    node: 'MC-W-spark-location-irrelevant',
    page: 'a2p3',
    starts: 'setup pattern: two sparks in the same zone',
    predicate: 'two-sparks-in-one-zone',
  },
  {
    node: 'MC-X-confounded-comparison',
    page: 'a2p3',
    starts: 'setup pattern: more than one setting differs between two zones',
    predicate: 'zones-differ-on-two-or-more',
  },
  {
    node: 'MC-W-wind-not-slope',
    page: 'a2p5',
    starts: 'setup pattern: student raises wind speed on a2p5',
    predicate: 'wind-above-page-start',
  },
];

const NO_CAPTURE = "the page does not capture the curriculum's questions (owner decision E2), so the record holds no such answer";
// Edges not built, by the kind of observable, or (for set-up patterns and
// behaviours) one by one.
export const SKIPPED_KIND = {
  'explanation phrase:': `a phrase in a written explanation: ${NO_CAPTURE}`,
  'answer:': `an answer to a curriculum question: ${NO_CAPTURE}`,
};
export const SKIPPED = [
  {
    node: 'MC-W-spark-location-irrelevant',
    page: 'a4p1',
    starts: 'setup pattern: the same setup run twice with the spark moved and the student',
    skipped: `the pattern needs what the student's explanation leaves out (${NO_CAPTURE}); engine facts are derived for a2p3 and a2p5 only`,
  },
  {
    node: 'MC-W-some-fuels-wont-burn',
    page: 'a3p2',
    starts: 'setup pattern: a zone never burns and the student explains it',
    skipped: `the pattern needs the student's explanation ("can't burn"; ${NO_CAPTURE}); engine facts are derived for a2p3 and a2p5 only`,
  },
  {
    node: 'MC-X-slope-not-in-science',
    page: 'a4p4',
    starts: 'setup pattern: student states the line is steep',
    skipped: `it is something the student says, not a set-up (${NO_CAPTURE})`,
  },
  {
    node: 'MC-X-single-run',
    page: 'a4p1',
    starts: 'setup pattern: one run of the setup, then a claim',
    skipped: "the pattern needs a claim and the simulation's snapshots, which the record does not hold; engine facts are derived for a2p3 and a2p5 only",
  },
  {
    node: 'MC-X-slope-height-confusion',
    page: 'a3p2',
    starts: 'behaviour: the graph is never opened',
    skipped: `"never opened" cannot be decided while the page is open, and the other half is an answer (${NO_CAPTURE}); engine facts are derived for a2p3 and a2p5 only`,
  },
];

// Flood (plan 012, G5): no flood shown-by predicate is written; the table carries each
// observable as text and says so. Nothing here is a claim that any is evaluable.
export const FLOOD_NOT_EVALUABLE = 'no flood predicate is written yet: the observable is carried as text and is not evaluable from the record';

// The node's `tested_by` entries for the flood simulation, as data (text kept whole).
export function testedByOf(node) {
  return (node?.tested_by ?? []).filter((t) => t.sim === FLOOD_SIM).map((t) => ({
    experiment: t.experiment ?? null,
    needs: t.needs ?? null,
    nonePossible: t.none_possible ?? null,
    actions: t.actions ?? [],
    targets: t.targets ?? [],
  }));
}

const matches = (rule, node, page, observable) => rule.node === node && rule.page === page && observable.startsWith(rule.starts);

export function shownByRow(node, page, observable) {
  const built = BUILT.find((r) => matches(r, node, page, observable));
  if (built) return { page, observable, predicate: built.predicate, skipped: null };
  const one = SKIPPED.find((r) => matches(r, node, page, observable));
  if (one) return { page, observable, predicate: null, skipped: one.skipped };
  const kind = Object.keys(SKIPPED_KIND).find((k) => observable.startsWith(k));
  if (kind) return { page, observable, predicate: null, skipped: SKIPPED_KIND[kind] };
  throw new Error(`${node} on ${page}: shown-by edge neither built nor skipped: "${observable}"`);
}

export function testOf(node, sim = SIM) {
  const tb = (node?.tested_by ?? []).filter((t) => t.sim === sim);
  if (tb.some((t) => Array.isArray(t.actions) && t.actions.length > 0 && !('needs' in t) && !('none_possible' in t))) return 'usable';
  if (tb.some((t) => 'none_possible' in t)) return 'none_possible';
  if (tb.some((t) => 'needs' in t)) return 'needs';
  return 'none';
}

export function buildNodes(statementRows, misconceptions, knowledge, rungIds, kinds = { procedure: [] }, mod = 'wildfire') {
  const flood = mod === 'flood';
  const mcById = new Map(misconceptions.nodes.map((n) => [n.id, n]));
  const kById = new Map(knowledge.nodes.map((n) => [n.id, n]));
  const procedure = new Set(kinds.procedure ?? []);
  for (const id of procedure) {
    if (!mcById.has(id) && !kById.has(id)) throw new Error(`statement-kinds.json names ${id}, which is in neither knowledge.json nor misconceptions.json`);
  }
  const nodes = new Map();
  for (const s of statementRows) if (!nodes.has(s.nodeId)) nodes.set(s.nodeId, s.nodeKind);
  const rows = [];
  for (const [nodeId, nodeKind] of nodes) {
    const node = nodeKind === 'misconception' ? mcById.get(nodeId) : kById.get(nodeId);
    if (!node) throw new Error(`${nodeId}: not in ${nodeKind === 'misconception' ? 'misconceptions' : 'knowledge'}.json`);
    const partners = new Set();
    for (const e of misconceptions.edges) {
      if (e.type !== 'competes-with') continue;
      if (e.from === nodeId) partners.add(e.to);
      if (e.to === nodeId) partners.add(e.from);
    }
    const shownBy = misconceptions.edges
      .filter((e) => e.type === 'shown-by' && e.from === nodeId)
      .map((e) => ({ page: (flood ? floodPageOf : rungOf)(e.page, rungIds), observable: e.observable }))
      .filter((e) => e.page !== null)
      // Plan 020, unit PA3: a retired page's edge reads as its survivor's (floodPageOf), so two edges may now coincide.
      .filter((e, i, all) => all.findIndex((x) => x.page === e.page && x.observable === e.observable) === i)
      // Flood has no predicates in code: every edge is carried as text and marked not evaluable.
      .map((e) => (flood ? { page: e.page, observable: e.observable, predicate: null, skipped: FLOOD_NOT_EVALUABLE } : shownByRow(nodeId, e.page, e.observable)))
      .sort((a, b) => (a.page !== b.page ? (a.page < b.page ? -1 : 1) : a.observable < b.observable ? -1 : a.observable > b.observable ? 1 : 0));
    rows.push({
      nodeId,
      nodeKind,
      test: testOf(node, flood ? FLOOD_SIM : SIM),
      ...(flood ? { testedBy: testedByOf(node) } : {}),
      competesWith: [...partners].sort(),
      procedure: procedure.has(nodeId),
      shownBy,
    });
  }
  for (const r of flood ? [] : BUILT) {
    const row = rows.find((x) => x.nodeId === r.node);
    if (!row || !row.shownBy.some((e) => e.predicate === r.predicate && e.page === r.page)) {
      throw new Error(`built predicate ${r.predicate} (${r.node}, ${r.page}) matches no shown-by edge of a statement node`);
    }
  }
  return rows.sort((a, b) => (a.nodeId < b.nodeId ? -1 : 1));
}

const arr = (xs) => `[${xs.map((x) => JSON.stringify(x)).join(', ')}]`;

export function render(rows) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-statement-nodes-table.mjs` from',
    '// `docs/pedagogy/store/approved-statements.json`, `statements.json`, `misconceptions.json` and',
    '// `knowledge.json`, and `docs/pedagogy/store/authored/statement-kinds.json`. Do not edit by hand:',
    '// change the inputs and rerun the script.',
    '//',
    '// One row per node an approved wildfire statement is about: its wildfire `tested_by`',
    '// (usable, needs, none_possible or none), its `competes-with` partners, whether it is a',
    '// procedure node (plan 007 amendment 18), and its `shown-by`',
    '// edges on wildfire pages with the engine-facts predicate that realises each (or null, and',
    '// why not). Plan 007, unit T5.',
    '',
    'import type { IdeaNodeRow } from "../engine";',
    '',
    'export const WILDFIRE_IDEA_NODES = [',
  ];
  for (const r of rows) {
    L.push('  {', `    nodeId: ${JSON.stringify(r.nodeId)},`, `    nodeKind: ${JSON.stringify(r.nodeKind)},`,
      `    test: ${JSON.stringify(r.test)},`, `    competesWith: ${arr(r.competesWith)},`, `    procedure: ${r.procedure},`);
    if (r.shownBy.length === 0) L.push('    shownBy: [],');
    else {
      L.push('    shownBy: [');
      for (const e of r.shownBy) {
        L.push('      {', `        page: ${JSON.stringify(e.page)},`, `        observable: ${JSON.stringify(e.observable)},`,
          `        predicate: ${JSON.stringify(e.predicate)},`, `        skipped: ${JSON.stringify(e.skipped)},`, '      },');
      }
      L.push('    ],');
    }
    L.push('  },');
  }
  L.push('] as const satisfies readonly IdeaNodeRow[];', '');
  return L.join('\n');
}

export function renderFlood(rows) {
  const L = [
    '// GENERATED by `node scripts/pedagogy-statement-nodes-table.mjs --module flood` from',
    '// `docs/pedagogy/store/approved-statements-flood.json`, `statements.json`, `misconceptions.json`,',
    '// `knowledge.json` and `docs/pedagogy/store/authored/statement-kinds.json`. Do not edit by hand:',
    '// change the inputs and rerun the script.',
    '//',
    '// One row per node an approved flood statement is about: its flooding-model `tested_by`',
    '// (status as in IdeaNodeRow, and the entries\' text as data), its `competes-with` partners,',
    '// whether statement-kinds.json names it a procedure node, and its `shown-by` edges on flood',
    '// pages. Flood has no shown-by predicates in code: every edge has `predicate: null` and a',
    '// `skipped` text saying it is not evaluable yet. Edges with no flood page id are left out, as',
    '// in wildfire\'s table. Data only: nothing on the page or any chooser reads it. Plan 012, unit G5.',
    '',
    'import type { IdeaNodeRow } from "../engine";',
    '',
    'export interface FloodTestedByRow {',
    '  readonly experiment: string | null;',
    '  readonly needs: string | null;',
    '  readonly nonePossible: string | null;',
    '  readonly actions: readonly string[];',
    '  readonly targets: readonly string[];',
    '}',
    '',
    'export interface FloodIdeaNodeRow extends IdeaNodeRow {',
    '  readonly testedBy: readonly FloodTestedByRow[];',
    '}',
    '',
    'export const FLOOD_IDEA_NODES = [',
  ];
  const q = (v) => JSON.stringify(v);
  for (const r of rows) {
    L.push('  {', `    nodeId: ${q(r.nodeId)},`, `    nodeKind: ${q(r.nodeKind)},`, `    test: ${q(r.test)},`);
    if (r.testedBy.length === 0) L.push('    testedBy: [],');
    else {
      L.push('    testedBy: [');
      for (const t of r.testedBy) {
        L.push('      {', `        experiment: ${q(t.experiment)},`, `        needs: ${q(t.needs)},`, `        nonePossible: ${q(t.nonePossible)},`,
          `        actions: ${arr(t.actions)},`, `        targets: ${arr(t.targets)},`, '      },');
      }
      L.push('    ],');
    }
    L.push(`    competesWith: ${arr(r.competesWith)},`, `    procedure: ${r.procedure},`);
    if (r.shownBy.length === 0) L.push('    shownBy: [],');
    else {
      L.push('    shownBy: [');
      for (const e of r.shownBy) {
        L.push('      {', `        page: ${q(e.page)},`, `        observable: ${q(e.observable)},`, `        predicate: ${q(e.predicate)},`, `        skipped: ${q(e.skipped)},`, '      },');
      }
      L.push('    ],');
    }
    L.push('  },');
  }
  L.push('] as const satisfies readonly FloodIdeaNodeRow[];', '');
  return L.join('\n');
}

export function run(
  approvedPath = DEFAULT_APPROVED,
  statementsPath = DEFAULT_STATEMENTS,
  misconceptionsPath = DEFAULT_MISCONCEPTIONS,
  knowledgePath = DEFAULT_KNOWLEDGE,
  out = DEFAULT_OUT,
  kindsPath = DEFAULT_KINDS,
  mod = 'wildfire',
) {
  const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const flood = mod === 'flood';
  const rungIds = new Set(j(flood ? FLOOD_PAGES_JSON : RUNGS_JSON).map((r) => r.id));
  const statements = buildTable(j(approvedPath), j(statementsPath), rungIds, mod);
  const nodes = buildNodes(statements, j(misconceptionsPath), j(knowledgePath), rungIds, j(kindsPath), mod);
  const text = flood ? renderFlood(nodes) : render(nodes);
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
    const flood = mod === 'flood';
    const [a, s, m, k, o, kinds] = args;
    console.log(`wrote ${path.relative(ROOT, run(a || (flood ? FLOOD_APPROVED : DEFAULT_APPROVED), s, m, k, o || (flood ? FLOOD_OUT : DEFAULT_OUT), kinds, mod))}`);
  } catch (e) {
    console.error(`pedagogy-statement-nodes-table: ${e.message}`);
    process.exit(1);
  }
}
