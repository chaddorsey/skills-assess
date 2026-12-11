// Plan 030 round 2, Part 2 (docs/completion/030-R2.md): the systematic search over flood's approved statements on the
// intro scope's pages, pinned to its findings on HEAD data.
// Plan 030 round 3 (named edit; docs/completion/030-R3.md, Q1): the owner's R2-Q1 lifted G3's short-storm hold on
// ST-F-009 and ST-F-032 (reveal-flood.json), so on a1p7 three statements qualify at the page's own run (heavy / Long /
// medium) and exactly one row passes, ST-F-002 / ST-F-009 / ST-F-032 (authored as IF-4). Round 2's pins were: a1p7 only
// ST-F-002 and no row; a2p1 two groups (ST-F-002 long; ST-F-009 and ST-F-032 short) and no row.
// Plan 030 round 4 (named edits; docs/completion/030-R4.md): the owner's R3-effect (intro-only) restored G3's short-storm
// hold in reveal-flood.json and moved the lift into the intro file's rows (introConditions, IT15), which the search reads
// (loadIntroContext merges the file's conditions); the five intro-only statements ST-FI-001..005 (IT16) are candidates
// too. So on a1p7 eight signs qualify at the page's own run and every three of them pass (56 rows); with the ordinary
// holds alone (no intro condition) ST-F-009 and ST-F-032 fail IT13 again, as before round 3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadIntroContext } from './pedagogy-intro-triads.mjs';
import { searchPage, signOnPage, renderSearch } from './pedagogy-intro-triads-search.mjs';

const ctx = loadIntroContext('geo-flood-678');
const qualifying = (page) => searchPage(page, ctx).signs.filter((s) => s.lacks.length === 0).map((s) => s.id);

const EIGHT = ['ST-F-002', 'ST-F-009', 'ST-F-032', 'ST-FI-001', 'ST-FI-002', 'ST-FI-003', 'ST-FI-004', 'ST-FI-005'];
const PROPOSED_A1 = [['ST-FI-001', 'ST-FI-003', 'ST-F-009'], ['ST-FI-005', 'ST-F-009', 'ST-FI-001'], ['ST-FI-001', 'ST-FI-003', 'ST-F-032']];
const has = (rows, signs) => rows.some((r) => [...r].sort().join() === [...signs].sort().join());

test('round 4 search: a1p7 has eight achievable signs at its own run (three approved, five intro-only) and all 56 rows of them pass', () => {
  assert.deepEqual(qualifying('a1p7'), EIGHT);
  assert.deepEqual([...searchPage('a1p7', ctx).groups.values()], [EIGHT]);
  const rows = searchPage('a1p7', ctx).rows;
  assert.equal(rows.length, 56);
  for (const p of PROPOSED_A1) assert.ok(has(rows, p), p.join(' / '));
});

test('round 4 search: without the intro-only conditions (the ordinary holds alone), ST-F-009 and ST-F-032 fail IT13 on a1p7, as before round 3', () => {
  const plain = { ...ctx, introConditions: {} };
  for (const id of ['ST-F-009', 'ST-F-032']) assert.deepEqual(signOnPage(id, 'a1p7', plain).lacks, [`IT13: no one run settles every sign: storm-length: ${id} holds short; the page's run allows long (the page tells the student to set it)`]);
});

test('round 4 search: a2p1 has the same eight; grouped by each sign\'s own run (ST-F-002 a long storm, ST-FI-001 heavy rain, the rest the load values)', () => {
  assert.deepEqual(qualifying('a2p1'), EIGHT);
  assert.deepEqual([...searchPage('a2p1', ctx).groups.values()], [['ST-F-002'], ['ST-F-009', 'ST-F-032', 'ST-FI-002', 'ST-FI-003', 'ST-FI-004', 'ST-FI-005'], ['ST-FI-001']]);
  assert.ok(has(searchPage('a2p1', ctx).rows, ['ST-FI-005', 'ST-F-009', 'ST-FI-002']));
});

test('round 3 search: what the near-misses on a1p7 lack (ST-F-032 lacks nothing, by its intro-only condition since round 4)', () => {
  assert.deepEqual(signOnPage('ST-F-001', 'a1p7', ctx).lacks, ['IT13: ST-F-001\'s surface "gauge1" is not on a1p7 (the page offers graph, maps, map, time-slider)']);
  assert.deepEqual(signOnPage('ST-F-032', 'a1p7', ctx).lacks, []);
  assert.deepEqual(signOnPage('ST-F-042', 'a1p7', ctx).lacks, ['a truth value (IT3: "unknown")']);
  assert.match(renderSearch('geo-flood-678', ['a1p7'], ctx), /Three-sign rows that pass IT1-IT13 \(IT7's mechanism record aside; IT14 is the page's being in scope\): ST-F-002 \/ ST-F-009 \/ ST-F-032; /);
});
