// Plan 029 round 2, Part 2 (docs/completion/029-R2.md): the systematic search over flood's approved statements on the
// intro scope's pages, pinned to its findings on HEAD data: on a1p7 exactly one statement qualifies as an achievable
// intro sign (ST-F-002, at the page's own run), and no three-sign row passes; on a2p1 three qualify, at two different
// runs (ST-F-002 at a long storm; ST-F-009 and ST-F-032 at a short one), and no row passes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadIntroContext } from './pedagogy-intro-triads.mjs';
import { searchPage, signOnPage, renderSearch } from './pedagogy-intro-triads-search.mjs';

const ctx = loadIntroContext('geo-flood-678');
const qualifying = (page) => searchPage(page, ctx).signs.filter((s) => s.lacks.length === 0).map((s) => s.id);

test('round 2 search: a1p7 has one achievable sign (ST-F-002) and no achievable row', () => {
  assert.deepEqual(qualifying('a1p7'), ['ST-F-002']);
  assert.deepEqual(searchPage('a1p7', ctx).rows, []);
});

test('round 2 search: a2p1 has three, at two different runs, and no achievable row', () => {
  assert.deepEqual(qualifying('a2p1'), ['ST-F-002', 'ST-F-009', 'ST-F-032']);
  assert.deepEqual([...searchPage('a2p1', ctx).groups.values()], [['ST-F-002'], ['ST-F-009', 'ST-F-032']]);
  assert.deepEqual(searchPage('a2p1', ctx).rows, []);
});

test('round 2 search: what the near-misses on a1p7 lack', () => {
  assert.deepEqual(signOnPage('ST-F-001', 'a1p7', ctx).lacks, ['IT13: ST-F-001\'s surface "gauge1" is not on a1p7 (the page offers graph, maps, map, time-slider)']);
  assert.deepEqual(signOnPage('ST-F-032', 'a1p7', ctx).lacks, ["IT13: no one run settles every sign: storm-length: ST-F-032 holds short; the page's run allows long (the page tells the student to set it)"]);
  assert.deepEqual(signOnPage('ST-F-042', 'a1p7', ctx).lacks, ['a truth value (IT3: "unknown")']);
  assert.match(renderSearch('geo-flood-678', ['a1p7'], ctx), /Three-sign rows that pass IT1-IT13 \(IT7's mechanism record aside; IT14 is the page's being in scope\): NONE\./);
});
