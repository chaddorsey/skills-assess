#!/usr/bin/env node
// Plan 015, unit 015-F1 (the owner's answer f6-levee-banks of 2026-12-05, "Build a table of which bank each levee
// position is on.": docs/completion/OWNER-ANSWERS-2026-12-05.md): which bank of the river each place a levee can
// go is on, per map, derived from the flood simulation's own code and data.
//   node scripts/flood-levee-banks.mjs            write packages/contracts/src/sims/flood-levee-banks.ts
//   node scripts/flood-levee-banks.mjs --check    exit 1 if the committed table differs from a fresh derivation
// The simulation's source is read from HAZBOT_UPSTREAM or <repo>/upstream/flooding-model (scripts/upstream-sync.mjs).
// Nothing is run in a browser and no simulation is operated: two of the simulation's start-up functions are run on
// its own river picture, as it runs them when it loads a map.
//
// How the simulation places levees (upstream flooding-model):
//  - src/models/utils/load-and-initialize-cells.ts `populateCellsData`: a cell is river when the river picture
//    (`<period>_map_riverdata.png`, read by data-loaders.ts `getRiverData`: red below 128) interpolated onto the
//    300 x 300 grid (image-utils.ts `populateGrid`, interpolate true) is above 0; cells on the map's edge are
//    `isEdge` (config.ts `fillTerrainEdges: true`).
//  - `markShoreIndices`: "Model area is divided into distinct areas by rivers. Each area will get different index."
//    A flood fill over non-river cells from each edge cell. A shore index is a bank in this table.
//  - `markRiverBanks`: land cells next to the river are cut into segments of round(700 m / cell size) cells, and
//    "one segment doesn't cross the river" (each segment's cells share one shore index). A levee is one whole segment
//    (simulation.ts `toggleLevee(riverBankIdx)`).
//  - What a run records for a levee (simulation.ts): LeveeAdded/LeveeRemoved `{ x: segmentCell.x / gridWidth,
//    y: segmentCell.y / gridHeight }` and SimulationStarted's `levees: [{ segmentIndex, x, y, leveeHeight }]`, where
//    segmentCell is `riverBankSegments[idx][1]`, the segment's second cell. So the table is keyed by that cell.
// The maps: present and future (presets.ts `getSilverCityPreset`; the past preset has `maxLevees: 0`, so no levee
// can be placed on it, and it is not tabled). Grid: config.ts defaults `gridWidth: 300`, `modelWidth` and
// `modelHeight` 8000 m (the preset's too), so `cellSize` 8000 / 300 m and `gridHeight` 300; `riverBankSegmentLength`
// 700 m. No flood page in apps/activity/src/sims/flooding-model/pages.json overrides any of these.
// Output bytes depend on the inputs only.
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { ROOT } from './pedagogy/lib.mjs';

export const OUT = 'packages/contracts/src/sims/flood-levee-banks.ts';
export const PERIODS = ['present', 'future'];
export const GRID = { gridWidth: 300, gridHeight: 300, modelWidth: 8000, riverBankSegmentLength: 700 };
export const upstreamDir = () => process.env.HAZBOT_UPSTREAM || path.join(ROOT, 'upstream', 'flooding-model');
export const riverPicture = (period) => `src/public/data/${period}-maps/${period}_map_riverdata.png`;
const SOURCES = ['src/models/utils/load-and-initialize-cells.ts', 'src/models/cell.ts', 'src/models/utils/image-utils.ts', 'src/models/utils/grid-utils.ts'];

// The simulation's own functions, bundled from its source (its imports have no file extensions, so Node cannot
// load them as they are).
async function loadUpstream(up) {
  const { build } = await import('rolldown');
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'hazbot-levee-banks-'));
  try {
    const entry = path.join(tmp, 'entry.ts');
    writeFileSync(
      entry,
      [
        `export { markShoreIndices, markRiverBanks } from ${JSON.stringify(path.join(up, SOURCES[0]))};`,
        `export { Cell } from ${JSON.stringify(path.join(up, SOURCES[1]))};`,
        `export { populateGrid } from ${JSON.stringify(path.join(up, SOURCES[2]))};`,
      ].join('\n'),
    );
    const out = path.join(tmp, 'out.mjs');
    await build({ input: entry, output: { file: out, format: 'esm' }, logLevel: 'silent' });
    return await import(pathToFileURL(out).href);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const sha1 = (buf) => createHash('sha1').update(buf).digest('hex');

// The gauges' leftLevee and rightLevee cells, in the order presets.ts lists the cross-sections ("x: 185 / 300").
export function crossSectionLevees(presetsText) {
  const cell = (name, block) => {
    const m = new RegExp(`${name}:\\s*\\{\\s*x:\\s*(\\d+)\\s*/\\s*300,\\s*y:\\s*(\\d+)\\s*/\\s*300`).exec(block);
    return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
  };
  const start = presetsText.indexOf('getSilverCityPreset');
  const blocks = presetsText.slice(start).split('backgroundType').slice(1);
  const out = blocks.map((b) => ({ left: cell('leftLevee', b), right: cell('rightLevee', b) })).filter((g) => g.left && g.right);
  if (out.length !== 3) throw new Error(`presets.ts: found ${out.length} cross-sections with both levee cells, want 3`);
  return out;
}

export async function derive(up = upstreamDir()) {
  const m = await loadUpstream(up);
  const W = GRID.gridWidth, H = GRID.gridHeight;
  const config = { gridWidth: W, gridHeight: H, riverBankSegmentLength: GRID.riverBankSegmentLength, cellSize: GRID.modelWidth / W };
  // The PINNED commit (upstream.lock.json), not the clone's HEAD. The clone carries our patches as commits on top of
  // the pin, and those commits' hashes depend on when and where they were applied, so HEAD differs between checkouts
  // with identical source (found 2026-12-10: the main checkout's clone was at ceaccef3, the table said a7632af4, and
  // the table's data was byte-identical). The `sources` sha1s below are what pin the content this table is read from.
  let commit = null;
  try {
    const lock = JSON.parse(readFileSync(path.join(ROOT, 'upstream.lock.json'), 'utf8'));
    commit = (lock.sims ?? lock)['flooding-model']?.commit ?? null;
  } catch { commit = null; }
  const maps = [];
  for (const period of PERIODS) {
    const bytes = readFileSync(path.join(up, riverPicture(period)));
    const png = PNG.sync.read(bytes);
    // data-loaders.ts getRiverData: "River texture is black & white, river is black." rgba[0] < 128 ? 1 : 0.
    const img = [];
    for (let y = 0; y < png.height; y++) {
      const row = [];
      for (let x = 0; x < png.width; x++) row.push(png.data[(y * png.width + x) * 4] < 128 ? 1 : 0);
      img.push(row);
    }
    const river = m.populateGrid(W, H, img, true);
    const cells = [], edgeCells = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const id = x + y * W;
        const isEdge = x === 0 || x === W - 1 || y === 0 || y === H - 1;
        const cell = new m.Cell({ id, x, y, isEdge, isRiver: river[id] > 0 });
        cells.push(cell);
        if (isEdge) edgeCells.push(cell);
      }
    }
    const shoreIdx = m.markShoreIndices(edgeCells, cells, config);
    const segments = m.markRiverBanks(edgeCells, cells, shoreIdx, config);
    // A check against the simulation's own data: each gauge's cross-section (presets.ts `crossSections`) names a
    // `leftLevee` and a `rightLevee` cell, one on each side of the river at the gauge. Both must be river-bank cells,
    // on two different banks of this table.
    const gauges = crossSectionLevees(readFileSync(path.join(up, 'src/presets.ts'), 'utf8'));
    for (const [i, g] of gauges.entries()) {
      const at = (p) => cells[p.x + p.y * W];
      const l = at(g.left), r = at(g.right);
      if (!l.isRiverBank || !r.isRiverBank) throw new Error(`${period} gauge ${i + 1}: a cross-section levee cell is not a river-bank cell`);
      if (shoreIdx[l.id] === shoreIdx[r.id]) throw new Error(`${period} gauge ${i + 1}: leftLevee and rightLevee are on one bank`);
    }
    const rows = segments.map((seg, segmentIndex) => {
      const c = seg[1];
      const banks = [...new Set(seg.map((s) => shoreIdx[s.id]))];
      if (banks.length !== 1) throw new Error(`${period} segment ${segmentIndex}: cells on ${banks.length} banks`);
      return { segmentIndex, cellX: c.x, cellY: c.y, bank: banks[0] };
    });
    maps.push({ period, riverPicture: riverPicture(period), riverPictureSha1: sha1(bytes), segments: rows });
  }
  return { commit, sources: SOURCES.map((f) => ({ file: f, sha1: sha1(readFileSync(path.join(up, f))) })), maps };
}

export function render(d) {
  const L = [];
  L.push('// GENERATED by `node scripts/flood-levee-banks.mjs`; do not edit. Plan 015, unit 015-F1 (the owner\'s answer');
  L.push('// f6-levee-banks of 2026-12-05, docs/completion/OWNER-ANSWERS-2026-12-05.md): which bank of the river each place');
  L.push('// a levee can go is on, per map. Derived by running the flood simulation\'s own start-up functions');
  L.push('// (load-and-initialize-cells.ts `markShoreIndices` and `markRiverBanks`) on its own river picture; the script\'s');
  L.push('// header says how. A bank is the simulation\'s shore index: "Model area is divided into distinct areas by rivers.');
  L.push('// Each area will get different index." A segment never crosses the river, so each segment is on one bank.');
  L.push('// A run records a levee as { x: cellX / gridWidth, y: cellY / gridHeight } of its segment\'s second cell');
  L.push('// (simulation.ts LeveeAdded and SimulationStarted `levees`), with `segmentIndex` at Start only.');
  L.push(`// Upstream flooding-model pinned commit (upstream.lock.json): ${d.commit ?? 'unknown'}.`);
  for (const s of d.sources) L.push(`// ${s.file} sha1 ${s.sha1}`);
  L.push('');
  L.push('export interface FloodLeveeSegmentBank {');
  L.push('  // The index into the simulation\'s riverBankSegments (a run\'s `segmentIndex`).');
  L.push('  readonly segmentIndex: number;');
  L.push('  // The segment\'s second cell on the 300 x 300 grid, the cell a run\'s x and y are read from.');
  L.push('  readonly cellX: number;');
  L.push('  readonly cellY: number;');
  L.push('  // The simulation\'s shore index of the segment\'s cells: an id, not a count or an order.');
  L.push('  readonly bank: number;');
  L.push('}');
  L.push('');
  L.push('export interface FloodLeveeBankMap {');
  L.push('  readonly period: "present" | "future";');
  L.push('  readonly gridWidth: number;');
  L.push('  readonly gridHeight: number;');
  L.push('  readonly riverPicture: string;');
  L.push('  readonly riverPictureSha1: string;');
  L.push('  readonly segments: readonly FloodLeveeSegmentBank[];');
  L.push('}');
  L.push('');
  L.push('export const FLOOD_LEVEE_BANKS: readonly FloodLeveeBankMap[] = [');
  for (const mp of d.maps) {
    L.push('  {');
    L.push(`    period: ${JSON.stringify(mp.period)},`);
    L.push(`    gridWidth: ${GRID.gridWidth},`);
    L.push(`    gridHeight: ${GRID.gridHeight},`);
    L.push(`    riverPicture: ${JSON.stringify(mp.riverPicture)},`);
    L.push(`    riverPictureSha1: ${JSON.stringify(mp.riverPictureSha1)},`);
    L.push('    segments: [');
    for (const s of mp.segments) L.push(`      { segmentIndex: ${s.segmentIndex}, cellX: ${s.cellX}, cellY: ${s.cellY}, bank: ${s.bank} },`);
    L.push('    ],');
    L.push('  },');
  }
  L.push('];');
  L.push('');
  return L.join('\n');
}

export async function run({ check = false } = {}) {
  const up = upstreamDir();
  if (!existsSync(path.join(up, SOURCES[0]))) return { errs: [`flood-levee-banks: no flooding-model source at ${up} (set HAZBOT_UPSTREAM)`], text: null };
  const text = render(await derive(up));
  const out = path.join(ROOT, OUT);
  if (check) {
    const have = existsSync(out) ? readFileSync(out, 'utf8') : null;
    return { errs: have === text ? [] : [`flood-levee-banks: ${OUT} differs from a fresh derivation (run node scripts/flood-levee-banks.mjs)`], text };
  }
  writeFileSync(out, text);
  return { errs: [], text };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { errs } = await run({ check });
  for (const e of errs) console.error(e);
  if (errs.length) process.exit(1);
  console.log(check ? 'flood-levee-banks: check passed' : `flood-levee-banks: wrote ${OUT}`);
}
