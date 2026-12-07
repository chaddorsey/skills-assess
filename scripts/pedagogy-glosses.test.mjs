// Plan 019, unit F3: wildfire's gloss table, its generator and its review sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';
import { AUTHORED, TS_OUT, build, checkCommitted, checkGlosses, load, renderSheet, renderTs } from './pedagogy-glosses.mjs';

const read = (f) => readFileSync(path.join(ROOT, f), 'utf8');

test('F3: the authored glosses pass their checks, are PROPOSED and unreviewed, and the committed outputs are current', () => {
  const input = load();
  assert.deepEqual(checkGlosses(input), []);
  assert.equal(input.doc.status, 'PROPOSED');
  assert.equal(input.doc.reviewed_by_owner, false);
  assert.deepEqual(checkCommitted(), []);
  assert.equal(read(TS_OUT), renderTs(input));
  assert.equal(read(input.doc.sheet), renderSheet(input));
  assert.equal(build().ts, read(TS_OUT));
});

test('F3: every wording row is a draft; the sheet has one empty owner line, a best guess and options A, B and C per gloss', () => {
  const input = load();
  for (const r of input.wording.glosses) assert.equal(r.status, 'draft', r.id);
  const sheet = renderSheet(input);
  const n = input.doc.glosses.length;
  assert.equal(sheet.split('\n').filter((l) => l === '- **Owner:**').length, n);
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
  mut((x) => { x.doc.reviewed_by_owner = true; }, /PROPOSED goes with false/);
  mut((x) => { x.doc.glosses.push({ ...x.doc.glosses[0], rows: [] }); }, /gloss drought appears twice/);
});

test('F3: the generated table names the authored file and imports only a type', () => {
  const ts = read(TS_OUT);
  assert.ok(ts.includes(AUTHORED));
  assert.deepEqual(ts.split('\n').filter((l) => l.startsWith('import')), ['import type { GlossSpec } from "../geo-flood-678/glosses";']);
});
