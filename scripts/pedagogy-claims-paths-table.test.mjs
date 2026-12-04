// Plan 012, G8/G10: the generated claims-paths table (packages/contracts/src/claims/claim-paths.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AWAITING_REVIEW, DEFAULT_OUT, TABLES, buildPaths, checkCommitted, edgesOf, inputsOf, run, triadsOf } from './pedagogy-claims-paths-table.mjs';

const json = (f) => JSON.parse(readFileSync(path.join(ROOT, f), 'utf8'));

test('two runs write identical bytes, and the committed file is what the generator writes now', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'claim-paths-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  const a = readFileSync(path.join(d, 'a.ts'));
  assert.deepEqual(a, readFileSync(path.join(d, 'b.ts')));
  assert.deepEqual(a, readFileSync(DEFAULT_OUT));
  assert.deepEqual(checkCommitted(), []);
});

test('every authored edge, group and triad is carried, in order; only reviewed requires edges gate', () => {
  for (const { sim, short } of TABLES) {
    const f = inputsOf(short);
    const deps = json(f.deps);
    const triads = json(f.triads);
    const p = buildPaths(sim, short);
    assert.deepEqual(p.edges.map((e) => e.id), deps.edges.map((e) => e.id));
    assert.deepEqual(p.anyOf.map((g) => g.id), deps.anyOf.map((g) => g.id));
    assert.deepEqual(p.triads.map((t) => t.id), triads.triads.map((t) => t.id));
    for (const e of p.edges) assert.equal(e.gates, e.strength === 'requires' && !(e.id in AWAITING_REVIEW), e.id);
  }
  const [w, f] = TABLES.map(({ sim, short }) => buildPaths(sim, short));
  // As of 2026-12-03: wildfire 14 requires edges, all gating (plan 012 G10b: DE-W-26, the 15th, awaiting review, was
  // dropped by the owner and removed; AWAITING_REVIEW is empty), flood 16 (DE-F-05 made order-only by the owner).
  assert.deepEqual(AWAITING_REVIEW, {});
  assert.equal(w.edges.filter((e) => e.strength === 'requires').length, 14);
  assert.equal(w.edges.filter((e) => e.gates).length, 14);
  assert.ok(!w.edges.some((e) => e.id === 'DE-W-26'));
  assert.equal(f.edges.filter((e) => e.gates).length, 16);
  assert.equal(f.edges.find((e) => e.id === 'DE-F-05').gates, false);
  const text = readFileSync(DEFAULT_OUT, 'utf8');
  for (const word of ['"quote"', '"reasoning"', '"plain"', '"leadsTo"', '"needsReader"', 'downhill']) assert.ok(!text.includes(word), word);
});

test('a far end that is nothing, a route not in a group, an unapproved sign wording, a stale AWAITING_REVIEW are refused', () => {
  const ids = new Set(['ST-1', 'ST-2']);
  const deps = (edges, extra = {}) => ({ experiences: [{ id: 'EXP-1' }], skills: [], anyOf: [], edges, review: { applied: '' }, ...extra });
  assert.throws(() => edgesOf('t', deps([{ id: 'E1', from: 'ST-1', to: 'X', strength: 'requires' }]), ids), /not a claim record, an experience or a skill/);
  assert.throws(() => edgesOf('t', deps([{ id: 'E1', from: 'ST-1', to: 'ST-2', strength: 'requires', route: { group: 'G', route: 'r' } }]), ids), /not in anyOf/);
  // A stale entry (plan 012 G10b: the list is empty now, so the entry is supplied).
  const awaiting = { 'DE-W-26': 'Not established: whether the answer covers DE-W-26' };
  assert.throws(() => edgesOf('wildfire', deps([{ id: 'DE-W-26', from: 'ST-1', to: 'ST-2', strength: 'requires' }]), ids, awaiting), /no longer in review.applied/);
  const held = edgesOf('wildfire', deps([{ id: 'DE-W-26', from: 'ST-1', to: 'ST-2', strength: 'requires' }], { review: { applied: awaiting['DE-W-26'] } }), ids, awaiting);
  assert.equal(held.edges[0].gates, false);
  assert.throws(() => edgesOf('wildfire', deps([]), ids, awaiting), /names DE-W-26, which is no edge/);
  const t = { triads: [{ id: 'T', target: { statement: 'ST-1' }, positions: [{ statement: 'ST-1', signWords: { source: 'signWording', id: 'SW' } }] }], signWordings: [{ id: 'SW', approved: false }] };
  assert.throws(() => triadsOf('t', t), /not approved/);
});

// Plan 012 G10b (2026-12-03): the triads' experience mapping is PROPOSED (the owner: "3) Create and I'll review.") and
// nothing reads it: the generated table is the same with or without it. When the owner approves it, this test fails on
// purpose: wire the mapping in with the approval.
test('the proposed experience mapping is not consumed until approved', () => {
  for (const { short } of TABLES) assert.equal(json(inputsOf(short).triads).experienceMapping.status, 'proposed', short);
  const without = (f) => {
    const t = readFileSync(path.join(ROOT, f), 'utf8');
    if (!/triads-(wildfire|flood)\.json$/.test(f)) return t;
    const d = JSON.parse(t);
    delete d.experienceMapping;
    return JSON.stringify(d);
  };
  const d = mkdtempSync(path.join(tmpdir(), 'claim-paths-nomap-'));
  run(path.join(d, 'a.ts'), without);
  assert.deepEqual(readFileSync(path.join(d, 'a.ts')), readFileSync(DEFAULT_OUT));
  for (const { sim, short } of TABLES) {
    for (const t of buildPaths(sim, short).triads) for (const n of [...t.fits.holdsExperiences, ...t.fits.notYetExperiences]) assert.ok(!/^(EXP|SK)-/.test(n), `${t.id} ${n}`);
  }
});
