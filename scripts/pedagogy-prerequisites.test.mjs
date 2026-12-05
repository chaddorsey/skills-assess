// Plan 018, unit P1 (docs/completion/018-P1.md): the owner's answer c8 of 2026-12-05. The concept map's 59 missing
// concepts as a prerequisite layer (K-F-PRE-<name>) with needs-idea / needs-reading edges that NEVER gate, and three
// gates removed (DE-F-06, DE-F-08, DE-F-15 order-only).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { DEP_SIMS, checkDependencies, loadContext } from './pedagogy-dependencies.mjs';
import { build, buildPrerequisites, prerequisitesOf } from './pedagogy-claims-paths-table.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');
const F = 'flooding-model';
const docOf = () => JSON.parse(read(DEP_SIMS[F].deps));
const ctx = { ...loadContext(F), sheetText: null };
const has = (errs, re) => assert.ok(errs.some((e) => re.test(e)), errs.join('\n') || '(no errors)');

test('no needs-* edge gates: every one has gates false, in the authored file and in the generated table, and none is an edge reach reads', () => {
  const d = docOf();
  assert.equal(d.needs.length, 41);
  assert.ok(d.needs.every((x) => x.gates === false && /^needs-(idea|reading)$/.test(x.kind)));
  const layer = buildPrerequisites().find((t) => t.sim === F).layer;
  assert.equal(layer.needs.length, 41);
  assert.equal(layer.prerequisites.length, 59);
  assert.deepEqual(layer.needs.filter((x) => x.gates !== false), []);
  const generated = read('packages/contracts/src/claims/claim-prerequisites.ts');
  assert.equal((generated.match(/"gates":false/g) || []).length, 41);
  assert.ok(!generated.includes('"gates":true'));
  // Not in ClaimPaths, which reach and the menus read: no needs edge or prerequisite node there, for either simulation.
  for (const t of build()) assert.ok(t.paths.edges.every((e) => !String(e.to).startsWith('K-') || !String(e.to).includes('-PRE-')) && !('needs' in t.paths) && !('prerequisites' in t.paths), t.sim);
  assert.ok(!/K-F-PRE-|NE-F-/.test(read('packages/contracts/src/claims/claim-paths.ts')));
});

test('a needs edge that says it gates is refused by the check and by the generator', () => {
  const d = docOf();
  d.needs[0].gates = true;
  has(checkDependencies(d, ctx), /needs NE-F-01: a needs edge never gates/);
  assert.throws(() => prerequisitesOf('flood', d), /needs NE-F-01: a needs edge never gates/);
  const d2 = docOf();
  d2.needs[0].strength = 'requires';
  has(checkDependencies(d2, ctx), /needs NE-F-01: a needs edge has no strength and no route/);
  const d3 = docOf();
  d3.edges.push({ id: 'DE-F-99', from: 'ST-F-001', to: 'K-F-PRE-topography', kind: 'conceptual', basis: 'inferred', strength: 'requires', reasoning: 'x' });
  has(checkDependencies(d3, ctx), /edge DE-F-99: a prerequisite node is reached only by a needs edge/);
});

test('the layer: the concept map\'s 59 candidates, 41 ideas and 18 readings; kinds follow the class; edges only from approved statements', () => {
  const d = docOf();
  const cm = JSON.parse(read('tools/flood-data/concept-map.json'));
  const cn = cm.nodes.filter((n) => n.id.startsWith('CN-F-'));
  assert.deepEqual(d.prerequisites.map((x) => x.concept), cn.map((n) => n.id));
  assert.deepEqual(d.prerequisites.map((x) => x.id), cn.map((n) => `K-F-PRE-${n.id.slice('CN-F-'.length)}`));
  assert.equal(d.prerequisites.filter((x) => x.kind === 'idea').length, 41);
  assert.equal(d.prerequisites.filter((x) => x.kind === 'reading').length, 18);
  assert.ok(d.prerequisites.every((x) => (x.kind === 'reading') === (x.class === 'R')));
  // Every concept-map prerequisite-for edge from a concept to an approved statement is a needs edge, and no other.
  const claims = JSON.parse(read('docs/pedagogy/store/authored/claims-flood.json'));
  const statements = new Set([...claims.claims, ...claims.about].map((c) => c.id));
  const want = cm.edges.filter((e) => e.type === 'prerequisite-for' && e.from.startsWith('CN-F-') && statements.has(e.to)).map((e) => `${e.to} ${e.from.replace('CN-F-', 'K-F-PRE-')}`).sort();
  assert.deepEqual(d.needs.map((x) => `${x.from} ${x.to}`).sort(), want);
  const d2 = docOf();
  d2.needs[0].from = 'ST-F-040';
  has(checkDependencies(d2, ctx), /needs NE-F-01: from "ST-F-040" is not an approved statement/);
  const d3 = docOf();
  d3.needs.find((x) => x.kind === 'needs-reading').kind = 'needs-idea';
  has(checkDependencies(d3, ctx), /but K-F-PRE-[a-z-]+ is of kind reading/);
});

test('c8: the three gates are order-only, each with the non-gating needs edge that takes its place; nothing else gating changed', () => {
  const d = docOf();
  const strength = (id) => d.edges.find((x) => x.id === id).strength;
  for (const id of ['DE-F-06', 'DE-F-08', 'DE-F-15']) assert.equal(strength(id), 'order-only', id);
  assert.deepEqual(d.needs.filter((x) => x.takesThePlaceOf).map((x) => [x.takesThePlaceOf, x.from, x.to, x.kind]), [
    ['DE-F-08', 'ST-F-011', 'K-F-PRE-water-table', 'needs-idea'],
    ['DE-F-08', 'ST-F-011', 'K-F-PRE-starting-water-level-control', 'needs-reading'],
    ['DE-F-15', 'ST-F-027', 'K-F-PRE-time-period-maps', 'needs-reading'],
    ['DE-F-06', 'ST-F-028', 'K-F-PRE-flood-diamond', 'needs-idea'],
  ]);
  const flood = build().find((t) => t.sim === F).paths;
  // Gating flood edges: 16 before A2c's pending three; 13 after the three gates left (DE-F-24..26 still do not gate).
  assert.deepEqual(flood.edges.filter((e) => e.gates).map((e) => e.id), ['DE-F-01', 'DE-F-02', 'DE-F-03', 'DE-F-04', 'DE-F-07', 'DE-F-09', 'DE-F-10', 'DE-F-11', 'DE-F-12', 'DE-F-13', 'DE-F-14', 'DE-F-16', 'DE-F-17']);
  assert.match(d.review.applied, /c8-prereq-layer: Approve\): DE-F-06, DE-F-08 and DE-F-15 are order-only since/);
});
