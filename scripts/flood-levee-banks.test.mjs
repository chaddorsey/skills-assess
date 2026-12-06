// Plan 015, unit 015-F1, item f6: the levee-position-to-bank table (scripts/flood-levee-banks.mjs,
// packages/contracts/src/sims/flood-levee-banks.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './pedagogy/lib.mjs';
import { OUT, PERIODS, crossSectionLevees, run, upstreamDir } from './flood-levee-banks.mjs';

const { FLOOD_LEVEE_BANKS } = await import(pathToFileURL(path.join(ROOT, OUT)).href);

test('f6: one table per map a levee can be placed on (present, future), 48 segments each, numbered in order', () => {
  assert.deepEqual(FLOOD_LEVEE_BANKS.map((m) => m.period), PERIODS);
  for (const m of FLOOD_LEVEE_BANKS) {
    // docs/sims/flooding-model/INVENTORY.md: "48 river-bank segments (present map, measured)".
    assert.equal(m.segments.length, 48, m.period);
    assert.deepEqual(m.segments.map((s) => s.segmentIndex), m.segments.map((_, i) => i), m.period);
    for (const s of m.segments) {
      assert.ok(Number.isInteger(s.cellX) && s.cellX >= 0 && s.cellX < m.gridWidth, `${m.period} ${s.segmentIndex}`);
      assert.ok(Number.isInteger(s.cellY) && s.cellY >= 0 && s.cellY < m.gridHeight, `${m.period} ${s.segmentIndex}`);
      assert.ok(Number.isInteger(s.bank), `${m.period} ${s.segmentIndex}`);
    }
    // No two segments share the cell a run records, so a recorded position names one segment.
    const keys = new Set(m.segments.map((s) => `${s.cellX},${s.cellY}`));
    assert.equal(keys.size, m.segments.length, m.period);
    // More than one bank (the river divides the map).
    assert.ok(new Set(m.segments.map((s) => s.bank)).size >= 2, m.period);
  }
});

test('f6: the INVENTORY measurement the table is checked against is still in INVENTORY.md', () => {
  assert.ok(readFileSync(path.join(ROOT, 'docs/sims/flooding-model/INVENTORY.md'), 'utf8').includes('48 river-bank segments (present map, measured)'));
});

test('f6: crossSectionLevees reads the three gauges\' left and right levee cells', () => {
  const text = 'getSilverCityPreset ... crossSections: [ { backgroundType: time, leftLevee: { x: 185 / 300, y: 223 / 300 }, rightLevee: { x: 188 / 300, y: 224 / 300 } }, { backgroundType: time, rightLevee: { x: 44 / 300, y: 131 / 300 }, leftLevee: { x: 44 / 300, y: 134 / 300 } }, { backgroundType: time, rightLevee: { x: 186 / 300, y: 63 / 300 }, leftLevee: { x: 182 / 300, y: 63 / 300 } } ]';
  assert.deepEqual(crossSectionLevees(text), [
    { left: { x: 185, y: 223 }, right: { x: 188, y: 224 } },
    { left: { x: 44, y: 134 }, right: { x: 44, y: 131 } },
    { left: { x: 182, y: 63 }, right: { x: 186, y: 63 } },
  ]);
});

// Where the simulation's source is checked out (HAZBOT_UPSTREAM or <repo>/upstream/flooding-model), a fresh
// derivation must give the committed bytes (and passes its own check: each gauge's two levee cells on two banks).
test('f6: the committed table is a fresh derivation from the simulation\'s code (skipped without the simulation source)', { skip: !existsSync(path.join(upstreamDir(), 'src/models/utils/load-and-initialize-cells.ts')) }, async () => {
  const { errs } = await run({ check: true });
  assert.deepEqual(errs, []);
});
