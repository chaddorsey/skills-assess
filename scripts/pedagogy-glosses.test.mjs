// Plan 019, unit F3: wildfire's gloss table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkGlosses, load, renderSheet, renderTs } from './pedagogy-glosses.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

// Unit M1 (owner's G2 marks, 2026-12-07; was "are PROPOSED and unreviewed", status 'PROPOSED', reviewed_by_owner false).
test('F3: the authored glosses pass their checks, are APPROVED and reviewed by the owner (M1), and the committed outputs are current', () => {
  const input = load();
  assert.deepEqual(checkGlosses(input), []);
  assert.equal(input.doc.status, 'APPROVED');
  assert.equal(input.doc.reviewed_by_owner, true);
  assert.equal(input.doc.review.answer, '2. Wildfire glosses (seven draft lines): drought=A, vegetation=A, terrain=A, wind-speed=A, wind-direction=B, spark=B (changed), graph=B (changed)');
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(input));
  assert.equal(read(input.doc.sheet), renderSheet(input));
  assert.equal(build().ts, read(TS_OUT));
});

// Unit M1 (owner's G2 marks, 2026-12-07; was "every wording row is a draft" (status 'draft') and "one empty owner line"
// (n lines exactly '- **Owner:**')). Now every row is approved and every owner line carries the owner's mark.
test('F3: every wording row is approved (M1); the sheet has the owner\'s mark on each owner line, a best guess and options A, B and C per gloss', () => {
  const input = load();
  for (const r of input.wording.glosses) assert.equal(r.status, 'approved', r.id);
  const sheet = renderSheet(input);
  const n = input.doc.glosses.length;
  assert.equal(sheet.split('\n').filter((l) => l === '- **Owner:**').length, 0);
  assert.deepEqual(sheet.split('\n').filter((l) => l.startsWith('- **Owner:** ')).map((l) => l.split(' (2026-12-07)')[0]), ['A', 'A', 'A', 'A', 'B', 'B (changed)', 'B (changed)'].map((m) => `- **Owner:** ${m}`));
  assert.equal(sheet.split('\n').filter((l) => l.startsWith('- **Best guess:** ')).length, n);
  for (const o of ['A', 'B', 'C']) assert.equal(sheet.split('\n').filter((l) => l.startsWith(`  - **${o}:** `)).length, n);
});

test('F3: the check refuses an event wildfire does not log (by the approved affordance table), a wrong key, an anchor not a target, an unknown row, and a reviewed flag without APPROVED', () => {
  const mut = (fn, re) => {
    const x = structuredClone(load());
    fn(x);
    assert.ok(checkGlosses(x).some((e) => re.test(e)), String(re));
  };
  mut((x) => { x.doc.glosses[0].when.event = 'DroughtChanged'; }, /drought: when DroughtChanged\.moisture is not affordance drought's use \(ZoneUpdated\.moisture\)/);
  mut((x) => { x.doc.glosses[0].when.field = 'droughtLevel'; }, /drought: when ZoneUpdated\.droughtLevel is not affordance drought's use/);
  mut((x) => { x.doc.glosses[0].affordance = 'map'; }, /affordance map is not-observable: wildfire logs no event for it/);
  mut((x) => { x.doc.glosses[0].anchor = 'start-button'; }, /anchor start-button is not among affordance drought's targets/);
  mut((x) => { x.doc.glosses[0].anchor = 'drought-slider'; }, /anchor drought-slider is not a wildfire anchor/);
  mut((x) => { x.doc.glosses[0].rows = ['W4-W-nothing']; }, /row W4-W-nothing is not in/);
  mut((x) => { x.doc.glosses[1].rows = ['W4-W-drought']; }, /row W4-W-drought is used by two glosses/);
  // Unit M1 (owner's G2 marks, 2026-12-07; was reviewed_by_owner = true on the PROPOSED file): the file is APPROVED now.
  mut((x) => { x.doc.reviewed_by_owner = false; }, /PROPOSED goes with false/);
  // Unit M1: an APPROVED file needs every gloss's owner mark, the review record, and no draft row.
  mut((x) => { delete x.doc.glosses[5].owner; }, /spark: APPROVED with no owner mark/);
  mut((x) => { delete x.doc.review; }, /APPROVED with no review record/);
  mut((x) => { x.wording.glosses[5].status = 'draft'; }, /spark: row W4-W-spark is still a draft in an APPROVED file/);
  mut((x) => { x.doc.status = 'PROPOSED'; x.doc.reviewed_by_owner = false; }, /drought: an owner mark on a PROPOSED file/);
  mut((x) => { x.doc.glosses.push({ ...x.doc.glosses[0], rows: [] }); }, /gloss drought appears twice/);
});

test('F3: the generated table names the authored file and imports only a type', () => {
  const ts = read(TS_OUT);
  assert.ok(ts.includes(AUTHORED));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('import')), ['import type { GlossSpec } from "../geo-flood-678/glosses";']);
});
