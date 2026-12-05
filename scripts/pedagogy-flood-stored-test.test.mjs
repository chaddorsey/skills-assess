// Plan 015, unit 015-F1, item f7 (the owner's answer f7-stored-test of 2026-12-05: "Correct the stored test that says
// a difference 'can only come from rain falling on the land'", docs/completion/OWNER-ANSWERS-2026-12-05.md).
// MC-F-rain-only-in-river's flood test said the Silverton / Silver City difference "can only come from rain falling on
// the land". By the simulation's code rain adds no water to any land cell (plan 015 A2c, docs/completion/015-A2c.md),
// so the stored test is corrected to what the simulation does and marked `needs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './pedagogy/lib.mjs';

const store = JSON.parse(readFileSync(path.join(ROOT, 'docs/pedagogy/store/misconceptions.json'), 'utf8'));
const floodTests = (id) => (store.nodes.find((n) => n.id === id)?.tested_by ?? []).filter((t) => t.sim === 'flooding-model');

test('f7: no stored flood test says a difference can only come from rain falling on the land', () => {
  for (const n of store.nodes) {
    for (const t of n.tested_by ?? []) {
      if (t.sim !== 'flooding-model') continue;
      for (const s of [t.experiment, t.needs, t.none_possible]) assert.ok(!String(s ?? '').includes('can only come from rain falling on the land'), n.id);
    }
  }
});

test('f7: MC-F-rain-only-in-river is marked needs, and its experiment says where the difference comes from, citing the code', () => {
  const [t, ...rest] = floodTests('MC-F-rain-only-in-river');
  assert.equal(rest.length, 0);
  assert.match(t.needs, /adds no rain to any land cell's surface/);
  assert.match(t.experiment, /No run can show whether rain on the land raises the river/);
  assert.match(t.experiment, /does not come from rain falling on the land/);
  for (const cite of ['flooding-engine.ts addWater', 'removeWater', 'calc-water-depth-shader.glsl', 'presets.ts getSilverCityPreset']) assert.ok(t.experiment.includes(cite), cite);
});

// The code the correction cites, read where the simulation's source is checked out (scripts/upstream-sync.mjs).
const UP = process.env.HAZBOT_UPSTREAM || path.join(ROOT, 'upstream', 'flooding-model');
test('f7: the cited code says what the correction says (skipped without the simulation source)', { skip: !existsSync(path.join(UP, 'src/models/engine/flooding-engine.ts')) }, () => {
  const engine = readFileSync(path.join(UP, 'src/models/engine/flooding-engine.ts'), 'utf8');
  const shader = readFileSync(path.join(UP, 'src/models/engine/calc-water-depth-shader.glsl'), 'utf8');
  const presets = readFileSync(path.join(UP, 'src/presets.ts'), 'utf8');
  // addWater: one increment for every cell's saturation; only river cells gain surface water.
  assert.ok(engine.includes('cell.waterSaturation += riverStageDiff;'));
  assert.ok(engine.includes('// Only rivers can actually overflow above the surface level.\n        if (cell.isRiver) {'));
  assert.ok(shader.includes('if (isRiver == 1.0) {'));
  // removeWater: permeability drains standing water.
  assert.ok(engine.includes('cell.waterDepth -= cell.permeability * dt'));
  // Each period's map has its own elevation, river and permeability pictures.
  for (const k of ['elevation: `${mapPrefix}_map_07_heightmap_MODIFIED.png`', 'riverData: `${mapPrefix}_map_riverdata.png`', 'permeability: `${mapPrefix}_map_permeability_map.png`']) assert.ok(presets.includes(k), k);
});
