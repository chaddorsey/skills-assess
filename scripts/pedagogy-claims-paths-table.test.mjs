// Plan 012, G8/G10: the generated claims-paths table (packages/contracts/src/claims/claim-paths.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AWAITING_REVIEW, DEFAULT_OUT, TABLES, build, buildPaths, checkCommitted, edgesOf, inputsOf, render, run, triadsOf, withEnteredRoutes } from './pedagogy-claims-paths-table.mjs';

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
    // Unit G2a (owner's L5 marks, sheet row 12 (a); was `const deps = json(f.deps);`): the authored edges and groups,
    // then the route groups `labProposals.routesEntered` lists (flood: DE-F-L01, DE-F-L02 appended after the file's own
    // edges; ANY-F-034-routes, ANY-F-035-routes after ANY-F-028-routes). Wildfire lists none: exactly its file.
    const deps = withEnteredRoutes(short, json(f.deps));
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
  // Plan 015 A2c (2026-12-05): flood + DE-F-24, 25, 26 (inferred requires edges from the new mechanisms to their
  // effects), awaiting the owner's review, so they gate nothing (D4); flood's gating count stays 16.
  assert.deepEqual(Object.keys(AWAITING_REVIEW), ['DE-F-24', 'DE-F-25', 'DE-F-26']);
  assert.deepEqual(f.edges.filter((e) => e.awaitingReview).map((e) => [e.id, e.from, e.to, e.gates]), [['DE-F-24', 'ST-F-034', 'ST-F-011', false], ['DE-F-25', 'ST-F-035', 'ST-F-014', false], ['DE-F-26', 'ST-F-036', 'ST-F-019', false]]);
  assert.equal(w.edges.filter((e) => e.strength === 'requires').length, 14);
  assert.equal(w.edges.filter((e) => e.gates).length, 14);
  assert.ok(!w.edges.some((e) => e.id === 'DE-W-26'));
  // Plan 018 unit P1 (the owner's answer c8, 2026-12-05): 16 -> 13, DE-F-06, DE-F-08 and DE-F-15 order-only (three gates removed).
  assert.equal(f.edges.filter((e) => e.gates).length, 13);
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

// Plan 012 G10b (2026-12-03) drafted the triads' experience mapping as PROPOSED data and pinned that nothing read it.
// Plan 012 R1: the owner approved it on 2026-12-04, so the generator copies it (name and G4 ids) into the table; a
// mapping set back to proposed is read by nothing (an empty list), and the triads' own fits still carry names, never ids.
test('the approved experience mapping is copied into the table; a proposed one is not', () => {
  for (const { sim, short } of TABLES) {
    const m = json(inputsOf(short).triads).experienceMapping;
    assert.equal(m.status, 'approved', short);
    assert.deepEqual(buildPaths(sim, short).experienceMapping, m.entries.map((e) => ({ name: e.name, targets: e.targets })));
    for (const t of buildPaths(sim, short).triads) for (const n of [...t.fits.holdsExperiences, ...t.fits.notYetExperiences]) assert.ok(!/^(EXP|SK)-/.test(n), `${t.id} ${n}`);
  }
  assert.deepEqual(buildPaths('flooding-model', 'flood').experienceMapping.find((e) => e.name === 'placed-levees').targets, ['EXP-F-ran-with-levee']);
  const as = (status, target) => (f) => {
    const t = readFileSync(path.join(ROOT, f), 'utf8');
    if (!/triads-flood\.json$/.test(f)) return t;
    const d = JSON.parse(t);
    d.experienceMapping.status = status;
    if (target) d.experienceMapping.entries[0].targets = [target];
    return JSON.stringify(d);
  };
  assert.deepEqual(buildPaths('flooding-model', 'flood', as('proposed')).experienceMapping, []);
  assert.throws(() => buildPaths('flooding-model', 'flood', as('approved', 'EXP-F-no-such')), /EXP-F-no-such is not an experience or skill/);
  assert.equal(readFileSync(DEFAULT_OUT, 'utf8'), render(build()));
});

// ---- Plan 023, unit EC5: Evolution Readiness's paths (claim-paths-evo.ts) ------------------------------------------
test('evo: claim-paths-evo.ts is what the generator writes (two runs, identical bytes); no edge gates; claim-paths.ts unchanged by it', async () => {
  const { EVO_PATHS_OUT, buildEvoPaths, checkEvoCommitted } = await import('./pedagogy-claims-paths-table.mjs');
  const d = mkdtempSync(path.join(tmpdir(), 'claim-paths-evo-'));
  run(path.join(d, 'a.ts'));
  run(path.join(d, 'b.ts'));
  assert.equal(readFileSync(path.join(d, 'a.evo.ts'), 'utf8'), readFileSync(path.join(d, 'b.evo.ts'), 'utf8'));
  assert.equal(readFileSync(path.join(d, 'a.evo.ts'), 'utf8'), readFileSync(EVO_PATHS_OUT, 'utf8'));
  assert.equal(readFileSync(path.join(d, 'a.ts'), 'utf8'), readFileSync(DEFAULT_OUT, 'utf8'));
  assert.deepEqual(checkEvoCommitted(), []);
  const p = buildEvoPaths();
  assert.ok(p.edges.length > 0);
  assert.ok(p.edges.every((e) => e.gates === false && e.strength === 'order-only'));
  // Plan 023, unit EC6 (was: assert.deepEqual(p.triads, []), while triads-evo.json was empty): the 26 triads of
  // triads-evo.json, every one with its target on a sign; a sign may read a PROPOSED sign wording (triadsOf's
  // `proposedSignWordings`, passed by buildEvoPaths only); every claim record is served, so noTriad is empty.
  assert.equal(p.triads.length, 26);
  assert.ok(p.triads.every((t) => /^TR-E-\d{2}$/.test(t.id) && /^ST-E-\d{3}$/.test(t.target) && t.positions.length === 3 && !t.retired && !t.withoutTarget));
  assert.ok(p.triads.some((t) => t.positions.some((x) => x.signWords === 'sign-wording')));
  assert.deepEqual(p.noTriad, []);
  // Plan 028, unit AP (was: assert.deepEqual(p.experienceMapping, []), the mapping then proposed): the owner approved
  // rows TXM-ran-the-model and TXM-used-the-info-tool (docs/completion/EVO-OWNER-ANSWERS-2026-12-10.md), so the
  // approved mapping is copied into the paths table.
  assert.deepEqual(p.experienceMapping, [{ name: 'ran-the-model', targets: ['EXP-E-ran'] }, { name: 'used-the-info-tool', targets: [] }]);
});

test('evo (EC6): a proposed sign wording is refused for every table but Evolution Readiness\'s', async () => {
  const { triadsOf } = await import('./pedagogy-claims-paths-table.mjs');
  const doc = { signWordings: [{ id: 'SW-E-030', for: 'ST-E-030', approved: false }], triads: [{ id: 'TR-E-99', target: { statement: 'ST-E-030' }, positions: [{ statement: 'ST-E-030', stance: 'target', endsAt: 'confirms-target', signWords: { source: 'signWording', id: 'SW-E-030' } }] }] };
  assert.throws(() => triadsOf('flood', doc), /sign wording SW-E-030 is not approved/);
  assert.equal(triadsOf('evo', doc, { proposedSignWordings: true })[0].positions[0].signWords, 'sign-wording');
  assert.throws(() => triadsOf('evo', { ...doc, signWordings: [] }, { proposedSignWordings: true }), /sign wording SW-E-030 is not approved/);
});
