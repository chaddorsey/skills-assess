// Plan 030, unit U2 (docs/plans/2026-12-10-030-intro-triads-investigation.md B7, U2 "Done when": "a test asserts the
// computable sets exactly: flood = ids with `seenEnough` in reveal-flood.json; Lab = {ST-F-034, 035, 043, 044}; evo =
// {ST-E-022, 023, 031, 035}, then plan 030 unit EP: + ST-E-001, 002, 004, 005, 006, 007, 008, 021; wildfire = {}", then plan 030 unit WR: wildfire's eleven).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { readerStatus, statusOf } from './pedagogy/reader-status.mjs';

const sorted = (s) => [...s].sort();
const table = readerStatus();

test('U2: flood is computable exactly where reveal-flood.json has a seenEnough condition', () => {
  const reveal = JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/store/authored/reveal-flood.json'), 'utf8'));
  const want = reveal.entries.filter((e) => typeof e.seenEnough === 'string').map((e) => e.id).sort();
  assert.deepEqual(sorted(table['flooding-model'].computable), want);
  // As read on 2026-12-10 (29 ids): every entry but the four cannot-show ones (ST-F-035, 036, 043, 044).
  assert.equal(want.length, 29);
  for (const id of ['ST-F-001', 'ST-F-002', 'ST-F-009', 'ST-F-017', 'ST-F-032', 'ST-F-033', 'ST-F-042']) assert.equal(statusOf(table, 'flooding-model', id), 'computable', id);
  for (const id of ['ST-F-035', 'ST-F-036', 'ST-F-043', 'ST-F-044']) assert.equal(statusOf(table, 'flooding-model', id), 'none', id);
});

test('U2: the Lab, evo and wildfire sets exactly', () => {
  assert.deepEqual(sorted(table.lab.computable), ['ST-F-034', 'ST-F-035', 'ST-F-043', 'ST-F-044']);
  // Plan 030 EA (named edit): + ST-E-014, 015 (facts/young.ts). Plan 030 ER2 (named edit): + ST-E-013, 016, 017
  // (facts/inspect.ts), 019 (facts/young-places.ts).
  assert.deepEqual(sorted(table['evolution-readiness'].computable), ['ST-E-001', 'ST-E-002', 'ST-E-004', 'ST-E-005', 'ST-E-006', 'ST-E-007', 'ST-E-008', 'ST-E-013', 'ST-E-014', 'ST-E-015', 'ST-E-016', 'ST-E-017', 'ST-E-019', 'ST-E-021', 'ST-E-022', 'ST-E-023', 'ST-E-031', 'ST-E-035']);
  assert.equal(statusOf(table, 'evolution-readiness', 'ST-E-051'), 'approximate');
  // Plan 030 WR (named edit): wildfire's claim readers (apps/activity/src/sims/wildfire-model/facts/claims.ts); was [].
  // Plan 030 WR2 (named edit; was the eleven without ST-W-006): + ST-W-006, the two-run wind reader (facts/wind.ts).
  assert.deepEqual(sorted(table['wildfire-model'].computable), ['ST-W-001', 'ST-W-003', 'ST-W-006', 'ST-W-008', 'ST-W-011', 'ST-W-012', 'ST-W-013', 'ST-W-014', 'ST-W-015', 'ST-W-016', 'ST-W-018', 'ST-W-020']);
  assert.equal(statusOf(table, 'evolution-readiness', 'ST-E-024'), 'approximate');
  assert.equal(statusOf(table, 'wildfire-model', 'ST-W-011'), 'computable');
  assert.equal(statusOf(table, 'wildfire-model', 'ST-W-039'), 'none');
  assert.equal(statusOf(table, 'wildfire-model', 'ST-W-049'), 'none');
});
