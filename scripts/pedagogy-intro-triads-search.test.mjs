// Plan 029 round 2, Part 2 (docs/completion/029-R2.md): the systematic search over flood's approved statements on the
// intro scope's pages, pinned to its findings on HEAD data.
// Plan 029 round 3 (named edit; docs/completion/029-R3.md, Q1): the owner's R2-Q1 lifted G3's short-storm hold on
// ST-F-009 and ST-F-032 (reveal-flood.json), so on a1p7 three statements qualify at the page's own run (heavy / Long /
// medium) and exactly one row passes, ST-F-002 / ST-F-009 / ST-F-032 (authored as IF-4). Round 2's pins were: a1p7 only
// ST-F-002 and no row; a2p1 two groups (ST-F-002 long; ST-F-009 and ST-F-032 short) and no row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadIntroContext } from './pedagogy-intro-triads.mjs';
import { searchPage, signOnPage, renderSearch } from './pedagogy-intro-triads-search.mjs';

const ctx = loadIntroContext('geo-flood-678');
const qualifying = (page) => searchPage(page, ctx).signs.filter((s) => s.lacks.length === 0).map((s) => s.id);

test('round 3 search: a1p7 has three achievable signs at its own run and one achievable row, ST-F-002 / 009 / 032', () => {
  assert.deepEqual(qualifying('a1p7'), ['ST-F-002', 'ST-F-009', 'ST-F-032']);
  assert.deepEqual([...searchPage('a1p7', ctx).groups.values()], [['ST-F-002', 'ST-F-009', 'ST-F-032']]);
  assert.deepEqual(searchPage('a1p7', ctx).rows, [['ST-F-002', 'ST-F-009', 'ST-F-032']]);
});

test('round 3 search: a2p1 has the same three, and the row passes there at a long storm too', () => {
  assert.deepEqual(qualifying('a2p1'), ['ST-F-002', 'ST-F-009', 'ST-F-032']);
  // Grouped by each sign's own recipe (ST-F-009 and ST-F-032 alone hold nothing, so their recipe is a2p1's first
  // allowed values); the three-sign row intersects to a long storm.
  assert.deepEqual([...searchPage('a2p1', ctx).groups.values()], [['ST-F-002'], ['ST-F-009', 'ST-F-032']]);
  assert.deepEqual(searchPage('a2p1', ctx).rows, [['ST-F-002', 'ST-F-009', 'ST-F-032']]);
});

test('round 3 search: what the near-misses on a1p7 lack (ST-F-032 lacks nothing now)', () => {
  assert.deepEqual(signOnPage('ST-F-001', 'a1p7', ctx).lacks, ['IT13: ST-F-001\'s surface "gauge1" is not on a1p7 (the page offers graph, maps, map, time-slider)']);
  assert.deepEqual(signOnPage('ST-F-032', 'a1p7', ctx).lacks, []);
  assert.deepEqual(signOnPage('ST-F-042', 'a1p7', ctx).lacks, ['a truth value (IT3: "unknown")']);
  assert.match(renderSearch('geo-flood-678', ['a1p7'], ctx), /Three-sign rows that pass IT1-IT13 \(IT7's mechanism record aside; IT14 is the page's being in scope\): ST-F-002 \/ ST-F-009 \/ ST-F-032\./);
});
