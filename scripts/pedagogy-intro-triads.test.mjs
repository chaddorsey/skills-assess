// Plan 029, unit U3 (docs/plans/2026-12-10-029-intro-triads-investigation.md B7, U3 "Done when": "fixtures: IF-1
// passes, IF-2 (all true) passes, an all-false row fails IT10, a row with ST-F-008 fails IT4, with ST-F-004 fails IT3,
// with a PROP-* fails IT2, with ST-W-011 fails IT6; node scripts/pedagogy-check.mjs exits 0 on HEAD data").
//
// IF-2 here is the row as authored (unit U11): activity a3, not a1 as B5 wrote it. B5 believed ST-F-033's reveal offers
// all on a1p7; reveal-flood.json gives a1p7 `offers: "part"` (missing "time-period at present"), so on a1 the row fails
// IT5 (pinned below), and on a3 (a3p4) all three are offered in full.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { ROOT } from './pedagogy/lib.mjs';
import { checkIntroRows, checkIntroTriads, loadIntroContext, pagesOf, revealOf } from './pedagogy-intro-triads.mjs';

const F = 'geo-flood-678', W = 'wildfire-830';
const ctxF = loadIntroContext(F), ctxW = loadIntroContext(W);
const row = (id, activity, signs, extra = {}) => ({ id, activity, signs, why: 'fixture', status: 'PROPOSED', ...extra });
const SHOWN_033 = { 'ST-F-033': { rule: 'shown', shownBy: 'ST-F-033', read: 'whether water covers Route 8 while places beside it stay dry' } };
const IF1 = row('IF-1', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-032']);
const IF2 = row('IF-2', 'a3', ['ST-F-001', 'ST-F-032', 'ST-F-033'], { mechanism: SHOWN_033 });
const only = (errs, rule) => {
  assert.ok(errs.length > 0, 'expected errors');
  assert.ok(errs.some((e) => e.includes(`${rule}:`)), `${rule} not among:\n${errs.join('\n')}`);
};

test('U3: IF-1 passes (a1p7)', () => {
  assert.deepEqual(checkIntroRows(F, [IF1], ctxF), []);
  assert.deepEqual(pagesOf(IF1, ctxF), ['a1p7']);
});

test('U3: IF-2, all three true, passes (a3p4)', () => {
  assert.deepEqual(checkIntroRows(F, [IF2], ctxF), []);
  assert.deepEqual(pagesOf(IF2, ctxF), ['a3p4']);
});

test('U3: IF-2 on a1, as B5 placed it, fails IT5 (ST-F-033 is offered only in part on a1p7)', () => {
  assert.equal(revealOf('ST-F-033', ctxF).availableOn.find((a) => a.page === 'a1p7').offers, 'part');
  only(checkIntroRows(F, [{ ...IF2, activity: 'a1' }], ctxF), 'IT5');
});

test('U3: an all-false row fails IT10', () => {
  // ST-F-002 (F, via ST-F-001), ST-F-009 (F, mechanism refuted by its own within-run read), ST-F-017 (F, via ST-F-033).
  const r = row('IF-9', 'a3', ['ST-F-002', 'ST-F-009', 'ST-F-017'], {
    mechanism: { 'ST-F-009': { rule: 'refutable', refutedBy: 'ST-F-009', run: 'fixture run' }, 'ST-F-017': { rule: 'refutable', refutedBy: 'ST-F-033', run: 'fixture run' } },
  });
  const errs = checkIntroRows(F, [r], ctxF);
  only(errs, 'IT10');
});

test('U3: a row with ST-F-008 fails IT4 (four runs)', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-008'])], ctxF), 'IT4'));
test('U3: a row with ST-F-004 fails IT3 (G1 truth unknown)', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'ST-F-004'])], ctxF), 'IT3'));
// Plan 029 round 2, Part 1: the owner's IT-unknown "no" (2026-12-10: the two Lab statements whose truth is recorded as
// unknown may not be intro signs). IT3 already enforces it; pinned here on exactly those two statements.
test('round 2, IT-unknown (owner: no): ST-F-034 and ST-F-035 (G1 truth unknown) each fail IT3', () => {
  for (const id of ['ST-F-034', 'ST-F-035']) {
    assert.equal(ctxF.claims.get(id).trueInModel, 'unknown');
    const errs = checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-002', 'ST-F-032', id])], ctxF);
    assert.ok(errs.some((e) => e.includes(`(${id}): IT3: G1 truth is "unknown"`)), errs.join('\n'));
  }
});
test('U3: a row with a PROP-* sign fails IT2', () => only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-002', 'PROP-F-O1'])], ctxF), 'IT2'));
test('U3: a row with ST-W-011 fails IT6 (wildfire has no claim-specific reader)', () =>
  only(checkIntroRows(W, [row('IW-1', 'a2', ['ST-W-011', 'ST-W-012', 'ST-W-013'])], ctxW), 'IT6'));

test('U3: the other rules each fire on their own fixture', () => {
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-001', 'ST-F-032'])], ctxF), 'IT1');
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-032'])], ctxF), 'IT1');
  // ST-F-033 is a mechanism: without a record IT7 fails.
  only(checkIntroRows(F, [{ ...IF2, mechanism: undefined }], ctxF), 'IT7');
  // Two signs that need a setting change (ST-F-005, ST-F-006 vary storm length and rain): IT11 (and IT4).
  only(checkIntroRows(F, [row('IF-9', 'a1', ['ST-F-001', 'ST-F-005', 'ST-F-006'])], ctxF), 'IT11');
  // ST-F-002 reads its approved sign wording (SW-F-002), not the table's first-person words, so IT8 passes for it.
  assert.deepEqual(checkIntroRows(F, [IF1], ctxF), []);
  // A row may not copy wording, nor be APPROVED without an approval record.
  only(checkIntroRows(F, [{ ...IF1, status: 'APPROVED' }], ctxF), 'needs approval');
});

test('U3: the authored file passes, and pedagogy-check exits 0 on HEAD data', () => {
  assert.deepEqual(checkIntroTriads(JSON.parse(execFileSync('cat', ['docs/pedagogy/store/authored/intro-triads.json'], { cwd: ROOT, encoding: 'utf8' }))), []);
  execFileSync(process.execPath, ['scripts/pedagogy-check.mjs'], { cwd: ROOT, stdio: 'pipe' });
});
