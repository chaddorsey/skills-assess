// Plan 019, unit F4: wildfire's situations table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkSituations, load, renderSheet, renderTs } from './pedagogy-situations.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

test('F4: the authored table passes its checks, is PROPOSED and unreviewed, and the committed outputs are current', () => {
  const input = load();
  assert.deepEqual(checkSituations(input), []);
  assert.equal(input.doc.status, 'PROPOSED');
  assert.equal(input.doc.reviewed_by_owner, false);
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(input));
  assert.equal(read(input.doc.sheet), renderSheet(input));
  assert.equal(build().ts, read(TS_OUT));
});

test('F4: the sheet has an empty owner line and a best guess for the coexistence rule, each row and each parameter', () => {
  const input = load();
  const sheet = renderSheet(input).split('\n');
  const n = 1 + input.doc.rows.length + input.doc.defaultsBasis.length;
  assert.equal(sheet.filter((l) => l === '- **Owner:**').length, n);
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
  mut((x) => { x.doc.reviewed_by_owner = true; }, /PROPOSED goes with false/);
});

test('F4: the generated table names the authored file, imports only types, and carries no words', () => {
  const ts = read(TS_OUT);
  assert.ok(ts.includes(AUTHORED));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('import')), ['import type { FloodScaffoldDecisions, FloodSituationRow } from "../geo-flood-678/situations";']);
  for (const r of load().doc.rows) for (const k of ['what', 'basis', 'bestGuess']) assert.ok(!ts.includes(r[k]), `${r.id}.${k} is in the table`);
});
