// Plan 022, units ER6 and ER7: the redrawn art (K12, sections 7.3 and 7.4).
//
// For every art id of section 7.3 A and B (80 organisms and add-button pictures) and, from ER7,
// 7.3 C (46 environments): assets/evolution-readiness/sprites/<id>.png exists and sprites.json
// records its sha-256; an animated id has <id>.json with exactly its frames; and running the
// generator into a temporary folder, twice, gives the committed bytes both times.
//
// Frame names are `<art id>-<animation>-<i>` (plan section 13: the plan's `<animation>-<i>` would
// collide in pixi's one global frame cache).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate, SPRITES_DIR, ART_DIR } from './er-art.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const WALK = { stop: 1, walk: 5 };

// Section 7.3 A: 71 ids, with the animations of those that move.
export const ORGANISMS = {
  'rabbit-white': WALK, 'rabbit-brown': WALK,
  'rabbit-small': WALK, 'rabbit-medium': WALK, 'rabbit-big': WALK,
  'rabbit-small-glow': null, 'rabbit-medium-glow': null, 'rabbit-big-glow': null,
  'rabbit-fast': WALK, 'rabbit-selected': WALK,
  'bubble-food': null, 'bubble-fear': null, 'bubble-love': null,
  hawk: { soar: 4, strike: 1 },
  'plus-one': null,
  fox: WALK,
  ...Object.fromEntries(['small', 'medium', 'tall'].flatMap((h) => ['', '-dry', '-glow'].map((v) => [`grass-${h}${v}`, null]))),
  'grass-clump-small': null, 'grass-clump-medium': null, 'grass-clump-tall': null, 'grass-clump-small-dry': null, 'grass-clump-medium-dry': null,
  ...Object.fromEntries(range(10, (n) => [`leaves-${n}`, null])),
  ...Object.fromEntries(range(10, (n) => [`leaves-wilted-${n}`, null])),
  ...Object.fromEntries(range(10, (n) => [`roots-${n}`, null])),
  ...Object.fromEntries(range(10, (n) => [`flower-${n}`, null])),
  seed: null
};
// Section 7.3 B: 9 ids.
export const BUTTONS = ['seedpack-2', 'seedpack-6', 'seedpack-10', 'seedpack-x', 'seedpack-y', 'seedpack-z', 'button-grass-a', 'button-grass-b', 'button-grass-c'];
// Section 7.3 C: 46 ids.
export const ENVIRONMENTS = [
  ...range(10, (n) => `snow-${n - 1}`), 'grass-field', 'open-field', 'desert', ...range(5, (n) => `mountains-${n}`),
  'sun-boxes-5', 'sun-boxes-3', 'sun-field-10', 'water-boxes-5', 'water-field-10', 'winter-overlay',
  ...range(11, (n) => `dam-${n - 1}`), ...range(11, (n) => `dam-rv-${n - 1}`)
];

const index = JSON.parse(readFileSync(path.join(SPRITES_DIR, 'sprites.json'), 'utf8'));
const art = JSON.parse(readFileSync(path.join(ART_DIR, 'art.json'), 'utf8'));
const pngSize = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

const checkId = (id, frames) => {
  const png = path.join(SPRITES_DIR, `${id}.png`);
  assert.ok(existsSync(png), `${id}.png`);
  assert.equal(index.files[`${id}.png`]?.sha256, sha(png), `${id}.png in sprites.json`);
  const json = path.join(SPRITES_DIR, `${id}.json`);
  if (!frames) {
    assert.ok(!existsSync(json), `${id} is not animated: no ${id}.json`);
    return;
  }
  assert.equal(index.files[`${id}.json`]?.sha256, sha(json), `${id}.json in sprites.json`);
  const atlas = JSON.parse(readFileSync(json, 'utf8'));
  const want = Object.entries(frames).flatMap(([name, n]) => Array.from({ length: n }, (_, i) => `${id}-${name}-${i}`));
  assert.deepEqual(Object.keys(atlas.frames), want, `${id}.json frames`);
  assert.equal(atlas.meta.image, `${id}.png`);
  // The frames tile the strip, left to right, and stay inside the picture.
  const [w, h] = pngSize(png);
  assert.deepEqual([atlas.meta.size.w, atlas.meta.size.h], [w, h], `${id}: the atlas's size is the picture's`);
  let x = 0;
  for (const name of want) {
    const f = atlas.frames[name].frame;
    assert.deepEqual([f.x, f.y, f.h], [x, 0, h], name);
    x += f.w;
  }
  assert.equal(x, w, `${id}: the frames fill the strip`);
};

test('7.3 A and B: the 80 organism and add-button art ids each have their sprite, recorded in sprites.json', () => {
  const ids = [...Object.keys(ORGANISMS), ...BUTTONS];
  assert.equal(Object.keys(ORGANISMS).length, 71);
  assert.equal(BUTTONS.length, 9);
  assert.equal(new Set(ids).size, 80);
  for (const id of Object.keys(ORGANISMS)) checkId(id, ORGANISMS[id]);
  for (const id of BUTTONS) checkId(id, null);
});

test('art.json lists exactly the ids of 7.3 A, B and C plus the entries it marks `extra`, in two groups', () => {
  const named = new Set([...Object.keys(ORGANISMS), ...BUTTONS, ...ENVIRONMENTS]);
  const listed = art.ids.map((e) => e.id);
  assert.equal(new Set(listed).size, listed.length, 'no id twice');
  for (const id of named) assert.ok(listed.includes(id), `art.json lacks ${id}`);
  for (const e of art.ids) {
    assert.ok(named.has(e.id) || typeof e.extra === 'string', `${e.id} is neither in 7.3 nor marked extra`);
    assert.equal(e.group, ENVIRONMENTS.includes(e.id) ? 'environments' : 'agents', e.id);
    if (e.extra) assert.match(e.id, /^button-/, 'an extra is a static add-button picture');
  }
  // An add button cannot show a strip of frames: no animated id is anything but an agent's image.
  for (const e of art.ids.filter((x) => x.extra)) assert.equal(e.frames, undefined, e.id);
});

test('sprites/ holds exactly what sprites.json lists, and sprites.json exactly what art.json renders', () => {
  const onDisk = readdirSync(SPRITES_DIR).filter((f) => f !== 'sprites.json').sort();
  assert.deepEqual(onDisk, Object.keys(index.files).sort());
  const want = art.ids.flatMap((e) => (e.frames ? [`${e.id}.png`, `${e.id}.json`] : [`${e.id}.png`])).sort();
  assert.deepEqual(Object.keys(index.files).sort(), want);
  for (const [file, entry] of Object.entries(index.files)) assert.equal(entry.sha256, sha(path.join(SPRITES_DIR, file)), file);
});

test('no source draws text or loads anything: no <text>, no <image>, no URL but the SVG namespaces', () => {
  for (const f of readdirSync(ART_DIR).filter((x) => x.endsWith('.svg'))) {
    const svg = readFileSync(path.join(ART_DIR, f), 'utf8');
    assert.doesNotMatch(svg, /<text\b|<image\b|<foreignObject\b/, f);
    const urls = (svg.match(/https?:\/\/[^"'\s)]+/g) ?? []).filter((u) => u !== 'http://www.w3.org/2000/svg' && u !== 'http://www.w3.org/1999/xlink');
    assert.deepEqual(urls, [], f);
  }
});

test('the generator gives the committed bytes, twice', () => {
  const dirs = [0, 1].map(() => mkdtempSync(path.join(tmpdir(), 'er-art-')));
  try {
    for (const dir of dirs) {
      generate({ outDir: dir });
      const files = readdirSync(dir).sort();
      assert.deepEqual(files, readdirSync(SPRITES_DIR).sort());
      for (const f of files) assert.ok(readFileSync(path.join(dir, f)).equals(readFileSync(path.join(SPRITES_DIR, f))), `${f} differs from the committed file`);
    }
  } finally {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  }
});

// Plan 022, unit ER7.
test('7.3 C: the 46 environment art ids each have their sprite, at their environment\'s size', () => {
  assert.equal(ENVIRONMENTS.length, 46);
  for (const id of ENVIRONMENTS) checkId(id, null);
  // A background is drawn at the environment's own size, columns x 10 by rows x 10: the library
  // shows the background sprite at its natural size (vendor.js, views/environment-view: `new
  // PIXI.Sprite(texture)` at 0,0, no scale), so the plan's "times 2" would show a quarter of it
  // (plan section 13). The winter overlay is tiled by the library and may be any size.
  const env = JSON.parse(readFileSync(path.join(REPO, 'fixtures', 'evolution-readiness', 'environments.json'), 'utf8'));
  const sizeOf = (name) => [env[name].columns * 10, env[name].rows * 10];
  const ENV_OF = {
    snow: 'snow', 'grass-field': 'grass-field', 'open-field': 'open', desert: 'desert', mountains: 'sunlight-mountain',
    'sun-boxes-5': 'sunlight-flowerboxes', 'sun-boxes-3': 'sunlight-3-flowerboxes', 'sun-field-10': 'sunlight-field',
    'water-boxes-5': 'water-flowerboxes', 'water-field-10': 'water-field', dam: 'dam', 'dam-rv': 'dam'
  };
  for (const id of ENVIRONMENTS) {
    if (id === 'winter-overlay') continue;
    const key = ENV_OF[id] ? id : id.replace(/-\d+$/, '');
    assert.ok(ENV_OF[key], `${id}: no environment named`);
    assert.deepEqual(pngSize(path.join(SPRITES_DIR, `${id}.png`)), sizeOf(ENV_OF[key]), `${id} is ${ENV_OF[key]}'s size`);
  }
});
