// Plan 022, unit ER0: the incarnation manifest (apps/activity/src/sims/evolution-readiness/
// incarnations.json) against the upstream Jade pages, which stay the source of truth (K5).
//
// Without the clone (npm run upstream:sync -- evolution-readiness) or the compiler
// (npm ci in tools/populations-build) the checks against upstream skip and say so; the
// manifest's own shape is checked always.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ER_COMPILE_COPY, compiledSources } from './build-sim.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'evolution-readiness';
const CLONE = path.join(REPO, 'upstream', KEY);
const INTERACTIVES = path.join(CLONE, 'interactives');
const MANIFEST = JSON.parse(readFileSync(path.join(REPO, ER_COMPILE_COPY.manifest), 'utf8'));

// Plan 022, section 1.1: the ids in order, with the Graph column (none, bars, line).
const SECTION_1_1 = [
  ['five-sunlight-one-plant', 'none'], ['five-sunlight-three-plants', 'none'], ['five-sunlight-three-plants-graph', 'bars'],
  ['five-water-three-plants', 'bars'], ['field-three-plants-breed-true', 'bars'], ['three-sunlight', 'none'],
  ['field-one-plant-one-sunlight', 'none'], ['field-one-plant-variation', 'bars'], ['field-water-one-plant-variation', 'bars'],
  ['rabbit-controllable', 'line'], ['rabbit-controllable-multi', 'line'], ['hawk-controllable', 'line'],
  ['hawk-rabbit-evolution', 'line'], ['mountain-sunlight-variation', 'bars'], ['mountain-sunlight-variation-chart', 'bars'],
  ['grass-variation', 'bars'], ['grass-rabbits-variation', 'none'], ['dam-plants-rabbits', 'bars'],
  ['dam-plants-rabbits-reverse', 'bars'], ['super-model-foxes-open', 'line'], ['super-model-no-foxes', 'line'],
  ['dam-plants', 'bars'], ['hawk-rabbit-snow', 'bars'], ['hawk-rabbit-brown', 'bars']
];

let tool = null;
let skipReason = null;
if (!existsSync(INTERACTIVES)) {
  skipReason = `no clone at ${CLONE}: run npm run upstream:sync -- ${KEY}`;
} else {
  try {
    tool = await import('../tools/populations-build/compile.mjs');
  } catch (e) {
    skipReason = `the compiler is not installed (npm ci in tools/populations-build): ${e.message.split('\n')[0]}`;
  }
}
if (skipReason) console.log(`[er-incarnations] SKIPPING the checks against upstream: ${skipReason}`);
const skip = skipReason ?? false;

test('the manifest has exactly the 24 ids of plan 022 section 1.1, in order, each with its fields', () => {
  assert.deepEqual(MANIFEST.incarnations.map((i) => i.id), SECTION_1_1.map(([id]) => id));
  for (const [i, inc] of MANIFEST.incarnations.entries()) {
    assert.equal(typeof inc.label, 'string', inc.id);
    assert.ok(inc.label.length > 0, inc.id);
    assert.equal(inc.page, inc.id, `${inc.id}: the page is the upstream page of the same name`);
    assert.ok(Array.isArray(inc.scripts) && inc.scripts.length > 0, inc.id);
    assert.ok(Array.isArray(inc.domIds) && inc.domIds.length > 0, inc.id);
    assert.equal(inc.graph, SECTION_1_1[i][1], `${inc.id}: graph`);
  }
});

test('the build compiles 23 models, 10 species and 11 environments, and not hawk-rabbit-experiments', () => {
  const rels = compiledSources(REPO, ER_COMPILE_COPY);
  const count = (dir) => rels.filter((r) => r.startsWith(`${dir}/`)).length;
  assert.deepEqual([count('models'), count('species'), count('environments'), rels.length], [23, 10, 11, 44]);
  assert.equal(rels.includes('models/hawk-rabbit-experiments.coffee'), false);
});

test('for each id, scripts equal the page\'s own +script list and domIds the ids its body declares', { skip }, () => {
  for (const inc of MANIFEST.incarnations) {
    const page = tool.jadePage(path.join(INTERACTIVES, `${inc.page}.jade`));
    assert.deepEqual(inc.scripts, page.scripts, `${inc.id}: scripts`);
    assert.deepEqual(inc.domIds, page.bodyIds, `${inc.id}: domIds`);
    assert.equal(new Set(inc.domIds).size, inc.domIds.length, `${inc.id}: an id twice`);
  }
});

test('every require in the compiled files resolves to a module vendor.js or a listed script registers', { skip }, () => {
  const vendor = readFileSync(path.join(CLONE, 'vendor.js'), 'utf8');
  const vendorModules = new Set([...vendor.matchAll(/require\.register\("([^"]+)"/g)].map((m) => m[1]));
  assert.ok(vendorModules.has('models/environment') && vendorModules.has('ui/interactive'), 'vendor.js registers the library');
  const compiled = new Map();
  const js = (script) => {
    if (!compiled.has(script)) {
      const rel = script.replace(/\.js$/, '.coffee');
      compiled.set(script, tool.compileCoffee(readFileSync(path.join(INTERACTIVES, rel), 'utf8'), rel));
    }
    return compiled.get(script);
  };
  let requires = 0;
  for (const inc of MANIFEST.incarnations) {
    const registered = new Set(inc.scripts.flatMap((s) => [...js(s).matchAll(/require\.register\("([^"]+)"/g)].map((m) => m[1])));
    for (const s of inc.scripts) {
      for (const [, name] of js(s).matchAll(/\brequire\(['"]([^'"]+)['"]\)/g)) {
        requires += 1;
        assert.ok(vendorModules.has(name) || registered.has(name), `${inc.id}: ${s} requires "${name}", which nothing it loads registers`);
      }
    }
  }
  assert.ok(requires > 0);
});

test('upstream-images.sha256 lists every image file under interactives/assets/images/ (131) with its sha-256', { skip }, () => {
  const root = path.join(INTERACTIVES, 'assets', 'images');
  const walk = (dir) => readdirSync(dir).flatMap((f) => {
    const full = path.join(dir, f);
    return statSync(full).isDirectory() ? walk(full) : f === '.DS_Store' ? [] : [path.relative(root, full)];
  });
  const files = walk(root).sort();
  assert.equal(files.length, 131);
  const listed = readFileSync(path.join(REPO, 'fixtures', KEY, 'upstream-images.sha256'), 'utf8').trim().split('\n')
    .map((l) => { const m = /^([0-9a-f]{64}) {2}(.+)$/.exec(l); assert.ok(m, l); return [m[2], m[1]]; });
  assert.deepEqual(listed.map(([p]) => p), files);
  for (const [p, sha] of listed) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(root, p))).digest('hex'), sha, p);
  }
});
