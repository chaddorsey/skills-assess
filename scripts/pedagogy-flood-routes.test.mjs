// Plan 019, unit G2a (docs/completion/019-G2a.md): the route groups ANY-F-034-routes and ANY-F-035-routes (plan 016 L5
// sheet row 12 (a), approved by the owner on 2026-12-07, docs/pedagogy/review/lab-link-2026-12-07.md) entered into
// flood's FLOOD_CLAIM_PATHS through the authored file (dependencies-flood.json `labProposals.routesEntered`) and the
// generator (scripts/pedagogy-claims-paths-table.mjs `withEnteredRoutes`).
// G2a held them back (a bail-out: entering them moves the committed reach fixtures and the flood snapshot schemas;
// docs/completion/019-G2a.md). ENTERED by unit G3a (owner, 2026-12-08, hand-over item 1; docs/completion/019-G3a.md),
// which applied docs/completion/019-G2a-routes.patch: the committed file now lists both groups. The later tests read the
// authored file with `routesEntered` set in memory (the same key as committed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { LAB_PATHS_OUT, buildLabPaths, buildPaths, withEnteredRoutes } from './pedagogy-claims-paths-table.mjs';

const DEPS = 'docs/pedagogy/store/authored/dependencies-flood.json';
const deps = () => JSON.parse(readFileSync(path.join(ROOT, DEPS), 'utf8'));
// The authored file with the groups listed (the patch's one added key), every other input as committed.
const entered = (f) => {
  const text = readFileSync(path.join(ROOT, f), 'utf8');
  if (f !== DEPS) return text;
  const d = JSON.parse(text);
  return JSON.stringify({ ...d, labProposals: { ...d.labProposals, routesEntered: { groups: ['ANY-F-034-routes', 'ANY-F-035-routes'] } } });
};

// Unit G3a (owner, 2026-12-08, hand-over item 1; was "as committed: nothing listed, so flood's table holds
// ANY-F-028-routes only (not entered)", asserting `routesEntered` undefined and anyOf ['ANY-F-028-routes']).
test('as committed: both groups listed, so flood\'s table holds ANY-F-028-routes, ANY-F-034-routes and ANY-F-035-routes (entered)', () => {
  assert.deepEqual(deps().labProposals.routesEntered.groups, ['ANY-F-034-routes', 'ANY-F-035-routes']);
  assert.deepEqual(buildPaths('flooding-model', 'flood').anyOf.map((g) => g.id), ['ANY-F-028-routes', 'ANY-F-034-routes', 'ANY-F-035-routes']);
});

test('entered: both groups, each route on its edge; every edge keeps its strength and gate', () => {
  const p = buildPaths('flooding-model', 'flood', entered);
  assert.deepEqual(p.anyOf, [
    { id: 'ANY-F-028-routes', from: 'ST-F-028', routes: ['each-factor-first', 'connections-first'] },
    { id: 'ANY-F-034-routes', from: 'ST-F-034', routes: ['effect-first', 'mechanism-first'] },
    { id: 'ANY-F-035-routes', from: 'ST-F-035', routes: ['effect-first', 'mechanism-first'] },
  ]);
  const e = (id) => p.edges.find((x) => x.id === id);
  assert.deepEqual([e('DE-F-24').route, e('DE-F-24').gates, e('DE-F-24').strength], [{ group: 'ANY-F-034-routes', route: 'effect-first' }, false, 'requires']);
  assert.deepEqual([e('DE-F-25').route, e('DE-F-25').gates, e('DE-F-25').strength], [{ group: 'ANY-F-035-routes', route: 'effect-first' }, false, 'requires']);
  assert.deepEqual([e('DE-F-L01').route, e('DE-F-L01').gates, e('DE-F-L01').strength, e('DE-F-L01').to, e('DE-F-L01').toKind], [{ group: 'ANY-F-034-routes', route: 'mechanism-first' }, false, 'order-only', 'EXP-F-lab-changed-start-level', 'experience']);
  assert.deepEqual([e('DE-F-L02').route, e('DE-F-L02').gates, e('DE-F-L02').strength, e('DE-F-L02').to, e('DE-F-L02').toKind], [{ group: 'ANY-F-035-routes', route: 'mechanism-first' }, false, 'order-only', 'EXP-F-lab-followed-droplet', 'experience']);
  // DE-F-L03 is on no route: not entered into flood's graph (it stays the Lab's).
  assert.equal(e('DE-F-L03'), undefined);
  // The file's own edges first, in its order; the two Lab edges after them.
  assert.deepEqual(p.edges.slice(-2).map((x) => x.id), ['DE-F-L01', 'DE-F-L02']);
  assert.deepEqual(p.edges.slice(0, -2).map((x) => x.id), deps().edges.map((x) => x.id));
  // Gating count unchanged (13, plan 018 P1).
  assert.equal(p.edges.filter((x) => x.gates).length, 13);
});

test('the Lab table is unchanged by the entry: no group, no route', () => {
  const lab = buildLabPaths();
  assert.deepEqual(lab.anyOf, []);
  assert.ok(lab.edges.every((x) => x.route === null));
  assert.match(readFileSync(LAB_PATHS_OUT, 'utf8'), /"anyOf": \[\n {2}\],/);
});

test('withEnteredRoutes: nothing listed -> the file unchanged; a listed group not in anyOf, or an unapproved key, fails', () => {
  const d = deps();
  const none = { ...d, labProposals: { ...d.labProposals, routesEntered: undefined } };
  assert.equal(withEnteredRoutes('flood', none), none);
  assert.throws(() => withEnteredRoutes('flood', { ...d, labProposals: { ...d.labProposals, routesEntered: { groups: ['ANY-F-999-routes'] } } }), /ANY-F-999-routes is not in labProposals.anyOf/);
  assert.throws(() => withEnteredRoutes('flood', { ...d, labProposals: { ...d.labProposals, status: 'PROPOSED, NOT APPROVED', routesEntered: { groups: ['ANY-F-034-routes'] } } }), /not APPROVED/);
  // The input is not mutated.
  const before = JSON.stringify(d);
  withEnteredRoutes('flood', d);
  assert.equal(JSON.stringify(d), before);
});
