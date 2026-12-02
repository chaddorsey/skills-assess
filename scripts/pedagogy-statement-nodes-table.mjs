#!/usr/bin/env node
// Plan 007, T5: write what plan 006's stores say about each node of the approved
// statement table, as a contracts table the statement policy and the shown-by
// predicates read.
//   node scripts/pedagogy-statement-nodes-table.mjs [approved.json] [statements.json] [misconceptions.json] [knowledge.json] [out.ts] [statement-kinds.json]
// Defaults: the four files in docs/pedagogy/store/,
// packages/contracts/src/statements/wildfire-nodes.ts and
// docs/pedagogy/store/authored/statement-kinds.json.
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
import { buildTable, rungOf, DEFAULT_APPROVED, DEFAULT_STATEMENTS } from './pedagogy-statements-table.mjs';

export const DEFAULT_MISCONCEPTIONS = path.join(STORE, 'misconceptions.json');
export const DEFAULT_KNOWLEDGE = path.join(STORE, 'knowledge.json');
export const DEFAULT_OUT = path.join(ROOT, 'packages', 'contracts', 'src', 'statements', 'wildfire-nodes.ts');
export const DEFAULT_KINDS = path.join(STORE, 'authored', 'statement-kinds.json');
const RUNGS_JSON = path.join(ROOT, 'apps', 'activity', 'src', 'rungs', 'rungs.json');
const SIM = 'wildfire-model';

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

export function testOf(node) {
  const tb = (node?.tested_by ?? []).filter((t) => t.sim === SIM);
  if (tb.some((t) => Array.isArray(t.actions) && t.actions.length > 0 && !('needs' in t) && !('none_possible' in t))) return 'usable';
  if (tb.some((t) => 'none_possible' in t)) return 'none_possible';
  if (tb.some((t) => 'needs' in t)) return 'needs';
  return 'none';
}

export function buildNodes(statementRows, misconceptions, knowledge, rungIds, kinds = { procedure: [] }) {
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
      .map((e) => ({ page: rungOf(e.page, rungIds), observable: e.observable }))
      .filter((e) => e.page !== null)
      .map((e) => shownByRow(nodeId, e.page, e.observable))
      .sort((a, b) => (a.page !== b.page ? (a.page < b.page ? -1 : 1) : a.observable < b.observable ? -1 : a.observable > b.observable ? 1 : 0));
    rows.push({
      nodeId,
      nodeKind,
      test: testOf(node),
      competesWith: [...partners].sort(),
      procedure: procedure.has(nodeId),
      shownBy,
    });
  }
  for (const r of BUILT) {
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

export function run(
  approvedPath = DEFAULT_APPROVED,
  statementsPath = DEFAULT_STATEMENTS,
  misconceptionsPath = DEFAULT_MISCONCEPTIONS,
  knowledgePath = DEFAULT_KNOWLEDGE,
  out = DEFAULT_OUT,
  kindsPath = DEFAULT_KINDS,
) {
  const j = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const rungIds = new Set(j(RUNGS_JSON).map((r) => r.id));
  const statements = buildTable(j(approvedPath), j(statementsPath), rungIds);
  const text = render(buildNodes(statements, j(misconceptionsPath), j(knowledgePath), rungIds, j(kindsPath)));
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, text);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [a, s, m, k, o, kinds] = process.argv.slice(2);
    console.log(`wrote ${path.relative(ROOT, run(a, s, m, k, o, kinds))}`);
  } catch (e) {
    console.error(`pedagogy-statement-nodes-table: ${e.message}`);
    process.exit(1);
  }
}
