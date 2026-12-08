// Plan 019, unit F4: wildfire's situations table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkSituations, load, renderSheet, renderTs } from './pedagogy-situations.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// Unit M1 (owner's G2 marks, 2026-12-07; was "is PROPOSED and unreviewed", status 'PROPOSED', reviewed_by_owner false).
test('F4: the authored table passes its checks, is APPROVED and reviewed by the owner (M1), and the committed outputs are current', () => {
  const input = load();
  assert.deepEqual(checkSituations(input), []);
  assert.equal(input.doc.status, 'APPROVED');
  assert.equal(input.doc.reviewed_by_owner, true);
  assert.equal(input.doc.review.date, '2026-12-07');
  assert.equal(input.doc.review.answer, '1. Wildfire situations: 1a=B, 1b=A, 1c=A');
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(input));
  assert.equal(read(input.doc.sheet), renderSheet(input));
  assert.equal(build().ts, read(TS_OUT));
});

// Unit M1 (owner's G2 marks, 2026-12-07; was "an empty owner line": n lines exactly '- **Owner:**'). Now every owner line
// carries the owner's mark: B for the coexistence rule (1a), A for R-card (1b), A for each parameter (1c).
test('F4: the sheet has the owner\'s mark on its owner line and a best guess for the coexistence rule, each row and each parameter', () => {
  const input = load();
  const sheet = renderSheet(input).split('\n');
  const n = 1 + input.doc.rows.length + input.doc.defaultsBasis.length;
  assert.equal(sheet.filter((l) => l === '- **Owner:**').length, 0);
  const owners = sheet.filter((l) => l.startsWith('- **Owner:** '));
  assert.equal(owners.length, n);
  assert.ok(owners[0].startsWith('- **Owner:** B (1a=B, 2026-12-07)'), owners[0]);
  assert.ok(owners[1].startsWith('- **Owner:** A (1b=A, 2026-12-07)'), owners[1]);
  for (const l of owners.slice(2)) assert.ok(l.startsWith('- **Owner:** A (1c=A, 2026-12-07)'), l);
  assert.equal(sheet.filter((l) => l.startsWith('- **Best guess:** ')).length, n);
  assert.equal(sheet.filter((l) => l === '- **Options:**').length, n);
});

test('F4: the check refuses a pause past the peak, a single sign, a trigger or move wildfire cannot read or carry, a point, a repeated or unknown row, and a reviewed flag without APPROVED', () => {
  const mut = (fn, re) => {
    const x = structuredClone(load());
    fn(x);
    assert.ok(checkSituations(x).some((e) => re.test(e)), String(re));
  };
  mut((x) => { x.doc.defaults.d8.pausedPastPeak = true; }, /d8\.pausedPastPeak is not false/);
  mut((x) => { x.doc.defaults.d7.signs = 'preferred'; }, /d7\.signs "preferred" is not never/);
  mut((x) => { delete x.doc.defaults.d10; }, /keys .* are not d3/);
  mut((x) => { x.doc.rows[0].when = ['paused-past-peak']; }, /R-card: trigger paused-past-peak is not one wildfire's reader fires/);
  mut((x) => { x.doc.rows[0].move = 'pose:flood-card'; }, /R-card: move pose:flood-card is not one wildfire's carrier carries/);
  mut((x) => { x.doc.rows[0].dropWhen = 'looked'; }, /R-card: dropWhen "looked": wildfire raises no point/);
  mut((x) => { x.doc.rows[0].newMove = true; }, /R-card: newMove is not false/);
  mut((x) => { x.doc.rows.push(structuredClone(x.doc.rows[0])); }, /row R-card appears twice/);
  mut((x) => { x.doc.rows[0].id = 'R-fire'; }, /row R-fire is not a common row id/);
  mut((x) => { x.doc.rows[0].options = ['only one']; }, /R-card: no options or best guess/);
  mut((x) => { x.doc.coexistence.bestGuess = ''; }, /coexistence has no rule, options or best guess/);
  mut((x) => { x.doc.defaultsBasis = x.doc.defaultsBasis.filter((b) => b.decision !== 'd4'); }, /defaultsBasis: d4 appears 0 times/);
  // Unit M1 (owner's G2 marks, 2026-12-07; was reviewed_by_owner = true on the PROPOSED file): the file is APPROVED now.
  mut((x) => { x.doc.reviewed_by_owner = false; }, /PROPOSED goes with false/);
  // Unit M1: an APPROVED file needs every owner mark and the review record; a PROPOSED one has neither.
  mut((x) => { delete x.doc.rows[0].owner; }, /R-card: APPROVED with no owner mark/);
  mut((x) => { delete x.doc.coexistence.owner; }, /coexistence: APPROVED with no owner mark/);
  mut((x) => { delete x.doc.defaultsBasis[0].owner; }, /d3: APPROVED with no owner mark/);
  mut((x) => { x.doc.defaultsBasis[0].owner = ''; }, /d3: owner is not the owner's mark/);
  mut((x) => { delete x.doc.review; }, /APPROVED with no review record/);
  mut((x) => { x.doc.status = 'PROPOSED'; x.doc.reviewed_by_owner = false; }, /an owner mark on a PROPOSED file/);
  mut((x) => { x.doc.status = 'PROPOSED'; x.doc.reviewed_by_owner = false; }, /a review record on a PROPOSED file/);
});

test('F4: the generated table names the authored file, imports only types, and carries no words', () => {
  const ts = read(TS_OUT);
  assert.ok(ts.includes(AUTHORED));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('import')), ['import type { FloodScaffoldDecisions, FloodSituationRow } from "../geo-flood-678/situations";']);
  for (const r of load().doc.rows) for (const k of ['what', 'basis', 'bestGuess']) assert.ok(!ts.includes(r[k]), `${r.id}.${k} is in the table`);
});
